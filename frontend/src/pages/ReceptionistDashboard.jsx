import React, { useState, useEffect, useRef } from 'react';
import { socket, API_BASE_URL } from '../socket';
import { 
  Users, 
  Play, 
  CheckCircle, 
  Settings, 
  UserPlus, 
  Clock, 
  AlertCircle,
  Database,
  Activity,
  Heart,
  Volume2,
  VolumeX
} from 'lucide-react';

export default function ReceptionistDashboard() {
  // Queue stats & states
  const [queueStatus, setQueueStatus] = useState({
    currentToken: 0,
    averageConsultationTime: 10,
    totalWaiting: 0,
    totalCompleted: 0,
    estimatedWaitTime: 0,
    currentPatient: null,
    waitingPatients: []
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Vocal announcements state (defaults to true for public PA speaker setup)
  const [announcementsEnabled, setAnnouncementsEnabled] = useState(() => {
    return localStorage.getItem('mediQueueAdminAnnouncements') !== 'false';
  });

  const announcementsEnabledRef = useRef(announcementsEnabled);

  useEffect(() => {
    announcementsEnabledRef.current = announcementsEnabled;
  }, [announcementsEnabled]);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    age: '',
    gender: 'Male',
    doctorName: 'Dr. Sarah Alok'
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState(null);

  // Settings states
  const [avgTimeInput, setAvgTimeInput] = useState(10);
  const [updatingSettings, setUpdatingSettings] = useState(false);

  // Demo seed state
  const [seeding, setSeeding] = useState(false);

  // Vocal announcement trigger
  const speakAnnouncement = (tokenNumber, patientName, doctorName) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const text = `Calling token number ${tokenNumber}, ${patientName}, to ${doctorName}`;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.85; // slightly slower for announcement audio clarity
      window.speechSynthesis.speak(utterance);
    }
  };

  // Fetch initial queue status
  const fetchQueueStatus = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/queue/status`);
      if (!response.ok) throw new Error('Failed to fetch queue status');
      const data = await response.json();
      setQueueStatus(data);
      setAvgTimeInput(data.averageConsultationTime);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Could not connect to the backend server. Please verify the server is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueueStatus();

    // Listen for real-time queue updates from the server
    socket.on('queueUpdated', (updatedStatus) => {
      setQueueStatus(updatedStatus);
      setAvgTimeInput(updatedStatus.averageConsultationTime);
    });

    // Listen to token calling to announce verbally
    socket.on('tokenCalled', ({ tokenNumber, doctorName, patientName }) => {
      if (announcementsEnabledRef.current) {
        speakAnnouncement(tokenNumber, patientName, doctorName);
      }
    });

    // Clean up listeners on unmount
    return () => {
      socket.off('queueUpdated');
      socket.off('tokenCalled');
    };
  }, []);

  // Handle Form Input Changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Register New Patient
  const handleAddPatient = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.age) return;

    setFormSubmitting(true);
    setFormSuccess(null);

    try {
      const response = await fetch(`${API_BASE_URL}/patients/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          age: Number(formData.age)
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Failed to add patient');
      }

      const newPatient = await response.json();
      
      // Reset form (keep Doctor Name for faster repeating entries)
      setFormData({
        name: '',
        phone: '',
        age: '',
        gender: 'Male',
        doctorName: formData.doctorName
      });

      setFormSuccess(`Token #${newPatient.tokenNumber} successfully generated for ${newPatient.name}!`);
      setTimeout(() => setFormSuccess(null), 5000);
    } catch (err) {
      console.error(err);
      alert(err.message || 'Error registering patient');
    } finally {
      setFormSubmitting(false);
    }
  };

  // Call Next Patient
  const handleCallNext = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/queue/call-next`, {
        method: 'POST'
      });
      if (!response.ok) throw new Error('Failed to call next token');
    } catch (err) {
      console.error(err);
      alert(err.message || 'Error calling next token');
    }
  };

  // Complete Current Patient
  const handleCompleteCurrent = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/queue/complete-current`, {
        method: 'POST'
      });
      if (!response.ok) throw new Error('Failed to complete consultation');
    } catch (err) {
      console.error(err);
      alert(err.message || 'Error completing consultation');
    }
  };

  // Update Settings
  const handleUpdateSettings = async (e) => {
    e.preventDefault();
    setUpdatingSettings(true);
    try {
      const response = await fetch(`${API_BASE_URL}/queue/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ averageConsultationTime: Number(avgTimeInput) })
      });
      if (!response.ok) throw new Error('Failed to update settings');
    } catch (err) {
      console.error(err);
      alert(err.message || 'Error updating settings');
    } finally {
      setUpdatingSettings(false);
    }
  };

  // Trigger Demo Seeding
  const handleDemoSeed = async () => {
    setSeeding(true);
    try {
      const response = await fetch(`${API_BASE_URL}/demo/reset-seed`, {
        method: 'POST'
      });
      if (!response.ok) throw new Error('Failed to seed database');
      const data = await response.json();
      setFormSuccess('Database successfully reset and seeded with 3 demo patients!');
      setTimeout(() => setFormSuccess(null), 5000);
    } catch (err) {
      console.error(err);
      alert('Error seeding demo data: ' + err.message);
    } finally {
      setSeeding(false);
    }
  };

  // Toggle Vocal announcements setting
  const toggleAnnouncements = () => {
    setAnnouncementsEnabled(prev => {
      const newVal = !prev;
      localStorage.setItem('mediQueueAdminAnnouncements', String(newVal));
      return newVal;
    });
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ border: '4px solid var(--border-color)', borderTop: '4px solid var(--primary-light)', borderRadius: '50%', width: '40px', height: '40px', animation: 'pulseStatus 1s linear infinite' }}></div>
        <p style={{ color: 'var(--text-muted)' }}>Loading clinic status...</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '3rem' }}>
      {/* Clinic Header Summary */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', color: 'var(--text-main)', marginBottom: '0.25rem' }}>Receptionist Dashboard</h1>
          <p style={{ color: 'var(--text-muted)' }}>Manage clinic appointments, patient queue tickets, and real-time calling status.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button 
            onClick={toggleAnnouncements} 
            className={`voice-toggle-btn ${announcementsEnabled ? 'active' : ''}`}
            title={announcementsEnabled ? 'Click to Mute Admin Vocal Announcements' : 'Click to Enable Admin Vocal Announcements'}
          >
            {announcementsEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            <span>Voice {announcementsEnabled ? 'On' : 'Muted'}</span>
          </button>
          <button 
            onClick={handleDemoSeed} 
            disabled={seeding}
            className="btn btn-secondary" 
            style={{ borderColor: 'var(--primary-light)', color: 'var(--primary-light)' }}
          >
            <Database size={16} />
            {seeding ? 'Seeding...' : 'Reset & Seed Demo Data'}
          </button>
        </div>
      </div>

      {error && (
        <div className="card" style={{ borderLeft: '4px solid var(--error)', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem', backgroundColor: 'var(--error-glow)' }}>
          <AlertCircle size={24} style={{ color: 'var(--error)' }} />
          <div>
            <h4 style={{ color: 'var(--error)' }}>Connection Warning</h4>
            <p style={{ color: 'var(--text-main)', fontSize: '0.9rem' }}>{error}</p>
          </div>
        </div>
      )}

      {formSuccess && (
        <div className="card animate-slide-up" style={{ borderLeft: '4px solid var(--success)', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem', backgroundColor: 'var(--success-glow)' }}>
          <CheckCircle size={24} style={{ color: 'var(--success)' }} />
          <p style={{ color: 'var(--text-main)', fontWeight: 500 }}>{formSuccess}</p>
        </div>
      )}

      {/* Grid: Statistics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        
        {/* Stat: Current Token */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ backgroundColor: 'var(--primary-glow)', padding: '1rem', borderRadius: '12px' }}>
            <Activity size={28} style={{ color: 'var(--primary-light)' }} />
          </div>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase' }}>Active Token</p>
            <h2 style={{ fontSize: '2.25rem', lineHeight: 1, margin: '0.25rem 0' }} className="glow-text">
              {queueStatus.currentToken > 0 ? `#${queueStatus.currentToken}` : 'None'}
            </h2>
            {queueStatus.currentPatient ? (
              <span style={{ fontSize: '0.8rem', color: 'var(--primary-light)', fontWeight: 500 }}>
                {queueStatus.currentPatient.name}
              </span>
            ) : (
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Waiting to call next</span>
            )}
          </div>
        </div>

        {/* Stat: Waiting Count */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ backgroundColor: 'var(--warning-glow)', padding: '1rem', borderRadius: '12px' }}>
            <Users size={28} style={{ color: 'var(--warning)' }} />
          </div>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase' }}>Waiting Patients</p>
            <h2 style={{ fontSize: '2.25rem', lineHeight: 1, margin: '0.25rem 0' }}>
              {queueStatus.totalWaiting}
            </h2>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Currently in waiting room</span>
          </div>
        </div>

        {/* Stat: Completed Count */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ backgroundColor: 'rgba(99, 102, 241, 0.15)', padding: '1rem', borderRadius: '12px' }}>
            <CheckCircle size={28} style={{ color: 'var(--secondary-light)' }} />
          </div>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase' }}>Completed Today</p>
            <h2 style={{ fontSize: '2.25rem', lineHeight: 1, margin: '0.25rem 0' }}>
              {queueStatus.totalCompleted}
            </h2>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Consultations completed</span>
          </div>
        </div>

        {/* Stat: Est wait time */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ backgroundColor: 'var(--error-glow)', padding: '1rem', borderRadius: '12px' }}>
            <Clock size={28} style={{ color: 'var(--error)' }} />
          </div>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase' }}>Next Est. Wait</p>
            <h2 style={{ fontSize: '2.25rem', lineHeight: 1, margin: '0.25rem 0' }}>
              {queueStatus.estimatedWaitTime} <span style={{ fontSize: '1rem', fontWeight: 500 }}>mins</span>
            </h2>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Based on waiting queue</span>
          </div>
        </div>

      </div>

      {/* Grid: Actions, Settings & Form */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem', marginBottom: '2.5rem' }}>
        
        {/* Queue Operations Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
          
          {/* Card: Call / Control Operations */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Activity size={20} style={{ color: 'var(--primary-light)' }} /> Live Calling Panel
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                Call the next waiting patient in line or conclude the current patient session.
              </p>

              {queueStatus.currentPatient ? (
                <div style={{ padding: '1.25rem', backgroundColor: 'var(--primary-glow)', borderRadius: '12px', border: '1px dashed var(--primary-light)', marginBottom: '1.5rem' }}>
                  <p style={{ color: 'var(--primary-light)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.25rem' }}>Now inside Consultation</p>
                  <h3 style={{ fontSize: '1.4rem', color: 'var(--text-main)', marginBottom: '0.2rem' }}>
                    Token #{queueStatus.currentPatient.tokenNumber} - {queueStatus.currentPatient.name}
                  </h3>
                  <div style={{ display: 'flex', gap: '1rem', color: 'var(--text-muted)', fontSize: '0.85rem', flexWrap: 'wrap' }}>
                    <span>Age/Sex: {queueStatus.currentPatient.age} / {queueStatus.currentPatient.gender}</span>
                    <span>Doctor: {queueStatus.currentPatient.doctorName}</span>
                  </div>
                </div>
              ) : (
                <div style={{ padding: '1.25rem', backgroundColor: 'rgba(255, 255, 255, 0.02)', borderRadius: '12px', border: '1px dashed var(--border-color)', marginBottom: '1.5rem', textAlign: 'center' }}>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No patient is currently being seen.</p>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button 
                onClick={handleCallNext} 
                disabled={queueStatus.totalWaiting === 0} 
                className="btn btn-primary" 
                style={{ flex: 1 }}
              >
                <Play size={18} />
                Call Next Token
              </button>
              <button 
                onClick={handleCompleteCurrent} 
                disabled={!queueStatus.currentPatient} 
                className="btn btn-success" 
                style={{ flex: 1 }}
              >
                <CheckCircle size={18} />
                Mark Completed
              </button>
            </div>
          </div>

          {/* Card: Settings */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Settings size={20} style={{ color: 'var(--secondary-light)' }} /> Queue Settings
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                Configure wait time calculations by adjusting the estimated average time spent per patient.
              </p>
            </div>

            <form onSubmit={handleUpdateSettings}>
              <div className="form-group">
                <label>Average Consultation Time (Minutes)</label>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <input 
                    type="number" 
                    min="1" 
                    max="120"
                    value={avgTimeInput} 
                    onChange={(e) => setAvgTimeInput(e.target.value)} 
                    className="form-control" 
                    required 
                  />
                  <button 
                    type="submit" 
                    disabled={updatingSettings} 
                    className="btn btn-secondary"
                  >
                    {updatingSettings ? 'Saving...' : 'Update'}
                  </button>
                </div>
              </div>
            </form>
          </div>

        </div>

        {/* Card: Add Patient Form */}
        <div className="card">
          <h3 style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <UserPlus size={20} style={{ color: 'var(--primary-light)' }} /> Register New Patient
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            Add new patient to the waiting queue. A unique token number will be generated instantly.
          </p>

          <form onSubmit={handleAddPatient}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
              
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="name">Patient Name</label>
                <input 
                  id="name"
                  type="text" 
                  name="name" 
                  value={formData.name} 
                  onChange={handleInputChange} 
                  className="form-control" 
                  placeholder="e.g. Rahul Sen" 
                  required 
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="phone">Phone Number</label>
                <input 
                  id="phone"
                  type="tel" 
                  name="phone" 
                  value={formData.phone} 
                  onChange={handleInputChange} 
                  className="form-control" 
                  placeholder="e.g. 9876543210" 
                  pattern="[0-9]{10}"
                  title="Please enter a valid 10-digit mobile number"
                  required 
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="age">Age</label>
                <input 
                  id="age"
                  type="number" 
                  name="age" 
                  value={formData.age} 
                  onChange={handleInputChange} 
                  className="form-control" 
                  placeholder="e.g. 29" 
                  min="0"
                  max="130"
                  required 
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="gender">Gender</label>
                <select 
                  id="gender"
                  name="gender" 
                  value={formData.gender} 
                  onChange={handleInputChange} 
                  className="form-control"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="doctorName">Assign Doctor</label>
                <select 
                  id="doctorName"
                  name="doctorName" 
                  value={formData.doctorName} 
                  onChange={handleInputChange} 
                  className="form-control"
                >
                  <option value="Dr. Sarah Alok">Dr. Sarah Alok (General)</option>
                  <option value="Dr. Robert Carter">Dr. Robert Carter (Pediatric)</option>
                  <option value="Dr. Amit Patel">Dr. Amit Patel (Cardiology)</option>
                </select>
              </div>

            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button 
                type="submit" 
                disabled={formSubmitting} 
                className="btn btn-primary" 
                style={{ minWidth: '180px' }}
              >
                <UserPlus size={18} />
                {formSubmitting ? 'Registering...' : 'Register Patient'}
              </button>
            </div>
          </form>
        </div>

      </div>

      {/* Card: Waiting List Queue */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={20} style={{ color: 'var(--primary-light)' }} /> Live Queue Waiting Room
          </h3>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Total waiting: <strong>{queueStatus.totalWaiting} patients</strong>
          </span>
        </div>

        {queueStatus.waitingPatients.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
            <Heart size={48} style={{ strokeWidth: 1, color: 'var(--border-color)', marginBottom: '1rem' }} />
            <p style={{ fontWeight: 500, marginBottom: '0.25rem' }}>Queue is currently empty</p>
            <p style={{ fontSize: '0.85rem' }}>Register a patient above or click 'Reset & Seed Demo Data' to start.</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Patient Name</th>
                  <th>Contact info</th>
                  <th>Demographics</th>
                  <th>Doctor Assigned</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {queueStatus.waitingPatients.map((patient) => (
                  <tr key={patient._id}>
                    <td>
                      <strong style={{ fontSize: '1.1rem', color: 'var(--primary-light)' }}>#{patient.tokenNumber}</strong>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{patient.name}</div>
                    </td>
                    <td>{patient.phone}</td>
                    <td>{patient.age} yrs / {patient.gender}</td>
                    <td>
                      <span style={{ color: 'var(--text-muted)' }}>{patient.doctorName}</span>
                    </td>
                    <td>
                      <span className="badge badge-waiting">Waiting</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
