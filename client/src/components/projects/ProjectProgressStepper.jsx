import React from 'react';
import { CheckCircle2, Clock, AlertTriangle, Layers, PlayCircle, Award } from 'lucide-react';

const ProjectProgressStepper = ({ status }) => {
  if (status === 'CANCELLED') {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center space-x-3 text-rose-800">
        <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
        <div className="text-xs">
          <span className="font-bold">Project Cancelled:</span> This project was cancelled by the client owner. Work has ceased.
        </div>
      </div>
    );
  }

  const steps = [
    { key: 'OPEN', label: 'Proposals Open', desc: 'Accepting bids from talent', icon: Layers },
    { key: 'IN_PROGRESS', label: 'In Progress', desc: 'Contract awarded & active', icon: PlayCircle },
    { key: 'COMPLETED', label: 'Delivered & Complete', desc: 'Deliverables verified', icon: Award }
  ];

  const getStepIndex = (s) => {
    switch (s) {
      case 'OPEN':
        return 0;
      case 'IN_PROGRESS':
        return 1;
      case 'COMPLETED':
        return 2;
      default:
        return 0;
    }
  };

  const currentIndex = getStepIndex(status);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-5">Workflow Lifecycle</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative">
        {steps.map((step, idx) => {
          const isDone = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          const StepIcon = step.icon;

          return (
            <div
              key={step.key}
              className={`p-4 rounded-xl border transition-all ${
                isCurrent
                  ? 'bg-indigo-50/70 border-indigo-200 shadow-sm ring-2 ring-indigo-500/20'
                  : isDone
                  ? 'bg-emerald-50/50 border-emerald-200 text-slate-700'
                  : 'bg-slate-50/50 border-slate-200/80 text-slate-400'
              }`}
            >
              <div className="flex items-center space-x-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold text-xs ${
                    isCurrent
                      ? 'bg-indigo-600 text-white'
                      : isDone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="w-5 h-5" /> : <StepIcon className="w-5 h-5" />}
                </div>
                <div>
                  <h4 className={`text-xs font-bold ${isCurrent ? 'text-indigo-950' : isDone ? 'text-slate-900' : 'text-slate-500'}`}>
                    {step.label}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">{step.desc}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ProjectProgressStepper;
