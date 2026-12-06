document.querySelector('[data-login-form]')?.addEventListener('submit', event => {
  const next = event.currentTarget.elements.namedItem('next');
  if (location.hash) next.value += location.hash;
});

document.querySelector('[data-copy]')?.addEventListener('click', async event => {
  const field = document.getElementById(event.currentTarget.dataset.copy);
  const status = document.querySelector('[data-copy-status]');
  try {
    await navigator.clipboard.writeText(field.value);
    status.textContent = 'Passcode copied.';
  } catch {
    field.focus();
    field.select();
    status.textContent = 'Passcode selected. Copy it to share.';
  }
});

for (const form of document.querySelectorAll('[data-revoke]')) {
  form.addEventListener('submit', event => {
    if (!confirm('Revoke this passcode and sign out all its active sessions?')) event.preventDefault();
  });
}
window.addEventListener('pageshow', event => {
  if (event.persisted) {
    if (document.getElementById('new-passcode')) location.replace('/admin/');
    else location.reload();
  }
});
