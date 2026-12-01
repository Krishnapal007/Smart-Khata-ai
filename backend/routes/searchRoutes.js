import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { adminOnly } from '../middleware/auth.js';
import { searchQuery } from '../validators/misc.js';
import { globalSearch } from '../controllers/searchController.js';

const router = Router();
router.get('/', adminOnly, validate({ query: searchQuery }), globalSearch);
export default router;
