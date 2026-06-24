import { io } from 'socket.io-client';

const configuredBackendUrl = import.meta.env.VITE_BACKEND_URL?.trim();

// Split deployments, like Vercel frontend + Render backend, must provide
// VITE_BACKEND_URL so API and Socket.IO calls do not go to the frontend host.
const BACKEND_URL = (configuredBackendUrl || (import.meta.env.DEV
  ? 'http://localhost:5000'
  : window.location.origin
)).replace(/\/$/, '');

export const socket = io(BACKEND_URL, {
  autoConnect: true,
  withCredentials: true
});

// Helper variables
export const API_BASE_URL = `${BACKEND_URL}/api`;
