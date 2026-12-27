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

## SNS用画像（2026-12-19 追加）

- `node tools/sns/build-sns.mjs <出力フォルダ> [icon|header|<コード>]` で、アイコン（1080×1080）、Xヘッダー（1500×500）、インスタのフィード画像 `feed_<コード>.jpg`（1080×1350）を作る。
- 出力先はリポジトリの外（例：~/Documents/Claude/rpg-share-work/sns）。広報素材はGoogleドライブ「00_AI作業ハブ/02_案件/RPGパートナー診断_広報」に置いてある。

## 相性の入口・途中再開・相性画像（2026-12-24 追加）

- `js/extra.js`: 〇〇あるある・同点のときの二択・レア度の人数。`js/pair.js`: 結果のいちばん上、友達との相性、相性の画像（端末の中で canvas に描く）。
- シェアのリンクは `/r/<コード>/?f=1` → `/?friend=<コード>`（友達との相性の入口）。`?f=1` なしは `/?type=<コード>`（タイプ紹介。X の投稿はこっち）。
- 質問は「8つの性質から1問ずつ」の8問セット×7。24問で中間発表、16問から仮の結果を見られる。途中経過は端末の `fantasy_progress` に30日残る。
- 点数は性質ごとの平均×7。同点の軸だけ二択で決める（前は同点だと勇者側に寄っていた）。
- 相性は `js/pairs.js` にまとめてある（2026-12-27）。判定（SS〜D）は手で書かず、`logic.html` の4つの法則（役割4・リズム2.5・歩幅2.2・刺激1）から計算する。全タイプが SS1・S3・A4・B4・C3・D1。`best` / `worst` も計算で付く。文章は136組を1行ずつ。両方に見せる「様子」と、タイプごとの「ヒント」に分ける。
- X に出した相性名（ハルマゲドン・補導員と不良生徒・不良債権・ロック歌手と警察官）は変えない。
- 2026-12-27 に質問15問を差し替えた（誰でも「はい」になる質問と、別の性質が混ざる質問）。番号と性質の割り当ては同じ。レア度の集計は、これより前の回答も混ざることに注意。
- 文章は相手の性別を決めつけない（「彼」「俺」を使わない）。
- レア度は300人分貯まるまで画面に出ない。更新は `node tools/rarity/build.mjs <CSV>`（元はスプレッドシート「結婚ファンタジー診断_DB」）。
- 回答データの送信は本番のサイトからだけ。受け取り側は「結婚ファンタジー診断_DB」に付いている Apps Script。Google の許可が切れて 2026-03-01 から止まっていたのを、2026-12-27 に許可し直して復旧した。また「アクセスが拒否されました」（403）を返したら、Apps Script で doPost を「実行」して許可し直す（公開設定は元から「全員」）。壊れた JSON を送ると、何も書き込まずに動いているか確かめられる。
