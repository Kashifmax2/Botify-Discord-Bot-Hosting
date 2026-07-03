import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Link } from 'react-router-dom';
import {
  Users, ShoppingCart, MessageCircle, BarChart2,
  CheckCircle, Hourglass, DollarSign, ArrowUpRight,
  AlertTriangle, Trash2, Loader2, X
} from 'lucide-react';
import { collection, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../config/firebase';

export const AdminDashboard: React.FC = () => {
  const { users, orders, chats, feedback } = useApp();
  const [showResetModal, setShowResetModal] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  const handleFactoryReset = async () => {
    if (confirmText !== 'RESET') {
      setResetError('Please type RESET to confirm');
      return;
    }
    setIsResetting(true);
    setResetError('');
    try {
      // Delete all collections except users and categories
      const collectionsToWipe = ['orders', 'chats', 'messages', 'feedback'];
      for (const colName of collectionsToWipe) {
        const snap = await getDocs(collection(db, colName));
        await Promise.all(snap.docs.map(d => deleteDoc(doc(db, colName, d.id))));
      }
      setResetSuccess(true);
      setTimeout(() => {
        setShowResetModal(false);
        setResetSuccess(false);
        setConfirmText('');
      }, 2000);
    } catch (err: any) {
      setResetError(err.message || 'Reset failed');
    } finally {
      setIsResetting(false);
    }
  };

  const totalUsers = users.length;
  const totalOrders = orders.length; // Lifetime total (active + archived history)
  const activeOrders = orders.filter(o => !o.archived).length;
  const pendingOrders = orders.filter(o => !o.archived && o.status === 'Pending').length;
  // Completed = lifetime completed orders (active + archived) for true history
  const completedOrders = orders.filter(o => o.status === 'Completed').length;
  const activeChats = chats.filter(c => c.status === 'active').length;

  // Revenue = ALL completed orders (including archived history)
  const revenue = orders
    .filter(o => o.status === 'Completed')
    .reduce((sum, o) => {
      const budgetCleaned = o.budget.replace(/[^\d.-]/g, '');
      return sum + (parseFloat(budgetCleaned) || 0);
    }, 0);

  const stats = [
    { label: 'Total Users', value: totalUsers, icon: Users, color: 'text-indigo-400' },
    { label: 'Lifetime Orders', value: totalOrders, icon: ShoppingCart, color: 'text-purple-400' },
    { label: 'Active Orders', value: activeOrders, icon: Hourglass, color: 'text-amber-400' },
    { label: 'Pending Queue', value: pendingOrders, icon: Hourglass, color: 'text-yellow-400' },
    { label: 'Completed Orders', value: completedOrders, icon: CheckCircle, color: 'text-green-400' },
    { label: 'Active Chats', value: activeChats, icon: MessageCircle, color: 'text-sky-400' },
    { label: 'Revenue Gathered', value: `₨ ${revenue.toLocaleString()}`, icon: DollarSign, color: 'text-emerald-400' }
  ];

  return (
    <div className="min-h-screen bg-[#0f172a] text-white pt-20 px-6 pb-12 flex">
      {/* Sidebar Navigation */}
      <div className="w-64 bg-[#111827] border border-white/10 rounded-3xl p-5 hidden md:flex flex-col gap-2 shrink-0 mr-6">
        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-3 mb-3">Settings Panel</h3>
        <Link to="/admin" className="flex items-center gap-3 p-3 bg-purple-500/10 text-purple-400 font-bold text-sm rounded-xl border border-purple-500/20">
          <BarChart2 className="w-4 h-4" /> Statistics
        </Link>
        <Link to="/admin/orders" className="flex items-center gap-3 p-3 text-gray-400 hover:bg-white/5 font-medium text-sm rounded-xl transition-all">
          <ShoppingCart className="w-4 h-4" /> Client Orders
        </Link>
        <Link to="/admin/chats" className="flex items-center gap-3 p-3 text-gray-400 hover:bg-white/5 font-medium text-sm rounded-xl transition-all">
          <MessageCircle className="w-4 h-4" /> Client Chats
        </Link>
        <Link to="/admin/categories" className="flex items-center gap-3 p-3 text-gray-400 hover:bg-white/5 font-medium text-sm rounded-xl transition-all">
          <DollarSign className="w-4 h-4" /> Categories
        </Link>
      </div>

      <div className="flex-1 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-2xl font-black text-white">Administration Console</h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowResetModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 rounded-xl font-bold text-xs transition-all"
            >
              <AlertTriangle className="w-4 h-4" /> Factory Reset
            </button>
            <span className="text-xs bg-slate-800 px-3 py-1.5 rounded-lg text-gray-400 font-mono">
              Online Status
            </span>
          </div>
        </div>

        {/* Dynamic Card Dashboard View */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {stats.map((st, index) => (
            <div key={index} className="p-6 bg-[#111827] border border-white/10 rounded-3xl backdrop-blur-sm group">
              <div className="flex items-center justify-between mb-3">
                <div className={`p-3 bg-slate-800 rounded-2xl border border-slate-700/50 ${st.color}`}>
                  <st.icon className="w-5 h-5" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-gray-600" />
              </div>
              <h4 className="text-2xl font-black text-white tracking-tight font-mono">{st.value}</h4>
              <p className="text-xs text-gray-400 mt-1 font-light font-sans">{st.label}</p>
            </div>
          ))}
        </div>

        {/* Evaluation Metrics Logs */}
        <div className="bg-[#111827] border border-white/10 rounded-3xl p-6 backdrop-blur-sm font-sans">
          <h3 className="text-md font-bold text-white mb-4 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-purple-400" /> User Evaluation Reports ({feedback.length})
          </h3>
          {feedback.length === 0 ? (
            <div className="text-center py-10 text-sm text-gray-500 font-light">
              No reported entries collected yet.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {feedback.map((fb) => (
                <div key={fb.id} className="py-3 flex justify-between items-start text-sm">
                  <div>
                    <p className="text-gray-300 font-medium font-sans">Trigger Cause: {fb.reason}</p>
                    {fb.suggestion && <p className="text-xs text-gray-400 mt-1 italic font-light">"{fb.suggestion}"</p>}
                  </div>
                  <span className="text-[10px] bg-slate-800 px-2.5 py-1 text-gray-400 rounded-lg font-mono">
                    Order Ref: {fb.orderId}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Factory Reset Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-red-500/40 rounded-3xl p-6 max-w-md w-full shadow-2xl">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-red-500/10 rounded-2xl">
                  <AlertTriangle className="w-6 h-6 text-red-400" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white">Factory Reset</h3>
                  <p className="text-xs text-gray-400">Wipe all test data permanently</p>
                </div>
              </div>
              {!isResetting && (
                <button
                  onClick={() => { setShowResetModal(false); setConfirmText(''); setResetError(''); }}
                  className="text-gray-400 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {resetSuccess ? (
              <div className="text-center py-6">
                <div className="w-14 h-14 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                  <CheckCircle className="w-7 h-7 text-green-400" />
                </div>
                <p className="text-green-400 font-bold">All data wiped successfully!</p>
                <p className="text-xs text-gray-400 mt-1">Stats are now zero. Ready for production.</p>
              </div>
            ) : (
              <>
                <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-4">
                  <p className="text-sm text-red-300 font-bold mb-2">⚠ This will permanently delete:</p>
                  <ul className="text-xs text-red-200/80 space-y-1 ml-4">
                    <li>• All Orders ({orders.length})</li>
                    <li>• All Chats ({chats.length})</li>
                    <li>• All Messages</li>
                    <li>• All Feedback ({feedback.length})</li>
                  </ul>
                  <p className="text-xs text-green-300 mt-3 font-bold">✓ Safe (will NOT be deleted):</p>
                  <ul className="text-xs text-green-200/80 space-y-1 ml-4">
                    <li>• User accounts ({users.length})</li>
                    <li>• Categories</li>
                    <li>• Your admin login</li>
                  </ul>
                </div>

                <div className="mb-4">
                  <label className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-2 block">
                    Type <span className="text-red-400 font-mono">RESET</span> to confirm
                  </label>
                  <input
                    type="text"
                    value={confirmText}
                    onChange={e => setConfirmText(e.target.value)}
                    disabled={isResetting}
                    placeholder="RESET"
                    className="w-full bg-[#0f172a] border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-center tracking-widest focus:border-red-500/50 outline-none disabled:opacity-50"
                  />
                </div>

                {resetError && (
                  <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-2 mb-4">
                    <p className="text-xs text-red-300">{resetError}</p>
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    onClick={() => { setShowResetModal(false); setConfirmText(''); setResetError(''); }}
                    disabled={isResetting}
                    className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-gray-300 rounded-xl font-bold text-sm transition-all disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleFactoryReset}
                    disabled={isResetting || confirmText !== 'RESET'}
                    className="flex-1 px-4 py-3 bg-red-500 hover:bg-red-600 disabled:bg-red-500/30 disabled:cursor-not-allowed text-white rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2"
                  >
                    {isResetting ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Wiping...</>
                    ) : (
                      <><Trash2 className="w-4 h-4" /> Wipe Everything</>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
