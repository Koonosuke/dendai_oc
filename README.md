# TDU Offline Campus & Disaster Guide AI

Raspberry Pi 5 + LLM8850 上で動作する、**完全オフライン**の大学案内・防災避難支援 AI。
東京電機大学 オープンキャンパス向けに、来場者の質問に小型言語モデル (Qwen3-1.7B) と RAG で回答します。

> **なぜオフラインなのか？**
> 災害時の通信途絶でも動作させるため。クラウド LLM への通信に依存せず、全資料・モデル・検索インデックスを Raspberry Pi 内部に持ちます。

## 現在の進捗

- [x] Step 0: テーマ確定
- [x] Step 1: 資料コーパス作成 (`docs/`)
- [x] Step 2: SLM 単体動作確認 (Qwen3-1.7B on LLM8850)
- [x] Step 3: FastAPI `/ask` 最小実装
- [ ] Step 4: 簡易キーワード RAG
- [ ] Step 5: Chroma による本格 RAG 化
- [ ] Step 6: Web UI 構築
- [ ] Step 7: systemd でラズパイ自動起動
- [ ] Step 8: オフライン動作検証

## アーキテクチャ

```
[ Browser ]
    │  HTTP
    ▼
[ FastAPI :8000 ]    ← backend/app/
    │  HTTP (OpenAI-compatible)
    ▼
[ axllm serve :8001 ]
    │
    ▼
[ Qwen3-1.7B ] → [ LLM8850 (NPU on Pi) ]
```

`axllm` が OpenAI 互換 API を提供しているため、FastAPI からは標準的な HTTP リクエストで叩けます。
RAG 導入後は FastAPI 内で Chroma によるベクトル検索を行い、関連資料を抽出してから SLM に渡します。

## 技術スタック

| レイヤ | 採用技術 |
|---|---|
| ハードウェア | Raspberry Pi 5 + LLM8850 (AXERA AI accelerator) |
| LLM | Qwen3-1.7B |
| LLM サーバ | [axllm](https://github.com/AXERA-TECH/ax-llm) (AXERA-TECH) |
| API | FastAPI (Python) |
| 資料コーパス | Markdown ファイル (`docs/`) |
| RAG (予定) | Chroma + Embedding model |
| フロント (予定) | React + Vite (開発機ビルド → 静的配信) |

## クイックスタート (Raspberry Pi 上で)

### 前提

- Raspberry Pi 5 + LLM8850 のセットアップが完了している
- `~/Qwen3-1.7B/` にモデルファイルが配置されている
- `axllm` CLI がインストールされている（[ax-llm リポジトリ](https://github.com/AXERA-TECH/ax-llm) を参照）

### 手順

```bash
# 1. clone
git clone https://github.com/Koonosuke/dendai_oc.git
cd dendai_oc

# 2. Python 仮想環境
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# 3. axllm を起動 (別ターミナル、もしくは末尾に & を付ける)
axllm serve ~/Qwen3-1.7B/ --port 8001

# 4. FastAPI を起動
uvicorn app.main:app --host 0.0.0.0 --port 8000

# 5. 動作確認
curl http://localhost:8000/health
curl -X POST http://localhost:8000/ask \
  -H "Content-Type: application/json" \
  -d '{"question":"地震が起きたらどこに避難すればいいですか?","mode":"disaster"}'
```

正常なら以下のような JSON が返ります。

```json
{
  "answer": "東京千住キャンパスでは、一時避難場所として...",
  "sources": [],
  "offline": true
}
```

> `sources` は Step 4 (RAG) 実装後に埋まります。

## ディレクトリ構成

```
.
├── backend/                    # FastAPI バックエンド
│   ├── requirements.txt
│   └── app/
│       ├── llm.py              # axllm 呼び出しを 1 関数に閉じ込め
│       └── main.py             # /health, /ask
├── docs/                       # RAG 用 Markdown 資料 (8 ファイル)
│   ├── university.md
│   ├── graduate_school.md
│   ├── lab_info.md
│   ├── open_campus.md
│   ├── evacuation_place.md
│   ├── earthquake_guide.md
│   ├── fire_guide.md
│   ├── flood_guide.md
│   └── Raspi_llm.md            # LLM8850 セットアップ手順 (社内向け)
├── .specify/                   # Spec Kit (仕様駆動開発フレームワーク)
│   └── memory/
│       └── constitution.md     # プロジェクト憲法
├── .claude/                    # Claude Code 用スキル
├── Claude.md                   # プロジェクト方針詳細 (Claude 向け)
└── README.md                   # このファイル
```

## 設計原則 (抜粋)

詳細は [`.specify/memory/constitution.md`](.specify/memory/constitution.md) を参照。

1. **オフラインファースト (NON-NEGOTIABLE)** — リクエスト経路に通信を入れない
2. **ソース根拠ベース** — Markdown 資料を引用して回答する
3. **エッジリソース規律** — Pi 5 のリソース内に収める、実機計測必須
4. **段階的 MVP** — Step ごとに動くものを残す
5. **透明性** — UI に出典・モード・オフライン状態を表示

## 今後の展望

- 通常時はクラウド LLM (AWS Bedrock 等) と連携、災害時はローカル SLM に切り替えるハイブリッド構成
- 多言語対応（来場者の母語に合わせて回答）
- 質問ログ収集（プライバシー考慮）と回答品質の改善

## ライセンス

未定（学内利用前提のため、暫定的に All rights reserved）。
