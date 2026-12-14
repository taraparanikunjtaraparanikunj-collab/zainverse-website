import { initScene } from './scene.js';

/* ---------- loader ---------- */
const loader = document.getElementById('loader');
const loaderFill = document.getElementById('loader-fill');
const loaderPct = document.getElementById('loader-pct');

let pct = 0;
const tick = setInterval(() => {
  pct = Math.min(96, pct + Math.random() * 12 + 3);
  if (loaderFill) loaderFill.style.width = pct + '%';
  if (loaderPct) loaderPct.textContent = String(Math.round(pct)).padStart(2, '0');
}, 120);

function finishLoader() {
  clearInterval(tick);
  if (loaderFill) loaderFill.style.width = '100%';
  if (loaderPct) loaderPct.textContent = '100';
  document.body.classList.add('is-loaded');
  window.setTimeout(() => {
    loader?.classList.add('is-gone');
    document.body.classList.remove('is-locked');
  }, 450);
}

document.body.classList.add('is-locked');
window.addEventListener('zainverse:ready', () => window.setTimeout(finishLoader, 350), {
  once: true,
});
// safety net: never trap the visitor behind the loader
window.setTimeout(finishLoader, 4200);

initScene();

/* ---------- scroll reveal ---------- */
const revealItems = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
  );
  revealItems.forEach((el, i) => {
    el.style.setProperty('--delay', `${(i % 6) * 70}ms`);
    io.observe(el);
  });
} else {
  revealItems.forEach((el) => el.classList.add('is-in'));
}

/* ---------- nav state ---------- */
const nav = document.querySelector('.nav');
const onScroll = () => {
  nav?.classList.toggle('is-stuck', window.scrollY > 24);
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---------- marquee: duplicate for a seamless loop ---------- */
document.querySelectorAll('.marquee__track').forEach((track) => {
  track.innerHTML += track.innerHTML;
});

/* ---------- card tilt ---------- */
const finePointer = window.matchMedia('(pointer: fine)').matches;
if (finePointer) {
  document.querySelectorAll('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${(-y * 4).toFixed(
        2
      )}deg) rotateY(${(x * 5).toFixed(2)}deg) translate(-4px,-4px)`;
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });

  /* ---------- block cursor ---------- */
  const cursor = document.querySelector('.cursor');
  if (cursor) {
    let cx = window.innerWidth / 2;
    let cy = window.innerHeight / 2;
    let tx = cx;
    let ty = cy;
    window.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      cursor.classList.add('is-on');
    });
    const loop = () => {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      cursor.style.transform = `translate3d(${cx - 7}px, ${cy - 7}px, 0)`;
      requestAnimationFrame(loop);
    };
    loop();

    document.querySelectorAll('a, button, .card').forEach((el) => {
      el.addEventListener('pointerenter', () => cursor.classList.add('is-big'));
      el.addEventListener('pointerleave', () => cursor.classList.remove('is-big'));
    });
  }
}

/* ---------- smooth anchor scroll ---------- */
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (e) => {
    const id = link.getAttribute('href');
    if (!id || id === '#') return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
      block: 'start',
    });
  });
});

/* ---------- year ---------- */
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

/* product vault + admin */
import './app.js';
