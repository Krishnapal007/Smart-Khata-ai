/**
 * Seed script for Smart Khata AI.
 * Usage: npm run seed   (safe to re-run — it wipes and recreates only demo data)
 *
 * Creates: 1 shop, 1 admin, 8 customers with linked login accounts, a spread of udhaar
 * and payment transactions over the last few months, reminders and notifications.
 */
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from './config/db.js';
import { config } from './config/env.js';
import { Shop, User, CustomerProfile, Transaction, Payment, Reminder, Notification, AuditLog, AIInsight } from './models/index.js';
import { addDays } from './utils/dates.js';

const CUSTOMERS = [
  { name: 'Rahul Sharma', phone: '9876543210', email: 'rahul.sharma@example.com', address: 'MG Road, Pune' },
  { name: 'Priya Verma', phone: '9876543211', email: 'priya.verma@example.com', address: 'Sector 21, Noida' },
  { name: 'Amit Kumar', phone: '9876543212', email: 'amit.kumar@example.com', address: 'Andheri West, Mumbai' },
  { name: 'Sunita Devi', phone: '9876543213', email: 'sunita.devi@example.com', address: 'Civil Lines, Kanpur' },
  { name: 'Vikram Singh', phone: '9876543214', email: 'vikram.singh@example.com', address: 'Malviya Nagar, Jaipur' },
  { name: 'Anjali Gupta', phone: '9876543215', email: 'anjali.gupta@example.com', address: 'Salt Lake, Kolkata' },
  { name: 'Ramesh Yadav', phone: '9876543216', email: 'ramesh.yadav@example.com', address: 'Indiranagar, Bengaluru' },
  { name: 'Kavita Joshi', phone: '9876543217', email: 'kavita.joshi@example.com', address: 'Vastrapur, Ahmedabad' },
  { name: 'Summer Prajapati', phone: '7400216339', email: 'summer.prajapati@example.com', address: 'goregoan, Ahmedabad' }
];

const CATEGORIES = ['Grocery', 'Medical', 'Electrical', 'Food', 'Household', 'Other'];
const METHODS = ['Cash', 'UPI', 'Card', 'Bank Transfer'];
const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];
const round2 = (n) => Math.round(n * 100) / 100;

async function run() {
  await connectDB(config.mongoUri);
  console.log('[seed] Connected. Clearing previous demo data...');

  const existingShop = await Shop.findOne({ email: 'admin@smartkhata.local' });
  if (existingShop) {
    const users = await User.find({ shopId: existingShop._id }).select('_id');
    const userIds = users.map((u) => u._id);
    await Promise.all([
      CustomerProfile.deleteMany({ shopId: existingShop._id }),
      Transaction.deleteMany({ shopId: existingShop._id }),
      Payment.deleteMany({ shopId: existingShop._id }),
      Reminder.deleteMany({ shopId: existingShop._id }),
      Notification.deleteMany({ shopId: existingShop._id }),
      AuditLog.deleteMany({ shopId: existingShop._id }),
      AIInsight.deleteMany({ shopId: existingShop._id }),
      User.deleteMany({ _id: { $in: userIds } }),
    ]);
    await existingShop.deleteOne();
  }

  const shop = await Shop.create({
    name: 'Sharma General Store',
    ownerName: 'Sujit Prajapati',
    email: 'admin@smartkhata.local',
    phone: '7400216330',
    address: 'Shop No. 12, goregoan,Mumbai, Maharashtra',
    currency: 'INR',
    settings: { reminderCooldownHours: 24, defaultCreditDays: 15, highBalanceThreshold: 8000, allowOverpayment: false },
  });

  const adminPasswordHash = await bcrypt.hash('Admin@12345', config.bcryptRounds);
  const admin = await User.create({
    name: 'Sujit Prajapati', email: 'admin@smartkhata.local', phone: '7400216330',
    passwordHash: adminPasswordHash, role: 'ADMIN', shopId: shop._id, status: 'ACTIVE',
  });
  console.log('[seed] Admin created: admin@smartkhata.local / Admin@12345');

  const customerPasswordHash = await bcrypt.hash('Customer@123', config.bcryptRounds);
  const profiles = [];
  for (let i = 0; i < CUSTOMERS.length; i++) {
    const c = CUSTOMERS[i];
    const user = await User.create({
      name: c.name, phone: c.phone, email: c.email, passwordHash: customerPasswordHash,
      role: 'CUSTOMER', shopId: shop._id, status: i === CUSTOMERS.length - 1 ? 'INACTIVE' : 'ACTIVE',
      mustChangePassword: i === 0, // first customer has temporary password for testing
    });
    const profile = await CustomerProfile.create({
      shopId: shop._id, userId: user._id, code: `SK-${String(i + 1).padStart(4, '0')}`,
      name: c.name, phone: c.phone, email: c.email, address: c.address,
      creditLimit: 10000,
      openingBalance: i % 3 === 0 ? 500 : 0, status: user.status, createdBy: admin._id,
    });
    user.customerProfileId = profile._id;
    await user.save();
    profiles.push(profile);
  }
  console.log(`[seed] ${profiles.length} customers created (default password: Customer@123)`);

  // Transactions: several udhaar + payments per customer, spread over the last 4 months.
  let receiptCount = 0;
  for (const [idx, profile] of profiles.entries()) {
    const numUdhaar = 3 + rand(4);
    const udhaarTxns = [];
    for (let i = 0; i < numUdhaar; i++) {
      const daysAgo = rand(120);
      const date = addDays(new Date(), -daysAgo);
      const dueDate = addDays(date, 15);
      const amount = round2(300 + rand(4000));
      const txn = await Transaction.create({
        shopId: shop._id, customerId: profile._id, type: 'UDHAAR', amount, date, dueDate,
        description: `${pick(CATEGORIES)} items purchased`, category: pick(CATEGORIES),
        createdBy: admin._id,
      });
      udhaarTxns.push(txn);
    }

    // Customers 0,2,4 pay fully; 1,3 partially; 5,6 mostly unpaid; last one (inactive) unpaid.
    const payFraction = idx % 2 === 0 ? 0.9 : idx < 6 ? 0.4 : 0.1;
    const totalUdhaar = udhaarTxns.reduce((s, t) => s + t.amount, 0) + profile.openingBalance;
    let toPay = round2(totalUdhaar * payFraction);
    const numPayments = 1 + rand(3);
    for (let p = 0; p < numPayments && toPay > 10; p++) {
      const amt = p === numPayments - 1 ? toPay : round2(toPay * (0.3 + Math.random() * 0.4));
      const paymentAmount = Math.min(amt, toPay);
      toPay = round2(toPay - paymentAmount);
      const daysAgo = rand(60);
      const date = addDays(new Date(), -daysAgo);
      receiptCount += 1;
      const ledgerRow = await Transaction.create({
        shopId: shop._id, customerId: profile._id, type: 'PAYMENT', amount: paymentAmount, date,
        description: `Payment received via ${pick(METHODS)}`, paymentMethod: pick(METHODS), createdBy: admin._id,
      });
      const payment = await Payment.create({
        shopId: shop._id, customerId: profile._id, ledgerId: ledgerRow._id,
        receiptNo: `RCPT-${String(receiptCount).padStart(5, '0')}`, amount: paymentAmount,
        method: ledgerRow.paymentMethod, date, createdBy: admin._id,
      });
      ledgerRow.paymentId = payment._id;
      await ledgerRow.save();
    }
  }
  console.log('[seed] Transactions and payments generated');

  // Reminders + notifications for a couple of customers with balances.
  const overdueCandidate = profiles[5];
  await Reminder.create({
    shopId: shop._id, customerId: overdueCandidate._id,
    message: `Hello ${overdueCandidate.name}, your outstanding balance is due. Please make the payment at your convenience. Thank you.`,
    template: 'FRIENDLY', amountDue: 1200, dueDate: addDays(new Date(), -5), daysOverdue: 5, sentBy: admin._id,
  });
  await Notification.create({
    shopId: shop._id, userId: admin._id, type: 'SYSTEM', title: 'Welcome to Smart Khata AI',
    message: 'Your shop dashboard is ready. Explore customers, udhaar, and payments from the sidebar.', severity: 'info',
  });
  for (const profile of profiles.slice(0, 3)) {
    const user = await User.findById(profile.userId);
    await Notification.create({
      shopId: shop._id, userId: user._id, type: 'NEW_UDHAAR', title: 'New udhaar recorded',
      message: 'A new udhaar entry was recorded on your account.', severity: 'info',
    });
  }

  console.log('\n[seed] Done!\n');
  console.log('==============================================');
  console.log(' DEMO CREDENTIALS (development only)');
  console.log('==============================================');
  console.log(' Admin login:');
  console.log('   Email:    admin@smartkhata.local');
  console.log('   Password: Admin@12345');
  console.log('');
  console.log(' Customer login (any of the below, same password):');
  console.log('   Password: Customer@123');
  profiles.forEach((p) => console.log(`   - ${p.name.padEnd(16)} phone: ${p.phone}`));
  console.log('==============================================\n');

  await disconnectDB();
  process.exit(0);
}

run().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});
