import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { adminOnly } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiters.js';
import { aiInsightsBody, aiQueryBody } from '../validators/misc.js';
import * as ctrl from '../controllers/aiController.js';

const router = Router();
router.use(adminOnly, aiLimiter);
router.post('/insights', validate({ body: aiInsightsBody }), ctrl.getAIInsights);
router.post('/query', validate({ body: aiQueryBody }), ctrl.aiQuery);
export default router;
