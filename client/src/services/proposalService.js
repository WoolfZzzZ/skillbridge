import api from './api.js';

export const proposalService = {
  submitProposal: async (projectId, proposalData) => {
    return await api.post(`/projects/${projectId}/proposals`, proposalData);
  },

  getProjectProposals: async (projectId) => {
    return await api.get(`/projects/${projectId}/proposals`);
  },

  getMyProposals: async () => {
    return await api.get('/proposals/my');
  },

  getProposalById: async (id) => {
    return await api.get(`/proposals/${id}`);
  },

  updateProposalStatus: async (id, status) => {
    return await api.patch(`/proposals/${id}/status`, { status });
  },

  withdrawProposal: async (id) => {
    return await api.delete(`/proposals/${id}`);
  }
};

export default proposalService;
