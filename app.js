'use strict';
function start(D) {
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fill = s => esc(s).replace(/\[[^\]]+\]/g, '<mark>$&</mark>');   // 채울 자리 표시

/* ── 날짜 ── */
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const at = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const add = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
const gap = (a, b) => Math.round((at(b) - at(a)) / 864e5);
const WD = '일월화수목금토';
const md = s => `${at(s).getMonth() + 1}/${at(s).getDate()}`;
const mdw = s => `${md(s)} (${WD[at(s).getDay()]})`;
const fromMD = t => { const [m, d] = t.match(/\d+/g).map(Number); return `${m === 12 ? 2026 : 2027}-${pad(m)}-${pad(d)}`; };
const FIRST = '2026-12-31', LAST = '2027-01-31';

/* ── 체크 저장 (이 기기에만) ── */
const KEY = 'carameldream-2027-01';
let box = {};
try { box = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { box = {}; }
const has = k => !!box[k];
const put = (k, v) => {
  if (v) box[k] = 1; else delete box[k];
  try { localStorage.setItem(KEY, JSON.stringify(box)); } catch { say('이 브라우저에는 체크가 저장되지 않아요'); }
};

/* ── 장보기: 문서의 살 것을 낱개로 체크할 수 있게 나눈 것 ── */
const BUY = D.buy;
const TRIPS = D.trips.slice(0, -1).map(r => {
  const id = r[0].split(' ')[0];
  return {id, date: fromMD(id), store: r[1], vids: r[3], cost: r[4], items: BUY[id],
    keys: BUY[id].flatMap((it, i) => it.u.map((_, j) => `buy:${id}:${i}:${j}`))};
});
const TOTAL = D.trips.at(-1)[4];
const SHOOTS = D.shoots.map(r => {
  const date = fromMD(r[0]), [, , what] = r[2].match(/^([\d/]+): (.*)$/);
  return {date, vids: D.videos.filter(v => fromMD(v.shoot) === date), prepDate: add(date, -1), prep: what};
});
const REVIEW = D.text.reviewDate;
const n = keys => keys.filter(has).length;

/* ── 날짜별 할 일 ── */
function events(d) {
  const e = [];
  const trip = TRIPS.find(t => t.date === d), shoot = SHOOTS.find(s => s.date === d),
        up = D.videos.find(v => v.date === d), prep = SHOOTS.find(s => s.prepDate === d);
  if (trip) e.push({k:'shop', label:'장보기', text:`${trip.store} 장보기`, trip});
  if (shoot) e.push({k:'shoot', label:'촬영', text:`집 촬영 ${shoot.vids.length}편, ${D.text.shootTime}`, shoot});
  if (up) e.push({k:'up', label:'업로드', text:`${D.text.time} 업로드, ${up.n}번 ${up.title}`, up});
  if (prep) e.push({k:'prep', label:'준비', text:`${md(prep.date)} 촬영 준비`, prep});
  if (d === REVIEW) e.push({k:'check', label:'점검', text:D.text.reviewTitle});
  return e;
}
const DAYS = []; for (let d = FIRST; d <= LAST; d = add(d, 1)) if (events(d).length) DAYS.push(d);

/* ── 조각 ── */
const ck = (k, html) => `<label class="ck"><input type="checkbox" data-k="${esc(k)}"${has(k) ? ' checked' : ''}><span>${html}</span></label>`;
const opened = new Set();
const fold = (id, title, keys, texts) => `<details class="fold" data-id="${id}"${opened.has(id) ? ' open' : ''}><summary><span>${title}</span><span>${keys ? `${n(keys)}/${keys.length}` : `${texts.length}단계`}</span></summary><ul>${
  texts.map((t, i) => keys ? `<li>${ck(keys[i], esc(t))}</li>` : `<li class="num"><i>${i + 1}</i><span>${esc(t)}</span></li>`).join('')}</ul></details>`;
const vidRow = (v, key, verb, sub) => `<li class="ckrow"><label class="ck"><input type="checkbox" data-k="${key}:${v.n}"${has(`${key}:${v.n}`) ? ' checked' : ''} aria-label="${v.n}번 ${verb}"></label><a class="row go" href="#/scripts/${v.n}"><span class="tx"><b>${v.n}. ${esc(v.title)}</b><span class="sub">${sub}</span></span></a></li>`;
const keysOf = (p, arr) => arr.map((_, i) => `${p}:${i}`);

function dayBlocks(d) {
  return `<div class="stack">` + events(d).map(e => {
    if (e.k === 'shop') return `<ul class="rows"><li><a class="row go" href="#/shop/${e.trip.id.replace('/', '-')}"><span class="tx"><b>${esc(e.text)}</b><span class="sub">${e.trip.vids} 영상, ${e.trip.cost}</span></span><span class="end">${n(e.trip.keys)}/${e.trip.keys.length}</span></a></li></ul>`;
    if (e.k === 'shoot') return `<div><p class="sub">${e.text}</p><ul class="rows" style="margin-top:12px">${e.shoot.vids.map(v => vidRow(v, 'shot', '촬영 완료', `${mdw(v.date)} 업로드, ${esc(v.format)}`)).join('')}</ul></div>` + fold(`order:${d}`, '촬영 당일 순서', null, D.order);
    if (e.k === 'up') return `<ul class="rows">${vidRow(e.up, 'up', '업로드 완료', `${D.text.time} 업로드, ${esc(e.up.format)}`)}</ul>` + fold(`pre:${e.up.n}`, '올리기 전 체크리스트', keysOf(`pre:${e.up.n}`, D.upload), D.upload);
    if (e.k === 'prep') return `<div><p class="sub">${e.text}</p>${ck(`prep:${d}`, esc(e.prep.prep))}</div>` + fold(`each:${d}`, '매번 하루 전에 할 것', keysOf(`each:${d}`, D.prep), D.prep);
    return `<div>${ck('review', esc(D.text.review))}</div>`;
  }).join('') + `</div>`;
}

/* ── 화면 ── */
const MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYNAME = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
let picked = null;
const V = {
  today() {
    const t = iso(new Date()), ev = events(t), dt = at(t),
      next = DAYS.filter(d => d > t).slice(0, !ev.length || ev[0].k === 'check' ? 2 : 1);   // 한가한 날엔 두 개
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) && !navigator.standalone;
    return {bg:'ivory', html: `
      <div class="ribbon" aria-hidden="true"></div>
      <p class="cap" aria-hidden="true">${DAYNAME[dt.getDay()]}, ${MON[dt.getMonth()].slice(0, 3)}</p>
      <h1 class="big"><span aria-hidden="true">${dt.getDate()}</span><span class="vh">오늘 ${mdw(t)}</span></h1>
      ${ev.length ? dayBlocks(t) : `<p class="lead">${next.length ? '오늘은 일정이 없어요.' : '1월 스케줄이 끝났어요.'}</p>`}
      ${next.length ? `<section><h2 class="cap">Next</h2><ul class="rows">${next.map(d => `<li><a class="row go" href="#/calendar/${d}"><span class="tx"><b>${mdw(d)}</b>${events(d).map(e => `<span class="sub" style="display:block">${esc(e.text)}</span>`).join('')}</span><span class="end dday">D-${gap(t, d)}</span></a></li>`).join('')}</ul></section>` : ''}
      ${ios ? `<section><p class="sub">Safari 공유 버튼에서 ‘홈 화면에 추가’를 누르면 앱처럼 열려요. 체크는 홈 화면 앱에 따로 저장되니 추가한 다음부터 체크해 주세요.</p></section>` : ''}`};
  },
  calendar(arg) {
    const t = iso(new Date());
    if (arg) picked = arg;
    if (!picked) picked = events(t).length ? t : (DAYS.find(d => d > t) || LAST);
    let cells = [...WD].map(w => `<span class="wd">${w}</span>`).join('') + '<span></span>'.repeat(4);
    for (let d = FIRST; d <= LAST; d = add(d, 1)) {
      const e = events(d)[0];
      cells += `<button class="day ${e ? e.k : 'none'}${d === t ? ' now' : ''}" data-day="${d}" aria-pressed="${d === picked}" aria-label="${mdw(d)}${e ? ' ' + events(d).map(x => x.label).join(', ') : ''}"><i>${at(d).getDate()}</i><small>${e ? e.label : ''}</small></button>`;
    }
    return {bg:'lavender', html: `
      <p class="cap" aria-hidden="true">2027</p>
      <h1 class="big"><span aria-hidden="true">January</span><span class="vh">1월 달력</span></h1>
      <div class="cal">${cells}</div>
      <section class="picked" aria-live="polite"><h2 class="lead" style="margin-bottom:16px">${mdw(picked)}</h2>
      ${events(picked).length ? dayBlocks(picked) : '<p class="sub">일정이 없어요.</p>'}</section>`};
  },
  scripts(arg) {
    const v = D.videos[arg - 1];
    if (v) return script(v);
    const up = D.videos.filter(v => has(`up:${v.n}`)).length;
    return {bg:'pink', html: `
      <p class="cap" aria-hidden="true">Reels</p>
      <h1 class="big"><span aria-hidden="true">13</span><span class="vh">영상별 대본 13편</span></h1>
      <p class="sub">${D.text.rhythm}, ${up ? `${up}편 올렸어요.` : '모두 13편이에요.'}</p>
      <ul class="rows" style="margin-top:20px">${D.videos.map(v => `<li><a class="row go" href="#/scripts/${v.n}"><span class="end">${pad(v.n)}</span><span class="tx"><b>${esc(v.title)}</b><span class="sub">${mdw(v.date)}, ${esc(v.format)}${has(`up:${v.n}`) ? ' <span class="dday">올렸어요</span>' : has(`shot:${v.n}`) ? ' <span class="dday">찍었어요</span>' : ''}</span></span></a></li>`).join('')}</ul>`};
  },
  shop() {
    const all = TRIPS.flatMap(t => t.keys), left = all.length - n(all);
    return {bg:'ivory', html: `
      <p class="cap" aria-hidden="true">To buy</p>
      <h1 class="big"><span aria-hidden="true">${left}</span><span class="vh">장보기, 남은 물건 ${left}개</span></h1>
      <p class="sub">${left ? `한 달 동안 살 것 ${all.length}개 중 ${left}개 남았어요.` : `${all.length}개를 모두 샀어요.`}</p>
      ${TRIPS.map(t => `<section id="trip-${t.id.replace('/', '-')}"><h2 class="lead">${mdw(t.date)} ${esc(t.store)}</h2><p class="sub" style="margin-bottom:14px">${t.vids} 영상</p>
        <ul class="rows">${t.items.map((it, i) => {
          const key = j => `buy:${t.id}:${i}:${j}`, named = [], nums = [];
          it.u.forEach((u, j) => (/^\d$/.test(u) ? nums : named).push(ck(key(j), it.u.length === 1 ? `<b style="font-weight:500">${esc(it.t)}</b>` : esc(u))));
          const sub = [it.v && `${it.v} 영상`, it.d, it.p].filter(Boolean).map(esc);
          return `<li class="item">${it.u.length > 1 ? `<p style="font-weight:500">${esc(it.t)}</p>` : `<div>${nums.join('')}</div>`}${sub.map(s => `<p class="sub"${it.u.length === 1 ? ' style="margin-left:37px"' : ''}>${s}</p>`).join('')}${it.u.length > 1 ? `<div style="margin-top:6px">${named.join('')}${nums.length ? `<div class="units">${nums.join('')}</div>` : ''}</div>` : ''}</li>`;
        }).join('')}</ul>
        ${fold(`store:${t.id}`, '매장 컷 찍을 때', keysOf(`store:${t.id}`, D.store), D.store).replace('class="fold"', 'class="fold" style="border-top:0"')}
        <p class="sum"><span>예상 금액</span><span>${t.cost}</span></p></section>`).join('')}
      <section><h2 class="cap">Budget</h2>
        ${TRIPS.map(t => `<p class="sum"><span>${md(t.date)} ${esc(t.store)}</span><span>${t.cost}</span></p>`).join('')}
        <p class="sum total"><span>합계 (추정)</span><span>${TOTAL}</span></p>
        <p class="sub" style="margin-top:16px">${esc(D.text.price)} ${esc(D.saving)}</p></section>`};
  }
};
function script(v) {
  const [hook, ...info] = v.info, tl = a => `<ol class="tl">${a.map(([t, x]) => `<li><span class="t">${t}</span><span>${fill(x)}</span></li>`).join('')}</ol>`;
  return {bg:'pink', html: `
    <a class="back" href="#/scripts">대본 목록</a>
    <h1 class="big bleed"><span aria-hidden="true">${v.n}</span><span class="vh">${v.n}번 대본</span></h1>
    <p class="lead">${esc(v.title)}</p>
    <p class="sub">${mdw(v.date)} ${D.text.time}, ${esc(v.format)}</p>
    <div class="done2">${ck(`shot:${v.n}`, '찍었어요')}${ck(`up:${v.n}`, '올렸어요')}</div>
    <section style="margin-top:32px"><h2 class="cap">Hook</h2><p class="lead">${fill(hook[1])}</p>
      ${info.map(([k, x]) => `<p class="kv"><span class="sub">${esc(k)}</span><br>${fill(x)}</p>`).join('')}
      <p class="kv"><span class="sub">매장 컷·구매</span><br>${esc(v.shop)}</p><p class="kv"><span class="sub">집 촬영</span><br>${esc(v.shoot)}</p></section>
    <section><h2 class="cap">Cut</h2><p class="sub vh">촬영 컷 순서</p>${tl(v.cuts)}</section>
    <section><h2 class="cap">Subtitle</h2><p class="sub vh">자막 전체</p>${tl(v.subs)}</section>
    <section><h2 class="cap">Caption</h2><button class="btn" data-copy="${v.n}">캡션 복사</button><pre>${fill(v.caption).replace(/#[^\s#]+/g, '<span class="tag">$&</span>')}</pre></section>
    <section>${fold(`pre:${v.n}`, '올리기 전 체크리스트', keysOf(`pre:${v.n}`, D.upload), D.upload)}</section>
    <nav class="pn" aria-label="다른 대본">${v.n > 1 ? `<a href="#/scripts/${v.n - 1}">이전 ${v.n - 1}번</a>` : '<span></span>'}${v.n < 13 ? `<a href="#/scripts/${v.n + 1}">다음 ${v.n + 1}번</a>` : ''}</nav>`};
}

/* ── 그리기 ── */
const route = () => { const [, tab, arg] = location.hash.split('/'); return [V[tab] ? tab : 'today', arg]; };
const scrolls = {}; let here = null;
function render(keep) {
  const [tab, arg] = route(), y = scrollY, r = V[tab](arg);
  $('#view').innerHTML = r.html;
  document.body.dataset.bg = r.bg;
  $('meta[name=theme-color]').content = {ivory:'#FBF8F1', pink:'#FCE4EB', lavender:'#E9E4F7'}[r.bg];
  document.querySelectorAll('#tabs a').forEach(a => a.hash === `#/${tab}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (keep) return scrollTo(0, y);
  here = location.hash;
  const el = tab === 'shop' && arg && document.getElementById(`trip-${arg}`);
  if (el) scrollTo(0, el.offsetTop - 24); else scrollTo(0, scrolls[here] || 0);
}
history.scrollRestoration = 'manual';
addEventListener('scroll', () => { if (here === location.hash) scrolls[here] = scrollY; }, {passive: true});
addEventListener('hashchange', () => render());
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(true); });

document.addEventListener('change', e => {
  const k = e.target.dataset.k; if (!k) return;
  put(k, e.target.checked); render(true);
  document.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({preventScroll: true});
});
document.addEventListener('toggle', e => { const id = e.target.dataset?.id; if (id) e.target.open ? opened.add(id) : opened.delete(id); }, true);
document.addEventListener('click', async e => {
  const day = e.target.closest('[data-day]'), copy = e.target.closest('[data-copy]');
  if (day) {
    picked = day.dataset.day;
    if (route()[1]) history.replaceState(null, '', '#/calendar'), here = location.hash;
    render(true); document.querySelector(`[data-day="${picked}"]`).focus({preventScroll: true});
    // 고른 날의 할 일이 화면 아래에 가려지지 않게 올려 준다
    const y = $('.picked').getBoundingClientRect().top - innerHeight * .58;
    if (y > 0) scrollBy({top: y, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'});
  }
  if (copy) say(await toClipboard(D.videos[copy.dataset.copy - 1].caption) ? '캡션을 복사했어요' : '복사하지 못했어요. 글을 길게 눌러 복사해 주세요');
});
async function toClipboard(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const t = Object.assign(document.createElement('textarea'), {value: text, readOnly: true});
  t.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; document.body.append(t);
  t.focus({preventScroll: true}); t.setSelectionRange(0, text.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch {}
  t.remove(); return ok;
}
let timer; function say(m) { const s = $('#say'); s.textContent = m; s.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => s.classList.remove('on'), 2000); }

render();
navigator.storage?.persist?.().catch(() => {});
}

/* ── 잠금: 내용은 locked.js에 암호문으로만 있고, 비밀번호를 넣은 기기에서만 풀린다 ── */
(async () => {
  const L = window.LOCKED, KEY = 'carameldream-key', view = document.querySelector('#view');
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const open = async raw => {
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: bytes(L.iv)}, key, bytes(L.data))));
  };
  const derive = async pw => {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.toLowerCase().replace(/[^a-z0-9]/g, '')), 'PBKDF2', false, ['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: bytes(L.salt), iterations: L.iterations}, base, 256));
  };
  const go = data => { document.body.classList.remove('locked'); start(data); };
  let saved = null; try { saved = localStorage.getItem(KEY); } catch {}
  if (saved) try { return go(await open(bytes(saved))); } catch {}
  document.body.classList.add('locked');
  view.innerHTML = `<p class="cap" aria-hidden="true">Private</p><h1 class="big"><span aria-hidden="true">c</span><span class="vh">잠긴 화면</span></h1>
    <form id="lock"><label class="lead" for="pw">비밀번호를 넣어 주세요.</label>
    <input id="pw" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go">
    <button class="btn">열기</button><p class="sub" id="no" role="alert">이 기기에서는 한 번만 넣으면 돼요.</p></form>`;
  document.querySelector('#lock').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = e.target.querySelector('button'), no = document.querySelector('#no');
    btn.disabled = true; no.textContent = '여는 중이에요.';
    try {
      const raw = await derive(document.querySelector('#pw').value), data = await open(raw);
      try { localStorage.setItem(KEY, btoa(String.fromCharCode(...raw))); } catch {}
      go(data);
    } catch { no.textContent = '비밀번호가 맞지 않아요. 다시 확인해 주세요.'; btn.disabled = false; }
  });
})();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
