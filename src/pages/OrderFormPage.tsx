import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Bot, BadgePercent, CalendarClock, MessageSquareCode, FileUp, Sparkle, AlertTriangle } from 'lucide-react';
import confetti from 'canvas-confetti';

const MAX_ACTIVE_ORDERS = 2;

export const OrderFormPage: React.FC = () => {
  const { categoryId } = useParams<{ categoryId: string }>();
  const { categories, currentUser, createOrder, orders } = useApp();
  const navigate = useNavigate();

  // Count user's currently active orders (Pending or Accepted)
  const userActiveOrders = orders.filter(
    o => o.userId === currentUser?.uid && (o.status === 'Pending' || o.status === 'Accepted')
  );
  const reachedLimit = userActiveOrders.length >= MAX_ACTIVE_ORDERS;

  const selectedCategory = categories.find(c => c.id === categoryId);

  // Form States
  const [discordId, setDiscordId] = useState('');
  const [serviceType, setServiceType] = useState('Moderation Bot');
  const [description, setDescription] = useState('');
  const [budget, setBudget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    // Wait for categories to load before deciding to redirect
    if (categories.length === 0) return;

    if (!selectedCategory) {
      navigate('/categories');
      return;
    }
    if (!selectedCategory.available) {
      navigate('/categories');
      return;
    }
    // Set default service type based on category
    if (categoryId === 'cat-vps-hosting' || categoryId === 'cat-hosting') {
      setServiceType('Node.js Starter VPS');
    } else if (categoryId === 'cat-custom-bot') {
      setServiceType('Moderation & Admin');
    } else {
      // For admin-created categories, use the category title as default service type
      setServiceType(selectedCategory.title);
    }
  }, [currentUser, navigate, selectedCategory, categoryId, categories.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!discordId || !description || !budget || !deadline) {
      return setError('Please fill out all compulsory fields.');
    }

    setLoading(true);

    try {
      const newOrder = await createOrder({
        discordId,
        category: selectedCategory?.title || 'Custom Application',
        serviceType,
        description,
        budget: '₨ ' + budget,
        deadline,
      });

      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#8b5cf6', '#3b82f6', '#10b981'],
      });

      navigate(`/chats/${newOrder.id}`);
    } catch (err: any) {
      setError(err.message || 'Error executing order creation');
      setLoading(false);
    }
  };

  if (!selectedCategory) return null;

  const typeOptions = (categoryId === 'cat-vps-hosting' || categoryId === 'cat-hosting')
    ? ['Node.js Starter VPS', 'Python Premium Host', '24/7 Java Engine', 'Dedicated VPS']
    : categoryId === 'cat-custom-bot'
    ? ['Moderation & Admin', 'Music/Audio Streaming', 'Economy System', 'Verification Dashboard', 'Multi-purpose ticket bot']
    : [selectedCategory.title, 'Custom Configuration', 'Standard Setup', 'Premium Setup'];

  return (
    <div className="min-h-screen bg-[#0f172a] text-white pt-24 pb-12 px-4 flex justify-center">
      <div className="max-w-xl w-full">
        <div className="bg-[#111827] border border-white/10 rounded-3xl p-8 backdrop-blur-xl relative">
          <div className="absolute -top-3 -right-3 p-3 bg-purple-500/20 border border-purple-400/20 rounded-2xl animate-bounce">
            <Sparkle className="w-5 h-5 text-purple-400" />
          </div>

          <h2 className="text-xl font-extrabold text-white mb-1">
            Build {selectedCategory.title}
          </h2>
          <p className="text-xs text-gray-400 mb-6">
            Detailed criteria allows support configurations to run seamlessly.
          </p>

          {reachedLimit && (
            <div className="mb-5 p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/30 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="text-yellow-300 font-bold mb-1">Order limit reached</p>
                <p className="text-yellow-200/80 leading-relaxed">
                  You already have <b>{userActiveOrders.length}</b> active order(s). Maximum <b>{MAX_ACTIVE_ORDERS}</b> active orders are allowed per user. Please complete or close an existing chat before creating a new one.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-2">
                Discord Username / ID
              </label>
              <div className="relative">
                <Bot className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  value={discordId}
                  onChange={(e) => setDiscordId(e.target.value)}
                  placeholder="Ex: wumpus#1337 or 123456789"
                  className="w-full bg-slate-800/40 border border-slate-700 hover:border-slate-600 focus:border-purple-500 rounded-xl py-3 pl-11 pr-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-2">
                Service Classification
              </label>
              <div className="relative">
                <BadgePercent className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
                <select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  className="w-full bg-slate-800/40 border border-slate-700 hover:border-slate-600 focus:border-purple-500 rounded-xl py-3 pl-11 pr-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all appearance-none"
                >
                  {typeOptions.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-2">
                Detailed Description
              </label>
              <div className="relative">
                <MessageSquareCode className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe all your requirements, features, and integrations..."
                  rows={5}
                  className="w-full bg-slate-800/40 border border-slate-700 hover:border-slate-600 focus:border-purple-500 rounded-xl py-3 pl-11 pr-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all resize-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-2">
                  Budget (PKR)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-3.5 text-gray-500 font-bold">₨</span>
                  <input
                    type="number"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder="4000"
                    className="w-full bg-slate-800/40 border border-slate-700 hover:border-slate-600 focus:border-purple-500 rounded-xl py-3 pl-11 pr-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-2">
                  Deadline Date
                </label>
                <div className="relative">
                  <CalendarClock className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full bg-slate-800/40 border border-slate-700 hover:border-slate-600 focus:border-purple-500 rounded-xl py-3 pl-11 pr-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-2">
                Attachments (Optional)
              </label>
              <div className="relative">
                <FileUp className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
                <input
                  type="file"
                  className="w-full bg-slate-800/40 border border-slate-700 hover:border-slate-600 focus:border-purple-500 rounded-xl py-3 pl-11 pr-4 text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-purple-500/10 file:text-purple-400 hover:file:bg-purple-500/20 transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || reachedLimit}
              className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:from-slate-700 disabled:to-slate-700 disabled:cursor-not-allowed text-white font-bold py-4 rounded-xl transition-all duration-300 shadow-lg shadow-purple-500/20 flex items-center justify-center gap-2"
            >
              {loading ? 'Processing...' : reachedLimit ? `Limit Reached (${MAX_ACTIVE_ORDERS} max)` : 'Submit Order Request'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
