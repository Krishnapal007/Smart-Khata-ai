import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { adminOnly, anyUser } from '../middleware/auth.js';
import { idParam } from '../validators/common.js';
import { createUdhaar as createSchema, updateUdhaar as updateSchema, voidTransaction as voidSchema, listTransactions as listSchema } from '../validators/transactions.js';
import * as ctrl from '../controllers/transactionController.js';

const router = Router();

router.get('/', anyUser, validate({ query: listSchema }), ctrl.listTransactions);
router.get('/:id', anyUser, validate({ params: idParam }), ctrl.getTransaction);
router.post('/', adminOnly, validate({ body: createSchema }), ctrl.createUdhaar);
router.put('/:id', adminOnly, validate({ params: idParam, body: updateSchema }), ctrl.updateUdhaar);
router.post('/:id/void', adminOnly, validate({ params: idParam, body: voidSchema }), ctrl.voidTransaction);

export default router;
