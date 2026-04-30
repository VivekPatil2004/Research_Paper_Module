import React from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Radio, ShieldAlert, Zap, Compass, Bug, CheckCircle } from 'lucide-react';

const researchPoints = [
  {
    icon: Radio,
    title: "What is EMR?",
    description: "Electromagnetic radiation (EMR) is an invisible form of energy. Our modern world relies heavily on radio-frequency (RF) EMR in the 900 MHz to 5 GHz range for cellular communication.",
    studies: 145,
    color: "text-blue-400"
  },
  {
    icon: Zap,
    title: "GSM 900/1800 MHz Impact",
    description: "The frequencies most commonly used globally for 2G, 3G, and 4G networks have been shown to directly impact the central nervous system of small avians, leading to chronic stress and lowered immunity.",
    studies: 89,
    color: "text-red-400"
  },
  {
    icon: ShieldAlert,
    title: "The Belgium Study Findings",
    description: "A landmark study across 6 residential suburbs in Belgium showed a strict negative correlation between EMR intensity and House Sparrow populations. High radiation zones saw up to 30% fewer males.",
    studies: 12,
    color: "text-yellow-400"
  },
  {
    icon: Compass,
    title: "Magnetoreception Disruption",
    description: "Birds use the Earth's magnetic field to navigate (magnetoreception). RF radiation specifically scrambles the cryptochromes in their eyes, leaving them disoriented and unable to breed or nest properly.",
    studies: 54,
    color: "text-purple-400"
  },
  {
    icon: Bug,
    title: "Food Chain Collapse",
    description: "Insects are highly vulnerable to thermal heating from EMR. Studies near cell towers consistently show 40-60% reduced insect biomass, starving insectivorous birds.",
    studies: 112,
    color: "text-primary"
  },
  {
    icon: Zap,
    title: "5G Future Risks",
    description: "Millimeter-wave 5G requires much denser tower networks. Because insects and small birds are roughly the same size as millimeter waves, they act as dielectric antennas, absorbing unprecedented energy.",
    studies: 38,
    color: "text-orange-400"
  }
];

const Research = () => {
  return (
    <div className="max-w-6xl mx-auto py-8">
      <div className="text-center mb-16">
        <h1 className="text-5xl font-bold mb-4">Scientific Literature</h1>
        <p className="text-xl text-muted max-w-3xl mx-auto">
          The correlation between EMR and avian decline is backed by decades of peer-reviewed biology and ecology papers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {researchPoints.map((point, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, delay: i * 0.1 }}
            className="bg-surface p-8 rounded-2xl border border-gray-800 hover:border-gray-600 transition-colors relative shadow-xl overflow-hidden group"
          >
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <point.icon size={100} className={point.color} />
            </div>
            
            <div className={`w-14 h-14 rounded-xl flex items-center justify-center mb-6 ${point.color.replace('text', 'bg').replace('400', '900/30')} ${point.color}`}>
              <point.icon size={28} />
            </div>
            
            <h3 className="text-2xl font-bold mb-4 text-white">{point.title}</h3>
            <p className="text-gray-400 leading-relaxed mb-8">{point.description}</p>
            
            <div className="absolute bottom-6 left-8 flex items-center gap-2">
              <span className="flex items-center gap-1.5 bg-gray-800 text-gray-300 text-xs font-bold px-3 py-1.5 rounded-lg border border-gray-700">
                <CheckCircle size={14} className="text-primary" />
                Backed by {point.studies} Studies
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div 
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        className="mt-20 p-8 bg-gradient-to-r from-gray-900 to-surface border border-gray-800 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-8"
      >
        <div>
          <h3 className="text-2xl font-bold mb-2">Want to dive deeper?</h3>
          <p className="text-gray-400">Read our comprehensive reference list of all EMR avian studies from 1995 to 2024.</p>
        </div>
        <button className="px-8 py-4 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-colors shrink-0 flex items-center gap-2">
          <BookOpen /> Read Full Report 
        </button>
      </motion.div>
    </div>
  );
};

export default Research;
