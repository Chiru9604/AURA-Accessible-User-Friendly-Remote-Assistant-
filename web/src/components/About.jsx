import React from 'react';

const About = ({ onBack }) => {
  return (
    <div className="about-container">
      <header className="about-header">
        <button className="back-btn" onClick={onBack}>←</button>
        <h1 className="about-title">About Health Assistant</h1>
      </header>

      <div className="about-content">
        <section className="about-section">
          <h2>About Our Service</h2>
          <p>
            Health Assistant is designed to make healthcare management effortless for everyone. Using advanced voice recognition, 
            you can easily log your health data just by speaking. Our system understands natural language, making it simple to 
            track your vitals and medications.
          </p>
        </section>

        <section className="about-section">
          <h2>How It Helps You</h2>
          <p>
            With voice commands, you can quickly record your health information without typing. The system maintains organized 
            health logs, tracking your vitals and medications over time. Smart reminders help you stay on top of your health 
            routine, ensuring you never miss important medications or check-ups.
          </p>
        </section>
      </div>
    </div>
  );
};

export default About;