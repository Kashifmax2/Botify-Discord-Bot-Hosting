import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { UserCheck, HelpCircle, Smile } from 'lucide-react';

export const UsernameSetup: React.FC = () => {
  const { currentUser, updateUsername } = useApp();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
    } else if (currentUser.username && currentUser.displayName) {
      navigate('/categories');
    } else {
      setUsername(currentUser.username || '');
      setDisplayName(currentUser.displayName || '');
    }
  }, [currentUser, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || username.length < 3) {
      return setError('At least 3 characters needed for a username.');
    }
    if (!displayName) {
      return setError('Please insert a display moniker.');
    }
    setChecking(true);
    setError('');

    try {
      await updateUsername(username.trim().toLowerCase(), displayName.trim());
      navigate('/categories');
    } catch (err: any) {
      setError(err.message || 'Issue securing labels');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] light:bg-slate-50 flex items-center justify-center px-4 pt-20 transition-colors duration-300">
      <div className="w-full max-w-md bg-slate-900/50 light:bg-white border border-white/5 light:border-slate-200 backdrop-blur-xl rounded-3xl p-8 text-center relative shadow-xl text-slate-100 light:text-slate-900">
        <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-600 flex items-center justify-center text-white text-2xl mx-auto font-black shadow-lg shadow-purple-500/25 mb-5">
          @
        </div>

        <h2 className="text-xl font-extrabold text-white light:text-slate-950 mb-2">Configure Profile</h2>
        <p className="text-sm text-slate-400 light:text-slate-600 font-light mb-6">
          Finalize identifiers for direct interaction management.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="text-left">
            <label className="block text-xs font-bold text-slate-300 light:text-slate-700 uppercase tracking-wider mb-2">
              Display Name
            </label>
            <div className="relative">
              <Smile className="absolute left-4 top-3.5 w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your Display Name (e.g., Ali Khan)"
                className="w-full bg-slate-800/50 light:bg-slate-50 border border-slate-700 light:border-slate-300 focus:border-purple-500 rounded-xl py-3 pl-11 pr-4 text-sm text-white light:text-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>
          </div>

          <div className="text-left">
            <label className="block text-xs font-bold text-slate-300 light:text-slate-700 uppercase tracking-wider mb-2">
              Unique Username
            </label>
            <div className="relative">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                placeholder="Unique Username (e.g., ali_khan123)"
                maxLength={20}
                className="w-full bg-slate-800/50 light:bg-slate-50 border border-slate-700 light:border-slate-300 focus:border-purple-500 rounded-xl py-3 px-4 text-sm text-white light:text-slate-900 font-mono tracking-wide focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all"
              />
              <div className="absolute right-4 top-10 text-slate-500 group cursor-help">
                <HelpCircle className="w-4 h-4" />
                <span className="absolute bottom-6 right-0 w-40 bg-slate-800 p-2 text-xs rounded shadow-lg hidden group-hover:block text-slate-300">
                  Letters, numbers, underscores only.
                </span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={checking || !username || !displayName}
            className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl transition-all shadow-md"
          >
            <UserCheck className="w-5 h-5" />
            {checking ? 'Saving Records...' : 'Save Handles'}
          </button>
        </form>
      </div>
    </div>
  );
};