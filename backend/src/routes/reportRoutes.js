import { Router } from 'express';
import * as attendance from '../controllers/adminAttendanceController.js';

const router = Router();
router.get('/daily', attendance.list);
router.get('/monthly', attendance.list);
router.get('/employee', attendance.list);
router.get('/export.csv', attendance.exportCsv);
export default router;
