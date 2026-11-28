import React, { useState } from 'react';
import { proposalService } from '../../services/proposalService.js';
import { X, Send, DollarSign, Clock, AlertCircle, Loader2, FileText, CheckCircle2 } from 'lucide-react';

const ProposalFormModal = ({ project, isOpen, onClose, onSuccess }) => {
  const [bidAmount, setBidAmount] = useState(project?.budget || '');
  const [estimatedDays, setEstimatedDays] = useState('7');
  const [coverLetter, setCoverLetter] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !project) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!bidAmount || !estimatedDays || !coverLetter) {
      setError('Please fill in all proposal fields.');
      return;
    }

    if (Number(bidAmount) <= 0) {
      setError('Bid amount must be greater than $0.');
      return;
    }

    if (Number(estimatedDays) < 1) {
      setError('Estimated delivery days must be at least 1.');
      return;
    }

    if (coverLetter.trim().length < 20) {
      setError('Cover letter must be at least 20 characters long.');
      return;
    }

    setLoading(true);
    try {
      const res = await proposalService.submitProposal(project._id, {
        bidAmount: Number(bidAmount),
        estimatedDays: Number(estimatedDays),
        coverLetter: coverLetter.trim()
      });

      if (res.success) {
        onSuccess(res.data?.proposal);
        onClose();
      } else {
        setError(res.error || 'Failed to submit proposal');
      }
    } catch (err) {
      setError(err.error || err.message || 'Error submitting proposal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in duration-200">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div>
            <h2 className="text-base font-bold text-slate-900">Submit Your Proposal</h2>
            <p className="text-xs text-slate-500 truncate max-w-xs">{project.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          {error && (
            <div className="bg-rose-50 border-l-4 border-rose-500 p-3 rounded-r-lg flex items-start space-x-2.5">
              <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-rose-700">{error}</p>
            </div>
          )}

          {/* Project Reference Info */}
          <div className="bg-indigo-50/60 rounded-xl p-3 border border-indigo-100 flex items-center justify-between text-xs">
            <span className="text-indigo-900 font-medium">Client's Budget:</span>
            <span className="font-extrabold text-indigo-700">${project.budget} USD</span>
          </div>

          {/* Bid Amount & Estimated Days */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Your Bid ($ USD) *
              </label>
              <div className="relative rounded-lg shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <DollarSign className="w-4 h-4" />
                </div>
                <input
                  type="number"
                  min="1"
                  required
                  value={bidAmount}
                  onChange={(e) => setBidAmount(e.target.value)}
                  placeholder="e.g. 1000"
                  className="block w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Delivery (Days) *
              </label>
              <div className="relative rounded-lg shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Clock className="w-4 h-4" />
                </div>
                <input
                  type="number"
                  min="1"
                  required
                  value={estimatedDays}
                  onChange={(e) => setEstimatedDays(e.target.value)}
                  placeholder="7"
                  className="block w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />
              </div>
            </div>
          </div>

          {/* Cover Letter */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Cover Letter / Pitch *
              </label>
              <span className="text-[10px] text-slate-400">Min 20 characters</span>
            </div>
            <textarea
              rows={5}
              required
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Describe your qualifications, approach to the task, past relevant projects, and why you are the best fit..."
              className="block w-full p-3 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
            />
            <span className="text-[10px] text-slate-400 mt-1 block text-right">
              {coverLetter.length} characters
            </span>
          </div>

          {/* Modal Actions */}
          <div className="flex justify-end space-x-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center space-x-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md transition disabled:opacity-50 active:scale-95"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Proposal</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};

export default ProposalFormModal;
