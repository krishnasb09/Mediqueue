import React, { useState, useEffect } from 'react';
import ReceptionistDashboard from './pages/ReceptionistDashboard';
import PatientQueueView from './pages/PatientQueueView';
import { 
  Heart, 
  Users, 
  Smartphone, 
  ShieldCheck, 
  ArrowRight,
  Home,
  Activity
} from 'lucide-react';
import './App.css';

export default function App() {
  const [view, setView] = useState('home');
  const [tokenParam, setTokenParam] = useState(null);

  // Read view and token from URL query parameters on load
  useEffect(() => {
    const handleUrlRouting = () => {
      const params = new URLSearchParams(window.location.search);
      const urlView = params.get('view');
      const urlToken = params.get('token');

      if (urlView === 'patient' || urlView === 'receptionist') {
        setView(urlView);
      } else {
        setView('home');
      }

      if (urlToken) {
        setTokenParam(urlToken);
      } else {
        setTokenParam(null);
      }
    };

    // Run on mount
    handleUrlRouting();

    // Listen for browser popstate (back/forward button)
    window.addEventListener('popstate', handleUrlRouting);
    return () => window.removeEventListener('popstate', handleUrlRouting);
  }, []);

  // Update view and history state
  const navigateTo = (newView, token = null) => {
    const url = new URL(window.location);
    url.searchParams.set('view', newView);
    if (token) {
      url.searchParams.set('token', token);
    } else {
      url.searchParams.delete('token');
    }
    window.history.pushState({}, '', url);
    setView(newView);
    if (token) setTokenParam(token);
  };

  const navigateToHome = () => {
    const url = new URL(window.location);
    url.searchParams.delete('view');
    url.searchParams.delete('token');
    window.history.pushState({}, '', url);
    setView('home');
    setTokenParam(null);
  };

  return (
    <div>
      {/* Clinic Header / Navigation */}
      <nav className="navbar">
        <div className="navbar-brand" style={{ cursor: 'pointer' }} onClick={navigateToHome}>
          <div className="navbar-logo">
            <Heart size={26} fill="var(--primary-light)" />
          </div>
          <span>MediQueue</span>
        </div>
        
        <div className="navbar-menu">
          {view !== 'home' && (
            <button className="btn btn-secondary" onClick={navigateToHome} style={{ padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}>
              <Home size={16} />
              <span>Main Menu</span>
            </button>
          )}
          <button 
            className={`btn ${view === 'receptionist' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => navigateTo('receptionist')}
            style={{ padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}
          >
            <ShieldCheck size={16} />
            <span>Admin Console</span>
          </button>
          <button 
            className={`btn ${view === 'patient' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => navigateTo('patient')}
            style={{ padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}
          >
            <Smartphone size={16} />
            <span>Patient Tracker</span>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="container">
        
        {view === 'home' && (
          <div className="animate-slide-up" style={{ textAlign: 'center', maxWidth: '800px', margin: '2rem auto 0 auto' }}>
            
            {/* Hero Section */}
            <div style={{ marginBottom: '3.5rem' }}>
              <div style={{ display: 'inline-flex', backgroundColor: 'var(--primary-glow)', padding: '1rem', borderRadius: '50%', marginBottom: '1.25rem' }}>
                <Activity size={48} style={{ color: 'var(--primary-light)' }} />
              </div>
              <h1 style={{ fontSize: '3rem', fontWeight: 800, marginBottom: '1rem', lineHeight: 1.1 }}>
                Smart Clinic <span style={{ color: 'var(--primary-light)' }}>Queue System</span>
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '1.2rem', maxWidth: '600px', margin: '0 auto', lineHeight: 1.6 }}>
                Replace paper slips and manual shouting with a real-time digital queue. Let patients wait comfortably in or outside the clinic.
              </p>
            </div>

            {/* Portal Option Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', textAlign: 'left' }}>
              
              {/* Option A: Receptionist */}
              <div className="card card-interactive" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', padding: '2rem' }}>
                <div>
                  <div style={{ display: 'inline-flex', backgroundColor: 'var(--primary-glow)', padding: '0.75rem', borderRadius: '12px', marginBottom: '1.25rem' }}>
                    <ShieldCheck size={32} style={{ color: 'var(--primary-light)' }} />
                  </div>
                  <h2 style={{ fontSize: '1.5rem', marginBottom: '0.75rem' }}>Receptionist Admin Panel</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginBottom: '1.5rem', lineHeight: 1.5 }}>
                    Staff dashboard to register patients, generate automatic sequential tokens, trigger room call paging, and modify estimated session timings.
                  </p>
                </div>
                <button className="btn btn-primary" onClick={() => navigateTo('receptionist')} style={{ width: '100%' }}>
                  Launch Receptionist Portal
                  <ArrowRight size={16} />
                </button>
              </div>

              {/* Option B: Patient */}
              <div className="card card-interactive" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', padding: '2rem' }}>
                <div>
                  <div style={{ display: 'inline-flex', backgroundColor: 'rgba(99, 102, 241, 0.15)', padding: '0.75rem', borderRadius: '12px', marginBottom: '1.25rem' }}>
                    <Smartphone size={32} style={{ color: 'var(--secondary-light)' }} />
                  </div>
                  <h2 style={{ fontSize: '1.5rem', marginBottom: '0.75rem' }}>Patient Live Tracker</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginBottom: '1.5rem', lineHeight: 1.5 }}>
                    Mobile-optimized display showing the active token, patient queue status, estimated wait times, and instant websocket updates without refreshing.
                  </p>
                </div>
                <button className="btn btn-secondary" onClick={() => navigateTo('patient')} style={{ width: '100%', borderColor: 'var(--primary-light)', color: 'var(--primary-light)' }}>
                  Launch Patient Portal
                  <ArrowRight size={16} />
                </button>
              </div>

            </div>

            {/* Hackathon highlights */}
            <div style={{ marginTop: '4rem', borderTop: '1px solid var(--border-color)', paddingTop: '2.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>Key Clinic Value Proposition</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', textAlign: 'center' }}>
                <div>
                  <strong style={{ display: 'block', color: 'var(--primary-light)', fontSize: '1.25rem', marginBottom: '0.25rem' }}>⚡ 10-Second Setup</strong>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Generate sequential tokens instantly on patient details input.</span>
                </div>
                <div>
                  <strong style={{ display: 'block', color: 'var(--success)', fontSize: '1.25rem', marginBottom: '0.25rem' }}>🔄 WebSocket Sync</strong>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Real-time Socket.IO broadcasts updates to patient phones instantly.</span>
                </div>
                <div>
                  <strong style={{ display: 'block', color: 'var(--warning)', fontSize: '1.25rem', marginBottom: '0.25rem' }}>📊 Smart Estimates</strong>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Estimated waiting times derived dynamically from current queue length.</span>
                </div>
              </div>
            </div>

          </div>
        )}

        {view === 'receptionist' && <ReceptionistDashboard />}
        {view === 'patient' && <PatientQueueView urlToken={tokenParam} />}

      </main>
    </div>
  );
}
