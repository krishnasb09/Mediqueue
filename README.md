# MediQueue (Smart Clinic Queue Management System)

A real-time clinic queue management system designed for neighborhood clinics to replace paper-based token slips and manual queue shouting. The application consists of a receptionist dashboard for managing tokens and registering patients, and a mobile-friendly patient portal that updates live via Socket.IO.

---

## 🚀 Key Features

*   **⚡ 10-Second Patient Registration:** Receptionist can add a patient and generate a token in seconds.
*   **🔄 Live Real-time Sync:** Patient views update instantly via WebSockets when token changes occur.
*   **📊 Dynamic Wait Times:** Estimated wait times computed dynamically from the count of active patients ahead and the average consultation duration.
*   **🛠️ Hackathon Demo Mode:** Reset and seed the database with exactly 3 waiting patients in one click for quick, repeatable demonstrations.

---

## 🛠️ Technology Stack

*   **Frontend:** React.js, Vite, Vanilla CSS, Lucide Icons, Socket.IO Client
*   **Backend:** Node.js, Express.js, Socket.IO, Dotenv, Cors
*   **Database:** MongoDB, Mongoose

---

## ⚙️ Project Structure

```
mediqueue/
├── backend/            # Express, Node & Socket.IO server
│   ├── models/         # MongoDB Schemas (Patient, QueueSettings)
│   ├── routes/         # API Route Handlers (patients, queue controls)
│   └── server.js       # Main server entrypoint
├── frontend/           # React SPA powered by Vite
│   ├── src/
│   │   ├── pages/      # Receptionist Dashboard and Patient View
│   │   ├── socket.js   # Socket.IO connection configurations
│   │   ├── index.css   # Custom CSS theme variables and layout rules
│   │   └── App.jsx     # State router and welcome homepage
│   └── index.html      # Fonts loading and HTML shell
```

---

## 💻 Installation & Setup

Follow these steps to run the project locally.

### Prerequisites
*   Node.js (v16.0.0 or higher)
*   MongoDB running locally on `mongodb://localhost:27017` (or a remote MongoDB connection string)

### Step 1: Clone or Open the Directory
Navigate to the project root directory:
```bash
cd mediqueue
```

### Step 2: Configure the Backend
1. Go to the backend folder:
   ```bash
   cd backend
   ```
2. Install backend dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the `backend` folder:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/mediqueue
   FRONTEND_URL=http://localhost:5173
   ```

### Step 3: Configure the Frontend
1. Open a new terminal tab and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install frontend dependencies:
   ```bash
   npm install
   ```

---

## 🏃 Running the Application

### 1. Start the Backend Server
In the `backend` directory, run:
```bash
npm run dev
```
The server will start on port `5000`, connect to MongoDB, and listen for incoming HTTP and WebSocket connections.

### 2. Start the Frontend Development Server
In the `frontend` directory, run:
```bash
npm run dev
```
Vite will host the frontend at `http://localhost:5173`. Open this URL in your web browser.

---

## 🧪 Quick Demo Flow Guide

1.  **Launch the App:** Open `http://localhost:5173` in your browser. You will see a landing page.
2.  **Reset & Seed Demo:** Click **Launch Receptionist Portal**. Once open, click the **Reset & Seed Demo Data** button in the header.
    *   This clears the database and populates 3 waiting patients:
        *   Token 1: Arjun Mehta
        *   Token 2: Priya Sharma
        *   Token 3: Devendra Joshi
3.  **Open Patient View:** In a separate window or a phone browser, navigate to the patient portal at `http://localhost:5173/?view=patient&token=3`.
    *   The patient tracker will display:
        *   Your Token: **#3** (Devendra Joshi)
        *   Current Token Being Served: **None**
        *   Patients Ahead: **2** (Token 1 & 2 are waiting ahead)
        *   Est. Waiting Time: **20 mins** (2 patients ahead × 10 mins avg consultation)
4.  **Test Live Calling:** 
    *   Arrange the Receptionist Dashboard and Patient View side-by-side.
    *   On the Receptionist Dashboard, click **Call Next Token**.
    *   *Observe:* The patient view instantly updates without a page refresh to show:
        *   Current Token Being Served: **#1**
        *   Patients Ahead: **1**
        *   Est. Waiting Time: **10 mins**
    *   Click **Call Next Token** again.
    *   *Observe:* Patient view updates to:
        *   Current Token Being Served: **#2**
        *   Patients Ahead: **0**
        *   Est. Waiting Time: **0 mins** (You are next in line!)
    *   Click **Call Next Token** a third time.
    *   *Observe:* The patient tracker updates to a celebration screen saying: **"It's Your Turn! Please proceed to the doctor's room."**

---

## ☁️ Deployment Instructions

### Option A: Combined Single Deployment (Render / Railway)
The backend is already configured to serve the production-compiled frontend static files in production mode (`NODE_ENV=production`).

1.  Build the React frontend:
    ```bash
    cd frontend
    npm run build
    ```
    This generates a optimized bundle in `frontend/dist/`.
2.  Commit everything to a GitHub repository.
3.  Deploy the root or backend folder to Render/Railway.
4.  Set the following environment variables on the hosting platform:
    *   `NODE_ENV=production`
    *   `MONGODB_URI` = *Your MongoDB Atlas connection URI*
    *   `PORT` = *Automatically configured by host*
5.  Launch the deployed URL! The server will host both the API, Sockets, and Frontend.

### Option B: Split Deployments (Vercel Frontend + Render Backend)
If hosting the React App separately on Vercel:
1.  Deploy the backend to Render.
2.  Deploy the frontend to Vercel.
3.  Set Vercel environment variable `VITE_BACKEND_URL` to your Render backend API URL.
4.  Set backend environment variable `FRONTEND_URL` to your Vercel deployment URL to allow CORS.
