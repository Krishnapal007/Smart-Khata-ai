import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { adminOnly, anyUser } from '../middleware/auth.js';
import { idParam } from '../validators/common.js';
import { createReminder as createSchema, listReminders as listSchema, reminderOverview as overviewSchema } from '../validators/misc.js';
import * as ctrl from '../controllers/reminderController.js';

const router = Router();
router.get('/overview', adminOnly, validate({ query: overviewSchema }), ctrl.reminderOverview);
router.get('/', anyUser, validate({ query: listSchema }), ctrl.listReminders);
router.post('/', adminOnly, validate({ body: createSchema }), ctrl.createReminder);
router.patch('/:id/read', anyUser, validate({ params: idParam }), ctrl.markReminderRead);
export default router;
