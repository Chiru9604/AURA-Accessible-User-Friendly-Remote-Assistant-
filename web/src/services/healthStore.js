import { ApiService } from './apiService';

class HealthStore {
  constructor() {
    this.healthLogs = [];
    this.reminders = [];
    this.subscribers = new Set();
    this.loadData();
  }

  async loadData() {
    try {
      // Always fetch fresh data from API first
      const [logs, reminders] = await Promise.all([
        ApiService.getHealthLogs(),
        ApiService.getReminders()
      ]);

      this.healthLogs = logs;
      this.reminders = reminders;

      // Update localStorage with fresh data
      localStorage.setItem('healthLogs', JSON.stringify(logs));
      localStorage.setItem('reminders', JSON.stringify(reminders));
      
      this.notifySubscribers();
    } catch (error) {
      console.error('Failed to load data from API:', error);
      // Fall back to localStorage if API fails
      try {
        const localLogs = localStorage.getItem('healthLogs');
        const localReminders = localStorage.getItem('reminders');
        
        if (localLogs) this.healthLogs = JSON.parse(localLogs);
        if (localReminders) this.reminders = JSON.parse(localReminders);
        
        this.notifySubscribers();
      } catch (localError) {
        console.error('Failed to load data from localStorage:', localError);
      }
    }
  }

  subscribe(callback) {
    this.subscribers.add(callback);
    callback({
      healthLogs: this.healthLogs,
      reminders: this.reminders
    });
    return () => this.subscribers.delete(callback);
  }

  notifySubscribers() {
    const data = {
      healthLogs: this.healthLogs,
      reminders: this.reminders
    };
    this.subscribers.forEach(callback => callback(data));
  }

  async addHealthLog(log) {
    try {
      const savedLog = await ApiService.addHealthLog(log);
      this.healthLogs.unshift(savedLog);
      // Save to localStorage
      localStorage.setItem('healthLogs', JSON.stringify(this.healthLogs));
      this.notifySubscribers();
      return savedLog;
    } catch (error) {
      console.error('Failed to add health log:', error);
      throw error;
    }
  }

  async addReminder(reminder) {
    try {
      const savedReminder = await ApiService.addReminder(reminder);
      this.reminders.unshift(savedReminder);
      // Save to localStorage
      localStorage.setItem('reminders', JSON.stringify(this.reminders));
      this.notifySubscribers();
      return savedReminder;
    } catch (error) {
      console.error('Failed to add reminder:', error);
      throw error;
    }
  }

  async deleteReminder(id) {
    try {
      await ApiService.deleteReminder(id);
      this.reminders = this.reminders.filter(r => r.id !== id);
      // Save to localStorage
      localStorage.setItem('reminders', JSON.stringify(this.reminders));
      this.notifySubscribers();
    } catch (error) {
      console.error('Failed to delete reminder:', error);
      throw error;
    }
  }

  async deleteHealthLog(id) {
    try {
      await ApiService.deleteHealthLog(id);
      this.healthLogs = this.healthLogs.filter(log => log.id !== id);
      // Update localStorage after deletion
      localStorage.setItem('healthLogs', JSON.stringify(this.healthLogs));
      this.notifySubscribers();
    } catch (error) {
      console.error('Failed to delete health log:', error);
      // If API fails, still remove from local state
      this.healthLogs = this.healthLogs.filter(log => log.id !== id);
      // Update localStorage after deletion
      localStorage.setItem('healthLogs', JSON.stringify(this.healthLogs));
      this.notifySubscribers();
    }
  }

  async deleteHealthLog(id) {
    try {
      await ApiService.deleteHealthLog(id);
      this.healthLogs = this.healthLogs.filter(log => log.id !== id);
      // Save to localStorage
      localStorage.setItem('healthLogs', JSON.stringify(this.healthLogs));
      this.notifySubscribers();
    } catch (error) {
      console.error('Failed to delete health log:', error);
      // If API fails, still update local state
      this.healthLogs = this.healthLogs.filter(log => log.id !== id);
      // Save to localStorage
      localStorage.setItem('healthLogs', JSON.stringify(this.healthLogs));
      this.notifySubscribers();
    }
  }

  async clearAllHealthLogs() {
    try {
      await ApiService.clearAllHealthLogs();
      this.healthLogs = [];
      // Save to localStorage
      localStorage.setItem('healthLogs', JSON.stringify(this.healthLogs));
      this.notifySubscribers();
    } catch (error) {
      console.error('Failed to clear all health logs:', error);
      // If API fails, still clear local state
      this.healthLogs = [];
      // Save to localStorage
      localStorage.setItem('healthLogs', JSON.stringify(this.healthLogs));
      this.notifySubscribers();
    }
  }

  async processVoiceInput(text) {
    try {
      const intent = await ApiService.classifyIntent(text);
      
      if (intent === 'reminder') {
        const reminderMatch = text.match(/remind\s*me\s*to\s*(.+?)\s*at\s*([0-9]{1,2}(?::[0-9]{2})?\s*(?:a\.m\.|p\.m\.|am|pm)?|[01]?[0-9]|2[0-3]:[0-5][0-9])/i);
        if (reminderMatch) {
          const what = reminderMatch[1].trim();
          let when = reminderMatch[2].trim();
          
          // Ensure proper formatting for time with periods (8:00 p.m. -> 8:00 PM)
          when = when.replace(/a\.m\./i, 'AM').replace(/p\.m\./i, 'PM').toUpperCase();
          
          return await this.addReminder({ what, when });
        }
      } else if (intent === 'health_log') {
        // Extract health metrics
        const bpMatch = text.match(/blood\s*pressure.*?(\d{2,3}\s*\/\s*\d{2,3})/i) ||
                       text.match(/(\d{2,3})\s*over\s*(\d{2,3})/i);
        if (bpMatch) {
          const value = Array.isArray(bpMatch) ? 
            (bpMatch[2] ? `${bpMatch[1]}/${bpMatch[2]}` : bpMatch[1]) : 
            bpMatch[0];
          return await this.addHealthLog({ type: 'blood_pressure', value: value.replace(/\s/g, '') });
        }

        const sugarMatch = text.match(/(sugar|glucose).*?(\d{2,3}(?:\.\d{1,2})?)/i);
        if (sugarMatch) {
          return await this.addHealthLog({ type: 'sugar', value: sugarMatch[2] });
        }

        const weightMatch = text.match(/weight.*?(\d{2,3}(?:\.\d{1,2})?)/i);
        if (weightMatch) {
          return await this.addHealthLog({ type: 'weight', value: weightMatch[1] });
        }
      }

      throw new Error('Could not understand the command');
    } catch (error) {
      console.error('Failed to process voice input:', error);
      throw error;
    }
  }

  getHealthLogs(type = 'all') {
    if (type === 'all') return this.healthLogs;
    return this.healthLogs.filter(log => log.type === type);
  }

  getReminders() {
    return this.reminders;
  }

  async deleteReminder(id) {
    try {
      await ApiService.deleteReminder(id);
      this.reminders = this.reminders.filter(reminder => reminder.id !== id);
      // Save to localStorage
      localStorage.setItem('reminders', JSON.stringify(this.reminders));
      this.notifySubscribers();
    } catch (error) {
      console.error('Failed to delete reminder:', error);
      // If API fails, still update local state
      this.reminders = this.reminders.filter(reminder => reminder.id !== id);
      // Save to localStorage
      localStorage.setItem('reminders', JSON.stringify(this.reminders));
      this.notifySubscribers();
    }
  }

  async completeReminder(id) {
    try {
      const reminder = this.reminders.find(r => r.id === id);
      if (reminder) {
        reminder.completed = true;
        await ApiService.updateReminder(id, reminder);
        // Save to localStorage
        localStorage.setItem('reminders', JSON.stringify(this.reminders));
        this.notifySubscribers();
      }
    } catch (error) {
      console.error('Failed to complete reminder:', error);
      // If API fails, still update local state
      const reminder = this.reminders.find(r => r.id === id);
      if (reminder) {
        reminder.completed = true;
        // Save to localStorage
        localStorage.setItem('reminders', JSON.stringify(this.reminders));
        this.notifySubscribers();
      }
    }
  }

  // Force refresh data from API
  async refresh() {
    await this.loadData();
  }
}

// Create and export a shared instance
export const healthStore = new HealthStore();