import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Bird, Activity, Map, Sliders, MessageSquare, Database, BookOpen, Lightbulb, AlertTriangle, FlaskConical, Upload } from 'lucide-react';

import { DataProvider } from './context/DataContext';
import CSVUpload, { DataBadge } from './components/CSVUpload';

import Home       from './pages/Home';
import Dashboard  from './pages/Dashboard';
import MapView    from './pages/MapView';
import Simulation from './pages/Simulation';
import Chatbot    from './pages/Chatbot';
import Analyzer   from './pages/Analyzer';
import Research   from './pages/Research';
import Solutions  from './pages/Solutions';
import Species    from './pages/Species';
import MLPipeline from './pages/MLPipeline';

const NAV = [
  { to: '/',            icon: Bird,          label: 'Home' },
  { to: '/dashboard',   icon: Activity,      label: 'Dashboard' },
  { to: '/map',         icon: Map,           label: 'Map View' },
  { to: '/simulation',  icon: Sliders,       label: 'Simulation' },
  { to: '/chat',        icon: MessageSquare, label: 'AI Chatbot' },
  { to: '/analyzer',    icon: Database,      label: 'Data Analyzer' },
  { to: '/research',    icon: BookOpen,      label: 'Research' },
  { to: '/solutions',   icon: Lightbulb,     label: 'Solutions' },
  { to: '/species',     icon: AlertTriangle, label: 'Species' },
  { to: '/ml-pipeline', icon: FlaskConical,  label: 'ML Pipeline' },
];

function NavLink({ to, icon: Icon, label }) {
  const { pathname } = useLocation();
  const active = pathname === to;
  return (
    <li>
      <Link
        to={to}
        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-sm
          ${active ? 'bg-primary/15 text-primary font-semibold' : 'hover:text-primary'}`}
      >
        <Icon size={18} />
        {label}
      </Link>
    </li>
  );
}

function Layout({ children }) {
  const [showUpload, setShowUpload] = useState(false);

  return (
    <div className="min-h-screen bg-background text-text flex">
      {/* Sidebar */}
      <nav className="w-64 bg-surface p-5 hidden md:flex flex-col border-r border-gray-800 shrink-0">
        <div className="flex items-center gap-2 text-primary font-bold text-2xl mb-8">
          <Bird size={30} />
          <span>BirdWatch</span>
        </div>

        <ul className="space-y-1 flex-1">
          {NAV.map(n => <NavLink key={n.to} {...n} />)}
        </ul>

        {/* Upload section at bottom of sidebar */}
        <div className="mt-6 space-y-3 border-t border-gray-800 pt-4">
          <DataBadge />
          <button
            onClick={() => setShowUpload(v => !v)}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-primary/40 text-primary text-sm font-semibold hover:bg-primary/10 transition-all"
          >
            <Upload size={16} />
            {showUpload ? 'Hide Upload' : 'Upload CSV'}
          </button>
          {showUpload && (
            <CSVUpload onClose={() => setShowUpload(false)} />
          )}
        </div>
      </nav>

      {/* Main content */}
      <main className="flex-1 max-h-screen overflow-y-auto">
        {/* Mobile header */}
        <div className="md:hidden bg-surface p-4 flex items-center justify-between border-b border-gray-800">
          <div className="flex items-center gap-2 text-primary font-bold text-xl">
            <Bird size={24} /><span>BirdWatch</span>
          </div>
          <DataBadge />
        </div>
        <div className="p-6 md:p-10">
          {children}
        </div>
      </main>
    </div>
  );
}

function App() {
  return (
    <DataProvider>
      <Router>
        <Layout>
          <Routes>
            <Route path="/"            element={<Home />} />
            <Route path="/dashboard"   element={<Dashboard />} />
            <Route path="/map"         element={<MapView />} />
            <Route path="/simulation"  element={<Simulation />} />
            <Route path="/chat"        element={<Chatbot />} />
            <Route path="/analyzer"    element={<Analyzer />} />
            <Route path="/research"    element={<Research />} />
            <Route path="/solutions"   element={<Solutions />} />
            <Route path="/species"     element={<Species />} />
            <Route path="/ml-pipeline" element={<MLPipeline />} />
          </Routes>
        </Layout>
      </Router>
    </DataProvider>
  );
}

export default App;
