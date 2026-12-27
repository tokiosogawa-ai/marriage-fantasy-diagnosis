// =========================================
// 結果のいちばん上（あるある・保存）／友達との相性／相性の画像
// =========================================
const FRIEND_KEY = 'fantasy_friend';
let pairState = null; // いま表示している相性 { my, target, who }

function loadJson(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
}

// 自分の診断結果（端末に残っているもの）
function loadMyResult() {
    const d = loadJson('fantasy_last_result');
    return d && typesData[d.type] ? d : null;
}

// ---- 友達の情報（リンクの ?friend=コード から）----
function saveFriend(code) {
    try { localStorage.setItem(FRIEND_KEY, JSON.stringify({ code, ts: Date.now() })); } catch (e) {}
}
function loadFriend() {
    const d = loadJson(FRIEND_KEY);
    return d && typesData[d.code] && Date.now() - d.ts < 30 * 86400000 ? d.code : null;
}

function getRelation(my, target) {
    return typesData[my].relationships.find(r => r.target === target);
}

// =========================================
// 結果画面のいちばん上
// =========================================
function renderResultTop(typeKey, isCatalog) {
    const data = typesData[typeKey];
    const mine = loadMyResult();
    const show = (id, on) => document.getElementById(id).classList.toggle('hidden', !on);

    // あるある
    setText('hook-label', `${data.name}あるある`);
    setText('hook-text', aruaruData[typeKey]);

    // レア度（人数が貯まるまでは出さない）
    const ready = rarityData.total >= rarityData.minTotal;
    show('hook-rarity', ready);
    if (ready) {
        const pct = Math.max(1, Math.round((rarityData.counts[typeKey] || 0) / rarityData.total * 100));
        setText('hook-rarity', `💎 レア度：全体の約${pct}%（${rarityData.total}人中）`);
    }

    // 仮の結果のお知らせ
    const progress = loadProgress();
    const provisional = !isCatalog && isProvisionalResult;
    show('provisional-bar', provisional);
    show('provisional-continue-btn', provisional && !!progress);
    if (provisional && progress) {
        setText('provisional-continue-btn', `あと${questions.length - progress.answers.length}問で確定させる`);
    }

    // ボタン：自分の結果なら「保存・友達に送る」、人の結果なら「自分も診断・相性を見る」
    show('hook-own', !isCatalog);
    show('hook-visitor', isCatalog);
    show('fixed-own', !isCatalog);
    show('fixed-visitor', isCatalog);
    if (isCatalog) {
        const main = mine ? `あなた（${typesData[mine.type].name}）との相性を見る` : '自分も診断する（無料）';
        const go = () => mine ? showPair(mine.type, typeKey, '相手') : (loadProgress() ? resumeDiagnosis() : startDiagnosis());
        ['hook-visitor-btn', 'fixed-visitor-btn'].forEach(id => {
            const b = document.getElementById(id);
            b.textContent = main;
            b.onclick = go;
        });
    }

    // 友達との相性の発表
    const friend = loadFriend();
    const rel = !isCatalog && friend ? getRelation(typeKey, friend) : null;
    show('friend-pair-card', !!rel);
    if (rel) {
        const rank = getRankDetail(rel.rank);
        setText('fp-title', `友達（${typesData[friend].name}）との相性は…`);
        setText('fp-rank', rank.char);
        document.getElementById('fp-rank').style.color = rank.color;
        setText('fp-effect', `『${rel.effect}』`);
        document.getElementById('fp-btn').onclick = () => showPair(typeKey, friend, '友達');
    }
}

// 「あるある」の箱と友達との相性カードが見えている間は、常駐キャラを隠す（ボタンに重なるため）
function updateResultTopState() {
    const box = document.querySelector('.rpg-intro-box');
    const atTop = document.body.dataset.screen === 'result' && box.getBoundingClientRect().top > window.innerHeight * 0.5;
    document.body.classList.toggle('at-result-top', atTop);
}
window.addEventListener('scroll', updateResultTopState, { passive: true });

// あなたへのヒントと、判定の内訳（4つの法則のどれが合っているか）
function renderTipAndLaws(prefix, my, target, rel) {
    setText(`${prefix}-tip`, rel && rel.tip ? rel.tip : '');
    document.getElementById(`${prefix}-laws`).innerHTML = getPairLaws(my, target).map(law =>
        `<div class="law-item ${law.good ? 'good' : 'off'}"><span class="law-mark">${law.good ? '◯' : '△'}</span><b>${law.name}</b><span>${law.text}</span></div>`
    ).join('');
}

// =========================================
// 友達のリンクから来た人の入口
// =========================================
function showFriendLanding(code) {
    const d = typesData[code];
    document.getElementById('friend-img').src = `assets/images/${d.imageFile}`;
    document.getElementById('friend-stage').style.backgroundImage =
        `linear-gradient(rgba(20,22,30,.35), rgba(20,22,30,.55)), url('assets/images/${d.bgImage}')`;
    setText('friend-name', d.name);
    setText('friend-catch', d.catch);
    setText('friend-aruaru', aruaruData[code]);

    const mine = loadMyResult();
    const progress = loadProgress();
    const main = document.getElementById('friend-start-btn');
    const sub = document.getElementById('friend-sub-btn');
    if (mine) {
        main.textContent = '2人の相性を見る';
        main.onclick = () => showPair(mine.type, code, '友達');
        setText('friend-note', `あなたは前回「${typesData[mine.type].name}」でした`);
        sub.textContent = 'もう一度診断する';
        sub.onclick = startDiagnosis;
    } else {
        main.textContent = progress ? '続きから診断して相性を見る' : '診断して相性を見る';
        main.onclick = progress ? resumeDiagnosis : startDiagnosis;
        setText('friend-note', `無料・登録なし。${MID_COUNT}問で仮の結果が出ます`);
        sub.textContent = `先に${d.name}の結果を読む`;
        sub.onclick = () => showResult(code, true);
    }
    switchScreen('friend');
    window.scrollTo(0, 0);
}

// =========================================
// 2人の相性の発表
// =========================================
function showPair(my, target, who) {
    const rel = getRelation(my, target);
    if (!rel) return;
    pairState = { my, target, who };
    const me = typesData[my], you = typesData[target];
    const rank = getRankDetail(rel.rank);

    document.body.className = '';
    document.getElementById('pair-bg-my').style.backgroundImage = `url('assets/images/${me.bgImage}')`;
    document.getElementById('pair-bg-you').style.backgroundImage = `url('assets/images/${you.bgImage}')`;
    document.getElementById('pair-img-my').src = `assets/images/${me.imageFile}`;
    document.getElementById('pair-img-you').src = `assets/images/${you.imageFile}`;
    setText('pair-name-my', me.name);
    setText('pair-name-you', you.name);
    setText('pair-who', who);
    setText('pair-rank', rank.char);
    document.getElementById('pair-rank').style.color = rank.color;
    setText('pair-rank-label', rank.label);
    setText('pair-effect', `『${rel.effect}』`);
    setText('pair-desc', rel.desc);
    renderTipAndLaws('pair', my, target, rel);

    const list = document.getElementById('pair-buffs');
    list.innerHTML = '';
    rel.buffs.forEach(b => {
        const div = document.createElement('div');
        div.className = 'buff-item';
        div.innerHTML = `<span class="buff-label">${b.icon} ${b.label}</span><span class="buff-val">${b.lvl}</span>`;
        list.appendChild(div);
    });

    document.getElementById('pair-save-btn').onclick = () => savePairImage(my, target, who);
    document.getElementById('pair-back-btn').onclick = () => {
        const mine = loadMyResult();
        if (mine) showSavedResult(); else showResult(my, true);
    };

    // もったいぶってから判定を出す
    const card = document.getElementById('pair-card');
    card.classList.remove('is-open');
    setTimeout(() => card.classList.add('is-open'), 900);

    switchScreen('pair');
    window.scrollTo(0, 0);
    preparePairImage(my, target, who);
}

function pairShareText(my, target) {
    const rel = getRelation(my, target);
    const rank = getRankDetail(rel.rank);
    return `【RPG風パートナー診断】\n${typesData[my].name}（私）× ${typesData[target].name} の相性は…\n判定${rank.char}『${rel.effect}』でした⚔️\n\nあなたと私の相性は？👇`;
}
function sharePairTwitter() {
    if (!pairState) return;
    const text = pairShareText(pairState.my, pairState.target) + '\n#RPG風パートナー診断\n';
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(getShareUrl(pairState.my, true))}`, '_blank');
}
function sharePairLine() {
    if (!pairState) return;
    const text = pairShareText(pairState.my, pairState.target) + `\n${getShareUrl(pairState.my, true)}`;
    window.open(`https://line.me/R/share?text=${encodeURIComponent(text)}`, '_blank');
}

// 自分の結果画面の「友達との相性を調べる」→ 友達に送るリンクを LINE などへ
async function inviteFriend() {
    const name = typesData[currentResultType].name;
    const url = getShareUrl(currentResultType, true);
    const text = `私は「${name}」でした⚔️ このリンクから診断すると、私との相性が出るよ👇`;
    if (navigator.share) {
        try { await navigator.share({ text, url }); return; }
        catch (e) { if (e && e.name === 'AbortError') return; }
    }
    window.open(`https://line.me/R/share?text=${encodeURIComponent(text + '\n' + url)}`, '_blank');
}

// =========================================
// 相性の画像（1080×1350）を端末の中で作る
// =========================================
const PAIR_W = 1080, PAIR_H = 1350;
const PAIR_FONT = '"Zen Maru Gothic", sans-serif';
let pairImageCache = { key: null, promise: null };

function preparePairImage(my, target, who) {
    const key = `${my}-${target}-${who}`;
    if (pairImageCache.key !== key) {
        pairImageCache = { key, promise: drawPairImage(my, target, who) };
        pairImageCache.promise.catch(() => { if (pairImageCache.key === key) pairImageCache = { key: null, promise: null }; });
    }
    return pairImageCache.promise;
}

async function savePairImage(my, target, who) {
    try {
        const blob = await preparePairImage(my, target, who);
        await shareOrDownloadImage(blob, `rpg-partner-${my}-${target}.jpg`, `#RPG風パートナー診断 ${getShareUrl(my, true)}`);
    } catch (e) {
        console.error(e);
        alert('画像を作れませんでした。もう一度お試しください。');
    }
}

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(src));
        img.src = src;
    });
}

// 幅に収まるまで文字を小さくする
function fitFont(ctx, text, weight, size, maxWidth) {
    do { ctx.font = `${weight} ${size}px ${PAIR_FONT}`; size -= 2; } while (ctx.measureText(text).width > maxWidth && size > 20);
}

async function drawPairImage(my, target, who) {
    const me = typesData[my], you = typesData[target];
    const rel = getRelation(my, target);
    const rank = getRankDetail(rel.rank);
    const colors = [my, target].map(c => grandClasses[c.substring(2, 4)].color);
    const buffs = rel.buffs.slice(0, 3);
    const title = `『${rel.effect}』`;

    const allText = `RPG風パートナー診断わたし${who}${me.name}${you.name}判定${rank.char}${rank.label}${title}×あなたは何タイプ？rpgpartner.vercel.app` + buffs.map(b => b.label + b.lvl).join('');
    const [bg1, bg2, c1, c2] = await Promise.all([
        loadImage(`assets/images/${me.bgImage}`), loadImage(`assets/images/${you.bgImage}`),
        loadImage(`assets/images/${me.imageFile}`), loadImage(`assets/images/${you.imageFile}`),
        document.fonts ? document.fonts.load(`700 60px "Zen Maru Gothic"`, allText).catch(() => {}) : null
    ]);

    const cv = document.createElement('canvas');
    cv.width = PAIR_W; cv.height = PAIR_H;
    const ctx = cv.getContext('2d');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#14161e';
    ctx.fillRect(0, 0, PAIR_W, PAIR_H);

    // 上半分：斜めに割った2人の背景とキャラ
    const topH = 760, x1 = 610, x2 = 470;
    const half = (bg, chara, left) => {
        ctx.save();
        ctx.beginPath();
        if (left) { ctx.moveTo(0, 0); ctx.lineTo(x1, 0); ctx.lineTo(x2, topH); ctx.lineTo(0, topH); }
        else { ctx.moveTo(x1, 0); ctx.lineTo(PAIR_W, 0); ctx.lineTo(PAIR_W, topH); ctx.lineTo(x2, topH); }
        ctx.clip();
        const s = topH / bg.height, w = bg.width * s;
        ctx.drawImage(bg, (left ? 270 : 810) - w / 2, 0, w, topH);
        ctx.fillStyle = 'rgba(20,22,30,.28)';
        ctx.fillRect(0, 0, PAIR_W, topH);
        // キャラ絵は左右に余白があるので大きめに描く
        ctx.imageSmoothingEnabled = false;
        const ch = 620, cw = chara.width * ch / chara.height;
        ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 8;
        ctx.drawImage(chara, (left ? 262 : 818) - cw / 2, 78, cw, ch);
        ctx.restore();
    };
    half(bg1, c1, true);
    half(bg2, c2, false);
    ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(x1, -10); ctx.lineTo(x2, topH); ctx.stroke();

    const fade = ctx.createLinearGradient(0, topH - 260, 0, topH);
    fade.addColorStop(0, 'rgba(20,22,30,0)'); fade.addColorStop(1, 'rgba(20,22,30,1)');
    ctx.fillStyle = fade; ctx.fillRect(0, topH - 260, PAIR_W, 262);
    const head = ctx.createLinearGradient(0, 0, 0, 130);
    head.addColorStop(0, 'rgba(20,22,30,.75)'); head.addColorStop(1, 'rgba(20,22,30,0)');
    ctx.fillStyle = head; ctx.fillRect(0, 0, PAIR_W, 130);

    const text = (t, x, y, weight, size, color, max) => {
        fitFont(ctx, t, weight, size, max || PAIR_W - 100);
        ctx.fillStyle = color;
        ctx.fillText(t, x, y);
    };
    text('RPG風パートナー診断', PAIR_W / 2, 50, 700, 36, '#fff');

    // 名前
    [[me.name, 'わたし', 255, colors[0]], [you.name, who, 825, colors[1]]].forEach(([name, label, x, color]) => {
        ctx.font = `700 28px ${PAIR_FONT}`;
        const w = ctx.measureText(label).width + 44;
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.roundRect(x - w / 2, 648, w, 46, 23); ctx.fill();
        text(label, x, 672, 700, 28, '#fff');
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 14;
        text(name, x, 742, 700, 68, '#fff', 430);
        ctx.restore();
    });
    text('×', PAIR_W / 2, 738, 700, 72, '#ffd700');

    // 判定
    text('判定', 330, 880, 700, 40, '#b9bccb');
    text(rank.char, PAIR_W / 2, 890, 700, 170, rank.color);
    text(rank.label, 765, 880, 700, 40, '#fff', 260);

    // 相性の名前
    text(title, PAIR_W / 2, 1025, 700, 68, '#fff', PAIR_W - 90);

    // バフ3つ
    const bw = 316, gap = 20, bx0 = (PAIR_W - bw * buffs.length - gap * (buffs.length - 1)) / 2;
    buffs.forEach((b, i) => {
        const x = bx0 + i * (bw + gap);
        ctx.fillStyle = 'rgba(255,255,255,.09)';
        ctx.beginPath(); ctx.roundRect(x, 1088, bw, 122, 18); ctx.fill();
        text(b.label, x + bw / 2, 1124, 700, 28, '#b9bccb', bw - 30);
        text(b.lvl, x + bw / 2, 1172, 700, 40, '#ffd700', bw - 30);
    });

    text('あなたは何タイプ？　rpgpartner.vercel.app', PAIR_W / 2, 1284, 700, 34, '#fff');
    const bar = ctx.createLinearGradient(0, 0, PAIR_W, 0);
    bar.addColorStop(0, colors[0]); bar.addColorStop(1, colors[1]);
    ctx.fillStyle = bar; ctx.fillRect(0, PAIR_H - 14, PAIR_W, 14);

    return new Promise((resolve, reject) => cv.toBlob(b => b ? resolve(b) : reject(new Error('toBlob')), 'image/jpeg', 0.9));
}
