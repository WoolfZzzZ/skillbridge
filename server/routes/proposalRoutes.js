import express from 'express';
import {
  getMyProposals,
  getProposalById,
  updateProposalStatus,
  withdrawProposal
} from '../controllers/proposalController.js';
import { updateProposalStatusValidationRules } from '../validators/proposalValidators.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Freelancer routes
router.get('/my', protect, authorizeRoles('FREELANCER'), getMyProposals);
router.delete('/:id', protect, authorizeRoles('FREELANCER'), withdrawProposal);

// Proposal detail route (accessible by freelancer or client owner)
router.get('/:id', protect, getProposalById);

// Client proposal review route
router.patch('/:id/status', protect, authorizeRoles('CLIENT'), updateProposalStatusValidationRules, updateProposalStatus);

export default router;
