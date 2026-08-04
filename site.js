document.getElementById('navToggle')?.addEventListener('click', () => {
  const links = document.getElementById('nav-links');
  const btn = document.getElementById('navToggle');
  const open = links.classList.toggle('open');
  btn.setAttribute('aria-expanded', String(open));
});

// No server behind this site, so forms hand off to the visitor's own email
// client with the message pre-filled — works with zero backend or accounts.
const CONTACT_EMAIL = 'info@rioadobe.com'; // TODO confirm real inbox with Rio Adobe before launch

function wireMailtoForm(formId, subjectPrefix) {
  const form = document.getElementById(formId);
  if (!form) return;
  const status = form.querySelector('.form-status');

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    if (!form.reportValidity()) {
      if (status) {
        status.hidden = false;
        status.dataset.state = 'error';
        status.textContent = 'Please fill in the required fields above.';
      }
      return;
    }

    const lines = [];
    form.querySelectorAll('[name]').forEach((el) => {
      const value = el.value.trim();
      if (!value) return;
      lines.push(`${el.dataset.label || el.name}: ${value}`);
    });

    const nameField = form.querySelector('[name="name"]');
    const subject = `${subjectPrefix}${nameField && nameField.value.trim() ? ' — ' + nameField.value.trim() : ''}`;
    const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;

    window.location.href = mailto;

    if (status) {
      status.hidden = false;
      status.dataset.state = 'ok';
      status.textContent = "Opening your email app with this filled in — hit send and we'll get back to you. If nothing opens, call (408) 873-1600 instead.";
    }
  });
}

wireMailtoForm('contactForm', 'Website inquiry');
wireMailtoForm('cateringForm', 'Catering quote request');

// ---------- scroll reveal + menu scrollspy ----------
// Deliberately not using IntersectionObserver here: it's been unreliable
// across some in-app/automated browser contexts in testing (silently never
// fires). A throttled scroll/resize check is a few more lines but can't
// get stuck — content is never left permanently invisible.
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.querySelectorAll('.reveal-group').forEach((group) => {
  Array.from(group.children).forEach((child, i) => {
    child.classList.add('reveal');
    child.style.setProperty('--i', i);
  });
});

const revealEls = Array.from(document.querySelectorAll('.reveal'));
const catLinks = document.querySelectorAll('.menu-cat-nav a');
const catSections = document.querySelectorAll('.menu-category');

if (prefersReducedMotion) {
  revealEls.forEach((el) => el.classList.add('is-visible'));
}

function updateOnScroll() {
  const vh = window.innerHeight;

  if (!prefersReducedMotion) {
    for (const el of revealEls) {
      if (el.classList.contains('is-visible')) continue;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.92 && r.bottom > 0) el.classList.add('is-visible');
    }
  }

  if (catLinks.length) {
    const band = vh * 0.35;
    let currentId = null;
    catSections.forEach((sec) => {
      const r = sec.getBoundingClientRect();
      if (r.top <= band && r.bottom >= band) currentId = sec.id;
    });
    if (currentId) {
      catLinks.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === `#${currentId}`));
    }
  }
}

let scrollTicking = false;
function requestScrollUpdate() {
  if (scrollTicking) return;
  scrollTicking = true;
  requestAnimationFrame(() => { updateOnScroll(); scrollTicking = false; });
}

window.addEventListener('scroll', requestScrollUpdate, { passive: true });
window.addEventListener('resize', requestScrollUpdate);
updateOnScroll();

// ---------- rotating reviews ----------
document.querySelectorAll('.review-carousel').forEach((carousel) => {
  const slides = carousel.querySelectorAll('.review-slide');
  const dots = carousel.querySelectorAll('.review-dot');
  if (slides.length < 2) return;

  let index = 0;
  let timer = null;

  function show(i) {
    index = (i + slides.length) % slides.length;
    slides.forEach((s, n) => s.classList.toggle('is-active', n === index));
    dots.forEach((d, n) => d.classList.toggle('is-active', n === index));
  }

  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  function start() {
    if (prefersReducedMotion) return; // let people click dots manually instead
    stop();
    timer = setInterval(() => show(index + 1), 6000);
  }

  dots.forEach((dot, n) => {
    dot.addEventListener('click', () => {
      show(n);
      start();
    });
  });
  carousel.addEventListener('mouseenter', stop);
  carousel.addEventListener('mouseleave', start);

  show(0);
  start();
});

// ---------- live open/closed status ----------
// Hours: Mon-Fri 11:00-21:30, Sat-Sun 11:00-21:00, restaurant's own
// timezone (Cupertino, CA) regardless of the visitor's local clock.
function formatClock(totalMinutes) {
  let h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  const ampm = h >= 12 ? 'pm' : 'am';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')}${ampm}`;
}

function updateOpenStatus() {
  const badges = document.querySelectorAll('.status-badge');
  if (!badges.length) return;

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    weekday: 'short',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
  }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const isWeekend = map.weekday === 'Sat' || map.weekday === 'Sun';
  const minutesNow = (parseInt(map.hour, 10) % 24) * 60 + parseInt(map.minute, 10);
  const openMin = 11 * 60;
  const closeMin = isWeekend ? 21 * 60 : 21 * 60 + 30;
  const isOpen = minutesNow >= openMin && minutesNow < closeMin;

  let text;
  if (isOpen) {
    text = closeMin - minutesNow <= 30
      ? 'Open now — closing soon'
      : `Open now — until ${formatClock(closeMin)}`;
  } else {
    text = minutesNow < openMin ? 'Closed — opens today at 11:00am' : 'Closed — opens tomorrow at 11:00am';
  }

  badges.forEach((badge) => {
    badge.dataset.state = isOpen ? 'open' : 'closed';
    const textEl = badge.querySelector('.status-text');
    if (textEl) textEl.textContent = text;
  });
}

updateOpenStatus();
setInterval(updateOpenStatus, 60000);
