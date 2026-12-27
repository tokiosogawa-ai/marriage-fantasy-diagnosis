// SNS用の画像を作るツール（アイコン・Xヘッダー・インスタ投稿画像）
//
// 使い方（リポジトリのルートで）:
//   node tools/sns/build-sns.mjs <出力フォルダ>
//
// 出力:  icon.jpg            1080×1080（X・インスタのアイコン。丸く切られても顔が残る）
//        x_header.jpg        1500×500（Xのヘッダー。16タイプのキャラが並ぶ）
//        feed_<コード>.jpg   1080×1350（インスタのフィード投稿。タイプ紹介）
// 絵は tools/share-images/art/ と assets/images/chara_*.png を使う。

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const ART = path.join(ROOT, "tools/share-images/art");
const IMG = path.join(ROOT, "assets/images");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SITE = "rpgpartner.vercel.app";
const OUT = path.resolve(process.argv[2] || "sns-out");

const ctx = {};
vm.runInNewContext(
  fs.readFileSync(path.join(ROOT, "js/data.js"), "utf8") + fs.readFileSync(path.join(ROOT, "js/pairs.js"), "utf8") + "\n;this.__out = { typesData, grandClasses };",
  ctx
);
const { typesData, grandClasses } = ctx.__out;
const artConf = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/share-images/art.json"), "utf8"));
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const url = (p) => pathToFileURL(p).href;
const FONTS = `<link href="https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@500;700;900&family=Kiwi+Maru:wght@500&display=block" rel="stylesheet">`;
const page = (W, H, css, body) => `<!DOCTYPE html><html><head><meta charset="utf-8">${FONTS}<style>
*{margin:0;padding:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:'Zen Maru Gothic',sans-serif;color:#fff;position:relative;background:#14161e}
img{image-rendering:auto}${css}</style></head><body>${body}</body></html>`;

// 16タイプをグランドクラス順に並べる（Brave, Ruler, Tactician, Guardian）
const ORDER = ["OPDA", "OFDA", "CPDA", "CFDA", "OPDN", "OFDN", "CPDN", "CFDN", "OPSA", "OFSA", "CPSA", "CFSA", "OPSN", "OFSN", "CPSN", "CFSN"];

function icon() {
  // 勇者の絵（2720×1530）の顔まわりを正方形に切り抜く
  const cx = 901, cy = 800, size = 800, s = 1080 / size;
  return page(1080, 1080, `.a{position:absolute;width:${2720 * s}px;left:${-(cx - size / 2) * s}px;top:${-(cy - size / 2) * s}px}`,
    `<img class="a" src="${url(path.join(ART, "OPDA.jpg"))}">`);
}

function header() {
  const colors = ["DA", "DN", "SA", "SN"].map((k) => grandClasses[k].color);
  const charas = ORDER.map((c) => `<div class="slot"><img src="${url(path.join(IMG, typesData[c].imageFile))}"></div>`).join("");
  return page(1500, 500, `
  body{background:radial-gradient(ellipse at 50% 30%,#3a3560 0%,#1b1c2b 70%)}
  .stars{position:absolute;inset:0;background-image:radial-gradient(#fff8 1px,transparent 1.5px);background-size:46px 46px;opacity:.35}
  .title{position:absolute;top:62px;left:0;right:0;text-align:center;font-weight:900;font-size:64px;letter-spacing:.06em;text-shadow:0 4px 18px #0008}
  .sub{position:absolute;top:150px;left:0;right:0;text-align:center;font-weight:700;font-size:26px;opacity:.9;letter-spacing:.08em}
  .row{position:absolute;left:30px;right:30px;bottom:42px;display:flex;justify-content:space-between;align-items:flex-end;height:210px}
  .slot{width:90px;height:210px;position:relative}
  .slot img{position:absolute;width:390px;left:50%;bottom:-18px;transform:translateX(-50%);image-rendering:pixelated}
  .ground{position:absolute;left:0;right:0;bottom:0;height:30px;display:flex}
  .ground div{flex:1}`,
  `<div class="stars"></div>
  <div class="title">RPG風パートナー診断</div>
  <div class="sub">あなたの恋愛ジョブは？ 16タイプの恋のトリセツ</div>
  <div class="row">${charas}</div>
  <div class="ground">${colors.map((c) => `<div style="background:${c}"></div>`).join("")}</div>`);
}

function feed(code) {
  const d = typesData[code];
  const g = grandClasses[code.substring(2, 4)];
  const gName = g.name.replace(/^\S+\s/, "");
  const conf = artConf[code] || {};
  const fx = conf.focusX ?? 50;
  const posX = conf.flip ? 100 - fx : fx;
  const flip = conf.flip ? "transform:scaleX(-1);" : "";
  const names = (cs) => cs.map((c) => typesData[c].name).join("・");
  return page(1080, 1350, `
  .artbox{position:absolute;left:0;right:0;top:0;height:780px;overflow:hidden}
  .art{width:100%;height:100%;object-fit:cover;object-position:${posX}% ${conf.focusY ?? 50}%;${flip}}
  .shade{position:absolute;left:0;right:0;top:0;height:782px;background:linear-gradient(180deg,rgba(20,22,30,.5) 0%,rgba(20,22,30,0) 16%,rgba(20,22,30,0) 70%,#14161e 100%)}
  .label{position:absolute;top:44px;left:0;right:0;text-align:center;font-size:32px;font-weight:700;letter-spacing:.08em}
  .text{position:absolute;left:60px;right:60px;top:690px;display:flex;flex-direction:column;align-items:center;gap:16px;text-align:center}
  .name{font-weight:900;line-height:1.05;white-space:nowrap;text-shadow:0 4px 18px #0008}
  .code{font-family:'Kiwi Maru',serif;font-size:34px;letter-spacing:.2em;opacity:.9}
  .catch{font-size:42px;font-weight:700}
  .badge{background:${g.color};font-weight:900;font-size:30px;padding:8px 30px;border-radius:999px}
  .match{margin-top:10px;width:100%;background:#ffffff14;border:2px solid #ffffff26;border-radius:22px;padding:18px 26px;font-size:30px;font-weight:700;line-height:1.6}
  .match b{color:#ffd166}.match i{font-style:normal;color:#ff8a8a}
  .cta{position:absolute;left:0;right:0;bottom:70px;text-align:center;font-size:34px;font-weight:700}
  .url{position:absolute;left:0;right:0;bottom:30px;text-align:center;font-size:26px;font-family:'Kiwi Maru',serif;opacity:.85}
  .line{position:absolute;left:0;right:0;bottom:0;height:12px;background:${g.color}}`,
  `<div class="artbox"><img class="art" src="${url(path.join(ART, code + ".jpg"))}"></div><div class="shade"></div>
  <div class="label">RPG風パートナー診断｜16の恋愛ジョブ</div>
  <div class="text">
    <div><div class="name" style="font-size:${Math.min(150, Math.floor(900 / [...d.name].length))}px">${esc(d.name)}</div><div class="code">${code}</div></div>
    <div class="catch">${esc(d.catch)}</div>
    <div class="badge">${esc(gName)}</div>
    <div class="match"><b>相性ベスト</b>　${esc(names(d.best))}<br><i>相性ワースト</i>　${esc(names(d.worst))}</div>
  </div>
  <div class="cta">あなたは何タイプ？ プロフのリンクから無料診断 ▶︎</div>
  <div class="url">${SITE}</div><div class="line"></div>`);
}

// クリスマス用の一覧画像（タイプ別・クリスマスの過ごし方）
const XMAS = {
  OPDA: "行きつけの店を予約済み｜店員さんと顔なじみ",
  OFDA: "ヘリか会員制バー｜普通のイルミは却下",
  CPDA: "ベタなテーマパークで｜お揃いカチューシャ",
  CFDA: "当日「今から行こう！」で｜弾丸イルミ",
  OPDN: "1ヶ月前に予約したコースディナー",
  OFDN: "看板のない隠れ家バーで2人きり",
  CPDN: "王道ツアー｜宿は3ヶ月前に確保済み",
  CFDN: "送迎・予約・全額おごりで｜「70点」",
  OPSA: "プレゼントはロボット掃除機",
  OFSA: "珍スポットで現地解散｜2時間後に集合",
  CPSA: "個室で「2人の将来」について語る",
  CFSA: "今年いちばん話題の予約困難店",
  OPSN: "静かな美術館｜欲しいものは「静寂」",
  OFSN: "手作りのプレゼント。一生モノ",
  CPSN: "おうちで手料理｜相手の好物だけ作る",
  CFSN: "パジャマで映画とウーバーイーツ",
};
function xmas() {
  const cells = ORDER.map((c) => {
    const g = grandClasses[c.substring(2, 4)];
    return `<div class="cell" style="border-left:8px solid ${g.color}">
      <div class="slot"><img src="${url(path.join(IMG, typesData[c].imageFile))}"></div>
      <div class="t"><div class="n">${esc(typesData[c].name)}</div><div class="d">${XMAS[c].split("｜").map((x) => `<span>${esc(x)}</span>`).join("<br>")}</div></div></div>`;
  }).join("");
  return page(1080, 1350, `
  body{background:radial-gradient(ellipse at 50% 0%,#2b3a6b 0%,#141a33 55%,#0d1022 100%)}
  .snow{position:absolute;inset:0;background-image:radial-gradient(#fff 1.4px,transparent 2px),radial-gradient(#fff9 1px,transparent 1.5px);background-size:70px 70px,37px 37px;background-position:0 0,18px 22px;opacity:.5}
  .title{position:absolute;top:44px;left:0;right:0;text-align:center}
  .title .s{font-size:30px;font-weight:700;color:#ffd166;letter-spacing:.1em}
  .title .m{font-size:64px;font-weight:900;margin-top:6px;text-shadow:0 4px 16px #0008}
  .grid{position:absolute;left:36px;right:36px;top:200px;display:grid;grid-template-columns:1fr 1fr;gap:12px 16px}
  .cell{height:120px;background:#ffffff12;border-radius:16px;display:flex;align-items:center;overflow:hidden}
  .slot{width:104px;height:120px;position:relative;flex:none;overflow:hidden}
  .slot img{position:absolute;width:290px;left:50%;bottom:-6px;transform:translateX(-50%);image-rendering:pixelated}
  .t{padding:0 14px 0 6px}
  .n{font-size:28px;font-weight:900;line-height:1.2}
  .d span{white-space:nowrap}.d{font-size:23px;font-weight:700;line-height:1.35;opacity:.92;margin-top:4px}
  .foot{position:absolute;left:0;right:0;bottom:34px;text-align:center;font-size:30px;font-weight:700}
  .foot span{font-family:'Kiwi Maru',serif;font-weight:500;opacity:.85;margin-left:10px}`,
  `<div class="snow"></div>
  <div class="title"><div class="s">RPG風パートナー診断</div><div class="m">タイプ別・クリスマスの過ごし方</div></div>
  <div class="grid">${cells}</div>
  <div class="foot">あなたは何タイプ？<span>rpgpartner.vercel.app</span></div>`);
}

function render(name, W, H, htmlText) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sns-"));
  const htmlPath = path.join(tmp, "page.html");
  const png = path.join(tmp, "shot.png");
  fs.writeFileSync(htmlPath, htmlText);
  for (let i = 0; i < 3 && !fs.existsSync(png); i++) try {
    execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
      `--user-data-dir=${path.join(tmp, "profile")}`, `--window-size=${W},${H}`, "--virtual-time-budget=8000",
      `--screenshot=${png}`, url(htmlPath)], { stdio: "ignore", timeout: 60000, killSignal: "SIGKILL" });
  } catch {}
  if (!fs.existsSync(png)) throw new Error(`${name}: Chrome で画像を書き出せませんでした`);
  const out = path.join(OUT, name);
  execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "90", png, "--out", out], { stdio: "ignore" });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log("○", out);
}

fs.mkdirSync(OUT, { recursive: true });
const only = process.argv[3];
if (!only || only === "icon") render("icon.jpg", 1080, 1080, icon());
if (!only || only === "header") render("x_header.jpg", 1500, 500, header());
for (const c of ORDER) if (!only || only === c) render(`feed_${c}.jpg`, 1080, 1350, feed(c));
if (only === "xmas") render("xmas_2026.jpg", 1080, 1350, xmas());
