import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, CheckCircle2, AlertCircle, X, RotateCcw } from 'lucide-react';
import axios from 'axios';
import { useData } from '../context/DataContext';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// ─── Toast component ───────────────────────────────────────────────────────
const Toast = ({ type, message, onClose }) => (
  <motion.div
    initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
    className={`fixed top-4 right-4 z-50 flex items-start gap-3 px-5 py-4 rounded-xl shadow-2xl border max-w-sm
      ${type === 'success'
        ? 'bg-green-950 border-green-700 text-green-200'
        : 'bg-red-950 border-red-700 text-red-200'}`}
  >
    {type === 'success'
      ? <CheckCircle2 size={20} className="text-green-400 shrink-0 mt-0.5" />
      : <AlertCircle  size={20} className="text-red-400 shrink-0 mt-0.5" />}
    <p className="text-sm leading-relaxed">{message}</p>
    <button onClick={onClose} className="text-current opacity-50 hover:opacity-100 ml-1">
      <X size={16} />
    </button>
  </motion.div>
);

// ─── Data Mode Badge ───────────────────────────────────────────────────────
export const DataBadge = () => {
  const { mode, meta, resetData } = useData();
  return (
    <div className="flex items-center gap-2">
      {mode === 'live' ? (
        <>
          <span className="flex items-center gap-1.5 bg-green-900/50 border border-green-700 text-green-300 text-xs px-3 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            Live Data
            {meta?.filename && <span className="opacity-60 ml-1">· {meta.filename}</span>}
          </span>
          <button
            onClick={resetData}
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-white transition-colors"
            title="Reset to sample data"
          >
            <RotateCcw size={12} /> Reset
          </button>
        </>
      ) : (
        <span className="flex items-center gap-1.5 bg-gray-800 border border-gray-700 text-gray-400 text-xs px-3 py-1 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-gray-500" />
          Sample Data
        </span>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════
const CSVUpload = ({ onClose }) => {
  const { notifyUpload } = useData();
  const [dragging, setDragging]     = useState(false);
  const [file, setFile]             = useState(null);
  const [progress, setProgress]     = useState(0);
  const [uploading, setUploading]   = useState(false);
  const [toast, setToast]           = useState(null);
  const inputRef = useRef();

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 5000);
  };

  const handleFile = useCallback((f) => {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith('.csv')) {
      showToast('error', 'Only .csv files are accepted. Please select a CSV file.');
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      showToast('error', 'File too large. Maximum size is 10 MB.');
      return;
    }
    setFile(f);
    setProgress(0);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault(); setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }, [handleFile]);

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true); setProgress(0);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const { data } = await axios.post(`${API}/upload-csv`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          setProgress(Math.round((e.loaded / e.total) * 100));
        },
      });

      notifyUpload(data.filename, data.uploadedAt, data.skipped, data.parsed);
      const skippedMsg = data.skipped > 0 ? ` (${data.skipped} bad rows skipped)` : '';
      showToast('success', `✓ ${data.filename} uploaded — ${data.rows} rows parsed${skippedMsg}. All charts updated.`);
      setTimeout(() => onClose?.(), 1800);
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Upload failed.';
      const hint = err.response?.data?.hint ? `\n${err.response.data.hint}` : '';
      showToast('error', msg + hint);
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {toast && <Toast {...toast} onClose={() => setToast(null)} />}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
        className="bg-surface border border-gray-800 rounded-2xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-white text-lg">Upload Your CSV Dataset</h3>
            <p className="text-muted text-sm mt-0.5">Max 10 MB · .csv only · All charts update instantly</p>
          </div>
          {onClose && (
            <button onClick={onClose} className="text-gray-500 hover:text-white">
              <X size={20} />
            </button>
          )}
        </div>

        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => !file && inputRef.current?.click()}
          className={`relative rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-all
            ${dragging ? 'border-primary bg-primary/10' : 'border-gray-700 hover:border-gray-500 bg-gray-900/30'}
            ${file ? 'cursor-default' : ''}`}
        >
          <input ref={inputRef} type="file" accept=".csv" className="hidden"
            onChange={(e) => handleFile(e.target.files[0])} />

          {!file ? (
            <div className="space-y-3">
              <Upload size={36} className={`mx-auto ${dragging ? 'text-primary' : 'text-gray-500'}`} />
              <p className="text-gray-300 font-medium">Drag & drop your CSV here</p>
              <p className="text-gray-600 text-sm">or click to browse</p>
              <p className="text-gray-600 text-xs mt-2">
                Expected columns: <span className="text-gray-500">species, signal_strength_dbm, bird_count, hatching_success_pct, frequency_mhz …</span>
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-left">
              <FileText size={28} className="text-primary shrink-0" />
              <div className="flex-1 overflow-hidden">
                <p className="text-white font-medium truncate">{file.name}</p>
                <p className="text-gray-500 text-sm">{(file.size / 1024).toFixed(1)} KB</p>
              </div>
              <button onClick={(e) => { e.stopPropagation(); setFile(null); setProgress(0); }}
                className="text-gray-500 hover:text-white">
                <X size={18} />
              </button>
            </div>
          )}
        </div>

        {/* Progress bar */}
        {uploading && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted">
              <span>Uploading &amp; processing…</span><span>{progress}%</span>
            </div>
            <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-primary rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ ease: 'linear' }}
              />
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={handleUpload}
            disabled={!file || uploading}
            className={`flex-1 py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2
              ${file && !uploading
                ? 'bg-primary text-gray-900 hover:bg-secondary shadow-[0_0_20px_rgba(0,255,136,0.2)]'
                : 'bg-gray-800 text-gray-500 cursor-not-allowed'}`}
          >
            {uploading
              ? <><div className="w-4 h-4 border-2 border-gray-500 border-t-gray-300 rounded-full animate-spin" /> Processing…</>
              : <><Upload size={16} /> Upload &amp; Refresh Charts</>}
          </button>
        </div>
      </motion.div>
    </>
  );
};

export default CSVUpload;
