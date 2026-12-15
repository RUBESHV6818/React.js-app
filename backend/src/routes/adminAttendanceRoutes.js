import { Router } from 'express';
import * as controller from '../controllers/adminAttendanceController.js';

const router = Router();
router.get('/overview', controller.overview);
router.get('/', controller.list);
router.get('/export.csv', controller.exportCsv);
router.get('/:id', controller.get);
router.patch('/:id/correction', controller.correct);
export default router;
