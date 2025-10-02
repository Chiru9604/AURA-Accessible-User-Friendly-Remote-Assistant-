const API_BASE_URL = 'http://localhost:3000/api';

export class ApiService {
  static async transcribeAudio(audioBlob) {
    const formData = new FormData();
    formData.append('audio', audioBlob);

    const response = await fetch(`${API_BASE_URL}/voice/transcribe`, {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      throw new Error('Failed to transcribe audio');
    }

    const data = await response.json();
    return data.text;
  }

  static async classifyIntent(text) {
    const response = await fetch(`${API_BASE_URL}/classify-intent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ text })
    });

    if (!response.ok) {
      throw new Error('Failed to classify intent');
    }

    const data = await response.json();
    return data.intent;
  }

  static async getHealthLogs() {
    const response = await fetch(`${API_BASE_URL}/health-logs`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch health logs');
    }

    return response.json();
  }

  static async addHealthLog(log) {
    const response = await fetch(`${API_BASE_URL}/health-logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(log)
    });

    if (!response.ok) {
      throw new Error('Failed to add health log');
    }

    return response.json();
  }

  static async getReminders() {
    const response = await fetch(`${API_BASE_URL}/reminders`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch reminders');
    }

    return response.json();
  }

  static async addReminder(reminder) {
    const response = await fetch(`${API_BASE_URL}/reminders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(reminder)
    });

    if (!response.ok) {
      throw new Error('Failed to add reminder');
    }

    return response.json();
  }

  static async deleteReminder(id) {
    const response = await fetch(`${API_BASE_URL}/reminders/${id}`, {
      method: 'DELETE'
    });

    if (!response.ok && response.status !== 404) {
      throw new Error('Failed to delete reminder');
    }
  }

  static async deleteHealthLog(id) {
    const response = await fetch(`${API_BASE_URL}/health-logs/${id}`, {
      method: 'DELETE'
    });

    if (!response.ok && response.status !== 404) {
      throw new Error('Failed to delete health log');
    }
  }

  static async clearAllHealthLogs() {
    const response = await fetch(`${API_BASE_URL}/health-logs`, {
      method: 'DELETE'
    });

    if (!response.ok) {
      throw new Error('Failed to clear all health logs');
    }
  }

  static async updateReminder(id, reminder) {
    const response = await fetch(`${API_BASE_URL}/reminders/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(reminder)
    });

    if (!response.ok) {
      throw new Error('Failed to update reminder');
    }

    return await response.json();
  }
}