// Reminder Model
export class Reminder {
  constructor(task, time, date = new Date()) {
    this.task = task;
    this.time = time;          // Expected format: "HH:MM" (24-hour)
    this.date = date;          // Date object
    this.completed = false;
    this.id = crypto.randomUUID();
  }

  static fromVoiceInput(text) {
    // Extract reminder details from voice input
    const reminderPattern = /remind\s+(?:me\s+)?(?:to\s+)?(.+?)(?:\s+at\s+)(\d{1,2}(?::\d{2})?\s*[AaPp][Mm])/i;
    const match = text.match(reminderPattern);

    if (match) {
      const [, task, timeStr] = match;
      // Convert 12-hour format to 24-hour format
      const time = new Date(`2000/01/01 ${timeStr}`).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });

      return new Reminder(task.trim(), time);
    }
    return null;
  }

  toSpeechResponse() {
    // Convert 24-hour time back to 12-hour format for speech
    const timeStr = new Date(`2000/01/01 ${this.time}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });

    return `Reminder set for ${timeStr} to ${this.task}.`;
  }

  isScheduledFor(dateTime) {
    const reminderTime = new Date(this.date);
    const [hours, minutes] = this.time.split(':');
    reminderTime.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0, 0);
    
    return dateTime.getTime() === reminderTime.getTime();
  }
}