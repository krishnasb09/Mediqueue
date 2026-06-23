import express from 'express';
import Patient from '../models/Patient.js';
import { getQueueStatusData } from './queueRoutes.js';

const router = express.Router();

// GET /api/patients - Get all patients registered today
router.get('/', async (req, res) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const patients = await Patient.find({
      createdAt: { $gte: startOfToday }
    }).sort({ tokenNumber: 1 });

    res.json(patients);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching patients', error: error.message });
  }
});

// POST /api/patients/add - Register a new patient
router.post('/add', async (req, res) => {
  try {
    const { name, phone, age, gender, doctorName } = req.body;

    if (!name || !phone || !age || !gender || !doctorName) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    // Auto-generate token number for today
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const lastPatient = await Patient.findOne({
      createdAt: { $gte: startOfToday }
    }).sort({ tokenNumber: -1 });

    const tokenNumber = lastPatient ? lastPatient.tokenNumber + 1 : 1;

    const newPatient = new Patient({
      name,
      phone,
      age,
      gender,
      doctorName,
      tokenNumber,
      status: 'waiting'
    });

    await newPatient.save();

    // Broadcast Socket.IO events
    const io = req.app.get('io');
    if (io) {
      io.emit('patientAdded', newPatient);
      // Broadcast entire updated queue status
      const queueStatus = await getQueueStatusData();
      io.emit('queueUpdated', queueStatus);
    }

    res.status(201).json(newPatient);
  } catch (error) {
    res.status(500).json({ message: 'Error registering patient', error: error.message });
  }
});

export default router;
