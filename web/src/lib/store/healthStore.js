import { HealthLogEntry } from '../models/HealthLog';
import { Reminder } from '../models/Reminder';

class HealthStore {
  constructor() {
    this.healthLogs = [];
    this.reminders = [];
    this.subscribers = new Set();
  }

  // Health Log Methods
  addHealthLog(entry) {
    if (!(entry instanceof HealthLogEntry)) {
      throw new Error('Invalid health log entry');
    }
    this.healthLogs.unshift(entry);
    this.notifySubscribers();
  }

  getHealthLogs(type = null) {
    if (type) {
      return this.healthLogs.filter(log => log.type === type);
    }
    return this.healthLogs;
  }

  deleteHealthLog(id) {
    const index = this.healthLogs.findIndex(log => log.id === id);
    if (index !== -1) {
      this.healthLogs.splice(index, 1);
      this.notifySubscribers();
    }
  }

  clearAllHealthLogs() {
    this.healthLogs = [];
    this.notifySubscribers();
  }

  // Reminder Methods
  addReminder(reminder) {
    if (!(reminder instanceof Reminder)) {
      throw new Error('Invalid reminder');
    }
    this.reminders.push(reminder);
    this.notifySubscribers();
  }

  getReminders(includeCompleted = false) {
    return this.reminders.filter(reminder => includeCompleted || !reminder.completed);
  }

  completeReminder(id) {
    const reminder = this.reminders.find(r => r.id === id);
    if (reminder) {
      reminder.completed = true;
      this.notifySubscribers();
    }
  }

  // Subscription Methods
  subscribe(callback) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  notifySubscribers() {
    this.subscribers.forEach(callback => callback());
  }

  // Process voice input
  processVoiceInput(text) {
    // Check for reminder intent
    if (text.toLowerCase().includes('remind')) {
      const reminder = Reminder.fromVoiceInput(text);
      if (reminder) {
        this.addReminder(reminder);
        return reminder.toSpeechResponse();
      }
    }

    // Try to parse as health log
    const healthLog = HealthLogEntry.fromVoiceInput(text);
    if (healthLog) {
      this.addHealthLog(healthLog);
      return healthLog.toSpeechResponse();
    }

    return "I couldn't understand that. Please try again.";
  }
}

export const healthStore = new HealthStore();