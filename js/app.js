// まなびノート 小学生 ― アプリ本体（記録はこの端末のブラウザの中だけに保存）
const KEY = 'manabi-sho-v1';
const pad = x => String(x).padStart(2, '0');
const ds = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ds(new Date());
const addDays = (s, k) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + k); return ds(d); };
const WD = '日月火水木金土';
const $ = id => document.getElementById(id);
const shuffle = mix;

function html(t) {
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/⟦([^/⟧]+)\/([^⟧]+)⟧/g, '<span class="fr"><span>$1</span><span>$2</span></span>')
    .replace(/\{([^|}]+)\|([^}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>');
}
const plain = t => String(t).replace(/⟦([^/⟧]+)\/([^⟧]+)⟧/g, '$1/$2').replace(/\{([^|}]+)\|[^}]+\}/g, '$1');

/* ───── 教科と学年 ───── */
const SUBJ = { sa: '{算数|さんすう}', ko: '{国語|こくご}' };
const SUBJ_KANA = { sa: 'さんすう', ko: 'こくご' };
const GRADES = [1, 2, 3, 4, 5, 6];

/* ───── 記録 ───── */
const defaults = () => ({ grade: null, cleared: {}, ust: {}, review: [], days: {}, streak: { last: null, count: 0 }, best: 0, furi: true, pick: 'both', cnt: 5, tab: {} });
const MILESTONES = [3, 7, 14, 30, 60, 100, 200, 365];
const nextMilestone = c => MILESTONES.find(m => m > c);
let S;
try { S = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = defaults(); }
function save() {
  const keep = addDays(today(), -60);
  for (const d in S.days) if (d < keep) delete S.days[d];
  if (S.review.length > 300) S.review = S.review.slice(-300);
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
}

const unitById = id => UNITS.find(u => u.id === id);
const unitsOf = (s, g) => UNITS.filter(u => u.s === s && (!g || u.g === g));
const nameOf = id => unitById(id).name;
const firstUncleared = (s, g) => unitsOf(s, g).find(u => !S.cleared[u.id]) || null;
const subsOfGrade = g => Object.keys(SUBJ).filter(s => unitsOf(s, g).length);
// 毎日の問題：えらんだ学年の「いまの単元」から。クリアした単元も4回に1回くらいまぜて忘れないように
function unitFor(s) {
  const g = S.grade, list = unitsOf(s, g), cur = firstUncleared(s, g), done = list.filter(u => S.cleared[u.id]);
  if (!cur) return pick(list);
  return done.length && Math.random() < 0.25 ? pick(done) : cur;
}
function makeQ(u) {
  const q = u.gen(); q.s = u.s; q.u = u.id; q.id = u.id + '|' + q.t + '|' + q.a;
  return q;
}
const dailyN = () => [5, 10, 15].includes(S.cnt) ? S.cnt : 5;
const dailySubs = () => { const all = subsOfGrade(S.grade); return all.includes(S.pick) ? [S.pick] : all; };
const dueReviews = (subs = Object.keys(SUBJ)) => S.review.filter(r => r.due <= today() && subs.includes(r.q.s) && unitById(r.q.u));
const streakNow = () => (S.streak.last === today() || S.streak.last === addDays(today(), -1)) ? S.streak.count : 0;

function buildSession(n, subs) {
  const qs = shuffle(dueReviews(subs)).slice(0, Math.min(Math.max(2, Math.round(n * 0.4)), n - 2)).map(r => ({ ...r.q, rev: true }));
  const ids = new Set(qs.map(q => q.id)), order = shuffle(subs);
  for (let k = 0, guard = 0; qs.length < n && guard < 300; guard++) {
    const q = makeQ(unitFor(order[k % order.length]));
    if (ids.has(q.id) && guard < 200) continue;
    ids.add(q.id); qs.push(q); k++;
  }
  return shuffle(qs);
}

function record(ok) {
  const td = today();
  const d = S.days[td] || (S.days[td] = { n: 0, r: 0 });
  d.n++; if (ok) d.r++;
  if (S.streak.last !== td) {
    S.streak.count = S.streak.last === addDays(td, -1) ? S.streak.count + 1 : 1;
    S.streak.last = td;
    if (S.streak.count > (S.best || 0)) { S.best = S.streak.count; if (Q) Q.newBest = S.best > 1; }
    if (Q && MILESTONES.includes(S.streak.count)) Q.milestone = S.streak.count;
  }
  save();
}
function onRight(q) {
  if (q.rev) {
    const r = S.review.find(x => x.q.id === q.id);
    if (r) {
      if (r.box >= 2) S.review = S.review.filter(x => x !== r);          // 3回続けてできたら卒業
      else { r.box++; r.due = addDays(today(), r.box === 1 ? 3 : 7); }   // 3日後 → 7日後
    }
  }
  S.ust[q.u] = (S.ust[q.u] || 0) + 1;
  if (!S.cleared[q.u] && S.ust[q.u] >= (unitById(q.u).need || 5)) { S.cleared[q.u] = true; Q.cleared.push(q.u); }
  record(true);
}
function onWrong(q) {
  S.ust[q.u] = 0;
  const r = S.review.find(x => x.q.id === q.id), tm = addDays(today(), 1);
  if (r) { r.box = 0; r.due = tm; }
  else S.review.push({ q: { id: q.id, s: q.s, u: q.u, t: q.t, a: q.a, c: q.c, h: q.h, ...(q.fig ? { fig: q.fig } : {}) }, box: 0, due: tm });
  record(false);
}

/* ───── 画面 ───── */
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  window.scrollTo(0, 0);
  if (id === 'home') renderHome();
}
function setFuri(v) { S.furi = v; document.body.classList.toggle('nofuri', !v); save(); }
function setGrade(g) { S.grade = g; S.tab = { sa: g, ko: g }; if (!subsOfGrade(g).includes(S.pick)) S.pick = 'both'; save(); show('home'); }
function setPick(p) { S.pick = p; save(); renderHome(); }
function setCnt(n) { S.cnt = n; save(); renderHome(); }
function setTab(s, g) { S.tab = { ...S.tab, [s]: g }; save(); renderHome(); }

function renderHome() {
  const td = today(), dd = S.days[td] || { n: 0 }, g = S.grade;
  $('welcome').classList.toggle('hide', !!g);
  $('main').classList.toggle('hide', !g);
  $('gradeBtns').innerHTML = GRADES.map(x => `<button class="gbtn" onclick="setGrade(${x})">${x}<small>${html('{年生|ねんせい}')}</small></button>`).join('');
  $('gradeNow').innerHTML = g ? html(`${g}{年生|ねんせい}`) : '';
  if (!g) return;
  const subs = subsOfGrade(g), N = dailyN();
  $('pick').innerHTML = [['both', 'まぜる'], ...Object.keys(SUBJ).map(s => [s, SUBJ[s]])].map(([p, l]) => {
    const off = p !== 'both' && !subs.includes(p);
    return `<button class="${(subs.includes(S.pick) ? S.pick : 'both') === p ? 'on' : ''}" ${off ? 'disabled' : ''} onclick="setPick('${p}')">${html(l)}</button>`;
  }).join('');
  document.querySelectorAll('#cnt button').forEach(b => b.classList.toggle('on', +b.dataset.n === N));
  $('noUnits').classList.toggle('hide', subs.length > 0);
  $('bigBtn').classList.toggle('hide', !subs.length);
  $('bigBtn').innerHTML = dd.n >= N
    ? `きょうの${N}もんは クリア！✨<small>もう${N}もん やる</small>`
    : `きょうの${N}もんを はじめる<small>${dailySubs().length === 1 ? SUBJ_KANA[dailySubs()[0]] + 'だけが でます' : 'さんすうと こくごが まざって でます'}</small>`;
  const sc = streakNow(), nm = nextMilestone(sc), doneToday = S.streak.last === td;
  $('stStreak').textContent = sc;
  $('stBest').textContent = Math.max(S.best || 0, sc);
  $('stNext').textContent = sc === 0 ? 'きょう 1もん とくと、れんぞく 1にちめ！'
    : !doneToday ? `きょうも とけば ${sc + 1}にち れんぞく！`
    : nm ? `あと ${nm - sc}にちで ${nm}にち れんぞく！` : 'すごい きろく！';
  $('streakCard').classList.toggle('hot', doneToday && sc > 0);
  $('stRev').textContent = dueReviews().length;
  $('stToday').textContent = dd.n;
  $('week').innerHTML = Array.from({ length: 7 }, (_, k) => {
    const d = addDays(td, k - 6), on = (S.days[d] || {}).n > 0;
    return `<div class="day${on ? ' d' : ''}${d === td ? ' td' : ''}">${WD[new Date(d + 'T00:00:00').getDay()]}</div>`;
  }).join('');
  for (const s of Object.keys(SUBJ)) {
    const tg = GRADES.includes(S.tab[s]) ? S.tab[s] : g;
    $('tabs-' + s).innerHTML = GRADES.map(x => {
      const all = unitsOf(s, x), dn = all.filter(u => S.cleared[u.id]).length;
      return `<button class="${x === tg ? 'on' : ''}" onclick="setTab('${s}',${x})">${x}<span class="small">${all.length ? `${dn}/${all.length}` : '－'}</span></button>`;
    }).join('');
    const list = unitsOf(s, tg), cur = firstUncleared(s, tg);
    $('road-' + s).innerHTML = !list.length ? `<div class="small">${html(`${tg}{年生|ねんせい}の ${SUBJ_KANA[s]}は、いま じゅんびちゅうです`)}</div>`
      : list.map((u, k) => {
        const st = S.cleared[u.id] ? 'done' : (cur && cur.id === u.id ? 'now' : 'todo');
        const dot = st === 'done' ? '✓' : st === 'now' ? '▶' : k + 1;
        return `<div class="step ${st}" onclick="startUnit('${u.id}')"><span class="dot">${dot}</span><span>${html(u.name)}</span><span class="go">›</span></div>`;
      }).join('');
  }
}

/* ───── 問題 ───── */
let Q = null, lastKind = 'daily';
function startDaily() { lastKind = 'daily'; Q = { kind: 'daily', list: buildSession(dailyN(), dailySubs()), i: 0, right: 0, wrongs: 0, cleared: [] }; show('quiz'); renderQ(); }
// すすみぐあいでタップした単元だけを5問（その単元の復習があれば2問まで入れる）
function startUnit(id) {
  const u = unitById(id), rev = shuffle(S.review.filter(r => r.due <= today() && r.q.u === id)).slice(0, 2).map(r => ({ ...r.q, rev: true }));
  const ids = new Set(rev.map(q => q.id)), list = [...rev];
  for (let g = 0; list.length < 5 && g < 300; g++) { const q = makeQ(u); if (!ids.has(q.id) || g > 200) { ids.add(q.id); list.push(q); } }
  lastKind = 'unit:' + id; Q = { kind: 'unit', unit: id, list: shuffle(list), i: 0, right: 0, wrongs: 0, cleared: [] }; show('quiz'); renderQ();
}
function startMore() { lastKind.startsWith('unit:') ? startUnit(lastKind.slice(5)) : startDaily(); }

function renderQ() {
  const q = Q.list[Q.i];
  $('bar').style.width = Q.i / Q.list.length * 100 + '%';
  const chip = $('chip');
  chip.textContent = SUBJ_KANA[q.s]; chip.className = 'chip ' + q.s;
  $('unit').innerHTML = html(nameOf(q.u));
  $('rev').innerHTML = q.rev ? '<span class="chip rv">まえに まちがえた もんだい</span>' : '';
  $('fig').innerHTML = q.fig || '';
  $('fig').classList.toggle('hide', !q.fig);
  $('qText').innerHTML = html(q.t);
  $('qText').classList.toggle('long', plain(q.t).length > 34);
  $('choices').classList.toggle('long', [q.a, ...q.c].some(c => plain(c).length > 10));
  $('fb').textContent = '';
  ['h1', 'h2', 'h3'].forEach((id, k) => {
    const h = $(id); h.classList.remove('on');
    h.innerHTML = `<b>${['ヒント', 'ときかた', 'こたえ'][k]}</b>${html(q.h[k])}`;
  });
  const ch = $('choices'); ch.innerHTML = '';
  shuffle([q.a, ...q.c]).forEach(c => {
    const b = document.createElement('button');
    b.className = 'choice'; b.innerHTML = html(c); b.dataset.k = c;
    b.onclick = () => answer(b, c);
    ch.appendChild(b);
  });
  Q.first = true; Q.hint = 0;
  $('hintBtn').classList.add('hide'); $('nextBtn').classList.add('hide');
  $('idkBtn').classList.remove('hide');
}

const PRAISE = ['⭕ せいかい！', '⭕ いいね！', '⭕ そのちょうし！', '⭕ すごい！'];
function answer(btn, key) {
  const q = Q.list[Q.i], fb = $('fb'), all = [...document.querySelectorAll('.choice')];
  $('idkBtn').classList.add('hide');
  if (key === q.a) {
    btn.classList.add('ok'); all.forEach(b => (b.disabled = true));
    if (Q.first) { Q.right++; onRight(q); }
    fb.textContent = Q.first ? PRAISE[Q.i % PRAISE.length] : '⭕ できた！ ヒントを つかえたのも えらい';
    fb.style.color = 'var(--ok)';
    $('hintBtn').classList.add('hide');
    showNext(Q.i + 1 < Q.list.length ? 'つぎへ' : 'けっかを みる');
    return;
  }
  if (btn) { btn.classList.add('ng'); btn.disabled = true; }
  if (Q.first) { Q.first = false; Q.wrongs++; onWrong(q); }
  fb.textContent = btn ? '❌ おしい！ ヒントを みて、もういちど えらんでみよう' : 'ヒントを みながら かんがえよう';
  fb.style.color = btn ? 'var(--ng)' : 'var(--sub)';
  if (Q.hint < 3) $('hintBtn').classList.remove('hide');
  if (!btn && Q.hint === 0) moreHint();
}
function showNext(label) { const nb = $('nextBtn'); nb.textContent = label; nb.classList.remove('hide'); }
function moreHint() {
  Q.hint++; $('h' + Q.hint).classList.add('on');
  const hb = $('hintBtn');
  if (Q.hint === 1) hb.textContent = 'ときかたを みる';
  else if (Q.hint === 2) hb.textContent = 'こたえを みる';
  else hb.classList.add('hide');
}
function nextQ() { if (++Q.i < Q.list.length) return renderQ(); finish(); }

function finish() {
  $('bar').style.width = '100%';
  const r = Q.right, tot = Q.list.length, rate = r / tot;
  $('praise').textContent = rate >= 0.8 ? 'すごい！🎉' : rate >= 0.4 ? 'よく がんばった！' : 'おつかれさま！';
  $('moreBtn').textContent = Q.kind === 'daily' ? `もう${dailyN()}もん やる` : 'もう5もん やる';
  $('score').textContent = `${r} / ${tot}`;
  const ms = $('milestone');
  ms.classList.toggle('hide', !Q.milestone);
  if (Q.milestone) ms.innerHTML = `<div class="ms-big">🎉 ${Q.milestone}にち れんぞく たっせい！</div><div class="ms-sub">${
    Q.milestone >= 30 ? 'ほんとうに すごい！' : Q.milestone >= 7 ? 'まいにち つづけられて、えらい！' : 'いい ちょうし！ このまま つづけよう'}</div>`;
  const lines = [`🔥 れんぞく <b>${streakNow()}</b> にち${Q.newBest && !Q.milestone ? '（さいこう きろく！）' : ''}`, `📝 きょうは <b>${(S.days[today()] || { n: 0 }).n}</b> もん ときました`];
  if (Q.wrongs) lines.push(`🔁 1かいで できなかった <b>${Q.wrongs}</b> もんは、あした もういちど でます`);
  if (Q.kind === 'unit' && !Q.cleared.length && !S.cleared[Q.unit]) lines.push(`📘「${html(nameOf(Q.unit))}」は あと ${Math.max(1, (unitById(Q.unit).need || 5) - (S.ust[Q.unit] || 0))}もん つづけて せいかいで クリア`);
  Q.cleared.forEach(id => {
    lines.push(`🎉「${html(nameOf(id))}」クリア！`);
    const u = unitById(id), nx = firstUncleared(u.s, u.g);
    if (nx) lines.push(`➡ つぎは「${html(nx.name)}」`);
  });
  $('doneNote').innerHTML = `<div class="lines">${lines.join('<br>')}</div>`;
  show('done');
}

function resetAll() {
  if (!confirm('きろくを すべて けして、さいしょからに します。もとには もどせません。いいですか？')) return;
  localStorage.removeItem(KEY); S = defaults(); setFuri(true); show('home');
}

setFuri(S.furi);
renderHome();
