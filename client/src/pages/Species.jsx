import React from 'react';
import { motion } from 'framer-motion';
import { TrendingDown, TrendingUp, AlertTriangle, ShieldCheck } from 'lucide-react';

const speciesList = [
  {
    name: "House Sparrow",
    scientific: "Passer domesticus",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/Passer_domesticus_male_%2815%29.jpg/640px-Passer_domesticus_male_%2815%29.jpg",
    vulnScore: 92,
    trend: -34,
    reason: "Nests in building crevices directly exposing them to cell tower radiation. High magnetoreception disruption."
  },
  {
    name: "White Stork",
    scientific: "Ciconia ciconia",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ad/Ciconia_ciconia_-Strasbourg%2C_France-8.jpg/640px-Ciconia_ciconia_-Strasbourg%2C_France-8.jpg",
    vulnScore: 85,
    trend: -22,
    reason: "Often builds nests on top of cellular towers and high-voltage masts. Direct thermal heating affects eggs."
  },
  {
    name: "European Robin",
    scientific: "Erithacus rubecula",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f3/Erithacus_rubecula_with_cocked_head.jpg/640px-Erithacus_rubecula_with_cocked_head.jpg",
    vulnScore: 78,
    trend: -15,
    reason: "Highly reliant on magnetic compass orientation. EMR specifically disrupts their cryptochrome proteins."
  },
  {
    name: "Golden Eagle",
    scientific: "Aquila chrysaetos",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Golden_eagle_in_flight_-_5.jpg/640px-Golden_eagle_in_flight_-_5.jpg",
    vulnScore: 40,
    trend: -5,
    reason: "Nests in remote areas away from dense 5G/4G networks, heavily insulated from urban EMR impact."
  },
  {
    name: "Rock Dove (Pigeon)",
    scientific: "Columba livia",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/Rock_Pigeon_%28Columba_livia%29.jpg/640px-Rock_Pigeon_%28Columba_livia%29.jpg",
    vulnScore: 65,
    trend: +8,
    reason: "Highly adaptive. Have developed thicker skulls, but still suffer from orientation issues in high density zones."
  }
];

const Species = () => {
  return (
    <div className="max-w-7xl mx-auto py-8">
      <div className="text-center mb-16">
        <h1 className="text-5xl font-bold mb-4">Species Vulnerability</h1>
        <p className="text-xl text-muted max-w-3xl mx-auto">
          Not all birds are affected equally. Size, nesting habits, and reliance on magnetic navigation determine the risk factor.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {speciesList.map((bird, idx) => (
          <motion.div 
            key={idx}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.1 }}
            className="bg-surface rounded-3xl border border-gray-800 overflow-hidden shadow-xl hover:shadow-[0_0_20px_rgba(0,100,255,0.2)] transition-shadow"
          >
            <div className="h-48 overflow-hidden relative">
              <img src={bird.image} alt={bird.name} className="w-full h-full object-cover transition-transform duration-700 hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0d2238] to-transparent"></div>
              <div className="absolute bottom-4 left-4">
                <h2 className="text-2xl font-bold text-white leading-tight">{bird.name}</h2>
                <p className="text-gray-400 italic font-serif">{bird.scientific}</p>
              </div>
            </div>

            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <div className="flex flex-col">
                  <span className="text-sm text-gray-500 mb-1">Vulnerability</span>
                  <div className="flex items-center gap-2">
                    {bird.vulnScore > 80 ? <AlertTriangle className="text-red-500" size={20} /> : <ShieldCheck className="text-green-500" size={20} />}
                    <span className={`text-2xl font-black ${bird.vulnScore > 80 ? 'text-red-500' : bird.vulnScore > 60 ? 'text-yellow-500' : 'text-green-500'}`}>
                      {bird.vulnScore}/100
                    </span>
                  </div>
                </div>
                
                <div className="flex flex-col items-end">
                  <span className="text-sm text-gray-500 mb-1">Population Trend</span>
                  <div className={`flex items-center gap-1 font-bold px-3 py-1 rounded-full ${bird.trend < 0 ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
                    {bird.trend < 0 ? <TrendingDown size={16} /> : <TrendingUp size={16} />}
                    {Math.abs(bird.trend)}%
                  </div>
                </div>
              </div>

              <div className="bg-gray-900/50 p-4 rounded-xl border border-gray-800">
                <h4 className="text-sm text-gray-400 uppercase tracking-wider mb-2 font-bold">Why?</h4>
                <p className="text-gray-300 text-sm leading-relaxed">{bird.reason}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default Species;
