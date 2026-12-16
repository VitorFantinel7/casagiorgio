// Vitrine (cardápio), montador de caixa e comanda (carrinho) com pedido pelo WhatsApp.
import { WHATSAPP_NUMBER, WHATSAPP_DISPLAY, CART_STORAGE_KEY, FORM_STORAGE_KEY } from './config.js';
import { pictureHTML } from './picture.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const fmt = v => BRL.format(v).replace(/ /g, ' ');
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const MINUS = icon('M6 12h12'), PLUS = icon('M12 6v12M6 12h12');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const waUrl = text => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

const store = {
  get(k, fb) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* modo privado ou cota cheia */ } },
};

/** Preço de uma linha avulsa. Cookie: combo de 3 que se repete. */
export function linePrice(p, q) {
  if (p.preco == null) return 0;
  if (p.combo) { const { a_cada, tabela, valor_combo } = p.combo; return Math.floor(q / a_cada) * valor_combo + tabela[q % a_cada]; }
  return p.preco * q;
}

export async function initMenu({ onAdd } = {}) {
  // Links de WhatsApp da página (independem do cardápio carregar)
  $$('[data-wa-link]').forEach(a => a.href = `https://wa.me/${WHATSAPP_NUMBER}`);
  $$('[data-wa-display]').forEach(s => s.textContent = WHATSAPP_DISPLAY);
  $$('[data-wa-text]').forEach(a => a.href = waUrl(a.dataset.waText));

  const [menu, images] = await Promise.all([
    fetch('data/menu.json').then(r => r.json()),
    fetch('data/images.json').then(r => r.json()),
  ]);
  const P = menu.produtos, CX = menu.caixa;
  const byId = Object.fromEntries(P.map(p => [p.id, p]));

  // Estado: itens avulsos + caixas montadas
  const saved = store.get(CART_STORAGE_KEY, {});
  const cart = { items: saved.items || {}, caixas: Array.isArray(saved.caixas) ? saved.caixas : [] };
  for (const id in cart.items) if (!byId[id] || !(cart.items[id] > 0)) delete cart.items[id];
  cart.caixas = cart.caixas.filter(c => Array.isArray(c) && c.length === CX.tamanho && c.every(id => byId[id]));
  const save = () => store.set(CART_STORAGE_KEY, cart);

  const grid = $('[data-menu]'), filters = $('[data-filters]'), fab = $('[data-cart-open]'), toast = $('[data-toast]');
  let filter = 'Todos';

  /* ---------- Vitrine ---------- */
  filters.innerHTML = ['Todos', ...menu.categorias].map(c =>
    `<button class="tab" type="button" aria-pressed="${c === filter}" data-cat="${esc(c)}">${esc(c)}</button>`).join('') +
    `<a class="tab" href="#caixa">Monte sua caixa</a>`;
  filters.addEventListener('click', e => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    filter = b.dataset.cat;
    $$('[data-cat]', filters).forEach(x => x.setAttribute('aria-pressed', x === b));
    renderShelf();
  });

  function windowHTML(p) {
    if (p.cat === 'Boxes') return `<div class="item__win item__win--box"><svg viewBox="0 0 400 400" aria-hidden="true"><use href="#selo"/></svg></div>`;
    const id = p.img[0];
    if (p.janela === 'escura') return `<div class="item__win item__win--night">${pictureHTML(id, images[id], { sizes: '(min-width: 64em) 15rem, 60vw' })}</div>`;
    return `<div class="item__win">${pictureHTML(id, images[id], { sizes: '(min-width: 80em) 18rem, (min-width: 48em) 45vw, 92vw' })}</div>`;
  }
  function priceHTML(p) {
    if (p.preco == null) return `<p class="price price--ask">Sob consulta<em>valor combinado no WhatsApp</em></p>`;
    const extra = p.combo ? `<em>2 por ${fmt(p.combo.tabela[2])} · 3 por ${fmt(p.combo.valor_combo)}</em>` : '';
    return `<p class="price"><small>R$</small>${p.preco}${extra}</p>`;
  }
  function stepHTML(id, q, nome) {
    return `<div class="step${q ? '' : ' is-empty'}" role="group" aria-label="Quantidade de ${esc(nome)}">
      <button type="button" data-step="-1" aria-label="Tirar um ${esc(nome)}">${MINUS}</button>
      <output aria-live="polite">${q}</output>
      <button type="button" data-step="1" aria-label="Adicionar ${esc(nome)}">${PLUS}</button></div>`;
  }
  function renderShelf() {
    const list = P.filter(p => filter === 'Todos' || p.cat === filter);
    grid.innerHTML = list.map((p, i) => `
      <article class="item reveal" data-id="${p.id}" style="--d:${Math.min(i, 5) * 0.07}s">
        ${p.selo ? `<span class="item__badge">${esc(p.selo)}</span>` : ''}
        ${windowHTML(p)}
        <div class="item__tag">
          <h3>${esc(p.nome)}</h3>
          <p class="item__desc">${esc(p.desc)}</p>
          <div class="item__row">${priceHTML(p)}${stepHTML(p.id, cart.items[p.id] || 0, p.nome)}</div>
        </div>
      </article>`).join('');
    document.dispatchEvent(new CustomEvent('menu:rendered'));
  }
  grid.addEventListener('click', e => {
    const b = e.target.closest('[data-step]'); if (!b) return;
    const item = b.closest('[data-id]');
    change(item.dataset.id, +b.dataset.step, $('.item__win img, .item__win svg', item));
  });

  function change(id, delta, flyFrom) {
    const q = Math.max(0, (cart.items[id] || 0) + delta);
    if (q) cart.items[id] = q; else delete cart.items[id];
    save(); syncItem(id); renderCart();
    if (delta > 0) added(`${byId[id].nome} na comanda`, flyFrom);
  }
  function syncItem(id) {
    const el = grid.querySelector(`[data-id="${id}"]`); if (!el) return;
    const q = cart.items[id] || 0, st = $('.step', el), out = $('output', st);
    st.classList.toggle('is-empty', !q);
    out.textContent = q; out.classList.remove('bump'); void out.offsetWidth; out.classList.add('bump');
  }

  /* ---------- Animação: o produto voa até o selo da comanda ---------- */
  function added(msg, from) {
    showToast(msg); onAdd?.();
    if (!from || reduced()) { pulse(); return; }
    requestAnimationFrame(() => {
      const a = from.getBoundingClientRect(), target = $('svg', fab).getBoundingClientRect();
      const size = Math.min(a.width, a.height, 160);
      const fly = document.createElement('figure');
      fly.className = 'flyer';
      fly.style.cssText = `left:${a.left + a.width / 2 - size / 2}px;top:${a.top + a.height / 2 - size / 2}px;width:${size}px;height:${size}px`;
      fly.innerHTML = from.tagName === 'IMG' ? `<img src="${from.currentSrc || from.src}" alt="">` : from.outerHTML;
      document.body.append(fly);
      const dx = target.left + target.width / 2 - (a.left + a.width / 2), dy = target.top + target.height / 2 - (a.top + a.height / 2);
      fly.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 140}px) scale(.7) rotate(-20deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx}px, ${dy}px) scale(.12) rotate(-60deg)`, opacity: .4 },
      ], { duration: 800, easing: 'cubic-bezier(.45,0,.4,1)' }).onfinish = () => { fly.remove(); pulse(); };
    });
  }
  function pulse() { fab.classList.remove('pulse'); void fab.offsetWidth; fab.classList.add('pulse'); }
  let toastT;
  function showToast(msg) { toast.textContent = msg; toast.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('is-on'), 1800); }

  /* ---------- Montador de caixa ---------- */
  const flavorsEl = $('[data-flavors]'), crate = $('[data-crate]'), slots = $$('.crate__slot', crate);
  const statusEl = $('[data-box-status]'), addBox = $('[data-box-add]');
  let box = [];
  const cutOf = id => byId[id].img[0] + '-cut';
  const isSpecial = id => id !== CX.tradicional;
  const faixa = ids => { const n = ids.filter(isSpecial).length; return CX.faixas.find(f => n <= f.ate_especiais); };
  const boxLabel = ids => {
    const count = {}; ids.forEach(id => count[byId[id].curto] = (count[byId[id].curto] || 0) + 1);
    return Object.entries(count).map(([n, c]) => c > 1 ? `${c} ${n}` : n).join(', ');
  };
  flavorsEl.innerHTML = CX.sabores.map(id => {
    const p = byId[id];
    return `<button class="flavor" type="button" data-flavor="${id}" aria-label="Colocar ${esc(p.nome)} na caixa">
      ${pictureHTML(cutOf(id), images[cutOf(id)], { sizes: '3.4rem', alt: '' })}
      <span><b>${esc(p.curto)}</b><small>${isSpecial(id) ? 'especial' : 'tradicional'}</small></span>
      <i class="flavor__n" data-n></i></button>`;
  }).join('');
  flavorsEl.addEventListener('click', e => {
    const b = e.target.closest('[data-flavor]'); if (!b || box.length >= CX.tamanho) return;
    box.push(b.dataset.flavor); renderBox(box.length - 1);
  });
  crate.addEventListener('click', e => {
    const b = e.target.closest('[data-slot]'); if (!b) return;
    box.splice(+b.dataset.slot, 1); renderBox();
  });
  $('[data-box-clear]').addEventListener('click', () => { box = []; renderBox(); });
  addBox.addEventListener('click', () => {
    if (box.length !== CX.tamanho) return;
    cart.caixas.push(box); box = []; save(); renderCart();
    added('Caixa na comanda', $('.crate__box', crate)); renderBox();
  });
  function renderBox(justAdded = -1) {
    slots.forEach((s, i) => {
      const id = box[i];
      if (!id) { s.innerHTML = ''; return; }
      if (i === justAdded || !s.firstElementChild || s.firstElementChild.dataset.id !== id) {
        s.innerHTML = `<button class="bun" type="button" tabindex="-1" data-slot="${i}" data-id="${id}">${pictureHTML(cutOf(id), images[cutOf(id)], { sizes: '8rem', alt: '' })}</button>`;
      }
      s.firstElementChild.dataset.slot = i;
    });
    $$('[data-flavor]', flavorsEl).forEach(b => {
      const n = box.filter(x => x === b.dataset.flavor).length;
      $('[data-n]', b).textContent = n || '';
      b.disabled = box.length >= CX.tamanho;
    });
    const n = box.length, f = faixa(box);
    statusEl.textContent = n === 0 ? 'Sua caixa está vazia. Toque nos sabores.'
      : n < CX.tamanho ? `${n} de ${CX.tamanho} na caixa. Faltam ${CX.tamanho - n}.`
      : `${f.nome} · ${fmt(f.preco)}`;
    addBox.disabled = n !== CX.tamanho;
  }
  renderBox();

  /* ---------- Comanda ---------- */
  function totals() {
    let n = 0, t = 0, consulta = false;
    for (const [id, q] of Object.entries(cart.items)) { n += q; t += linePrice(byId[id], q); if (byId[id].preco == null) consulta = true; }
    for (const c of cart.caixas) { n += 1; t += faixa(c).preco; }
    return { n, t, consulta };
  }
  const list = $('[data-cart-list]'), drawer = $('#comanda'), panel = $('.drawer__panel', drawer);
  $('[data-ticket-date]').textContent = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

  function renderCart() {
    const { n, t, consulta } = totals();
    $('[data-cart-count]').textContent = n;
    $('[data-cart-total]').textContent = fmt(t);
    $('[data-cart-sum]').textContent = consulta ? `${fmt(t)} + a combinar` : fmt(t);
    fab.hidden = n === 0 && !drawer.classList.contains('is-open');
    fab.setAttribute('aria-label', `Abrir comanda: ${n} ${n === 1 ? 'item' : 'itens'}, ${fmt(t)}`);
    const rows = [
      ...Object.entries(cart.items).map(([id, q]) => {
        const p = byId[id];
        return `<li data-id="${id}"><div class="line__top"><span class="line__name">${q}x ${esc(p.nome)}</span><i class="line__dots"></i><span class="line__price">${p.preco == null ? 'a combinar' : fmt(linePrice(p, q))}</span></div>
          <div class="line__meta"><span>${p.preco == null ? 'sob consulta' : p.combo ? 'combo a cada 3' : fmt(p.preco) + ' cada'}</span>${stepHTML(id, q, p.nome)}</div></li>`;
      }),
      ...cart.caixas.map((c, i) => {
        const f = faixa(c);
        return `<li data-box="${i}"><div class="line__top"><span class="line__name">1x ${esc(f.nome)}</span><i class="line__dots"></i><span class="line__price">${fmt(f.preco)}</span></div>
          <div class="line__meta"><span>${esc(boxLabel(c))}</span><button class="line__remove" type="button" data-remove-box="${i}">Remover</button></div></li>`;
      }),
    ];
    list.innerHTML = rows.length ? rows.join('') : `<li class="empty">A comanda está vazia. Escolha algo na vitrine.</li>`;
  }
  list.addEventListener('click', e => {
    const rm = e.target.closest('[data-remove-box]');
    if (rm) { cart.caixas.splice(+rm.dataset.removeBox, 1); save(); renderCart(); (list.querySelector('button') || $('#f-nome')).focus(); return; }
    const b = e.target.closest('[data-step]'); if (!b) return;
    const id = b.closest('[data-id]').dataset.id;
    change(id, +b.dataset.step);
    (list.querySelector(`[data-id="${id}"] [data-step="${b.dataset.step}"]`) || list.querySelector('button') || $('#f-nome')).focus();
  });

  let lastFocus = null;
  const others = () => [$('main'), $('[data-nav]'), $('footer'), fab];
  const focusables = () => $$('a[href], button:not([disabled]), input:not([disabled]), textarea, [tabindex]:not([tabindex="-1"])', panel).filter(el => !el.closest('[hidden]'));
  function openDrawer() {
    lastFocus = document.activeElement;
    drawer.hidden = false; requestAnimationFrame(() => drawer.classList.add('is-open'));
    document.documentElement.style.overflow = 'hidden';
    others().forEach(el => el.inert = true);
    setTimeout(() => (focusables()[1] || panel).focus(), 80);
  }
  function closeDrawer() {
    drawer.classList.remove('is-open');
    document.documentElement.style.overflow = '';
    others().forEach(el => el.inert = false);
    setTimeout(() => { drawer.hidden = true; renderCart(); }, 500);
    lastFocus?.focus?.();
  }
  fab.addEventListener('click', openDrawer);
  $$('[data-cart-close]', drawer).forEach(b => b.addEventListener('click', closeDrawer));
  drawer.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); closeDrawer(); return; }
    if (e.key !== 'Tab') return;
    const f = focusables(); if (!f.length) return;
    const first = f[0], last = f.at(-1);
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  $$('[data-add]').forEach(b => b.addEventListener('click', () => {
    change(b.dataset.add, 1, b.closest('.giftbox')?.querySelector('.giftbox__lid svg') || b);
    setTimeout(openDrawer, reduced() ? 0 : 850);
  }));

  /* ---------- Formulário e mensagem ---------- */
  const form = $('[data-order-form]'), addrField = $('[data-address-field]'), addr = $('#f-end'), date = $('#f-data');
  const client = store.get(FORM_STORAGE_KEY, {});
  if (client.nome) form.nome.value = client.nome;
  if (client.endereco) addr.value = client.endereco;
  if (client.receber) { const r = $$('input[name="receber"]', form).find(x => x.value === client.receber); if (r) r.checked = true; }
  const now = new Date(), pad = n => String(n).padStart(2, '0');
  date.min = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const needsAddress = () => form.receber.value !== 'Retirada';
  const syncAddress = () => { addrField.hidden = !needsAddress(); addr.required = needsAddress(); };
  form.addEventListener('change', e => { if (e.target.name === 'receber') syncAddress(); });
  syncAddress();
  const setErr = (input, msg) => { $('#' + input.getAttribute('aria-describedby')).textContent = msg; input.setAttribute('aria-invalid', msg ? 'true' : 'false'); return !msg; };
  form.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') setErr(e.target, ''); });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const err = $('[data-form-err]'), { n, t, consulta } = totals();
    const nome = form.nome.value.trim(), endereco = addr.value.trim(), obs = form.obs.value.trim(), d = date.value;
    const ok = [
      setErr(form.nome, nome.length < 2 ? 'Informe seu nome.' : ''),
      setErr(addr, needsAddress() && endereco.length < 5 ? 'Informe o endereço para entrega.' : ''),
      setErr(date, !d ? 'Escolha a data desejada.' : d < date.min ? 'Escolha uma data a partir de hoje.' : ''),
    ];
    err.textContent = n ? '' : 'Adicione pelo menos um item à comanda.';
    if (!n || ok.includes(false)) { (form.querySelector('[aria-invalid="true"]') || err).focus?.(); return; }
    store.set(FORM_STORAGE_KEY, { nome, endereco, receber: form.receber.value });

    const L = ['Olá, Casa Giorgio! 😊', `Me chamo *${nome}* e gostaria de fazer um pedido:`, ''];
    for (const [id, q] of Object.entries(cart.items)) { const p = byId[id]; L.push(`• ${q}x ${p.nome} — ${p.preco == null ? 'sob consulta' : fmt(linePrice(p, q))}`); }
    for (const c of cart.caixas) { const f = faixa(c); L.push(`• 1x ${f.nome} (${boxLabel(c)}) — ${fmt(f.preco)}`); }
    L.push('', `*Total:* ${fmt(t)}${consulta ? ' + itens sob consulta' : ''}`, `*Receber:* ${form.receber.value}`);
    if (needsAddress()) L.push(`*Endereço:* ${endereco}`);
    L.push(`*Data desejada:* ${d.split('-').reverse().join('/')}`);
    if (obs) L.push(`*Obs:* ${obs}`);
    L.push('', 'Aguardo a confirmação. Obrigado! 🤎');
    window.open(waUrl(L.join('\n')), '_blank', 'noopener');
  });

  renderShelf();
  renderCart();
}
