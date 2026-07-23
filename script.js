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

const initialMatch = location.hash.match(/^#\/(about|projects|work)(?:\/([a-z-]+))?/);
const initial = initialMatch ? initialMatch[1] : 'home';
show(initial, false);

/* ---------- experience: list <-> detail sub-view ---------- */
const expListView = document.getElementById('expListView');
const expDetails = Array.from(document.querySelectorAll('.exp-detail'));
let tocObserver = null;

function setupToc(detailEl){
  if(tocObserver) tocObserver.disconnect();
  const links = Array.from(detailEl.querySelectorAll('.exp-toc-link'));
  const sections = Array.from(detailEl.querySelectorAll('.exp-section'));
  links.forEach(l => l.classList.remove('is-active'));
  if(!sections.length) return;
  if(!('IntersectionObserver' in window)){
    links[0].classList.add('is-active');
    return;
  }
  tocObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if(!entry.isIntersecting) return;
      links.forEach(l => l.classList.toggle('is-active', l.getAttribute('href') === '#' + entry.target.id));
    });
  }, { rootMargin: '-15% 0px -70% 0px', threshold: 0 });
  sections.forEach(s => tocObserver.observe(s));
}

function showExpDetail(slug, focusIt){
  const detail = document.getElementById('exp-' + slug);
  if(!detail || !expListView) return;
  expListView.hidden = true;
  expDetails.forEach(d => { d.hidden = (d !== detail); });
  if(location.hash !== '#/work/' + slug) history.pushState(null,'','#/work/' + slug);
  window.scrollTo({top:0});
  setupToc(detail);
  if(focusIt) detail.focus({preventScroll:true});
}

function hideExpDetail(focusIt){
  if(!expListView) return;
  expDetails.forEach(d => { d.hidden = true; });
  expListView.hidden = false;
  if(location.hash !== '#/work') history.replaceState(null,'','#/work');
  window.scrollTo({top:0});
  if(focusIt){
    const panel = document.getElementById('page-work');
    if(panel) panel.focus({preventScroll:true});
  }
}

document.querySelectorAll('.exp-row').forEach(row =>
  row.addEventListener('click', () => showExpDetail(row.dataset.exp, true))
);
document.querySelectorAll('[data-back]').forEach(btn =>
  btn.addEventListener('click', () => hideExpDetail(true))
);

if(initialMatch && initialMatch[1] === 'work' && initialMatch[2]){
  showExpDetail(initialMatch[2], false);
}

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
  if(moon) moon.style.display = light ? '' : 'none';
  if(sun) sun.style.display = light ? 'none' : '';
  if(persist) localStorage.setItem('theme', light ? 'light' : 'dark');
}
if(toggle) toggle.addEventListener('click', () => setTheme(!document.documentElement.classList.contains('light'), true));
setTheme(document.documentElement.classList.contains('light'), false);

/* ---------- live age counter ---------- */
const ageEl = document.getElementById('ageValue');
if(ageEl){
  const birth = new Date(ageEl.dataset.birth).getTime();
  const msPerYear = 1000 * 60 * 60 * 24 * 365.2421897;
  setInterval(() => {
    ageEl.textContent = ((Date.now() - birth) / msPerYear).toFixed(11);
  }, 25);
}

/* ---------- skill list -> SVG proficiency ring ---------- */
const skillBtns = Array.from(document.querySelectorAll('.skill-btn'));
const ringArc = document.getElementById('ringArc');
const skillLevel = document.getElementById('skillLevel');
if(skillBtns.length && ringArc){
  const R = 110;
  const circumference = 2 * Math.PI * R;
  ringArc.style.strokeDasharray = String(circumference);
  const applySkill = btn => {
    skillBtns.forEach(b => b.classList.toggle('is-active', b === btn));
    const arc = Number(btn.dataset.arc) / 100;
    ringArc.style.strokeDashoffset = String(circumference - arc * circumference);
    skillLevel.textContent = btn.dataset.level;
  };
  skillBtns.forEach(btn => btn.addEventListener('click', () => applySkill(btn)));
  applySkill(skillBtns.find(b => b.classList.contains('is-active')) || skillBtns[0]);
}

/* ---------- scroll-triggered: bg mood-shift + slide-in reveals ---------- */
const statsSection = document.getElementById('statsSection');
if(statsSection && 'IntersectionObserver' in window){
  const moodObserver = new IntersectionObserver(
    entries => document.body.classList.toggle('mood-shift', entries[0].isIntersecting),
    { threshold: 0.15 }
  );
  moodObserver.observe(statsSection);
}

function revealOnce(id, className, staggerChildren){
  const el = document.getElementById(id);
  if(!el || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if(!entry.isIntersecting) return;
      entry.target.classList.add(className);
      if(staggerChildren){
        Array.from(entry.target.querySelectorAll(staggerChildren)).forEach((child, i) => {
          child.style.animationDelay = `${i * 0.08}s`;
          child.classList.add('fade-in');
        });
      }
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.15 });
  observer.observe(el);
}
revealOnce('infoCol', 'slide-in-left');
revealOnce('skillsCol', 'slide-in-right', '.skill-btn');

/* ---------- scroll reveal: project cards, experience rows/sections, contact ---------- */
const revealEls = document.querySelectorAll('.reveal, .exp-section');
if(revealEls.length){
  if('IntersectionObserver' in window){
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if(!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.15 });
    revealEls.forEach(el => revealObserver.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-visible'));
  }
}
