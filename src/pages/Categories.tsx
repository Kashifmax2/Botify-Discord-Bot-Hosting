import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Bot, Server, ShieldPlus, ArrowRight, Stars } from 'lucide-react';
import { motion } from 'framer-motion';

export const Categories: React.FC = () => {
  const { categories, currentUser, orders } = useApp();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (!currentUser) navigate('/login');
  }, [currentUser, navigate]);

  const userOrders = orders.filter(o => o.userId === currentUser?.uid);

  return (
    <div className="min-h-screen bg-[#0f172a] text-white pt-24 pb-12 px-4 relative">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10 border-b border-white/10 pb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white flex items-center gap-2 font-sans">
              <Stars className="text-purple-400 w-6 h-6 animate-pulse" />
              Service Dashboard
            </h1>
            <p className="text-sm text-gray-400 mt-1 font-light font-sans">
              Request active software solutions tailored directly for server hosting ecosystems.
            </p>
          </div>
        </div>

        {userOrders.length > 0 && (
          <div className="mb-12">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Bot className="w-5 h-5 text-indigo-400" />
              Your Active Tickets & Workspaces
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {userOrders.map((ord) => (
                <div
                  key={ord.id}
                  onClick={() => navigate(`/chats/${ord.id}`)}
                  className="p-5 bg-[#111827] border border-white/10 rounded-2xl hover:border-purple-500/40 cursor-pointer flex justify-between items-center transition-all duration-200 group"
                >
                  <div>
                    <h4 className="text-sm font-bold text-white">
                      {ord.category}
                    </h4>
                    <p className="text-xs text-gray-400 mt-1">
                      Type: {ord.serviceType}
                    </p>
                    <span className="inline-block mt-2 px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/10 border border-purple-500/20 text-purple-400">
                      Status: {ord.status}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-green-400 block mb-1">
                      ₨ {ord.budget}
                    </span>
                    <button className="text-xs text-purple-400 font-semibold flex items-center gap-1 group-hover:underline">
                      Continue Chat <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-all" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
          <Stars className="w-5 h-5 text-purple-400" />
          Browse Categories
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat, index) => {
            const isAvailable = cat.available;
            return (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.08 }}
                className={`group relative p-6 bg-[#111827] border border-white/10 rounded-3xl backdrop-blur-sm flex flex-col justify-between transition-all duration-300 ${
                  isAvailable ? 'hover:border-purple-500/20 hover:bg-[#111827]/80 cursor-pointer shadow-xl shadow-purple-500/[0.01]' : 'opacity-50'
                }`}
              >
                {!isAvailable && (
                  <div className="absolute inset-0 bg-[#0f172a]/70 rounded-3xl backdrop-blur-[1px] flex items-center justify-center z-20">
                    <span className="text-xs font-bold text-gray-400 border border-slate-700 bg-slate-800/80 px-3 py-1.5 rounded-lg select-none">
                      Coming Soon
                    </span>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded-xl text-purple-400">
                      {cat.id === 'cat-hosting' ? (
                        <Server className="w-6 h-6" />
                      ) : cat.id === 'cat-custom-bot' ? (
                        <Bot className="w-6 h-6" />
                      ) : (
                        <ShieldPlus className="w-6 h-6" />
                      )}
                    </div>
                    <span className="text-xs font-bold text-purple-400 bg-purple-500/10 px-3 py-1 rounded-lg border border-purple-500/20">
                      {cat.startingPrice}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white mb-2">{cat.title}</h3>
                  <p className="text-sm text-gray-400 font-light leading-relaxed">
                    {cat.description}
                  </p>
                </div>

                <button
                  disabled={!isAvailable}
                  onClick={() => isAvailable && navigate(`/order-form/${cat.id}`)}
                  className="mt-6 w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:bg-slate-700 disabled:text-gray-500 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all duration-300 flex items-center justify-center gap-2 group/btn"
                >
                  Request Application
                  <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
