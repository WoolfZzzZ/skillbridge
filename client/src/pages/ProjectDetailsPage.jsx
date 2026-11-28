import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { projectService } from '../services/projectService.js';
import { proposalService } from '../services/proposalService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import ProposalFormModal from '../components/proposals/ProposalFormModal.jsx';
import ProposalCard from '../components/proposals/ProposalCard.jsx';
import ProjectProgressStepper from '../components/projects/ProjectProgressStepper.jsx';
import DeliverableModal from '../components/projects/DeliverableModal.jsx';
import {
  Calendar,
  DollarSign,
  Tag,
  ArrowLeft,
  Edit3,
  Trash2,
  CheckCircle2,
  User,
  Building,
  Clock,
  AlertCircle,
  Loader2,
  History,
  Send,
  Users,
  ShieldCheck,
  ExternalLink,
  PackageCheck,
  FileCheck
} from 'lucide-react';

const ProjectDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isClient, isFreelancer } = useAuth();
  const { socket } = useSocket();
  const { toast } = useToast();

  const [project, setProject] = useState(null);
  const [events, setEvents] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [myProposal, setMyProposal] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeliverableModalOpen, setIsDeliverableModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(null);

  const fetchProjectDetails = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await projectService.getProjectById(id);
      if (res.success && res.data) {
        setProject(res.data.project);
        setEvents(res.data.events || []);

        const isOwner = user && (
          (typeof res.data.project.client === 'object' && res.data.project.client._id === user.id) ||
          res.data.project.client === user.id
        );

        // If client owner, fetch received proposals
        if (isOwner) {
          try {
            const propRes = await proposalService.getProjectProposals(id);
            if (propRes.success) {
              setProposals(propRes.data.proposals || []);
            }
          } catch (pErr) {
            console.warn('Could not load proposals for project:', pErr);
          }
        }

        // If freelancer, check if user already submitted a proposal
        if (user && user.role === 'FREELANCER') {
          try {
            const myProps = await proposalService.getMyProposals();
            if (myProps.success) {
              const found = myProps.data.proposals?.find(p => p.project?._id === id || p.project === id);
              if (found) setMyProposal(found);
            }
          } catch (mErr) {
            console.warn('Could not check user proposals:', mErr);
          }
        }

      } else {
        setError(res.error || 'Project not found');
      }
    } catch (err) {
      setError(err.error || err.message || 'Failed to load project');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectDetails();
  }, [id, user]);

  // Live Socket Room Subscriptions
  useEffect(() => {
    if (socket && id) {
      socket.emit('join_project', id);

      const handleLiveUpdate = () => {
        fetchProjectDetails();
      };

      socket.on('project_status_changed', handleLiveUpdate);
      socket.on('new_proposal', handleLiveUpdate);
      socket.on('proposal_accepted', handleLiveUpdate);
      socket.on('work_submitted', handleLiveUpdate);

      return () => {
        socket.emit('leave_project', id);
        socket.off('project_status_changed', handleLiveUpdate);
        socket.off('new_proposal', handleLiveUpdate);
        socket.off('proposal_accepted', handleLiveUpdate);
        socket.off('work_submitted', handleLiveUpdate);
      };
    }
  }, [socket, id]);

  const handleStatusChange = async (newStatus) => {
    if (!window.confirm(`Are you sure you want to transition this project to ${newStatus}?`)) return;
    setActionLoading(newStatus);
    try {
      const res = await projectService.updateProjectStatus(id, newStatus);
      if (res.success) {
        toast.success(`Project status transitioned to ${newStatus}`, 'Status Updated');
        fetchProjectDetails();
      } else {
        toast.error(res.error || 'Failed to update project status');
      }
    } catch (err) {
      toast.error(err.error || 'Failed to update project status');
    } finally {
      setActionLoading(null);
    }
  };

  const handleAcceptProposal = async (proposalId) => {
    if (!window.confirm('Accept this proposal? This will hire the freelancer and transition the project to IN_PROGRESS.')) return;
    setActionLoading(proposalId);
    try {
      const res = await proposalService.updateProposalStatus(proposalId, 'ACCEPTED');
      if (res.success) {
        toast.success('Proposal accepted! The freelancer has been hired.', 'Contract Started');
        fetchProjectDetails();
      } else {
        toast.error(res.error || 'Failed to accept proposal');
      }
    } catch (err) {
      toast.error(err.error || 'Failed to accept proposal');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectProposal = async (proposalId) => {
    if (!window.confirm('Are you sure you want to reject this proposal?')) return;
    setActionLoading(proposalId);
    try {
      const res = await proposalService.updateProposalStatus(proposalId, 'REJECTED');
      if (res.success) {
        toast.info('Proposal rejected.');
        fetchProjectDetails();
      } else {
        toast.error(res.error || 'Failed to reject proposal');
      }
    } catch (err) {
      toast.error(err.error || 'Failed to reject proposal');
    } finally {
      setActionLoading(null);
    }
  };

  const isOwner = user && project && (
    (typeof project.client === 'object' && project.client._id === user.id) ||
    project.client === user.id
  );

  const isAssignedFreelancer = user && project && project.assignedFreelancer && (
    (typeof project.assignedFreelancer === 'object' && project.assignedFreelancer._id === user.id) ||
    project.assignedFreelancer === user.id
  );

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        <p className="text-sm text-slate-500 font-medium">Loading project workspace...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Project Not Found</h2>
        <p className="text-sm text-slate-500">{error || "The project you are looking for doesn't exist or was removed."}</p>
        <Link
          to="/marketplace"
          className="inline-flex items-center space-x-1.5 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Marketplace</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Navigation */}
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Go Back</span>
        </button>
      </div>

      {/* Stage 10: Visual Workflow Progress Stepper */}
      <ProjectProgressStepper status={project.status} />

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column (2 Cols): Project Overview, Deliverables, & Proposals */}
        <div className="lg:col-span-2 space-y-6">
          
          <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-6">
            
            {/* Header badges */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-2">
                <StatusBadge status={project.status} />
                <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                  {project.category}
                </span>
              </div>
              <span className="text-xs text-slate-400 font-medium">
                Posted: {new Date(project.createdAt).toLocaleDateString()}
              </span>
            </div>

            {/* Title */}
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
              {project.title}
            </h1>

            {/* Scope / Description */}
            <div className="space-y-2 border-t border-slate-100 pt-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Project Scope & Details</h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {project.description}
              </p>
            </div>

            {/* Required Skills */}
            <div className="space-y-2 border-t border-slate-100 pt-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Required Skills & Expertise</h3>
              <div className="flex flex-wrap gap-2">
                {project.skillsRequired?.map((skill, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center space-x-1 px-3 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200"
                  >
                    <Tag className="w-3 h-3 text-indigo-500" />
                    <span>{skill}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Freelancer Action: Submit Proposal Button (when OPEN) */}
            {isFreelancer && project.status === 'OPEN' && !isOwner && (
              <div className="border-t border-slate-100 pt-5 flex items-center justify-between bg-indigo-50/60 p-4 rounded-xl">
                <div>
                  <h4 className="text-sm font-bold text-indigo-950">Interested in this project?</h4>
                  <p className="text-xs text-indigo-700">Submit a detailed proposal with your bid and estimated turnaround time.</p>
                </div>

                {myProposal ? (
                  <div className="flex items-center space-x-2 bg-emerald-100 border border-emerald-300 text-emerald-800 px-4 py-2 rounded-xl text-xs font-bold shadow-sm">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Proposal Submitted (${myProposal.bidAmount})</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(true)}
                    className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md transition active:scale-95"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit Proposal</span>
                  </button>
                )}
              </div>
            )}

            {/* Freelancer Active Contract Action: Submit Deliverables */}
            {isAssignedFreelancer && project.status === 'IN_PROGRESS' && (
              <div className="border-t border-slate-100 pt-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-indigo-50/70 p-5 rounded-xl border border-indigo-200">
                <div>
                  <div className="flex items-center space-x-2">
                    <PackageCheck className="w-5 h-5 text-indigo-600" />
                    <h4 className="text-sm font-bold text-indigo-950">Active Contract In Progress</h4>
                  </div>
                  <p className="text-xs text-indigo-700 mt-0.5">
                    When work is finished, submit your deliverables for client review and final sign-off.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsDeliverableModalOpen(true)}
                  className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md transition active:scale-95 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Deliverable</span>
                </button>
              </div>
            )}

            {/* Client Owner Action Controls */}
            {isOwner && (
              <div className="border-t border-slate-100 pt-5 flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl">
                <div>
                  <span className="text-xs font-bold text-slate-700 block">Client Project Controls</span>
                  <span className="text-[11px] text-slate-500">Manage terms or trigger project lifecycle transitions</span>
                </div>

                <div className="flex items-center space-x-2">
                  {!['COMPLETED', 'CANCELLED'].includes(project.status) && (
                    <Link
                      to={`/edit-project/${project._id}`}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Edit Terms</span>
                    </Link>
                  )}

                  {project.status === 'IN_PROGRESS' && (
                    <button
                      type="button"
                      disabled={!!actionLoading}
                      onClick={() => handleStatusChange('COMPLETED')}
                      className="inline-flex items-center space-x-1 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve & Complete Project</span>
                    </button>
                  )}

                  {!['COMPLETED', 'CANCELLED'].includes(project.status) && (
                    <button
                      type="button"
                      disabled={!!actionLoading}
                      onClick={() => handleStatusChange('CANCELLED')}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Cancel Project</span>
                    </button>
                  )}
                </div>
              </div>
            )}

          </div>

          {/* Deliverables Card (if submitted) */}
          {project.deliverable?.submittedAt && (
            <div className="bg-white rounded-2xl border border-indigo-200 p-6 shadow-sm space-y-4 bg-gradient-to-br from-white to-indigo-50/20">
              <div className="flex items-center justify-between border-b border-indigo-100 pb-3">
                <div className="flex items-center space-x-2">
                  <FileCheck className="w-5 h-5 text-indigo-600" />
                  <h3 className="text-base font-bold text-slate-900">Submitted Deliverables</h3>
                </div>
                <span className="text-xs text-slate-400">
                  Delivered: {new Date(project.deliverable.submittedAt).toLocaleString()}
                </span>
              </div>

              {project.deliverable.message && (
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-slate-500 uppercase">Freelancer Notes</span>
                  <p className="text-xs text-slate-700 whitespace-pre-line bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                    {project.deliverable.message}
                  </p>
                </div>
              )}

              {project.deliverable.workUrl && (
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-slate-500 uppercase">Deliverable Asset / Link</span>
                  <div>
                    <a
                      href={project.deliverable.workUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center space-x-1.5 px-4 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-semibold transition"
                    >
                      <span>{project.deliverable.workUrl}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              )}

              {isOwner && project.status === 'IN_PROGRESS' && (
                <div className="pt-3 border-t border-indigo-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">Satisfied with the deliverables?</span>
                  <button
                    onClick={() => handleStatusChange('COMPLETED')}
                    className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md transition"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Approve & Complete Project</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Received Proposals Section (Visible to Client Owner) */}
          {isOwner && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center space-x-2">
                  <Users className="w-5 h-5 text-indigo-600" />
                  <h3 className="text-base font-bold text-slate-900">
                    Received Proposals ({proposals.length})
                  </h3>
                </div>
                <span className="text-xs text-slate-400 font-medium">
                  Review bids and accept to start the contract
                </span>
              </div>

              {proposals.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200/80">
                  <p className="font-semibold text-slate-700">No proposals received yet.</p>
                  <p className="mt-0.5">Freelancers browsing the marketplace will submit bids here.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {proposals.map((prop) => (
                    <ProposalCard
                      key={prop._id}
                      proposal={prop}
                      isProjectOwner={isOwner}
                      isProjectOpen={project.status === 'OPEN'}
                      onAccept={handleAcceptProposal}
                      onReject={handleRejectProposal}
                      actionLoading={actionLoading}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Activity Timeline */}
          {events.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
                <History className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Project Activity Timeline</h3>
              </div>

              <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {events.map((evt, idx) => (
                  <div key={idx} className="relative space-y-1">
                    <span className="absolute -left-[29px] top-1 w-3 h-3 rounded-full bg-indigo-600 ring-4 ring-white"></span>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">{evt.action.replace(/_/g, ' ')}</span>
                      <span className="text-[11px] text-slate-400">{new Date(evt.timestamp).toLocaleString()}</span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Triggered by: <span className="font-medium text-slate-700">{evt.actor?.name || 'System'}</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Right Column: Project Meta & Client Card */}
        <div className="space-y-6">
          
          {/* Key Metrics Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Budget & Turnaround</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">Fixed Budget</span>
                <div className="flex items-center space-x-1 mt-1">
                  <DollarSign className="w-5 h-5 text-emerald-600" />
                  <span className="text-xl font-extrabold text-slate-900">${project.budget}</span>
                </div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">Proposals</span>
                <div className="flex items-center space-x-1 mt-1">
                  <span className="text-xl font-extrabold text-indigo-600">{project.proposalsCount || 0}</span>
                  <span className="text-xs text-slate-500">bids</span>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
              <Calendar className="w-5 h-5 text-slate-500" />
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase">Target Deadline</span>
                <p className="text-sm font-bold text-slate-800">{new Date(project.deadline).toLocaleDateString()}</p>
              </div>
            </div>
          </div>

          {/* Client Profile Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">About the Client</h3>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                {project.client?.name?.charAt(0) || 'C'}
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">{project.client?.name || 'Anonymous Client'}</h4>
                {project.client?.companyName && (
                  <p className="text-xs text-slate-500 flex items-center space-x-1">
                    <Building className="w-3.5 h-3.5" />
                    <span>{project.client.companyName}</span>
                  </p>
                )}
                <span className="text-[11px] text-emerald-600 font-semibold flex items-center space-x-1 mt-0.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verified Client</span>
                </span>
              </div>
            </div>
          </div>

          {/* Assigned Freelancer (if active or completed) */}
          {project.assignedFreelancer && (
            <div className="bg-white rounded-2xl border border-emerald-200 p-6 shadow-sm space-y-3 bg-emerald-50/20">
              <div className="flex items-center space-x-1 text-emerald-700 text-xs font-bold uppercase">
                <CheckCircle2 className="w-4 h-4" />
                <span>Assigned Freelancer</span>
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm">
                  {project.assignedFreelancer.name?.charAt(0) || 'F'}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">{project.assignedFreelancer.name}</h4>
                  <p className="text-xs text-slate-500">{project.assignedFreelancer.email}</p>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* Proposal Submission Modal */}
      <ProposalFormModal
        project={project}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={(newProp) => {
          setMyProposal(newProp);
          fetchProjectDetails();
        }}
      />

      {/* Deliverable Submission Modal */}
      <DeliverableModal
        project={project}
        isOpen={isDeliverableModalOpen}
        onClose={() => setIsDeliverableModalOpen(false)}
        onSuccess={() => {
          fetchProjectDetails();
        }}
      />

    </div>
  );
};

export default ProjectDetailsPage;
