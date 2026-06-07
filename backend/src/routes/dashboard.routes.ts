import { Router } from 'express';
import { authenticate } from '../middlewares/auth';
import * as dashboardController from '../controllers/dashboard.controller';

const router = Router();

router.use(authenticate);

// Role-based dashboard (primary endpoint)
router.get('/', dashboardController.getRoleBasedDashboard);

// Dashboard overview stats (legacy)
router.get('/stats', dashboardController.getDashboardStats);

// Recent alerts
router.get('/recent-alerts', dashboardController.getRecentAlerts);

// Patients overview
router.get('/patients-overview', dashboardController.getPatientsOverview);

// Hospital occupancy
router.get('/occupancy', dashboardController.getOccupancyData);

// Dashboard widgets bundle (risk leaderboard, live vitals, triage, deterioration,
// floor heatmap, alert activity, shift handover)
router.get('/widgets', dashboardController.getDashboardWidgets);

// Scoped widgets for the logged-in doctor / nurse (their patients + floor)
router.get('/my-widgets', dashboardController.getMyWidgets);

export default router;
