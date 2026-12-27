// 回答データのCSVから、レア度（全体の◯%）の元になる人数を js/extra.js に書き込む。
//
// 使い方:
//   1. Googleスプレッドシート「結婚ファンタジー診断_DB」を CSV でダウンロードする
//   2. node tools/rarity/build.mjs <CSVファイル>
//
// 動作テストらしい行（合計点が60未満、または8項目が全部同じ点数）は数えない。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const csv = process.argv[2];
if (!csv) { console.error("CSVファイルを指定してください"); process.exit(1); }

const rows = fs.readFileSync(csv, "utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/).slice(1).map((l) => l.split(",").map((c) => c.replace(/^"|"$/g, "")));
const counts = {};
let total = 0;
for (const r of rows) {
  const s = r.slice(2, 10).map(Number);
  if (!/^[OC][PF][DS][AN]$/.test(r[1]) || s.reduce((a, b) => a + b, 0) < 60 || new Set(s).size === 1) continue;
  counts[r[1]] = (counts[r[1]] || 0) + 1;
  total++;
}
const file = path.join(ROOT, "js/extra.js");
const src = fs.readFileSync(file, "utf8");
const data = { updated: new Date().toISOString().slice(0, 10), minTotal: 300, total, counts };
fs.writeFileSync(file, src.replace(/const rarityData = .*;/, () => `const rarityData = ${JSON.stringify(data)};`));
console.log(`${total}人分を書き込みました（読み飛ばし ${rows.length - total}行）`, counts);
