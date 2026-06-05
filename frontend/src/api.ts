export type Mode = 'campus' | 'lab' | 'disaster'

export interface AskResponse {
  answer: string
  sources: string[]
  offline: boolean
}

export async function ask(question: string, mode: Mode | null): Promise<AskResponse> {
  const res = await fetch('/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, mode }),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`API error ${res.status}: ${text}`)
  }
  return res.json()
}

export async function askStream(
  question: string,
  mode: Mode | null,
  onDelta: (delta: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch('/ask/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, mode }),
    signal,
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`API error ${res.status}: ${text}`)
  }
  if (!res.body) throw new Error('No response body')

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      // SSE は "\n\n" でイベントを区切る
      const events = buffer.split('\n\n')
      buffer = events.pop() ?? ''

      for (const ev of events) {
        if (!ev.startsWith('data: ')) continue
        try {
          const parsed = JSON.parse(ev.slice(6))
          if (parsed.error) throw new Error(parsed.error)
          if (parsed.done) return
          if (parsed.delta) onDelta(parsed.delta)
        } catch (e) {
          if (e instanceof Error && e.message) throw e
        }
      }
    }
  } finally {
    reader.releaseLock()
  }
}
