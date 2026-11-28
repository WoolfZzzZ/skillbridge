import React from 'react';
import { DollarSign, Clock, CheckCircle2, XCircle, User, Calendar, Award } from 'lucide-react';

const ProposalCard = ({ proposal, isProjectOwner, isProjectOpen, onAccept, onReject, actionLoading }) => {
  const statusStyles = {
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    ACCEPTED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
    WITHDRAWN: 'bg-slate-100 text-slate-600 border-slate-200'
  };

  const isPending = proposal.status === 'PENDING';
  const isLoading = actionLoading === proposal._id;

  return (
    <div className={`p-6 rounded-2xl border transition-all ${
      proposal.status === 'ACCEPTED' 
        ? 'bg-emerald-50/40 border-emerald-300 ring-2 ring-emerald-500/20' 
        : 'bg-white border-slate-200 shadow-sm'
    }`}>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
        
        {/* Freelancer Profile */}
        <div className="flex items-center space-x-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white flex items-center justify-center font-bold text-sm shadow-sm">
            {proposal.freelancer?.name?.charAt(0) || 'F'}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h4 className="text-sm font-bold text-slate-900">{proposal.freelancer?.name || 'Freelancer'}</h4>
              {proposal.freelancer?.hourlyRate > 0 && (
                <span className="text-[11px] text-slate-400 font-medium">(${proposal.freelancer.hourlyRate}/hr)</span>
              )}
            </div>
            <p className="text-xs text-slate-500">{proposal.freelancer?.email}</p>
          </div>
        </div>

        {/* Status Badge & Created Time */}
        <div className="flex items-center space-x-3">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border tracking-wide uppercase ${
            statusStyles[proposal.status] || 'bg-slate-100 text-slate-600'
          }`}>
            {proposal.status}
          </span>
          <span className="text-[11px] text-slate-400">
            {new Date(proposal.createdAt).toLocaleDateString()}
          </span>
        </div>

      </div>

      {/* Bid Specs Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 my-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 text-xs">
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Proposed Bid</span>
          <div className="flex items-center space-x-0.5 font-extrabold text-emerald-600 text-sm mt-0.5">
            <DollarSign className="w-4 h-4 -mr-0.5" />
            <span>{proposal.bidAmount?.toLocaleString()}</span>
          </div>
        </div>

        <div>
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Estimated Time</span>
          <div className="flex items-center space-x-1 font-bold text-slate-800 text-sm mt-0.5">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>{proposal.estimatedDays} days</span>
          </div>
        </div>

        {proposal.freelancer?.skills?.length > 0 && (
          <div className="col-span-2 sm:col-span-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Top Skills</span>
            <div className="flex flex-wrap gap-1 mt-1">
              {proposal.freelancer.skills.slice(0, 3).map((s, idx) => (
                <span key={idx} className="text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-600">
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Cover Letter */}
      <div className="space-y-1">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Cover Letter</span>
        <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50/50 p-3 rounded-xl border border-slate-100">
          {proposal.coverLetter}
        </p>
      </div>

      {/* Client Owner Action Controls */}
      {isProjectOwner && isProjectOpen && isPending && (
        <div className="border-t border-slate-100 pt-4 mt-4 flex items-center justify-end space-x-2">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => onReject(proposal._id)}
            className="inline-flex items-center space-x-1 px-3.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition disabled:opacity-50"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Reject</span>
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => onAccept(proposal._id)}
            className="inline-flex items-center space-x-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition disabled:opacity-50 active:scale-95"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Accept & Hire</span>
          </button>
        </div>
      )}

    </div>
  );
};

export default ProposalCard;
