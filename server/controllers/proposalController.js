import Proposal from '../models/Proposal.js';
import Project from '../models/Project.js';
import {
  submitProposal as submitProposalService,
  acceptProposal as acceptProposalService,
  rejectProposal as rejectProposalService,
  withdrawProposal as withdrawProposalService
} from '../services/proposalService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export const submitProposal = async (req, res, next) => {
  try {
    const { id: projectId } = req.params;
    const proposal = await submitProposalService(projectId, req.user, req.body);
    return sendSuccess(res, { proposal }, 'Proposal submitted successfully', 201);
  } catch (error) {
    next(error);
  }
};

export const getProjectProposals = async (req, res, next) => {
  try {
    const { id: projectId } = req.params;

    const project = await Project.findById(projectId);
    if (!project) {
      return sendError(res, 'Project not found', 404);
    }

    // Only project owner can view received proposals
    if (project.client.toString() !== req.user._id.toString()) {
      return sendError(res, 'Forbidden: You do not own this project', 403);
    }

    const proposals = await Proposal.find({ project: projectId })
      .populate('freelancer', 'name email skills hourlyRate bio avatar')
      .sort({ createdAt: -1 })
      .lean();

    return sendSuccess(res, { proposals, count: proposals.length }, 'Proposals retrieved successfully');
  } catch (error) {
    next(error);
  }
};

export const getMyProposals = async (req, res, next) => {
  try {
    const proposals = await Proposal.find({ freelancer: req.user._id })
      .populate({
        path: 'project',
        select: 'title category budget deadline status client',
        populate: {
          path: 'client',
          select: 'name companyName email avatar'
        }
      })
      .sort({ createdAt: -1 })
      .lean();

    return sendSuccess(res, { proposals, count: proposals.length }, 'My proposals retrieved successfully');
  } catch (error) {
    next(error);
  }
};

export const getProposalById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const proposal = await Proposal.findById(id)
      .populate('freelancer', 'name email skills hourlyRate bio avatar')
      .populate({
        path: 'project',
        populate: { path: 'client', select: 'name companyName email' }
      });

    if (!proposal) {
      return sendError(res, 'Proposal not found', 404);
    }

    // Only the freelancer or the client who posted the project may view the proposal
    const isAuthor = proposal.freelancer._id.toString() === req.user._id.toString();
    const isClient = proposal.project.client._id.toString() === req.user._id.toString();

    if (!isAuthor && !isClient) {
      return sendError(res, 'Forbidden: You are not authorized to view this proposal', 403);
    }

    return sendSuccess(res, { proposal }, 'Proposal retrieved successfully');
  } catch (error) {
    next(error);
  }
};

export const updateProposalStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (status === 'ACCEPTED') {
      const result = await acceptProposalService(id, req.user);
      return sendSuccess(res, result, 'Proposal accepted successfully. Project is now in progress.');
    } else if (status === 'REJECTED') {
      const proposal = await rejectProposalService(id, req.user);
      return sendSuccess(res, { proposal }, 'Proposal rejected');
    } else {
      return sendError(res, 'Invalid status update. Allowed: ACCEPTED, REJECTED', 400);
    }
  } catch (error) {
    next(error);
  }
};

export const withdrawProposal = async (req, res, next) => {
  try {
    const { id } = req.params;
    const proposal = await withdrawProposalService(id, req.user);
    return sendSuccess(res, { proposal }, 'Proposal withdrawn successfully');
  } catch (error) {
    next(error);
  }
};
