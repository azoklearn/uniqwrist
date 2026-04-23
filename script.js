/* ───────── Uniqwrist · interactions ───────── */

document.body.classList.add("is-loading");

/* ───────── intro / opening ───────── */
const intro = document.getElementById("intro");
const finishIntro = () => {
  if (!intro) return;
  intro.classList.add("is-out");
  document.body.classList.remove("is-loading");
  document.body.classList.add("is-loaded");
  startReveals();
  setTimeout(() => intro.remove(), 1500);
};
window.addEventListener("load", () => setTimeout(finishIntro, 2400));
/* failsafe : never block */
setTimeout(() => { if (!document.body.classList.contains("is-loaded")) finishIntro(); }, 4500);

/* ───────── live time (silent if absent) ───────── */
const timeEl = document.getElementById("liveTime");
if (timeEl){
  const tick = () => {
    const opt = { hour:"2-digit", minute:"2-digit", second:"2-digit", hour12:false, timeZone:"Europe/Paris" };
    timeEl.textContent = new Date().toLocaleTimeString("fr-FR", opt);
  };
  tick(); setInterval(tick, 1000);
}

/* ───────── nav state ───────── */
const nav = document.getElementById("nav");
const onNavScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 30);
onNavScroll();

/* ───────── scroll progress bar ───────── */
const sb = document.querySelector("#scrollbar i");
const updateBar = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  const p = max > 0 ? (window.scrollY / max) * 100 : 0;
  if (sb) sb.style.width = p + "%";
};
updateBar();

/* ───────── reveal-on-intersect (blur + fade) ───────── */
const revealIO = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting){
      e.target.classList.add("is-in");
      revealIO.unobserve(e.target);
    }
  });
}, { threshold:.16, rootMargin:"0px 0px -8% 0px" });
function startReveals(){
  document.querySelectorAll(".reveal").forEach(el => revealIO.observe(el));
}

/* ───────── word splitter (preserves <em>) ───────── */
function splitWords(root){
  const walk = (node) => {
    if (node.nodeType === 3){
      const txt = node.textContent;
      if (!txt.trim()) return;
      const frag = document.createDocumentFragment();
      txt.split(/(\s+)/).forEach(part => {
        if (part.trim()){
          const s = document.createElement("span");
          s.className = "word";
          s.textContent = part;
          frag.appendChild(s);
        } else if (part.length){
          frag.appendChild(document.createTextNode(part));
        }
      });
      node.parentNode.replaceChild(frag, node);
    } else if (node.nodeType === 1 && !node.classList?.contains("word")){
      [...node.childNodes].forEach(walk);
    }
  };
  [...root.childNodes].forEach(walk);
}
document.querySelectorAll(".scroll-fill").forEach(splitWords);
const scrollWords = [...document.querySelectorAll(".scroll-fill .word")];

/* ───────── pinned scroll-fill · driven by sticky progress ───────── */
const pinEl = document.querySelector(".quote-pin");
const N = scrollWords.length;

function updateScrollFill(){
  if (!pinEl || N === 0) return;
  const rect = pinEl.getBoundingClientRect();
  const total = pinEl.offsetHeight - innerHeight;
  const progress = Math.max(0, Math.min(1, -rect.top / total));

  const overlap = 1.4;
  for (let i = 0; i < N; i++){
    const lit = Math.max(0, Math.min(1, (progress * N - i) * overlap));
    scrollWords[i].style.setProperty("--lit", lit.toFixed(3));
  }

  pinEl.classList.toggle("is-filled", progress > 0.9);
}

/* ───────── hero parallax (desktop only) ───────── */
const heroInner = document.querySelector(".hero__inner");
const heroSection = document.querySelector(".hero");
const isTouch = matchMedia("(hover:none), (max-width: 760px)").matches;
function parallax(){
  if (isTouch || !heroInner || !heroSection) return;
  const y = window.scrollY;
  const max = heroSection.offsetHeight;
  if (y > max) return;
  const t = y * 0.35;
  const o = Math.max(0, 1 - y / (max * 0.85));
  heroInner.style.transform = `translate3d(0, ${t}px, 0)`;
  heroInner.style.opacity = o.toFixed(3);
}

/* ───────── unified rAF scroll loop ───────── */
let ticking = false;
function onScroll(){
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    onNavScroll();
    updateBar();
    updateScrollFill();
    parallax();
    ticking = false;
  });
}
window.addEventListener("scroll", onScroll, { passive:true });
window.addEventListener("resize", onScroll, { passive:true });
onScroll();

/* ───────── counter-up ───────── */
const counters = document.querySelectorAll("[data-count]");
const counterIO = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    const target = parseInt(el.dataset.count, 10);
    const suffix = el.dataset.suffix || "";
    const dur = 1600;
    const t0 = performance.now();
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    function step(now){
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(ease(p) * target) + (p === 1 ? suffix : "");
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
    counterIO.unobserve(el);
  });
}, { threshold:.6 });
counters.forEach(c => counterIO.observe(c));

/* ───────── custom cursor ───────── */
const cur = document.getElementById("cursor");
const dot = document.getElementById("cursorDot");
let mx = innerWidth/2, my = innerHeight/2, cx = mx, cy = my;
addEventListener("mousemove", e => {
  mx = e.clientX; my = e.clientY;
  if (dot) dot.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`;
});
function loop(){
  cx += (mx - cx) * .18;
  cy += (my - cy) * .18;
  if (cur) cur.style.transform = `translate(${cx}px,${cy}px) translate(-50%,-50%)`;
  requestAnimationFrame(loop);
}
loop();
document.querySelectorAll("a, button, input, textarea, select, .card, .tile, .story__card, .avis__card")
  .forEach(el => {
    el.addEventListener("mouseenter", () => cur?.classList.add("is-hover"));
    el.addEventListener("mouseleave", () => cur?.classList.remove("is-hover"));
  });

/* ───────── pause hero video off-screen ───────── */
const heroVideo = document.querySelector(".hero__video");
if (heroVideo){
  if (matchMedia("(prefers-reduced-motion: reduce)").matches){
    heroVideo.pause();
  } else {
    const vio = new IntersectionObserver(([entry]) => {
      entry.isIntersecting ? heroVideo.play().catch(()=>{}) : heroVideo.pause();
    }, { threshold:0 });
    vio.observe(heroVideo);
  }
}
