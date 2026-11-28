import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardService } from '../services/dashboardService.js';
import StatCard from '../components/dashboard/StatCard.jsx';
import ActivityFeed from '../components/dashboard/ActivityFeed.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import {
  Briefcase,
  FolderOpen,
  PlayCircle,
  CheckCircle2,
  Users,
  PlusCircle,
  ArrowRight,
  Loader2,
  AlertCircle,
  ExternalLink,
  DollarSign,
  Calendar
} from 'lucide-react';

const ClientDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await dashboardService.getClientDashboard();
      if (res.success && res.data) {
        setData(res.data);
      } else {
        setError(res.error || 'Failed to load client dashboard');
      }
    } catch (err) {
      setError(err.error || 'Network error fetching dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Aggregating client analytics...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Dashboard Unavailable</h2>
        <p className="text-xs text-slate-500">{error || 'Could not load dashboard metrics.'}</p>
        <button
          onClick={fetchDashboard}
          className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-500 transition"
        >
          Try Again
        </button>
      </div>
    );
  }

  const { metrics, recentProjects = [], recentProposals = [], recentEvents = [] } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Top Banner / Welcome */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-200 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Client Executive Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Overview of your posted projects, incoming proposals, and talent activity</p>
        </div>
        <div className="flex items-center space-x-3">
          <Link
            to="/create-project"
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-100 transition active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Post New Project</span>
          </Link>
          <Link
            to="/my-projects"
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
          >
            <Briefcase className="w-4 h-4 text-slate-500" />
            <span>My Projects</span>
          </Link>
        </div>
      </div>

      {/* Metrics Row (5 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
        <StatCard
          title="Total Projects"
          value={metrics.totalProjects || 0}
          icon={Briefcase}
          color="indigo"
          subtitle="All created projects"
        />
        <StatCard
          title="Open for Bids"
          value={metrics.openProjects || 0}
          icon={FolderOpen}
          color="amber"
          subtitle="Active marketplace listings"
        />
        <StatCard
          title="In Progress"
          value={metrics.activeProjects || 0}
          icon={PlayCircle}
          color="purple"
          subtitle="Assigned & being built"
        />
        <StatCard
          title="Completed"
          value={metrics.completedProjects || 0}
          icon={CheckCircle2}
          color="emerald"
          subtitle="Successfully delivered"
        />
        <StatCard
          title="Total Proposals"
          value={metrics.totalProposalsReceived || 0}
          icon={Users}
          color="blue"
          subtitle="Received across projects"
        />
      </div>

      {/* Main Grid: Projects & Proposals vs Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Columns: Projects & Proposals */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Active / Recent Projects */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center space-x-2">
                <Briefcase className="w-5 h-5 text-indigo-600" />
                <span>Recent Projects</span>
              </h2>
              <Link
                to="/my-projects"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center space-x-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentProjects.length === 0 ? (
              <div className="py-10 text-center border-2 border-dashed border-slate-200 rounded-xl space-y-3">
                <Briefcase className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500 font-medium">You have not posted any projects yet.</p>
                <Link
                  to="/create-project"
                  className="inline-flex items-center space-x-1 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  <span>Create your first project</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentProjects.map((p) => (
                  <div key={p._id} className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <Link
                        to={`/projects/${p._id}`}
                        className="text-sm font-bold text-slate-900 hover:text-indigo-600 transition"
                      >
                        {p.title}
                      </Link>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                        <span className="font-semibold text-slate-600 flex items-center">
                          <DollarSign className="w-3.5 h-3.5 text-emerald-600 -mr-0.5" />
                          ${p.budget?.toLocaleString()}
                        </span>
                        <span>&bull;</span>
                        <span>{p.category}</span>
                        <span>&bull;</span>
                        <span className="font-medium text-indigo-600">{p.proposalsCount || 0} proposals</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3 shrink-0">
                      <StatusBadge status={p.status} />
                      <Link
                        to={`/projects/${p._id}`}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-slate-50 transition"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Received Proposals */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center space-x-2">
                <Users className="w-5 h-5 text-indigo-600" />
                <span>Recent Received Proposals</span>
              </h2>
            </div>

            {recentProposals.length === 0 ? (
              <div className="py-8 text-center text-slate-400">
                <p className="text-xs">No proposals received yet.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentProposals.map((prop) => (
                  <div key={prop._id} className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-slate-900">
                          {prop.freelancer?.name || 'Freelancer'}
                        </span>
                        <span className="text-xs text-slate-400">applied to</span>
                        <span className="text-xs font-semibold text-indigo-600 truncate max-w-xs">
                          {prop.project?.title}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3 text-xs text-slate-500">
                        <span className="font-semibold text-emerald-600">${prop.bidAmount}</span>
                        <span>&bull;</span>
                        <span>{prop.estimatedDays} days delivery</span>
                        <span>&bull;</span>
                        <StatusBadge status={prop.status} />
                      </div>
                    </div>

                    <Link
                      to={`/projects/${prop.project?._id}`}
                      className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition shrink-0"
                    >
                      Review Proposal
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Right Column (1 Col): Activity Feed & Summary */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Recent Activity</h2>
            <ActivityFeed events={recentEvents} />
          </div>
        </div>

      </div>

    </div>
  );
};

export default ClientDashboardPage;
