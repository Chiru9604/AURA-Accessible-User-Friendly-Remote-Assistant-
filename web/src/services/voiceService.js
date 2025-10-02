import { ApiService } from './apiService';

export class VoiceService {
  constructor() {
    this.recognition = null;
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.setupSpeechRecognition();
  }

  setupSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
      this.recognition.lang = 'en-US';
    }
  }

  async startListening(onTranscript, onError) {
    if (this.recognition) {
      // Try browser's speech recognition first
      this.recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        onTranscript(transcript);
      };
      this.recognition.onerror = onError;
      this.recognition.start();
    } else {
      // Fallback to recording audio for server-side transcription
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        this.mediaRecorder = new MediaRecorder(stream);
        this.audioChunks = [];

        this.mediaRecorder.ondataavailable = (event) => {
          this.audioChunks.push(event.data);
        };

        this.mediaRecorder.onstop = async () => {
          const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
          try {
            const transcript = await ApiService.transcribeAudio(audioBlob);
            onTranscript(transcript);
          } catch (error) {
            onError(error);
          }
          stream.getTracks().forEach(track => track.stop());
        };

        this.mediaRecorder.start();
        // Record for 5 seconds
        setTimeout(() => this.stopListening(), 5000);
      } catch (error) {
        onError(error);
      }
    }
  }

  stopListening() {
    if (this.recognition) {
      this.recognition.stop();
    } else if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.stop();
    }
  }

  speak(text) {
    return new Promise((resolve, reject) => {
      try {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.95;
        utterance.pitch = 1.0;
        utterance.lang = 'en-US';
        
        utterance.onend = () => resolve();
        utterance.onerror = (error) => reject(error);
        
        window.speechSynthesis.cancel(); // Cancel any ongoing speech
        window.speechSynthesis.speak(utterance);
      } catch (error) {
        console.warn('Text-to-speech not supported:', error);
        reject(error);
      }
    });
  }
}