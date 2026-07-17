/* ---------- routing (tab pages) ---------- */
const tabs = Array.from(document.querySelectorAll('.tab'));
const pages = document.querySelectorAll('.page');

function show(page, focusPanel){
  pages.forEach(p => p.classList.toggle('active', p.id === 'page-' + page));
  tabs.forEach(t => t.setAttribute('aria-selected', String(t.dataset.page === page)));
  window.scrollTo({top:0});
  if(location.hash !== '#/' + page) history.replaceState(null,'','#/' + page);
  if(focusPanel){
    const panel = document.getElementById('page-' + page);
    if(panel) panel.focus({preventScroll:true});
  }
}

tabs.forEach((t, i) => {
  t.addEventListener('click', () => show(t.dataset.page, true));
  t.addEventListener('keydown', e => {
    if(e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    next.focus();
    show(next.dataset.page, false);
  });
});

document.querySelectorAll('[data-goto]').forEach(a =>
  a.addEventListener('click', e => { e.preventDefault(); show(a.dataset.goto, true); })
);

const initial = (location.hash.match(/^#\/(about|projects|work)/) || [,'home'])[1];
show(initial, false);

/* ---------- multilingual typewriter (TR / AR / EN / FR) ---------- */
const words = ['Merhaba','مرحبا','Hello','Bonjour','Selam','Hi there','Salut'];
const typedEl = document.getElementById('typed');
let wi = 0, ci = 0, deleting = false;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
function tick(){
  const w = words[wi];
  if(!deleting){
    ci++;
    typedEl.textContent = w.slice(0,ci);
    if(ci === w.length){ deleting = true; setTimeout(tick, 1600); return; }
    setTimeout(tick, 110);
  } else {
    ci--;
    typedEl.textContent = w.slice(0,ci);
    if(ci === 0){ deleting = false; wi = (wi+1) % words.length; setTimeout(tick, 350); return; }
    setTimeout(tick, 55);
  }
}
if(reduced){ typedEl.textContent = 'Merhaba'; } else { tick(); }

/* ---------- dark / light toggle (persisted) ---------- */
const toggle = document.getElementById('themeToggle');
const moon = document.getElementById('iconMoon');
const sun = document.getElementById('iconSun');
function setTheme(light, persist){
  document.documentElement.classList.toggle('light', light);
  moon.style.display = light ? '' : 'none';
  sun.style.display = light ? 'none' : '';
  if(persist) localStorage.setItem('theme', light ? 'light' : 'dark');
}
toggle.addEventListener('click', () => setTheme(!document.documentElement.classList.contains('light'), true));
setTheme(document.documentElement.classList.contains('light'), false);
