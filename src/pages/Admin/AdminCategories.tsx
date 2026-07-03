import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Link } from 'react-router-dom';
import { ShoppingCart, MessageCircle, Server, PlusCircle, Trash, CheckSquare, AlertTriangle, RefreshCw } from 'lucide-react';
import { collection, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../config/firebase';

export const AdminCategories: React.FC = () => {
  const { categories, addCategory, deleteCategory } = useApp();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startingPrice, setStartingPrice] = useState('');
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [debugDocs, setDebugDocs] = useState<Array<{ id: string; title?: string }>>([]);
  const [showDebug, setShowDebug] = useState(false);

  const handleDelete = async (id: string, catTitle: string) => {
    if (deletingId) return; // Prevent double-clicks
    setDeletingId(id);
    setErrorMsg('');
    setMessage('');
    try {
      console.log('🗑️ Deleting category - ID:', id, 'Title:', catTitle);
      await deleteCategory(id);
      console.log('✅ Delete success!');
      setMessage(`✓ "${catTitle}" deleted successfully!`);
      setTimeout(() => setMessage(''), 4000);
    } catch (err: any) {
      console.error('❌ Delete failed:', err);
      const code = err?.code || '';
      const msg = err?.message || 'Unknown error';
      setErrorMsg(`Delete failed (${code}): ${msg}. Check Firestore rules!`);
    } finally {
      setDeletingId(null);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !startingPrice) return;
    setErrorMsg('');
    try {
      await addCategory({
        title,
        description,
        startingPrice,
        icon: 'Bot',
        available: true,
      });
      setTitle('');
      setDescription('');
      setStartingPrice('');
      setMessage('✓ Category added successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (err: any) {
      setErrorMsg(`Failed to add: ${err?.message || 'Unknown error'}`);
    }
  };

  // Debug: directly query Firestore and show raw documents
  const loadDebugDocs = async () => {
    setErrorMsg('');
    try {
      const snap = await getDocs(collection(db, 'categories'));
      const docs = snap.docs.map((d) => ({ id: d.id, title: d.data().title }));
      setDebugDocs(docs);
      setShowDebug(true);
      console.log('📋 Firestore categories:', docs);
    } catch (err: any) {
      setErrorMsg(`Debug load failed: ${err?.message}`);
    }
  };

  // Debug: directly delete from Firestore by raw ID
  const directFirestoreDelete = async (id: string) => {
    if (!confirm(`Direct delete Firestore doc: ${id}?`)) return;
    try {
      await deleteDoc(doc(db, 'categories', id));
      setMessage(`✓ Directly deleted Firestore doc: ${id}`);
      await loadDebugDocs();
    } catch (err: any) {
      setErrorMsg(`Direct delete failed: ${err?.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] pt-20 px-6 pb-12 flex">
      {/* Sidebar navigation */}
      <div className="w-64 bg-slate-900/50 border border-slate-800 rounded-3xl p-5 hidden md:flex flex-col gap-2 shrink-0 mr-6">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-3 mb-3">Control Panel</h3>
        <Link to="/admin" className="flex items-center gap-3 p-3 text-slate-400 hover:bg-slate-800 font-medium text-sm rounded-xl transition-all">
          <Server className="w-4 h-4" /> Dashboard
        </Link>
        <Link to="/admin/orders" className="flex items-center gap-3 p-3 text-slate-400 hover:bg-slate-800 font-medium text-sm rounded-xl transition-all">
          <ShoppingCart className="w-4 h-4" /> Orders
        </Link>
        <Link to="/admin/chats" className="flex items-center gap-3 p-3 text-slate-400 hover:bg-slate-800 font-medium text-sm rounded-xl transition-all">
          <MessageCircle className="w-4 h-4" /> Chats
        </Link>
        <div className="flex items-center gap-3 p-3 bg-purple-600/20 text-purple-400 font-bold text-sm rounded-xl">
          <ShoppingCart className="w-4 h-4" /> Categories
        </div>
      </div>

      <div className="flex-1 max-w-6xl grid md:grid-cols-2 gap-6">
        {/* Existing Categories */}
        <div className="bg-slate-900/30 border border-slate-800 rounded-3xl p-6 backdrop-blur-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-white">Active Offering Catalog</h2>
            <button
              onClick={loadDebugDocs}
              className="text-xs px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg flex items-center gap-1.5 font-bold border border-slate-700"
              title="Verify what's actually in Firestore"
            >
              <RefreshCw className="w-3 h-3" /> Verify Firestore
            </button>
          </div>

          {message && (
            <div className="p-3 bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl text-xs flex items-center gap-1.5 font-bold">
              <CheckSquare className="w-4 h-4" /> {message}
            </div>
          )}
          {errorMsg && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl text-xs flex items-start gap-1.5 font-bold">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="break-all">{errorMsg}</span>
            </div>
          )}

          {showDebug && (
            <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl text-xs space-y-2">
              <p className="font-bold text-blue-400">📋 Raw Firestore Documents ({debugDocs.length}):</p>
              {debugDocs.length === 0 && <p className="text-slate-400">No docs in Firestore!</p>}
              {debugDocs.map((d) => (
                <div key={d.id} className="flex items-center justify-between bg-slate-900 p-2 rounded-lg">
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-bold truncate">{d.title || '(no title)'}</p>
                    <p className="text-slate-500 text-[10px] break-all">ID: {d.id}</p>
                  </div>
                  <button
                    onClick={() => directFirestoreDelete(d.id)}
                    className="ml-2 px-2 py-1 bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold rounded"
                  >
                    Force Delete
                  </button>
                </div>
              ))}
              <button
                onClick={() => setShowDebug(false)}
                className="text-blue-400 hover:text-blue-300 underline"
              >
                Hide debug
              </button>
            </div>
          )}

          {categories.length === 0 && (
            <div className="p-6 text-center text-slate-500 text-sm bg-slate-900/50 rounded-2xl border border-slate-800">
              No categories yet. Add one using the form on the right!
            </div>
          )}

          <div className="space-y-3">
            {categories.map((c) => {
              const isDeleting = deletingId === c.id;
              return (
                <div
                  key={c.id}
                  className="p-4 bg-slate-900 border border-slate-800/80 rounded-2xl flex items-center justify-between transition-all"
                >
                  <div className="flex-1 min-w-0 pr-3">
                    <h4 className="text-sm font-bold text-slate-100 truncate">{c.title}</h4>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{c.description}</p>
                    <span className="inline-block mt-2 font-bold text-xs text-purple-400">{c.startingPrice}</span>
                    <p className="text-[10px] text-slate-600 mt-1 break-all">ID: {c.id}</p>
                  </div>
                  <button
                    onClick={() => handleDelete(c.id, c.title)}
                    disabled={isDeleting || !!deletingId}
                    className={`shrink-0 p-2.5 rounded-lg transition-all border font-bold text-xs flex items-center gap-1.5 ${
                      isDeleting
                        ? 'bg-red-600 border-red-500 text-white cursor-wait'
                        : 'bg-slate-800 border-slate-700 hover:border-red-500/50 hover:bg-red-500/20 text-red-400'
                    }`}
                    title="Delete category"
                  >
                    {isDeleting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Deleting...</span>
                      </>
                    ) : (
                      <Trash className="w-4 h-4" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Add New Category form */}
        <div className="bg-slate-900/30 border border-slate-800 rounded-3xl p-6 backdrop-blur-sm relative">
          <h2 className="text-lg font-extrabold text-white mb-4">Introduce Subscription Item</h2>

          <form onSubmit={handleAdd} className="space-y-4 font-sans text-sm">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-widest mb-1.5">Label Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Dedicated VPS Deployer"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 focus:outline-none focus:border-purple-500 text-white text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-widest mb-1.5">Description</label>
              <textarea
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Core application utilities available..."
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 focus:outline-none focus:border-purple-500 text-white text-xs h-24"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-widest mb-1.5">Starting Price</label>
              <input
                type="text"
                required
                value={startingPrice}
                onChange={(e) => setStartingPrice(e.target.value)}
                placeholder="e.g. ₨ 1500/mo"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 focus:outline-none focus:border-purple-500 text-white text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-3 bg-purple-600 hover:bg-purple-500 font-bold text-white text-xs rounded-xl shadow-lg transition-all"
            >
              <PlusCircle className="w-4 h-4" /> Save Category
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
export default AdminCategories;
