import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { anyUser } from '../middleware/auth.js';
import { idParam } from '../validators/common.js';
import * as ctrl from '../controllers/statementController.js';

const router = Router();
router.get('/customer/:id', anyUser, validate({ params: idParam }), ctrl.getStatement);
router.get('/customer/:id/pdf', anyUser, validate({ params: idParam }), ctrl.downloadStatementPDF);
export default router;
