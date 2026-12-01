import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { adminOnly } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { shopUpdate } from '../validators/misc.js';
import * as ctrl from '../controllers/shopController.js';

const router = Router();
router.use(adminOnly);
router.get('/', ctrl.getShop);
router.put('/', validate({ body: shopUpdate }), ctrl.updateShop);
router.post('/logo', uploadImage('logo'), ctrl.uploadShopLogo);
export default router;
