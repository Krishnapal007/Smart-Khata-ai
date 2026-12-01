import { Router } from 'express';
import { adminOnly, customerOnly } from '../middleware/auth.js';
import { adminDashboard, customerDashboard } from '../controllers/dashboardController.js';

const router = Router();
router.get('/admin', adminOnly, adminDashboard);
router.get('/customer', customerOnly, customerDashboard);
export default router;
