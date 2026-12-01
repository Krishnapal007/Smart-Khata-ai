import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { adminLogin as adminLoginSchema, customerLogin as customerLoginSchema, register as registerSchema, forgotPassword as forgotSchema, unifiedLogin as loginSchema } from '../validators/auth.js';
import { adminLogin, customerLogin, login, register, logout, me, forgotPassword } from '../controllers/authController.js';
import { protect, loadCustomerProfile } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.post('/login', authLimiter, validate({ body: loginSchema }), login);
router.post('/admin/login', authLimiter, validate({ body: adminLoginSchema }), adminLogin);
router.post('/customer/login', authLimiter, validate({ body: customerLoginSchema }), customerLogin);
router.post('/register', authLimiter, validate({ body: registerSchema }), register);
router.post('/forgot-password', authLimiter, validate({ body: forgotSchema }), forgotPassword);
router.post('/logout', protect, logout);
router.get('/me', protect, loadCustomerProfile, me);

export default router;
