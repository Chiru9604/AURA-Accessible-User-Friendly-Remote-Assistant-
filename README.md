# AURA - Accessible User-Friendly Remote Assistant

AURA is a voice-enabled health companion application designed to help users manage their health effectively. It combines modern web technologies with AI-powered features to provide a seamless experience for tracking health metrics, setting reminders, and receiving personalized insights.

## Features
- **Reminders**: Create, update, and manage health-related reminders with ease. Mark reminders as completed and receive notifications for upcoming tasks.
- **Health Tracking**: Log and monitor health metrics such as weight, blood pressure, and more. View historical trends and analytics.
- **Voice Recognition**: Use voice commands to set reminders and interact with the app, powered by the OpenAI Whisper API and Web Speech API.
- **Data Syncing**: Automatically sync health logs and reminders between local storage and the backend for consistent data access.
- **Interactive Dashboard**: Visualize health data with interactive charts and graphs for better insights.

## Technologies Used
### Frontend
- React.js
- Vite (Development and Build Tool)
- Web Speech API (Voice Recognition)

### Backend
- Node.js
- Express.js
- OpenAI Whisper API (Voice Transcription)

### Storage
- localStorage (Client-side)
- node-localstorage (Server-side)

## Getting Started
1. Clone the repository:
   ```bash
   git clone https://github.com/Chiru9604/AURA-Accessible-User-Friendly-Remote-Assistant-.git
   ```
2. Navigate to the project directory:
   ```bash
   cd AURA-Accessible-User-Friendly-Remote-Assistant-
   ```
3. Install dependencies for both frontend and backend:
   ```bash
   cd web && npm install
   cd ../server && npm install
   ```
4. Start the development servers:
   - Frontend: `npm run dev` (from the `web` directory)
   - Backend: `npm start` (from the `server` directory)

5. Open the application in your browser at `http://localhost:5173`.

## Future Enhancements
- Cloud deployment for scalability.
- Advanced AI features like predictive analytics and anomaly detection.
- Mobile app development using React Native.