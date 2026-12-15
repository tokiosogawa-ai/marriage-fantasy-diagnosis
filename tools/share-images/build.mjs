// シェア画像の合成ツール
//
// 使い方（リポジトリのルートで）:
//   node tools/share-images/build.mjs          … 16タイプ全部
//   node tools/share-images/build.mjs OPDA     … 指定したタイプだけ
//
// 入力:  tools/share-images/art/<タイプコード>.jpg（Geminiで作った絵。文字なし）
//        無いタイプは assets/images の bg_ と chara_ を重ねて代わりに使う
//        tools/share-images/art.json（左右反転・切り抜き位置の調整）
//        js/data.js（タイプ名・キャッチコピー・グループ色）
// 出力:  assets/images/share/og_<コード>.jpg     1200×630（X・LINEのリンクプレビュー用）
//        assets/images/share/story_<コード>.jpg  1080×1920（インスタのストーリー用）

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const TOOL = path.join(ROOT, "tools/share-images");
const OUT = path.join(ROOT, "assets/images/share");
const IMG = path.join(ROOT, "assets/images");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SITE = "rpgpartner.vercel.app";

// data.js を読み込む（ブラウザ用の const 宣言なので vm で評価して取り出す）
const ctx = {};
vm.runInNewContext(
  fs.readFileSync(path.join(ROOT, "js/data.js"), "utf8") +
    "\n;this.__out = { typesData, grandClasses };",
  ctx
);
const { typesData, grandClasses } = ctx.__out;
const artConf = JSON.parse(fs.readFileSync(path.join(TOOL, "art.json"), "utf8"));

const esc = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const fileUrl = (p) => pathToFileURL(p).href;

const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@500;700;900&family=Kiwi+Maru:wght@500&display=block" rel="stylesheet">`;

// 絵の部分（Geminiの絵 or 既存の背景＋キャラ）
function artLayer(code, data, mode) {
  const conf = artConf[code] || {};
  const artPath = path.join(TOOL, "art", `${code}.jpg`);
  const fx = mode === "story" ? conf.storyFocusX ?? conf.focusX ?? 50 : conf.focusX ?? 50;
  const fy = conf.focusY ?? 50;
  const flip = conf.flip ? "transform:scaleX(-1);" : "";
  // 反転したときは切り抜き位置も反転させる
  const posX = conf.flip ? 100 - fx : fx;
  if (fs.existsSync(artPath)) {
    return `<img class="art" src="${fileUrl(artPath)}" style="object-position:${posX}% ${fy}%;${flip}">`;
  }
  const bg = data.bgImage ? fileUrl(path.join(IMG, data.bgImage)) : "";
  const ch = data.imageFile ? fileUrl(path.join(IMG, data.imageFile)) : "";
  return `<img class="art" src="${bg}" style="object-position:50% 50%">
  ${ch ? `<img class="chara chara-${mode}" src="${ch}">` : ""}`;
}

function html(code, mode) {
  const d = typesData[code];
  const g = grandClasses[code.substring(2, 4)];
  const gName = g.name.replace(/^\S+\s/, ""); // 絵文字を外す 例: "Brave (牽引者)"
  const W = mode === "og" ? 1200 : 1080;
  const H = mode === "og" ? 630 : 1920;

  const common = `
  *{margin:0;padding:0;box-sizing:border-box}
  html,body{width:${W}px;height:${H}px;overflow:hidden}
  body{font-family:'Zen Maru Gothic',sans-serif;color:#fff;position:relative;background:#2d3436}
  .art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .label{font-weight:700;letter-spacing:.08em;opacity:.95}
  .name{font-weight:900;line-height:1.05;white-space:nowrap;text-shadow:0 4px 18px rgba(0,0,0,.45)}
  .code{font-family:'Kiwi Maru',serif;letter-spacing:.2em;opacity:.9}
  .catch{font-weight:700;line-height:1.4;text-shadow:0 2px 10px rgba(0,0,0,.5)}
  .badge{display:inline-block;background:${g.color};color:#fff;font-weight:900;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.25)}
  .url{font-family:'Kiwi Maru',serif;opacity:.9;letter-spacing:.04em}
  .chara{position:absolute;image-rendering:pixelated}`;

  if (mode === "og") {
    return `<!DOCTYPE html><html><head><meta charset="utf-8">${FONTS}<style>${common}
    .shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(20,22,30,.86) 0%,rgba(20,22,30,.7) 38%,rgba(20,22,30,0) 62%)}
    .bar{position:absolute;left:0;top:0;bottom:0;width:14px;background:${g.color}}
    .text{position:absolute;left:64px;top:0;bottom:0;width:560px;display:flex;flex-direction:column;justify-content:center;gap:18px}
    .label{font-size:24px;opacity:.85}.pre{font-size:28px;font-weight:700;margin-bottom:6px}.name{font-size:112px}.code{font-size:30px}
    .catch{font-size:34px}.badge{font-size:24px;padding:8px 22px;align-self:flex-start}
    .url{position:absolute;left:64px;bottom:30px;font-size:22px}
    .chara-og{height:88%;right:1%;bottom:0}
    </style></head><body>
    ${artLayer(code, d, "og")}
    <div class="shade"></div><div class="bar"></div>
    <div class="text">
      <div class="label">RPG風パートナー診断</div>
      <div><div class="pre">わたしの恋愛ジョブは…</div><div class="name" style="font-size:${Math.min(112, Math.floor(540 / [...d.name].length))}px">${esc(d.name)}</div><div class="code">${code}</div></div>
      <div class="catch">${esc(d.catch)}</div>
      <div class="badge">${esc(gName)}</div>
    </div>
    <div class="url">${SITE}</div>
    </body></html>`;
  }

  return `<!DOCTYPE html><html><head><meta charset="utf-8">${FONTS}<style>${common}
  body{background:#14161e}
  .artbox{position:absolute;left:0;right:0;top:0;height:1260px;overflow:hidden}
  .shade{position:absolute;left:0;right:0;top:0;height:1262px;background:linear-gradient(180deg,rgba(20,22,30,.55) 0%,rgba(20,22,30,0) 14%,rgba(20,22,30,0) 72%,rgba(20,22,30,1) 100%)}
  .top{position:absolute;top:64px;left:0;right:0;text-align:center}
  .label{font-size:38px}
  .text{position:absolute;left:72px;right:72px;top:1150px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:26px}
  .pre{font-size:40px;font-weight:700;opacity:.9}
  .name{font-size:200px}.code{font-size:44px}
  .catch{font-size:52px}.badge{font-size:38px;padding:12px 36px}
  .cta{position:absolute;left:0;right:0;bottom:120px;text-align:center;font-size:40px;font-weight:700}
  .url{position:absolute;left:0;right:0;bottom:64px;text-align:center;font-size:32px}
  .line{position:absolute;left:0;right:0;bottom:0;height:16px;background:${g.color}}
  .chara-story{height:80%;left:50%;transform:translateX(-50%);bottom:0}
  </style></head><body>
  <div class="artbox">${artLayer(code, d, "story")}</div>
  <div class="shade"></div>
  <div class="top"><div class="label">RPG風パートナー診断</div></div>
  <div class="text">
    <div class="pre">わたしの恋愛ジョブは…</div>
    <div><div class="name" style="font-size:${Math.min(200, Math.floor(940 / [...d.name].length))}px">${esc(d.name)}</div><div class="code">${code}</div></div>
    <div class="catch">${esc(d.catch)}</div>
    <div class="badge">${esc(gName)}</div>
  </div>
  <div class="cta">あなたは何タイプ？ 無料で診断 ▶︎</div>
  <div class="url">${SITE}</div>
  <div class="line"></div>
  </body></html>`;
}

function render(code, mode) {
  const W = mode === "og" ? 1200 : 1080;
  const H = mode === "og" ? 630 : 1920;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "share-"));
  const htmlPath = path.join(tmp, "page.html");
  const pngPath = path.join(tmp, "shot.png");
  fs.writeFileSync(htmlPath, html(code, mode));
  // Chrome は撮影後の終了処理でエラー終了することがあるので、終了コードではなく画像ができたかで判定する
  // Chrome が終わらずに固まることがあるので、60秒で打ち切って最大3回まで撮り直す
  for (let i = 0; i < 3 && !fs.existsSync(pngPath); i++) try {
    execFileSync(
    CHROME,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--allow-file-access-from-files",
      `--user-data-dir=${path.join(tmp, "profile")}`,
      `--window-size=${W},${H}`,
      "--virtual-time-budget=8000",
      `--screenshot=${pngPath}`,
      fileUrl(htmlPath),
    ],
    { stdio: "ignore", timeout: 60000, killSignal: "SIGKILL" }
    );
  } catch {}
  if (!fs.existsSync(pngPath)) throw new Error(`${code} ${mode}: Chrome で画像を書き出せませんでした`);
  const out = path.join(OUT, `${mode}_${code}.jpg`);
  execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "88", pngPath, "--out", out], { stdio: "ignore" });
  fs.rmSync(tmp, { recursive: true, force: true });
  return out;
}

fs.mkdirSync(OUT, { recursive: true });
const targets = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(typesData);
for (const code of targets) {
  if (!typesData[code]) {
    console.error(`× ${code}: data.js にないタイプです`);
    continue;
  }
  const hasArt = fs.existsSync(path.join(TOOL, "art", `${code}.jpg`));
  for (const mode of ["og", "story"]) {
    const out = render(code, mode);
    console.log(`○ ${code} ${typesData[code].name} ${mode} → ${path.relative(ROOT, out)}${hasArt ? "" : "（Geminiの絵なし：既存の背景＋キャラで代用）"}`);
  }
}
