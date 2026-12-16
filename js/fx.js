// Cenas de scroll e interação. Um único loop rAF; só transform, opacity e variáveis CSS.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - Math.pow(1 - t, 3);
const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const span = (p, a, b) => clamp((p - a) / (b - a));

export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const fineHover = matchMedia('(hover: hover) and (pointer: fine)');

let vw = innerWidth, vh = innerHeight, sy = scrollY;
addEventListener('resize', () => { vw = innerWidth; vh = innerHeight; }, { passive: true });
addEventListener('scroll', () => { sy = scrollY; }, { passive: true });
let mx = 0, my = 0; // ponteiro normalizado -0.5..0.5
if (fineHover.matches) addEventListener('pointermove', e => { mx = e.clientX / vw - .5; my = e.clientY / vh - .5; }, { passive: true });

const tasks = [];
function loop(t) { for (const fn of tasks) fn(t); requestAnimationFrame(loop); }
const progress = el => { const r = el.getBoundingClientRect(); return { r, p: clamp(-r.top / Math.max(1, r.height - vh)), on: r.bottom > 0 && r.top < vh }; };

/* ---------- Revelação ---------- */
let io;
export function observeReveals(root = document) {
  io ??= new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .1 });
  $$('.reveal:not(.is-in)', root).forEach(el => io.observe(el));
}

/* ---------- Hero: o selo vira porta ---------- */
function hero() {
  const sec = $('[data-hero]'); if (!sec) return;
  const stage = $('.hero__stage', sec), seal = $('[data-seal]'), orbit = $('.hero__orbit', seal), foot = $('[data-hero-foot]'), cue = $('.hero__cue', sec);
  const door = $('[data-door]'), inner = $('.door__inner', door);
  const props = $$('[data-depth]', sec).map(el => ({ el, z: +el.dataset.depth, s: el.classList.contains('prop--b') || el.classList.contains('prop--c') ? 1 : -1 }));
  const light = document.createElement('div'); light.className = 'hero__light'; stage.prepend(light);
  let x = 0, y = 0;
  tasks.push(t => {
    const { p, on } = progress(sec); if (!on) return;
    x = lerp(x, mx, .06); y = lerp(y, my, .06);
    light.style.transform = `translate3d(${(x + .5) * vw}px, ${(y + .5) * vh}px, 0)`;
    // rodapé do hero sai primeiro
    const f = span(p, 0, .12);
    foot.style.opacity = cue.style.opacity = 1 - f;
    foot.style.transform = `translateY(${f * 40}px)`;
    // selo: gira o anel, cresce, e a porta creme abre do centro
    const grow = easeIO(span(p, .05, .7));
    const scale = 1 + grow * 1.4;
    seal.style.transform = `translate3d(${x * -14}px, ${y * -10}px, 0) scale(${scale})`;
    seal.style.opacity = 1 - span(p, .55, .72);
    orbit.style.transform = `rotate(${t * .006 + p * 220}deg)`;
    const R = seal.offsetWidth / 2, rect = seal.getBoundingClientRect();
    const cy = (rect.top + rect.height / 2) / vh * 100;
    const r1 = R * scale * .8, rMax = Math.hypot(vw, vh);
    const r = p < .14 ? 0 : p < .36 ? lerp(0, r1, ease(span(p, .14, .36))) : lerp(r1, rMax, easeIO(span(p, .36, .8)));
    door.style.clipPath = `circle(${r.toFixed(1)}px at 50% ${cy.toFixed(2)}%)`;
    inner.style.setProperty('--in', ease(span(p, .2, .7)).toFixed(3));
    // objetos da mesa: mouse + afastam-se do centro no scroll
    for (const { el, z, s } of props) {
      const out = grow * z * 3.2;
      el.style.transform = `translate3d(${x * z * .5 + s * out}px, ${y * z * .5 + s * out * .6}px, 0)`;
    }
  });
}

/* ---------- Fitas: andam com o scroll, em sentidos opostos ---------- */
function ribbons() {
  const tracks = $$('.ribbon__track').map(el => ({ el, dir: +el.dataset.dir }));
  const wrap = $('[data-ribbons]'); if (!wrap) return;
  let v = 0, last = sy, off = 0;
  tasks.push(() => {
    const d = sy - last; last = sy;
    v = lerp(v, d, .1); off += .5 + Math.abs(v) * .6;          // deriva lenta + aceleração pelo scroll
    const r = wrap.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
    for (const { el, dir } of tracks) {
      const half = el.scrollWidth / 2 || 1, m = off % half;
      el.style.transform = `translate3d(${dir > 0 ? -m : m - half}px,0,0)`;
    }
  });
}

/* ---------- Tampa do box abre no scroll ---------- */
function lid() {
  const sec = $('[data-lid]'); if (!sec) return;
  tasks.push(() => {
    const { p, on } = progress(sec); if (!on) return;
    sec.style.setProperty('--open', easeIO(span(p, .08, .55)).toFixed(3));
  });
}

/* ---------- Parallax das fotos e selo do rodapé ---------- */
function parallax() {
  const els = $$('[data-parallax]').map(el => ({ el, k: +el.dataset.parallax }));
  const ghost = $('[data-ghost]');
  tasks.push(() => {
    for (const { el, k } of els) {
      const r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) continue;
      el.style.translate = `0 ${(((r.top + r.height / 2) - vh / 2) / vh * k * 260).toFixed(1)}px`;
    }
    if (ghost) ghost.style.transform = `rotate(${(sy * .03).toFixed(2)}deg)`;
  });
}

/* ---------- Janelas da vitrine: tilt 3D + brilho seguindo o cursor ---------- */
function tilt() {
  if (!fineHover.matches) return;
  const grid = $('[data-menu]'); if (!grid) return;
  let cur = null, px = 0, py = 0, frame = 0;
  const reset = w => { if (!w) return; w.classList.remove('is-tilting'); w.style.setProperty('--rx', '0deg'); w.style.setProperty('--ry', '0deg'); w.style.setProperty('--glare', '0'); };
  grid.addEventListener('pointermove', e => {
    const w = e.target.closest('.item')?.querySelector('.item__win') || null;
    if (w !== cur) { reset(cur); cur = w; }
    if (!w) return; px = e.clientX; py = e.clientY;
    frame ||= requestAnimationFrame(() => {
      frame = 0; if (!cur) return;
      const r = cur.getBoundingClientRect(), x = clamp((px - r.left) / r.width), y = clamp((py - r.top) / r.height);
      cur.classList.add('is-tilting');
      cur.style.setProperty('--ry', `${(x - .5) * 10}deg`); cur.style.setProperty('--rx', `${(.5 - y) * 8}deg`);
      cur.style.setProperty('--gx', `${x * 100}%`); cur.style.setProperty('--gy', `${y * 100}%`); cur.style.setProperty('--glare', '1');
    });
  });
  grid.addEventListener('pointerleave', () => { reset(cur); cur = null; });
}

/* ---------- Botões magnéticos ---------- */
function magnetic() {
  if (!fineHover.matches) return;
  $$('[data-magnetic]').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.setProperty('--bx', `${(e.clientX - r.left - r.width / 2) * .2}px`); b.style.setProperty('--by', `${(e.clientY - r.top - r.height / 2) * .3}px`); });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--bx', '0px'); b.style.setProperty('--by', '0px'); });
  });
}

/* ---------- Navegação: cor conforme a seção, some ao descer ---------- */
function nav() {
  const n = $('[data-nav]'), darks = $$('[data-dark]'), hero = $('[data-hero]');
  let last = -1;
  tasks.push(() => {
    const y = 36;
    let dark = darks.some(el => { const r = el.getBoundingClientRect(); return r.top <= y && r.bottom >= y; });
    const hp = hero ? progress(hero).p : 1;
    if (hero && hero.getBoundingClientRect().bottom > y && hp > .5 && !reduced.matches) dark = false; // a porta creme já cobriu
    n.classList.toggle('on-dark', dark);
    n.classList.toggle('at-top', hero && hp < .3 && hero.getBoundingClientRect().top > -vh);
    n.classList.toggle('is-solid', sy > vh * 2.4 || (reduced.matches && sy > 30));
    if (sy !== last) { n.classList.toggle('is-hidden', sy > last && sy > vh * 2.6 && !n.contains(document.activeElement)); last = sy; }
  });
}

export function initFx() {
  $$('.placa, .note, .stamp, .builder__panel, .print').forEach(el => el.classList.add('reveal'));
  observeReveals();
  document.addEventListener('menu:rendered', () => observeReveals($('[data-menu]')));
  nav();
  if (!reduced.matches) { hero(); ribbons(); lid(); parallax(); tilt(); magnetic(); }
  requestAnimationFrame(loop);
}
