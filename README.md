# MediQueue

Smart Clinic Queue Management System

MediQueue is a real-time clinic queue management web app built for small and neighborhood clinics. It replaces paper token slips and repeated manual announcements with a digital queue system where receptionists manage patient flow and patients track their turn live from their phone.

## Live Deployment

- Frontend: https://mediqueue-one-liard.vercel.app
- Backend API: https://mediqueue-zccs.onrender.com
- Queue status endpoint: https://mediqueue-zccs.onrender.com/api/queue/status

## Problem Statement

Small clinics often manage patient queues using paper tokens, manual calling, and repeated receptionist updates. This creates confusion for patients, interrupts clinic staff, and gives no clear estimate of waiting time.

MediQueue solves this by giving clinics a simple real-time queue dashboard and giving patients a mobile-friendly tracker for live token status, patients ahead, and estimated wait time.

## Key Outcomes

- 6 to 2 taps to complete the main queue action flow
- Around 10 seconds to register a patient and generate a token
- Live queue sync between receptionist and patient views
- 14 core feature checks completed across registration, calling, completion, demo reset, and patient tracking

## Core Features

- Receptionist dashboard for patient registration and queue control
- Automatic token generation for each patient
- One-click call-next and mark-completed actions
- Patient-facing queue tracker with token status
- Estimated wait time based on patients ahead and average consultation time
- Real-time updates using Socket.IO
- Demo reset and seed flow for quick presentations
- Optional voice announcements for token calls
- Mobile-friendly patient view

## User Flows

### Receptionist Flow

1. Open the receptionist dashboard.
2. Register a patient with name, phone, age, gender, and assigned doctor.
3. Generate a token instantly.
4. Call the next patient when the doctor is ready.
5. Mark the current consultation as completed.
6. Continue managing the live queue.

### Patient Flow

1. Open the patient tracker.
2. Enter or select a token number.
3. View the current serving token.
4. Check patients ahead and estimated wait time.
5. Receive live updates when the queue changes.

## What Makes It Different

MediQueue is designed for small clinics instead of large hospital systems. It keeps the workflow simple and fast: register patient, generate token, call next, and update every patient device instantly.

Unlike a basic token display, MediQueue includes estimated wait time, patients ahead, current doctor details, real-time Socket.IO sync, demo reset mode, and optional voice announcements.

## Tech Stack

- Frontend: React, Vite, CSS, Lucide Icons
- Backend: Node.js, Express.js
- Database: MongoDB, Mongoose
- Real-time communication: Socket.IO
- Deployment: Vercel frontend, Render backend

## Project Structure

```text
mediqueue/
├── backend/
│   ├── models/
│   │   ├── Patient.js
│   │   └── QueueSettings.js
│   ├── routes/
│   │   ├── patientRoutes.js
│   │   └── queueRoutes.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── PatientQueueView.jsx
│   │   │   └── ReceptionistDashboard.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── socket.js
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Deployment Configuration

### Vercel Frontend Environment Variable

```env
VITE_BACKEND_URL=https://mediqueue-zccs.onrender.com
```

### Render Backend Environment Variables

```env
MONGODB_URI=your_mongodb_atlas_connection_string
FRONTEND_URL=https://mediqueue-one-liard.vercel.app
NODE_ENV=production
```

### Render Backend Settings

```text
Root Directory: backend
Build Command: npm install
Start Command: npm start
```

## API Overview

```text
GET    /api/queue/status
POST   /api/queue/call-next
POST   /api/queue/complete-current
PUT    /api/queue/settings
GET    /api/patients
POST   /api/patients/add
POST   /api/demo/reset-seed
```

## Demo Flow

1. Open the deployed frontend.
2. Go to the receptionist dashboard.
3. Click reset and seed demo data.
4. Open the patient tracker in another tab or phone browser.
5. Select or enter a patient token.
6. Use the receptionist dashboard to call the next token.
7. Watch the patient view update instantly without refreshing.

## Results And Outcome

MediQueue delivers a working real-time clinic queue system with separate receptionist and patient views. Receptionists can register patients quickly, call the next token, mark consultations complete, and reset demo data for presentation. Patients can track their token, current serving token, patients ahead, and estimated wait time from a mobile-friendly interface.

## Future Improvements

- Add receptionist authentication
- Support multiple doctors with separate queues
- Add SMS or WhatsApp reminders
- Add queue history and analytics
- Improve deployment checks and health monitoring
- Test with real clinic staff and refine the workflow from feedback

## Final Summary

MediQueue turns a manual clinic queue into a simple real-time digital system. It reduces receptionist workload, gives patients better visibility, and makes small clinic operations smoother without requiring complex hospital software.
