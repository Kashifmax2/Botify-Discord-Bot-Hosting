import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Bot, Server, ArrowRight, Star, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

export const Home: React.FC = () => {
  const { categories, currentUser } = useApp();

  return (
    <div className="min-h-screen bg-[#0f172a] text-white flex flex-col items-center justify-start pt-28 pb-16 px-4 relative overflow-hidden">
      <div className="absolute top-[-100px] left-1/3 w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[120px] -z-10" />

      {/* Hero Content Panel */}
      <div className="max-w-4xl text-center flex flex-col items-center mb-16 px-4 font-sans">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-400/30 text-purple-300 font-semibold text-sm shadow-inner mb-6"
        >
          <Sparkles className="w-4 h-4 text-purple-400 animate-pulse" />
          Ultimate 24/7 Premium Discord Bot Architecture
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="text-4xl md:text-6xl font-extrabold tracking-tight text-white bg-clip-text bg-gradient-to-r from-white via-indigo-200 to-purple-400 mb-6 font-sans leading-tight"
        >
          Custom Discord Bots <br className="hidden md:inline" /> Fast & Simple.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="text-lg text-gray-400 max-w-2xl font-light mb-10"
        >
          Request, support, and execute optimized Node implementations easily. Track performance thresholds dynamically.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="flex flex-wrap justify-center gap-4"
        >
          <Link
            to={currentUser ? "/categories" : "/signup"}
            className="flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-lg rounded-2xl transition-all duration-300 shadow-xl shadow-purple-500/20 border border-purple-300/20 group font-sans"
          >
            Create Bot Ticket
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </motion.div>
      </div>

      {/* Main categories */}
      <div className="max-w-6xl w-full grid grid-cols-1 md:grid-cols-3 gap-6 px-4 font-sans">
        {categories.map((cat, index) => {
          const isHosting = cat.id === 'cat-hosting';
          const isCustom = cat.id === 'cat-custom-bot';

          const IconComponent = () => {
            if (isCustom) return <Bot className="w-8 h-8 text-purple-400" />;
            if (isHosting) return <Server className="w-8 h-8 text-blue-400" />;
            return <Star className="w-8 h-8 text-pink-400" />;
          };

          return (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className={`relative rounded-3xl p-8 border backdrop-blur-lg flex flex-col justify-between group transition-all duration-500 ${
                cat.available
                  ? 'bg-[#111827] border-white/5 hover:border-purple-500/30 hover:shadow-2xl hover:shadow-purple-500/10 cursor-pointer'
                  : 'bg-[#111827]/50 border-white/5 opacity-60 cursor-not-allowed select-none'
              }`}
            >
              {!cat.available && (
                <div className="absolute inset-0 bg-[#0f172a]/70 rounded-3xl flex items-center justify-center backdrop-blur-[2px] z-10">
                  <span className="px-4 py-1.5 rounded-xl bg-slate-800 text-gray-400 border border-slate-700/80 font-bold text-xs uppercase">
                    Coming Soon
                  </span>
                </div>
              )}

              <div>
                <div className="w-14 h-14 rounded-2xl bg-slate-800/80 flex items-center justify-center border border-slate-700/50 mb-6 group-hover:scale-105 transition-all duration-300">
                  <IconComponent />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{cat.title}</h3>
                <p className="text-gray-400 font-light text-sm leading-relaxed mb-6">
                  {cat.description}
                </p>
              </div>

              <div className="flex items-center justify-between mt-auto">
                <span className="text-sm font-semibold text-purple-400 bg-purple-500/10 px-3 py-1 rounded-lg border border-purple-500/20">
                  {cat.startingPrice}
                </span>
                {cat.available ? (
                  <Link
                    to={currentUser ? `/order-form/${cat.id}` : '/signup'}
                    className="flex items-center gap-1 text-purple-400 hover:text-purple-300 font-semibold text-sm group/btn"
                  >
                    Request Application
                    <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                  </Link>
                ) : (
                  <span className="text-gray-500 font-semibold text-sm">Not Available</span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
