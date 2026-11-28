import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { projectService } from '../services/projectService.js';
import { useToast } from '../context/ToastContext.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import { PlusCircle, Eye, Edit2, Trash2, Calendar, DollarSign, MessageSquare, AlertCircle, Loader2, CheckCircle2, XCircle } from 'lucide-react';

const MyProjectsPage = () => {
  const { toast } = useToast();
  const [projects, setProjects] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(null);

  const fetchProjects = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await projectService.getMyProjects({ status: statusFilter });
      if (res.success && res.data) {
        setProjects(res.data.projects);
      } else {
        setError(res.error || 'Failed to fetch projects');
      }
    } catch (err) {
      setError(err.error || 'Error loading projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [statusFilter]);

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Are you sure you want to cancel or delete "${title}"?`)) return;
    setActionLoading(id);
    try {
      const res = await projectService.deleteProject(id);
      if (res.success) {
        toast.success(`Project "${title}" was removed or cancelled.`);
        fetchProjects();
      } else {
        toast.error(res.error || 'Failed to delete project');
      }
    } catch (err) {
      toast.error(err.error || 'Error deleting project');
    } finally {
      setActionLoading(null);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    if (!window.confirm(`Are you sure you want to mark this project as ${newStatus}?`)) return;
    setActionLoading(id);
    try {
      const res = await projectService.updateProjectStatus(id, newStatus);
      if (res.success) {
        toast.success(`Project transitioned to ${newStatus}`);
        fetchProjects();
      } else {
        toast.error(res.error || 'Failed to update status');
      }
    } catch (err) {
      toast.error(err.error || 'Failed to update status');
    } finally {
      setActionLoading(null);
    }
  };

  const tabs = [
    { label: 'All Projects', value: 'ALL' },
    { label: 'Open', value: 'OPEN' },
    { label: 'In Progress', value: 'IN_PROGRESS' },
    { label: 'Completed', value: 'COMPLETED' },
    { label: 'Cancelled', value: 'CANCELLED' }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-200 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">My Posted Projects</h1>
          <p className="text-sm text-slate-500">Track and manage your project lifecycle, proposals, and freelance milestones</p>
        </div>
        <Link
          to="/create-project"
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-md transition active:scale-95"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Post a New Project</span>
        </Link>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {tabs.map(tab => (
          <button
            key={tab.value}
            onClick={() => setStatusFilter(tab.value)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
              statusFilter === tab.value
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Error state */}
      {error && (
        <div className="bg-rose-50 border-l-4 border-rose-500 p-4 rounded-r-lg flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-rose-700">{error}</p>
        </div>
      )}

      {/* Loading state */}
      {loading ? (
        <div className="min-h-[40vh] flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
          <p className="text-sm text-slate-500 font-medium">Fetching projects...</p>
        </div>
      ) : projects.length === 0 ? (
        /* Empty State */
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <PlusCircle className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No projects found</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            {statusFilter === 'ALL'
              ? "You haven't posted any projects yet. Create a project to start receiving proposals from top freelancers."
              : `You don't have any projects with status "${statusFilter}".`}
          </p>
          <div className="pt-2">
            <Link
              to="/create-project"
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Post Your First Project</span>
            </Link>
          </div>
        </div>
      ) : (
        /* Project Cards List */
        <div className="grid grid-cols-1 gap-4">
          {projects.map((project) => (
            <div
              key={project._id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2.5">
                    <StatusBadge status={project.status} />
                    <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                      {project.category}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 hover:text-indigo-600 transition">
                    <Link to={`/projects/${project._id}`}>{project.title}</Link>
                  </h3>
                </div>

                {/* Right side stats */}
                <div className="flex items-center space-x-4 text-xs font-semibold text-slate-600 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200/80">
                  <div className="flex items-center space-x-1 text-slate-800">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                    <span>${project.budget}</span>
                  </div>
                  <span className="text-slate-300">|</span>
                  <div className="flex items-center space-x-1">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span>Due {new Date(project.deadline).toLocaleDateString()}</span>
                  </div>
                  <span className="text-slate-300">|</span>
                  <div className="flex items-center space-x-1 text-indigo-600">
                    <MessageSquare className="w-4 h-4" />
                    <span>{project.proposalsCount || 0} Proposals</span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                {project.description}
              </p>

              {/* Skills tags */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {project.skillsRequired?.map((skill, index) => (
                  <span
                    key={index}
                    className="text-[11px] font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md"
                  >
                    {skill}
                  </span>
                ))}
              </div>

              {/* Action Controls */}
              <div className="border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] text-slate-400">
                  Posted on {new Date(project.createdAt).toLocaleDateString()}
                </span>

                <div className="flex items-center space-x-2">
                  <Link
                    to={`/projects/${project._id}`}
                    className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-500" />
                    <span>View</span>
                  </Link>

                  {/* Edit allowed only if not COMPLETED or CANCELLED */}
                  {!['COMPLETED', 'CANCELLED'].includes(project.status) && (
                    <Link
                      to={`/edit-project/${project._id}`}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Edit</span>
                    </Link>
                  )}

                  {/* Mark Completed if IN_PROGRESS */}
                  {project.status === 'IN_PROGRESS' && (
                    <button
                      type="button"
                      disabled={actionLoading === project._id}
                      onClick={() => handleStatusChange(project._id, 'COMPLETED')}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Complete</span>
                    </button>
                  )}

                  {/* Cancel / Delete */}
                  {!['COMPLETED', 'CANCELLED'].includes(project.status) && (
                    <button
                      type="button"
                      disabled={actionLoading === project._id}
                      onClick={() => handleDelete(project._id, project.title)}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{project.status === 'IN_PROGRESS' ? 'Cancel Project' : 'Delete'}</span>
                    </button>
                  )}
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  );
};

export default MyProjectsPage;
