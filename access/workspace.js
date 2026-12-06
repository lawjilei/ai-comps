(() => {
  const grants = new Set(document.querySelector('meta[name="hlj-grants"]').content.split(','));
  const viewer = document.querySelector('meta[name="hlj-viewer"]').content;
  const known = new Set(['colo', 'neocloud', 'btm-power', 'projects']);
  if (location.pathname === '/') {
    for (const link of document.querySelectorAll('main a[href], .card a[href]')) {
      const [, workspace] = new URL(link.href).pathname.split('/');
      if (known.has(workspace) && !grants.has(workspace)) link.remove();
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    for (const link of document.querySelectorAll('.terminal-sectors [data-route]')) {
      if (known.has(link.dataset.route) && !grants.has(link.dataset.route)) link.remove();
    }
    const nav = document.querySelector('.nav-menu');
    const account = document.createElement('a');
    account.href = viewer === 'owner' ? '/admin/' : '/account/';
    account.textContent = viewer === 'owner' ? 'Access console' : 'Your access · sign out';
    if (nav) {
      nav.append(account);
    } else {
      for (const footer of document.querySelectorAll('.foot, footer')) {
        const link = account.cloneNode(true);
        footer.append(document.createTextNode(' · '), link);
      }
    }
  });

  // Access may have been revoked while the user was on a different page.
  window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
})();
