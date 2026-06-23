import express from 'express';
import Patient from '../models/Patient.js';
import QueueSettings from '../models/QueueSettings.js';

const router = express.Router();

// Helper function to compile complete queue stats and list
export async function getQueueStatusData() {
  const settings = await QueueSettings.getSettings();
  
  // Find current active patient
  const currentPatient = await Patient.findOne({ status: 'current' });
  
  // Find all waiting patients (sorted by token number)
  const waitingPatients = await Patient.find({ status: 'waiting' }).sort({ tokenNumber: 1 });
  
  // Count stats
  const totalWaiting = waitingPatients.length;
  
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const totalCompleted = await Patient.countDocuments({
    status: 'completed',
    completedAt: { $gte: startOfToday }
  });

  const estimatedWaitTime = totalWaiting * settings.averageConsultationTime;

  return {
    currentToken: settings.currentToken,
    averageConsultationTime: settings.averageConsultationTime,
    totalWaiting,
    totalCompleted,
    estimatedWaitTime,
    currentPatient,
    waitingPatients
  };
}

// GET /api/queue/status - Get current queue status
router.get('/status', async (req, res) => {
  try {
    const statusData = await getQueueStatusData();
    res.json(statusData);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving queue status', error: error.message });
  }
});

// POST /api/queue/call-next - Call the next patient in the queue
router.post('/call-next', async (req, res) => {
  try {
    // 1. Mark the current patient (if any) as completed
    const currentPatient = await Patient.findOne({ status: 'current' });
    if (currentPatient) {
      currentPatient.status = 'completed';
      currentPatient.completedAt = new Date();
      await currentPatient.save();
    }

    // 2. Find the next waiting patient (lowest token number)
    const nextPatient = await Patient.findOne({ status: 'waiting' }).sort({ tokenNumber: 1 });

    const settings = await QueueSettings.getSettings();

    if (!nextPatient) {
      // If no patient is waiting, reset settings currentToken to 0 (or keep previous, let's keep it but show that no one is inside)
      settings.currentToken = 0;
      await settings.save();

      const io = req.app.get('io');
      if (io) {
        const queueStatus = await getQueueStatusData();
        io.emit('queueUpdated', queueStatus);
      }

      return res.status(200).json({
        message: 'No patients waiting in the queue',
        currentToken: 0,
        currentPatient: null
      });
    }

    // 3. Update next patient status to current
    nextPatient.status = 'current';
    nextPatient.calledAt = new Date();
    await nextPatient.save();

    // 4. Update queue settings
    settings.currentToken = nextPatient.tokenNumber;
    await settings.save();

    // 5. Broadcast Socket.IO events
    const io = req.app.get('io');
    if (io) {
      io.emit('tokenCalled', {
        tokenNumber: nextPatient.tokenNumber,
        doctorName: nextPatient.doctorName,
        patientName: nextPatient.name
      });

      const queueStatus = await getQueueStatusData();
      io.emit('queueUpdated', queueStatus);
    }

    res.json({
      message: `Token ${nextPatient.tokenNumber} called`,
      currentPatient: nextPatient,
      currentToken: settings.currentToken
    });
  } catch (error) {
    res.status(500).json({ message: 'Error calling next token', error: error.message });
  }
});

// POST /api/queue/complete-current - Complete current patient consultation
router.post('/complete-current', async (req, res) => {
  try {
    const currentPatient = await Patient.findOne({ status: 'current' });

    if (!currentPatient) {
      return res.status(404).json({ message: 'No patient is currently being seen' });
    }

    currentPatient.status = 'completed';
    currentPatient.completedAt = new Date();
    await currentPatient.save();

    // Reset currentToken in settings
    const settings = await QueueSettings.getSettings();
    settings.currentToken = 0; // 0 indicates no active patient
    await settings.save();

    // Broadcast Socket.IO events
    const io = req.app.get('io');
    if (io) {
      const queueStatus = await getQueueStatusData();
      io.emit('queueUpdated', queueStatus);
    }

    res.json({
      message: 'Consultation marked as completed',
      patient: currentPatient
    });
  } catch (error) {
    res.status(500).json({ message: 'Error completing current consultation', error: error.message });
  }
});

// PUT /api/queue/settings - Update queue settings (e.g. average consultation time)
router.put('/settings', async (req, res) => {
  try {
    const { averageConsultationTime } = req.body;

    if (averageConsultationTime === undefined || isNaN(averageConsultationTime)) {
      return res.status(400).json({ message: 'Valid average consultation time in minutes is required' });
    }

    const settings = await QueueSettings.getSettings();
    settings.averageConsultationTime = Number(averageConsultationTime);
    await settings.save();

    // Broadcast Socket.IO events
    const io = req.app.get('io');
    if (io) {
      io.emit('settingsUpdated', settings);
      const queueStatus = await getQueueStatusData();
      io.emit('queueUpdated', queueStatus);
    }

    res.json({
      message: 'Settings updated successfully',
      settings
    });
  } catch (error) {
    res.status(500).json({ message: 'Error updating settings', error: error.message });
  }
});

export default router;
