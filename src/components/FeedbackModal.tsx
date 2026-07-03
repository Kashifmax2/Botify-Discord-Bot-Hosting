import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Star, X, CheckSquare, MessageSquare } from 'lucide-react';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ isOpen, onClose, orderId }) => {
  const { submitFeedback } = useApp();
  const [reason, setReason] = useState('Satisfied with speed/result');
  const [suggestion, setSuggestion] = useState('');
  const [helpful, setHelpful] = useState('yes');
  const [expensive, setExpensive] = useState('fair');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitFeedback({
      orderId,
      reason,
      suggestion,
      helpful,
      expensive,
    });
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      onClose();
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm px-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 p-6 rounded-3xl relative shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-slate-500 hover:text-slate-300"
        >
          <X className="w-5 h-5" />
        </button>

        {submitted ? (
          <div className="text-center py-8">
            <div className="w-12 h-12 bg-green-500/10 border border-green-500/30 rounded-xl flex items-center justify-center text-green-400 mx-auto mb-4 animate-bounce">
              <CheckSquare className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Thank You!</h3>
            <p className="text-sm text-slate-400">Your performance reviews improve quality control thresholds.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-1">
                <Star className="w-5 h-5 text-yellow-400 fill-yellow-400/20" />
                Provide Support Review
              </h3>
              <p className="text-xs text-slate-400">Help developers expand operational responsiveness.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Reason for closure
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 focus:border-purple-500 rounded-xl p-3 text-sm text-white"
              >
                <option value="Completed fulfillment">Completed fulfillment</option>
                <option value="Budget restraints">Budget restraints</option>
                <option value="Transitioned priorities">Transitioned priorities</option>
                <option value="Support delays">Support delays</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Was Admin Helpful?
                </label>
                <select
                  value={helpful}
                  onChange={(e) => setHelpful(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-xs text-white"
                >
                  <option value="yes">Yes, extremely</option>
                  <option value="average">Moderately</option>
                  <option value="no">Not helpful</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Pricing Appraisal
                </label>
                <select
                  value={expensive}
                  onChange={(e) => setExpensive(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-xs text-white"
                >
                  <option value="cheap">Very Affordable</option>
                  <option value="fair">Balanced/Fair</option>
                  <option value="overpriced">Premium Rates</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Feature Requests
              </label>
              <div className="relative">
                <MessageSquare className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                <textarea
                  value={suggestion}
                  onChange={(e) => setSuggestion(e.target.value)}
                  placeholder="Suggestions..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm rounded-xl transition-all"
            >
              Submit Evaluation
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
export default FeedbackModal;
