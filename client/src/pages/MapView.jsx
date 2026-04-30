import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from 'react-leaflet';
import * as api from '../api/endpoints';
import { useData } from '../context/DataContext';

// Sample hardcoded zones as requested
const zones = [
  { id: 1, lat: 50.8503, lng: 4.3517, type: 'high_rad', details: 'Belgium (Brussels) - GSM 900/1800. House sparrow drop 30%.', color: '#ff4d4d', radius: 20 },
  { id: 2, lat: 28.6139, lng: 77.2090, type: 'low_bird', details: 'India (Delhi) - 13% decline in bird species.', color: '#ff9900', radius: 15 },
  { id: 3, lat: 40.4168, lng: -3.7038, type: 'high_rad', details: 'Spain (Madrid) - 5G Testing zone.', color: '#ff4d4d', radius: 25 },
  { id: 4, lat: 51.0500, lng: 3.7167, type: 'safe', details: 'Belgium (Ghent Suburb) - Low EMR zone. Healthy sparrow pop.', color: '#00ff88', radius: 10 },
];

const MapView = () => {
  const { refreshKey, mode } = useData();
  const [towers, setTowers] = useState([]);

  useEffect(() => {
    const fetchTowers = async () => {
      try {
        const res = await api.getTowerLocations();
        setTowers(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchTowers();
  }, [refreshKey]);

  return (
    <div className="h-full space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-4xl font-bold mb-2">Global EMR Map</h1>
          <p className="text-muted">Interactive map showing tested regions, tower locations, and ecological impact zones.</p>
        </div>
        <span className={`text-xs px-3 py-1 rounded-full border flex items-center gap-1.5 self-start mt-2
          ${mode === 'live' ? 'bg-green-900/50 border-green-700 text-green-300' : 'bg-gray-800 border-gray-700 text-gray-400'}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${mode === 'live' ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`} />
          {mode === 'live' ? 'Live Data' : 'Sample Data'}
        </span>
      </div>

      <div className="flex gap-4 mb-4">
        <span className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[#ff4d4d]"></div> High Radiation Zone</span>
        <span className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[#ff9900]"></div> Low Bird Density</span>
        <span className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[#00ff88]"></div> Safe Habitat</span>
      </div>

      <div className="w-full h-[600px] rounded-2xl overflow-hidden border border-gray-800 shadow-2xl relative z-0">
        <MapContainer center={[35, 20]} zoom={3} scrollWheelZoom={true} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
          
          {/* Overlay DB Towers as small markers */}
          {towers.map(t => (
            <CircleMarker 
              key={`tower-${t.id}`} 
              center={[t.lat, t.lng]} 
              radius={4} 
              pathOptions={{ fillColor: '#3399ff', color: 'transparent', fillOpacity: 0.7 }}
            >
              <Popup>
                <div className="text-gray-900 font-sans">
                  <strong>Tower #{t.id}</strong><br/>
                  Type: {t.frequency_type}<br/>
                  Height: {t.tower_height}m
                </div>
              </Popup>
            </CircleMarker>
          ))}

          {/* Highlight Zones */}
          {zones.map(z => (
            <CircleMarker 
              key={`zone-${z.id}`}
              center={[z.lat, z.lng]}
              radius={z.radius}
              pathOptions={{ fillColor: z.color, color: z.color, fillOpacity: 0.4 }}
            >
              <Popup>
                <div className="text-gray-900 font-sans p-1">
                  <strong>{z.type === 'safe' ? 'Protected Habitat' : 'Danger Zone'}</strong>
                  <p className="mt-1">{z.details}</p>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};

export default MapView;
