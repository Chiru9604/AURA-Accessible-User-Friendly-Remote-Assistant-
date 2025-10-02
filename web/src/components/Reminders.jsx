import React, { useState, useEffect } from 'react';
import { VoiceService } from '../services/voiceService';
import { healthStore } from '../services/healthStore';

const Reminders = () => {
  const [reminders, setReminders] = useState([]);
  const [voiceService] = useState(() => new VoiceService());
  const [notificationPermission, setNotificationPermission] = useState(Notification.permission);

  useEffect(() => {
    // Request notification permission if not granted
    if (notificationPermission === 'default') {
      Notification.requestPermission().then(permission => {
        setNotificationPermission(permission);
      });
    }

    // Refresh data from API
    healthStore.refresh();

    // Subscribe to health store updates
    const unsubscribe = healthStore.subscribe(({ reminders }) => {
      setReminders(reminders);
    });

    // Check for due reminders every minute
    const checkReminders = async () => {
      const now = new Date();
      reminders.forEach(async reminder => {
        if (!reminder.completed) {
          const reminderTime = parseReminderTime(reminder.when);
          if (isTimeMatch(now, reminderTime)) {
            // Show notification
            if (notificationPermission === 'granted') {
              const notification = new Notification('Medical Reminder', {
                body: reminder.what,
                icon: '/medical-icon.png', // Add your icon path
                silent: true // We'll handle the sound with voice service
              });

              // Speak the reminder
              await voiceService.speak(`Time to ${reminder.what}`);

              // Mark as completed after user interaction
              notification.onclick = () => {
                healthStore.deleteReminder(reminder.id);
              };
            }
          }
        }
      });
    };

    const intervalId = setInterval(checkReminders, 60000); // Check every minute
    checkReminders(); // Check immediately on mount

    return () => {
      unsubscribe();
      clearInterval(intervalId);
    };
  }, [healthStore, voiceService, reminders, notificationPermission]);

  const parseReminderTime = (timeStr) => {
    const now = new Date();
    const [time, meridian] = timeStr.toLowerCase().split(/\s+(am|pm)$/);
    const [hours, minutes = '00'] = time.split(':');
    
    let hour = parseInt(hours, 10);
    if (meridian === 'pm' && hour !== 12) hour += 12;
    if (meridian === 'am' && hour === 12) hour = 0;
    
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, parseInt(minutes, 10));
  };

  const isTimeMatch = (now, reminderTime) => {
    return Math.abs(now - reminderTime) < 60000; // Within 1 minute
  };

  const formatTime = (timeStr) => {
    try {
      const time = parseReminderTime(timeStr);
      return time.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    } catch (error) {
      console.error('Error formatting time:', error);
      return timeStr;
    }
  };

  return (
    <>
      {notificationPermission !== 'granted' && (
        <div className="notification-warning">
          Please enable notifications to receive reminder alerts
        </div>
      )}
      <div className="reminders-list">
        {reminders.map(reminder => (
          <div 
            key={reminder.id} 
            className={`reminder-item ${reminder.completed ? 'completed' : ''}`}
          >
            <div className="reminder-content">
              <span className="reminder-task">{reminder.what} - {formatTime(reminder.when)}</span>
            </div>
            {!reminder.completed && (
              <button 
                onClick={() => healthStore.deleteReminder(reminder.id)}
                className="complete-btn"
              >
                Complete
              </button>
            )}
          </div>
        ))}
        {reminders.length === 0 && (
          <div className="no-reminders">No reminders set</div>
        )}
      </div>
    </>
  );
};

export default Reminders;