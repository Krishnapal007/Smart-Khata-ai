import mongoose from 'mongoose';
import { CustomerProfile, Transaction } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination, pageMeta, parseSort } from '../utils/pagination.js';
import { escapeRegex } from '../utils/security.js';
import { createCustomerWithAccount, syncCustomerUser, resetCustomerPassword } from '../services/customerService.js';
import { computeBalances, getCustomerSummary, stripPerTxn } from '../services/balanceService.js';
import { audit, AUDIT } from '../services/auditService.js';
import { notifyAdmins } from '../services/notificationService.js';
import { formatINR } from '../utils/money.js';

const withBalance = (profile, summary) => ({ ...profile, balance: summary ? stripPerTxn(summary) : null });

export const listCustomers = asyncHandler(async (req, res) => {
  const { shopId } = req.user;
  const { page, limit, skip } = parsePagination(req.query);
  const { search, status = 'ACTIVE', balance = 'all', sort } = req.query;

  const filter = { shopId };
  if (status !== 'ALL') filter.status = status;
  else filter.status = { $ne: 'ARCHIVED' };
  if (search) {
    const re = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: re }, { phone: re }, { email: re }, { code: re }];
  }

  const sortSpec = parseSort(sort, ['name', 'createdAt'], { name: 1 });
  const [items, total] = await Promise.all([
    CustomerProfile.find(filter).sort(sortSpec).skip(skip).limit(limit).lean(),
    CustomerProfile.countDocuments(filter),
  ]);

  const balances = await computeBalances(shopId, { customerIds: items.map((i) => i._id), includeArchived: true });
  let rows = items.map((c) => withBalance(c, balances.get(String(c._id))));

  if (balance === 'due') rows = rows.filter((r) => r.balance && r.balance.balance > 0);
  if (balance === 'overdue') rows = rows.filter((r) => r.balance && r.balance.overdueAmount > 0);
  if (balance === 'clear') rows = rows.filter((r) => r.balance && r.balance.balance <= 0);

  res.json({ success: true, data: rows, meta: pageMeta(total, page, limit) });
});

export const createCustomer = asyncHandler(async (req, res) => {
  const { profile, tempPassword, loginId } = await createCustomerWithAccount(req.user.shopId, req.body, req.user._id);
  await audit(req, AUDIT.CUSTOMER_CREATED, { entityType: 'CustomerProfile', entityId: profile._id, summary: `Added customer ${profile.name}` });
  res.status(201).json({
    success: true,
    message: 'Customer added successfully',
    data: {
      customer: withBalance(profile.toObject(), null),
      credentials: {
        loginId,
        tempPassword,
        name: profile.name,
        phone: profile.phone,
        email: profile.email,
        mustChangePassword: true,
      }, // shown to the admin exactly once
    },
  });
});

async function findOwnedCustomer(shopId, id) {
  const profile = await CustomerProfile.findOne({ _id: id, shopId });
  if (!profile) throw ApiError.notFound('Customer not found');
  return profile;
}

export const getCustomer = asyncHandler(async (req, res) => {
  const profile = await findOwnedCustomer(req.user.shopId, req.params.id);
  const summary = await getCustomerSummary(req.user.shopId, profile._id);
  res.json({ success: true, data: withBalance(profile.toObject(), summary) });
});

export const updateCustomer = asyncHandler(async (req, res) => {
  const profile = await findOwnedCustomer(req.user.shopId, req.params.id);
  const { name, phone, email, address, notes, creditLimit, aadhaar, paymentTermsType, paymentTermsDays, paymentDueDate } = req.body;

  if (phone && phone !== profile.phone) {
    const { User } = await import('../models/index.js');
    const dup = await User.findOne({ phone, _id: { $ne: profile.userId } });
    if (dup) throw ApiError.conflict('Another customer already uses this mobile number');
  }
  if (email && email !== profile.email) {
    const { User } = await import('../models/index.js');
    const dup = await User.findOne({ email, _id: { $ne: profile.userId } });
    if (dup) throw ApiError.conflict('Another customer already uses this email');
  }

  Object.assign(profile, {
    name: name ?? profile.name,
    phone: phone ?? profile.phone,
    email: email === null ? undefined : email ?? profile.email,
    address: address ?? profile.address,
    notes: notes ?? profile.notes,
    aadhaar: aadhaar ?? profile.aadhaar,
    creditLimit: creditLimit !== undefined ? creditLimit : profile.creditLimit,
  });

  if (paymentTermsType !== undefined) {
    profile.paymentTermsType = paymentTermsType;
    if (paymentTermsType === 'CUSTOM_DATE') {
      if (paymentDueDate !== undefined) profile.paymentDueDate = paymentDueDate ? new Date(paymentDueDate) : undefined;
      profile.paymentTermsDays = undefined;
    } else if (paymentTermsType === 'DAYS') {
      if (paymentTermsDays !== undefined) profile.paymentTermsDays = Number(paymentTermsDays);
      profile.paymentDueDate = undefined;
    }
  } else {
    if (paymentTermsDays !== undefined) profile.paymentTermsDays = Number(paymentTermsDays);
    if (paymentDueDate !== undefined) profile.paymentDueDate = paymentDueDate ? new Date(paymentDueDate) : undefined;
  }

  await profile.save();
  await syncCustomerUser(profile);
  await audit(req, AUDIT.CUSTOMER_UPDATED, { entityType: 'CustomerProfile', entityId: profile._id, summary: `Updated customer ${profile.name}` });

  const summary = await getCustomerSummary(req.user.shopId, profile._id);
  res.json({ success: true, message: 'Customer updated', data: withBalance(profile.toObject(), summary) });
});

export const setCustomerStatus = asyncHandler(async (req, res) => {
  const profile = await findOwnedCustomer(req.user.shopId, req.params.id);
  profile.status = req.body.status;
  await profile.save();
  const { User } = await import('../models/index.js');
  await User.updateOne({ _id: profile.userId }, { $set: { status: req.body.status } });
  await audit(req, req.body.status === 'ACTIVE' ? AUDIT.CUSTOMER_ACTIVATED : AUDIT.CUSTOMER_DEACTIVATED, {
    entityType: 'CustomerProfile', entityId: profile._id, summary: `${req.body.status === 'ACTIVE' ? 'Activated' : 'Deactivated'} ${profile.name}`,
  });
  res.json({ success: true, message: `Customer ${req.body.status === 'ACTIVE' ? 'activated' : 'deactivated'}`, data: { id: profile._id, status: profile.status } });
});

/** Soft delete: archives the profile and locks the linked login, but keeps ledger history intact. */
export const archiveCustomer = asyncHandler(async (req, res) => {
  const profile = await findOwnedCustomer(req.user.shopId, req.params.id);
  const summary = await getCustomerSummary(req.user.shopId, profile._id);
  if (summary && summary.balance > 0) {
    throw ApiError.badRequest('This customer still has an outstanding balance. Settle or write it off before removing them.');
  }
  profile.status = 'ARCHIVED';
  await profile.save();
  const { User } = await import('../models/index.js');
  await User.updateOne({ _id: profile.userId }, { $set: { status: 'INACTIVE' } });
  await audit(req, AUDIT.CUSTOMER_ARCHIVED, { entityType: 'CustomerProfile', entityId: profile._id, summary: `Removed customer ${profile.name}` });
  res.json({ success: true, message: 'Customer removed' });
});

export const resetPasswordForCustomer = asyncHandler(async (req, res) => {
  const profile = await findOwnedCustomer(req.user.shopId, req.params.id);
  const tempPassword = await resetCustomerPassword(profile);
  await audit(req, AUDIT.CUSTOMER_PASSWORD_RESET, { entityType: 'CustomerProfile', entityId: profile._id, summary: `Reset password for ${profile.name}` });
  res.json({ success: true, message: 'Temporary password generated', data: { tempPassword } });
});

export const uploadCustomerPhoto = asyncHandler(async (req, res) => {
  const profile = await findOwnedCustomer(req.user.shopId, req.params.id);
  profile.photoUrl = req.uploadedUrl;
  await profile.save();
  res.json({ success: true, message: 'Photo updated', data: { photoUrl: profile.photoUrl } });
});

export const customerFinancialSummary = asyncHandler(async (req, res) => {
  const profile = await findOwnedCustomer(req.user.shopId, req.params.id);
  const summary = await getCustomerSummary(req.user.shopId, profile._id);
  res.json({ success: true, data: stripPerTxn(summary) });
});
