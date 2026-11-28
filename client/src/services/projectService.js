import api from './api.js';

export const projectService = {
  createProject: async (projectData) => {
    return await api.post('/projects', projectData);
  },

  getMyProjects: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return await api.get(`/projects/my-projects${query ? `?${query}` : ''}`);
  },

  getProjectById: async (id) => {
    return await api.get(`/projects/${id}`);
  },

  updateProject: async (id, projectData) => {
    return await api.put(`/projects/${id}`, projectData);
  },

  deleteProject: async (id) => {
    return await api.delete(`/projects/${id}`);
  },

  updateProjectStatus: async (id, status) => {
    return await api.patch(`/projects/${id}/status`, { status });
  },

  submitDeliverable: async (id, deliverableData) => {
    return await api.post(`/projects/${id}/submit-work`, deliverableData);
  },

  getAllOpenProjects: async (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.append(key, value);
      }
    });
    const queryString = query.toString();
    return await api.get(`/projects${queryString ? `?${queryString}` : ''}`);
  }
};
