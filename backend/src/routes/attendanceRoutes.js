import { Router } from 'express';
import * as controller from '../controllers/attendanceController.js';

const router = Router();
router.get('/today', controller.today);
router.get('/my', controller.mine);
router.post('/check-in', controller.checkIn);
router.post('/check-out', controller.checkOut);
export default router;
