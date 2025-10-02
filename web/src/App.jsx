import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import HealthLogsIcon from './assets/health-logs.svg'
import RemindersIcon from './assets/reminders.svg'
import SettingsIcon from './assets/settings.svg'
import ChatIcon from './assets/chat.svg'
import { fetchLogs, fetchReminders, saveLog, saveReminder } from './lib/data'
import { sendGroqChat, sendGeminiChat } from './lib/llm'
import VoiceInput from './components/VoiceInput'
import HealthLogs from './components/HealthLogs'
import Reminders from './components/Reminders'
import Chat from './components/Chat'
import About from './components/About'
import { VoiceService } from './services/voiceService'
import { healthStore } from './services/healthStore'

// Initialize services
const voiceService = new VoiceService()

function App() {
  const [activeTab, setActiveTab] = useState('home')
  const [screen, setScreen] = useState('welcome') 
  const [isDark, setIsDark] = useState(true)
  const [textScale, setTextScale] = useState(1.0)
  const [logs, setLogs] = useState([])
  const [listFilter, setListFilter] = useState('all')
  const [listening, setListening] = useState(false)
  const [lastTranscript, setLastTranscript] = useState('')
  const [assistantAnswer, setAssistantAnswer] = useState('')
  const [userName, setUserName] = useState(() => localStorage.getItem('userName') || '')
  const [showAuth, setShowAuth] = useState(false)
  const [authMode, setAuthMode] = useState(null)
  const [authName, setAuthName] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    document.body.classList.toggle('dark', isDark)
  }, [isDark])

  // Add event listener for voice input
  useEffect(() => {
    const handleVoiceInput = (event) => {
      const { text } = event.detail;
      console.log("Received voice input in App.jsx:", text);
      parseIntent(text);
    };

    window.addEventListener('voice-input', handleVoiceInput);
    return () => {
      window.removeEventListener('voice-input', handleVoiceInput);
    };
  }, []);

  useEffect(() => {
    const percent = `${Math.round(textScale * 100)}%`
    document.documentElement.style.setProperty('--text-scale', percent)
  }, [textScale])

  const handleAuth = (mode) => {
    setAuthMode(mode)
    setAuthError('')
    setAuthName(userName || '')
    setAuthEmail(localStorage.getItem('userEmail') || '')
    setShowAuth(true)
  }

  const submitAuth = () => {
    if (authMode === 'signup') {
      const name = authName.trim()
      const email = authEmail.trim().toLowerCase()
      if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setAuthError('Please enter a valid name and email.')
        return
      }
      try {
        localStorage.setItem('userName', name)
        localStorage.setItem('userEmail', email)
      } catch {}
      setUserName(name)
      setShowAuth(false)
      setScreen('dashboard')
    } else if (authMode === 'signin') {
      const email = authEmail.trim().toLowerCase()
      const storedEmail = (localStorage.getItem('userEmail') || '').toLowerCase()
      const storedName = localStorage.getItem('userName') || ''
      if (!storedEmail) {
        setAuthError('No account found. Please Sign Up first.')
        return
      }
      if (email !== storedEmail) {
        setAuthError('Email does not match. Try again.')
        return
      }
      setUserName(storedName)
      setShowAuth(false)
      setScreen('dashboard')
    }
  }

  const cycleTextSize = () => {
    setTextScale((prev) => {
      const idx = sizeSteps.findIndex((s) => Math.abs(s - prev) < 0.001)
      const next = sizeSteps[(idx === -1 ? 0 : (idx + 1) % sizeSteps.length)]
      return next
    })
  }

  const speak = (text) => {
    console.log("Speaking:", text)
    try {
      // Use voiceService instead of direct SpeechSynthesis
      voiceService.speak(text)
        .then(() => console.log("Speech completed via voiceService"))
        .catch(err => console.error("Speech error via voiceService:", err));
    } catch (e) {
      console.warn('TTS not supported', e)
      
      // Fallback to direct SpeechSynthesis if voiceService fails
      try {
        const utter = new SpeechSynthesisUtterance(text)
        utter.rate = 0.95
        utter.pitch = 1.0
        utter.lang = 'en-US'
        utter.volume = 1.0
        
        // Force cancel any ongoing speech before starting new one
        window.speechSynthesis.cancel()
        
        // Add event listeners for debugging
        utter.onstart = () => console.log("Speech started (fallback)")
        utter.onend = () => console.log("Speech ended (fallback)")
        utter.onerror = (e) => console.error("Speech error (fallback):", e)
        
        window.speechSynthesis.speak(utter)
      } catch (fallbackError) {
        console.error('All TTS methods failed', fallbackError)
      }
    }
  }

  const addLog = async (entry) => {
    const enriched = { 
      ...entry, 
      ts: new Date().toISOString(),
      id: crypto.randomUUID(),
      date: new Date().toISOString() // Add date field for HealthLogs component
    }
    console.log("Adding log:", enriched)
    setLogs((prev) => [enriched, ...prev])
    
    // Update the healthStore directly
    if (healthStore) {
      try {
        healthStore.addHealthLog(enriched)
      } catch (e) {
        console.warn('Failed to update healthStore', e)
      }
    }
    
    try {
      await saveLog(enriched)
    } catch (e) {
      console.warn('Local-only log; remote save failed or not configured', e)
    }
  }

  const addReminder = async (rem) => {
    const enriched = {
      ...rem,
      id: crypto.randomUUID(),
      ts: new Date().toISOString(),
      completed: false
    };
    console.log("Adding reminder:", enriched);
    
    try {
      await healthStore.addReminder(enriched);
      await saveReminder(enriched);
      // Refresh data to ensure UI is up to date
      await healthStore.refresh();
    } catch (e) {
      console.warn('Failed to save reminder:', e);
    }
  }

  const parseIntent = async (text) => {
    console.log("Processing voice input:", text)
    const s = text.toLowerCase()
    // Blood pressure (supports "130/85" or "130 over 85")
    const bpMatch =
      s.match(/blood\s*pressure.*?(\d{2,3}\s*\/\s*\d{2,3})/) ||
      (s.includes('blood pressure') &&
        (() => {
          const over = s.match(/(\d{2,3})\s*(over)\s*(\d{2,3})/)
          return over ? [`${over[1]}/${over[3]}`] : null
        })())
    if (bpMatch) {
      const raw = Array.isArray(bpMatch) ? bpMatch[0] : bpMatch[1]
      const value = String(raw).replace(/\s/g, '')
      console.log("Logging blood pressure:", value)
      addLog({ type: 'blood_pressure', value })
      const msg = `Okay, I logged your blood pressure as ${value}.`
      speak(msg)
      setAssistantAnswer(msg)
      setActiveTab('logs')
      return
    }
    // Sugar level
    const sugarMatch = s.match(/(sugar|glucose).*?(\d{2,3}(?:\.\d{1,2})?)/)
    if (sugarMatch) {
      const value = sugarMatch[2]
      console.log("Logging sugar level:", value)
      addLog({ type: 'sugar', value })
      const msg = `Logged sugar level as ${value}.`
      speak(msg)
      setAssistantAnswer(msg)
      setActiveTab('logs')
      return
    }
    // Weight
    const weightMatch = s.match(/weight.*?(\d{2,3}(?:\.\d{1,2})?)/)
    if (weightMatch) {
      const value = weightMatch[1]
      addLog({ type: 'weight', value })
      const msg = `Logged weight as ${value}.`
      speak(msg)
      setAssistantAnswer(msg)
      setActiveTab('logs')
      return
    }
    // Height
    const heightMatch = s.match(/height.*?(\d{2,3}(?:\.\d{1,2})?)(?:\s*(cm|centimeters|meters|m|feet|ft|inch|inches|in))?/)
    if (heightMatch) {
      const value = heightMatch[1]
      const unit = heightMatch[2] || 'cm'
      console.log("Logging height:", value, unit)
      addLog({ type: 'height', value: `${value} ${unit}` })
      const msg = `Logged height as ${value} ${unit}.`
      speak(msg)
      setAssistantAnswer(msg)
      setActiveTab('logs')
      return
    }
    // Temperature
    const tempMatch = s.match(/(temperature|temp|fever).*?(\d{2}(?:\.\d{1,2})?)\s*(c|f|celsius|fahrenheit)?/)
    if (tempMatch) {
      const value = tempMatch[2]
      const unit = tempMatch[3] ? tempMatch[3].charAt(0).toUpperCase() : 'C'
      addLog({ type: 'temperature', value: `${value}°${unit}` })
      const msg = `Logged temperature as ${value}°${unit}.`
      speak(msg)
      setAssistantAnswer(msg)
      setActiveTab('logs')
      return
    }
    // Heart rate / Pulse
    const heartRateMatch = s.match(/(heart\s*rate|pulse|bpm).*?(\d{2,3})/)
    if (heartRateMatch) {
      const value = heartRateMatch[2]
      addLog({ type: 'heart_rate', value: `${value} bpm` })
      const msg = `Logged heart rate as ${value} beats per minute.`
      speak(msg)
      setAssistantAnswer(msg)
      setActiveTab('logs')
      return
    }
    
    // Oxygen saturation
    const oxygenMatch = s.match(/(oxygen|o2|saturation|spo2|oxygen saturation).*?(\d{2,3})(?:\s*%|percent)?/)
    if (oxygenMatch) {
      const value = oxygenMatch[2]
      addLog({ type: 'oxygen', value: `${value}%` })
      const msg = `Logged oxygen saturation as ${value}%.`
      speak(msg)
      setAssistantAnswer(msg)
      setActiveTab('logs')
      return
    }
    
    // Cholesterol
    const cholesterolMatch = s.match(/(cholesterol|ldl|hdl).*?(\d{2,3}(?:\.\d{1,2})?)/)
    if (cholesterolMatch) {
      const value = cholesterolMatch[2]
      const type = cholesterolMatch[1].includes('ldl') ? 'LDL' : 
                  cholesterolMatch[1].includes('hdl') ? 'HDL' : 'Total'
      addLog({ type: 'cholesterol', value: `${type}: ${value}` })
      const msg = `Logged ${type} cholesterol as ${value}.`
      speak(msg)
      setAssistantAnswer(msg)
      setActiveTab('logs')
      return
    }
    // Reminder
    const remMatchWithTime =
      s.match(/remind\s*me\s*to\s*(.+?)\s*at\s*([0-9]{1,2}(?::[0-9]{2})?\s*(am|pm))/i) ||
      s.match(/remind\s*me\s*to\s*(.+?)\s*at\s*([01]?[0-9]|2[0-3])(?::([0-5][0-9]))?/i);
      
    const generalRemindMatch = s.match(/remind\s*me\s*to\s*(.+?)$/i);
    
    if (remMatchWithTime) {
      console.log("Reminder with time match found:", remMatchWithTime);
      // Extract what and when based on which regex matched
      const what = remMatchWithTime[1].trim();
      
      // Handle both regex formats correctly
      let when;
      if (remMatchWithTime[3] && remMatchWithTime[3].toLowerCase().match(/am|pm/i)) {
        // 12-hour format with AM/PM
        when = `${remMatchWithTime[2]}`;
      } else {
        // 24-hour format or just hour
        when = remMatchWithTime[2];
        if (remMatchWithTime[3]) {
          // If we have minutes in the second pattern
          when = `${remMatchWithTime[2]}:${remMatchWithTime[3]}`;
        }
      }
      
      console.log("Setting reminder with time:", { what, when });
      addReminder({ what, when });
      scheduleReminder(what, when);
      const msg = `Reminder set for ${when} to ${what}.`;
      speak(msg);
      setAssistantAnswer(msg);
      setActiveTab('reminders');
      return;
    } else if (generalRemindMatch && !s.includes(" at ")) {
      // Handle general reminders without specific time
      const what = generalRemindMatch[1].trim();
      const when = "today";
      
      console.log("Setting general reminder:", { what, when });
      
      // Add reminder through HealthStore
      await addReminder({ what, when });
      
      const msg = `Reminder added to ${what}.`;
      speak(msg);
      setAssistantAnswer(msg);
      setActiveTab('reminders');
      return;
    }
    // Queries – history
    if ((s.includes('show') || s.includes('history')) && (s.includes('sugar') || s.includes('glucose'))) {
      setActiveTab('logs')
      setListFilter('sugar')
      const count = logs.filter((l) => l.type === 'sugar').length
      const msg = `You have ${count} sugar entries.`
      speak(msg)
      setAssistantAnswer(msg)
      return
    }
    if ((s.includes('show') || s.includes('history')) && s.includes('blood pressure')) {
      setActiveTab('logs')
      setListFilter('blood_pressure')
      const count = logs.filter((l) => l.type === 'blood_pressure').length
      const msg = `You have ${count} blood pressure entries.`
      speak(msg)
      setAssistantAnswer(msg)
      return
    }
    if ((s.includes('show') || s.includes('history')) && s.includes('weight')) {
      setActiveTab('logs')
      setListFilter('weight')
      const count = logs.filter((l) => l.type === 'weight').length
      const msg = `You have ${count} weight entries.`
      speak(msg)
      setAssistantAnswer(msg)
      return
    }

    // Example: answer for Gen Z UI/UX trends
    if (s.includes('gen z') && (s.includes('ui') || s.includes('ux') || s.includes('design'))) {
      const msg =
        'Focus on bold typography, inclusive color palettes, micro-interactions, dark mode, accessible controls, and playful gradients. Keep navigation minimal, use clear affordances, support quick actions, and embrace authentic visuals.'
      setAssistantAnswer(msg)
      speak('Here are key Gen Z UI/UX trends to prioritize.')
      return
    }
    speak(
      "Sorry, I didn't understand. You can say 'Log my blood pressure today as 130 over 85' or 'Remind me to take insulin at 8 PM'.",
    )
    setAssistantAnswer('I did not understand that yet. Try a health log or a reminder.')
  }

  const scheduleReminder = (what, when) => {
    const ms = parseTimeToMsFromNow(when)
    if (ms == null) return
    const id = crypto.randomUUID()
    const timer = setTimeout(() => {
      speak(`It's time to ${what}.`)
      // optional: browser notification if permitted
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Health Assistant', { body: `Time to ${what}` })
      }
      delete reminderTimers.current[id]
    }, ms)
    reminderTimers.current[id] = timer
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {})
    }
  }

  const parseTimeToMsFromNow = (str) => {
    try {
      console.log("Parsing time:", str);
      const s = str.toLowerCase().trim();
      const now = new Date();
      let target = new Date(now);
      
      // formats: "8 PM", "8:30 pm", "20:00"
      const twelve = s.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/);
      const twentyFour = s.match(/^([01]?\d|2[0-3])(?::([0-5]\d))?$/);
      
      console.log("Time format matches:", { twelve, twentyFour });
      
      if (twelve) {
        let h = parseInt(twelve[1], 10);
        const m = twelve[2] ? parseInt(twelve[2], 10) : 0;
        const ap = twelve[3];
        if (ap === 'pm' && h !== 12) h += 12;
        if (ap === 'am' && h === 12) h = 0;
        target.setHours(h, m, 0, 0);
      } else if (twentyFour) {
        const h = parseInt(twentyFour[1], 10);
        const m = twentyFour[2] ? parseInt(twentyFour[2], 10) : 0;
        target.setHours(h, m, 0, 0);
      } else {
        console.log("No time format matched for:", s);
        return null;
      }
      // if time has already passed today, schedule for tomorrow
      if (target.getTime() <= now.getTime()) {
        target.setDate(target.getDate() + 1);
      }
      
      const msFromNow = target.getTime() - now.getTime();
      console.log("Scheduled time:", target, "MS from now:", msFromNow);
      return msFromNow;
    } catch (error) {
      console.error("Error parsing time:", error);
      return null;
    }
  }

  const startListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (SR) {
      const recog = new SR()
      recog.lang = 'en-US'
      recog.interimResults = false
      recog.maxAlternatives = 1
      setListening(true)
      recog.onresult = async (e) => {
        const transcript = e.results[0][0].transcript
        console.log("Voice recognition captured:", transcript)
        setLastTranscript(transcript)
        setListening(false)
        await parseIntent(transcript)
      }
      recog.onerror = (e) => {
        setListening(false)
        speak('I could not hear you. Please try again.')
        console.error("Speech recognition error:", e)
      }
      recog.onend = () => setListening(false)
      recog.start()
    } else {
      speak(
        'Speech recognition is not available. We will add server-based recognition next.',
      )
      // TODO: Fallback: record audio and send to backend STT (Whisper)
    }
  }

  const filteredLogs = useMemo(() => {
    if (listFilter === 'all') return logs
    return logs.filter((l) => l.type === listFilter)
  }, [logs, listFilter])

  return (
    <div className="mobile">
      {screen === 'welcome' && (
        <section className="welcome">
          <div className="orb hero-orb" aria-hidden="true">
            <div className="shine" aria-hidden="true" />
            <div className="sparkles" aria-hidden="true">✦ ✦ ✦</div>
            <div className="rings" aria-hidden="true">
              <span className="ring r1" />
              <span className="ring r2" />
              <span className="ring r3" />
            </div>
            <div className="particle-field" aria-hidden="true" />
          </div>
          <div className="hero-shadow" aria-hidden="true" />
          <h1 className="ask">AURA</h1>
          <p className="sub">Simple, Direct, Voice-First Health Companion</p>
          <div className="cta-stack">
            <button className="cta-btn" onClick={() => handleAuth('signup')}>Sign Up</button>
            <button className="cta-btn outline" onClick={() => handleAuth('signin')}>Sign In</button>
          </div>
          {showAuth && (
            <div className="modal" role="dialog" aria-modal="true">
              <div className="modal-card">
                <div className="modal-title">{authMode === 'signup' ? 'Create Account' : 'Welcome Back'}</div>
                <label className="input-label">Name
                  <input className="input" type="text" value={authName} onChange={(e)=>setAuthName(e.target.value)} placeholder="Your name" />
                </label>
                <label className="input-label">Email
                  <input className="input" type="email" value={authEmail} onChange={(e)=>setAuthEmail(e.target.value)} placeholder="you@example.com" />
                </label>
                {authError && <div className="error" aria-live="polite">{authError}</div>}
                <div className="modal-actions">
                  <button className="cta-btn" onClick={submitAuth}>{authMode === 'signup' ? 'Sign Up' : 'Sign In'}</button>
                  <button className="back-btn" onClick={()=>setShowAuth(false)}>Cancel</button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {screen === 'dashboard' && (
        <section className="dashboard">
          <header className="dash-header">
            <div className="profile">
              <div className="avatar">😊</div>
              <div className="hello">Hi{userName ? `, ${userName}` : ', there'}</div>
            </div>
            <div className="dash-controls">
              <button className="round-action" aria-label="Action" onClick={() => setScreen('welcome')}>✦</button>
            </div>
          </header>
          <div className="hero">
            <div className="orb hero-orb" aria-hidden="true">
              <div className="shine" aria-hidden="true" />
              <div className="sparkles" aria-hidden="true">✦ ✦ ✦</div>
              <div className="rings" aria-hidden="true">
                <span className="ring r1" />
                <span className="ring r2" />
                <span className="ring r3" />
              </div>
              <div className="particle-field" aria-hidden="true" />
            </div>
            <div className="hero-shadow" aria-hidden="true" />
            </div>
           <div className="learn-more" onClick={() => setScreen('about')} role="button" tabIndex={0}>Learn more</div>
            <div className="tile-grid">
              <button className="tile tile-speak" onClick={() => setScreen('voice')}>
              <span className="tile-icon-badge">🎤</span>
              <span className="tile-text">Voice Input</span>
            </button>
            <button className="tile tile-logs" onClick={() => setScreen('logs')}>
              <img src={HealthLogsIcon} alt="Health Logs" className="tile-icon-badge" />
              <span className="tile-text">Health Logs</span>
            </button>
            <button className="tile tile-reminders" onClick={() => setScreen('reminders')}>
              <img src={RemindersIcon} alt="Reminders" className="tile-icon-badge" />
              <span className="tile-text">Reminders</span>
            </button>
            <button className="tile tile-chat" onClick={() => setScreen('chat')}>
              <img src={ChatIcon} alt="AURA CHAT" className="tile-icon-badge" />
              <span className="tile-text">AURA CHAT</span>
            </button>
          </div>
        </section>
      )}

      {screen === 'chat' && (
        <section className="chat-screen">
          <header className="screen-header">
            <button className="back-btn" onClick={() => setScreen('dashboard')}>
              ←
            </button>
          </header>
          <Chat />
        </section>
      )}

      {screen === 'about' && (
        <About onBack={() => setScreen('dashboard')} />
      )}

      {screen === 'voice' && (
        <section className="voice">
          <header className="voice-header">
            <button className="back" onClick={() => setScreen('dashboard')}>←</button>
            <div className="title">Voice Input</div>
          </header>
          <VoiceInput 
            voiceService={voiceService}
            healthStore={healthStore}
            onBack={() => setScreen('dashboard')}
          />
        </section>
      )}

      {screen === 'logs' && (
        <section className="content logs">
          <header className="voice-header">
            <button className="back" onClick={() => setScreen('dashboard')}>←</button>
            <div className="title">Health Logs</div>
          </header>
          <HealthLogs healthStore={healthStore} />
        </section>
      )}

      {screen === 'reminders' && (
        <section className="content reminders">
          <header className="voice-header">
            <button className="back" onClick={() => setScreen('dashboard')}>←</button>
            <div className="title">Reminders</div>
          </header>
          <Reminders 
            healthStore={healthStore}
            voiceService={voiceService}
          />
        </section>
      )}
    </div>
  )
}

export default App
