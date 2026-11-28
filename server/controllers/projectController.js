import Project from '../models/Project.js';
import ProjectEvent from '../models/ProjectEvent.js';
import Notification from '../models/Notification.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { emitToUser } from '../sockets/socketHandler.js';
import { queryProjects } from '../services/projectService.js';

export const createProject = async (req, res, next) => {
  try {
    const { title, description, category, skillsRequired, budget, deadline } = req.body;

    const skills = Array.isArray(skillsRequired)
      ? skillsRequired.map(s => s.trim()).filter(Boolean)
      : skillsRequired.split(',').map(s => s.trim()).filter(Boolean);

    const project = await Project.create({
      title,
      description,
      category,
      skillsRequired: skills,
      budget: Number(budget),
      deadline: new Date(deadline),
      client: req.user._id,
      status: 'OPEN'
    });

    await ProjectEvent.create({
      project: project._id,
      actor: req.user._id,
      action: 'PROJECT_CREATED',
      metadata: { initialBudget: Number(budget), category }
    });

    return sendSuccess(res, { project }, 'Project created successfully', 201);
  } catch (error) {
    next(error);
  }
};

export const getMyProjects = async (req, res, next) => {
  try {
    const { status, sort } = req.query;
    const filter = { client: req.user._id };

    if (status && status !== 'ALL') {
      filter.status = status;
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'oldest') sortOption = { createdAt: 1 };
    if (sort === 'budget_desc') sortOption = { budget: -1 };
    if (sort === 'budget_asc') sortOption = { budget: 1 };

    const projects = await Project.find(filter)
      .populate('assignedFreelancer', 'name email avatar')
      .sort(sortOption)
      .lean();

    const total = await Project.countDocuments(filter);

    return sendSuccess(res, { projects, total }, 'Projects retrieved successfully');
  } catch (error) {
    next(error);
  }
};

export const getProjectById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const project = await Project.findById(id)
      .populate('client', 'name email companyName avatar')
      .populate('assignedFreelancer', 'name email avatar hourlyRate skills')
      .populate('acceptedProposal');

    if (!project) {
      return sendError(res, 'Project not found', 404);
    }

    const events = await ProjectEvent.find({ project: project._id })
      .populate('actor', 'name role')
      .sort({ timestamp: 1 })
      .lean();

    return sendSuccess(res, { project, events }, 'Project details retrieved');
  } catch (error) {
    next(error);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, category, skillsRequired, budget, deadline } = req.body;

    const project = await Project.findById(id);
    if (!project) {
      return sendError(res, 'Project not found', 404);
    }

    if (project.client.toString() !== req.user._id.toString()) {
      return sendError(res, 'Forbidden: You do not own this project', 403);
    }

    if (['COMPLETED', 'CANCELLED'].includes(project.status)) {
      return sendError(res, `Cannot update a project that is ${project.status}`, 400);
    }

    if (title) project.title = title;
    if (description) project.description = description;
    if (category) project.category = category;
    if (skillsRequired) {
      project.skillsRequired = Array.isArray(skillsRequired)
        ? skillsRequired.map(s => s.trim()).filter(Boolean)
        : skillsRequired.split(',').map(s => s.trim()).filter(Boolean);
    }
    if (budget) project.budget = Number(budget);
    if (deadline) project.deadline = new Date(deadline);

    const updatedProject = await project.save();

    return sendSuccess(res, { project: updatedProject }, 'Project updated successfully');
  } catch (error) {
    next(error);
  }
};

export const deleteProject = async (req, res, next) => {
  try {
    const { id } = req.params;

    const project = await Project.findById(id);
    if (!project) {
      return sendError(res, 'Project not found', 404);
    }

    if (project.client.toString() !== req.user._id.toString()) {
      return sendError(res, 'Forbidden: You do not own this project', 403);
    }

    if (project.status === 'IN_PROGRESS') {
      project.status = 'CANCELLED';
      await project.save();

      await ProjectEvent.create({
        project: project._id,
        actor: req.user._id,
        action: 'PROJECT_CANCELLED',
        metadata: { reason: 'Client cancelled project during active progress' }
      });

      if (project.assignedFreelancer) {
        const notif = await Notification.create({
          recipient: project.assignedFreelancer,
          sender: req.user._id,
          type: 'PROJECT_STATUS_UPDATED',
          project: project._id,
          message: `Project "${project.title}" was cancelled by the client.`
        });

        emitToUser(project.assignedFreelancer.toString(), 'project_status_changed', {
          projectId: project._id,
          status: 'CANCELLED',
          message: `Project "${project.title}" was cancelled by the client.`,
          notification: notif
        });
      }

      return sendSuccess(res, { project }, 'In-progress project was marked as CANCELLED');
    }

    await Project.deleteOne({ _id: project._id });
    await ProjectEvent.deleteMany({ project: project._id });

    return sendSuccess(res, null, 'Project deleted successfully');
  } catch (error) {
    next(error);
  }
};

export const updateProjectStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const project = await Project.findById(id);
    if (!project) {
      return sendError(res, 'Project not found', 404);
    }

    if (project.client.toString() !== req.user._id.toString()) {
      return sendError(res, 'Forbidden: You do not own this project', 403);
    }

    const current = project.status;
    const validTransitions = {
      OPEN: ['CANCELLED', 'IN_PROGRESS'],
      IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
      COMPLETED: [],
      CANCELLED: []
    };

    if (!validTransitions[current]?.includes(status)) {
      return sendError(
        res,
        `Invalid status transition from ${current} to ${status}. Allowed: [${(validTransitions[current] || []).join(', ')}]`,
        400
      );
    }

    project.status = status;
    await project.save();

    const eventAction = status === 'COMPLETED' ? 'PROJECT_COMPLETED' : (status === 'CANCELLED' ? 'PROJECT_CANCELLED' : 'PROJECT_STARTED');
    await ProjectEvent.create({
      project: project._id,
      actor: req.user._id,
      action: eventAction,
      metadata: { previousStatus: current, newStatus: status }
    });

    if (project.assignedFreelancer) {
      const notifType = status === 'COMPLETED' ? 'PROJECT_COMPLETED' : 'PROJECT_STATUS_UPDATED';
      const notif = await Notification.create({
        recipient: project.assignedFreelancer,
        sender: req.user._id,
        type: notifType,
        project: project._id,
        message: `Project "${project.title}" status changed to ${status}.`
      });

      emitToUser(project.assignedFreelancer.toString(), 'project_status_changed', {
        projectId: project._id,
        status,
        message: `Project "${project.title}" status changed to ${status}.`,
        notification: notif
      });
    }

    return sendSuccess(res, { project }, `Project status transitioned to ${status}`);
  } catch (error) {
    next(error);
  }
};

export const getAllProjects = async (req, res, next) => {
  try {
    const result = await queryProjects(req.query);
    return sendSuccess(res, result, 'Projects retrieved successfully');
  } catch (error) {
    next(error);
  }
};

export const submitDeliverable = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { message, workUrl } = req.body;

    const project = await Project.findById(id);
    if (!project) {
      return sendError(res, 'Project not found', 404);
    }

    // Must be assigned freelancer
    if (!project.assignedFreelancer || project.assignedFreelancer.toString() !== req.user._id.toString()) {
      return sendError(res, 'Forbidden: You are not the assigned freelancer for this project', 403);
    }

    if (project.status !== 'IN_PROGRESS') {
      return sendError(res, `Cannot submit deliverables for a project that is ${project.status}`, 400);
    }

    project.deliverable = {
      message: message || '',
      workUrl: workUrl || '',
      submittedAt: new Date()
    };
    await project.save();

    await ProjectEvent.create({
      project: project._id,
      actor: req.user._id,
      action: 'WORK_SUBMITTED',
      metadata: { workUrl, message }
    });

    const notif = await Notification.create({
      recipient: project.client,
      sender: req.user._id,
      type: 'PROJECT_STATUS_UPDATED',
      project: project._id,
      message: `${req.user.name} submitted work deliverables for "${project.title}"`
    });

    emitToUser(project.client.toString(), 'work_submitted', {
      projectId: project._id,
      projectTitle: project.title,
      deliverable: project.deliverable,
      notification: notif
    });

    return sendSuccess(res, { project }, 'Work deliverables submitted successfully');
  } catch (error) {
    next(error);
  }
};

