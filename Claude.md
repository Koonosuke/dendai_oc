1. システム全体の技術構成図

まず、最終的に作るシステムはこれです。

この図で伝えたいことは、

来場者の質問に対して、ラズパイ内の資料を検索し、その検索結果をSLMに渡して回答を生成する

ということです。

2. ラズパイ内部構成図

技術的には、ラズパイの中に全部入ります。

この図は、発表資料やREADMEに載せるとかなり良いです。

3. オフラインで動く理由の構成図

「なぜインターネットなしで動くのか」を説明する図です。

説明文はこれでOKです。

通常のAIはクラウド上のLLMにアクセスするためインターネットが必要です。
一方、本システムでは資料・検索DB・Embeddingモデル・SLM・Webアプリをすべてラズパイ内に配置するため、インターネットに接続しなくても質問応答が可能です。

4. 最初のMVP構成

いきなり全部作らず、まずはこれを目指すのが良いです。

最初はChromaなしでもOKです。

まずは、

Markdown資料を読み込んで、質問に関係ありそうな文章をSLMに渡す

ところまで作ります。

5. 開発ステップと目標
   Step 0：テーマ確定
   目標

作るものを明確にする。

ラズパイ5 + LLM8850を用いた
オフライン大学案内・防災避難支援AI
成果物
READMEの概要
技術構成図
デモシナリオ
Step 1：資料を作る
目標

AIに答えさせるための元データを作る。

作るファイル
docs/
├── university.md
├── graduate_school.md
├── lab_info.md
├── open_campus.md
├── evacuation_place.md
├── earthquake_guide.md
├── fire_guide.md
└── flood_guide.md
成果物

来場者が聞きそうな質問に答えられる資料。

例：

東京電機大学では何を学べますか？
この研究室では何をしていますか？
地震が起きたらどこに避難しますか？
火災が起きたらどうすればいいですか？
Step 2：SLM単体を動かす
目標

ラズパイ上でSLMが動くことを確認する。

確認内容
日本語で質問できる
日本語で回答できる
応答速度を測る
オフラインでも動く
成果物
SLM起動コマンド
動作ログ
使うモデル名
応答速度メモ

ここで重要なのは、完璧な回答品質を求めないことです。
RAGで資料を与えることで、回答精度を補います。

Step 3：FastAPIで質問APIを作る
目標

Webアプリから質問を送れるようにする。

API例
POST /ask

リクエスト：

{
"mode": "disaster",
"question": "地震が起きたらどこに避難すればいいですか？"
}

レスポンス：

{
"answer": "東京千住キャンパスでは、一時避難場所としてキャンパスプラザが設定されています。",
"sources": ["evacuation_place.md"],
"offline": true
}
成果物
FastAPIが起動する
curlで質問できる
JSONで回答が返る
Step 4：簡易RAGを作る
目標

Markdown資料から関連情報を取り出して、SLMに渡す。

最初はベクトル検索ではなく、キーワード検索でも良いです。

成果物
質問に応じてdocs/から関連文章を取得できる
取得した文章をSLMに渡せる
資料に基づいた回答が返る
Step 5：Chromaで本格RAG化
目標

意味の近さで資料検索できるようにする。

成果物
Chroma DBが作成される
質問に近い資料を検索できる
出典を表示できる
Step 6：Web UIを作る
目標

来場者が操作できる画面を作る。

画面機能
質問入力欄
回答表示欄
モード切替

- 大学案内
- 研究室案内
- 防災案内
  出典表示
  オフライン動作表示
  画面イメージ
  TDU Campus & Disaster Guide AI

✅ オフライン動作中
✅ Raspberry Pi 5 + LLM8850で推論
✅ クラウド送信なし

[大学案内] [研究室案内] [防災案内]

質問：
地震が起きたらどこに避難すればいいですか？

回答：
東京千住キャンパスでは、一時避難場所としてキャンパスプラザが設定されています。

参照資料：
evacuation_place.md
Step 7：ラズパイにデプロイ
目標

ラズパイ上でアプリを常時起動できるようにする。

実行方式
uvicorn app.main:app --host 0.0.0.0 --port 8000
systemd化
ラズパイ起動
↓
FastAPI自動起動
↓
ブラウザからアクセス可能
成果物
http://localhost:8000 でアクセスできる
ラズパイ再起動後も自動起動する
展示で使える
Step 8：オフライン検証
目標

本当にインターネットなしで動くことを確認する。

確認項目
Wi-Fiを切っても動く
外部APIキーを使っていない
モデルがローカルにある
Chroma DBがローカルにある
資料がローカルにある
FastAPIがラズパイ上で起動している
成果物
オフライン動作確認済み
展示用チェックリスト6. 最終的な目標
展示での目標

来場者にこう伝えられる状態を目指します。

このAIは、ラズパイの中に大学・研究室・防災資料と小型AIを入れておき、インターネットなしで質問に答えられます。

技術的な目標
Raspberry Pi 5 + LLM8850
FastAPI
Web UI
Markdown資料
Chroma
Embeddingモデル
SLM
systemd自動起動
オフライン動作
研究・展望としての目標
通常時はAWS BedrockなどのクラウドLLMと連携
災害時・通信断時はローカルSLMに切り替え
質問内容や通信状態に応じたエッジ・クラウド協調型AIへ拡張7. READMEに書くならこの構成

# TDU Offline Campus & Disaster Guide AI

## 概要

Raspberry Pi 5 と LLM8850 を用いて、インターネットに接続しなくても動作する大学案内・防災避難支援AIを構築する。

## 目的

- オープンキャンパスで来場者に大学・研究室情報を案内する
- 災害時に学内の避難場所や行動手順を案内する
- 通信障害時でも最低限の情報支援を継続する

## 技術構成

- Raspberry Pi 5
- LLM8850
- FastAPI
- Chroma
- Markdown documents
- Local Embedding Model
- Small Language Model

## 疑問点

- FastAPIからLLM-8850をどう呼ぶか

## 今後の展望

- AWS Bedrockとの連携
- エッジLLMとクラウドLLMの動的切り替え
- 多言語対応
- 質問ログ分析

<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan
<!-- SPECKIT END -->
