import { initFx } from './fx.js';
import { initMenu } from './cart.js';

// Tema claro/escuro (respeita o sistema até o usuário escolher)
const root = document.documentElement;
document.querySelector('[data-theme-toggle]')?.addEventListener('click', () => {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('casagiorgio:tema', root.dataset.theme); } catch { /* sem storage */ }
});

requestAnimationFrame(() => document.body.classList.add('is-loaded'));
initFx();
initMenu().catch(err => {
  console.error(err);
  document.querySelector('[data-menu]').innerHTML =
    '<p>Não foi possível carregar o cardápio. Chame a gente no WhatsApp: (51) 8053-1366.</p>';
});
