# RPG風パートナー診断

恋愛・結婚の相性診断サイト。16種類のファンタジー職業（勇者・賢者・盗賊など）で恋愛タイプを判定し、相性の良いパートナータイプを出す。

- 公開URL: https://rpgpartner.vercel.app/
- GitHub: tokiosogawa-ai/marriage-fantasy-diagnosis（main ブランチ）
- デプロイ: Vercel プロジェクト `rpg.partner`（チーム tokios-projects-9a16d02e、アカウント tokiosogawa-5190）。
  GitHub 連携あり・本番ブランチ main → main に push すると自動で本番デプロイされる。
  現在の本番は 2025-12-15 のデプロイ（最終コミットと一致）。
- Vercel CLI: `~/.npm-global/bin/vercel`（PATH 未設定なのでフルパスで呼ぶ）。2026-12-13 ログイン済み。
- 注意: Vercel の Output Directory は「public があれば public、無ければ .」設定。
  public/ には画像しか無いが、本番はルートの index.html が出ているので現状は問題なし。public/ を触るときは要確認。

## 構成
- ビルド不要の素の HTML/CSS/JS
- `index.html`: LP と診断画面
- `logic.html`: 診断ロジックの説明ページ
- `js/data.js`: 質問・タイプ・相性データ／`js/script.js`: 画面の動き
- `css/style.css`
- 画像: `images/`、`assets/images/`、`public/assets/`（同じ画像が重複して置かれている）
- `package.json` の依存は `@vercel/analytics` だけ。`node_modules` が誤って git に入っている（59ファイル）

## シェア画像（2026-12 追加）
- `assets/images/share/og_<コード>.jpg`（1200x630、リンクのプレビュー用）と `story_<コード>.jpg`（1080x1920、保存ボタン用）
- 元の絵は `tools/share-images/art/<コード>.jpg`（Gemini で背景＋キャラを参考に生成、文字なし）。位置調整は `art.json`
- 画像を作る: `node tools/share-images/build.mjs [コード...]`（ヘッドレス Chrome で HTML を撮影）
- シェア用ページを作る: `node tools/share-images/pages.mjs` → `r/<コード>/index.html`
  （タイプ別の og:image を持ち、開くと `/?type=コード` へ移動。X・LINE・コピーのシェアURLはここを指す）
- 結果画面の「結果画像を保存する」ボタン → `saveResultImage()`（スマホは共有シート、PCはダウンロード）

## 4つの軸
こだわり vs 協調／ルール vs 自由／リード vs サポート／野心 vs 安定

## 経緯
- 2025-11-22〜23: Gemini CLI で `~/project/partner-mbti` に試作。企画書・要件定義・質問・相性表は
  `~/project/partner-mbti/01_MBTIもどき結婚相性診断/` にある
- 2025-11-29〜12-15: このリポジトリで本実装。多くは GitHub の Web 画面からファイルをアップロードしていた
- 2026-12-13: Claude Code に引き継ぎ

## 作業ルール
- main に push すると本番に反映される可能性が高い。push 前に必ず本人に確認する
- 確認はブラウザで index.html を直接開くか、`npx serve .` などで
