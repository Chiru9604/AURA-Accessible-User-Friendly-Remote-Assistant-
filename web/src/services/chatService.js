export class ChatService {
  static API_URL = 'http://localhost:3000/api/chat';

  static async sendMessage(messages) {
    try {
      const response = await fetch(this.API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messages }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to get response from AI');
      }

      return await response.json();
    } catch (error) {
      console.error('Error in chat service:', error);
      throw error;
    }
  }
}