import { Notification } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination, pageMeta } from '../utils/pagination.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 15 });
  const filter = { userId: req.user._id };
  if (req.query.unread === 'true') filter.readAt = null;

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId: req.user._id, readAt: null }),
  ]);
  res.json({ success: true, data: items, meta: { ...pageMeta(total, page, limit), unreadCount } });
});

export const markRead = asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { readAt: new Date() }, { new: true });
  if (!n) throw ApiError.notFound('Notification not found');
  res.json({ success: true, data: n });
});

export const markAllRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany({ userId: req.user._id, readAt: null }, { readAt: new Date() });
  res.json({ success: true, message: 'All notifications marked as read', data: { updated: result.modifiedCount } });
});
