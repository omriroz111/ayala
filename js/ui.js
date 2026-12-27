// Every screen over the canvas. Texts go in with textContent only; markup below is constant drawings.
import { SOURCE, QUESTIONS, CREDITS } from './questions.js';
const g = window.gsap, LET = ['א', 'ב', 'ג', 'ד'];
const svg = (d, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true">${d}</svg>`;
const IC = { ok: svg('<path d="m4.500 13 5 5L19.500 6.500"/>'), no: svg('<path d="M6 6l12 12M18 6 6 18"/>'), next: svg('<path d="M15.500 4.500 8 12l7.500 7.500"/>'), prev: svg('<path d="m8.500 4.500 7.500 7.500-7.500 7.500"/>'),
  snd: svg('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500Z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>'), mute: svg('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500Z"/><path d="m16 9.500 5 5M21 9.500l-5 5"/>'),
  full: svg('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'), log: svg('<path d="M12 6.500C10 5 7 4.500 3.500 4.800v13.500c3.500-.3 6.500.2 8.500 1.700 2-1.500 5-2 8.500-1.700V4.800C17 4.500 14 5 12 6.500Zm0 0V20"/>') };
const WAVE = svg('<path d="M0 12h60l6-7 7 14 8-18 7 20 6-9h40l6-7 7 14 8-18 7 20 6-9h100"/>', '0 0 280 24').replace('<svg', '<svg preserveAspectRatio="xMaxYMid slice"');
// line drawings for the log
const PIC = [
  // a peanut, spiky grains, and the body's guard on alert
  svg('<g stroke="#ffc446"><path d="M66 38c15-9 33 2 32 19-.4 8 2 11 7 17 11 14 3 34-15 36-19 2-33-15-29-32 1.500-7-.5-10-4-15-6-9-1-20 9-25Z"/><path d="M72 50c6-4 14-1 16 5M76 84c2-7 10-10 17-7M82 98h.1M92 90h.1M80 62h.1"/></g><path d="M128 74h34m-10-9 10 9-10 9" stroke="#fff"/><path d="M222 28c17 11 31 14 45 14 2 36-13 62-45 78-32-16-47-42-45-78 14 0 28-3 45-14Z"/><path d="M222 56v26M222 97v.1" stroke="#ff6a4d" stroke-width="7"/><g stroke="#ff5fc0"><circle cx="34" cy="34" r="8"/><path d="M34 20v-5M34 53v-5M20 34h-5M53 34h-5M24 24l-4-4M44 44l4 4M44 24l4-4M24 44l-4 4"/><circle cx="132" cy="122" r="7"/><path d="M132 110v-5M132 139v-5M120 122h-5M149 122h-5M123 113l-3-3M141 131l3 3M141 113l3-3M123 131l-3 3"/></g>', '0 0 290 148'),
  // the four systems: lungs, heart, stomach, brain
  svg('<g stroke="#6dfbff"><path d="M44 24v36M44 46 32 60M44 46l12 14"/><path d="M32 48c-12 5-20 25-19 46 .3 8 8 9 14 5 7-4 9-9 9-18V56c0-6-1-9-4-8ZM56 48c12 5 20 25 19 46-.3 8-8 9-14 5-7-4-9-9-9-18V56c0-6 1-9 4-8Z"/></g><path stroke="#ff5f7e" d="M112 102C93 88 86 77 87 64c1-10 9-15 16-12 5 2 8 5 9 10 1-5 4-8 9-10 7-3 15 2 16 12 1 13-6 24-25 38Z"/><path stroke="#fff" d="M93 74h10l4-8 6 16 4-8h12"/><path stroke="#c8ff4a" d="M166 28c0 14 2 18 6 22 6-9 22-9 28 3 8 18-3 45-24 47-12 1-18-6-23-6-4 0-5 5-5 10M156 28c0 20 0 27-3 37M172 74c5 3 9 3 13 0M164 86h.1M188 60h.1"/><g stroke="#ff9fe0"><path d="M246 40c-11-6-23 1-22 12-9 4-10 17-2 22-2 12 10 18 19 12 2 5 5 7 5 14M246 40c11-6 23 1 22 12 9 4 10 17 2 22 2 12-10 18-19 12-2 5-5 7-5 14M246 40v46"/><path d="M232 56c5-1 8 2 8 6M260 56c-5-1-8 2-8 6M230 74c4 0 7-2 8-5M262 74c-4 0-7-2-8-5"/></g>', '0 6 290 110'),
  // two pens: small and green for a child, large and yellow for an adult
  svg('<g stroke="#4dff8f"><circle cx="58" cy="60" r="13"/><path d="M36 118c0-24 8-36 22-36s22 12 22 36"/><rect x="98" y="58" width="22" height="50" rx="6"/><path d="M103 58v-9h12v9M104 108v9h10v-9M103 74h12M103 82h12"/></g><g stroke="#ffd23c"><circle cx="196" cy="36" r="16"/><path d="M168 118c0-38 10-58 28-58s28 20 28 58"/><rect x="242" y="34" width="28" height="70" rx="7"/><path d="M248 34V22h16v12M250 104v13h12v-13M248 54h16M248 64h16"/></g><path stroke="#5b6bb8" d="M144 24v96" stroke-dasharray="2 9"/>', '0 10 290 122'),
  // a trembling hand, a fast heart, a dizzy head and sweat
  svg('<g stroke="#ff7fd0"><path d="M36 92V54c0-7 9-7 9 0V40c0-7 10-7 10 0v-3c0-7 10-7 10 0v6c0-7 9-7 9 0v34c4-7 13-8 14-2-6 12-9 25-20 31-13 6-32 2-32-14Z"/><path d="M22 52c-5 6-5 12 0 18M100 40c5 6 5 12 0 18M14 58c-2 3-2 5 0 8M108 46c2 3 2 5 0 8"/></g><path stroke="#ff5f7e" d="M152 100c-18-13-25-24-24-36 1-9 9-14 15-11 5 2 8 5 9 9 1-4 4-7 9-9 6-3 14 2 15 11 1 12-6 23-24 36Z"/><path stroke="#fff" d="m118 78h16l5-12 8 26 7-20 5 10h22"/><g stroke="#8fd0ff"><circle cx="238" cy="76" r="27"/><path d="M229 73a3 3 0 1 1-4-2c5-2 9 6 3 9M251 73a3 3 0 1 1-4-2c5-2 9 6 3 9M228 90c4-4 6 3 10 0s6 3 10 0"/><path stroke="#ffc446" d="M204 60c3-9 9-16 17-19m-1 8 2-9-9-1M272 60c-3-9-9-16-17-19m1 8-2-9 9-1M276 88c-4 6-5 8-5 11a5 5 0 0 0 10 0c0-3-1-5-5-11Z"/></g>', '0 18 290 100'),
];
const COL = ['#ffc446', '#6dfbff', '#4dff8f', '#ff7fd0'];
const NODES = [[50, 41], [38, 62], [55, 84], [80, 78], [55, 65]];
const el = (tag, cls, ...k) => { const n = document.createElement(tag); if (cls) n[cls[0] === '#' ? 'id' : 'className'] = cls.replace('#', ''); for (const x of k) if (x != null) n.append(x); return n; };
const ico = (h) => { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstChild; };

export function makeUI(root, on) {
  const btn = (txt, icon, fn, cls = 'btn') => { const b = el('button', cls, txt); if (icon) b.append(ico(icon)); b.type = 'button'; b.addEventListener('click', (e) => { e.stopPropagation(); if (e.detail) b.blur(); on.click && on.click(); fn(b); }); return b; };
  const vig = el('div', '#vig'), flash = el('div', '#flash');
  // loading
  const bar = el('i'), loadP = el('p', '', 'מכינים את הצוללת'), load = el('div', '#load', loadP, el('div', '', bar)); load.classList.add('scr');
  // title
  const word = (h, ...w) => { w.forEach((t, k) => { const s = el('span', 'w' + k, t); s.dataset.t = t; h.append(s, k < w.length - 1 ? ' ' : ''); }); return h; };
  const cred = () => { const p = el('p', 'cred', 'יצרו: '); p.append(el('b', '', CREDITS)); return p; };
  const title = el('div', '#title', el('div', '', word(el('h1'), 'צוללת', 'הצלה'), el('h2', '', el('b', '', 'משימה בתוך הגוף'), el('span', '', 'אלרגיה ואנאפילקסיס'))), el('footer', '', btn('יוצאים לדרך', IC.next, () => on.start()), cred())); title.classList.add('scr');
  // story
  const sB = el('b'), sI = el('i'), sP = el('p'), story = el('div', '#story', el('div', 'tag', sB, sI), sP, el('small', '', 'לחצו להמשך')); story.classList.add('pan');
  // question + explanation
  const num = el('span'), h = el('h2'), ans = el('div', '#ans'), qPan = el('div', 'pan', el('div', 'num', num, ico(WAVE)), h, ans);
  const ver = el('div', 'ver'), rt = el('p', 'rt2'), exp = el('p', 'exp'), nextB = btn('', IC.next, () => on.next()), xPan = el('div', 'pan', ver, rt, exp, nextB), card = el('div', '#card', qPan, xPan);
  // map
  const map = el('div', '#map'); map.classList.add('pan');
  map.append(ico(`<svg viewBox="8 2 84 132"><path class="bd" d="M50 6c9 0 14 6 14 14 0 7-3 12-7 15v4c12 2 21 5 24 14 3 11 5 28 7 43 1 6-6 8-8 2l-9-30-1 20 1 42H29l1-42-1-20-9 30c-2 6-9 4-8-2 2-15 4-32 7-43 3-9 12-12 24-14v-4c-4-3-7-8-7-15 0-8 5-14 14-14Z" transform="translate(0 0)"/><path class="rt" d="M50 22 L50 41 L38 62 L55 84 L80 78 L55 65"/>${NODES.map(([x, y]) => `<circle class="nd" cx="${x}" cy="${y}" r="5"/>`).join('')}</svg>`));
  const nds = [...map.querySelectorAll('.nd')];
  // log
  const spread = el('div', 'spread'), nav = el('nav'), log = el('div', '#log', (() => { const t = el('header', '', 'יומן המשימה: '); t.append(el('span', '', 'קוראים ביחד לפני שיוצאים')); return t; })(), spread, nav); log.classList.add('scr');
  let pageNo = 0;
  const turn = (d) => { pageNo = d; spread.replaceChildren(...[0, 1].map((k) => { const i = d * 2 + k, p = el('div', 'pg', el('h3', '', el('i', '', String(i + 1)), SOURCE[i].heading)); p.classList.add('pan'); p.style.setProperty('--c', COL[i]); const c = el('div', 'pic'); c.append(ico(PIC[i])); p.append(c, el('p', '', SOURCE[i].text)); return p; }));
    nav.replaceChildren(...(d ? [btn('חזרה', '', () => turn(0), 'btn soft'), btn(on.logMode() ? 'חזרה לשאלה' : 'קראנו, צוללים!', IC.next, () => on.logDone())] : [btn('העמוד הבא', IC.next, () => turn(1))]));
    g.fromTo(spread.children[0], { rotationY: 62, opacity: 0 }, { rotationY: 0, opacity: 1, duration: .55, ease: 'power3.out' }); g.fromTo(spread.children[1], { rotationY: -62, opacity: 0 }, { rotationY: 0, opacity: 1, duration: .55, ease: 'power3.out' }); g.from(spread.querySelectorAll('.pic svg'), { scale: .8, opacity: 0, duration: .5, delay: .25, stagger: .12, ease: 'back.out(1.6)' }); };
  // end
  const eH = el('h2'), eS = el('p', 'sc'), eR = el('div', 'rows'), end = el('div', '#end', el('div', 'pan', eH, eS, eR, el('p', 'tip', 'במקרה אמיתי: נותנים אפיפן ומתקשרים מיד למד״א, 101.'), btn('משחקים שוב', IC.next, () => on.again()), cred())); end.classList.add('scr');
  // tools
  const mB = btn('', IC.snd, (b) => { const m = on.mute(); b.classList.toggle('off', m); b.replaceChildren(ico(m ? IC.mute : IC.snd)); }, ''), fB = btn('', IC.full, () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); }, ''), lB = btn('', IC.log, () => on.openLog(), '');
  mB.setAttribute('aria-label', 'השתקה'); fB.setAttribute('aria-label', 'מסך מלא'); lB.setAttribute('aria-label', 'יומן המשימה');
  const tools = el('div', '#tools', mB, fB, lB);
  root.append(vig, flash, map, story, card, title, end, log, load, tools);
  const ALL = [title, story, card, log, end, map, lB]; ALL.forEach((n) => { n.hidden = true; });
  const show = (n, from, to = {}) => { g.killTweensOf(n); n.hidden = false; g.fromTo(n, { opacity: 0, x: 0, y: 0, scale: 1, ...from }, { opacity: 1, x: 0, y: 0, scale: 1, duration: .55, ease: 'power3.out', ...to }); };
  const hide = (n, to = {}) => { if (n.hidden) return; g.killTweensOf(n); g.to(n, { opacity: 0, duration: .28, ease: 'power2.in', ...to, onComplete: () => { n.hidden = true; } }); };
  return {
    loading(k) { bar.style.width = Math.round(k * 100) + '%'; if (k >= 1) hide(load, { duration: .6 }); },
    title(v) { v ? (show(title, {}), g.fromTo(title.children[0], { y: -60 }, { y: 0, duration: .9, ease: 'power3.out' }), g.fromTo(title.children[1], { y: 60 }, { y: 0, duration: .9, ease: 'power3.out' })) : hide(title); },
    log(v) { if (v) { turn(0); show(log, {}); } else hide(log); },
    logBtn(v) { lB.hidden = !v; },
    story({ name, story: t, n }) { sB.textContent = name; sI.textContent = n ? `תחנה ${n} מתוך ${QUESTIONS.length}` : ''; sI.hidden = !n; sP.textContent = t; show(story, { y: 120 }, { ease: 'back.out(1.2)' }); },
    hideStory() { hide(story, { y: 80 }); },
    question(i) { const q = QUESTIONS[i]; num.textContent = `שאלה ${i + 1} מתוך ${QUESTIONS.length}`; h.textContent = q.question; ans.classList.remove('done');
      ans.replaceChildren(...q.answers.map((t, k) => { const b = btn('', '', () => on.answer(k), 'a'); b.replaceChildren(el('b', '', LET[k]), el('span', '', t)); return b; }));
      qPan.hidden = false; xPan.hidden = true; g.set(qPan, { opacity: 1, x: 0 }); show(card, { x: innerWidth * .4 }); g.fromTo(ans.children, { x: 80, opacity: 0 }, { x: 0, opacity: 1, duration: .4, delay: .25, stagger: .08, ease: 'power3.out', clearProps: 'transform' }); },
    reveal(k, c) { ans.classList.add('done'); [...ans.children].forEach((b, i) => { b.disabled = true; if (i === c) { b.classList.add('ok'); b.firstChild.replaceChildren(ico(IC.ok)); g.fromTo(b, { scale: 1 }, { scale: 1.035, duration: .18, yoyo: true, repeat: 3 }); } else if (i === k) { b.classList.add('no'); b.firstChild.replaceChildren(ico(IC.no)); g.fromTo(b, { x: -9 }, { x: 0, duration: .5, ease: 'elastic.out(1.6,.25)' }); } else g.to(b, { opacity: .32, duration: .3 }); }); },
    hideCard(fast) { hide(card, { x: innerWidth * .35, duration: fast ? .01 : .4 }); },
    explain(i, ok) { const q = QUESTIONS[i]; xPan.classList.toggle('bad', !ok); ver.replaceChildren(ico(ok ? IC.ok : IC.no), ok ? 'נכון! האזור נרגע' : 'לא נכון, הצוות מתקן'); rt.replaceChildren(); if (!ok) { rt.append(el('em', '', 'התשובה הנכונה: '), q.answers[q.correct]); } rt.hidden = ok; exp.textContent = q.explain; nextB.firstChild.textContent = i === QUESTIONS.length - 1 ? 'לסיום המשימה' : 'לתחנה הבאה'; qPan.hidden = true; xPan.hidden = false; show(card, { x: innerWidth * .4 }); },
    map(i, res) { if (i == null) { hide(map); return; } if (map.hidden) show(map, { x: -120 }); nds.forEach((n, k) => { n.setAttribute('class', 'nd ' + (res[k] === true ? 'ok' : res[k] === false ? 'bad' : k === i ? 'now' : '')); n.setAttribute('r', k === i ? 7 : 5); }); },
    end(res) { const n = res.filter(Boolean).length; eH.textContent = 'רון ניצל!'; eS.replaceChildren('עניתם נכון ב־', el('b', '', String(n)), ` מתוך ${res.length} תחנות.`, el('br'), (n === res.length ? 'צוות מושלם!' : n >= 3 ? 'כל הכבוד לצוות!' : 'שווה לקרוא שוב את היומן ולנסות.'));
      eR.replaceChildren(...res.map((r, i) => { const d = el('div', r ? '' : 'no'); d.append(ico(r ? IC.ok : IC.no), QUESTIONS[i].place); return d; })); show(end, { x: innerWidth * .3 }); g.from(eR.children, { scale: 0, duration: .5, delay: .5, stagger: .12, ease: 'back.out(2)' }); },
    hideEnd() { hide(end); },
    alarm(n = 3) { g.killTweensOf(flash); g.fromTo(flash, { opacity: 0 }, { opacity: 1, duration: .28, yoyo: true, repeat: n * 2 - 1, ease: 'sine.inOut' }); },
  };
}
