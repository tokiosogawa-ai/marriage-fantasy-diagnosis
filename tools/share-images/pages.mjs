// タイプごとのシェア用ページ r/<タイプコード>/index.html を作る。
// X や LINE はリンク先の HTML に書かれた og:image を読んでプレビューを出す（JS で後から変えた分は読まない）。
// なのでタイプごとに静的ページを置き、そこにそのタイプのシェア画像を指定して、
// 人が開いたときはすぐ診断結果画面（/?type=コード）へ移動させる。
// ?f=1 が付いていたら（結果画面のシェアボタンから送られたリンク）、友達との相性の入口（/?friend=コード）へ移動させる。
//
// 使い方:  node tools/share-images/pages.mjs
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SITE = "https://rpgpartner.vercel.app";

const src = fs.readFileSync(path.join(ROOT, "js/data.js"), "utf8");
const ctx = {};
vm.runInNewContext(src + ";this.__out={typesData};", ctx);
const { typesData } = ctx.__out;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

let n = 0;
for (const [code, d] of Object.entries(typesData)) {
  const img = `${SITE}/assets/images/share/og_${code}.jpg`;
  if (!fs.existsSync(path.join(ROOT, `assets/images/share/og_${code}.jpg`))) {
    console.warn(`× ${code}: og_${code}.jpg が無いので飛ばしました（先に build.mjs を実行）`);
    continue;
  }
  const title = `わたしの恋愛ジョブは「${d.name}」でした｜RPG風パートナー診断`;
  const desc = `${d.catch}（${code}）。あなたは16職業のどれ？ 運命のパートナーや攻略法もわかる無料のRPG風診断。`;
  const url = `${SITE}/r/${code}/`;
  const dest = `/?type=${code}`;
  const html = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:site_name" content="RPG風パートナー診断">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${img}">
<link rel="canonical" href="${url}">
<script>location.replace(/[?&]f=1/.test(location.search) ? ${JSON.stringify(`/?friend=${code}`)} : ${JSON.stringify(dest)});</script>
<noscript><meta http-equiv="refresh" content="0; url=${dest}"></noscript>
</head>
<body style="background:#14161e;color:#fff;font-family:sans-serif;text-align:center;padding-top:30vh">
<p><a href="${dest}" style="color:#ffa502">「${esc(d.name)}」の診断結果を見る ▶︎</a></p>
</body>
</html>
`;
  const dir = path.join(ROOT, "r", code);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html);
  n++;
}
console.log(`${n} ページ書き出しました → r/<タイプコード>/index.html`);
