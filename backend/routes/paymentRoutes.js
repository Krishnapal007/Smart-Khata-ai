import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { adminOnly, anyUser } from '../middleware/auth.js';
import { idParam } from '../validators/common.js';
import { createPayment as createSchema, listPayments as listSchema } from '../validators/payments.js';
import * as ctrl from '../controllers/paymentController.js';

const router = Router();

router.get('/', anyUser, validate({ query: listSchema }), ctrl.listPayments);
router.get('/:id', anyUser, validate({ params: idParam }), ctrl.getPayment);
router.post('/', adminOnly, validate({ body: createSchema }), ctrl.createPayment);
router.post('/:id/void', adminOnly, validate({ params: idParam }), ctrl.voidPayment);

export default router;
