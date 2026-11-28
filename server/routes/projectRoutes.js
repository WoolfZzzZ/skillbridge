import express from 'express';
import {
  createProject,
  getMyProjects,
  getProjectById,
  updateProject,
  deleteProject,
  updateProjectStatus,
  getAllProjects,
  submitDeliverable
} from '../controllers/projectController.js';
import {
  submitProposal,
  getProjectProposals
} from '../controllers/proposalController.js';
import {
  createProjectValidationRules,
  updateProjectValidationRules,
  updateProjectStatusValidationRules
} from '../validators/projectValidators.js';
import { submitProposalValidationRules } from '../validators/proposalValidators.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Public routes
router.get('/', getAllProjects);
router.get('/my-projects', protect, authorizeRoles('CLIENT'), getMyProjects);
router.get('/:id', getProjectById);

// Protected Client Routes
router.post('/', protect, authorizeRoles('CLIENT'), createProjectValidationRules, createProject);
router.put('/:id', protect, authorizeRoles('CLIENT'), updateProjectValidationRules, updateProject);
router.delete('/:id', protect, authorizeRoles('CLIENT'), deleteProject);
router.patch('/:id/status', protect, authorizeRoles('CLIENT'), updateProjectStatusValidationRules, updateProjectStatus);

// Freelancer Deliverables & Tracking
router.post('/:id/submit-work', protect, authorizeRoles('FREELANCER'), submitDeliverable);

// Proposal endpoints for project
router.post('/:id/proposals', protect, authorizeRoles('FREELANCER'), submitProposalValidationRules, submitProposal);
router.get('/:id/proposals', protect, authorizeRoles('CLIENT'), getProjectProposals);

export default router;
