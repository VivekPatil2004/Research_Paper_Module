import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Wind, ZapOff, TreeDeciduous, Users, CheckCircle2, Circle } from 'lucide-react';

const solutionsDesc = [
  { id: 'siting', icon: MapPin, title: "Bird-Safe Tower Siting", desc: "Laws prohibiting cell towers within 1km of critical bird sanctuaries and nesting zones.", recovery: 25 },
  { id: 'blades', icon: Wind, title: "Bladeless Wind Turbines", desc: "Implementing vortex bladeless turbines to prevent physical strikes and lower ambient EMR.", recovery: 15 },
  { id: 'antenna', icon: ZapOff, title: "Directional Antenna Designs", desc: "Using beamforming tech so radiation is targeted at users, not broadcast spherically into habitats.", recovery: 30 },
  { id: 'buffer', icon: TreeDeciduous, title: "Green Buffer Zones", desc: "Planting dense, high-water-content tree buffers around towers to absorb stray radiation.", recovery: 20 },
  { id: 'public', icon: Users, title: "Public Awareness Policies", desc: "Limiting unnecessary bandwidth usage and promoting tethered fiber-optics over 5G for home broadband.", recovery: 10 }
];

const Solutions = () => {
  const [activeSolutions, setActiveSolutions] = useState({});

  const toggleSolution = (id) => {
    setActiveSolutions(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const currentRecovery = solutionsDesc.reduce((acc, curr) => {
    return acc + (activeSolutions[curr.id] ? curr.recovery : 0);
  }, 0);

  return (
    <div className="max-w-6xl mx-auto py-8">
      <div className="text-center mb-16">
        <h1 className="text-5xl font-bold mb-4">Policies & Solutions</h1>
        <p className="text-xl text-muted max-w-3xl mx-auto">
          Connectivity doesn't have to mean ecological collapse. We can build nature-compatible networks.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 space-y-8">
          <h2 className="text-2xl font-bold border-b border-gray-800 pb-4">Action Timeline</h2>
          <div className="relative border-l-2 border-gray-800 ml-6 pl-10 space-y-12">
            {solutionsDesc.map((s, idx) => (
              <motion.div 
                key={s.id}
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className="relative"
              >
                <div className="absolute -left-[61px] bg-surface p-2 rounded-full border-2 border-gray-700 text-primary">
                  <s.icon size={24} />
                </div>
                <div 
                  className={`bg-surface p-6 rounded-2xl border transition-all cursor-pointer ${activeSolutions[s.id] ? 'border-primary shadow-[0_0_15px_rgba(0,255,136,0.2)]' : 'border-gray-800 hover:border-gray-600'}`}
                  onClick={() => toggleSolution(s.id)}
                >
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-xl font-bold text-white">{s.title}</h3>
                    {activeSolutions[s.id] ? <CheckCircle2 className="text-primary" /> : <Circle className="text-gray-600" />}
                  </div>
                  <p className="text-gray-400 mb-4">{s.desc}</p>
                  <p className="text-sm font-bold text-blue-400">+{s.recovery}% projected recovery</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="sticky top-10 bg-surface rounded-3xl border border-gray-800 p-8 shadow-2xl">
            <h2 className="text-xl font-bold mb-6 text-center">Policy Simulator</h2>
            <p className="text-gray-400 text-sm text-center mb-8">Toggle solutions on the left to see the compounded effect on the Avian Recovery Index.</p>
            
            <div className="relative w-full aspect-square flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="45" fill="none" stroke="#1f2937" strokeWidth="8" />
                <motion.circle 
                  cx="50" cy="50" r="45" fill="none" 
                  stroke="url(#gradient)" 
                  strokeWidth="8" 
                  strokeDasharray="283" 
                  initial={{ strokeDashoffset: 283 }}
                  animate={{ strokeDashoffset: 283 - (283 * currentRecovery) / 100 }}
                  transition={{ duration: 1, ease: "easeOut" }}
                />
                <defs>
                  <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#00cc66" />
                    <stop offset="100%" stopColor="#00ff88" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute flex flex-col items-center justify-center">
                <span className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-green-300">{currentRecovery}%</span>
                <span className="text-gray-400 text-sm font-bold tracking-widest uppercase mt-2">Recovery</span>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-gray-800 text-center">
              {currentRecovery === 100 ? (
                <p className="text-primary font-bold">Optimal ecosystem achieved! Birds and humans co-exist.</p>
              ) : currentRecovery > 50 ? (
                <p className="text-yellow-400 font-bold">Good progress. Ecosystem is stabilizing.</p>
              ) : (
                <p className="text-red-400 font-bold">Critical risk. Enact policies to prevent extinction.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Solutions;
