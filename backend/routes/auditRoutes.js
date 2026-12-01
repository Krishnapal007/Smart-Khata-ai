import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { adminOnly } from '../middleware/auth.js';
import { auditQuery } from '../validators/misc.js';
import { listAuditLogs } from '../controllers/auditController.js';

const router = Router();
router.get('/', adminOnly, validate({ query: auditQuery }), listAuditLogs);
export default router;
