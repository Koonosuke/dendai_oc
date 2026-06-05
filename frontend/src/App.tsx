import { useState, useRef, type FormEvent } from 'react'
import { askStream, type Mode } from './api'

const MODES: { value: Mode; label: string; delivery: '一括' | 'ストリーミング'; color: string }[] = [
  { value: 'campus',   label: '大学案内',   delivery: 'ストリーミング', color: 'blue' },
  { value: 'lab',      label: '研究室案内', delivery: 'ストリーミング', color: 'blue' },
  { value: 'disaster', label: '防災案内',   delivery: '一括',           color: 'red'  },
]

const DELIVERY_BADGE: Record<string, string> = {
  'ストリーミング': 'bg-blue-100 text-blue-700',
  '一括':           'bg-orange-100 text-orange-700',
}

export default function App() {
  const [mode, setMode] = useState<Mode>('campus')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const currentMode = MODES.find((m) => m.value === mode)!

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!question.trim() || loading) return

    // 前の生成があれば中断
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLoading(true)
    setError(null)
    setAnswer('')

    try {
      await askStream(
        question.trim(),
        mode,
        (delta) => setAnswer((prev) => prev + delta),
        controller.signal,
      )
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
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
        <p className="text-sm text-slate-500 mb-6">
          Raspberry Pi 5 + LLM8850 上で完全オフライン動作 / クラウド送信なし
        </p>

        {/* モード切替 */}
        <div className="mb-6">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">モード</p>
          <div className="flex gap-2 flex-wrap">
            {MODES.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setMode(m.value)}
                className={
                  'flex flex-col items-start px-4 py-2 rounded-md border transition ' +
                  (mode === m.value
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100')
                }
              >
                <span className="font-medium text-sm">{m.label}</span>
                <span
                  className={
                    'text-xs px-1.5 py-0.5 rounded mt-1 ' +
                    (mode === m.value
                      ? 'bg-white/20 text-white'
                      : DELIVERY_BADGE[m.delivery])
                  }
                >
                  {m.delivery}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-400">
            {currentMode.delivery === 'ストリーミング'
              ? '回答が生成されるたびにリアルタイムで表示されます'
              : '防災案内は完全な文章が揃ってから一括表示されます'}
          </p>
        </div>

        {/* 質問フォーム */}
        <form onSubmit={handleSubmit} className="mb-6">
          <label htmlFor="question" className="block text-sm font-medium mb-2">
            質問
          </label>
          <textarea
            id="question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={3}
            placeholder={
              mode === 'disaster'
                ? '例: 地震が起きたらどこに避難すればいいですか？'
                : mode === 'lab'
                ? '例: この研究室ではどのような研究をしていますか？'
                : '例: 東京電機大学ではどのようなことが学べますか？'
            }
            className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-500"
            disabled={loading}
          />
          <div className="mt-3 flex gap-3 items-center">
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="px-6 py-2 bg-slate-900 text-white rounded-md font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? '生成中…' : '送信'}
            </button>
            {loading && (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="px-4 py-2 text-sm text-slate-600 border border-slate-300 rounded-md hover:bg-slate-100"
              >
                中断
              </button>
            )}
          </div>
        </form>

        {/* エラー */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md text-red-800 text-sm">
            <p className="font-semibold mb-1">エラー</p>
            <p>{error}</p>
          </div>
        )}

        {/* 回答 */}
        {(answer || loading) && (
          <section className="bg-white border border-slate-200 rounded-md p-5 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">
                回答
              </h2>
              <span className={
                'text-xs px-2 py-0.5 rounded ' + DELIVERY_BADGE[currentMode.delivery]
              }>
                {currentMode.delivery}
              </span>
            </div>
            <p className="whitespace-pre-wrap leading-relaxed">
              {answer}
              {/* ストリーミング中のカーソル */}
              {loading && currentMode.delivery === 'ストリーミング' && (
                <span className="inline-block w-0.5 h-4 bg-slate-600 ml-0.5 animate-pulse" />
              )}
            </p>

            <div className="mt-5 pt-4 border-t border-slate-200">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                参照資料
              </h3>
              <p className="text-sm text-slate-400">
                （RAG 未実装 — Step 4 で参照資料が表示されます）
              </p>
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
