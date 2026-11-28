import Project from '../models/Project.js';
import Proposal from '../models/Proposal.js';
import ProjectEvent from '../models/ProjectEvent.js';
import Notification from '../models/Notification.js';

export const getClientDashboardData = async (clientId) => {
  // 1. Project status metrics for this client
  const [
    totalProjects,
    openProjects,
    activeProjects,
    completedProjects,
    cancelledProjects
  ] = await Promise.all([
    Project.countDocuments({ client: clientId }),
    Project.countDocuments({ client: clientId, status: 'OPEN' }),
    Project.countDocuments({ client: clientId, status: 'IN_PROGRESS' }),
    Project.countDocuments({ client: clientId, status: 'COMPLETED' }),
    Project.countDocuments({ client: clientId, status: 'CANCELLED' })
  ]);

  // 2. Total proposals received across all client projects
  const clientProjects = await Project.find({ client: clientId }).select('_id title').lean();
  const projectIds = clientProjects.map((p) => p._id);

  const totalProposalsReceived = await Proposal.countDocuments({
    project: { $in: projectIds }
  });

  // 3. Recent 5 projects
  const recentProjects = await Project.find({ client: clientId })
    .populate('assignedFreelancer', 'name email avatar')
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  // 4. Recent 5 received proposals across client projects
  const recentProposals = await Proposal.find({ project: { $in: projectIds } })
    .populate('freelancer', 'name email avatar skills hourlyRate')
    .populate('project', 'title category budget status')
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  // 5. Recent project events / activity
  const recentEvents = await ProjectEvent.find({ project: { $in: projectIds } })
    .populate('actor', 'name role avatar')
    .populate('project', 'title status')
    .sort({ createdAt: -1 })
    .limit(8)
    .lean();

  return {
    metrics: {
      totalProjects,
      openProjects,
      activeProjects,
      completedProjects,
      cancelledProjects,
      totalProposalsReceived
    },
    recentProjects,
    recentProposals,
    recentEvents
  };
};

export const getFreelancerDashboardData = async (freelancerUser) => {
  const freelancerId = freelancerUser._id;

  // 1. Proposal status metrics
  const [
    totalProposals,
    pendingProposals,
    acceptedProposals,
    rejectedProposals,
    withdrawnProposals
  ] = await Promise.all([
    Proposal.countDocuments({ freelancer: freelancerId }),
    Proposal.countDocuments({ freelancer: freelancerId, status: 'PENDING' }),
    Proposal.countDocuments({ freelancer: freelancerId, status: 'ACCEPTED' }),
    Proposal.countDocuments({ freelancer: freelancerId, status: 'REJECTED' }),
    Proposal.countDocuments({ freelancer: freelancerId, status: 'WITHDRAWN' })
  ]);

  // 2. Active and completed projects where this freelancer is assigned
  const [activeProjectsCount, completedProjectsCount, activeProjectsList] = await Promise.all([
    Project.countDocuments({ assignedFreelancer: freelancerId, status: 'IN_PROGRESS' }),
    Project.countDocuments({ assignedFreelancer: freelancerId, status: 'COMPLETED' }),
    Project.find({ assignedFreelancer: freelancerId, status: 'IN_PROGRESS' })
      .populate('client', 'name email companyName avatar')
      .sort({ updatedAt: -1 })
      .lean()
  ]);

  // 3. Recent submitted proposals
  const recentProposals = await Proposal.find({ freelancer: freelancerId })
    .populate({
      path: 'project',
      select: 'title category budget deadline status client',
      populate: { path: 'client', select: 'name companyName' }
    })
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  // 4. Recommended OPEN projects matching freelancer skills
  const skills = freelancerUser.skills || [];
  let recommendedProjects = [];

  if (skills.length > 0) {
    recommendedProjects = await Project.find({
      status: 'OPEN',
      skillsRequired: { $in: skills }
    })
      .populate('client', 'name companyName avatar')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();
  } else {
    recommendedProjects = await Project.find({ status: 'OPEN' })
      .populate('client', 'name companyName avatar')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();
  }

  // 5. Recent notifications
  const recentNotifications = await Notification.find({ recipient: freelancerId })
    .populate('sender', 'name avatar')
    .populate('project', 'title')
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  return {
    metrics: {
      totalProposals,
      pendingProposals,
      acceptedProposals,
      rejectedProposals,
      withdrawnProposals,
      activeProjects: activeProjectsCount,
      completedProjects: completedProjectsCount
    },
    activeProjects: activeProjectsList,
    recentProposals,
    recommendedProjects,
    recentNotifications
  };
};

export default {
  getClientDashboardData,
  getFreelancerDashboardData
};
