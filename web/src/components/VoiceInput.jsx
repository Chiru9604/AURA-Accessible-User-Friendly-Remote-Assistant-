import React, { useState } from 'react';
import { FaMicrophone } from 'react-icons/fa';
import { VoiceService } from '../services/voiceService';
import { healthStore } from '../services/healthStore';

const VoiceInput = () => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState(null);
  const [voiceService] = useState(() => new VoiceService());

  const handleStartListening = async () => {
    setError(null);
    setIsListening(true);
    
    try {
      await voiceService.startListening(
        async (text) => {
          setTranscript(text);
          try {
            // Send the text directly to App.jsx's parseIntent function
            window.dispatchEvent(new CustomEvent('voice-input', { 
              detail: { text }
            }));
            setIsListening(false);
          } catch (error) {
            console.error("Voice processing error:", error);
            setError('Could not process your request. Please try again.');
            await voiceService.speak('Sorry, I could not understand that. Please try again.');
            setIsListening(false);
          }
        },
        async (error) => {
          console.error('Voice input error:', error);
          setError('Failed to capture voice input. Please try again.');
          setIsListening(false);
          await voiceService.speak('Sorry, there was an error. Please try again.');
        }
      );
    } catch (error) {
      console.error('Failed to start listening:', error);
      setError('Could not start voice input. Please check your microphone permissions.');
      setIsListening(false);
    }
  };

  const handleStopListening = () => {
    voiceService.stopListening();
    setIsListening(false);
  };

  return (
    <div className="voice-input">
      <button
        className={`voice-button ${isListening ? 'listening' : ''}`}
        onClick={isListening ? handleStopListening : handleStartListening}
      >
        <FaMicrophone />
      </button>
      
      {transcript && (
        <div className="transcript">
          <h3>Last Recording:</h3>
          <p>{transcript}</p>
        </div>
      )}
      
      {error && (
        <div className="error">
          <p>{error}</p>
        </div>
      )}
    </div>
  );
};

export default VoiceInput;