import { Router } from 'express';
import { requireRole } from '../middleware/roles.js';
import * as controller from '../controllers/officeController.js';

const router = Router();
router.get('/mine', controller.mine);
router.get('/', controller.list);
router.post('/', requireRole('admin'), controller.create);
router.put('/:id', requireRole('admin'), controller.update);
router.patch('/:id/status', requireRole('admin'), controller.setStatus);
router.delete('/:id', requireRole('admin'), controller.deactivate);
export default router;
