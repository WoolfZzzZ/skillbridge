import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { proposalService } from '../services/proposalService.js';
import { useToast } from '../context/ToastContext.jsx';
import { Send, DollarSign, Clock, AlertCircle, Loader2, ArrowRight, Trash2, CheckCircle2, XCircle, Search } from 'lucide-react';

const MyProposalsPage = () => {
  const { toast } = useToast();
  const [proposals, setProposals] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(null);

  const fetchProposals = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await proposalService.getMyProposals();
      if (res.success && res.data) {
        setProposals(res.data.proposals || []);
      } else {
        setError(res.error || 'Failed to fetch proposals');
      }
    } catch (err) {
      setError(err.error || 'Error loading submitted proposals');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProposals();
  }, []);

  const handleWithdraw = async (id, projectTitle) => {
    if (!window.confirm(`Are you sure you want to withdraw your proposal for "${projectTitle}"?`)) return;
    setActionLoading(id);
    try {
      const res = await proposalService.withdrawProposal(id);
      if (res.success) {
        toast.success('Proposal withdrawn successfully');
        fetchProposals();
      } else {
        toast.error(res.error || 'Failed to withdraw proposal');
      }
    } catch (err) {
      toast.error(err.error || 'Error withdrawing proposal');
    } finally {
      setActionLoading(null);
    }
  };

  const statusStyles = {
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    ACCEPTED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
    WITHDRAWN: 'bg-slate-100 text-slate-600 border-slate-200'
  };

  const filteredProposals = proposals.filter(p => {
    if (filter === 'ALL') return true;
    return p.status === filter;
  });

  const tabs = [
    { label: 'All Proposals', value: 'ALL' },
    { label: 'Pending', value: 'PENDING' },
    { label: 'Accepted', value: 'ACCEPTED' },
    { label: 'Rejected', value: 'REJECTED' },
    { label: 'Withdrawn', value: 'WITHDRAWN' }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-200 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">My Submitted Proposals</h1>
          <p className="text-sm text-slate-500">Track and manage all your active and past freelance bids</p>
        </div>
        <Link
          to="/marketplace"
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-md transition active:scale-95"
        >
          <Search className="w-4 h-4" />
          <span>Find More Projects</span>
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setFilter(tab.value)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
              filter === tab.value
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Error alert */}
      {error && (
        <div className="bg-rose-50 border-l-4 border-rose-500 p-4 rounded-r-lg flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-rose-700">{error}</p>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="min-h-[40vh] flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
          <p className="text-sm text-slate-500 font-medium">Loading your proposals...</p>
        </div>
      ) : filteredProposals.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Send className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No proposals found</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            {filter === 'ALL'
              ? "You haven't submitted any proposals yet. Browse the marketplace and submit your first proposal today!"
              : `You don't have any proposals with status "${filter}".`}
          </p>
          <div className="pt-2">
            <Link
              to="/marketplace"
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition"
            >
              <Search className="w-4 h-4" />
              <span>Browse Open Projects</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredProposals.map((proposal) => (
            <div
              key={proposal._id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border tracking-wide uppercase ${
                      statusStyles[proposal.status] || 'bg-slate-100 text-slate-600'
                    }`}>
                      {proposal.status}
                    </span>
                    <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                      {proposal.project?.category}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 hover:text-indigo-600 transition">
                    <Link to={`/projects/${proposal.project?._id}`}>{proposal.project?.title}</Link>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Client: <span className="font-semibold text-slate-700">{proposal.project?.client?.name}</span>
                  </p>
                </div>

                {/* Specs */}
                <div className="flex items-center space-x-4 text-xs font-semibold text-slate-600 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200/80">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Your Bid</span>
                    <div className="flex items-center text-emerald-600 font-bold">
                      <DollarSign className="w-3.5 h-3.5" />
                      <span>{proposal.bidAmount?.toLocaleString()}</span>
                    </div>
                  </div>
                  <span className="text-slate-300">|</span>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Delivery</span>
                    <div className="flex items-center text-slate-700 font-bold">
                      <Clock className="w-3.5 h-3.5 text-slate-400 mr-1" />
                      <span>{proposal.estimatedDays} days</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Cover Letter preview */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs text-slate-600 line-clamp-2">
                <span className="font-semibold text-slate-700">Pitch: </span>
                {proposal.coverLetter}
              </div>

              {/* Footer controls */}
              <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs text-slate-400">
                <span>Submitted on {new Date(proposal.createdAt).toLocaleDateString()}</span>

                <div className="flex items-center space-x-2">
                  <Link
                    to={`/projects/${proposal.project?._id}`}
                    className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold transition"
                  >
                    <span>View Project</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  {proposal.status === 'PENDING' && (
                    <button
                      type="button"
                      disabled={actionLoading === proposal._id}
                      onClick={() => handleWithdraw(proposal._id, proposal.project?.title)}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Withdraw Bid</span>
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

export default MyProposalsPage;
