import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Bird, Activity, Globe, Zap, ArrowRight } from 'lucide-react';

const Home = () => {
  return (
    <div className="relative w-full h-full min-h-[80vh] flex flex-col items-center justify-center overflow-hidden">
      {/* Animated Birds bg */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute"
            initial={{ x: -100, y: Math.random() * 500 }}
            animate={{ x: '100vw', y: Math.random() * 500 }}
            transition={{
              duration: Math.random() * 10 + 10,
              repeat: Infinity,
              ease: "linear",
              delay: Math.random() * 5
            }}
          >
            <Bird size={40} className="text-primary" />
          </motion.div>
        ))}
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="z-10 text-center max-w-3xl"
      >
        <span className="inline-block py-1 px-3 rounded-full bg-surface border border-primary/30 text-primary text-sm font-medium mb-6">
          Investigating the Impact of EMR on Avian Life
        </span>
        <h1 className="text-5xl md:text-7xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-blue-400 mb-6">
          Are We Silencing Nature?
        </h1>
        <p className="text-xl md:text-2xl text-muted mb-10">
          Explore the unseen environmental cost of global connectivity. How cell towers and mobile network radiation affect bird populations worldwide.
        </p>
        
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="mb-12 bg-surface/50 backdrop-blur-md border border-gray-800 p-6 rounded-2xl shadow-2xl"
        >
          <div className="text-4xl md:text-6xl font-black text-white flex items-center justify-center gap-4">
            <span className="text-red-500">-3,000,000,000</span>
            <Bird size={48} className="text-red-500" />
          </div>
          <p className="text-gray-400 mt-2 font-medium tracking-wider uppercase text-sm">Birds lost since 1970 due to human impact</p>
        </motion.div>

        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/dashboard" className="px-8 py-4 bg-primary text-gray-900 rounded-full font-bold flex items-center gap-2 hover:bg-secondary transition-all shadow-[0_0_20px_rgba(0,255,136,0.4)]">
            Explore Data <ArrowRight size={20} />
          </Link>
          <Link to="/simulation" className="px-8 py-4 bg-surface border border-gray-700 hover:border-primary text-white rounded-full font-bold flex items-center gap-2 transition-all">
            Run Simulation <Zap size={20} />
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default Home;
