import React from 'react';

const StatusBadge = ({ status }) => {
  const styles = {
    OPEN: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    IN_PROGRESS: 'bg-amber-50 text-amber-700 border-amber-200',
    COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200'
  };

  const labels = {
    OPEN: 'Open for Proposals',
    IN_PROGRESS: 'In Progress',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled'
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border tracking-wide uppercase ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
        status === 'OPEN' ? 'bg-indigo-500' :
        status === 'IN_PROGRESS' ? 'bg-amber-500 animate-pulse' :
        status === 'COMPLETED' ? 'bg-emerald-500' : 'bg-rose-500'
      }`}></span>
      {labels[status] || status}
    </span>
  );
};

export default StatusBadge;
