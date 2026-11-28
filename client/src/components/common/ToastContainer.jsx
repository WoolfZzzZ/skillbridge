import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../context/ToastContext.jsx';
import { X, Sparkles, CheckCircle2, AlertCircle, AlertTriangle, Info, ArrowRight } from 'lucide-react';

const ToastContainer = () => {
  const { toasts, dismissToast } = useToast();
  const navigate = useNavigate();

  if (!toasts || toasts.length === 0) return null;

  const getToastIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-rose-500" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'proposal':
        return <Sparkles className="w-5 h-5 text-indigo-500" />;
      case 'info':
      default:
        return <Info className="w-5 h-5 text-blue-500" />;
    }
  };

  const getToastBorder = (type) => {
    switch (type) {
      case 'success':
        return 'border-l-4 border-l-emerald-500';
      case 'error':
        return 'border-l-4 border-l-rose-500';
      case 'warning':
        return 'border-l-4 border-l-amber-500';
      case 'proposal':
        return 'border-l-4 border-l-indigo-500';
      case 'info':
      default:
        return 'border-l-4 border-l-blue-500';
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col space-y-3 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto bg-white rounded-2xl shadow-2xl border border-slate-200/90 p-4 ${getToastBorder(
            toast.type
          )} flex items-start space-x-3 transition-all transform animate-in slide-in-from-bottom-5 duration-200`}
        >
          <div className="shrink-0 mt-0.5">{getToastIcon(toast.type)}</div>
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-bold text-slate-900">{toast.title}</h4>
            <p className="text-xs text-slate-600 mt-0.5 line-clamp-2 leading-relaxed">
              {toast.message}
            </p>
            {toast.link && (
              <button
                onClick={() => {
                  dismissToast(toast.id);
                  navigate(toast.link);
                }}
                className="mt-2 inline-flex items-center space-x-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition"
              >
                <span>View Details</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
          <button
            onClick={() => dismissToast(toast.id)}
            className="shrink-0 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

export default ToastContainer;
