import express from 'express';
import {
  getClientDashboard,
  getFreelancerDashboard
} from '../controllers/dashboardController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/client', authorizeRoles('CLIENT'), getClientDashboard);
router.get('/freelancer', authorizeRoles('FREELANCER'), getFreelancerDashboard);

export default router;
