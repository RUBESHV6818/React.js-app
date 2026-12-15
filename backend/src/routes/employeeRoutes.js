import { Router } from 'express';
import * as controller from '../controllers/employeeController.js';

const router = Router();
router.get('/', controller.list);
router.post('/', controller.create);
router.get('/:id', controller.get);
router.put('/:id', controller.update);
router.patch('/:id/status', controller.setStatus);
router.patch('/:id/password', controller.resetPassword);
export default router;
