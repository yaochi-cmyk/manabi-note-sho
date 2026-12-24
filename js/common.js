// まなびノート 小学生 ― 問題づくりの共通の道具
const UNITS = [];
const R = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = a => a[Math.floor(Math.random() * a.length)];
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const BLANK = '（　）';

// まちがいの選択肢を3つ（正解・同じものは入れない）。足りなければ fb(k) で足す
function opts(ans, cands, fb) {
  const o = [];
  for (const c of cands) {
    const s = String(c);
    if (s !== String(ans) && !o.includes(s)) o.push(s);
    if (o.length === 3) return o;
  }
  for (let k = 1; o.length < 3 && k < 50; k++) { const s = String(fb(k)); if (s !== String(ans) && !o.includes(s)) o.push(s); }
  return o;
}
// 数の答えのまちがい選択肢：近い数から3つ（lo〜hi の中）
function numOpts(ans, lo = 0, hi = 999, extra = []) {
  const near = mix([ans - 1, ans + 1, ans - 2, ans + 2]).concat(mix([ans - 10, ans + 10, ans - 3, ans + 3]));
  return opts(ans, [...extra, ...near].filter(v => v >= lo && v <= hi), k => ans + k + 3 <= hi ? ans + k + 3 : ans - k - 3);
}
// ひっ算の さいしょの 一歩（一のくらい）を、その 問題の 数で 書く
const addHint = (a, b) => { const x = a % 10, y = b % 10; return `まず {一|いち}のくらいの ${x}＋${y}から。${x + y >= 10 ? '答えが 2けたに なるから、{十|じゅう}のくらいに 1 くり{上|あ}がるよ。' : 'くり{上|あ}がりは ないね。つぎに {十|じゅう}のくらいを たそう。'}`; };
const subHint = (a, b) => { const x = a % 10, y = b % 10; return x < y ? `まず {一|いち}のくらい。${x}から ${y}は ひけないので、上の くらいから 1 くり{下|さ}げて、${x + 10}−${y}に しよう。` : `まず {一|いち}のくらいの ${x}−${y}から。これは そのまま ひけるよ。つぎに {十|じゅう}のくらいを ひこう。`; };
// 数の問題をまとめて作る
const numQ = (t, ans, h, lo = 0, hi = 999, extra = []) => ({ t, a: String(ans), c: numOpts(ans, lo, hi, extra).map(String), h });
