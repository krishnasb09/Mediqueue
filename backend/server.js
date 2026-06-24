import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import patientRoutes from './routes/patientRoutes.js';
import queueRoutes, { getQueueStatusData } from './routes/queueRoutes.js';
import Patient from './models/Patient.js';
import QueueSettings from './models/QueueSettings.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);

// Configure CORS
const frontendUrls = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((url) => url.trim())
  .filter(Boolean);
const allowedOrigins = [...new Set([...frontendUrls, 'http://127.0.0.1:5173'])];
const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  if (allowedOrigins.includes(origin)) return true;

  try {
    const { hostname } = new URL(origin);
    return hostname === 'localhost'
      || hostname === '127.0.0.1'
      || hostname.endsWith('.vercel.app');
  } catch {
    return false;
  }
};

const corsOptions = {
  origin(origin, callback) {
    callback(null, isAllowedOrigin(origin));
  },
  credentials: true
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(express.json());

// Set up Socket.IO
const io = new Server(httpServer, {
  cors: {
    origin(origin, callback) {
      callback(null, isAllowedOrigin(origin));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
  }
});

// Make io accessible in request context
app.set('io', io);

// Log when sockets connect/disconnect
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);
  
  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'MediQueue API' });
});

// API Routes
app.use('/api/patients', patientRoutes);
app.use('/api/queue', queueRoutes);

// POST /api/demo/reset-seed - Demo Reset & Seeding Endpoint
app.post('/api/demo/reset-seed', async (req, res) => {
  try {
    // 1. Delete all existing patients
    await Patient.deleteMany({});

    // 2. Reset Queue settings
    const settings = await QueueSettings.getSettings();
    settings.currentToken = 0;
    settings.averageConsultationTime = 10; // Reset to default 10 minutes
    await settings.save();

    // 3. Create 3 sample patients
    const samplePatients = [
      {
        name: 'Arjun Mehta',
        phone: '9876543210',
        age: 34,
        gender: 'Male',
        doctorName: 'Dr. Sarah Alok',
        tokenNumber: 1,
        status: 'waiting'
      },
      {
        name: 'Priya Sharma',
        phone: '8765432109',
        age: 28,
        gender: 'Female',
        doctorName: 'Dr. Sarah Alok',
        tokenNumber: 2,
        status: 'waiting'
      },
      {
        name: 'Devendra Joshi',
        phone: '7654321098',
        age: 59,
        gender: 'Male',
        doctorName: 'Dr. Robert Carter',
        tokenNumber: 3,
        status: 'waiting'
      }
    ];

    await Patient.insertMany(samplePatients);

    // 4. Broadcast updated queue
    if (io) {
      const queueStatus = await getQueueStatusData();
      io.emit('queueUpdated', queueStatus);
    }

    res.status(201).json({
      message: 'Database reset and seeded with 3 sample patients successfully!',
      patients: samplePatients
    });
  } catch (error) {
    res.status(500).json({ message: 'Error resetting and seeding database', error: error.message });
  }
});

// Serve frontend in production environment
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
  });
}

// Database Connection & Server Startup
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/mediqueue';
const PORT = process.env.PORT || 5000;

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('Successfully connected to MongoDB.');
    
    // Ensure QueueSettings are initialized
    await QueueSettings.getSettings();

    httpServer.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Database connection error:', error);
    process.exit(1);
  });
