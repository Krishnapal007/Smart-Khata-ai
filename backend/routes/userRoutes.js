import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { protect, loadCustomerProfile } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { profileUpdate, preferencesUpdate, passwordChange } from '../validators/misc.js';
import * as ctrl from '../controllers/userController.js';

const router = Router();
router.use(protect, loadCustomerProfile);
router.put('/profile', validate({ body: profileUpdate }), ctrl.updateProfile);
router.put('/notification-preferences', validate({ body: preferencesUpdate }), ctrl.updateNotificationPrefs);
router.put('/password', validate({ body: passwordChange }), ctrl.changePassword);
router.post('/avatar', uploadImage('photo'), ctrl.uploadAvatar);
export default router;
