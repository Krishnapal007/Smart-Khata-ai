import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { protect, loadCustomerProfile } from '../middleware/auth.js';
import { idParam } from '../validators/common.js';
import { listNotifications as listSchema } from '../validators/misc.js';
import * as ctrl from '../controllers/notificationController.js';

const router = Router();
router.use(protect, loadCustomerProfile);
router.get('/', validate({ query: listSchema }), ctrl.listNotifications);
router.patch('/:id/read', validate({ params: idParam }), ctrl.markRead);
router.patch('/read-all', ctrl.markAllRead);
export default router;
