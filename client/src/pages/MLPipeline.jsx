import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ScatterChart, Scatter, BarChart, Bar, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine, Cell,
} from 'recharts';
import { Brain, Activity, TrendingDown, Zap, AlertCircle, CheckCircle2, Loader2, RotateCcw } from 'lucide-react';
import { useData } from '../context/DataContext';

const ML_API = 'http://localhost:5001/api/ml';

// ─── Colour palette matching site theme ────────────────────────────────────
const C = { lr: '#3399ff', rf: '#00ff88', gb: '#ff9900', neg: '#ff4d4d', pos: '#00ff88' };

// ─── Small reusable card ───────────────────────────────────────────────────
const Card = ({ children, className = '' }) => (
  <div className={`bg-surface rounded-2xl border border-gray-800 p-6 ${className}`}>
    {children}
  </div>
);

const SectionTitle = ({ children }) => (
  <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">{children}</h2>
);

// ─── Metric badge ──────────────────────────────────────────────────────────
const MetricBadge = ({ label, rmse, r2, color }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
    className="bg-gray-900 rounded-xl p-5 border-l-4 flex-1"
    style={{ borderColor: color }}
  >
    <p className="text-muted text-sm mb-2">{label}</p>
    <p className="text-3xl font-black mb-1" style={{ color }}>R² {(r2 * 100).toFixed(1)}%</p>
    <p className="text-gray-400 text-sm">RMSE&nbsp;=&nbsp;{rmse}</p>
  </motion.div>
);

// ─── Actual vs Predicted scatter ───────────────────────────────────────────
const ScatterPanel = ({ data, label, color }) => {
  const allVals = data.flatMap(d => [d.actual, d.predicted]);
  const mn = Math.min(...allVals) - 0.3;
  const mx = Math.max(...allVals) + 0.3;
  return (
    <Card>
      <h3 className="font-bold text-lg mb-4" style={{ color }}>{label}</h3>
      <ResponsiveContainer width="100%" height={220}>
        <ScatterChart margin={{ top: 4, right: 4, bottom: 4, left: -10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e3a50" />
          <XAxis dataKey="actual" name="Actual" stroke="#8a9ab0" tick={{ fontSize: 11 }}
            label={{ value: 'Actual', position: 'insideBottom', offset: -2, fill: '#8a9ab0', fontSize: 11 }} />
          <YAxis dataKey="predicted" name="Predicted" stroke="#8a9ab0" tick={{ fontSize: 11 }}
            domain={[mn, mx]} />
          <Tooltip cursor={{ strokeDasharray: '3 3' }}
            contentStyle={{ backgroundColor: '#0d2238', borderColor: '#333', fontSize: 12 }}
            formatter={(v) => v.toFixed(2)} />
          <ReferenceLine segment={[{ x: mn, y: mn }, { x: mx, y: mx }]}
            stroke="#ffffff33" strokeDasharray="4 4" />
          <Scatter data={data} fill={color} fillOpacity={0.75} />
        </ScatterChart>
      </ResponsiveContainer>
    </Card>
  );
};

// ─── Feature importance bar ────────────────────────────────────────────────
const ImportanceChart = ({ data, label, color }) => (
  <Card>
    <h3 className="font-bold text-lg mb-4" style={{ color }}>{label} – Feature Importance</h3>
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 30 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e3a50" />
        <XAxis type="number" stroke="#8a9ab0" tick={{ fontSize: 11 }} />
        <YAxis type="category" dataKey="feature" stroke="#8a9ab0"
          tick={{ fontSize: 10 }} width={180} />
        <Tooltip contentStyle={{ backgroundColor: '#0d2238', borderColor: '#333', fontSize: 12 }}
          formatter={(v) => v.toFixed(4)} />
        <Bar dataKey="importance" fill={color} radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  </Card>
);

// ─── Correlation bar chart ─────────────────────────────────────────────────
const CorrelationChart = ({ data }) => (
  <Card className="col-span-2">
    <SectionTitle><TrendingDown size={20} className="text-primary" /> Feature Correlation with Sparrow Count</SectionTitle>
    <ResponsiveContainer width="100%" height={250}>
      <BarChart data={data} margin={{ top: 4, right: 4, bottom: 50, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e3a50" />
        <XAxis dataKey="feature" stroke="#8a9ab0" tick={{ fontSize: 10, angle: -35, textAnchor: 'end' }} interval={0} />
        <YAxis stroke="#8a9ab0" tick={{ fontSize: 11 }} domain={[-1, 1]} />
        <ReferenceLine y={0} stroke="#ffffff33" />
        <Tooltip contentStyle={{ backgroundColor: '#0d2238', borderColor: '#333', fontSize: 12 }}
          formatter={(v) => v.toFixed(3)} />
        <Bar dataKey="correlation" radius={[4, 4, 0, 0]}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.correlation >= 0 ? C.pos : C.neg} fillOpacity={0.85} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
    <p className="text-xs text-muted mt-2">Green = positive correlation, Red = negative correlation with male sparrow count</p>
  </Card>
);

// ─── Model comparison bars ─────────────────────────────────────────────────
const ComparisonChart = ({ results }) => {
  const models = Object.keys(results);
  const rmseData = models.map(m => ({ model: m, value: results[m].rmse }));
  const r2Data   = models.map(m => ({ model: m, value: parseFloat((results[m].r2 * 100).toFixed(1)) }));
  const colors   = [C.lr, C.rf, C.gb];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Card>
        <h3 className="font-bold text-lg mb-4">RMSE ↓ Lower is better</h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={rmseData} margin={{ top: 4, right: 4, bottom: 4, left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e3a50" />
            <XAxis dataKey="model" stroke="#8a9ab0" tick={{ fontSize: 11 }} />
            <YAxis stroke="#8a9ab0" tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ backgroundColor: '#0d2238', borderColor: '#333', fontSize: 12 }} />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {rmseData.map((_, i) => <Cell key={i} fill={colors[i]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>
      <Card>
        <h3 className="font-bold text-lg mb-4">R² Score ↑ Higher is better</h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={r2Data} margin={{ top: 4, right: 4, bottom: 4, left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e3a50" />
            <XAxis dataKey="model" stroke="#8a9ab0" tick={{ fontSize: 11 }} />
            <YAxis stroke="#8a9ab0" tick={{ fontSize: 11 }} domain={[0, 100]} />
            <Tooltip contentStyle={{ backgroundColor: '#0d2238', borderColor: '#333', fontSize: 12 }}
              formatter={(v) => `${v}%`} />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {r2Data.map((_, i) => <Cell key={i} fill={colors[i]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
};

// ─── EDA: EMR scatter ─────────────────────────────────────────────────────
const EDAScatter = ({ data, xKey, xLabel, title }) => (
  <Card>
    <h3 className="font-bold text-lg mb-4 text-primary">{title}</h3>
    <ResponsiveContainer width="100%" height={220}>
      <ScatterChart margin={{ top: 4, right: 4, bottom: 16, left: -10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e3a50" />
        <XAxis dataKey={xKey} name={xLabel} stroke="#8a9ab0" tick={{ fontSize: 11 }}
          label={{ value: xLabel, position: 'insideBottom', offset: -8, fill: '#8a9ab0', fontSize: 11 }} />
        <YAxis dataKey="sparrow" name="Sparrows" stroke="#8a9ab0" tick={{ fontSize: 11 }} />
        <Tooltip contentStyle={{ backgroundColor: '#0d2238', borderColor: '#333', fontSize: 12 }}
          formatter={(v, n) => [v, n]} />
        <Scatter data={data} fill="#3399ff" fillOpacity={0.6} />
      </ScatterChart>
    </ResponsiveContainer>
  </Card>
);

// ─── District box plot approximation ──────────────────────────────────────
const DistrictChart = ({ data }) => {
  const rows = Object.entries(data).map(([district, s]) => ({
    district, min: s.min, q1: s.q1, median: s.median, q3: s.q3, max: s.max, mean: s.mean,
  }));
  return (
    <Card>
      <h3 className="font-bold text-lg mb-4 text-primary">Sparrow Count by District (median & mean)</h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={rows} margin={{ top: 4, right: 4, bottom: 40, left: -10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e3a50" />
          <XAxis dataKey="district" stroke="#8a9ab0" tick={{ fontSize: 10, angle: -25, textAnchor: 'end' }} interval={0} />
          <YAxis stroke="#8a9ab0" tick={{ fontSize: 11 }} />
          <Tooltip contentStyle={{ backgroundColor: '#0d2238', borderColor: '#333', fontSize: 12 }} />
          <Legend />
          <Bar dataKey="median" fill={C.rf} radius={[4, 4, 0, 0]} name="Median" />
          <Bar dataKey="mean"   fill={C.lr} radius={[4, 4, 0, 0]} name="Mean"   />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
};

// ─── Insights panel ────────────────────────────────────────────────────────
const insights = [
  { icon: '📡', text: 'Higher EMR (Total GSM V/m) negatively correlates with sparrow count — aligns with Everaert & Bauwens (2007).' },
  { icon: '🐝', text: 'Insect Abundance is the strongest positive driver — more insects = more food = more sparrows.' },
  { icon: '🌿', text: 'Vegetation Score matters — green cover provides nesting shelter and reduces reflected EMR.' },
  { icon: '🏆', text: 'Random Forest outperforms Linear Regression — the EMR–sparrow relationship is non-linear.' },
  { icon: '📊', text: 'Dataset: 150 observation points across 6 Belgian suburbs. Larger datasets would improve accuracy.' },
];

// ═══════════════════════════════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════════════════════════════
const MLPipeline = () => {
  const { refreshKey } = useData();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  const fetchPipeline = () => {
    setLoading(true);
    setData(null);
    fetch(`${ML_API}/pipeline`)
      .then(r => { if (!r.ok) throw new Error('Flask server error'); return r.json(); })
      .then(d => { setData(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  };

  const resetToSynthetic = async () => {
    await fetch(`${ML_API}/reset`, { method: 'POST' });
    fetchPipeline();
  };

  useEffect(() => { fetchPipeline(); }, [refreshKey]);

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
      <Loader2 size={48} className="text-primary animate-spin" />
      <p className="text-muted">Running Python ML pipeline…</p>
      <p className="text-xs text-gray-600">LinearRegression · RandomForest · GradientBoosting</p>
    </div>
  );

  if (error) return (
    <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
      <AlertCircle size={48} className="text-red-400" />
      <p className="text-red-400 text-xl font-bold">Cannot reach Flask ML server</p>
      <p className="text-muted">Start it with:</p>
      <code className="bg-gray-900 px-4 py-2 rounded-lg text-primary text-sm">
        ./run_ml_server.bat
      </code>
    </div>
  );

  // ── Derived display data ─────────────────────────────────────────────────
  const { results, scatter, rfImportance, gbImportance, correlation,
          emrScatter, insectScatter, histogram, districtBox,
          datasetShape, targetMean, usedSyntheticData } = data;

  const corrData = Object.entries(correlation)
    .map(([feature, val]) => ({ feature: feature.replace(/_/g, ' ').replace('V per m','V/m'), correlation: val }))
    .sort((a, b) => b.correlation - a.correlation);

  const rfImpData = Object.entries(rfImportance)
    .map(([feature, importance]) => ({ feature: feature.replace(/_/g, ' '), importance }))
    .sort((a, b) => a.importance - b.importance);

  const gbImpData = Object.entries(gbImportance)
    .map(([feature, importance]) => ({ feature: feature.replace(/_/g, ' '), importance }))
    .sort((a, b) => a.importance - b.importance);

  const bestModel = Object.entries(results).reduce((a, b) => a[1].rmse < b[1].rmse ? a : b)[0];

  return (
    <div className="space-y-10 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Brain size={32} className="text-primary" />
              <h1 className="text-4xl font-bold">ML Pipeline — House Sparrow EMR</h1>
            </div>
            <p className="text-muted">
              Full Python pipeline: preprocessing → training → evaluation → feature importance.
              Based on <em>Bhosale et al.</em> / Everaert &amp; Bauwens (2007).
            </p>
          </div>
          {data && !data.usedSyntheticData && (
            <button onClick={resetToSynthetic}
              className="flex items-center gap-2 text-sm px-4 py-2 rounded-xl border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 transition-all self-start mt-1">
              <RotateCcw size={14} /> Reset to Synthetic
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-3 mt-4">
          <span className="bg-gray-800 text-xs px-3 py-1 rounded-full text-gray-300">
            {datasetShape.rows} rows × {datasetShape.cols} cols
          </span>
          <span className="bg-gray-800 text-xs px-3 py-1 rounded-full text-gray-300">
            Target mean: {targetMean} sparrows
          </span>
          {data.usedSyntheticData ? (
            <span className="bg-yellow-900/50 text-yellow-300 text-xs px-3 py-1 rounded-full border border-yellow-700">
              ⚠ Synthetic dataset — upload your CSV to train on real data
            </span>
          ) : (
            <span className="bg-green-900/50 text-green-300 text-xs px-3 py-1 rounded-full border border-green-700 flex items-center gap-1">
              <CheckCircle2 size={12} /> Trained on: {data.dataSource}
            </span>
          )}
          <span className="bg-green-900/50 text-green-300 text-xs px-3 py-1 rounded-full border border-green-700 flex items-center gap-1">
            <CheckCircle2 size={12} /> Python Flask running on :5001
          </span>
        </div>
      </motion.div>

      {/* ── STEP 3: EDA ──────────────────────────────────────────────────── */}
      <section>
        <SectionTitle><Activity size={20} className="text-primary" /> Step 3 — Exploratory Data Analysis</SectionTitle>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Histogram */}
          <Card>
            <h3 className="font-bold text-lg mb-4 text-primary">Distribution of Male Sparrow Count</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={histogram} margin={{ top: 4, right: 4, bottom: 4, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e3a50" />
                <XAxis dataKey="bin" stroke="#8a9ab0" tick={{ fontSize: 10 }} interval={2} />
                <YAxis stroke="#8a9ab0" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0d2238', borderColor: '#333', fontSize: 12 }} />
                <Bar dataKey="count" fill={C.lr} radius={[4, 4, 0, 0]} name="Frequency" />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <EDAScatter data={emrScatter}    xKey="emr"    xLabel="EMR Total GSM (V/m)"    title="Total GSM EMR vs Sparrow Count" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <EDAScatter data={insectScatter} xKey="insect" xLabel="Insect Abundance Index" title="Insect Abundance vs Sparrow Count" />
          <DistrictChart data={districtBox} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <CorrelationChart data={corrData} />
        </div>
      </section>

      {/* ── STEP 4+5: Model Results ──────────────────────────────────────── */}
      <section>
        <SectionTitle><Zap size={20} className="text-primary" /> Steps 4 & 5 — Model Training & Evaluation</SectionTitle>

        {/* Metric badges */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <MetricBadge label="Linear Regression"  {...results['Linear Regression']}  color={C.lr} />
          <MetricBadge label="Random Forest"       {...results['Random Forest']}       color={C.rf} />
          <MetricBadge label="Gradient Boosting"   {...results['Gradient Boosting']}   color={C.gb} />
        </div>

        {/* Best model callout */}
        <div className="bg-primary/10 border border-primary/30 rounded-xl px-6 py-4 mb-8 flex items-center gap-3">
          <CheckCircle2 size={20} className="text-primary shrink-0" />
          <p className="text-white">
            <span className="text-primary font-bold">Best model: {bestModel}</span>
            {' '}— RMSE {results[bestModel].rmse} | R² {(results[bestModel].r2 * 100).toFixed(1)}%
          </p>
        </div>

        <ComparisonChart results={results} />

        {/* Actual vs Predicted */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          <ScatterPanel data={scatter['Linear Regression']}  label="Linear Regression"  color={C.lr} />
          <ScatterPanel data={scatter['Random Forest']}       label="Random Forest"       color={C.rf} />
          <ScatterPanel data={scatter['Gradient Boosting']}   label="Gradient Boosting"   color={C.gb} />
        </div>
      </section>

      {/* ── STEP 6: Feature Importance ──────────────────────────────────── */}
      <section>
        <SectionTitle><Brain size={20} className="text-primary" /> Step 6 — Feature Importance</SectionTitle>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ImportanceChart data={rfImpData} label="Random Forest"     color={C.rf} />
          <ImportanceChart data={gbImpData} label="Gradient Boosting" color={C.gb} />
        </div>
      </section>

      {/* ── Insights ────────────────────────────────────────────────────── */}
      <section>
        <SectionTitle>Key Insights</SectionTitle>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {insights.map((ins, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="bg-surface border border-gray-800 rounded-xl p-5 flex gap-3">
              <span className="text-2xl">{ins.icon}</span>
              <p className="text-gray-300 text-sm leading-relaxed">{ins.text}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default MLPipeline;
