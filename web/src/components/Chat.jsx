import React, { useState, useEffect, useRef } from 'react';
import { ChatService } from '../services/chatService';
import './chat.css';

const Chat = () => {
  const [messages, setMessages] = useState([
    { role: 'system', content: 'You are a helpful medical assistant that provides information about health, medications, and wellness.' },
    { role: 'assistant', content: 'Hello! I\'m your medical assistant. How can I help you today?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);
  const [userName] = useState(() => localStorage.getItem('userName') || 'User');

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleInputChange = (e) => {
    setInput(e.target.value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage = { role: 'user', content: input };
    
    // Update messages with user input
    setMessages(prevMessages => [...prevMessages, userMessage]);
    setInput('');
    setIsLoading(true);
    setError(null);

    try {
      // Filter out system messages for display purposes only
      const apiMessages = messages.concat(userMessage);
      
      const response = await ChatService.sendMessage(apiMessages);
      
      // Add AI response to messages
      setMessages(prevMessages => [
        ...prevMessages, 
        response.message
      ]);
    } catch (err) {
      console.error('Error sending message:', err);
      // Add a more user-friendly error message as an assistant message
      setMessages(prevMessages => [
        ...prevMessages,
        { 
          role: 'assistant', 
          content: "I'm sorry, I'm having trouble connecting to the server right now. Please check your internet connection or try again later."
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <h2>AURA CHAT</h2>
      </div>
      
      <div className="chat-messages">
        {messages.filter(msg => msg.role !== 'system').map((msg, index) => (
          <div key={index} className={`message ${msg.role}`}>
            <div className="avatar">
              <div className="avatar-circle">
                {msg.role === 'user' ? 'You' : 'AI'}
              </div>
            </div>
            <div className="message-bubble">
              <div className="message-content">{msg.content}</div>
              <div className="message-time">{new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="message assistant">
            <div className="avatar">
              <div className="avatar-circle">AI</div>
            </div>
            <div className="message-bubble">
              <div className="message-content typing">Thinking...</div>
            </div>
          </div>
        )}
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      
      <form className="chat-input-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={input}
          onChange={handleInputChange}
          placeholder="Type your message here..."
          disabled={isLoading}
        />
        <button type="submit" disabled={isLoading || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
};

export default Chat;