import express from 'express';
import { getMonthlyReport, exportMonthlyReportCSV } from '../controllers/reportController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/monthly', protect, authorize('admin'), getMonthlyReport);
router.get('/monthly/export', protect, authorize('admin'), exportMonthlyReportCSV);

export default router;
