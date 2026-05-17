import OpenAI from 'openai'

export async function generateCallSummary(
  transcript: string,
  openaiKey?: string
): Promise<string> {
  const text = transcript.trim()
  if (!text) return ''

  const key = openaiKey || process.env.OPENAI_API_KEY
  if (!key) {
    const firstCustomer = text.match(/Customer:\s*(.+)/)?.[1]?.slice(0, 80)
    return firstCustomer
      ? `Customer discussed: ${firstCustomer}`
      : 'Call completed — no summary available without OpenAI key.'
  }

  try {
    const openai = new OpenAI({ apiKey: key })
    const res = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'Summarize this phone call in 1–2 short sentences. Include the main topic and outcome.',
        },
        { role: 'user', content: text },
      ],
      max_tokens: 100,
      temperature: 0.5,
    })
    return res.choices[0].message.content?.trim() || ''
  } catch (err) {
    console.error('Summary generation error:', err)
    return ''
  }
}
