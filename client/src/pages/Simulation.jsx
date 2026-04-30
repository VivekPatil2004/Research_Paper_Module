import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Bird, Bug } from 'lucide-react';

const Simulation = () => {
  const [radiation, setRadiation] = useState(0);

  // Deriving values from radiation level (0 to 100)
  const maxBirds = 100;
  const maxInsects = 100;
  
  // At 100% radiation: hatching success drops by ~37%, birds drop by 60%, insects drop by 80%
  const hatchingDrop = (radiation * 0.37).toFixed(1);
  const birdsRemaining = Math.max(10, Math.floor(maxBirds - (radiation * 0.7))); 
  const insectsRemaining = Math.max(5, Math.floor(maxInsects - (radiation * 0.85)));

  return (
    <div className="max-w-5xl mx-auto space-y-12 h-full flex flex-col justify-center py-10">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Ecosystem Impact Simulator</h1>
        <p className="text-xl text-muted">Adjust the cellular tower radiation level to see the immediate ecological effect.</p>
      </div>

      <div className="bg-surface p-8 rounded-2xl border border-gray-800 shadow-xl">
        <div className="mb-8">
          <div className="flex justify-between items-end mb-4">
            <label className="text-2xl font-bold flex items-center gap-2">
              <span className="text-red-400">⚡ Radiation Intensity:</span>
            </label>
            <span className="text-3xl font-black text-red-400">{radiation}%</span>
          </div>
          <input 
            type="range" 
            min="0" 
            max="100" 
            value={radiation}
            onChange={(e) => setRadiation(e.target.value)}
            className="w-full h-4 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-red-500"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <div className="p-4 bg-gray-900/50 rounded-xl border border-gray-800 text-center">
            <h4 className="text-gray-400 mb-2">Hatching Success</h4>
            <p className="text-2xl font-bold text-yellow-400">Drops by {hatchingDrop}%</p>
          </div>
          <div className="p-4 bg-gray-900/50 rounded-xl border border-gray-800 text-center">
            <h4 className="text-gray-400 mb-2">Bird Population</h4>
            <p className="text-2xl font-bold text-primary">{birdsRemaining} / 100</p>
          </div>
          <div className="p-4 bg-gray-900/50 rounded-xl border border-gray-800 text-center">
            <h4 className="text-gray-400 mb-2">Insect Biomass</h4>
            <p className="text-2xl font-bold text-blue-400">{insectsRemaining} / 100</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8">
          <div className="p-6 border border-gray-700 border-dashed rounded-2xl relative min-h-[300px] overflow-hidden bg-gradient-to-b from-[#0d2238] to-[#0a1628]">
            <h3 className="absolute top-4 left-6 font-bold text-gray-400 z-10 flex items-center gap-2"><Bird size={18}/> Birds in Area</h3>
            <div className="absolute inset-0 flex flex-wrap content-start p-16 gap-2 opacity-80">
              {[...Array(maxBirds)].map((_, i) => (
                <motion.div
                  key={`bird-${i}`}
                  initial={false}
                  animate={{ 
                    opacity: i < birdsRemaining ? 1 : 0, 
                    scale: i < birdsRemaining ? 1 : 0,
                    y: i < birdsRemaining ? [0, -5, 0] : 0
                  }}
                  transition={{ 
                    duration: 0.5, 
                    y: { duration: Math.random() * 2 + 1, repeat: Infinity } 
                  }}
                >
                  <Bird size={24} className={i < birdsRemaining ? "text-primary" : "text-gray-800"} />
                </motion.div>
              ))}
            </div>
          </div>

          <div className="p-6 border border-gray-700 border-dashed rounded-2xl relative min-h-[300px] overflow-hidden bg-gradient-to-b from-[#0d2238] to-[#0a1628]">
            <h3 className="absolute top-4 left-6 font-bold text-gray-400 z-10 flex items-center gap-2"><Bug size={18}/> Insects (Food Source)</h3>
            <div className="absolute inset-0 flex flex-wrap content-start p-16 gap-2 opacity-60">
              {[...Array(maxInsects)].map((_, i) => (
                <motion.div
                  key={`bug-${i}`}
                  initial={false}
                  animate={{ 
                    opacity: i < insectsRemaining ? 1 : 0,
                    scale: i < insectsRemaining ? 1 : 0,
                  }}
                  transition={{ duration: 0.3 }}
                >
                  <Bug size={16} className={i < insectsRemaining ? "text-blue-400" : "text-gray-800"} />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
        
        {radiation > 70 && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 p-4 bg-red-500/20 border border-red-500/50 rounded-xl text-red-200 text-center flex items-center justify-center gap-3"
          >
            <span className="text-2xl">⚠️</span>
            <b>Critical Ecosystem Collapse:</b> Food chain severely disrupted. Extreme decline in biodiversity.
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Simulation;
