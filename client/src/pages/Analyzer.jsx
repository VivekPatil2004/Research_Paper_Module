import React, { useState } from 'react';
import { Upload, FileText, Brain, BarChart2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import * as api from '../api/endpoints';

const Analyzer = () => {
  const [file, setFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [results, setResults] = useState(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setAnalyzing(true);
    setResults(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.analyzeCSV(formData);
      setResults(res.data);
    } catch (err) {
      console.error(err);
      alert('Error analyzing file. Ensure backend is running and Gemini API key is set.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto py-6">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Dataset AI Analyzer</h1>
        <p className="text-xl text-muted">Upload your own ecological dataset (CSV) and let Gemini AI find hidden patterns.</p>
      </div>

      <div className="bg-surface p-10 rounded-2xl border border-gray-800 flex flex-col items-center justify-center border-dashed">
        {!file ? (
          <div className="text-center">
            <input 
              type="file" 
              accept=".csv" 
              onChange={handleFileChange} 
              id="csv-upload"
              className="hidden" 
            />
            <label htmlFor="csv-upload" className="cursor-pointer bg-primary/10 hover:bg-primary/20 text-primary px-8 py-6 rounded-2xl border-2 border-primary/30 flex flex-col items-center gap-4 transition-all">
              <Upload size={48} />
              <span className="text-xl font-bold">Select CSV File</span>
              <span className="text-sm font-normal text-muted">Sample format: Year | Location | Avg_MHz | Bird_Count</span>
            </label>
          </div>
        ) : (
          <div className="text-center w-full max-w-md">
            <div className="bg-gray-800 p-4 rounded-xl flex items-center justify-between mb-6">
              <div className="flex items-center gap-3 overflow-hidden">
                <FileText className="text-primary shrink-0" size={24} />
                <span className="truncate text-gray-300">{file.name}</span>
              </div>
              <button onClick={() => setFile(null)} className="text-gray-500 hover:text-white px-2">✕</button>
            </div>
            
            <button 
              onClick={handleAnalyze} 
              disabled={analyzing}
              className={`w-full py-4 rounded-xl font-bold flex justify-center items-center gap-2 transition-all shadow-[0_0_15px_rgba(0,255,136,0.2)] ${analyzing ? 'bg-gray-700 text-gray-400' : 'bg-primary text-gray-900 hover:bg-secondary'}`}
            >
              {analyzing ? (
                <><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-400"></div> Analyzing through Gemini...</>
              ) : (
                <><Brain size={20} /> Generate AI Insight</>
              )}
            </button>
          </div>
        )}
      </div>

      {results && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-8"
        >
          <div className="bg-purple-900/20 border border-purple-500/30 p-8 rounded-2xl md:col-span-2 shadow-[0_0_30px_rgba(168,85,247,0.1)]">
            <h3 className="text-2xl font-bold text-purple-400 mb-4 flex items-center gap-2">
              <SparklesIcon /> AI Ecological Insight
            </h3>
            <div className="text-lg text-gray-200 leading-relaxed font-sans whitespace-pre-wrap pl-6 border-l-4 border-purple-500/50">
              {results.insight}
            </div>
          </div>

          <div className="bg-surface p-6 rounded-2xl border border-gray-800">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2"><BarChart2 size={20}/> Data Snapshot</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-700">
                    {results.columns.map(c => <th key={c} className="py-2 text-gray-400">{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {results.data.slice(0, 5).map((row, i) => (
                    <tr key={i} className="border-b border-gray-800/50">
                      {results.columns.map(c => <td key={c} className="py-2">{row[c]}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-xs text-gray-500 mt-4 text-center">Showing top 5 rows</p>
            </div>
          </div>

          <div className="bg-surface p-6 rounded-2xl border border-gray-800">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2"><BarChart2 size={20}/> Quick Visualization</h3>
            <div className="h-[250px]">
               {results.columns.length >= 2 ? (
                 <ResponsiveContainer width="100%" height="100%">
                   <BarChart data={results.data.slice(0,10)}>
                     <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                     <XAxis dataKey={results.columns[0]} stroke="#888" tick={{fontSize: 12}} />
                     <YAxis stroke="#888" />
                     <Tooltip contentStyle={{ backgroundColor: '#0d2238', borderColor: '#333' }} />
                     <Bar dataKey={results.columns.find(c => c !== results.columns[0] && !isNaN(results.data[0][c])) || results.columns[1]} fill="#00ff88" radius={[4, 4, 0, 0]} />
                   </BarChart>
                 </ResponsiveContainer>
               ) : (
                 <div className="flex items-center justify-center h-full text-gray-500">Not enough columns to plot automatically.</div>
               )}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

const SparklesIcon = () => <Brain size={24} className="text-purple-400" />;

export default Analyzer;
