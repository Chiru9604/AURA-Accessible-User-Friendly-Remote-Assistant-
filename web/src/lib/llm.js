// Simple browser-side helpers to call Groq or Gemini chat APIs.
// Note: Using API keys in the browser can expose them. Prefer server-side proxies for production.

export async function sendGroqChat({ apiKey, model = 'llama-3.1-8b-instant', messages }) {
  if (!apiKey) throw new Error('Groq API key is missing')
  const url = 'https://api.groq.com/openai/v1/chat/completions'
  const body = {
    model,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
    temperature: 0.6,
    stream: false,
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`Groq error ${res.status}: ${errText}`)
  }
  const data = await res.json()
  const msg = data?.choices?.[0]?.message?.content || ''
  return msg
}

export async function sendGeminiChat({ apiKey, model = 'gemini-1.5-flash', messages }) {
  if (!apiKey) throw new Error('Gemini API key is missing')
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
  // Convert OpenAI-style messages to Gemini contents. We'll send a compact history.
  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }))
  const body = { contents }
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`Gemini error ${res.status}: ${errText}`)
  }
  const data = await res.json()
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || ''
  return text
}