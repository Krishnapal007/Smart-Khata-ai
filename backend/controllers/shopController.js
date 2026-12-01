import { Shop } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { audit, AUDIT } from '../services/auditService.js';

export const getShop = asyncHandler(async (req, res) => {
  const shop = await Shop.findById(req.user.shopId);
  res.json({ success: true, data: shop });
});

export const updateShop = asyncHandler(async (req, res) => {
  const shop = await Shop.findById(req.user.shopId);
  const { settings, ...rest } = req.body;
  Object.assign(shop, rest);
  if (settings) {
    shop.settings = { ...shop.settings.toObject(), ...settings, notifications: { ...shop.settings.notifications.toObject(), ...(settings.notifications || {}) } };
  }
  await shop.save();
  await audit(req, AUDIT.SETTINGS_UPDATED, { entityType: 'Shop', entityId: shop._id, summary: 'Updated shop settings' });
  res.json({ success: true, message: 'Settings saved', data: shop });
});

export const uploadShopLogo = asyncHandler(async (req, res) => {
  const shop = await Shop.findByIdAndUpdate(req.user.shopId, { logoUrl: req.uploadedUrl }, { new: true });
  res.json({ success: true, message: 'Logo updated', data: { logoUrl: shop.logoUrl } });
});
