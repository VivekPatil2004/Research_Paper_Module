import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [mode, setMode] = useState('sample');       // 'sample' | 'live'
  const [meta, setMeta] = useState(null);           // { filename, uploadedAt, skipped, counts }
  const [refreshKey, setRefreshKey] = useState(0);  // bump to force all charts to refetch

  // Check server state on mount (in case server already has data from a previous upload)
  useEffect(() => {
    axios.get(`${API}/data-status`).then(({ data }) => {
      if (data.mode === 'live') {
        setMode('live');
        setMeta({ filename: data.filename, uploadedAt: data.uploadedAt, skipped: data.skipped, counts: data.counts });
      }
    }).catch(() => {});
  }, []);

  const notifyUpload = useCallback((filename, uploadedAt, skipped, counts) => {
    setMode('live');
    setMeta({ filename, uploadedAt, skipped, counts });
    setRefreshKey(k => k + 1);
  }, []);

  const resetData = useCallback(async () => {
    await axios.post(`${API}/reset-data`);
    setMode('sample');
    setMeta(null);
    setRefreshKey(k => k + 1);
  }, []);

  return (
    <DataContext.Provider value={{ mode, meta, refreshKey, notifyUpload, resetData }}>
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);
