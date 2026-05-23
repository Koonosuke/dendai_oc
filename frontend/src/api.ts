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
