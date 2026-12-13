(() => {
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const doux = (v) => v * v * (3 - 2 * v);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* la platine est montée deux fois : dans le héros et à la fin */
$$('[data-platine]').forEach((p) => p.append($('#platine').content.cloneNode(true)));
/* l'aiguille se pose quand la platine est à l'écran */
const pose = new IntersectionObserver((es) => es.forEach((e) => setTimeout(() => e.target.classList.toggle('pose', e.isIntersecting), e.isIntersecting ? 1700 : 0)), { threshold: .2 });
$$('[data-platine]').forEach((p) => pose.observe(p));

const vus = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) e.target.classList.add('vu'); }), { threshold: .25 });
$$('[data-monte]').forEach((el) => vus.observe(el));

$$('.pochette').forEach((p) => {
  const o = $('.objet', p);
  p.addEventListener('pointermove', (e) => {
    const r = o.getBoundingClientRect();
    o.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 26}deg`);
    o.style.setProperty('--rx', `${(.5 - (e.clientY - r.top) / r.height) * 20}deg`);
  });
  p.addEventListener('pointerleave', () => { o.style.removeProperty('--rx'); o.style.removeProperty('--ry'); });
  p.addEventListener('click', () => p.classList.toggle('sorti'));
});

/* ---------- défilement amorti ---------- */
const lenis = !calme && window.Lenis ? new window.Lenis({ lerp: .085, smoothWheel: true }) : null;
const aller = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y }));
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const c = $(a.getAttribute('href')); aller(c.getBoundingClientRect().top + scrollY); }));

/* ---------- la carte : position continue, de 0 (premier morceau) à 5 (dernier) ---------- */
const carte = $('#carte'), boissons = $$('.boissons img'), morceaux = $$('.morceaux li'), plages = $$('.plages button'), faces = $$('.choix button'), retourne = $('.retourne');
const etapes = 6;
const cran = (n) => carte.getBoundingClientRect().top + scrollY + (carte.offsetHeight - innerHeight) * ((n + .5) / etapes);
plages.forEach((b) => b.addEventListener('click', () => aller(cran(Number(b.dataset.piste)))));
faces.forEach((b) => b.addEventListener('click', () => aller(cran(Number(b.dataset.face)))));
let dernier = -1, avantPos = 0, reposer = 0;
const bande = $('.plages');
function jouerCarte() {
  const r = carte.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const brut = borne(-r.top / (r.height - innerHeight)) * etapes - .5;
  const pos = borne(brut, 0, etapes - 1);
  const n = Math.round(pos);
  // la tête de lecture avance avec le défilement, et se soulève tant qu'on bouge
  bande.style.setProperty('--pos', pos.toFixed(3));
  if (Math.abs(pos - avantPos) > .004) {
    avantPos = pos;
    bande.classList.add('glisse');
    clearTimeout(reposer);
    reposer = setTimeout(() => bande.classList.remove('glisse'), 180);
  }
  boissons.forEach((img, i) => {
    const d = i - pos, a = borne(1.25 - Math.abs(d) * 1.5);
    img.style.opacity = doux(a);
    img.style.transform = `translate(-50%, ${d * 46}%) rotate(${d * 9}deg) scale(${1 - Math.min(Math.abs(d), 1) * .18})`;
  });
  // le disque se retourne entre le troisième et le quatrième morceau, au rythme du doigt
  const f = doux(borne((pos - 2.2) / .6));
  retourne.style.setProperty('--flip', `${f * 180}deg`);
  retourne.style.setProperty('--taille', 1 - Math.sin(f * Math.PI) * .14);
  if (n !== dernier) {
    dernier = n;
    morceaux.forEach((li, i) => li.classList.toggle('joue', i === n));
    faces[0].parentElement.classList.toggle('verso-actif', n > 2);
    plages.forEach((b, i) => b.setAttribute('aria-current', String(i === n)));
    faces.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.face === '0') === (n < 3))));
  }
}

/* ---------- photos plein écran et héros ---------- */
const ouvre = $$('[data-ouvre]'), rond = $('[data-rond]'), ecoute = $('.ecoute');
function ouvertures() {
  for (const f of ouvre) {
    const r = f.parentElement.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) continue;
    const p = calme ? 1 : borne((innerHeight - r.top) / (innerHeight * 1.05));
    f.style.setProperty('--marge', `${(1 - p) * 14}%`);
    f.style.setProperty('--rayon', `${(1 - p) * 45}vw`);
    f.style.setProperty('--zoom', 1.25 - p * .2);
  }
  const r = ecoute.getBoundingClientRect();
  if (r.bottom > 0 && r.top < innerHeight) rond.style.setProperty('--r', `${16 + (calme ? 1 : borne((innerHeight * .6 - r.top) / (r.height * .6))) * 70}%`);
}

/* le menu des petits écrans */
const burger = $('.burger');
const menu = (ouvert) => { document.body.classList.toggle('menu-ouvert', ouvert); burger.setAttribute('aria-expanded', String(ouvert)); $('.mot', burger).textContent = ouvert ? 'Fermer' : 'Menu'; if (ouvert) lenis?.stop(); else lenis?.start(); };
burger.addEventListener('click', () => menu(burger.getAttribute('aria-expanded') !== 'true'));
// le lien est écouté avant le défilement : on relance celui-ci avant de partir vers la rubrique
$$('#menu a').forEach((a) => a.addEventListener('click', () => menu(false), { capture: true }));
$('.voile').addEventListener('click', () => menu(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape') menu(false); });

let position = -1;
function image(t) {
  lenis?.raf(t);
  if (scrollY !== position) { position = scrollY; ouvertures(); jouerCarte(); }
  requestAnimationFrame(image);
}
addEventListener('resize', () => { position = -1; });
jouerCarte();
requestAnimationFrame(image);
})();
