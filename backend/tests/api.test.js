/**
 * Integration tests for the critical paths called out in the spec:
 * admin login, customer login, unauthorized access, customer isolation,
 * add udhaar, record payment, balance calculation, payment validation.
 *
 * Requires a MongoDB-wire-compatible server reachable at MONGO_URI (defaults to
 * mongodb://127.0.0.1:27017/smart_khata_ai_test). Run with: npm test
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_khata_ai_test';

const { connectDB, disconnectDB } = await import('../config/db.js');
const { createApp } = await import('../app.js');
const { config } = await import('../config/env.js');
const { Shop, User, CustomerProfile, Transaction, Payment } = await import('../models/index.js');
const { dateKey, formatDateTimeIN } = await import('../utils/dates.js');

let app;
let server;
let baseUrl;

async function json(method, path, { token, body } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON (pdf/csv) */ }
  return { status: res.status, data };
}

let shop, admin, customerA, customerB, customerAProfile, customerBProfile;

before(async () => {
  await connectDB();
  await Promise.all(
    ['shops', 'users', 'customerprofiles', 'transactions', 'payments'].map((c) =>
      import('mongoose').then(({ default: m }) => m.connection.collection(c).deleteMany({}))
    )
  );

  shop = await Shop.create({ name: 'Test Shop', email: 'owner@test.local' });
  admin = await User.create({
    name: 'Test Admin', email: 'test-admin@smartkhata.local',
    passwordHash: await bcrypt.hash('Admin@12345', 4), role: 'ADMIN', shopId: shop._id,
  });
  const custHash = await bcrypt.hash('Customer@123', 4);
  const userA = await User.create({ name: 'Customer A', phone: '9000000001', passwordHash: custHash, role: 'CUSTOMER', shopId: shop._id });
  const userB = await User.create({ name: 'Customer B', phone: '9000000002', passwordHash: custHash, role: 'CUSTOMER', shopId: shop._id });
  customerAProfile = await CustomerProfile.create({ shopId: shop._id, userId: userA._id, code: 'SK-0001', name: 'Customer A', phone: '9000000001', openingBalance: 0 });
  customerBProfile = await CustomerProfile.create({ shopId: shop._id, userId: userB._id, code: 'SK-0002', name: 'Customer B', phone: '9000000002', openingBalance: 0 });

  app = createApp();
  server = app.listen(0);
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
});

after(async () => {
  await new Promise((r) => server.close(r));
  await disconnectDB();
});

test('admin login succeeds with correct credentials and fails with wrong password', async () => {
  const ok = await json('POST', '/auth/admin/login', { body: { email: 'test-admin@smartkhata.local', password: 'Admin@12345' } });
  assert.equal(ok.status, 200);
  assert.ok(ok.data.data.token);

  const bad = await json('POST', '/auth/admin/login', { body: { email: 'test-admin@smartkhata.local', password: 'wrong-password' } });
  assert.equal(bad.status, 401);
});

test('customer login works with mobile number identifier', async () => {
  const res = await json('POST', '/auth/customer/login', { body: { identifier: '9000000001', password: 'Customer@123' } });
  assert.equal(res.status, 200);
  assert.equal(res.data.data.user.role, 'CUSTOMER');
});

test('unauthorized access is rejected without a token', async () => {
  const res = await json('GET', '/customers');
  assert.equal(res.status, 401);
});

test('customer cannot access an admin-only route', async () => {
  const login = await json('POST', '/auth/customer/login', { body: { identifier: '9000000001', password: 'Customer@123' } });
  const res = await json('GET', '/customers', { token: login.data.data.token });
  assert.equal(res.status, 403);
});

test('customer isolation: customer A cannot read customer B records via direct ID', async () => {
  const loginA = await json('POST', '/auth/customer/login', { body: { identifier: '9000000001', password: 'Customer@123' } });
  const tokenA = loginA.data.data.token;

  // Direct object access to another customer's profile is admin-only -> forbidden for any customer.
  const profileAttempt = await json('GET', `/customers/${customerBProfile._id}`, { token: tokenA });
  assert.equal(profileAttempt.status, 403);

  // Transactions list is always scoped server-side to req.customer, ignoring any customerId query param.
  const txnAttempt = await json('GET', `/transactions?customerId=${customerBProfile._id}`, { token: tokenA });
  assert.equal(txnAttempt.status, 200);
  for (const t of txnAttempt.data.data) assert.equal(String(t.customerId._id || t.customerId), String(customerAProfile._id));
});

let adminToken;
test('add udhaar updates the customer balance correctly', async () => {
  const login = await json('POST', '/auth/admin/login', { body: { email: 'test-admin@smartkhata.local', password: 'Admin@12345' } });
  adminToken = login.data.data.token;

  const udhaar = await json('POST', '/transactions', {
    token: adminToken,
    body: { customerId: String(customerAProfile._id), amount: 1000, description: 'Test purchase', category: 'Grocery' },
  });
  assert.equal(udhaar.status, 201);

  const summary = await json('GET', `/customers/${customerAProfile._id}/summary`, { token: adminToken });
  assert.equal(summary.data.data.totalUdhaar, 1000);
  assert.equal(summary.data.data.balance, 1000);
});

test('record payment reduces outstanding balance; balance = udhaar - paid', async () => {
  const payment = await json('POST', '/payments', { token: adminToken, body: { customerId: String(customerAProfile._id), amount: 400, method: 'Cash' } });
  assert.equal(payment.status, 201);

  const summary = await json('GET', `/customers/${customerAProfile._id}/summary`, { token: adminToken });
  assert.equal(summary.data.data.totalPaid, 400);
  assert.equal(summary.data.data.balance, 600); // 1000 - 400
});

test('payment validation: cannot pay more than the outstanding balance', async () => {
  const res = await json('POST', '/payments', { token: adminToken, body: { customerId: String(customerAProfile._id), amount: 999999, method: 'Cash' } });
  assert.equal(res.status, 400);
  assert.equal(res.data.code, 'EXCEEDS_BALANCE');
});

test('payment validation: amount must be greater than zero', async () => {
  const res = await json('POST', '/payments', { token: adminToken, body: { customerId: String(customerAProfile._id), amount: 0, method: 'Cash' } });
  assert.equal(res.status, 400);
});

test('duplicate customer phone number is rejected', async () => {
  const res = await json('POST', '/customers', { token: adminToken, body: { name: 'Dup Customer', phone: '9000000001' } });
  assert.equal(res.status, 409);
});

test('TEST 1: Admin creates customer Rahul Sharma -> tempPassword Rahul@123, role CUSTOMER, mustChangePassword true', async () => {
  const res = await json('POST', '/customers', {
    token: adminToken,
    body: {
      name: 'Rahul Sharma',
      phone: '9876543210',
      email: 'rahul@gmail.com',
      creditLimit: 10000,
    },
  });
  assert.equal(res.status, 201);
  assert.equal(res.data.data.credentials.tempPassword, 'Rahul@123');
  assert.equal(res.data.data.credentials.mustChangePassword, true);

  // Verify User record in DB
  const rahulUser = await User.findOne({ phone: '9876543210' }).select('+passwordHash');
  assert.ok(rahulUser);
  assert.equal(rahulUser.role, 'CUSTOMER');
  assert.equal(rahulUser.mustChangePassword, true);
  assert.ok(rahulUser.customerProfileId);
  const passMatches = await bcrypt.compare('Rahul@123', rahulUser.passwordHash);
  assert.equal(passMatches, true);
});

let rahulToken;
test('TEST 2: Login using phone (9876543210 + Rahul@123) -> success, mustChangePassword true', async () => {
  const res = await json('POST', '/auth/login', {
    body: { identifier: '9876543210', password: 'Rahul@123' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.data.user.role, 'CUSTOMER');
  assert.equal(res.data.mustChangePassword, true);
  assert.ok(res.data.token);
  rahulToken = res.data.token;
});

test('TEST 3: Login using email (rahul@gmail.com + Rahul@123) -> success, mustChangePassword true', async () => {
  const res = await json('POST', '/auth/login', {
    body: { identifier: 'rahul@gmail.com', password: 'Rahul@123' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.data.user.role, 'CUSTOMER');
  assert.equal(res.data.mustChangePassword, true);
});

test('TEST 4: Change password (Old: Rahul@123, New: Rahul#2026) -> mustChangePassword false', async () => {
  const changeRes = await json('PUT', '/users/password', {
    token: rahulToken,
    body: { currentPassword: 'Rahul@123', newPassword: 'Rahul#2026' },
  });
  assert.equal(changeRes.status, 200);

  const rahulUser = await User.findOne({ phone: '9876543210' });
  assert.equal(rahulUser.mustChangePassword, false);
});

test('TEST 5: Login again using phone (9876543210 + Rahul#2026) -> success, mustChangePassword false', async () => {
  const res = await json('POST', '/auth/login', {
    body: { identifier: '9876543210', password: 'Rahul#2026' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.data.mustChangePassword, false);
  rahulToken = res.data.token;

  // Customer Dashboard returns cards with creditLimit and availableCredit
  const dash = await json('GET', '/dashboard/customer', { token: rahulToken });
  assert.equal(dash.status, 200);
  assert.equal(dash.data.data.customerName, 'Rahul Sharma');
  assert.equal(dash.data.data.cards.creditLimit, 10000);
  assert.equal(dash.data.data.cards.availableCredit, 10000);
});

test('TEST 6: Customer tries /dashboard/admin -> Access denied (403)', async () => {
  const res = await json('GET', '/dashboard/admin', { token: rahulToken });
  assert.equal(res.status, 403);
});

test('TEST 7: Customer tries another customer ID / API -> 403 Forbidden', async () => {
  const custRes = await json('GET', `/customers/${customerAProfile._id}`, { token: rahulToken });
  assert.equal(custRes.status, 403);
});

test('TEST 8: Admin login continues working', async () => {
  const adminRes = await json('POST', '/auth/login', {
    body: { identifier: 'test-admin@smartkhata.local', password: 'Admin@12345' },
  });
  assert.equal(adminRes.status, 200);
  assert.equal(adminRes.data.user.role, 'ADMIN');
});

test('TEST 9: Duplicate customer phone/email rejected', async () => {
  const dupPhone = await json('POST', '/customers', {
    token: adminToken,
    body: { name: 'Rahul Clone', phone: '9876543210' },
  });
  assert.equal(dupPhone.status, 409);

  const dupEmail = await json('POST', '/customers', {
    token: adminToken,
    body: { name: 'Rahul Clone 2', phone: '9876543219', email: 'rahul@gmail.com' },
  });
  assert.equal(dupEmail.status, 409);
});

test('TEST 10: Inactive customer login is rejected', async () => {
  await User.updateOne({ phone: '9876543210' }, { $set: { status: 'INACTIVE' } });
  const res = await json('POST', '/auth/login', {
    body: { identifier: '9876543210', password: 'Rahul#2026' },
  });
  assert.equal(res.status, 403);
  assert.equal(res.data.code, 'ACCOUNT_INACTIVE');
  // Restore status for clean state
  await User.updateOne({ phone: '9876543210' }, { $set: { status: 'ACTIVE' } });
});

test('TEST 11: Add Customer with Payment Due = Within 7 Days -> paymentTermsDays = 7', async () => {
  const res = await json('POST', '/customers', {
    token: adminToken,
    body: {
      name: 'Customer 7 Days',
      phone: '9800000007',
      paymentTermsType: 'DAYS',
      paymentTermsDays: 7,
    },
  });
  assert.equal(res.status, 201);
  const cust = await CustomerProfile.findById(res.data.data.customer._id);
  assert.equal(cust.paymentTermsType, 'DAYS');
  assert.equal(cust.paymentTermsDays, 7);
});

test('TEST 12: Add Customer with Payment Due = Within 15 Days -> paymentTermsDays = 15', async () => {
  const res = await json('POST', '/customers', {
    token: adminToken,
    body: {
      name: 'Customer 15 Days',
      phone: '9800000015',
      paymentTermsType: 'DAYS',
      paymentTermsDays: 15,
    },
  });
  assert.equal(res.status, 201);
  const cust = await CustomerProfile.findById(res.data.data.customer._id);
  assert.equal(cust.paymentTermsType, 'DAYS');
  assert.equal(cust.paymentTermsDays, 15);
});

test('TEST 13: Add Customer with Payment Due = Within 30 Days -> paymentTermsDays = 30', async () => {
  const res = await json('POST', '/customers', {
    token: adminToken,
    body: {
      name: 'Customer 30 Days',
      phone: '9800000030',
      paymentTermsType: 'DAYS',
      paymentTermsDays: 30,
    },
  });
  assert.equal(res.status, 201);
  const cust = await CustomerProfile.findById(res.data.data.customer._id);
  assert.equal(cust.paymentTermsType, 'DAYS');
  assert.equal(cust.paymentTermsDays, 30);
});

test('TEST 14: Add Customer with Payment Due = Custom Date -> paymentDueDate saved correctly', async () => {
  const customDateStr = '2026-10-20';
  const res = await json('POST', '/customers', {
    token: adminToken,
    body: {
      name: 'Customer Custom Date',
      phone: '9800000099',
      paymentTermsType: 'CUSTOM_DATE',
      paymentDueDate: customDateStr,
    },
  });
  assert.equal(res.status, 201);
  const cust = await CustomerProfile.findById(res.data.data.customer._id);
  assert.equal(cust.paymentTermsType, 'CUSTOM_DATE');
  assert.ok(cust.paymentDueDate);
  assert.equal(dateKey(cust.paymentDueDate), customDateStr);
});

test('TEST 15: Udhaari Calculation: Customer 7 Days, Udhaari Date 04 October -> Due Date 11 October', async () => {
  const cust = await CustomerProfile.create({
    shopId: shop._id,
    userId: (await User.create({ name: 'Cust 7D', phone: '9870000007', passwordHash: 'hash', role: 'CUSTOMER', shopId: shop._id }))._id,
    code: 'SK-7001',
    name: 'Cust 7D',
    phone: '9870000007',
    paymentTermsType: 'DAYS',
    paymentTermsDays: 7,
  });

  const res = await json('POST', '/transactions', {
    token: adminToken,
    body: {
      customerId: String(cust._id),
      amount: 1000,
      date: '2026-10-04T12:00:00.000Z',
      description: 'Rice and sugar',
      category: 'Grocery',
    },
  });
  assert.equal(res.status, 201);
  assert.ok(res.data.data.dueDate);
  assert.equal(dateKey(res.data.data.dueDate), '2026-10-11');
});

test('TEST 16: Udhaari Calculation: Customer 15 Days, Udhaari Date 04 October -> Due Date 19 October', async () => {
  const cust = await CustomerProfile.create({
    shopId: shop._id,
    userId: (await User.create({ name: 'Cust 15D', phone: '9870000015', passwordHash: 'hash', role: 'CUSTOMER', shopId: shop._id }))._id,
    code: 'SK-7002',
    name: 'Cust 15D',
    phone: '9870000015',
    paymentTermsType: 'DAYS',
    paymentTermsDays: 15,
  });

  const res = await json('POST', '/transactions', {
    token: adminToken,
    body: {
      customerId: String(cust._id),
      amount: 2000,
      date: '2026-10-04T12:00:00.000Z',
      description: 'Groceries',
      category: 'Grocery',
    },
  });
  assert.equal(res.status, 201);
  assert.ok(res.data.data.dueDate);
  assert.equal(dateKey(res.data.data.dueDate), '2026-10-19');
});

test('TEST 17: Udhaari Calculation: Customer 30 Days, Udhaari Date 04 October -> Due Date 03 November', async () => {
  const cust = await CustomerProfile.create({
    shopId: shop._id,
    userId: (await User.create({ name: 'Cust 30D', phone: '9870000030', passwordHash: 'hash', role: 'CUSTOMER', shopId: shop._id }))._id,
    code: 'SK-7003',
    name: 'Cust 30D',
    phone: '9870000030',
    paymentTermsType: 'DAYS',
    paymentTermsDays: 30,
  });

  const res = await json('POST', '/transactions', {
    token: adminToken,
    body: {
      customerId: String(cust._id),
      amount: 1500,
      date: '2026-10-04T12:00:00.000Z',
      description: 'Provisions',
      category: 'Grocery',
    },
  });
  assert.equal(res.status, 201);
  assert.ok(res.data.data.dueDate);
  assert.equal(dateKey(res.data.data.dueDate), '2026-11-03');
});

test('TEST 18: Due Date Override: Admin overrides 15 Days default (19 Oct) to 25 Oct -> Transaction has 25 Oct, Customer default remains 15 Days', async () => {
  const cust = await CustomerProfile.create({
    shopId: shop._id,
    userId: (await User.create({ name: 'Cust Override', phone: '9870000045', passwordHash: 'hash', role: 'CUSTOMER', shopId: shop._id }))._id,
    code: 'SK-7004',
    name: 'Cust Override',
    phone: '9870000045',
    paymentTermsType: 'DAYS',
    paymentTermsDays: 15,
  });

  const res = await json('POST', '/transactions', {
    token: adminToken,
    body: {
      customerId: String(cust._id),
      amount: 2500,
      date: '2026-10-04T12:00:00.000Z',
      dueDate: '2026-10-25T12:00:00.000Z',
      description: 'Override test',
      category: 'Grocery',
    },
  });
  assert.equal(res.status, 201);
  assert.equal(dateKey(res.data.data.dueDate), '2026-10-25');

  // Customer default remains 15 Days
  const refreshedCust = await CustomerProfile.findById(cust._id);
  assert.equal(refreshedCust.paymentTermsDays, 15);
  assert.equal(refreshedCust.paymentTermsType, 'DAYS');
});

test('TEST 19: Changing Customer Default: 15 Days -> Old Udhaari (04 Oct, Due 19 Oct); Change default to 30 Days; New Udhaari (10 Oct, Due 09 Nov); Old transaction stays 19 Oct', async () => {
  const cust = await CustomerProfile.create({
    shopId: shop._id,
    userId: (await User.create({ name: 'Cust Change Default', phone: '9870000055', passwordHash: 'hash', role: 'CUSTOMER', shopId: shop._id }))._id,
    code: 'SK-7005',
    name: 'Cust Change Default',
    phone: '9870000055',
    paymentTermsType: 'DAYS',
    paymentTermsDays: 15,
  });

  // Old Udhaari: 04 October
  const oldTxnRes = await json('POST', '/transactions', {
    token: adminToken,
    body: {
      customerId: String(cust._id),
      amount: 800,
      date: '2026-10-04T12:00:00.000Z',
      description: 'Old Udhaari',
      category: 'Grocery',
    },
  });
  assert.equal(oldTxnRes.status, 201);
  assert.equal(dateKey(oldTxnRes.data.data.dueDate), '2026-10-19');

  // Admin updates customer default to 30 Days
  const updateRes = await json('PATCH', `/customers/${cust._id}`, {
    token: adminToken,
    body: {
      paymentTermsType: 'DAYS',
      paymentTermsDays: 30,
    },
  });
  assert.equal(updateRes.status, 200);

  // New Udhaari: 10 October
  const newTxnRes = await json('POST', '/transactions', {
    token: adminToken,
    body: {
      customerId: String(cust._id),
      amount: 1500,
      date: '2026-10-10T12:00:00.000Z',
      description: 'New Udhaari',
      category: 'Grocery',
    },
  });
  assert.equal(newTxnRes.status, 201);
  assert.equal(dateKey(newTxnRes.data.data.dueDate), '2026-11-09');

  // Verify old transaction STILL has 19 October
  const oldTxn = await Transaction.findById(oldTxnRes.data.data._id);
  assert.equal(dateKey(oldTxn.dueDate), '2026-10-19');
});

test('TEST 20: Admin shop registration does not auto-login; Admin can login with email or phone', async () => {
  const regRes = await json('POST', '/auth/register', {
    body: {
      shopName: 'Gupta Traders',
      ownerName: 'Sunil Gupta',
      email: 'sunil@guptatraders.local',
      phone: '9811223344',
      password: 'GuptaPass@123',
    },
  });
  assert.equal(regRes.status, 201);
  assert.equal(regRes.data.message, 'Shop account created successfully. Please log in to continue.');
  assert.equal(regRes.data.token, undefined);

  // Login via email
  const emailLoginRes = await json('POST', '/auth/admin/login', {
    body: {
      email: 'sunil@guptatraders.local',
      password: 'GuptaPass@123',
    },
  });
  assert.equal(emailLoginRes.status, 200);
  assert.ok(emailLoginRes.data.data.token);
  assert.equal(emailLoginRes.data.data.user.role, 'ADMIN');

  // Login via phone
  const phoneLoginRes = await json('POST', '/auth/admin/login', {
    body: {
      email: '9811223344',
      password: 'GuptaPass@123',
    },
  });
  assert.equal(phoneLoginRes.status, 200);
  assert.ok(phoneLoginRes.data.data.token);
  assert.equal(phoneLoginRes.data.data.user.role, 'ADMIN');
});

test('TEST 21: Add Udhaar automatically captures the exact server time without manual time input and preserves due date', async () => {
  const cust = await CustomerProfile.create({
    shopId: shop._id,
    userId: (await User.create({ name: 'Cust TimeTest', phone: '9870000099', passwordHash: 'hash', role: 'CUSTOMER', shopId: shop._id }))._id,
    code: 'SK-7099',
    name: 'Cust TimeTest',
    phone: '9870000099',
    paymentTermsType: 'DAYS',
    paymentTermsDays: 15,
  });

  const beforeCreateMs = Date.now();

  // Admin creates udhaar without any manual time input
  const res = await json('POST', '/transactions', {
    token: adminToken,
    body: {
      customerId: String(cust._id),
      amount: 1250,
      description: 'Items purchased with exact timestamp',
      category: 'Grocery',
    },
  });

  const afterCreateMs = Date.now();

  assert.equal(res.status, 201);
  const txn = res.data.data;
  assert.ok(txn._id);
  assert.ok(txn.date);
  assert.ok(txn.createdAt);

  const txnDateMs = new Date(txn.date).getTime();
  const createdAtMs = new Date(txn.createdAt).getTime();

  // Verify exact server time is automatically captured within the execution window
  assert.ok(txnDateMs >= beforeCreateMs - 500 && txnDateMs <= afterCreateMs + 500);
  assert.ok(createdAtMs >= beforeCreateMs - 500 && createdAtMs <= afterCreateMs + 500);

  // Verify due date is preserved and calculated correctly (15 days from txnDate)
  assert.ok(txn.dueDate);
  const expectedDueDateKey = dateKey(new Date(txnDateMs + 15 * 24 * 60 * 60 * 1000));
  assert.equal(dateKey(txn.dueDate), expectedDueDateKey);

  // Verify formatting produces "DD Mon YYYY • HH:MM AM/PM"
  const formatted = formatDateTimeIN(txn.date);
  assert.match(formatted, /^\d{2}\s[A-Za-z]{3}\s\d{4}\s•\s\d{2}:\d{2}\s(AM|PM)$/);

  // Verify GET /transactions returns the exact stored timestamp
  const listRes = await json('GET', `/transactions?customerId=${cust._id}`, { token: adminToken });
  assert.equal(listRes.status, 200);
  assert.equal(listRes.data.data.length, 1);
  assert.equal(new Date(listRes.data.data[0].date).getTime(), txnDateMs);
});



