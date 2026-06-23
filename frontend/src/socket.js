import { io } from 'socket.io-client';

// In development, connect to the local Express server on port 5000.
// In production, connect directly to the origin from which the page is served.
const BACKEND_URL = import.meta.env.DEV
  ? 'http://localhost:5000'
  : window.location.origin;

export const socket = io(BACKEND_URL, {
  autoConnect: true,
  withCredentials: true
});

// Helper variables
export const API_BASE_URL = `${BACKEND_URL}/api`;
