// 잔디(기여 그래프)를 숲으로 그려 assets/forest-light.svg, assets/forest-dark.svg 로 저장한다.
// 사용: GITHUB_TOKEN=... node scripts/forest.mjs [아이디]
// 토큰은 환경 변수로만 받고 파일이나 로그에 남기지 않는다.
import fs from 'node:fs';

const login = process.argv[2] || process.env.GITHUB_REPOSITORY_OWNER || 'flameehyun';
const token = process.env.GITHUB_TOKEN;
if (!token) { console.error('GITHUB_TOKEN 환경 변수가 필요해요'); process.exit(1); }

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-forest' },
  body: JSON.stringify({
    query: 'query($l:String!){user(login:$l){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount weekday}}}}}}',
    variables: { l: login },
  }),
});
const json = await res.json();
if (!res.ok || json.errors || !json.data?.user) { console.error('기여 데이터를 가져오지 못했어요', res.status, JSON.stringify(json.errors || '')); process.exit(1); }
const cal = json.data.user.contributionsCollection.contributionCalendar;
const weeks = cal.weeks.map((w) => w.contributionDays);
const total = cal.totalContributions;

const counts = weeks.flat().map((d) => d.contributionCount).filter((n) => n > 0).sort((a, b) => a - b);
const q = (p) => counts[Math.min(counts.length - 1, Math.floor(counts.length * p))] || 1;
const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
const level = (n) => (n === 0 ? 0 : n <= q1 ? 1 : n <= q2 ? 2 : n <= q3 ? 3 : 4);

// ── 숲: 잔디 한 칸 = 나무 한 그루. mode: light(낮) / dark(밤) ─────
function forest(mode = 'light') {
  const N = mode === 'dark';
  const P = N
    ? { sky: ['#1b2550', '#2c3a72'], ground: '#25335f', dot: '#3a4a7d', title: '#f1f4ff', sub: '#aab4d6', acc: '#ffcf4d', G: ['#5f9b7a', '#4c8a6a', '#3b7a5e', '#2f6c55'], trunk: '#6b5640', fruit: '#ffd966', shadow: '#16204a' }
    : { sky: ['#dfeaff', '#f6f9ff'], ground: '#eaf5e4', dot: '#d3e5cd', title: '#1f2a5c', sub: '#5b6476', acc: '#4f7cec', G: ['#a8dcb0', '#7cc58a', '#4fa86a', '#2f8a55'], trunk: '#9a7449', fruit: '#ffcf4d', shadow: '#d6e8cf' };
  const G = P.G;
  const SX = 15, SY = 17, OX = 20, OY = 80;
  const FW = OX * 2 + weeks.length * SX, FH = OY + 7 * SY + 44;
  const days = weeks.flat().filter((d) => d.contributionCount).length;
  const big = [];
  const tree = (lv, x, y, k) => {
    const sway = `<animateTransform attributeName="transform" type="rotate" values="-3 ${x} ${y};3 ${x} ${y};-3 ${x} ${y}" dur="${3 + (k % 5) * 0.4}s" repeatCount="indefinite"/>`;
    const sh = (w) => `<ellipse cx="${x}" cy="${y + 0.5}" rx="${w}" ry="1.6" fill="${P.shadow}"/>`;
    if (lv === 0) return `<circle cx="${x}" cy="${y - 1}" r="1.2" fill="${P.dot}"/>`;
    if (lv === 1) return sh(3) + `<g><path d="M${x} ${y} v-6" stroke="${G[1]}" stroke-width="1.4"/><ellipse cx="${x - 2.6}" cy="${y - 6}" rx="2.8" ry="1.6" fill="${G[0]}" transform="rotate(-25 ${x - 2.6} ${y - 6})"/><ellipse cx="${x + 2.6}" cy="${y - 6.5}" rx="2.8" ry="1.6" fill="${G[1]}" transform="rotate(25 ${x + 2.6} ${y - 6.5})"/>${sway}</g>`;
    if (lv === 2) return sh(4.5) + `<g><rect x="${x - 1}" y="${y - 5}" width="2" height="5" rx="1" fill="${P.trunk}"/><circle cx="${x}" cy="${y - 9}" r="5.5" fill="${G[1]}"/><circle cx="${x - 1.8}" cy="${y - 10.8}" r="2" fill="#fff" opacity=".22"/>${sway}</g>`;
    if (lv === 3) return sh(6) + `<g><rect x="${x - 1.2}" y="${y - 4}" width="2.4" height="4" fill="${P.trunk}"/><path d="M${x} ${y - 22} L${x + 6.5} ${y - 10} H${x + 3.5} L${x + 8} ${y - 3} H${x - 8} L${x - 3.5} ${y - 10} H${x - 6.5} Z" fill="${G[2]}" stroke-linejoin="round"/><path d="M${x} ${y - 22} L${x - 6.5} ${y - 10} H${x - 3.5} L${x - 8} ${y - 3} H${x} Z" fill="#fff" opacity=".12"/>${sway}</g>`;
    big.push([x, y]);
    return sh(8) + `<g><rect x="${x - 1.6}" y="${y - 7}" width="3.2" height="7" rx="1" fill="${P.trunk}"/><circle cx="${x - 4}" cy="${y - 13}" r="5.5" fill="${G[3]}"/><circle cx="${x + 4}" cy="${y - 13}" r="5.5" fill="${G[3]}"/><circle cx="${x}" cy="${y - 19}" r="7" fill="${G[2]}"/><circle cx="${x - 2.5}" cy="${y - 21.5}" r="2.4" fill="#fff" opacity=".18"/><circle cx="${x - 3}" cy="${y - 15}" r="1.6" fill="${P.fruit}"/><circle cx="${x + 3.5}" cy="${y - 19}" r="1.6" fill="${P.fruit}"/><circle cx="${x + 1}" cy="${y - 12}" r="1.4" fill="${P.fruit}"/>${sway}</g>`;
  };
  let t = '', k = 0;
  for (let r = 0; r < 7; r++) weeks.forEach((ds, c) => {
    const d = ds.find((x) => x.weekday === r); if (!d) return;
    const x = OX + c * SX + SX / 2 + (r % 2 ? 3 : 0), y = OY + r * SY + SY;
    t += tree(level(d.contributionCount), x, y, k++);
  });
  // 큰 나무에서 잎(낮) / 반짝이는 열매빛(밤)이 천천히 떨어지며 흔들림
  let fx = '';
  big.slice(0, 10).forEach(([x, y], i) => {
    const dur = 5 + (i % 4), dl = (i * 1.3) % dur, sx = x + (i % 2 ? 6 : -6);
    const shape = N
      ? `<circle r="1.4" fill="#ffe28a"/>`
      : (i % 3 === 2 ? `<circle r="1.5" fill="#ffcf4d"/>` : `<ellipse rx="2.4" ry="1.3" fill="${G[i % 2 ? 1 : 2]}"/>`);
    fx += `<g opacity="0">${shape}<animateMotion dur="${dur}s" begin="-${dl}s" repeatCount="indefinite" rotate="auto" path="M${sx} ${y - 22} q8 8 0 14 q-8 6 2 ${N ? 6 : 12}"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.15;.8;1" dur="${dur}s" begin="-${dl}s" repeatCount="indefinite"/></g>`;
  });
  let deco;
  if (N) {
    let stars = '';
    for (let i = 0; i < 26; i++) {
      const h1 = Math.sin(i * 12.9898) * 43758.5453, h2 = Math.sin(i * 78.233) * 12345.678; const x = 260 + (h1 - Math.floor(h1)) * (FW - 340), y = 8 + (h2 - Math.floor(h2)) * 62, r = i % 3 ? 0.9 : 1.5;
      stars += `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"><animate attributeName="opacity" values=".2;1;.2" dur="${2 + (i % 4)}s" begin="-${i % 3}s" repeatCount="indefinite"/></circle>`;
    }
    deco = stars + `<g transform="translate(${FW - 46} 34)"><circle r="13" fill="#ffd966"/><circle cx="5" cy="-4" r="11" fill="${P.sky[0]}"/></g>`;
  } else {
    deco = `<circle cx="${FW - 46}" cy="34" r="18" fill="#ffcf4d" opacity=".25"><animate attributeName="r" values="16;20;16" dur="4s" repeatCount="indefinite"/></circle><circle cx="${FW - 46}" cy="34" r="12" fill="#ffcf4d"/>
    <g fill="#fff"><g><ellipse cx="${FW * 0.5}" cy="34" rx="20" ry="6.5"/><ellipse cx="${FW * 0.5 + 9}" cy="29" rx="10" ry="7"/><animateTransform attributeName="transform" type="translate" values="0 0;36 0;0 0" dur="24s" repeatCount="indefinite"/></g>
    <g opacity=".8"><ellipse cx="${FW * 0.72}" cy="52" rx="14" ry="4.5"/><animateTransform attributeName="transform" type="translate" values="0 0;-26 0;0 0" dur="30s" repeatCount="indefinite"/></g></g>`;
  }
  const font = "font-family=\"'Pretendard','Malgun Gothic',system-ui,sans-serif\"";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${FW} ${FH}" width="${FW}" height="${FH}" ${font}>
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.sky[0]}"/><stop offset="1" stop-color="${P.sky[1]}"/></linearGradient></defs>
  <rect width="${FW}" height="${FH}" rx="16" fill="url(#sky)"/>${deco}
  <text x="${OX}" y="34" font-size="17" font-weight="800" fill="${P.title}">올해 가꾼 숲 <tspan fill="${P.acc}">${days}</tspan>그루</text>
  <text x="${OX}" y="54" font-size="12" fill="${P.sub}">기여 ${total}개 · 많이 기여한 날일수록 큰 나무가 자라요</text>
  <rect x="${OX - 6}" y="${OY + 8}" width="${weeks.length * SX + 18}" height="${7 * SY + 12}" rx="14" fill="${P.ground}"/>
  ${t}${fx}
  <text x="${FW - OX}" y="${FH - 10}" font-size="10.5" fill="${P.sub}" text-anchor="end">새싹 → 나무 → 열매 나무</text></svg>`;
}

fs.mkdirSync('assets', { recursive: true });
fs.writeFileSync('assets/forest-light.svg', forest('light'));
fs.writeFileSync('assets/forest-dark.svg', forest('dark'));
console.log(`숲을 새로 그렸어요: 기여 ${total}개`);
