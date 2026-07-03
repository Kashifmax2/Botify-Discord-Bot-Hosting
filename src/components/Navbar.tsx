import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { LogOut, LayoutDashboard, ShieldCheck, User } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { currentUser, logout } = useApp();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="fixed top-0 left-0 w-full z-50 bg-[#0f172a]/90 backdrop-blur-md border-b border-purple-500/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white font-black text-xl shadow-lg shadow-purple-500/25 group-hover:scale-110 transition-all duration-300">
                B
              </div>
              <span className="text-xl font-extrabold text-white">
                Botify
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            {currentUser ? (
              <>
                {currentUser.role === 'admin' ? (
                  <Link
                    to="/admin"
                    className="flex items-center gap-1 bg-purple-600 hover:bg-purple-700 text-white font-medium text-sm px-4 py-2 rounded-xl transition-all duration-300 shadow-md shadow-purple-600/30 border border-purple-400/20"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Admin Panel
                  </Link>
                ) : (
                  <Link
                    to="/categories"
                    className="flex items-center gap-1 text-gray-300 hover:text-white font-medium text-sm px-3 py-2 rounded-lg hover:bg-white/5 transition-all"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Dashboard
                  </Link>
                )}

                <div className="flex items-center gap-2 border-l border-white/10 pl-4 ml-2">
                  <div className="flex flex-col items-end hidden sm:flex">
                    <span className="text-sm font-semibold text-white truncate max-w-[120px]">
                      {currentUser.displayName || currentUser.username || 'Setting Profile...'}
                    </span>
                    <span className="text-xs text-gray-400 capitalize">
                      {currentUser.role}
                    </span>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-500/20 to-blue-500/20 border border-purple-500/40 flex items-center justify-center text-white/80">
                    <User className="w-4 h-4" />
                  </div>

                  <button
                    onClick={handleLogout}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-red-500/20 hover:text-red-400 border border-slate-700 hover:border-red-500/30 text-gray-300 transition-all"
                    title="Logout"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex gap-3">
                <Link
                  to="/login"
                  className="text-gray-300 hover:text-white font-medium text-sm px-4 py-2 rounded-xl hover:bg-white/5 transition-all border border-transparent"
                >
                  Log In
                </Link>
                <Link
                  to="/signup"
                  className="bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-lg shadow-purple-500/20 hover:shadow-purple-500/40 transition-all border border-purple-400/30"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
