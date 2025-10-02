import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { OpenAI } from 'openai';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// Configure multer for handling audio file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Helper function for fallback chat responses
function getFallbackResponse(message) {
  const lowerMessage = message.toLowerCase();
  
  if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
    return "Hello! I'm a demo health assistant. How can I help you today?";
  }
  else if (lowerMessage.includes('help')) {
    return "This app helps you track health metrics like blood pressure, sugar levels, and weight. You can also set medication reminders.";
  }
  else if (lowerMessage.includes('reminder') || lowerMessage.includes('remind')) {
    return "You can set reminders by saying 'Remind me to take insulin at 8:00 PM' in the voice input section.";
  }
  else if (lowerMessage.includes('blood pressure') || lowerMessage.includes('sugar') || lowerMessage.includes('weight')) {
    return "You can log your health metrics using the voice input or directly in the Health Logs section.";
  }
  else {
    return "I can provide information about using this health tracking app. Try asking about reminders, logging health metrics, or how to use specific features.";
  }
}

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Log the API key status (not the actual key)
console.log('OpenAI API Key status:', process.env.OPENAI_API_KEY ? 'Present' : 'Missing');

app.use(cors());
app.use(express.json());

// Storage using localStorage
import { LocalStorage } from 'node-localstorage';
const localStorage = new LocalStorage('./scratch');

// Initialize reminders and health logs from localStorage or empty array
let reminders = JSON.parse(localStorage.getItem('reminders') || '[]');
let healthLogs = JSON.parse(localStorage.getItem('healthLogs') || '[]');

// Functions to save data to localStorage
const saveRemindersToStorage = () => {
  localStorage.setItem('reminders', JSON.stringify(reminders));
};

const saveHealthLogsToStorage = () => {
  localStorage.setItem('healthLogs', JSON.stringify(healthLogs));
};

// Voice transcription endpoint using OpenAI Whisper
app.post('/api/voice/transcribe', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided' });
    }

    const transcription = await openai.audio.transcriptions.create({
      file: req.file.buffer,
      model: 'whisper-1',
      language: 'en'
    });

    res.json({ text: transcription.text });
  } catch (error) {
    console.error('Transcription error:', error);
    res.status(500).json({ error: 'Failed to transcribe audio' });
  }
});

// Health Logs endpoints
app.get('/api/health-logs', (req, res) => {
  res.json(healthLogs);
});

app.post('/api/health-logs', (req, res) => {
  const log = {
    id: Date.now().toString(),
    ...req.body,
    timestamp: new Date().toISOString()
  };
  healthLogs.unshift(log);
  saveHealthLogsToStorage();
  res.status(201).json(log);
});

app.delete('/api/health-logs/:id', (req, res) => {
  const index = healthLogs.findIndex(log => log.id === req.params.id);
  if (index !== -1) {
    healthLogs.splice(index, 1);
    saveHealthLogsToStorage();
    res.status(204).send();
  } else {
    res.status(404).json({ error: 'Health log not found' });
  }
});

app.delete('/api/health-logs', (req, res) => {
  healthLogs = [];
  saveHealthLogsToStorage();
  res.status(204).send();
});

// Reminders endpoints
app.get('/api/reminders', (req, res) => {
  res.json(reminders);
});

app.post('/api/reminders', (req, res) => {
  const reminder = {
    id: Date.now().toString(),
    ...req.body,
    created: new Date().toISOString(),
    completed: false
  };
  reminders.unshift(reminder);
  saveRemindersToStorage();
  res.status(201).json(reminder);
});

app.delete('/api/reminders/:id', (req, res) => {
  const index = reminders.findIndex(r => r.id === req.params.id);
  if (index !== -1) {
    reminders.splice(index, 1);
    saveRemindersToStorage();
    res.status(204).send();
  } else {
    res.status(404).json({ error: 'Reminder not found' });
  }
});

// Update reminder endpoint
app.put('/api/reminders/:id', (req, res) => {
  const index = reminders.findIndex(r => r.id === req.params.id);
  if (index !== -1) {
    reminders[index] = {
      ...reminders[index],
      ...req.body,
      id: req.params.id // Ensure ID doesn't change
    };
    saveRemindersToStorage();
    res.json(reminders[index]);
  } else {
    res.status(404).json({ error: 'Reminder not found' });
  }
});

// Intent classification endpoint - Local implementation without OpenAI
app.post('/api/classify-intent', (req, res) => {
  try {
    const { text } = req.body;
    
    // Simple rule-based intent classification
    const lowerText = text.toLowerCase();
    
    // Check if it's a reminder (contains "remind" and time patterns)
    const isReminder = /remind|reminder|at\s+\d{1,2}(?::\d{2})?\s*(?:a\.m\.|p\.m\.|am|pm)?/i.test(lowerText);
    
    // If it's not a reminder, classify as health log
    const intent = isReminder ? 'reminder' : 'health_log';
    
    console.log(`Classified text: "${text}" as intent: ${intent}`);
    res.json({ intent });
  } catch (error) {
    console.error('Intent classification error:', error);
    res.status(500).json({ error: 'Failed to classify intent' });
  }
});

// Chat with AI endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body;
    
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Invalid messages format' });
    }

    // Check if we have a valid API key
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'sk-placeholder') {
      // Provide a fallback response instead of returning an error
      console.log('Using fallback response for chat as API key is not configured');
      
      // Get the last user message
      const lastUserMessage = messages.filter(msg => msg.role === 'user').pop()?.content || '';
      
      // Generate a simple fallback response
      const fallbackResponse = {
        role: 'assistant',
        content: `I'm a demo health assistant. To enable full AI chat functionality, please add your OpenAI API key to the server's .env file.\n\nFor now, I can provide basic information about the app. ${getFallbackResponse(lastUserMessage)}`
      };
      
      return res.json({ 
        message: fallbackResponse,
        usage: { total_tokens: 0 }
      });
    }
    
    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: messages,
      temperature: 0.7,
      max_tokens: 500
    });

    res.json({ 
      message: completion.choices[0].message,
      usage: completion.usage
    });
  } catch (error) {
    console.error('Chat completion error:', error);
    res.status(500).json({ 
      error: 'Failed to get chat completion',
      message: error.message
    });
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});