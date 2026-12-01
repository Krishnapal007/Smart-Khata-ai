import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { adminOnly } from '../middleware/auth.js';
import { reportQuery } from '../validators/misc.js';
import * as ctrl from '../controllers/reportController.js';

const router = Router();
router.use(adminOnly);
router.get('/summary', validate({ query: reportQuery }), ctrl.summaryReport);
router.get('/monthly', ctrl.monthlyReport);
router.get('/export', validate({ query: reportQuery }), ctrl.exportReport);
export default router;
