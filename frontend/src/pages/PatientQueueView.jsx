import React, { useState, useEffect, useRef } from 'react';
import { socket, API_BASE_URL } from '../socket';
import { 
  Clock, 
  Users, 
  ArrowLeft, 
  Search, 
  Activity, 
  Heart, 
  CheckCircle,
  Wifi,
  WifiOff,
  Calendar,
  AlertCircle,
  Volume2,
  VolumeX
} from 'lucide-react';

export default function PatientQueueView({ urlToken }) {
  const [tokenInput, setTokenInput] = useState('');
  const [selectedToken, setSelectedToken] = useState(urlToken ? Number(urlToken) : null);
  const [isConnected, setIsConnected] = useState(socket.connected);
  
  // Vocal announcements config
  const [announcementsEnabled, setAnnouncementsEnabled] = useState(() => {
    return localStorage.getItem('mediQueueAnnouncements') === 'true';
  });

  const announcementsEnabledRef = useRef(announcementsEnabled);
  const selectedTokenRef = useRef(selectedToken);

  useEffect(() => {
    announcementsEnabledRef.current = announcementsEnabled;
  }, [announcementsEnabled]);

  useEffect(() => {
    selectedTokenRef.current = selectedToken;
  }, [selectedToken]);

  // Queue status states
  const [queueStatus, setQueueStatus] = useState({
    currentToken: 0,
    averageConsultationTime: 10,
    totalWaiting: 0,
    totalCompleted: 0,
    estimatedWaitTime: 0,
    currentPatient: null,
    waitingPatients: []
  });

  const [allPatients, setAllPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Speech helper
  const speakAnnouncement = (tokenNumber, patientName, doctorName, isOwnTurn) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      let text = `Calling token number ${tokenNumber}, ${patientName}, to ${doctorName}`;
      if (isOwnTurn) {
        text = `Token number ${tokenNumber}, ${patientName}. It is your turn! Please proceed to ${doctorName}.`;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.85; // clinical paging speed
      window.speechSynthesis.speak(utterance);
    }
  };

  // Fetch queue status and all patients
  const fetchData = async () => {
    try {
      const statusRes = await fetch(`${API_BASE_URL}/queue/status`);
      if (!statusRes.ok) throw new Error('Failed to fetch queue status');
      const statusData = await statusRes.json();
      setQueueStatus(statusData);

      const patientsRes = await fetch(`${API_BASE_URL}/patients`);
      if (!patientsRes.ok) throw new Error('Failed to fetch patient list');
      const patientsData = await patientsRes.json();
      setAllPatients(patientsData);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Connection error. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);
    
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    // Socket queue updates
    socket.on('queueUpdated', (updatedStatus) => {
      setQueueStatus(updatedStatus);
      fetchPatientsList();
    });

    // Speak announcement on new calls
    socket.on('tokenCalled', ({ tokenNumber, doctorName, patientName }) => {
      if (announcementsEnabledRef.current) {
        const isOwn = Number(selectedTokenRef.current) === Number(tokenNumber);
        speakAnnouncement(tokenNumber, patientName, doctorName, isOwn);
      }
    });

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('queueUpdated');
      socket.off('tokenCalled');
    };
  }, []);

  const fetchPatientsList = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/patients`);
      if (response.ok) {
        const data = await response.json();
        setAllPatients(data);
      }
    } catch (err) {
      console.error('Error updating patient list:', err);
    }
  };

  // Set selected token from URL changes
  useEffect(() => {
    if (urlToken) {
      setSelectedToken(Number(urlToken));
    }
  }, [urlToken]);

  // Handle Token Search Submission
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const tokenNum = Number(tokenInput.trim());
    if (tokenNum > 0) {
      setSelectedToken(tokenNum);
      const url = new URL(window.location);
      url.searchParams.set('token', tokenNum);
      url.searchParams.set('view', 'patient');
      window.history.pushState({}, '', url);
    }
  };

  // Quick select a token card
  const handleSelectToken = (tokenNum) => {
    setSelectedToken(tokenNum);
    const url = new URL(window.location);
    url.searchParams.set('token', tokenNum);
    url.searchParams.set('view', 'patient');
    window.history.pushState({}, '', url);
  };

  // Exit patient dashboard and reset
  const handleGoBack = () => {
    setSelectedToken(null);
    setTokenInput('');
    const url = new URL(window.location);
    url.searchParams.delete('token');
    window.history.pushState({}, '', url);
  };

  // Toggle Announcements
  const toggleAnnouncements = () => {
    setAnnouncementsEnabled(prev => {
      const newVal = !prev;
      localStorage.setItem('mediQueueAnnouncements', String(newVal));
      return newVal;
    });
  };

  // Determine current active patient details for the user's specific token
  const patientDetails = allPatients.find(p => p.tokenNumber === selectedToken);

  // Compute wait stats
  const getPatientWaitStats = () => {
    if (!patientDetails) return null;

    if (patientDetails.status === 'completed') {
      return { status: 'completed', patientsAhead: 0, waitTime: 0 };
    }

    if (patientDetails.status === 'current') {
      return { status: 'current', patientsAhead: 0, waitTime: 0 };
    }

    const patientsAhead = queueStatus.waitingPatients.filter(
      p => p.tokenNumber < selectedToken
    ).length;

    const waitTime = patientsAhead * queueStatus.averageConsultationTime;

    return { status: 'waiting', patientsAhead, waitTime };
  };

  const waitStats = getPatientWaitStats();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ border: '4px solid var(--border-color)', borderTop: '4px solid var(--primary-light)', borderRadius: '50%', width: '40px', height: '40px', animation: 'pulseStatus 1s linear infinite' }}></div>
        <p style={{ color: 'var(--text-muted)' }}>Loading live queue...</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '480px', margin: '0 auto', paddingBottom: '3rem' }} className="animate-fade-in">
      
      {/* Network Sync & Sound status toolbar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: isConnected ? 'var(--success)' : 'var(--error)' }}>
          {isConnected ? (
            <>
              <Wifi size={14} className="pulse-dot" />
              <span>Live Sync Active</span>
            </>
          ) : (
            <>
              <WifiOff size={14} />
              <span style={{ color: 'var(--error)' }}>Offline (Reconnecting...)</span>
            </>
          )}
        </div>
        <div style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button 
            onClick={toggleAnnouncements}
            className={`voice-toggle-btn ${announcementsEnabled ? 'active' : ''}`}
            style={{ padding: '0.25rem 0.65rem', border: '1px solid var(--border-color)' }}
            title={announcementsEnabled ? 'Click to Mute Voice Announcements' : 'Click to Enable Voice Announcements'}
          >
            {announcementsEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
            <span style={{ fontSize: '0.75rem' }}>Voice {announcementsEnabled ? 'On' : 'Muted'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="card" style={{ borderLeft: '4px solid var(--error)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', backgroundColor: 'var(--error-glow)' }}>
          <AlertCircle size={20} style={{ color: 'var(--error)' }} />
          <p style={{ color: 'var(--text-main)', fontSize: '0.85rem' }}>{error}</p>
        </div>
      )}

      {selectedToken === null ? (
        /* Screen A: Token Search & Selection */
        <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div style={{ textAlign: 'center', padding: '1rem 0' }}>
            <div style={{ display: 'inline-flex', backgroundColor: 'var(--primary-glow)', padding: '1.25rem', borderRadius: '50%', marginBottom: '1rem' }}>
              <Heart size={40} style={{ color: 'var(--primary-light)' }} />
            </div>
            <h1 style={{ fontSize: '1.8rem', marginBottom: '0.25rem' }}>Patient Queue Portal</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>Track your consultation wait time and queue progress live.</p>
          </div>

          {/* Current Live Serving Summary card */}
          <div className="card" style={{ textAlign: 'center', border: '1px solid var(--primary-light)', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: 'linear-gradient(to right, var(--primary-light), var(--secondary-light))' }}></div>
            <p style={{ color: 'var(--primary-light)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
              <Activity size={12} className="pulse-dot" /> Now Serving
            </p>
            <h2 style={{ fontSize: '2.75rem', margin: '0.5rem 0', fontWeight: 800 }} className="glow-text">
              {queueStatus.currentToken > 0 ? `#${queueStatus.currentToken}` : 'None'}
            </h2>
            {queueStatus.currentPatient ? (
              <div>
                <p style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--text-main)' }}>{queueStatus.currentPatient.doctorName}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Patient: {queueStatus.currentPatient.name}</p>
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Doctor is currently preparing for the next patient.</p>
            )}
          </div>

          {/* Token Search Box */}
          <div className="card">
            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>Track Your Token</h3>
            <form onSubmit={handleSearchSubmit}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label>Enter Token Number</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input 
                    type="number" 
                    placeholder="e.g. 3" 
                    value={tokenInput} 
                    onChange={(e) => setTokenInput(e.target.value)} 
                    className="form-control" 
                    min="1" 
                    required 
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '0.75rem 1.25rem' }}>
                    <Search size={18} />
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Quick lookup for demo users */}
          <div className="card">
            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users size={16} style={{ color: 'var(--primary-light)' }} /> Registered Patients Today
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
              Select a name below to open that patient's live tracking view.
            </p>

            {allPatients.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '1rem 0' }}>
                No patients registered yet today.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '200px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                {allPatients.map(patient => (
                  <div 
                    key={patient._id} 
                    onClick={() => handleSelectToken(patient.tokenNumber)}
                    className="card card-interactive" 
                    style={{ padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', borderRadius: '10px' }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{patient.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{patient.doctorName}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span className={`badge ${
                        patient.status === 'current' ? 'badge-current' : 
                        patient.status === 'completed' ? 'badge-completed' : 'badge-waiting'
                      }`} style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem' }}>
                        {patient.status}
                      </span>
                      <strong style={{ color: 'var(--primary-light)', fontSize: '1.1rem' }}>#{patient.tokenNumber}</strong>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      ) : (
        /* Screen B: Active Tracking Dashboard for Selected Token */
        <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Back button and Voice Toggle Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button onClick={handleGoBack} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
              <ArrowLeft size={16} />
              Change Token
            </button>
            <button 
              onClick={toggleAnnouncements} 
              className={`voice-toggle-btn ${announcementsEnabled ? 'active' : ''}`}
            >
              {announcementsEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
              <span>Voice {announcementsEnabled ? 'Enabled' : 'Muted'}</span>
            </button>
          </div>

          {!patientDetails ? (
            /* Warning if token doesn't exist */
            <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
              <AlertCircle size={40} style={{ color: 'var(--warning)', marginBottom: '1rem' }} />
              <h3 style={{ marginBottom: '0.5rem' }}>Token Not Found</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                Token #{selectedToken} has not been registered in today's clinic schedule yet.
              </p>
              <button onClick={handleGoBack} className="btn btn-primary" style={{ width: '100%' }}>
                Enter Another Token
              </button>
            </div>
          ) : (
            /* Selected Patient Queue Card */
            <>
              {/* Premium Ticket Card Layout */}
              <div className="ticket">
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: 'linear-gradient(to right, var(--primary-light), var(--secondary-light))' }}></div>
                
                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.5rem', letterSpacing: '0.05em' }}>Clinic Queue Pass</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h2 style={{ fontSize: '1.6rem', color: 'var(--text-main)', fontWeight: 800, marginBottom: '0.1rem' }}>{patientDetails.name}</h2>
                    <p style={{ color: 'var(--primary-light)', fontSize: '0.95rem', fontWeight: 600 }}>{patientDetails.doctorName}</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '2.5rem', fontWeight: 900, color: 'var(--primary-light)', lineHeight: 1, letterSpacing: '-0.03em' }}>#{patientDetails.tokenNumber}</div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Your Token</span>
                  </div>
                </div>

                <div className="barcode"></div>
                
                <hr className="ticket-divider" />
                
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                  <span>Contact: {patientDetails.phone}</span>
                  <span>Age/Sex: {patientDetails.age} yrs / {patientDetails.gender}</span>
                </div>
              </div>

              {/* LIVE QUEUE COUNTERS CARD */}
              <div className="card" style={{ textAlign: 'center', border: '1px solid var(--border-color)' }}>
                
                {/* Live Status Description */}
                {waitStats.status === 'completed' && (
                  <div className="animate-fade-in" style={{ padding: '1rem 0' }}>
                    <div style={{ display: 'inline-flex', backgroundColor: 'var(--success-glow)', padding: '1.25rem', borderRadius: '50%', marginBottom: '1rem', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                      <CheckCircle size={40} style={{ color: 'var(--success)' }} />
                    </div>
                    <h2 style={{ color: 'var(--success)', marginBottom: '0.5rem', fontWeight: 800 }}>Consultation Completed</h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                      Thank you! Your visit is completed. If you need any medical summaries, prescriptions or billing receipts, please contact the receptionist desk.
                    </p>
                  </div>
                )}

                {waitStats.status === 'current' && (
                  <div className="animate-fade-in" style={{ padding: '1rem 0' }}>
                    <div style={{ display: 'inline-flex', backgroundColor: 'var(--primary-glow)', padding: '1.25rem', borderRadius: '50%', marginBottom: '1rem', border: '1px solid var(--primary-light)', animation: 'pulseStatus 2.2s infinite' }}>
                      <Activity size={40} style={{ color: 'var(--primary-light)' }} />
                    </div>
                    <h2 style={{ color: 'var(--primary-light)', marginBottom: '0.5rem', fontWeight: 800 }}>It's Your Turn!</h2>
                    <p style={{ color: 'var(--text-main)', fontWeight: 700, fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                      Please proceed to the doctor's room.
                    </p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                      {patientDetails.doctorName} is ready to see you now.
                    </p>
                  </div>
                )}

                {waitStats.status === 'waiting' && (
                  <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    
                    {/* Active Screen Info */}
                    <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1.25rem' }}>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.25rem', letterSpacing: '0.02em' }}>Current Serving Token</p>
                      <h2 style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
                        {queueStatus.currentToken > 0 ? `#${queueStatus.currentToken}` : 'None'}
                      </h2>
                      <span style={{ fontSize: '0.825rem', color: 'var(--primary-light)', fontWeight: 600 }}>
                        Currently inside: {queueStatus.currentPatient ? `${queueStatus.currentPatient.name} (${queueStatus.currentPatient.doctorName})` : 'Consultation In Progress'}
                      </span>
                    </div>

                    {/* Wait estimation logic */}
                    <div className="patient-stats-grid">
                      
                      <div className="stat-box">
                        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.5rem' }}>
                          <Users size={20} style={{ color: 'var(--warning)' }} />
                        </div>
                        <div className="stat-box-value">{waitStats.patientsAhead}</div>
                        <div className="stat-box-label">Patients Ahead</div>
                      </div>

                      <div className="stat-box">
                        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.5rem' }}>
                          <Clock size={20} style={{ color: 'var(--error)' }} />
                        </div>
                        <div className="stat-box-value">
                          {waitStats.waitTime} <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>m</span>
                        </div>
                        <div className="stat-box-label">Est. Wait Time</div>
                      </div>

                    </div>

                    <div style={{ backgroundColor: 'var(--primary-glow)', borderRadius: '10px', padding: '0.85rem', fontSize: '0.825rem', color: 'var(--primary-light)', border: '1px solid rgba(20, 184, 166, 0.2)', lineHeight: 1.5 }}>
                      Estimated waiting time is updated live as the doctor processes patient sessions. Please keep this portal open for voice alerts.
                    </div>

                  </div>
                )}

              </div>
            </>
          )}

        </div>
      )}

    </div>
  );
}
