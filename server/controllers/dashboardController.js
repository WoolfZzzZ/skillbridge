import {
  getClientDashboardData,
  getFreelancerDashboardData
} from '../services/dashboardService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getClientDashboard = async (req, res, next) => {
  try {
    const data = await getClientDashboardData(req.user._id);
    return sendSuccess(res, data, 'Client dashboard data retrieved successfully');
  } catch (error) {
    next(error);
  }
};

export const getFreelancerDashboard = async (req, res, next) => {
  try {
    const data = await getFreelancerDashboardData(req.user);
    return sendSuccess(res, data, 'Freelancer dashboard data retrieved successfully');
  } catch (error) {
    next(error);
  }
};

export default {
  getClientDashboard,
  getFreelancerDashboard
};
