import { activityDays, now, workspaces } from './config.mjs';

export const html = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

const brand = `<a class="brand" href="/"><svg viewBox="0 0 686 447" aria-hidden="true"><use href="/assets/hlj-crest.svg#mark"></use></svg><span>HLJ Capital Advisors</span></a>`;
const dateTime = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });
const format = value => value ? dateTime.format(value * 1000) + ' UTC' : '—';
const day = value => value ? new Date(value * 1000 - 1).toISOString().slice(0, 10) : '';

function page(title, content, { wide = false, links = '' } = {}) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${html(title)} · HLJ Capital Advisors</title><link rel="icon" href="/assets/hlj-crest.svg">
<link rel="stylesheet" href="/_access/ui.css"><script src="/_access/ui.js" defer></script></head>
<body class="${wide ? 'console' : 'entry'}">
<header class="masthead">${brand}<div class="masthead-links">${links}</div></header>
<main class="${wide ? 'console-content' : 'entry-content'}">${content}</main>
<footer>© HLJ Capital Advisors LLC</footer></body></html>`;
}

const message = value => value ? `<p class="message" role="alert">${html(value)}</p>` : '';
const signOut = '<form action="/logout" method="post"><button class="secondary" type="submit">Sign out</button></form>';
const siteLink = '<a class="quiet-link" href="/">Workspaces</a>';

export function login({ owner, next = '/', error = '', expired = false, setup = false }) {
  return page(owner ? 'Owner sign in' : 'Workspace sign in', `
    <section class="panel entry-panel" aria-labelledby="title">
      <p class="eyebrow">${owner ? 'Access administration' : 'AI Infrastructure Comps'}</p>
      <h1 id="title">${owner ? 'Owner sign in' : 'Workspace sign in'}</h1>
      <p class="intro">${owner ? 'Sign in to issue passcodes and review workspace activity.' : 'Enter the passcode you received from HLJ Capital Advisors.'}</p>
      ${message(error || (expired ? 'Your session has ended. Sign in to continue.' : ''))}
      <form method="post" action="${owner ? '/admin/login' : '/login'}" class="stack" data-login-form>
        <input type="hidden" name="next" value="${html(next)}">
        <label>${owner ? 'Owner passphrase' : 'Access passcode'}
          <input type="password" name="secret" required autocomplete="current-password" maxlength="256"
            autocapitalize="off" spellcheck="false">
        </label>
        <button type="submit">Sign in</button>
      </form>
      ${setup ? '<p><a href="/admin/setup">Set up owner access</a></p>' : ''}
      ${owner ? '' : '<p class="fine">Workspace visits are recorded with the passcode used, time, and approximate network location.</p>'}
    </section>`, { links: owner ? '<a class="quiet-link" href="/login">Guest sign in</a>' : '' });
}

export function setup(error = '') {
  return page('Set up owner access', `
    <section class="panel entry-panel" aria-labelledby="title">
      <p class="eyebrow">Access administration</p><h1 id="title">Set up owner access</h1>
      <p class="intro">Use your one-time setup key and choose your owner passphrase.</p>
      ${message(error)}
      <form method="post" action="/admin/setup" class="stack">
        <label>Setup key<input name="setup" type="password" required maxlength="43" autocomplete="off"></label>
        <label>New passphrase<input name="password" type="password" required minlength="20" maxlength="256" autocomplete="new-password"></label>
        <label>Confirm passphrase<input name="confirm" type="password" required minlength="20" maxlength="256" autocomplete="new-password"></label>
        <button type="submit">Set owner passphrase</button>
      </form>
    </section>`);
}

export function notice(title, detail, viewer) {
  const links = viewer ? `${siteLink}${signOut}` : '<a class="quiet-link" href="/login">Sign in</a>';
  return page(title, `<section class="panel entry-panel"><h1>${html(title)}</h1>
    <p class="intro">${html(detail)}</p>${viewer ? '<a class="button" href="/">Return to workspaces</a>' : ''}</section>`, { links });
}

export function account(viewer) {
  return page('Your access', `
    <section class="panel entry-panel">
      <p class="eyebrow">Workspace access</p><h1>${html(viewer.label || 'Owner')}</h1>
      <ul class="workspace-list">${viewer.grants.map(id => `<li><a href="/${id}/">${workspaces[id]}</a></li>`).join('')}</ul>
      ${viewer.passcode_id === null ? '<a class="button" href="/admin/">Access console</a>' : ''}
    </section>`, { links: `${siteLink}${signOut}` });
}

function codeForm(passcode, error = '') {
  const state = passcode || { label: '', grants: [], expires_at: null };
  return `<form class="stack" action="${state.id ? '/admin/passcodes/' + state.id : '/admin/passcodes'}" method="post">
    ${message(error)}
    <label>Recipient or team <input name="label" maxlength="100" required placeholder="e.g. Research team" value="${html(state.label)}"></label>
    <fieldset><legend>Workspace permissions</legend><div class="permissions">
      ${Object.entries(workspaces).map(([id, name]) => `<label><input type="checkbox" name="grant" value="${id}" ${state.grants.includes(id) ? 'checked' : ''}><span>${name}</span></label>`).join('')}
    </div></fieldset>
    <label>Last valid day <span class="muted">(optional, UTC)</span><input name="expiry" type="date" value="${html(day(state.expires_at))}"></label>
    <button type="submit">${state.id ? 'Save permissions' : 'Generate passcode'}</button>
    ${state.id ? '<a class="quiet-link" href="/admin/">Cancel</a>' : ''}
  </form>`;
}

const stateOf = item => item.revoked_at ? 'Revoked' : item.expires_at && item.expires_at <= now() ? 'Expired' : 'Active';

export function admin({ passcodes, counts, events, filters, edit, error, generated, status }) {
  const byCode = new Map();
  for (const row of counts) {
    if (!byCode.has(row.passcode_id)) byCode.set(row.passcode_id, new Map());
    byCode.get(row.passcode_id).set(row.workspace, row);
  }
  const latest = counts.reduce((max, row) => Math.max(max, row.latest), 0);
  const total = counts.reduce((sum, row) => sum + row.total, 0);
  const active = passcodes.filter(item => stateOf(item) === 'Active').length;
  const numbers = new Intl.NumberFormat('en-US');

  const reveal = generated ? `<section class="panel reveal" aria-labelledby="passcode-created">
    <div><p class="eyebrow">Ready to share</p><h2 id="passcode-created">Passcode for ${html(generated.label)}</h2>
    <p>Copy it now. This is the only time it will be shown.</p></div>
    <div class="copy-row"><input id="new-passcode" aria-label="Generated passcode" readonly value="${html(generated.secret)}">
    <button type="button" data-copy="new-passcode">Copy passcode</button></div><output aria-live="polite" data-copy-status></output>
  </section>` : '';

  const table = passcodes.length ? `<div class="table-wrap" tabindex="0" role="region" aria-label="Workspace counts by passcode">
    <table><thead><tr><th scope="col">Recipient</th>${Object.values(workspaces).map(name => `<th scope="col" class="number">${name}</th>`).join('')}
      <th scope="col">Last visit</th><th scope="col">Expires (UTC)</th><th scope="col">Manage</th></tr></thead>
    <tbody>${passcodes.map(item => {
      const stats = byCode.get(item.id);
      const last = stats ? Math.max(...Array.from(stats.values(), row => row.latest)) : null;
      const state = stateOf(item);
      return `<tr><th scope="row"><strong>${html(item.label)}</strong><small class="badge ${state.toLowerCase()}">${state}</small></th>
        ${Object.keys(workspaces).map(id => `<td class="number" title="${item.grants.includes(id) ? 'Permitted' : 'No current permission'}">
          ${stats?.has(id) ? numbers.format(stats.get(id).total) : item.grants.includes(id) ? '0' : '<span class="muted">—</span>'}</td>`).join('')}
        <td>${format(last)}</td><td>${day(item.expires_at) || 'No expiry'}</td>
        <td><div class="actions"><a href="/admin/?code=${item.id}#activity">Activity</a>
        ${state !== 'Revoked' ? `<a href="/admin/?edit=${item.id}#passcode">Edit</a>
        <form action="/admin/passcodes/${item.id}/revoke" method="post" data-revoke>
          <button class="text-danger" type="submit">Revoke</button></form>` : ''}</div></td></tr>`;
    }).join('')}</tbody></table></div>` : '<p class="empty">Generate a passcode to get started.</p>';

  const choice = (value, label, selected) => `<option value="${html(value)}"${value === selected ? ' selected' : ''}>${html(label)}</option>`;
  const older = new URLSearchParams();
  if (filters.id) older.set('code', filters.id);
  if (filters.workspace) older.set('workspace', filters.workspace);
  if (events.length > 50) older.set('before', events[49].id);
  const log = events.length ? `<div class="table-wrap" tabindex="0" role="region" aria-label="Recent access activity">
    <table><thead><tr><th scope="col">Time (UTC)</th><th scope="col">Recipient</th><th scope="col">Workspace</th>
    <th scope="col">Approx. location</th><th scope="col">Network</th></tr></thead>
    <tbody>${events.slice(0, 50).map(event => `<tr><td>${format(event.happened_at)}</td><td>${html(event.label)}</td>
      <td>${html(workspaces[event.workspace])}</td><td>${html(event.place || 'Unavailable')}</td>
      <td class="network">${html(event.network || 'Unavailable')}</td></tr>`).join('')}</tbody></table></div>` :
    '<p class="empty">No workspace visits match these filters.</p>';

  return page('Access console', `
    <div class="hero"><div><p class="eyebrow">Owner console</p><h1>Workspace access</h1>
      <p class="intro">Issue individual passcodes, set workspace permissions, and see when each code is used.</p></div></div>
    <div class="metrics" aria-label="Access summary">
      <div><span>Active passcodes</span><strong>${numbers.format(active)}</strong></div>
      <div><span>Workspace visits · ${activityDays} days</span><strong>${numbers.format(total)}</strong></div>
      <div><span>Latest workspace visit</span><strong class="date-metric">${format(latest)}</strong></div>
    </div>
    ${reveal}
    ${status ? `<p class="notice" role="status">${html(status)}</p>` : ''}
    <div class="console-grid">
      <section class="panel issue" id="passcode"><h2>${edit?.id ? 'Edit passcode' : 'New passcode'}</h2>
        <p>${edit?.id ? 'Saving changes signs out current sessions for this passcode.' : 'Give each recipient a separate passcode for individual activity records.'}</p>
        ${codeForm(edit, error)}
      </section>
      <div class="ledgers">
        <section class="panel ledger"><div class="panel-heading"><h2>Passcodes</h2><p>Visits in the past ${activityDays} days</p></div>${table}</section>
        <section class="panel ledger" id="activity">
      <div class="panel-heading"><h2>Workspace activity</h2><p>Successful workspace page loads</p>
        <form class="activity-filters" action="/admin/#activity">
          <label>Recipient <select name="code">${choice(0, 'All passcodes', filters.id)}${passcodes.map(item => choice(item.id, item.label, filters.id)).join('')}</select></label>
          <label>Workspace <select name="workspace">${choice('', 'All workspaces', filters.workspace)}${Object.entries(workspaces).map(([id, name]) => choice(id, name, filters.workspace)).join('')}</select></label>
          <button type="submit" class="secondary">Filter</button>
        </form>
      </div>${log}
      ${events.length > 50 ? `<div class="panel-heading"><a href="/admin/?${html(older)}#activity">Older visits</a></div>` : ''}
        </section>
      </div>
    </div>`, { wide: true, links: `${siteLink}${signOut}` });
}
