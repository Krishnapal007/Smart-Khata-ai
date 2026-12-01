import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { adminOnly } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { idParam } from '../validators/common.js';
import { createCustomer as createSchema, updateCustomer as updateSchema, setStatus as statusSchema, listCustomers as listSchema } from '../validators/customers.js';
import * as ctrl from '../controllers/customerController.js';

const router = Router();
router.use(adminOnly);

router.get('/', validate({ query: listSchema }), ctrl.listCustomers);
router.post('/', validate({ body: createSchema }), ctrl.createCustomer);
router.get('/:id', validate({ params: idParam }), ctrl.getCustomer);
router.put('/:id', validate({ params: idParam, body: updateSchema }), ctrl.updateCustomer);
router.patch('/:id', validate({ params: idParam, body: updateSchema }), ctrl.updateCustomer);
router.patch('/:id/status', validate({ params: idParam, body: statusSchema }), ctrl.setCustomerStatus);
router.delete('/:id', validate({ params: idParam }), ctrl.archiveCustomer);
router.post('/:id/reset-password', validate({ params: idParam }), ctrl.resetPasswordForCustomer);
router.get('/:id/summary', validate({ params: idParam }), ctrl.customerFinancialSummary);
router.post('/:id/photo', validate({ params: idParam }), uploadImage('photo'), ctrl.uploadCustomerPhoto);

export default router;
