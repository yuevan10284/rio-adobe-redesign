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
