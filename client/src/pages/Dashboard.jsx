import React, { useEffect, useState } from 'react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import { Activity, EggOff, Bug, Info } from 'lucide-react';
import * as api from '../api/endpoints';
import { useData } from '../context/DataContext';

const COLORS = ['#00ff88', '#00cc66', '#ff4d4d', '#ff9900', '#3399ff'];

const StatCard = ({ title, value, subtext, icon: Icon, delay }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="bg-surface p-6 rounded-2xl border border-gray-800 shadow-lg"
  >
    <div className="flex justify-between items-start mb-4">
      <div className="p-3 bg-gray-800 rounded-lg text-primary">
        <Icon size={24} />
      </div>
    </div>
    <h3 className="text-3xl font-black text-white mb-2">{value}</h3>
    <p className="text-lg font-medium text-gray-300">{title}</p>
    <p className="text-sm text-gray-500 mt-2">{subtext}</p>
  </motion.div>
);

const Dashboard = () => {
  const { refreshKey, mode } = useData();
  const [radiationData, setRadiationData] = useState([]);
  const [birdsData, setBirdsData] = useState([]);
  const [hatchingData, setHatchingData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const fetchData = async () => {
      try {
        const [radRes, birdRes, hatchRes] = await Promise.all([
          api.getRadiationData(),
          api.getBirdPopulation(),
          api.getHatchingData()
        ]);
        setRadiationData(Array.isArray(radRes.data) ? radRes.data : []);
        setBirdsData(Array.isArray(birdRes.data) ? birdRes.data : []);
        setHatchingData(Array.isArray(hatchRes.data) ? hatchRes.data : []);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [refreshKey]);

  // Prepare data for UI
  const lineChartData = React.useMemo(() => {
    // If all records are from the same year (e.g. Kaggle cross-sectional data),
    // group by location/district instead of year.
    const uniqueYears = new Set([...radiationData.map(r => r.year), ...birdsData.map(b => b.year)]);
    const groupByLocation = uniqueYears.size <= 1;

    const grouped = {};
    radiationData.forEach(r => {
      const key = groupByLocation ? (r.location || 'Unknown') : r.year;
      if(!grouped[key]) grouped[key] = { label: key, radiation: 0, birds: 0, radCount:0, birdCount:0 };
      grouped[key].radiation += parseFloat(r.signal_strength);
      grouped[key].radCount++;
    });
    birdsData.forEach(b => {
      const key = groupByLocation ? (b.location || 'Unknown') : b.year;
      if(!grouped[key]) grouped[key] = { label: key, radiation: 0, birds: 0, radCount:0, birdCount:0 };
      grouped[key].birds += b.population_count;
      grouped[key].birdCount++;
    });
    return Object.values(grouped).map(g => ({
      label: g.label,
      avgRadiation: g.radCount ? parseFloat((g.radiation / g.radCount).toFixed(2)) : 0,
      totalBirds: g.birds
    })).sort((a,b) => groupByLocation ? String(a.label).localeCompare(String(b.label)) : a.label - b.label);
  }, [radiationData, birdsData]);

  const barChartData = React.useMemo(() => {
    // Avg hatching near vs far
    let nearSum = 0, nearCount = 0;
    let farSum = 0, farCount = 0;
    hatchingData.forEach(h => {
      if(h.near_tower) {
        nearSum += parseFloat(h.hatching_success_rate);
        nearCount++;
      } else {
        farSum += parseFloat(h.hatching_success_rate);
        farCount++;
      }
    });
    return [
      { name: 'Near Towers (<200m)', success: nearCount ? parseFloat((nearSum/nearCount).toFixed(2)) : 0 },
      { name: 'Far from Towers (>1km)', success: farCount ? parseFloat((farSum/farCount).toFixed(2)) : 0 }
    ];
  }, [hatchingData]);

  const pieChartData = React.useMemo(() => {
    const speciesCount = {};
    birdsData.forEach(b => {
      speciesCount[b.species] = (speciesCount[b.species] || 0) + b.population_count;
    });
    return Object.entries(speciesCount).map(([name, value]) => ({ name, value }));
  }, [birdsData]);

  const hasHatchingData = hatchingData && hatchingData.length > 0;


  if (loading) {
    return <div className="flex h-full items-center justify-center"><div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div></div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-4xl font-bold mb-2">Metrics Dashboard</h1>
          <p className="text-muted">Data-driven insights from Belgium, Spain and India studies.</p>
        </div>
        <span className={`text-xs px-3 py-1 rounded-full border flex items-center gap-1.5 self-start mt-2
          ${mode === 'live'
            ? 'bg-green-900/50 border-green-700 text-green-300'
            : 'bg-gray-800 border-gray-700 text-gray-400'}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${mode === 'live' ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`} />
          {mode === 'live' ? 'Live Data' : 'Sample Data'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard delay={0.1} title="Hatching Success Drop" value="22-37%" subtext="In areas near 900/1800 MHz towers" icon={EggOff} />
        <StatCard delay={0.2} title="Species Decline" value="13%" subtext="Drop in urban bird species in test cities" icon={Activity} />
        <StatCard delay={0.3} title="Insect Biomass Loss" value="40-60%" subtext="Disrupting the crucial food chain for birds" icon={Bug} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-surface p-6 rounded-2xl border border-gray-800">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2"><Info size={18}/> Radiation vs Bird Population Trend</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="label" stroke="#888" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="left" stroke="#00ff88" />
                <YAxis yAxisId="right" orientation="right" stroke="#ff4d4d" />
                <Tooltip contentStyle={{ backgroundColor: '#0d2238', borderColor: '#333' }} />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="totalBirds" name="Total Birds" stroke="#00ff88" strokeWidth={3} />
                <Line yAxisId="right" type="monotone" dataKey="avgRadiation" name="Avg Signal Strength" stroke="#ff4d4d" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-surface p-6 rounded-2xl border border-gray-800">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2"><Info size={18}/> Hatching Success Rate</h3>
          <div className="h-[300px]">
            {!hasHatchingData ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500 border border-dashed border-gray-700 rounded-xl bg-gray-900/30">
                <Info size={32} className="mb-2 opacity-50" />
                <p>No hatching metrics found in uploaded dataset</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis dataKey="name" stroke="#888" />
                  <YAxis stroke="#888" domain={[0, 100]} />
                  <Tooltip cursor={{ fill: '#1a334d' }} contentStyle={{ backgroundColor: '#0d2238', borderColor: '#333' }} />
                  <Legend />
                  <Bar dataKey="success" name="Success Rate (%)" fill="#3399ff" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-surface p-6 rounded-2xl border border-gray-800 lg:col-span-2">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2"><Info size={18}/> Species Demographics</h3>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={130}
                  paddingAngle={5}
                  dataKey="value"
                  label={({name, percent}) => `${name} (${(percent * 100).toFixed(0)}%)`}
                >
                  {pieChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0d2238', borderColor: '#333' }} />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Dashboard;
