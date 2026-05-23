import { useState, type FormEvent } from 'react'
import { ask, type AskResponse, type Mode } from './api'

const MODES: { value: Mode; label: string }[] = [
  { value: 'campus', label: '大学案内' },
  { value: 'lab', label: '研究室案内' },
  { value: 'disaster', label: '防災案内' },
]

export default function App() {
  const [mode, setMode] = useState<Mode>('campus')
  const [question, setQuestion] = useState('')
  const [response, setResponse] = useState<AskResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!question.trim() || loading) return

    setLoading(true)
    setError(null)
    setResponse(null)
    try {
      const data = await ask(question.trim(), mode)
      setResponse(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-full bg-slate-50 text-slate-900">
      <header className="bg-slate-900 text-white px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold">TDU Campus & Disaster Guide AI</h1>
          <div className="flex items-center gap-2 text-sm">
            <span className="inline-block w-2 h-2 rounded-full bg-green-400" />
            <span>オフライン動作中</span>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8">
        <p className="text-sm text-slate-600 mb-6">
          Raspberry Pi 5 + LLM8850 上で完全オフライン動作 / クラウド送信なし
        </p>

        <div className="mb-6 flex gap-2">
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setMode(m.value)}
              className={
                'px-4 py-2 rounded-md text-sm font-medium transition ' +
                (mode === m.value
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100')
              }
            >
              {m.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mb-6">
          <label htmlFor="question" className="block text-sm font-medium mb-2">
            質問
          </label>
          <textarea
            id="question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={3}
            placeholder="例: 地震が起きたらどこに避難すればいいですか？"
            className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-500"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="mt-3 px-6 py-2 bg-slate-900 text-white rounded-md font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? '考え中…' : '送信'}
          </button>
        </form>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md text-red-800 text-sm">
            <p className="font-semibold mb-1">エラー</p>
            <p>{error}</p>
          </div>
        )}

        {response && (
          <section className="bg-white border border-slate-200 rounded-md p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-2">
              回答
            </h2>
            <p className="whitespace-pre-wrap leading-relaxed">{response.answer}</p>

            <div className="mt-5 pt-4 border-t border-slate-200">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                参照資料
              </h3>
              {response.sources.length === 0 ? (
                <p className="text-sm text-slate-400">
                  （RAG 未実装。Step 4 で参照資料が表示されます）
                </p>
              ) : (
                <ul className="text-sm space-y-1">
                  {response.sources.map((s) => (
                    <li key={s} className="text-slate-700">
                      📄 {s}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}
      </main>

      <footer className="max-w-3xl mx-auto px-6 py-6 text-xs text-slate-500">
        Tokyo Denki University — Offline Campus & Disaster Guide AI
      </footer>
    </div>
  )
}
