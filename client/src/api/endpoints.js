import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const getRadiationData  = () => axios.get(`${API_URL}/radiation`);
export const getBirdPopulation = () => axios.get(`${API_URL}/birds`);
export const getTowerLocations = () => axios.get(`${API_URL}/towers`);
export const getHatchingData   = () => axios.get(`${API_URL}/hatching`);
export const getStats          = () => axios.get(`${API_URL}/stats`);
export const getDataStatus     = () => axios.get(`${API_URL}/data-status`);
export const resetData         = () => axios.post(`${API_URL}/reset-data`);
export const uploadCSV         = (formData, onProgress) =>
  axios.post(`${API_URL}/upload-csv`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: onProgress,
  });

export const chatWithGemini = (message, history) =>
  axios.post(`${API_URL}/chat`, { message, history });

export const analyzeCSV = (formData) =>
  axios.post(`${API_URL}/analyze-csv`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
