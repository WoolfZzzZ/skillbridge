import Proposal from '../models/Proposal.js';
import Project from '../models/Project.js';
import Notification from '../models/Notification.js';
import ProjectEvent from '../models/ProjectEvent.js';
import { emitToUser } from '../sockets/socketHandler.js';

export const submitProposal = async (projectId, freelancer, data) => {
  const { bidAmount, estimatedDays, coverLetter } = data;

  // 1. Validate project exists and is in OPEN state
  const project = await Project.findById(projectId);
  if (!project) {
    const error = new Error('Project not found');
    error.statusCode = 404;
    throw error;
  }

  if (project.status !== 'OPEN') {
    const error = new Error(`Cannot submit proposal: Project status is ${project.status}`);
    error.statusCode = 400;
    throw error;
  }

  // 2. Prevent clients from bidding on their own project
  if (project.client.toString() === freelancer._id.toString()) {
    const error = new Error('Clients cannot submit proposals to their own projects');
    error.statusCode = 400;
    throw error;
  }

  // 3. Prevent duplicate active proposals by the same freelancer
  const existingProposal = await Proposal.findOne({
    project: projectId,
    freelancer: freelancer._id
  });

  if (existingProposal) {
    const error = new Error('You have already submitted a proposal for this project');
    error.statusCode = 400;
    throw error;
  }

  // 4. Create proposal
  const proposal = await Proposal.create({
    project: projectId,
    freelancer: freelancer._id,
    bidAmount: Number(bidAmount),
    estimatedDays: Number(estimatedDays),
    coverLetter,
    status: 'PENDING'
  });

  // 5. Update proposal count on project
  await Project.findByIdAndUpdate(projectId, { $inc: { proposalsCount: 1 } });

  // 6. Record ProjectEvent
  await ProjectEvent.create({
    project: projectId,
    actor: freelancer._id,
    action: 'PROPOSAL_SUBMITTED',
    metadata: {
      proposalId: proposal._id,
      bidAmount: Number(bidAmount),
      estimatedDays: Number(estimatedDays)
    }
  });

  // 7. Create in-app notification for project client
  const notification = await Notification.create({
    recipient: project.client,
    sender: freelancer._id,
    type: 'PROPOSAL_RECEIVED',
    project: project._id,
    proposal: proposal._id,
    message: `${freelancer.name} submitted a proposal of $${bidAmount} for "${project.title}"`
  });

  // 8. Real-time Socket.IO emission to client
  emitToUser(project.client.toString(), 'new_proposal', {
    proposal,
    projectTitle: project.title,
    notification
  });

  return proposal;
};

export const acceptProposal = async (proposalId, clientUser) => {
  const proposal = await Proposal.findById(proposalId).populate('project');
  if (!proposal) {
    const error = new Error('Proposal not found');
    error.statusCode = 404;
    throw error;
  }

  const project = proposal.project;

  // Verify client owns project
  if (project.client.toString() !== clientUser._id.toString()) {
    const error = new Error('Forbidden: You do not own this project');
    error.statusCode = 403;
    throw error;
  }

  if (project.status !== 'OPEN') {
    const error = new Error(`Cannot accept proposal: Project is already ${project.status}`);
    error.statusCode = 400;
    throw error;
  }

  // Accept this proposal
  proposal.status = 'ACCEPTED';
  await proposal.save();

  // Transition project to IN_PROGRESS and assign freelancer
  project.status = 'IN_PROGRESS';
  project.assignedFreelancer = proposal.freelancer;
  project.acceptedProposal = proposal._id;
  await project.save();

  // Reject other pending proposals for this project
  await Proposal.updateMany(
    { project: project._id, _id: { $ne: proposal._id }, status: 'PENDING' },
    { status: 'REJECTED' }
  );

  // Log events
  await ProjectEvent.create({
    project: project._id,
    actor: clientUser._id,
    action: 'PROPOSAL_ACCEPTED',
    metadata: { proposalId: proposal._id, winningFreelancer: proposal.freelancer }
  });

  await ProjectEvent.create({
    project: project._id,
    actor: clientUser._id,
    action: 'PROJECT_STARTED',
    metadata: { assignedFreelancer: proposal.freelancer }
  });

  // Create notification for freelancer
  const notification = await Notification.create({
    recipient: proposal.freelancer,
    sender: clientUser._id,
    type: 'PROPOSAL_ACCEPTED',
    project: project._id,
    proposal: proposal._id,
    message: `Congratulations! Your proposal for "${project.title}" was accepted!`
  });

  // Emit socket event to freelancer
  emitToUser(proposal.freelancer.toString(), 'proposal_accepted', {
    proposal,
    project,
    notification
  });

  return { proposal, project };
};

export const rejectProposal = async (proposalId, clientUser) => {
  const proposal = await Proposal.findById(proposalId).populate('project');
  if (!proposal) {
    const error = new Error('Proposal not found');
    error.statusCode = 404;
    throw error;
  }

  const project = proposal.project;

  if (project.client.toString() !== clientUser._id.toString()) {
    const error = new Error('Forbidden: You do not own this project');
    error.statusCode = 403;
    throw error;
  }

  if (proposal.status !== 'PENDING') {
    const error = new Error(`Cannot reject proposal with status ${proposal.status}`);
    error.statusCode = 400;
    throw error;
  }

  proposal.status = 'REJECTED';
  await proposal.save();

  await ProjectEvent.create({
    project: project._id,
    actor: clientUser._id,
    action: 'PROPOSAL_REJECTED',
    metadata: { proposalId: proposal._id }
  });

  const notification = await Notification.create({
    recipient: proposal.freelancer,
    sender: clientUser._id,
    type: 'PROPOSAL_REJECTED',
    project: project._id,
    proposal: proposal._id,
    message: `Your proposal for "${project.title}" was not selected.`
  });

  emitToUser(proposal.freelancer.toString(), 'proposal_rejected', {
    proposal,
    project,
    notification
  });

  return proposal;
};

export const withdrawProposal = async (proposalId, freelancerUser) => {
  const proposal = await Proposal.findById(proposalId);
  if (!proposal) {
    const error = new Error('Proposal not found');
    error.statusCode = 404;
    throw error;
  }

  if (proposal.freelancer.toString() !== freelancerUser._id.toString()) {
    const error = new Error('Forbidden: You can only withdraw your own proposals');
    error.statusCode = 403;
    throw error;
  }

  if (proposal.status !== 'PENDING') {
    const error = new Error(`Cannot withdraw proposal with status ${proposal.status}`);
    error.statusCode = 400;
    throw error;
  }

  proposal.status = 'WITHDRAWN';
  await proposal.save();

  // Decrement proposalsCount on project
  await Project.findByIdAndUpdate(proposal.project, {
    $inc: { proposalsCount: -1 }
  });

  await ProjectEvent.create({
    project: proposal.project,
    actor: freelancerUser._id,
    action: 'PROPOSAL_WITHDRAWN',
    metadata: { proposalId: proposal._id }
  });

  return proposal;
};

export default {
  submitProposal,
  acceptProposal,
  rejectProposal,
  withdrawProposal
};
