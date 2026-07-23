/* ---------- nav scroll-spy (highlights the tab for the section in view) ---------- */
const navTabs = Array.from(document.querySelectorAll('.tab[data-scroll]'));
const spySections = navTabs
  .map(t => document.getElementById(t.dataset.scroll))
  .filter(Boolean);

function setActiveTab(id){
  navTabs.forEach(t => t.classList.toggle('is-active', t.dataset.scroll === id));
}

if(spySections.length && 'IntersectionObserver' in window){
  const spyObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if(entry.isIntersecting) setActiveTab(entry.target.id);
    });
  }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });
  spySections.forEach(s => spyObserver.observe(s));
}
setActiveTab('home');

/* ---------- experience: list -> full-screen overlay detail ---------- */
const expOverlay = document.getElementById('expOverlay');
const expDetails = Array.from(document.querySelectorAll('.exp-detail'));
let tocObserver = null;
let lastFocusedRow = null;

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
  }, { root: document.querySelector('.exp-overlay-panel'), rootMargin: '-15% 0px -70% 0px', threshold: 0 });
  sections.forEach(s => tocObserver.observe(s));
}

function openExpDetail(slug, triggerEl){
  const detail = document.getElementById('exp-' + slug);
  if(!detail || !expOverlay) return;
  lastFocusedRow = triggerEl || document.activeElement;
  expDetails.forEach(d => { d.hidden = (d !== detail); });
  expOverlay.hidden = false;
  document.body.classList.add('exp-overlay-open');
  const panel = document.querySelector('.exp-overlay-panel');
  if(panel) panel.scrollTop = 0;
  if(location.hash !== '#exp-' + slug) history.pushState(null,'','#exp-' + slug);
  setupToc(detail);
  detail.focus({preventScroll:true});
  document.addEventListener('keydown', onExpOverlayKeydown);
}

function closeExpDetail(){
  if(!expOverlay || expOverlay.hidden) return;
  expOverlay.hidden = true;
  document.body.classList.remove('exp-overlay-open');
  if(tocObserver) tocObserver.disconnect();
  if(location.hash.startsWith('#exp-')) history.pushState(null,'','#work');
  document.removeEventListener('keydown', onExpOverlayKeydown);
  if(lastFocusedRow) lastFocusedRow.focus({preventScroll:true});
}

function onExpOverlayKeydown(e){
  if(e.key === 'Escape') closeExpDetail();
}

document.querySelectorAll('.exp-row').forEach(row =>
  row.addEventListener('click', () => openExpDetail(row.dataset.exp, row))
);
document.querySelectorAll('[data-back]').forEach(el =>
  el.addEventListener('click', closeExpDetail)
);

const expHashMatch = location.hash.match(/^#exp-([a-z-]+)/);
if(expHashMatch) openExpDetail(expHashMatch[1], null);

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
