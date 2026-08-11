/* ---------- platform detection, for the mobile "back" button's iOS/Android styling ---------- */
(function(){
  const ua = navigator.userAgent || '';
  if(/iPhone|iPad|iPod/.test(ua)) document.documentElement.classList.add('is-ios');
  else if(/Android/.test(ua)) document.documentElement.classList.add('is-android');
})();

/* ---------- keep --nav-h in sync with the real (possibly wrapped) nav height ---------- */
const navEl = document.querySelector('nav.nav-enter');
function syncNavHeight(){
  if(navEl) document.documentElement.style.setProperty('--nav-h', navEl.offsetHeight + 'px');
}
syncNavHeight();
window.addEventListener('resize', syncNavHeight);
if(document.fonts && document.fonts.ready){
  document.fonts.ready.then(() => {
    syncNavHeight();
    /* tab widths depend on the loaded webfont's metrics — recompute the sliding pill's
       position/width once those settle, or an early measurement (pre-font-swap) can leave
       it a few px off the actual tab it's supposed to sit behind */
    const active = navTabs.find(t => t.classList.contains('is-active') && navRight && navRight.contains(t));
    moveNavPillIndicator(active);
  });
}

/* ---------- page app: 5-page view-switcher with slide transitions ---------- */
const pageOrder = ['home', 'about', 'projects', 'work', 'contact'];
const pagesTrack = document.getElementById('pagesTrack');
const navTabs = Array.from(document.querySelectorAll('.tab[data-scroll]'));
const navMobileLinks = Array.from(document.querySelectorAll('.nav-mobile-link[data-scroll]'));
const navBurger = document.getElementById('navBurger');
const navMobileMenu = document.getElementById('navMobileMenu');
const navPillIndicator = document.getElementById('navPillIndicator');
const navRight = document.querySelector('.nav-right');
let currentPageIndex = 0;

function moveNavPillIndicator(activeTab){
  if(!navPillIndicator || !navRight) return;
  /* the brand/home link shares the .tab class but lives outside .nav-right — there's no
     pill to slide to on the home page, so just collapse the indicator away */
  if(!activeTab || !navRight.contains(activeTab)){
    navPillIndicator.style.width = '0px';
    return;
  }
  const tabRect = activeTab.getBoundingClientRect();
  const wrapRect = navRight.getBoundingClientRect();
  navPillIndicator.style.width = tabRect.width + 'px';
  navPillIndicator.style.transform = `translateX(${tabRect.left - wrapRect.left - 6}px)`;
}

function setActiveTab(id){
  navTabs.forEach(t => t.classList.toggle('is-active', t.dataset.scroll === id));
  moveNavPillIndicator(navTabs.find(t => t.dataset.scroll === id && navRight.contains(t)));
  navMobileLinks.forEach(l => l.classList.toggle('is-active', l.dataset.scroll === id));
}
window.addEventListener('resize', () => {
  const active = navTabs.find(t => t.classList.contains('is-active') && navRight && navRight.contains(t));
  moveNavPillIndicator(active);
});

function goToPage(id, silent){
  const idx = pageOrder.indexOf(id);
  if(idx === -1 || !pagesTrack) return;
  currentPageIndex = idx;
  pagesTrack.style.transform = `translateY(-${idx * (100 / pageOrder.length)}%)`;
  /* each .app-page scrolls independently (overflow-y:auto) -- reset the incoming
     page's own scroll position so returning to it doesn't leave it mid-scroll
     from a previous visit */
  const targetPage = document.getElementById(id);
  if(targetPage) targetPage.scrollTop = 0;
  setActiveTab(id);
  const dotGrid = document.getElementById('dotGrid');
  /* Projects and Experience don't show the dot-field background at all --
     everywhere else (Home, About, Contact) keeps it */
  if(dotGrid) dotGrid.classList.toggle('is-visible', id !== 'projects' && id !== 'work');
  if(window.setDotFieldMode){
    const shapeMode = id === 'about' ? 'portrait' : id === 'projects' ? 'drone' : id === 'work' ? 'experience' : 'grid';
    window.setDotFieldMode(shapeMode);
  }
  if(id === 'contact') runContactTypewriter();
  if(!silent && location.hash !== '#' + id) history.pushState(null, '', '#' + id);
}

/* ---------- contact: typewriter reveal, triggered the first time the page is shown ----------
   there's no real document scroll to hook an IntersectionObserver to here -- goToPage()
   firing with id==='contact' (from a nav click or a boundary-scroll transition) IS the
   "this page just became visible" signal on this site's translateY-track architecture. */
let contactTypewriterDone = false;
function runContactTypewriter(){
  const el = document.getElementById('contact-typewriter');
  if(!el || contactTypewriterDone) return;
  contactTypewriterDone = true;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const fullHTML = el.innerHTML;
  /* lock in the fully-typed layout's height up front so the button below never
     jumps around as shorter, still-typing text reflows to fewer lines */
  el.style.minHeight = el.offsetHeight + 'px';
  el.innerHTML = '';

  let i = 0;
  function step(){
    if(i >= fullHTML.length){ el.style.minHeight = ''; return; }
    /* a '<' means a whole tag (e.g. <strong>, </strong>) starts here -- consume it
       in one step so it never gets printed as literal characters on screen */
    let justEndedSentence = false;
    if(fullHTML[i] === '<'){
      const close = fullHTML.indexOf('>', i);
      i = close === -1 ? fullHTML.length : close + 1;
    } else {
      justEndedSentence = '.!?'.includes(fullHTML[i]) && (fullHTML[i + 1] === ' ' || fullHTML[i + 1] === undefined);
      i += 1;
    }
    el.innerHTML = fullHTML.slice(0, i);
    setTimeout(step, justEndedSentence ? 420 : 32);
  }
  step();
}

navTabs.forEach(t => t.addEventListener('click', e => {
  e.preventDefault();
  goToPage(t.dataset.scroll);
}));

/* mobile hamburger: toggles a full-screen overlay menu; picking a link there
   navigates exactly like a desktop tab click, then closes the overlay */
function setMobileMenuOpen(open){
  if(!navBurger || !navMobileMenu) return;
  navBurger.setAttribute('aria-expanded', String(open));
  navMobileMenu.hidden = !open;
}
if(navBurger){
  navBurger.addEventListener('click', () => {
    setMobileMenuOpen(navBurger.getAttribute('aria-expanded') !== 'true');
  });
}
navMobileLinks.forEach(link => link.addEventListener('click', e => {
  e.preventDefault();
  goToPage(link.dataset.scroll);
  setMobileMenuOpen(false);
}));

let initialPageId = 'home';
const initialHash = location.hash.slice(1);
if(initialHash.startsWith('exp-')) initialPageId = 'work';
else if(pageOrder.includes(initialHash)) initialPageId = initialHash;

/* skip the transition for the very first positioning: if this runs before web fonts
   finish loading, an animated % transform interpolates against stale nav/page metrics
   and settles at the wrong pixel offset once fonts reflow mid-transition */
if(pagesTrack) pagesTrack.style.transition = 'none';
goToPage(initialPageId, true);
if(pagesTrack) requestAnimationFrame(() => requestAnimationFrame(() => { pagesTrack.style.transition = ''; }));

/* ---------- experience: list <-> full-page detail view (same page, in place) ---------- */
const expListView = document.getElementById('expListView');
const expDetailView = document.getElementById('expDetailView');
const expBackBtn = document.getElementById('expBackBtn');
const workPage = document.getElementById('work');

/* on mobile only, keep #expBackBtn's DOM position moving with the viewport crossing
   768px: .pages-track is a transformed ancestor of everything on every page, which
   breaks position:fixed/sticky for anything left inside it (see the comment beside
   the button in index.html) -- moving the same node out to the body root, only when
   the mobile CSS that makes it position:fixed is actually in effect, sidesteps that
   entirely while leaving desktop's in-flow layout completely untouched. */
const expBackBtnHomeParent = expBackBtn ? expBackBtn.parentElement : null;
const expBackBtnHomeNext = expBackBtn ? expBackBtn.nextSibling : null;
const mobileBackBtnQuery = window.matchMedia('(max-width:768px)');
function placeExpBackBtn(){
  if(!expBackBtn) return;
  if(mobileBackBtnQuery.matches){
    if(expBackBtn.parentElement !== document.body) document.body.appendChild(expBackBtn);
  } else if(expBackBtnHomeParent && expBackBtn.parentElement !== expBackBtnHomeParent){
    expBackBtnHomeParent.insertBefore(expBackBtn, expBackBtnHomeNext);
  }
}
placeExpBackBtn();
mobileBackBtnQuery.addEventListener('change', placeExpBackBtn);
const expDetails = Array.from(document.querySelectorAll('.exp-detail'));
let tocScrollHandler = null;
let lastFocusedRow = null;

/* position-based scrollspy: walk the sections and pick the last one whose top has
   crossed the "active line" near the top of the viewport. This is driven directly by
   scroll position rather than IntersectionObserver's threshold bands, which fail once
   the remaining sections are shorter than one viewport and the container is scrolled
   to its max — a very common case for a short last section like "Thanks".

   With short, closely-packed sections, several can land above the active line at once
   (e.g. clicking "Company" can scroll far enough that "Role" also crosses the line),
   which would silently relabel the active link to something the user didn't click. To
   keep clicks authoritative, a click sets its own link active immediately and briefly
   suppresses scroll-driven updates until the resulting scroll (native anchor jump) settles. */
function setupToc(detailEl){
  if(tocScrollHandler){ workPage.removeEventListener('scroll', tocScrollHandler); tocScrollHandler = null; }
  const links = Array.from(detailEl.querySelectorAll('.exp-toc-link'));
  const sections = Array.from(detailEl.querySelectorAll('.exp-section'));
  links.forEach(l => l.classList.remove('is-active'));
  if(!sections.length) return;

  let suppressUntil = 0;

  function setActive(section){
    links.forEach(l => l.classList.toggle('is-active', l.getAttribute('href') === '#' + section.id));
  }

  function updateActive(){
    if(Date.now() < suppressUntil) return;
    const containerTop = workPage.getBoundingClientRect().top;
    const activeLine = containerTop + workPage.clientHeight * 0.3;
    const atBottom = workPage.scrollTop + workPage.clientHeight >= workPage.scrollHeight - 4;
    let active = sections[0];
    if(atBottom){
      active = sections[sections.length - 1];
    } else {
      for(const s of sections){
        if(s.getBoundingClientRect().top <= activeLine) active = s;
        else break;
      }
    }
    setActive(active);
  }

  links.forEach(link => {
    link.addEventListener('click', () => {
      const section = sections.find(s => '#' + s.id === link.getAttribute('href'));
      if(section) setActive(section);
      suppressUntil = Date.now() + 700;
    });
  });

  tocScrollHandler = () => updateActive();
  workPage.addEventListener('scroll', tocScrollHandler, { passive: true });
  updateActive();
}

function openExpDetail(slug, triggerEl){
  const detail = document.getElementById('exp-' + slug);
  if(!detail || !expListView || !expDetailView) return;
  lastFocusedRow = triggerEl || document.activeElement;
  expDetails.forEach(d => { d.hidden = (d !== detail); });
  expListView.hidden = true;
  expDetailView.hidden = false;
  if(expBackBtn) expBackBtn.hidden = false;
  if(workPage) workPage.scrollTop = 0;
  if(location.hash !== '#exp-' + slug) history.pushState(null,'','#exp-' + slug);
  setupToc(detail);
  detail.focus({preventScroll:true});
  document.addEventListener('keydown', onExpDetailKeydown);
}

function closeExpDetail(){
  if(!expDetailView || expDetailView.hidden) return;
  expDetailView.hidden = true;
  expListView.hidden = false;
  if(expBackBtn) expBackBtn.hidden = true;
  if(workPage) workPage.scrollTop = 0;
  if(tocScrollHandler){ workPage.removeEventListener('scroll', tocScrollHandler); tocScrollHandler = null; }
  if(location.hash.startsWith('#exp-')) history.pushState(null,'','#work');
  document.removeEventListener('keydown', onExpDetailKeydown);
  if(lastFocusedRow) lastFocusedRow.focus({preventScroll:true});
}

function onExpDetailKeydown(e){
  if(e.key === 'Escape') closeExpDetail();
}

/* the timeline summary is always visible now (no accordion) -- "Read full story"
   is the only interactive control left, opening the existing full-page detail view */
document.querySelectorAll('.timeline-readmore').forEach(btn =>
  btn.addEventListener('click', () => openExpDetail(btn.dataset.exp, btn))
);
document.querySelectorAll('[data-back]').forEach(el =>
  el.addEventListener('click', closeExpDetail)
);

const expHashMatch = location.hash.match(/^#exp-([a-z-]+)/);
if(expHashMatch) openExpDetail(expHashMatch[1], null);

/* ---------- projects: plain alternating showcase, no in-site detail pages ----------
   project links now go straight to GitHub/external (or show a pending note), so
   there's no grid<->detail view-switching or gallery carousel left to wire up here. */

/* ---------- ASELSAN experience detail: touch-swipe gallery (CSS scroll-snap) ----------
   all slides sit in one flex row (.exp-carousel-track) and the browser's native
   scroll-snap does the sliding on touch; arrows (desktop-only, hidden on mobile in
   CSS) and dots just scroll the track by one slide via scrollIntoView. A scroll
   listener keeps the dots/caption in sync with wherever the user actually swiped to. */
const aselsanGalleryCaptions = [
  'At the ASELSAN campus entrance sign',
  'With the HBT team',
  'Outside the HBT Sector Presidency building',
  'With fellow interns',
  'Group photo with the wider HBT team',
];
const aselsanGalleryTrack = document.getElementById('aselsanGalleryTrack');
const aselsanGalleryCaption = document.getElementById('aselsanGalleryCaption');
const aselsanGalleryPrev = document.getElementById('aselsanGalleryPrev');
const aselsanGalleryNext = document.getElementById('aselsanGalleryNext');
const aselsanGalleryDots = document.getElementById('aselsanGalleryDots');
const aselsanSlides = aselsanGalleryTrack ? Array.from(aselsanGalleryTrack.children) : [];
let aselsanGalleryIndex = 0;

if(aselsanGalleryDots){
  aselsanGalleryDots.innerHTML = aselsanSlides.map((_, i) =>
    `<button type="button" class="exp-carousel-dot${i === 0 ? ' is-active' : ''}" aria-label="Go to image ${i + 1}"></button>`
  ).join('');
}
const aselsanGalleryDotEls = aselsanGalleryDots ? Array.from(aselsanGalleryDots.children) : [];

function goToAselsanSlide(i){
  if(!aselsanSlides.length) return;
  const idx = (i + aselsanSlides.length) % aselsanSlides.length;
  aselsanSlides[idx].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
}
function setAselsanActiveIndex(idx){
  if(idx === aselsanGalleryIndex) return;
  aselsanGalleryIndex = idx;
  if(aselsanGalleryCaption) aselsanGalleryCaption.textContent = aselsanGalleryCaptions[idx];
  aselsanGalleryDotEls.forEach((d, i) => d.classList.toggle('is-active', i === idx));
}
if(aselsanGalleryTrack && aselsanSlides.length){
  let aselsanScrollTimer;
  aselsanGalleryTrack.addEventListener('scroll', () => {
    clearTimeout(aselsanScrollTimer);
    aselsanScrollTimer = setTimeout(() => {
      const idx = Math.round(aselsanGalleryTrack.scrollLeft / aselsanGalleryTrack.clientWidth);
      setAselsanActiveIndex(Math.max(0, Math.min(aselsanSlides.length - 1, idx)));
    }, 100);
  }, { passive: true });
}
if(aselsanGalleryPrev) aselsanGalleryPrev.addEventListener('click', e => { e.stopPropagation(); goToAselsanSlide(aselsanGalleryIndex - 1); });
if(aselsanGalleryNext) aselsanGalleryNext.addEventListener('click', e => { e.stopPropagation(); goToAselsanSlide(aselsanGalleryIndex + 1); });
aselsanGalleryDotEls.forEach((dot, i) => dot.addEventListener('click', e => { e.stopPropagation(); goToAselsanSlide(i); }));

/* ---------- intro overlay: black opening screen flashing through four languages
   (see About's honors list), then an SVG <path> morphs -- via requestAnimationFrame
   and a hand-rolled cubic-bezier easing, not a CSS transition -- pulling the shape's
   bottom edge into a convex curve as the whole thing lifts off the top of the
   screen, then releases the hero's marquee/avatar/pill/role entrance together. */
(function(){
  const overlay = document.getElementById('introOverlay');
  const introWordEl = document.getElementById('introWord');
  const introSvg = document.getElementById('introSvg');
  const introPath = document.getElementById('introPath');
  const marqueeTrack = document.getElementById('heroMarqueeTrack');
  const heroPill = document.getElementById('heroPill');
  const heroRole = document.getElementById('heroRole');
  const heroAvatar = document.getElementById('heroAvatar');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function revealHero(){
    if(marqueeTrack) marqueeTrack.classList.add('marquee-running');
    if(heroPill) heroPill.classList.add('anim-in');
    if(heroRole) heroRole.classList.add('anim-in');
    if(heroAvatar) heroAvatar.classList.add('anim-in');
  }

  if(!overlay || !introWordEl || !introSvg || !introPath){ revealHero(); return; }

  if(reduced){
    overlay.remove();
    revealHero();
    return;
  }

  /* numeric cubic-bezier solver (Newton-Raphson) -- CSS's easing curves aren't
     available to plain JS, so this reproduces cubic-bezier(0.76, 0, 0.24, 1) for
     use inside the rAF loop driving the path morph. */
  function cubicBezierEase(x1, y1, x2, y2){
    function bezierX(t){ const mt = 1 - t; return 3*mt*mt*t*x1 + 3*mt*t*t*x2 + t*t*t; }
    function bezierY(t){ const mt = 1 - t; return 3*mt*mt*t*y1 + 3*mt*t*t*y2 + t*t*t; }
    function bezierXDerivative(t){ const mt = 1 - t; return 3*mt*mt*x1 + 6*mt*t*(x2-x1) + 3*t*t*(1-x2); }
    return function(x){
      let t = x;
      for(let i = 0; i < 8; i++){
        const dx = bezierX(t) - x;
        const d = bezierXDerivative(t);
        if(Math.abs(d) < 1e-6) break;
        t -= dx / d;
      }
      return bezierY(Math.min(1, Math.max(0, t)));
    };
  }
  const ease = cubicBezierEase(0.76, 0, 0.24, 1);

  function rectPath(w, h){
    return `M0,0 L${w},0 L${w},${h} Q${w/2},${h} 0,${h} Z`;
  }

  function setInitialPath(){
    const w = window.innerWidth, h = window.innerHeight;
    introSvg.setAttribute('width', w);
    introSvg.setAttribute('height', h);
    introPath.setAttribute('d', rectPath(w, h));
  }
  setInitialPath();
  window.addEventListener('resize', () => { if(document.body.contains(overlay)) setInitialPath(); });

  /* State 1 (p=0): flat rectangle covering the screen.
     State 2 (mid-animation): corners have risen well above the fold while the
     bottom-center control point lags behind them, bulging the curve downward.
     State 3 (p=1): corners and control point both reach y=0 together (the lag
     collapses back to zero) while the top edge has already moved to y=-h, so the
     whole shape -- now flattened again -- sits fully above the viewport. */
  function morphExit(){
    const w = window.innerWidth, h = window.innerHeight;
    const duration = 1000;
    const start = performance.now();

    function frame(now){
      const raw = Math.min(1, (now - start) / duration);
      const p = ease(raw);
      const topY = -h * p * 1.05;
      const cornerY = h * (1 - p);
      const lag = h * 0.16 * 4 * p * (1 - p); /* parabola: 0 at p=0 and p=1, peaks mid-flight */
      const controlY = cornerY + lag;
      introPath.setAttribute('d', `M0,${topY} L${w},${topY} L${w},${cornerY} Q${w/2},${controlY} 0,${cornerY} Z`);
      if(raw < 1){
        requestAnimationFrame(frame);
      } else {
        overlay.remove();
      }
    }
    requestAnimationFrame(frame);
  }

  function fadeOutText(){
    introWordEl.classList.add('is-hidden');
    setTimeout(() => {
      revealHero();
      morphExit();
    }, 300);
  }

  const introWords = ['• مرحباً', '• Bonjour', '• Merhaba', '• Hello'];
  let wi = 0;
  introWordEl.textContent = introWords[0];

  function flashNext(){
    setTimeout(() => {
      wi++;
      if(wi < introWords.length){
        introWordEl.textContent = introWords[wi];
        flashNext();
      } else {
        setTimeout(fadeOutText, 500);
      }
    }, 190);
  }
  flashNext();
})();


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

/* ---------- skill pills -> detail card (SVG ring + level, fade+scale on change) ---------- */
const skillPills = Array.from(document.querySelectorAll('.skill-pill'));
const skillDetailCard = document.getElementById('skillDetailCard');
const skillDetailName = document.getElementById('skillDetailName');
const ringArc = document.getElementById('ringArc');
const skillLevel = document.getElementById('skillLevel');
if(skillPills.length && ringArc){
  const R = 110;
  const circumference = 2 * Math.PI * R;
  ringArc.style.strokeDasharray = String(circumference);
  const applySkill = pill => {
    skillPills.forEach(p => p.classList.toggle('is-active', p === pill));
    const arc = Number(pill.dataset.arc) / 100;
    ringArc.style.strokeDashoffset = String(circumference - arc * circumference);
    skillLevel.textContent = pill.dataset.level;
    if(skillDetailName) skillDetailName.textContent = pill.dataset.skill;
    if(skillDetailCard){
      skillDetailCard.classList.remove('is-visible');
      void skillDetailCard.offsetWidth; /* restart the animation on each click */
      skillDetailCard.classList.add('is-visible');
    }
  };
  skillPills.forEach(pill => pill.addEventListener('click', () => applySkill(pill)));
  applySkill(skillPills.find(p => p.classList.contains('is-active')) || skillPills[0]);
}

/* ---------- scroll-triggered slide-in reveals ---------- */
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
revealOnce('skillsCol', 'slide-in-right', '.skill-pill');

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

/* ---------- unified dot-field background: one persistent set of dots that lives
   behind Home (uniform grid), About (halftone portrait from me2.jpg), Projects
   (halftone diagram from projectBackgrond.png), and Experience (halftone graph
   from ExperienceGraph.png, with crisp overlay labels). Navigating between pages
   doesn't cross-fade separate canvases -- the same dots ease from one shape's slot
   to the next (or fade out if unused there), so each shape visibly assembles out of
   dots pulled from across the whole page, and dissolves back the same way. --------- */
(function(){
  const canvas = document.getElementById('dotGrid');
  if(!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const GRID_SPACING = 10;
  const SHAPE_SPACING = 6;
  const GRID_R = 1.6;
  const MAX_SHAPE_R = 2.6;
  const RADIUS = 100;
  const PUSH = 14;
  const EASE = 0.09;
  const GLOW_RADIUS = 340;
  const GRID_ALPHA_MIN = 0.03;
  const GRID_ALPHA_MAX = 0.6;
  const SHAPE_ALPHA_MIN = 0.16;
  const SHAPE_ALPHA_MAX = 0.55;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let w = 0, h = 0;
  let mouse = { x: -9999, y: -9999 };
  let dots = [];
  const activeTab = document.querySelector('.tab.is-active');
  const initialScroll = activeTab ? activeTab.dataset.scroll : 'home';
  let mode = initialScroll === 'about' ? 'portrait'
    : initialScroll === 'projects' ? 'drone'
    : initialScroll === 'work' ? 'experience'
    : 'grid';
  let readyCount = 0;
  let textAlpha = 0;
  let experienceBox = null;
  let portraitBoxB = null;

  /* ---- About dot-portrait viewport-threshold transfer: "state A" is the transparent
     placeholder inline next to the About text; "state B" is a pair of geometric
     "<"/">" brackets flanking the viewport (see assignBrackets/bracketPoint below).
     Each assigned portrait dot already carries its state-B absolute position
     (bracketX/Y/R, split half-and-half between the two brackets); state A is
     derived each frame from the placeholder's LIVE bounding box (it moves with
     normal page scroll, no separate scroll-progress bookkeeping needed), using the
     dot's normalized (u,v) position within state B's own portrait sampling box
     (portraitBoxB) so its state-A placement still matches its original facial
     feature. Per dot, not globally: once that dot's state-A screenY would sit
     above the header, it individually flips to its state-B bracket position -- the
     existing spring/ease physics on d.x/d.y/d.r carries it smoothly from one to
     the other, so scrolling reads as "wiping" dots off the scrolling portrait row
     by row and reassembling them into the two brackets at the screen edges. ---- */
  const aboutPhotoPlaceholder = document.getElementById('about-photo-placeholder');

  const portraitImg = new Image();
  portraitImg.src = 'assets/me2.jpg';
  portraitImg.onload = () => { readyCount++; buildField(); };

  const droneImg = new Image();
  droneImg.src = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBAUEBAYFBQUGBgYHCQ4JCQgICRINDQoOFRIWFhUSFBQXGiEcFxgfGRQUHScdHyIjJSUlFhwpLCgkKyEkJST/2wBDAQYGBgkICREJCREkGBQYJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCT/wAARCALsBkADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD5WPU/Wig9T9aKACiiigAooooAKKKKACiiigAooo7UAFFFFABR+NFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFHeikPWgB60jfepA2KM5OaACiiigAooooAKKKKACiiigAooooAKKKKACiiigAxQaBSnpQISiiigYUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABSdutLTlTIzmgBh+tHelIxSd6AFooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooATFLg0UtABuOMVJBdSW0qyxkBl6VFRQBe1LWLnVHR7jaSowMDFUt+eo4pDSUAFFFHegAxRilooATHvRiloPSgBKckhQ5GQabRQA95WkGGJJ9aYaKKACilAzQRigAFFIKWgAooooAKKKKACiiigAooooAKKKKACj6UUA4NAC7WxnFJUnm/KR61GKAClpKKACjFFFACqpbOO1JtOeeKfFJsz70jvu7UAIVxjBzSH60Cg0AKHZOhq8mrsunGyMYKkk7s1nmigBc+1KDTaUUAFFFFABRRRQAUUUUAGKKKKACiiigA/GiiigAoxminRRmQnHagQzvS0MpVsGgjAFAwopKWgAooooAXNJ1opOnNADgue9W3s4FtkkE+XYZK46VUBp25ce9ADSuD1pKmklRlAAxioaACiiigAooooAKKKKAAUUCloAMUlLSUAB6n60UHqfrRQAUUUUAFFFFABRRRQAUUUUAFHaiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKM0UAFFFFABRRRQAUUUZoAKKKKACiiigAooooAKKKKACiiigAopaDQISgUUCgANFBooAKKKM0DCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoozRQAUUUUAFFFFABRRRQAUUUUAFKGIGKSigAPNJS0UAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFJS0UAJ9KOlKo55qWKN5SdqbgKAIutAyTgDNK42nFLE21s0ANIYdRSZqWRyx6VHigAooooAKAM0UZxQA4cUjHNJmjNABRRRQAUUUUAFFFFABRRRQAUUUUAFFGaKACjPtRSUALn2opB1pc0AFA5opB1oAXFFLRQIB1p7AAUyjdnigBMYoNB5ooGFGKKKACiiigAooooAKKKM0AFGKTvTh1oEJ70VcimgW3KsvzeuKq9c4FAxtFFFABQKU0lAgpUdkPynGaSigYpO45NIaKKACiiigAooooAKO2KKKAExS59qTvRQApbPbFFJSigAooooAKKKKACiiigAoz7UUUAGaKKKAA9T9aM0HqfrRQAZooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAopKKAFooooAM0UUUAFFFFABRRRQAUUUUAGaM0UUAFFFFAAeaKKKACiilFAgoxRSUALgUlHNFAwozRRQAmaUc0nelHFADto25pgNOJ4po60ALRRRQAmaU9KWNC7YoZdpwaAE7UUHgUlAC0UUUAC5JxUrQbVzmogcfWnMz45oAbRSUtABRmiigAzRmiigAooooAKKKKACiiigAzR3oooAD0opT0pKBBRRRQMM0ZoooAKKKKACikooAWiikoAWjNFFABRRRQAUUUUAFFFFABmiiigAooooAKTNKaAKADNFKwxSUAGaKKKADNGaKKACiiigAooooAKKKKAANjNS293Jbbth6jBqGigBWYsSTQv3hSUq9RQA4hipPJxSFccVpW+pxRaZJaPbqXY8P6Vnk5HvQA3FFFB6UCEpKWigYmKXGKKKACiiigAFBpRSHrQIM0UUUDDNGaKKACiiigAooooAOtGKB1paAExRS9qSgAoHFFFABmjNFFABmjpRRQAUUUUAFFFFABRRQaAJIUVz8xIHtTXUK5APFAYAUMQRnvQA3viik70tACUuaMUUABNGaKKACiiigAzRRRQAUUUUAGaM0UUAFFFFABmiiigAooooASlPH40lOClyAOtACDk4o705kaNvmFN7mgAooooAKOvQUClyR2oAUISOhpuDmr1tqIhs5bcxq2/+LuKp5HNADaKSloAKKKKAA9T9aSlPU/Wk70ALRSUtABRRRQAUUUUAFAoooAKKKKACiiigAooooAKKKKACiiigAooooAKKKSgBaKKKACiiigAroPD2s+HLa3Np4g8Nf2hGSSLq0u3t7lM+hO5GHsV/GufooA9Bi8G+AvEeD4f8c/2TcN0s/EdsYRn0E8W5PxIWq2s/BXx1o9sb1dCk1OwxkXmlSLeQkeu6InA+uK4etHQ/Eut+GbkXWiavfabODnfaztGT9cHn8aAKLRNE7RyqyOpwVYYIP0qxb2P2mKWVWAEYyRXoUfx01bVY1g8Z+H/D/i6HGDJf2gjuQPaePawPuc1FI3wo8Qq32SfxD4LupBykoGoWefTI2yAfg1AHnDqF6U2uvv8A4Z6oFabQ7/SvEtuBu36Vch5ce8LbZR/3zXKTwS20rQzxPFKhwyOpVlPuDQAyirtzomq2SO9zpl7AiHDNJAyhTjPJI44IP41SoAKKSloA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21XyoZQlvdSrvjUSB451/vRSDhx+RHcCtmgD5w8VfsaaNq6S3Wi6tHo123K28ULvbA+nzuzj6g/hXh/jH9mj4jeDo2uJdLi1K0DYNxYShwo9WBwyj3IwPWvv+ggEEEZB6g0AflvqWkaho1y1rqVjc2c6HBjnjKH9av8AhHwhrXjnXrbQ9Bs3ur24PAHCxr3dj/Co7mv0B8Y/DTS9e0m4059Nt7/TZstJpkp2hW/v279YX+nyn2yTXmvhfwVp/wAMILq40aW6sY41EX9q28WZImBLCLUIGOO+BIMJjn5eGIB3vwd+DWh/B/QikRjudWnQG+1Fxgtjnaufuxj079T7eH/HX9pyG+1pPD/haOO90mxmD3NwXIW8lQ5VVI/5ZqwBz/EQMEDk4vx2/aT1PxTp/wDwiOiMtnAqmLVbq3fK3UgOGSJv+eRIznqwOOnX57oA7+P41eJWgWLUbfStZZAFibUrcziFQMBUjLeWAB/s/XNclr/iLUvE1+b3U51ll27EVI1jjjXsqIoCqPYAVm0tACUtFFABRRRQAlFLRQAneloooAKKKKACjJxikpyjoaAHJvY4UUFTnmpLefyGJwDmo5JN7FsYzQAzbSUu6igBKKWigBKWiigApKWigAHWnE0yjNAB3ooooAWkpaKAEopaKAEpaKKAEpaKSgAooooAKKWkoAWiikoAKKWigAooooAKSiloASloooASlpKKAClpKWgApKKKAClopKAFopKKACiiloEJS0lFAxaKSloASloooASiiloAKKKKAAcUuaSjFAgJzRRS0ANxRSmkoGPRQep4p0iOuNwIXtkUxTtGe4NW7vUGu4kRlUBRgYoApnOeaKCcmkoAKKKKAFpKWkoAsW7okyGSMOoPI9adeyxy3DtFGI0PRRUG7aKTdnnqaAGnrS0neigApaKKAEopaKAEpaSloASiiigAopaKAEpaSloASloooAKKKKACkpaSgAp2flApuDTyrLyRQBO17K9qtufuryOKq07ccelNoAKKWkoABwaUHJ5pB1oIxQBMQuzI61EaAeOaD0oASlpKWgAooooAKSlpKAClpKKAClpKKAFpKKKACilooAKKKKAEooooAKWkpaBCUUUUDFpKWigBKKKKACilpKACjvRQOtABilzxinMOKRRk0ANHBpT1pzKO1MoAKWkooAKWkooAWikooAWkopaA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+PF1ar/pnhPQ5Je89g8+nux9SLeRVz/wGodf+OWoavaPbW2h2dsHUr5lzd3V6y59BNKyZ/4Ca8zooAXr1opKKACiiigAooooAWikooAKKKKACiiigAooooAWkoooAWkoooAKWkooAKKKKACiiigBaSiigAoooNABRRRQAUUUtABQOtGKBwc0CHbcU08804uCOlNzxigBKKKKBhRRRQAUUUUAFFFFABRiiigApaSigAooooAKKKXFACUUuKSgQDrTqSjNACnpTaUmkAoAWijHFJQMKKKKACilA4NAGaAEoo59KXFACUUUUALSU8R5Gc00jHegApDRRQA7NGabijFAAKKKKACl70lFAEkavI4CKSaSRdpIIIOeRTre5e2kDx4yPWmyymZi7feJzxQAyjFFFABRRS4oASiilxQAlFLtpDQAUUUUAFLSUUAFKKSlzQAtJ3ozRQISiiigYU/nHI4pgq3JPG0IQR4YfxZoAqYopcYGKSgBaSiigAooooAWkoFLigQlFOC5pCMUDEooooAKKKKACiiigAooooAKKXGTigjFACUUDml2+9ACUtJRQIKWkooGKtBORSYooAKKKKACig0YoAKKcVwM5pooAKUdaMUnQ0AOpD1ozRQISiiigYUUUUAFFFFABRS0lABS0lFABS0UUAB6n60lKep+tFACUUUtACUtFFACUtFFABRRRQAlFFFAC0lLRQAUlFFABVi2gEytltuOar9xTwcDAoARhj8KbTmORim0AFFLXRfDmTw/F460R/FShtDW7Q3YIJXZ/tAdVzjPtmgDnKK+pPiL8J7P4pfbNT8F+HrNNQNqt9AbJ0trf7MXdIl2hSJZpBG7ZygUbRknr8xX9hdaXeTWV9bTWt1A5jlhlUq6MOoIPQ0AezfsleCf+En+JyatPHus9CiN0Sehmb5Yx/6E3/AK7jQ/ipFq37UGp+IbgzPoWn28mlLcRoXSCMHaHOOzSA9P7wpfA51v4EfAXVdYudFbztetxc29/BKpa3eRQkSSo2CMZ3Aru5bBxXLfs8m2t/AnjHUfLD6hbXNoYpA4WQKwcMMkEFT0IZWU9weKAPq46b4D8XH7X9l8Pao7c+cEikfPu3UGkPhbwFoB+2yaV4esynPnzRRKV99zdK8j8WeGbjw3avfa/wCEtLmRQ224hcxKxVC+PlYgEhTz5Sj6V09p8FH84OdO8N2mOkrefdsPopMa/mCPagDgviH8adN0D4hX2pabp82rJc2kNvYyLgRXMkazJhAR84ElwM44IU4zSfEWLRPgd8O/B9lfjUrjWriaJr37LqM0LvGmHnC7XAUEkRjA4B46V1+sfCfTbz4t+CkG+7OkQXGp31xMFBfDIsCBVAVED7iFUAfK3Ukmvmz9pHx7/wAJ38UdQe3l8zT9L/0C1wcqQhO9h9X3fgBQA/W/2gNdkfy/D0mqaZCkszJJNq91NKyNnYrZk2/JkYIHO0ZzznGi+PPxOgxt8bawf9+Xd/MGuCpVVnYKoLMeAAOTQB9EfDHx38X/ABZbTa5qnxCbQvC9nII7jU72CFt7/wDPKJSvzv7ds/hXdad8W9TguLLTL/4jXIvhfPFez/2bbzWy22x2SVHjQjccRqVLEhiw7A1peHP+EN0vTfDGiXAvHtbDSYn07yLVgZbqTLTTpuADsAAAAGJDsMEGvWPD2vLCbWwvHt3jukD2F/AgSG9XGcY6JIByV6HkjuFAPM9Z+IPjaPTLifwdeax4puY0LIH8LtBA2OuZGaPPGeFBJ9Kw/Dfx48T+JoZwdU8GOsePNs7mxuEuo1DEPuh8w5ZRhiF3ZGcHIxX0Ne6jZabH5t9eW9rH/fnkVB+ZNfOnxa+HHgDX/GkPjC11vTI/NAW+jhuQq+bkbJyUYNjsxQ5HDYOGBAPBvjVoXiAeI5fE9/oVpZaXqb4tLrTbZorO4C/LuUHlS2N2GwTnPSuh/ZU8fjwf8SYtKupduna8os5Ax+VZs5ib88r/AMDr17U/iNB4AjtvDvxAtrjX/BWr+bbLNe4uLrTpo22ywTH/AJbKpwVcYYqQRmvN/iX+zlLptmnjb4W3x13QG/0lIrd/MntgDnKEcuo/76GOQeTQBw/x++H/APwrv4l6lp8ERTT7s/bbLjjynJO0f7rbl/AV5zX1N8ZZrH4yfA7w340t5IT4hsm8mS2U5llb7s8aqOTgqJPZcmvlmgCexv7vTLqO7sbqe0uIzlJoJCjqfYjkV7X4E/a38ceGPLttdEPiSyXg/aTsuAPaQDn/AIED9a8NooA+tG1b9n346gC/iXwtr03/AC0bFq5Y/wC2MxP/AMC5rifHH7H/AIs0RHvPCt7b+I7LG5YwRFcY9gTtb8Dk+leA12/gX4zeOPh2yLoeuTi0U82Vx+9gP/AG+79VwaAOV1bRdT0C9ex1bT7qwuozhobmJo3H4GqdfVOk/tPeAfiJYpo/xS8JwR7vl+0xxefCp/vD/lpH/wABz9aZrf7K/g/xxYtrHwt8W2zRtyLaaXz4QfTePnT6MCaAPliiuy8b/CDxt8PWY6/oNzFbKcC8hHmwH/ga5A+hwa47j1oAKSnKhc4UEmhkZG2sMGgBtFKeKKAEopaSgBaSiigBaSiigAooooAKKKKACilpKAFpKKKACiiigBaKSigAooooAKKKKACinYzRigBtLRRQAUlLSUAFLSUtABQaM0ZoEFJRRQMKKKWgBKKWigBKKKKAClpKKACiiigAooooAKKKKACnDpTadQAU2nU2gAooooAKUdaSigBx6U2lzxSUAFFLSUALSClBxQDjtmgCb5cVE/Xim5NLmgBKKKKAHBsLSMc0mKXFACCiiigAooooAKKKWgBKKKWgBKKXFGKACkpcUYoASgUUoPSgBCpFKDgU4vkYxTScigAzQeaSigAoopaAEpaKKAEozS0Y4zQAUlFLzQAlFLzSUAFLupKKADNLSUUALRSUtACUUUUAKKWkFGaBC5xSE5oJzSUDFUZalddtCttOaHbf2xQA2iiigApaSigBaSlpKAHYPHvQyFetPUhSpxnFS3VwLgLiMJtGOO9AFUdacTxTaKACijNGaACilxRQAlAoooAKMZopwbHbrQARpuNIwwxHpTo5PLOcZprHcxPrQApbimiiigB1NNLmkoEFFFFAwp8aF2wKZT1Yqcg4NACvEUbBqOpGcuck1HQAUUc0UAFFFFAC0UlFAC0UUlACn7x+tFB+8aKAEpaSigBaKSloAKKKSgBaKSigApaKSgBaKKKACkoooAKXNJRQAZzRRRQAtJRRQB1Hgn4leKfh9qkOo6Dqs8DRDYYHYvDImc7GQ8EZJPsTkYNfQ8ep+AP2oLewe406LSvGtrPAbmMSBDPbBx5pUn/WqE3YH3l+nX5QqexvrrTLyG9sriW2uYHEkU0TFXRh0II6GgD6V/ay+Iqa54Y8NaNpVjqNpplyzXoe4tzEk6KoERTsVwzHHUcZAr5z0PWJ9E1GO6ikuFTlJlhl8tpIzwy7sHGR3wcHBr6T8CfHfwn8VtAj8B/FqztYncCO31MARxs2MKxI/wBU/wDtD5T3x0Pmvxj/AGete+GEjanZl9X8Nucx30S5aEHoJQOn+8PlPt0oA6mb4xW/ijRBpl/8SbxLUhv9H1vR/MlRijLnz4M78BjyVGa7bXf2qrdLRxb+JrANjhNK0eaSU/R7hlRfqVb6V8j12Xwg8DP8RPiHpGgbSbaSXzbth/DAnzP+YGB7kUAfSlt4i1D4bfAfWPHus3t3P4m8UndbPdyb5UWQEW6ZwBhIy0mAAOTwK+OiSxJJJJ5JPevoD9sDxymreL7LwfYOq2GgxDzET7vnuBx/wFNo9smvn6gBa+gP2MdGsNR+Iep3t3DHLPYaeXtg4B2MzqpYe+MjP+0a+fq9H+AHxFt/hp8R7PVdQdk0y5jazvGUZ2RvghsDrtYKfoDQB9hTeFbS8uvFPgaSGL7FLFHrGloygi0kcuG2A8ALNHvA6fvCOnFZPhnVEfwHrMEyCSGxNrqsMT/MEimVJjHz1AcTL9Kq6v8AG/wHYeKdY8QQ+JdNuEstHS0t44pQzXU7O0m1AOoGIxnoCx54OL2maBPo/wAKta1C88sSXunQRosciuBDFCqKSy5BLHe3BIG4DPFAGDrQmtNZt/DXhzw7Zy+JrhfOup12tJFnDN+9cMIYkDKMgFmJCrzlhZ1jw/4l8P8Ah/UYNXvpLuWSzlkkginmnilh4VtgkYgsm5SVKgkHKsCOOj8F3+laR428YXGpzwWl3c3Q2zTsEDRKz7QGPGcYOO4waqfEzx1ptjp19rk740+xs3iiLDBuDIy7ioPZtgjT+9udh8q5oA8e/aClgvPhVHdM6tJJrVlJE3dmbTIzJ+uM+9ePfDH4w+KPhVqPn6NdebZSMDcafOSYJvfH8Lf7Q5+o4rJ8SePdd8V6dYabqVyjWdgXeGJECjc2Ms3djgKOegAArnaAPtv4QfEDwH4s8Q674h0rTbSynu7D7XfWjwr9ot5YxiXZgZdJFKn5epQ5AJr5R+J/hVfCvi++itLa8i0i5la402W4gaPzYGOVK5HzAZxkcHGe9c3pupXuj30N/p11NaXcDb4poXKuh9QRX0T4N+PHhj4m6NF4J+MVhbNGQEtdZjQR+U2MAtj/AFbf7S/L6jFAHzdRXsHj79mzxHoPiJ7Hwmf+EosTbfbVktseZDCSdvmfw5ODt2k7tpIFeQSRvFI0cilHQlWUjBBHUGgBtFFFABWhoniDVvDV8l/o2pXenXSdJraUxt9OOo9qz6KAPoXwR+2H4j0yJbDxlplt4hsiNjzIBFPt9xjY/wBMD612H/CJ/AL46/PoN8vhnXZufIjxbuW94W+R/wDgB/GvkqlBIOQcEdx2oA9s8bfsp+P/AAe0l3pUUXiKyTnfZcTAe8R5/wC+S1eN30NzbXckN5BLBPGdrxSoVdT6EHkV6J4D/aK+IPgLy4LfV21OwTA+x6jmZAPRWzuX8Dj2r2W2+OXwe+MdvHYfEbw7FpV+y7BdyAsin/ZnTDr+Ix70AfJppa+mfE/7IFvq1odX+G/im01OzkBaOC6kVg3ssycH8QPrXg3i3wB4p8C3X2bxHol5pzZwskiZjf8A3XGVb8DQBz9JRRQAUUUUAFLSUUAFFFFABRRTkUMeaAEop7ooIxmhkUDigBlJS44pKACiiigAooooAKKKKAFpKljRCuSTmmOoB4oAAeKM02loAKSiigApaSigAooooAWkoooAKWkooAKKKUY70AJRS4pDQAUdaKXNABig0ZoPNABSUUUAFFFFABRRRQAU7tTaXNAC02lzSUAFLSClxk0AJRQetFAC0UlFABS0lFABRS0lABRRRQAUUuBj3oHXnpQADpS0mfTpRmgQUlFFAwozRRQAtFJRQAtHeko70AOopM0ZoAWg9KTdSZoAWikooAWikooAWkoooAKWkpaAEopaSgApe1JSj0oAeqZFJxQJCvpTScmgB3FMooHJoAWkpTgdKDjtQAlFKQKACaAEpaTpRQAUUtJQAUUtAGaAEpaeEXFNYAUAJSUUUAFFFFABRRRQAtFJR+NAC5pM0UUAFFFKvLAUAGKUAU9o9oFMbigB8BVWO4UTMpPy1GeaOKACikooAKKKKACiiigAooooAKKKKAClpKKACjmirdrHbvBK0pYOo+TBoAqc0q470p7HtTaAJTtxUVFFABSgZpKAaAFxxSCnHpTaAFopKKAFP3j9aKG+8frSUALRSUUAKaKSloAKKKKACikpaACiikoAWikooAWikpaACikooAWikooAWikpaACikooAK9m+Dn7R+r+AEj0HxDG2ueGHHltby4eS2Q8HYW6r/sHj0xXjNFAH0x8Qf2etB8eaKfHHweuoLq2lBkl0lGwN3UiPPKMO8bfh2FbHwB+Guj+EvhXqvxA8Vwz29xIj3ME0UjQz2sEQIBRlIKs7Z46Ebcg188eAPiR4h+G+qm+0O72xyjZc2kmWguk7q6/1GCOxr6W8PX/h39ofwfqXh/S/E134cvWs4La30ESHybZIgONpOJkLAEsMMAAD7gHybrOq3OuateapeTSzXN3M88kkjbmZmJJJPrzVKug8b+BNf+HmuS6L4gsXtrhOUfrHMnZ0b+Jf8nBrn6AFpKKKACu68JfGnxr4M0KbQNN1JJdKlIb7JdxCZE5yQueVB7gcVwtFAHosXx88cpqCX0t9bzyrGIuYRHuUYAy0e1iQABnPIAznArB8ZfEbxH47eP8Ati83QRMXjtohtjViMFiOrN/tMSe2a5jFFAC0UlFABRRRQB6z8JvjJD4Q0O98NazDJLp91MLkTcvykTBIXX+KLeIzt6cEEEE1B+0Br3gbX/E1nP4Llubsrb7b6+lDKLmTjbhSBjA4OAByABxXltFABS0lKAOaBCUU4gcYNIwxQMKKSigAooooA3PC3jbxJ4KvPtfh3Wb3TZc5byZMI/8AvKflb8Qa968I/thSXVqNK+Inhy11ezkG2S4to1yw/wBuFvlb8CPpXzTRQB9aTfB34K/GmF7zwDr0eiam43G1iPAP+1buQwH+4QK8h8efs0/EHwN5k40z+2rBMn7VpuZMD1aPG4fkR715ZDNLbSpNDI8UqHcroxVlPqCOleveBP2pviB4N8uC9vE8QWC4Hk6gS0gH+zKPm/PcPagDyB1ZGZHUqynBBGCD6U2vrYfEL4EfHQLD4s0xPDusycC5lxCxb2nXhv8AtoB9K5Txp+x1rNtEdR8Dazba7ZON8cEzrHKR/suPkf6/LQB860laviDwvrfhS/aw17SrzTbkf8s7mIpn3BPBHuKy8CgAoowKSgAp3Sm0uc0AODZ5o3Z4pgpRxzQArcU2lJzSUAFLSUUALRSUUALSUUUAOBwKN1NoxQApOTSUUDrQAUUUUALSUUUAFLSUUAFBooHWgApadtGOvPpSFQB70AJTok3uB2plOU46UATXMAhI2nOagYYwKczFuppG5oASikooAWkoooAWkoooAWikooAWkoooAKWkooAWkopcCgA68U7YyjNIo+YfWpnbI28UAQkYFJTn6CmUALSUoowKACig8UUAFFJRQAUtJRQAoHNO8snoOKbnjFWUnQRbSOaAKxGCRRQ3JJpKAFopKKAFopKKACiiigBaO9JRQAtJjNPVNwzSMu2gQmKMU8AYyaZ3xQAUUuKQ0DCikooAWkopaACikooAWikFKaACkoooAKWkooAWlOBTaKAHJG8jhVGSTgD1p0sLwuUkUqw7Gn28rQOsiHDKcg+9SXl1JeTNNMwZyOSBigCrinowAppNNoAcxyaSkooAWikooAWgGkooAeGxTSaSigApaSigBaKSigApaSigBaSiigBaKSigApQcHNJRQA9pCRzTWo3EjtQTnrQAUUlFAC0UlFABRRRQAUtJRQAUUUUAFLSU7HGfyoASinogYHnmm4xxQA2pBgkAenNRmlyRQAueMelNpc0lABRRRQAUpGKSp9qeXnHzUAQ5zSU4Y70mBQAlLRxSUAK33j9aKD94/WkoAKKKKAFopDRQAUUUUALRSUUALRSUUAFFFFAC0lFFABRRRQAUUUUALSUUUALSUUUAFFFFABVixv7vS7yG9sbma1uoGDxTQuVdGHQgjkGq9FAH014F+Jdv8dNPi8PfEWytL7+woWvQYyI59UfKpHGDwUOWO7aRu+XOADnzv4xfCJ/CFnB4r0y3W30DUJ/Jii83cEfBI8ssd7oQpwzBT7YIry23uJrSdJ7eV4Zo2DI6NtZSOhBHStXXPGPiHxNa2dprOs3t/b2K7LaKaQssQ9h/WgDGooooAKKKKACiiigAooooAKKKDQAtJRS0AFOjYLyR2plLkigDRC2S6asu4m4LYK+grPbg+3am5NH1oAKUUlFAC4pD1oyaKACiiigAooooAK6vwV8UPGHw/uBJ4d126tI85a3Lb4H+sbZX8cZrlKcvsM0AfUXh/wDax8P+KrFdG+KHhO1uLd/la5t4hNF9TE/K/VST7Va1T9nD4bfFCzk1b4XeKbe0lPzG18wzQqfQqf3kf45+lfKe71qxpuqX+jXkd7pt7c2V1GcpNbyGN1+hHNAHbeOvgZ48+HpeTVdElnsl/wCX2y/fQ49SRyv/AAICvP6958C/te+M/DwjtfEcEHiOyHyl5MRXAH++Bhv+BAn3rv8AH7P/AMe142eGNfm/3bSVnP5xyfz+lAHyPRXvHjz9kPxn4cEl34cmh8R2Q+YLF+7uAP8AcJw3/AST7V4hqOmX2kXcllqNncWd1GcPDcRlHX6g80AVqKKKAFpKM0UAFFFFABRRRQAUtJRQAUUUUAKBxS4puaXJoAKKSigBaSiigApaSigAooooA0LOG1mt5XmkKyqPlHrVOUJklDkUzJ9TSUAFHSiigA3UZzRRQAUtJRQAtJRRQAUUoFaujtZWsMst9AsqyDbHkZ2kUAZNFPfBJYDAzwKZQAtJRRQAUUUUAFOptGTQA7ODn0pQ3OabS4zQAh70lKRxSUAHSjJpQOaMUAJ1paKSgBaKSigByjikIxQp4paAEDYHSl4PNNNFAC8ZopKKAFpKKKAClpKKAClpKKAClpKKAJ4mAFNkwTUWTS7j60AG6l96bS5NAC0h6UZNJ2oEFFFFAxaKSigApV60lLk0ASMoAqKl3H1pKACiiigAooooAKXFJRk0AKGxS7s02igBxHFNpQcmlYe2KAEApUGTSHtQCR0oAVxg02lJJ96SgAooooAWkoooAKKKKAClpKKACiiigAooooAKKKKACiiigAooooAKKKXFACUUUUAFFFFABRRRQAUUUUAFSDnaPSo6UEjoaANi3sbOTTZJ3lxcDovrWSabuOetGTQAHrRSdaKACiiigBaSiigApQT0pKKAFIxSZpcmkoAM0UUUAK33j9aSlb7x+tJQAUUZooAKKKKACiiigAooooAKKKKACiiigBaSiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAHBM06RNtNBI70MxPU0CG0UUUDCiiigAooooAWkoooAKKKKACiil4x70AJRRn2oPWgAqxbQGRWYEDAqvUsZ28buDQA0rk9aZV0wQfZd/mfP6VS70AFFFFAHoHgT47ePfh8Y4tL1uW4sU/5cb399Dj0APK/8BIr2/Tf2kPhn8T7RNL+J3hWC0lI2i6MfnxKfUOB5kf4Z+tfKFFAH1J4i/ZN8O+LLFtZ+F/iy2ngf5ltp5hNF/uiVeV+jAn3rwbxp8LPGPw+mKeIdCu7SIHAuVXzIH+ki5X8M5rI8PeKdc8J3wvtB1a8025H8dtKU3exA4I9jxXvHgv8AbG1m2hGn+ONGttds2Gx54FWOYr/tIfkf6fLQB850V9cHwD8Bvjohl8LajH4e1qUZ+zw4hfd7wN8rf8A/OvLPHX7Kvj/wh5lxp9rH4hsVyfNsM+aB7xH5v++d1AHjVFSXFvNaTPBcQyQzRna8cilWU+hB5FR0AFFFFABRRRQAUUUUAFFFFABRRRQAUU6igBtFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFACinhjtAJJUdBUdLk4oAX+H60hpKKACiiigAooooAKKKUfeoAQdadSkbSDS7e4oAaelNp78cYxTKAFFLTaKBCmkoooGFFFFAC5oyaSigANFFFABRRRQAUUtLQA2iiigAooooAKKVcUHrQAuBSGkzRmgQUUUUDCiiigAooooAKKctD+1ADaWkooAKKKKACiiigAoopc+1ACUU/gn8KZQAUUUUAKpwwNPkYEcVHRQAp7UlFFABRRTloAbRTnxgYptABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUo60ACjNOYYWkozmgBtFOpDQAlFFFABRRRQAUUUUAFFFFABRRRQAUUUuR7UAJRS4pKACilAyRS7ck+1ADaKdnrwKbQAUUUUAFFFOC5NACH7x+tJSt94/WigBKKKKAFopKWgBKWkooAKKKKACiiloAKSinfSgBKSn4b2plABS0lFABS0lFAC0UlFABRRRQAUUUZoAKKWkoAKKKKAClpKKACiiigBaSiigAooooAM0UUUAFFFFABS0UlABRRRQAUUUUAFFFFABU6iMwjP3qgooAdjnHakbg0lFABTwAw9CKZRQA7tTaKKACiiigAooooAKKKKAFV2RgyEqwOQQcEGvU/An7SnxC8DeXANU/tiwTA+y6lmXA9FfO9fzx7V5XRQB9a2/xo+C/xnhSy+IGgRaPqTDaLqYcKcfw3CYZR/vACsTxb+x4L62Oq/DrxJbanaSDfHb3UincPRJk+VvxA+tfMtb/hPx74o8DXYufDut3unNnLJE/7t/8AeQ/K34igBvirwN4l8EXhtPEWi3mmyZwpmj+R/wDdcfK34GsKvprwp+2BDqdoNJ+JHhm11OzkG2S4tYlYMPVoX+U/gR9K25vgl8GfjJA978PvEMekX7DcbaFtyqf9qB8Mv/ASBQB8lUV6l49/Zv8AiB4EMk76WdX09Mn7Xp2ZQB6smNy/lj3ry5lKkqwII4II6UAJRRRQAUUUUAFFFFADqKbRQAUUUUAFFFFABRRS0AJRRRQAUUUUAFFFFABRRRQAUUUUAFFFKuM8jNACUU44LcDApD1oASiiigApwAIptFAFiCIufWmhvLmGRwG6VECR0JozQBZvJllPyrtwKq0ZooAKKKKACiiigAooooABRVrT54oJ90se9cdKbeTRS3BeNNielAFeilJBPFFACUUUUAOoptFABS0lFABRRRQAU/Hyk0yjNABRRRQAUUUo60AJRTqKAEpKdSGgABxQTmikoAKWkooAKKKKACiiigBadgFc+lMooA0v7NzpZvs9OMfjis2nb227dx2+meKbQAUUUUAFFFFABS0lLQAUUlFACk0lFFABRS0lABRRRQAUUopaAG0Up60lABRRRQAtJRRQAUUUUAFKOtJRQA6im0UAOpDSUUAFFFLQAlLSU5RxQA2inqCxwq0silDhhg0AR0U6kNABRSUtACUUUUAPAplFFACjORjrVia3kjCbhjeMg1XHBBqea6kuFRHbhBgGgCAjk96St3QfDFz4gWb7Myb4hnaSAWrJeLDtG3yOpwRQBBRT5UCNtBzimUAFSRozYx9KYpANSRStGwI9c0ARn7x+tFB+8frRQAlFFLmgAwaSnA0PyaAG0tFFACUUUtACUUUUAFPIAOB0ptLQBYiiiZCWbB+tVqWjNADaWlPSkoASilpKACilpKACiiigBaSiigAooooAKKKKACilooASiiigAoopaAEopaSgAooooAWiiigBKKWkoAKWkpaAEooooAWkoooAWikooAKcOlNooAdTaKKACiiigAooooAKKKKACiiigAooooAKKKKACpbe4ntJ0ntppIJozuSSNirKfUEcio6SgD2fwH+1Z498IeXb6lPH4isV48u+J84D2lHP/fW6vTx4z+Anx1Aj8RWCeG9cl48+XFu5b2mX5H/4GPwr5JooA+ifG37HWv2ETX/gvVbbX7NhvSGVlinK+zfcf65X6V4Prvh3WPDF+1hremXenXSdYrmIofqM9R7it7wT8WfGnw9lU+H9dureAHJtJD5kDfVGyPxGDXu2h/tV+E/Gliuj/FHwjbSRNwbmCITxA/3vLb5k+qkmgD5aor6u1L9mn4c/EqzfVvhf4sht2PzG2MnnwqfQg/vI/wAc/SvD/HnwO8d/DwvJq+iSy2Sn/j+s/wB9Bj1JHK/8CAoA4GiiigAooooAKKKKACiiigBaSiigAooooAKKKKAClpKKAClpKKACilpKACrul2qXd3HDI4RT3JqlTh0FAF3V7RLK/kgik3ouMMDmqPelpD1oASiiigAooooAWkoooAKKKKACilHWloAbRTj0ptABRRRQA5WK9KCQTk9abRQApxnikoooAKKKKACilpKACiiloASiiigApaSigAooooAKUUlFADqKbSqcUALSGrktvEsSOHyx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4NOBx1HWgBlFFFABQOtFFAClicUE560lFABRRRQAUUUUAFFFFABRRRQAUUUUAGKDzRRQAdsYpc0lFAC59qSiigAooooAKKKKACiiigAooooAKKKKADBpcH0oDYpd9ACYxSUpOTSUAFFFH40ALkipIn2c4zSRx76aw2nFADpJNzk460zqaTvRQAUUUUAKpxS9M0gpe1ACZ46UlFLQAlKKSigBRwc05nyAMUyigBc0HmkooAKKKKACiiigAooooAKKKKACilpKACiiigAooooAKUnOKSloEKTx0ptL2pKBi094JI1RnXAfofWmpwanluGljiRuidKAK7feP1oob7x+tJQAUtJRQAUUUUALSUUUAFFFFABRRR2oAKKKKACiiloASiiigBaSiigBaKSigBetHFAooEBGKSlNJQMWikooAWkoooAWikooAKKKKACiiigAooooAKKKKAFopKKAClBxSUUALnmkpaSgANFFFABRRRQAUuOM0lOAyAKAGjk0HrUskezBqM9aACkoooAKKKKACiiigApVOO2aSigC1Nqd5PaR2ctxI8EZyiE8L9Kq0UUAFFFFABRRRQAtJR2ooAUEgYpKKKACiiigAooooAKKKKACilpKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAHxSPDIskbsjqcqynBB9Qa9Y8C/tO/ELwV5dvNqA12wTA+z6ll2A/wBmT7w/Eke1eSiigD64g+LvwS+NkS2njnRIdF1RxtFxcDbg/wCzcJggf7+BXO+MP2OZp4Dqfw+8RW2q2kg3x293IoZh/sSr8rfiB9a+aa6Pwf8AEbxZ4CuRP4c1y8sOctErbon/AN6M5U/lQBX8VeCPEngm9+x+ItGvNNlzhTNH8j/7rD5W/AmsOvqDwt+19p+tWY0f4leF7a9tZAFkuLWISI3u8L8fiD+Fat58BfhD8X7aTUfhx4ji0y8I3G2hbzEU/wC1C5Dp+BA9qAPkqivTfHn7OvxB8BGWa40htTsEyftmnZmTHqy43L+Ix715mQQSCMEdRQAlFFFABRRRQAUZoooAmFywj2bRiojzSUUAFFFFABTg5XoBTaKAFY7jmkoooAKKKKACiiigAJOMUpJOKSigAooooAKKeq5FNYYoASiiigAooooAKKKKACiiigAoAoooAeEFNYYOKUNSdTQAlKBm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oooAKKKKACiiigAoBwciiigBxYnqc0h7UlFABRRRQAUUUUAGaKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAAM07buFIvWpZYCgU560AQmilIwcUlABRRRQAUUUUAFFFFABRRRQAUUUUAFFJS0AFFFKvLCgBKKcRxTRQAUUUUALn3pQT602igB+45yCc00nmkooAXNFJSigAoPWlpD1oASiiigAp+4/3jTKdQAfrTadTaACiiigBaWm0UAOopBS0AB6U2nHpTaAFb7x+tJSt94/WkoAKKKKACiiigAopaSgA/CiiloASgUUUAFLSUtACUUtFACUUUtAAOtLSDrS0CFUEngZprKR1qSJxG2TSSyB+lADCc0lHaigYUUUUAFFLSUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFLSUAFFFFABRS0UAJRS0DrQAn4UU6kPWgBKKKKACilpKACiiigAooooAKKWigBKKKKACiiigAooooAKKKWgBKKKKACiiigAooooAKKKWgBKMmiigAooooAKKKKACiiigAooooAKKKKACiig0AApWpBStQAlFFLQAlFLSUAFFFFABRRRQAUUUUAFH4UUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAHT+DfiZ4u8AXAl8Oa7d2KZy0AbfC/+9G2VP5V714Z/a60nxBZDR/ib4Vtry2kG17i2iEsZ92hf+an6Cvl6igD6yvv2ffhP8WrWTUvhr4mh0+6I3G1jcyxqfRomIkT+XtXinjz9n7x/8PzJNfaM99YJk/bdPzNFj1YAbl/4EBXn9lfXem3Ud3Y3M9rcRnKTQyFHU+xHIr2vwF+1x438L+Xba6IvElivB+0HZcAe0gHP/AgfrQB4bRX1sdV/Z++PBxfxL4Y16b/lo2LWRmP+2Mxyf8C5rifHP7HvivRVe88KX1v4is8bliyIbjHsCdrfgR9KAPn+irur6Jqfh++ew1fT7rT7uM4aG5iaNx+BqlQAUUUUAFFFFABRRRQAUUUUAFKMYpKUAHigBd2e1STQPEF3jG4ZFNdBGODyaWa4ecJvOdg2igCImig0UAFFFFABRRR3oAdTacKbQIKKWkoGFFLSUAFFFFABRRRQAUUUUAFLknqaSigAooooAUUtNooEKetJiiigYUUUUAFFFFABRRQKAHbQD6igD5TV620uS7tZbiNwFj7etUcHB9qAG0UtFABSUUtACUopKUUALRRRQIKQ9aWkNACUUUUDClHSkooAdSHrSUtACUUtFACUUUUAFOptOoAD06U2nU2gAooooAKWiggjtQAN94/WkpT94/WkoAKKKKACiiigAooooAKWkooAKKKKACiiigBaKKSgAooooAKMUUUAFFFFABRRRQAUUUUAFFKBmjFACUUpUgcgikoAWkoooAKKKWgBKKWkoAKKKKACiiigAopaSgAooooAKKKKACilpKACiiigAooooAKKWkoAKKKKACiiigAooooAKKKKACilpKACiiigAooooAKKWkoAKKcoJzxSlSOooAZRSt1pKAClpKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigBygmrMVg0sDS5GBVZcgcGpVnkRNgf5T2oAiIxxTTT2OeTTDzQAYooooAKKKKACu58CfGrxz8O2RNE1uY2an/jyuv30BHoFP3f8AgJFcOecVNEE7kUAfU2k/tO+APiLZJpHxR8JwQ54+0rF9ohU+o/5aR/8AAc/Wo9c/ZX8GeObFtY+F3iy32NyLaWXz4QfTePnT6MGNfLHHtV/RNf1bw3fLf6Nqd3p10nSW2lMbfTjqPagDovHHwe8b/Dx3OvaFcR2oOBeQjzYG/wCBrwPocGuMr6G8Dfti+I9LjSx8Y6bb+ILMjY08YEU+33GNj/TA+tdm3hn4A/HgF9Fu4/Deuy8+VHi2kLe8R+R/+Ac+9AHyNRXtnjz9k3x34U8y50iOLxHYrzusxtnA94jyf+Alq8ZurS4sbh7a7t5beeM4eKVCrqfQg8igCGiiigBRU1tb+fv+ZV2jPNQ8etKDj0oAGXYxUnNNIpeKCB2oASijFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAAKngtnn3FSBioR1FSxzNDwjYz1oAjYYJHpTae3OTmmUAFFFFABRRRQAUUUUAFFFFABRTh0ooAbRQetFADh0opO1LQIbQOvNFA60DLEV1JEjIjYVuoqEvkH3pOeeaMcdaACikpaAEooooAKUd6KBQIWijiigAoo/GigApD1paQ0DEopaSgAopaSgAooooAKKKKADvTqSloAO1Np1Lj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/wDrUAcN8cG2f8JWemLi5H/fWkL/AIV8fjpX11+0FJ5Vr4scHH+nov8A33pTD/2WvkUUAGM8U5WOCT24pKKBCk5RaaKKWgYDiloooAklSPywQ657jNQPgYxzTT940UAFKD24pKKAFOBxxRgYHrSUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAHen78rjNMooAM8YooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAFpKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACl3cUlFAGnZ6jFBp89s8CO0n3WYDK1n9e9NooAKM0U2gBaKSlxQAUlFLQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFH4UdacimgBvPpRg+hp5U5yelTs8XkgAHdQBVo7U75Np67u1NoAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigB2aCRim0UAFFFFABRjNJSigCRSAMU1h3HekzR1oAACegNFSrGxf5fSo2BVjmgBKKKUUAJSEGnUtADfwopaQ9aACnCm04UAFGRRTRQA6loFFABSE0p6VLZWVzqN3FaWcLz3ErbUjQZLGgCAAkgAZJ4r0jwd8GfFFzf2Wo6vpV5pmnr5d3uubeRfOiDjIBC4UntuI6j1Fe1/Ar9nnS4kXV9WOi+Ibe4iZHnjllD2cw6pGMAEg9X9uPf1H4oOdN0LTPCmlSSQxExzzszmRltopolCbmySXd41yT03UAavhvWn0C7n0bV2EaibiU8LHI57+iSHLI3TczIcFRnq9Y0i013TpbC8RmilA5U7WRgcq6nswIBBHQgVX1zw/ba3GC5MNyissc6qCQp6owPDoe6ng/UAjl477WvBhENyiPYrwolkPkAf9M5jkxf7kuV7CTFAFVZNaXx/4V0/WrdpJbOK+C6im0RXi7IwrYByr4zuXGM8g4PCfGGC1mgimup2tvsWn3l1DcJL5TQyq0ARg3Y5bHvkjvW9NcaB4sntI7t7uw1KHc9urStbTruGDsZTh1I7qWU8VNH4C0s6paajez6hqctluNsl9cGVImbGWAPVvlGCc47UAO8P6p4S03T4tO0jWdMeGPJAW9SRmYklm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2giii/8AQVFczqXxE8ZawT/aHivXLoHqsl9IR+WcVz9FADpJHncvK7SOerOdxP4mm0UUCEoxmilXrQMYWwcUo5pGHzU7GMUAJt96Xb70UUAG2lAxRRQIKKKKACiiigAooooAKTdS02gAooooGFHaiigBKWkpaAEpaSloAKKKKAIz1NFB6migAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAClR2Q5U4I70lFACs7OcsST6mkzk5oooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAzRmiigApVGTSUq96ABwF6UYFH3hQDQAYFJS0h60ABoAGKKUdKADAowKKKAEwKWiigAoxRRQAYFFFFABRRRQAUZoooAKKKKACiiigAooooAMGlwfShSBS7h60AJj1owKXOaKAEzg4oHNIetKtAC0UUUAGBRgUUUAFFFFACbRS4FFFABS0UUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUlAC0lFFABTsCm06gBMCkp1NoAKKKB1oAXAo2iiloATaKMCnUUCEHHSg80uKMUAN2gUYFLRQAm0fhTxGuM03BPAPWrd3p9xax2zuoCyRhxz2oGUyMdqKVvvUlABRRRQAo6UtIKWgAooooAKKKKBBRRRQAUGig0AJQDig0lACnk5ooooAKKKWgAooooAKKKKACiiigAooooAKTApaKAEwKMClooATaKMClooATaKaetOpp60DEU5NOwKavWnUAKADRtFApaBEJ6minlBk9aTYPegY2inbB70bB70ANop2we9GwepoAbRTtg96Ng96AG0U7YPegIPegBtFO2D3o2D3oAbRTtg96No9TQA2inbB70bR70ANop+we9JsHvQA2in7B6mk2D3oAbRTto9TRsHvQA2inbB70bBjvQA2inbB70bB70ANop+we9JsHvQA2inbB70bB70ANop2we9Gwe9ADaKdsHvRsHvQA2inbB70bB70ANop2wepo2igBtFOCj3o2j3oAbRmnbB70bB70ANop2we9G0e9ADaKdtHvRsHvQA2inbRRtHvQA2inbB70bB70ANop20UbR70ANop20UbB70ANzRTto96Ng96AG0U7aPejaPegBtFO2D1NG0e9ADaKdtHvRsHvQA2inbB70bB70ANop2we9G0e9ADaKdtFG0UANop2we9G0e9ADaKdsHvRtHvQA2inbB70bR70ANop2we9G0epoAbRTto96No96AG0U7aPejaPU0ANop2we9G0e9ACYFBFLtHvRt4oAbRTto96No96AG0U7YPejYPegBtKDjNLtHvRtFACdOlJTto96NooAbk0U7YPejYPegBtKOlLtHvS7R70ANpM07aKNoz3oAbmlpdg96XaPegBKSnFRRtHvQA2inbR70m0UAJRmnFR70m0e9AAKRqcFHWlYcUARg0/CkZxirtnZRS28kjbsqMjmqhXnbk4oAjJHakzUjoAcdqbsHvQAi80uBShRS7Rg0AMNFOKikCj3oABS0Bfc0Y9zQAmBS0oUeppdooENpaXaPejaKAG0tLtFG0e9AxKKXaPejaKAEopdo96NooASil2ijaKAEopdoo2igBKKXaKNooASil2ijaKAEop20e9JtGaAEpQM0baUCgQmBRtFOxRigBuBTTUmKaUGe9ADaMn1p20e9LsFADMmjBp5QD1o20DGYPelwKdtpdooENA5op20UbaAEopdoo20AJRS7aNtADTRTttJtFACU55pJAoZiQowPYUhUUm2gBOpopdtLtFAxKKXbRtFUAgpRRtpcUmISilxRikAlFLijFACUUuKXbQA2ilxRigBMCkIp2KCKAG0U7bRtoASil20baAEopcUbaAEopcUYoASilxRtoASilxRigBKKXFGKAEopcUAZoASilxRigBDSYFOxSYoAaFHWlxTsUbaAEFFLijFAH//2Q==';
  droneImg.onload = () => { readyCount++; buildField(); };

  const experienceImg = new Image();
  experienceImg.src = 'data:image/png;base64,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PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPEFPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPKJPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPKGFPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOLPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPNPPPJFPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOEFPKHFPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPHCKPABPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPKFECNINPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPLIBFJADPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPKONPNOHIEMMLPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPLNPOLPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPKMDJKJPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOBGKEGDJPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPLCPPJKOMMBGGPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPONENOFNPPDDDHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPMLNBJNPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPODIBHEOEPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPJDOBPDBCPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPKIHPHDDDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPCDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPMDCLCNPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPFKAIIHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOKDHLPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPMMMMMOPOMMOMPMMMMMPMMNMPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPFOOJHOJILKBGGPFHAKILPAPPPPPPPPPPPPPPPPPPPPPPPPPPPPPLPDHHDHPDMAIAEAEIAMMMAAPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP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';
  experienceImg.onload = () => { readyCount++; buildField(); };

  function dotColor(){
    return getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#4FD1FF';
  }
  let color = dotColor();

  /* samples an image into a halftone dot list: darker pixels become bigger dots,
     near-white areas drop out, so the shape reads as a loose halftone silhouette.
     mode 'contain' fits the image within boxFraction of the viewport, centered
     (used for the About portrait); mode 'cover' fills the entire viewport edge to
     edge, cropping overflow (used for the Projects diagram as a full background). */
  function sampleShape(img, boxFraction, fit, invert, maxYFraction, boxOut, cropRect){
    if(!img.complete || !img.naturalWidth) return null;
    const off = document.createElement('canvas');
    off.width = w; off.height = h;
    const octx = off.getContext('2d');
    let drawW, drawH, dx, dy;
    if(fit === 'stretch'){
      /* fills the viewport exactly, corner to corner, disregarding the image's own
         aspect ratio -- used when a diagonal composition should anchor to the
         screen's actual corners rather than stay centered and letterboxed/cropped */
      drawW = w; drawH = h; dx = 0; dy = 0;
    } else if(fit === 'cover'){
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      drawW = img.naturalWidth * scale;
      drawH = img.naturalHeight * scale;
      dx = (w - drawW) / 2;
      dy = (h - drawH) / 2;
    } else if(fit === 'fit'){
      /* scale to the largest size that fits entirely within the viewport (no
         cropping) -- used when the image has meaningful content (titles, labels)
         right at its edges that a 'cover' crop would cut off */
      const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight) * boxFraction;
      drawW = img.naturalWidth * scale;
      drawH = img.naturalHeight * scale;
      dx = (w - drawW) / 2;
      dy = (h - drawH) / 2;
    } else {
      const maxSize = Math.min(w, h) * boxFraction;
      const scale = Math.min(maxSize / img.naturalWidth, maxSize / img.naturalHeight);
      drawW = img.naturalWidth * scale;
      drawH = img.naturalHeight * scale;
      dx = (w - drawW) / 2;
      dy = (h - drawH) / 2;
    }
    if(boxOut){ boxOut.dx = dx; boxOut.dy = dy; boxOut.drawW = drawW; boxOut.drawH = drawH; }
    if(cropRect){
      /* crop tightly to a sub-region of the source image (fractions of its natural
         size) before mapping to the viewport -- lets a composition's content (e.g.
         a diagonal line with blank margin around it) anchor to the screen's actual
         corners instead of the image's own, mostly-empty edges */
      const sx = cropRect.sx * img.naturalWidth;
      const sy = cropRect.sy * img.naturalHeight;
      const sw = cropRect.sw * img.naturalWidth;
      const sh = cropRect.sh * img.naturalHeight;
      octx.drawImage(img, sx, sy, sw, sh, dx, dy, drawW, drawH);
    } else {
      octx.drawImage(img, dx, dy, drawW, drawH);
    }
    const pixels = octx.getImageData(0, 0, w, h).data;

    /* thin 1-2px lines (axes, curves) and small text strokes can fall entirely
       between two grid samples and get skipped. Instead of reading one pixel per
       cell, scan a small neighborhood around each grid point and keep the pixel
       with the strongest signal (darkest for normal, brightest for invert), so a
       line passing near -- not exactly through -- a sample point still registers. */
    const PROBE = 3;
    function strongestBrightness(cx, cy){
      let best = invert ? 0 : 1;
      for(let oy = -PROBE; oy <= PROBE; oy++){
        for(let ox = -PROBE; ox <= PROBE; ox++){
          const px = Math.floor(cx) + ox, py = Math.floor(cy) + oy;
          if(px < 0 || py < 0 || px >= w || py >= h) continue;
          const i = (py * w + px) * 4;
          if(pixels[i + 3] < 10) continue;
          const b = (pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114) / 255;
          if(invert ? b > best : b < best) best = b;
        }
      }
      return best;
    }

    const targets = [];
    const yStart = Math.max(0, Math.ceil(dy / SHAPE_SPACING) * SHAPE_SPACING);
    /* maxYFraction crops out the lower slice of the source image from the dot
       sampling -- used to exclude baked-in caption text so it can be replaced
       with a crisp, differently-styled text overlay instead */
    const yLimit = maxYFraction != null ? dy + drawH * maxYFraction : dy + drawH;
    const yEnd = Math.min(h, yLimit);
    const xStart = Math.max(0, Math.ceil(dx / SHAPE_SPACING) * SHAPE_SPACING);
    const xEnd = Math.min(w, dx + drawW);
    for(let y = yStart; y < yEnd; y += SHAPE_SPACING){
      for(let x = xStart; x < xEnd; x += SHAPE_SPACING){
        const brightness = strongestBrightness(x, y);
        /* invert: light line-art on a dark background (bright pixels become dots,
           the black background drops out) -- the opposite polarity of a dark
           silhouette on a light background */
        if(invert){
          if(brightness < 0.35) continue;
          const r = brightness * MAX_SHAPE_R;
          if(r < 0.3) continue;
          targets.push({ x, y, r });
          continue;
        }
        if(brightness > 0.85) continue;
        const r = Math.min(MAX_SHAPE_R, (0.85 - brightness) * (MAX_SHAPE_R / 0.85));
        if(r < 0.25) continue;
        targets.push({ x, y, r });
      }
    }
    return targets;
  }

  /* assign each shape's target list to randomly-shuffled dots pulled from across the
     whole page (not just nearby ones), so the shape visibly assembles from all sides */
  function assignShape(targets, xKey, yKey, rKey){
    for(const d of dots){ d[rKey] = 0; d[xKey] = d.gridX; d[yKey] = d.gridY; }
    if(!targets || !targets.length) return;
    const available = dots.slice();
    for(let i = available.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      [available[i], available[j]] = [available[j], available[i]];
    }
    for(const target of targets){
      if(!available.length) break;
      const dot = available.pop();
      dot[xKey] = target.x;
      dot[yKey] = target.y;
      dot[rKey] = target.r;
    }
  }

  function buildField(){
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    dots = [];
    for(let y = GRID_SPACING / 2; y < h; y += GRID_SPACING){
      for(let x = GRID_SPACING / 2; x < w; x += GRID_SPACING){
        dots.push({
          gridX: x, gridY: y,
          portraitX: x, portraitY: y, portraitR: 0,
          bracketX: x, bracketY: y, bracketR: 0,
          droneX: x, droneY: y, droneR: 0,
          experienceX: x, experienceY: y, experienceR: 0,
          x, y, r: GRID_R, alpha: 0,
        });
      }
    }

    portraitBoxB = {};
    assignShape(sampleShape(portraitImg, 0.62, 'contain', false, null, portraitBoxB), 'portraitX', 'portraitY', 'portraitR');
    assignBrackets(w, h);
    assignShape(sampleShape(droneImg, 1, 'cover', true), 'droneX', 'droneY', 'droneR');
    experienceBox = {};
    /* cropped tight to the staircase line's own bounding box (measured from the
       source image), then stretched corner-to-corner so it visibly starts at the
       viewport's bottom-left and ends at its top-right, instead of sitting centered
       with the image's own blank margin around it. The caption isn't in this crop
       at all -- it's redrawn separately below in the handwriting font. */
    assignShape(
      sampleShape(experienceImg, 1, 'stretch', true, null, experienceBox, { sx: 0.2524, sy: 0.2095, sw: 0.4928, sh: 0.4241 }),
      'experienceX', 'experienceY', 'experienceR'
    );
  }

  const BRACKET_R = 2.2;
  const BRACKET_SPACING = 14; /* px between dots along the bracket path -- keeps them
                                 looking like a dotted line instead of a solid stroke */

  /* the two straight segments of a "<" (isLeft) or ">" (!isLeft) shape: outer-top
     corner -> apex (the point nearest the viewport edge) -> outer-bottom corner */
  function bracketSegments(isLeft, w, h){
    const width = Math.min(w, h) * 0.16;
    const height = h * 0.30;
    const centerX = isLeft ? w * 0.10 : w * 0.90;
    const centerY = h / 2;
    const apexX = isLeft ? centerX - width / 2 : centerX + width / 2;
    const outerX = isLeft ? centerX + width / 2 : centerX - width / 2;
    const topY = centerY - height / 2;
    const botY = centerY + height / 2;
    return [
      { x1: outerX, y1: topY, x2: apexX, y2: centerY },
      { x1: apexX, y1: centerY, x2: outerX, y2: botY },
    ];
  }

  /* walks each segment at a fixed BRACKET_SPACING step (rather than spreading
     however many dots happen to be available across it), so the number of points
     is however many the shape actually needs -- not the size of the portrait pool */
  function pointsAlongSegments(segments, spacing){
    const points = [];
    for(const seg of segments){
      const dx = seg.x2 - seg.x1, dy = seg.y2 - seg.y1;
      const len = Math.hypot(dx, dy);
      const count = Math.max(1, Math.round(len / spacing));
      for(let i = 0; i <= count; i++){
        const t = i / count;
        points.push({ x: seg.x1 + dx * t, y: seg.y1 + dy * t });
      }
    }
    return points;
  }

  /* the portrait pool (dots with d.portraitR > 0) is far larger than the fixed
     number of evenly-spaced points the two brackets need -- shuffle the pool so
     which dots get picked isn't spatially biased, hand the first N points to the
     left "<" then the right ">", and collapse every leftover dot's state-B radius
     to 0 so it shrinks away instead of stacking on top of the bracket path */
  function assignBrackets(w, h){
    const pool = dots.filter(d => d.portraitR > 0);
    for(let i = pool.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const leftPoints = pointsAlongSegments(bracketSegments(true, w, h), BRACKET_SPACING);
    const rightPoints = pointsAlongSegments(bracketSegments(false, w, h), BRACKET_SPACING);
    const needed = leftPoints.length + rightPoints.length;

    pool.forEach((d, i) => {
      if(i < leftPoints.length){
        const p = leftPoints[i];
        d.bracketX = p.x; d.bracketY = p.y; d.bracketR = BRACKET_R;
      } else if(i < needed){
        const p = rightPoints[i - leftPoints.length];
        d.bracketX = p.x; d.bracketY = p.y; d.bracketR = BRACKET_R;
      } else {
        d.bracketX = d.gridX; d.bracketY = d.gridY; d.bracketR = 0;
      }
    });
  }

  function targetsFor(d){
    if(mode === 'portrait') return [d.portraitX, d.portraitY, d.portraitR];
    if(mode === 'drone') return [d.droneX, d.droneY, d.droneR];
    if(mode === 'experience') return [d.experienceX, d.experienceY, d.experienceR];
    return [d.gridX, d.gridY, GRID_R];
  }

  /* the source image's own caption is cropped out of the dot sampling (see
     maxYFraction above) and redrawn here crisp, in the site's handwriting/script
     font, at roughly the same spot the original caption sat in the image */
  function drawExperienceCaption(){
    if(textAlpha < 0.01) return;
    const scriptFamily = "'Alex Brush', cursive";
    /* sits in the open pocket beside the staircase's last plateau, just before the
       line's final rise to the top-right corner -- not centered on the page */
    const size = Math.max(14, w * 0.0125);
    ctx.save();
    ctx.globalAlpha = textAlpha;
    ctx.font = size + 'px ' + scriptFamily;
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Failure is a Springboard to Success', w * 0.735, h * 0.44);
    ctx.restore();
  }

  const PORTRAIT_ALPHA_A = 0.9; /* near-solid, photo-like, while still in the placeholder */

  function draw(){
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color;
    const isShape = mode !== 'grid';

    /* only active on About, and only once the placeholder box + state-B sampling
       are both ready -- everywhere else this stays null and behavior is unchanged */
    let placeholderRect = null;
    if(mode === 'portrait' && aboutPhotoPlaceholder && portraitBoxB && portraitBoxB.drawW){
      const rect = aboutPhotoPlaceholder.getBoundingClientRect();
      if(rect.width > 0 && rect.height > 0) placeholderRect = rect;
    }
    /* dots above this line count as "off the top of the screen" -- clears the
       fixed transparent nav so a dot isn't considered gone while still visible
       through it */
    const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 0;

    for(const d of dots){
      let baseX, baseY, baseR;
      let inPlaceholder = false;

      if(placeholderRect && d.portraitR > 0){
        const u = (d.portraitX - portraitBoxB.dx) / portraitBoxB.drawW;
        const v = (d.portraitY - portraitBoxB.dy) / portraitBoxB.drawH;
        const scaleA = placeholderRect.width / portraitBoxB.drawW;
        const stateAX = placeholderRect.left + u * placeholderRect.width;
        const stateAY = placeholderRect.top + v * placeholderRect.height;
        const stateAR = d.portraitR * scaleA;

        /* per-dot threshold: this dot's OWN row in the placeholder decides whether
           it's still part of the scrolling foreground portrait or has been "wiped"
           off the top edge and belongs to its "<"/">" bracket instead -- not a
           single whole-portrait switch, so rows peel off one at a time as the
           placeholder scrolls up */
        if(stateAY >= navH){
          inPlaceholder = true;
          baseX = stateAX; baseY = stateAY; baseR = stateAR;
        } else {
          baseX = d.bracketX; baseY = d.bracketY; baseR = d.bracketR;
        }
      } else {
        [baseX, baseY, baseR] = targetsFor(d);
      }

      const dx = baseX - mouse.x;
      const dy = baseY - mouse.y;
      const dist = Math.hypot(dx, dy);
      let tx = baseX, ty = baseY;
      if(dist < RADIUS && baseR > 0.1){
        const force = (1 - dist / RADIUS) * PUSH;
        const ang = Math.atan2(dy, dx);
        tx = baseX + Math.cos(ang) * force;
        ty = baseY + Math.sin(ang) * force;
      }

      d.x += (tx - d.x) * EASE;
      d.y += (ty - d.y) * EASE;
      d.r += (baseR - d.r) * EASE;

      if(d.r < 0.15) continue;
      /* dots close to the cursor glow brighter, dots far away fade toward
         near-invisible, like a soft spotlight following the mouse -- same effect
         on every page, just a brighter baseline/ceiling for shape pages so the
         silhouette stays legible even away from the cursor */
      const glow = Math.max(0, 1 - dist / GLOW_RADIUS);
      const alphaMin = isShape ? SHAPE_ALPHA_MIN : GRID_ALPHA_MIN;
      const alphaMax = isShape ? SHAPE_ALPHA_MAX : GRID_ALPHA_MAX;
      const shapeAlpha = alphaMin + (alphaMax - alphaMin) * glow;
      /* solid while still sitting in the scrolling placeholder; once a row has been
         wiped off the top edge it eases toward the fainter bracket alpha instead */
      const targetAlpha = inPlaceholder ? PORTRAIT_ALPHA_A : shapeAlpha;
      d.alpha += (targetAlpha - d.alpha) * EASE;
      ctx.globalAlpha = d.alpha;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const textTarget = mode === 'experience' ? 0.32 : 0;
    textAlpha += (textTarget - textAlpha) * EASE;
    drawExperienceCaption();
  }

  function loop(){
    draw();
    requestAnimationFrame(loop);
  }

  window.setDotFieldMode = function(next){
    mode = next;
  };

  buildField();
  window.addEventListener('resize', buildField);
  window.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  window.addEventListener('mouseleave', () => { mouse.x = -9999; mouse.y = -9999; });

  if(document.fonts && document.fonts.ready){
    document.fonts.ready.then(buildField);
  }

  const themeObserver = new MutationObserver(() => { color = dotColor(); });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  if(reduceMotion){
    draw();
  } else {
    loop();
  }
})();
