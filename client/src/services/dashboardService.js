import api from './api.js';

export const dashboardService = {
  getClientDashboard: async () => {
    return await api.get('/dashboard/client');
  },

  getFreelancerDashboard: async () => {
    return await api.get('/dashboard/freelancer');
  }
};

export default dashboardService;
