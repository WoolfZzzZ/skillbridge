import React from 'react';
import { Clock, PlusCircle, CheckCircle2, XCircle, PlayCircle, Send } from 'lucide-react';

const ActivityFeed = ({ events = [] }) => {
  const getActionIcon = (action) => {
    switch (action) {
      case 'PROJECT_CREATED':
        return <PlusCircle className="w-4 h-4 text-indigo-500" />;
      case 'PROPOSAL_SUBMITTED':
        return <Send className="w-4 h-4 text-amber-500" />;
      case 'PROPOSAL_ACCEPTED':
      case 'PROJECT_STARTED':
        return <PlayCircle className="w-4 h-4 text-emerald-500" />;
      case 'PROJECT_COMPLETED':
        return <CheckCircle2 className="w-4 h-4 text-teal-500" />;
      case 'PROPOSAL_REJECTED':
      case 'PROJECT_CANCELLED':
        return <XCircle className="w-4 h-4 text-rose-500" />;
      default:
        return <Clock className="w-4 h-4 text-slate-400" />;
    }
  };

  const formatAction = (event) => {
    const actorName = event.actor?.name || 'User';
    const projectTitle = event.project?.title || 'Project';

    switch (event.action) {
      case 'PROJECT_CREATED':
        return `Created project "${projectTitle}"`;
      case 'PROPOSAL_SUBMITTED':
        return `${actorName} submitted a proposal on "${projectTitle}"`;
      case 'PROPOSAL_ACCEPTED':
        return `Proposal accepted for "${projectTitle}"`;
      case 'PROJECT_STARTED':
        return `Work started on "${projectTitle}"`;
      case 'PROJECT_COMPLETED':
        return `Completed "${projectTitle}"`;
      case 'PROJECT_CANCELLED':
        return `Cancelled "${projectTitle}"`;
      case 'PROPOSAL_REJECTED':
        return `Proposal rejected for "${projectTitle}"`;
      case 'PROPOSAL_WITHDRAWN':
        return `${actorName} withdrew proposal for "${projectTitle}"`;
      default:
        return `Updated "${projectTitle}"`;
    }
  };

  const formatTime = (dateString) => {
    if (!dateString) return '';
    const diff = Date.now() - new Date(dateString).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  if (!events || events.length === 0) {
    return (
      <div className="text-center py-8 text-slate-400">
        <Clock className="w-8 h-8 mx-auto mb-2 opacity-40" />
        <p className="text-xs">No recent activity</p>
      </div>
    );
  }

  return (
    <div className="flow-root">
      <ul className="-mb-4 space-y-4">
        {events.map((event, index) => (
          <li key={event._id || index} className="relative flex items-start space-x-3">
            <div className="relative">
              <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center ring-4 ring-white">
                {getActionIcon(event.action)}
              </div>
              {index !== events.length - 1 && (
                <span className="absolute top-8 left-4 -ml-px h-full w-0.5 bg-slate-200" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1 py-1">
              <p className="text-xs text-slate-700 font-medium leading-relaxed">
                {formatAction(event)}
              </p>
              <span className="text-[10px] text-slate-400 flex items-center mt-1">
                <Clock className="w-3 h-3 mr-1" />
                {formatTime(event.createdAt)}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ActivityFeed;
