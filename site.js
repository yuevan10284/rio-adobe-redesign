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
