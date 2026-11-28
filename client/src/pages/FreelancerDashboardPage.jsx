import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardService } from '../services/dashboardService.js';
import StatCard from '../components/dashboard/StatCard.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import {
  Send,
  Clock,
  CheckCircle2,
  PlayCircle,
  Award,
  Search,
  ArrowRight,
  Loader2,
  AlertCircle,
  Briefcase,
  DollarSign,
  Calendar,
  Sparkles,
  ExternalLink
} from 'lucide-react';

const FreelancerDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await dashboardService.getFreelancerDashboard();
      if (res.success && res.data) {
        setData(res.data);
      } else {
        setError(res.error || 'Failed to load freelancer dashboard');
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
        <p className="text-xs text-slate-500 font-medium">Aggregating freelancer career stats...</p>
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
        <p className="text-xs text-slate-500">{error || 'Could not load freelancer metrics.'}</p>
        <button
          onClick={fetchDashboard}
          className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-500 transition"
        >
          Try Again
        </button>
      </div>
    );
  }

  const { metrics, activeProjects = [], recentProposals = [], recommendedProjects = [] } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Top Banner / Welcome */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-200 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Freelancer Workbench</h1>
          <p className="text-sm text-slate-500 mt-0.5">Track your submitted bids, active assignments, and recommended projects</p>
        </div>
        <div className="flex items-center space-x-3">
          <Link
            to="/marketplace"
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-100 transition active:scale-95"
          >
            <Search className="w-4 h-4" />
            <span>Discover Projects</span>
          </Link>
          <Link
            to="/my-proposals"
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
          >
            <Send className="w-4 h-4 text-slate-500" />
            <span>My Proposals</span>
          </Link>
        </div>
      </div>

      {/* Metrics Row (5 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
        <StatCard
          title="Total Proposals"
          value={metrics.totalProposals || 0}
          icon={Send}
          color="indigo"
          subtitle="All submitted bids"
        />
        <StatCard
          title="Pending Bids"
          value={metrics.pendingProposals || 0}
          icon={Clock}
          color="amber"
          subtitle="Awaiting client review"
        />
        <StatCard
          title="Accepted Bids"
          value={metrics.acceptedProposals || 0}
          icon={CheckCircle2}
          color="emerald"
          subtitle="Won contracts"
        />
        <StatCard
          title="Active Projects"
          value={metrics.activeProjects || 0}
          icon={PlayCircle}
          color="purple"
          subtitle="Currently building"
        />
        <StatCard
          title="Completed"
          value={metrics.completedProjects || 0}
          icon={Award}
          color="blue"
          subtitle="Successfully delivered"
        />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Columns: Active Contracts & Recent Proposals */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Active Projects Being Built */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center space-x-2">
              <PlayCircle className="w-5 h-5 text-indigo-600" />
              <span>Active Contracts (In Progress)</span>
            </h2>

            {activeProjects.length === 0 ? (
              <div className="py-8 text-center text-slate-400 bg-slate-50/50 rounded-xl border border-slate-100">
                <Briefcase className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-medium">No projects currently in progress.</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Apply to available projects on the marketplace to win your next gig.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {activeProjects.map((project) => (
                  <div key={project._id} className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <Link
                        to={`/projects/${project._id}`}
                        className="text-sm font-bold text-slate-900 hover:text-indigo-600 transition"
                      >
                        {project.title}
                      </Link>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="font-semibold text-emerald-600">${project.budget?.toLocaleString()}</span>
                        <span>&bull;</span>
                        <span>Client: {project.client?.name || 'Client'}</span>
                        <span>&bull;</span>
                        <span className="flex items-center text-slate-400">
                          <Calendar className="w-3.5 h-3.5 mr-1" />
                          Due: {new Date(project.deadline).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <Link
                      to={`/projects/${project._id}`}
                      className="px-3.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition shrink-0 flex items-center space-x-1"
                    >
                      <span>Workspace</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Submitted Proposals */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center space-x-2">
                <Send className="w-5 h-5 text-indigo-600" />
                <span>Recent Proposals Submitted</span>
              </h2>
              <Link
                to="/my-proposals"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center space-x-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentProposals.length === 0 ? (
              <div className="py-8 text-center text-slate-400">
                <p className="text-xs">You have not submitted any proposals yet.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentProposals.map((prop) => (
                  <div key={prop._id} className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <Link
                        to={`/projects/${prop.project?._id}`}
                        className="text-sm font-semibold text-slate-900 hover:text-indigo-600 transition"
                      >
                        {prop.project?.title || 'Project'}
                      </Link>
                      <div className="flex items-center space-x-3 text-xs text-slate-500">
                        <span className="font-semibold text-emerald-600">${prop.bidAmount}</span>
                        <span>&bull;</span>
                        <span>{prop.estimatedDays} days turnaround</span>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center space-x-2">
                      <StatusBadge status={prop.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Right Column (1 Col): Recommended Projects */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <span>Recommended For You</span>
              </h2>
              <Link to="/marketplace" className="text-xs font-semibold text-indigo-600 hover:underline">
                Explore
              </Link>
            </div>

            {recommendedProjects.length === 0 ? (
              <div className="text-center py-6 text-slate-400">
                <p className="text-xs">No matching projects found right now.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recommendedProjects.map((p) => (
                  <div key={p._id} className="py-3.5 space-y-1.5">
                    <Link
                      to={`/projects/${p._id}`}
                      className="text-xs font-bold text-slate-900 hover:text-indigo-600 transition block line-clamp-1"
                    >
                      {p.title}
                    </Link>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-emerald-600">${p.budget?.toLocaleString()}</span>
                      <span className="text-slate-400 text-[11px]">{p.category}</span>
                    </div>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {p.skillsRequired?.slice(0, 3).map((skill, i) => (
                        <span key={i} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-medium">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
};

export default FreelancerDashboardPage;
