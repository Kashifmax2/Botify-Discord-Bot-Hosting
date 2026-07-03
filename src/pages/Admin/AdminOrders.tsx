import React, { useState } from 'react';
import { useApp, Order } from '../../context/AppContext';
import { Link } from 'react-router-dom';
import { ShoppingCart, Check, X, MessageCircle, SlidersHorizontal, Trash2, Archive, Inbox } from 'lucide-react';

export const AdminOrders: React.FC = () => {
  const { orders, updateOrderStatus, permanentlyDeleteOrder } = useApp();
  const [filter, setFilter] = useState<Order['status'] | 'All'>('All');
  const [view, setView] = useState<'active' | 'archived'>('active');
  const [updating, setUpdating] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Active = not archived. Archived = history (closed chats but order kept)
  const visibleOrders = orders.filter(o => (view === 'archived' ? o.archived === true : !o.archived));
  const filteredOrders = visibleOrders.filter(o => filter === 'All' || o.status === filter);

  const activeCount = orders.filter(o => !o.archived).length;
  const archivedCount = orders.filter(o => o.archived === true).length;

  const handleStatusUpdate = async (orderId: string, status: Order['status']) => {
    try {
      setUpdating(orderId);
      setError(null);
      await updateOrderStatus(orderId, status);
    } catch (err: any) {
      setError(err.message || 'Failed to update order status');
    } finally {
      setUpdating(null);
    }
  };

  const handlePermanentDelete = async (orderId: string) => {
    try {
      setDeleting(orderId);
      setError(null);
      await permanentlyDeleteOrder(orderId);
      setConfirmDelete(null);
    } catch (err: any) {
      setError(err.message || 'Failed to permanently delete order');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-white pt-20 px-6 pb-12 flex">
      {/* Sidebar Navigation */}
      <div className="w-64 bg-[#111827] border border-white/10 rounded-3xl p-5 hidden md:flex flex-col gap-2 shrink-0 mr-6">
        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-3 mb-3">Settings Panel</h3>
        <Link to="/admin" className="flex items-center gap-3 p-3 text-gray-400 hover:bg-white/5 font-medium text-sm rounded-xl transition-all">
          Statistics
        </Link>
        <Link to="/admin/orders" className="flex items-center gap-3 p-3 bg-purple-500/10 text-purple-400 font-bold text-sm rounded-xl border border-purple-500/20">
          <ShoppingCart className="w-4 h-4" /> Client Orders
        </Link>
        <Link to="/admin/chats" className="flex items-center gap-3 p-3 text-gray-400 hover:bg-white/5 font-medium text-sm rounded-xl transition-all">
          <MessageCircle className="w-4 h-4" /> Client Chats
        </Link>
        <Link to="/admin/categories" className="flex items-center gap-3 p-3 text-gray-400 hover:bg-white/5 font-medium text-sm rounded-xl transition-all">
          Categories
        </Link>
      </div>

      <div className="flex-1 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 font-sans">
          <div>
            <h1 className="text-2xl font-extrabold text-white">
              {view === 'active' ? 'Active Customer Invoices' : 'Order History (Archived)'}
            </h1>
            <p className="text-xs text-gray-400 mt-1">
              {view === 'active'
                ? 'Deploy project requests straight into deployment targets.'
                : 'Closed chats — order records preserved for revenue & history.'}
            </p>
            {error && (
              <p className="text-xs text-red-400 mt-2 font-mono">{error}</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-gray-400" />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as any)}
              className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-gray-200 focus:outline-none"
            >
              <option value="All">View All Statuses</option>
              <option value="Pending">Pending Validation</option>
              <option value="Accepted">Accepted Tickets</option>
              <option value="Completed">Completed Services</option>
              <option value="Cancelled">Cancelled Tickets</option>
            </select>
          </div>
        </div>

        {/* Active vs Archived Tabs */}
        <div className="flex gap-2 bg-[#111827] border border-white/10 rounded-2xl p-1.5 w-fit">
          <button
            onClick={() => { setView('active'); setFilter('All'); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              view === 'active'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                : 'text-gray-400 hover:bg-white/5'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            Active Orders ({activeCount})
          </button>
          <button
            onClick={() => { setView('archived'); setFilter('All'); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              view === 'archived'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : 'text-gray-400 hover:bg-white/5'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            History ({archivedCount})
          </button>
        </div>

        {/* Orders Information Board */}
        <div className="bg-[#111827] border border-white/10 rounded-3xl overflow-hidden backdrop-blur-sm font-sans">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-800/50 border-b border-white/10 text-xs font-bold uppercase text-gray-400 tracking-wider">
                  <th className="px-6 py-4">Requester</th>
                  <th className="px-6 py-4">Configuration</th>
                  <th className="px-6 py-4">Cost/Payment</th>
                  <th className="px-6 py-4">Process Status</th>
                  {view === 'archived' && <th className="px-6 py-4">Closed By</th>}
                  <th className="px-6 py-4 text-right">Settings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-gray-300 text-sm">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={view === 'archived' ? 6 : 5} className="px-6 py-12 text-center text-gray-500 font-light">
                      {view === 'active' ? 'Empty client repository workflows.' : 'No archived orders yet.'}
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-white/5 transition-all duration-150">
                      <td className="px-6 py-4">
                        <span className="font-bold text-white">{ord.username}</span>
                        <div className="text-xs text-gray-400 mt-0.5">{ord.discordId}</div>
                      </td>
                      <td className="px-6 py-4 font-medium">
                        {ord.category}
                        <div className="text-xs text-purple-400 font-normal">{ord.serviceType}</div>
                      </td>
                      <td className="px-6 py-4 font-black text-emerald-400">{ord.budget}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 text-[10px] font-bold rounded-lg ${
                          ord.status === 'Pending' ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                          ord.status === 'Accepted' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                          ord.status === 'Completed' ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                          'bg-red-500/10 text-red-400 border border-red-500/20'
                        }`}>
                          {ord.status}
                        </span>
                      </td>
                      {view === 'archived' && (
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-1 text-[10px] font-bold rounded-lg ${
                            ord.closedBy === 'admin'
                              ? 'bg-purple-500/10 text-purple-300 border border-purple-500/20'
                              : 'bg-sky-500/10 text-sky-300 border border-sky-500/20'
                          }`}>
                            {ord.closedBy === 'admin' ? 'Admin' : 'User'}
                          </span>
                          {ord.archivedAt && (
                            <div className="text-[10px] text-gray-500 mt-1 font-mono">
                              {new Date(ord.archivedAt).toLocaleDateString()}
                            </div>
                          )}
                        </td>
                      )}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Active order actions */}
                          {view === 'active' && ord.status === 'Pending' && (
                            <>
                              <button
                                onClick={() => handleStatusUpdate(ord.id, 'Accepted')}
                                disabled={updating === ord.id}
                                className="p-2 rounded-lg bg-green-500/10 hover:bg-green-500/20 disabled:opacity-50 text-green-400 border border-green-500/20 transition-all"
                                title="Accept Order"
                              >
                                {updating === ord.id ? (
                                  <div className="w-4 h-4 border-2 border-green-400 border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <Check className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                onClick={() => handleStatusUpdate(ord.id, 'Cancelled')}
                                disabled={updating === ord.id}
                                className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 disabled:opacity-50 text-red-400 border border-red-500/20 transition-all"
                                title="Cancel Order"
                              >
                                {updating === ord.id ? (
                                  <div className="w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <X className="w-4 h-4" />
                                )}
                              </button>
                            </>
                          )}
                          {view === 'active' && ord.status === 'Accepted' && (
                            <button
                              onClick={() => handleStatusUpdate(ord.id, 'Completed')}
                              disabled={updating === ord.id}
                              className="p-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-50 text-emerald-400 border border-emerald-500/20 transition-all"
                              title="Mark Completed"
                            >
                              {updating === ord.id ? (
                                <div className="w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                              ) : (
                                <Check className="w-4 h-4" />
                              )}
                            </button>
                          )}

                          {/* Chat button — only for active (not archived) */}
                          {view === 'active' && (
                            <Link
                              to={`/admin/chats/${ord.id}`}
                              className="p-2 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 border border-purple-500/20 transition-all"
                              title="Open Chat"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </Link>
                          )}

                          {/* Permanent delete — only for archived */}
                          {view === 'archived' && (
                            <button
                              onClick={() => setConfirmDelete(ord.id)}
                              disabled={deleting === ord.id}
                              className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 disabled:opacity-50 text-red-400 border border-red-500/20 transition-all"
                              title="Permanently Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Permanent delete confirm modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#111827] border border-red-500/30 rounded-3xl p-6 max-w-md w-full">
            <div className="flex items-start gap-3 mb-4">
              <div className="p-2 bg-red-500/10 rounded-xl border border-red-500/20">
                <Trash2 className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white">Permanently Delete?</h3>
                <p className="text-xs text-gray-400 mt-1">
                  This will erase this order from history forever. Revenue stats will adjust. This action cannot be undone.
                </p>
              </div>
            </div>
            <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-3 mb-4">
              <p className="text-xs text-gray-400 font-mono">Order ID: {confirmDelete}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmDelete(null)}
                disabled={deleting === confirmDelete}
                className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white rounded-xl text-sm font-bold transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => handlePermanentDelete(confirmDelete)}
                disabled={deleting === confirmDelete}
                className="flex-1 px-4 py-2.5 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2"
              >
                {deleting === confirmDelete ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Deleting...
                  </>
                ) : (
                  'Delete Forever'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
