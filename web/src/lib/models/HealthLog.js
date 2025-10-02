// Health Log Entry Model
export class HealthLogEntry {
  constructor(type, value, unit, date = new Date()) {
    this.type = type;          // e.g., 'blood_pressure', 'sugar', 'weight'
    this.value = value;        // e.g., '130/85', '120', '70.5'
    this.unit = unit;          // e.g., 'mmHg', 'mg/dL', 'kg'
    this.date = date;
    this.id = crypto.randomUUID();
  }

  static fromVoiceInput(text) {
    // Extract health metrics from voice input
    // This is a basic implementation that will need to be enhanced
    const metrics = {
      blood_pressure: /(\d+)\s*over\s*(\d+)/i,
      sugar: /sugar\s*(?:level)?\s*(?:was|is|of)?\s*(\d+)/i,
      weight: /weight\s*(?:was|is|of)?\s*(\d+\.?\d*)/i
    };

    for (const [type, pattern] of Object.entries(metrics)) {
      const match = text.match(pattern);
      if (match) {
        switch (type) {
          case 'blood_pressure':
            return new HealthLogEntry(
              'blood_pressure',
              `${match[1]}/${match[2]}`,
              'mmHg'
            );
          case 'sugar':
            return new HealthLogEntry(
              'sugar',
              match[1],
              'mg/dL'
            );
          case 'weight':
            return new HealthLogEntry(
              'weight',
              match[1],
              'kg'
            );
        }
      }
    }
    return null;
  }

  toSpeechResponse() {
    const responses = {
      blood_pressure: () => `I've logged your blood pressure as ${this.value}.`,
      sugar: () => `I've recorded your blood sugar level as ${this.value} ${this.unit}.`,
      weight: () => `I've noted your weight as ${this.value} ${this.unit}.`
    };

    return responses[this.type]?.() || `I've recorded your ${this.type} measurement.`;
  }
}