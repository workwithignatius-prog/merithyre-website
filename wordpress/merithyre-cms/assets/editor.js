/*
 * MeritHyre "Edit website" screen.
 *
 * Shows the website in a frame (?mh-edit). The page itself (edit-runtime in the website) handles
 * clicking and typing and reports every change here; this screen keeps the draft, saves it to
 * WordPress as people work, offers undo, the side panels (site settings, page settings, item
 * details, history) and the Publish button.
 */
(function () {
  'use strict';

  var C = window.MH_EDITOR;
  var root = document.getElementById('mh-editor');
  if (!C || !root) return;

  var siteOrigin = new URL(C.site).origin;
  var state = null; // { draft, editable, canPublish, unpublished, meta }
  var frame, statusEl, publishBtn, undoBtn, redoBtn, pageSelect, pageSettingsBtn, panel, panelBody, panelTitle;
  var current = { page: null, url: '' };
  var undoStack = [], redoStack = [], lastPushKey = '', lastPushAt = 0;
  var pending = {}, saveTimer = null, saving = false;

  /* ---------- helpers ---------- */

  function h(tag, attrs) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else if (k === 'className') e.className = attrs[k];
      else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      (Array.isArray(c) ? c : [c]).forEach(function (x) { e.append(x && x.nodeType ? x : String(x)); });
    }
    return e;
  }
  function getAt(obj, path) {
    if (!path) return obj;
    return path.split('.').reduce(function (v, k) { return v == null ? undefined : v[k]; }, obj);
  }
  function setAt(obj, path, value) {
    var keys = path.split('.'), v = obj;
    keys.slice(0, -1).forEach(function (k, i) {
      if (v[k] === null || typeof v[k] !== 'object') v[k] = /^\d+$/.test(keys[i + 1]) ? [] : {};
      v = v[k];
    });
    v[keys[keys.length - 1]] = value;
  }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function canEdit(path) {
    return state.editable.some(function (p) { return p === '' || path === p || path.indexOf(p + '.') === 0; });
  }
  function api(method, path, body) {
    return fetch(C.rest + path, {
      method: method,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': C.nonce },
      body: body ? JSON.stringify(body) : undefined,
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(j.message || ('The server answered ' + r.status + '.'));
        return j;
      });
    });
  }
  function when(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  }
  function toast(text, kind) {
    var t = h('div', { className: 'mh-toast' + (kind ? ' is-' + kind : ''), role: 'status', text: text });
    document.body.append(t);
    setTimeout(function () { t.classList.add('is-out'); }, 3800);
    setTimeout(function () { t.remove(); }, 4400);
  }

  /* ---------- talking to the page ---------- */

  function post(msg) {
    if (!frame || !frame.contentWindow) return;
    msg.mh = 1;
    frame.contentWindow.postMessage(msg, siteOrigin);
  }
  function sendDoc(type) { post({ type: type || 'doc', doc: state.draft, editable: state.editable }); }

  window.addEventListener('message', function (e) {
    if (!frame || e.source !== frame.contentWindow || e.origin !== siteOrigin) return;
    var m = e.data;
    if (!m || m.mh !== 1) return;
    if (m.type === 'ready' || m.type === 'page') {
      current = { page: m.page || null, url: m.url || '' };
      if (m.type === 'ready') { sendDoc('init'); frameLoaded(); }
      syncPageMenu();
    } else if (m.type === 'change') {
      if (!canEdit(m.path)) return;
      remember(m.path);
      setAt(state.draft, m.path, m.value);
      queue(m.path);
      if (panel.dataset.path && (m.path === panel.dataset.path || m.path.indexOf(panel.dataset.path + '.') === 0 || panel.dataset.path.indexOf(m.path + '.') === 0)) refreshPanel();
    } else if (m.type === 'details') {
      openDetails(m.path);
    } else if (m.type === 'pickImage') {
      pickImage(m.path);
    } else if (m.type === 'navigate') {
      if (typeof m.href === 'string' && m.href.indexOf(C.site) === 0) load(m.href.slice(C.site.length) || '/');
      else toast('That page is not part of the website.');
    } else if (m.type === 'undo') undo();
    else if (m.type === 'redo') redo();
    else if (m.type === 'save') saveNow();
  });

  /* ---------- undo ---------- */

  function remember(key) {
    var now = Date.now();
    // Typing in the same place counts as one step.
    if (key && key === lastPushKey && now - lastPushAt < 2000) { lastPushAt = now; return; }
    undoStack.push(JSON.stringify(state.draft));
    if (undoStack.length > 100) undoStack.shift();
    redoStack = [];
    lastPushKey = key || ''; lastPushAt = now;
    syncButtons();
  }
  function restore(from, to) {
    if (!from.length) return;
    to.push(JSON.stringify(state.draft));
    var before = state.draft;
    state.draft = JSON.parse(from.pop());
    lastPushKey = '';
    Object.keys(Object.assign({}, before, state.draft)).forEach(function (k) {
      if (JSON.stringify(before[k]) !== JSON.stringify(state.draft[k]) && canEdit(k)) queue(k);
      else if (JSON.stringify(before[k]) !== JSON.stringify(state.draft[k])) {
        // Sales: only their parts (pricing, testimonials) can differ.
        Object.keys(Object.assign({}, before[k], state.draft[k])).forEach(function (k2) {
          if (canEdit(k + '.' + k2)) queue(k + '.' + k2);
        });
      }
    });
    sendDoc();
    refreshPanel();
    syncButtons();
  }
  function undo() { restore(undoStack, redoStack); }
  function redo() { restore(redoStack, undoStack); }

  /* ---------- saving ---------- */

  function queue(path) {
    // A change inside something already queued is covered by it.
    Object.keys(pending).forEach(function (p) { if (p.indexOf(path + '.') === 0) delete pending[p]; });
    var covered = Object.keys(pending).some(function (p) { return path === p || path.indexOf(p + '.') === 0; });
    if (!covered) pending[path] = true;
    setStatus('Saving…');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 700);
  }
  function saveNow() {
    clearTimeout(saveTimer);
    var paths = Object.keys(pending);
    if (!paths.length || saving) { if (!paths.length && !saving) setStatus(); return Promise.resolve(); }
    pending = {};
    saving = true;
    var patches = paths.map(function (p) { return { path: p, value: clone(getAt(state.draft, p)) }; });
    return api('POST', '/save', { patches: patches }).then(function (r) {
      saving = false;
      state.meta = r.meta; state.unpublished = r.unpublished;
      if (Object.keys(pending).length) return saveNow();
      setStatus();
    }, function (err) {
      saving = false;
      paths.forEach(function (p) { if (!Object.keys(pending).some(function (q) { return p.indexOf(q + '.') === 0; })) pending[p] = true; });
      setStatus('Not saved: ' + err.message + ' Trying again…', 'error');
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveNow, 5000);
    });
  }
  function setStatus(text, kind) {
    var busy = saving || Object.keys(pending).length;
    if (!text) {
      if (busy) text = 'Saving…';
      else if (state.unpublished) text = state.canPublish ? 'Saved. Not on the website yet.' : 'Saved. Marketing will publish it.';
      else text = 'Everything is on the website.';
    }
    statusEl.textContent = text;
    statusEl.className = 'mh-status' + (kind ? ' is-' + kind : state.unpublished && !busy ? ' is-draft' : '');
    syncButtons();
  }
  function syncButtons() {
    if (undoBtn) { undoBtn.disabled = !undoStack.length; redoBtn.disabled = !redoStack.length; }
    if (publishBtn) publishBtn.disabled = !state.unpublished && !Object.keys(pending).length && !saving;
  }
  window.addEventListener('beforeunload', function (e) {
    if (saving || Object.keys(pending).length) { saveNow(); e.preventDefault(); e.returnValue = ''; }
  });

  /* ---------- pages and devices ---------- */

  function load(path) {
    var url = C.site + path;
    url += (url.indexOf('?') < 0 ? '?' : '&') + 'mh-edit=1';
    root.classList.add('is-loading');
    frame.src = url;
    closePanel();
  }
  function frameLoaded() { root.classList.remove('is-loading'); }
  function syncPageMenu() {
    var path = current.url.indexOf(C.site) === 0 ? current.url.slice(C.site.length).replace(/[#].*$/, '') : '';
    var found = false;
    Array.prototype.forEach.call(pageSelect.options, function (o) { if (o.value === path) { pageSelect.value = path; found = true; } });
    if (!found) {
      var extra = pageSelect.querySelector('[data-extra]') || h('option', { 'data-extra': true });
      extra.value = path; extra.textContent = path || 'This page';
      pageSelect.append(extra); pageSelect.value = path;
    }
    pageSettingsBtn.disabled = !current.page || !getAt(state.draft, current.page + '.seo');
  }
  function setDevice(name, btn) {
    root.dataset.device = name;
    Array.prototype.forEach.call(root.querySelectorAll('.mh-device button'), function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
  }

  /* ---------- forms (side panel) ---------- */

  var LABELS = {
    q: 'Question', a: 'Answer', href: 'Link', text: 'Text', title: 'Heading', body: 'Text', eyebrow: 'Small label above the heading',
    label: 'Label', value: 'Number or short text', name: 'Name', blurb: 'Short description', monthly: 'Price per month, paid monthly ($)',
    annual: 'Price per month, paid yearly ($)', users: 'Recruiters included', tag: 'Badge (leave empty for none)', featured: 'Highlight this plan',
    features: 'What it includes', from: 'Starting price per month ($)', price: 'Price ($)', detail: 'Details', quote: 'Quote',
    author: 'Name and role', company: 'Company (leave empty for none)', description: 'Description in Google and when shared',
    phone: 'Phone', email: 'Email', address: 'Address', linkedin: 'LinkedIn', x: 'X (Twitter)', facebook: 'Facebook', youtube: 'YouTube',
    announcement: 'Announcement bar (scrolls at the very top)', leadPopup: 'Pop-up asking for contact details', enabled: 'Show the pop-up',
    delaySeconds: 'Seconds before it first appears', reopenSeconds: 'Seconds before it comes back the 2nd time', lastReopenSeconds: 'Seconds before it comes back the 3rd (last) time', button: 'Button',
    perks: 'Ticks under the form', thanks: 'Message after sending', contact: 'Contact details', socials: 'Social media links',
    seo: 'Search and sharing', primary: 'Main button', secondary: 'Second button', items: 'Items', proof: 'Small tag',
    trialCredit: 'Free credit for new accounts ($)', trialFeatures: 'What the free trial includes', plans: 'Plans', enterprise: 'Enterprise',
    addOns: 'Add-ons', faqs: 'Questions and answers', stats: 'Numbers', badges: 'Badges', src: 'Picture', alt: 'Description of the picture (for screen readers and Google)'
  };
  var HIDDEN = { icon: 1, id: 1, kind: 1, slug: 1 };
  var LONG = { body: 1, description: 1, a: 1, quote: 1, blurb: 1, detail: 1, thanks: 1 };
  var HELP = {
    title: 'Put *stars* around words to highlight them. Press Enter for a new line.',
    description: 'One or two sentences, up to 160 characters.',
    href: 'A page on this site like /pricing/, or a full address like https://…'
  };
  function label(key) {
    if (LABELS[key]) return LABELS[key];
    if (/^\d+$/.test(key)) return 'Item ' + (+key + 1);
    var s = key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').toLowerCase();
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function field(path, key, value) {
    var locked = !canEdit(path);
    var id = 'f-' + path.replace(/\./g, '-');
    var change = function (v) {
      remember(path);
      setAt(state.draft, path, v);
      queue(path);
      clearTimeout(field.t);
      field.t = setTimeout(function () { sendDoc(); }, 150);
    };
    if (typeof value === 'boolean') {
      var cb = h('input', { type: 'checkbox', id: id, disabled: locked });
      cb.checked = value;
      cb.addEventListener('change', function () { change(cb.checked); });
      return h('div', { className: 'mh-field is-check' }, cb, h('label', { for: id, text: label(key) }));
    }
    if (typeof value === 'number') {
      var num = h('input', { type: 'number', id: id, step: 'any', disabled: locked });
      num.value = value;
      num.addEventListener('input', function () { if (num.value !== '' && isFinite(+num.value)) change(+num.value); });
      return h('div', { className: 'mh-field' }, h('label', { for: id, text: label(key) }), num);
    }
    if (Array.isArray(value) && value.every(function (x) { return typeof x === 'string'; })) {
      var ta = h('textarea', { id: id, rows: Math.min(10, Math.max(3, value.length + 1)), disabled: locked });
      ta.value = value.join('\n');
      ta.addEventListener('input', function () { change(ta.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean)); });
      return h('div', { className: 'mh-field' }, h('label', { for: id, text: label(key) }), ta, h('p', { className: 'mh-help', text: 'One per line.' }));
    }
    if (Array.isArray(value)) return listField(path, key, value, locked);
    if (value && typeof value === 'object') {
      if (typeof value.src === 'string' && Object.keys(value).every(function (k) { return k in { src: 1, alt: 1, width: 1, height: 1 }; })) return imageField(path, key, value, locked);
      var box = h('fieldset', { className: 'mh-group' }, h('legend', { text: label(key) }));
      Object.keys(value).forEach(function (k) { if (!HIDDEN[k]) box.append(field(path + '.' + k, k, value[k])); });
      return box;
    }
    var str = value == null ? '' : String(value);
    var long = LONG[key] || str.length > 70 || str.indexOf('\n') >= 0;
    var input = long ? h('textarea', { id: id, rows: Math.min(8, Math.max(3, Math.ceil(str.length / 48))), disabled: locked }) : h('input', { type: 'text', id: id, disabled: locked });
    input.value = str;
    var count = key === 'description' ? h('span', { className: 'mh-count' }) : null;
    var upd = function () { if (count) { count.textContent = input.value.length + ' / 160'; count.classList.toggle('is-over', input.value.length > 160); } };
    input.addEventListener('input', function () { change(input.value); upd(); });
    upd();
    return h('div', { className: 'mh-field' }, h('label', { for: id, text: label(key) }), input, HELP[key] ? h('p', { className: 'mh-help', text: HELP[key] }) : null, count);
  }

  function listField(path, key, list, locked) {
    var box = h('fieldset', { className: 'mh-group mh-list' }, h('legend', { text: label(key) }));
    var set = function (next) { remember(path); setAt(state.draft, path, next); queue(path); sendDoc(); refreshPanel(true); };
    list.forEach(function (item, i) {
      var head = h('div', { className: 'mh-item-head' },
        h('strong', { text: (item && (item.text || item.title || item.name || item.q || item.label)) || ('Item ' + (i + 1)) }),
        locked ? null : h('span', { className: 'mh-item-tools' },
          i > 0 ? h('button', { type: 'button', text: '↑', title: 'Move up', onclick: function () { var n = list.slice(); n.splice(i - 1, 0, n.splice(i, 1)[0]); set(n); } }) : null,
          i < list.length - 1 ? h('button', { type: 'button', text: '↓', title: 'Move down', onclick: function () { var n = list.slice(); n.splice(i + 1, 0, n.splice(i, 1)[0]); set(n); } }) : null,
          h('button', { type: 'button', text: 'Remove', className: 'is-danger', onclick: function () { if (list.length < 2) { toast('A list needs at least one item.'); return; } var n = list.slice(); n.splice(i, 1); set(n); } })
        ));
      var body = h('div', { className: 'mh-item' }, head);
      if (item && typeof item === 'object') Object.keys(item).forEach(function (k) { if (!HIDDEN[k]) body.append(field(path + '.' + i + '.' + k, k, item[k])); });
      else body.append(field(path + '.' + i, String(i), item));
      box.append(body);
    });
    if (!locked) {
      box.append(h('button', { type: 'button', className: 'button', text: '+ Add one', onclick: function () {
        var blank = clone(list[list.length - 1]);
        (function empty(o) { Object.keys(o).forEach(function (k) { if (HIDDEN[k]) return; if (typeof o[k] === 'string') o[k] = ''; else if (Array.isArray(o[k]) && o[k].every(function (x) { return typeof x === 'string'; })) o[k] = []; else if (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) empty(o[k]); }); })(blank && typeof blank === 'object' ? blank : {});
        set(list.concat([typeof blank === 'string' ? '' : blank]));
      } }));
    }
    return box;
  }

  function imageField(path, key, value, locked) {
    var img = h('img', { src: value.src.charAt(0) === '/' ? C.site + value.src : value.src, alt: '' });
    return h('fieldset', { className: 'mh-group' }, h('legend', { text: label(key) }), img,
      locked ? null : h('button', { type: 'button', className: 'button', text: 'Change picture', onclick: function () { pickImage(path); } }),
      field(path + '.alt', 'alt', value.alt || ''));
  }

  function pickImage(path) {
    if (!canEdit(path) || !window.wp || !wp.media) return;
    var media = wp.media({ title: 'Choose a picture', button: { text: 'Use this picture' }, library: { type: 'image' }, multiple: false });
    media.on('select', function () {
      var a = media.state().get('selection').first().toJSON();
      var old = getAt(state.draft, path);
      var next = { src: a.url, alt: a.alt || (old && old.alt) || '' };
      if (old && typeof old === 'object') next = Object.assign({}, old, next);
      remember(path);
      setAt(state.draft, path, typeof old === 'string' ? a.url : next);
      queue(path);
      sendDoc();
      refreshPanel();
    });
    media.open();
  }

  /* ---------- side panel ---------- */

  function openPanel(title, path, build) {
    panel.dataset.path = path || '';
    panel._build = build;
    panelTitle.textContent = title;
    panelBody.replaceChildren(build());
    root.classList.add('has-panel');
    if (path) post({ type: 'show', path: path });
  }
  function refreshPanel(force) {
    if (!root.classList.contains('has-panel') || !panel._build) return;
    var typing = document.activeElement && panelBody.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (typing && !force) return; // Don't redraw under someone's cursor; it's already up to date.
    panelBody.replaceChildren(panel._build());
  }
  function closePanel() { root.classList.remove('has-panel'); panel.dataset.path = ''; panel._build = null; }

  function openDetails(path) {
    if (getAt(state.draft, path) === undefined) return;
    openPanel('Details', path, function () {
      var v = getAt(state.draft, path);
      var parts = path.split('.');
      var wrap = h('div');
      if (v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).forEach(function (k) { if (!HIDDEN[k]) wrap.append(field(path + '.' + k, k, v[k])); });
      else wrap.append(field(path, parts[parts.length - 1], v));
      return wrap;
    });
  }

  function openSiteSettings() {
    openPanel('Site settings', 'settings', function () {
      var s = state.draft.settings || {};
      var wrap = h('div', null, h('p', { className: 'mh-intro', text: 'Things that appear on every page. Changes show on the page as you type.' }));
      ['contact', 'socials', 'announcement', 'leadPopup', 'description'].forEach(function (k) { if (k in s) wrap.append(field('settings.' + k, k, s[k])); });
      Object.keys(s).forEach(function (k) { if (['contact', 'socials', 'announcement', 'leadPopup', 'description'].indexOf(k) < 0 && !HIDDEN[k]) wrap.append(field('settings.' + k, k, s[k])); });
      if (state.draft.pricing && canEdit('pricing')) {
        wrap.append(h('p', { className: 'mh-intro', text: 'Prices are changed on the Pricing page: click a price, plan name or feature and type.' }));
      }
      return wrap;
    });
  }

  function openPageSettings() {
    if (!current.page) return;
    var path = current.page + '.seo';
    openPanel('Page settings', path, function () {
      var v = getAt(state.draft, path) || {};
      return h('div', null,
        h('p', { className: 'mh-intro', text: 'How this page appears in Google and when someone shares the link.' }),
        field(path + '.title', 'title', v.title || ''),
        field(path + '.description', 'description', v.description || ''));
    });
  }

  function openHistory() {
    openPanel('History', '', function () {
      var wrap = h('div', null, h('p', { className: 'mh-intro', text: 'Every time the website is published, a copy is kept here. Restoring one puts it in the editor; press Publish to put it on the website.' }));
      var list = h('ul', { className: 'mh-history' }, h('li', { text: 'Loading…' }));
      wrap.append(list);
      if (state.unpublished && state.canPublish) {
        wrap.append(h('button', { type: 'button', className: 'button is-danger-outline', text: 'Throw away the changes that are not published', onclick: function () {
          if (!confirm('Throw away every change since the last publish?')) return;
          saveNow().then(function () { return api('POST', '/discard'); }).then(function (s) { applyState(s); toast('Changes thrown away.'); closePanel(); });
        } }));
      }
      api('GET', '/versions').then(function (rows) {
        list.replaceChildren();
        if (!rows.length) list.append(h('li', { text: 'Nothing published from here yet.' }));
        rows.forEach(function (r, i) {
          list.append(h('li', null,
            h('div', null, h('strong', { text: when(r.date) }), i === 0 ? h('span', { className: 'mh-pill', text: 'On the website' }) : null),
            h('div', { className: 'mh-muted', text: 'Published by ' + (r.who || 'someone') }),
            i === 0 ? null : h('button', { type: 'button', className: 'button', text: 'Restore', onclick: function () {
              if (!confirm('Put this version in the editor? Your current unpublished changes are replaced.')) return;
              saveNow().then(function () { return api('POST', '/restore', { id: r.id }); }).then(function (s) { remember('restore'); applyState(s); toast('Restored. Check it, then press Publish.'); });
            } })));
        });
      }, function (e) { list.replaceChildren(h('li', { text: e.message })); });
      return wrap;
    });
  }

  /* ---------- publish ---------- */

  function publish() {
    if (!state.canPublish) return;
    var dialog = h('div', { className: 'mh-modal', role: 'dialog', 'aria-modal': 'true' },
      h('div', { className: 'mh-modal-box' },
        h('h2', { text: 'Publish your changes?' }),
        h('p', { text: C.connected ? 'The website updates in about 4 minutes. Everyone sees the new version after that.' : 'Website publishing is not set up yet (Settings > Website publishing), so this saves the version but the website will not change until it is.' }),
        h('div', { className: 'mh-modal-row' },
          h('button', { type: 'button', className: 'button', text: 'Not yet', onclick: function () { dialog.remove(); } }),
          h('button', { type: 'button', className: 'button button-primary', text: 'Publish', onclick: function (e) {
            e.target.disabled = true; e.target.textContent = 'Publishing…';
            saveNow().then(function () { return api('POST', '/publish'); }).then(function (r) {
              dialog.remove();
              state.meta = r.meta; state.unpublished = false; setStatus();
              var ok = r.publish && r.publish.ok;
              toast(ok ? 'Published. The website updates in about 4 minutes.' : 'Saved as the new version, but the website could not be updated: ' + ((r.publish && r.publish.message) || 'publishing is not set up.'), ok ? 'ok' : 'error');
            }, function (err) { dialog.remove(); toast('Not published: ' + err.message, 'error'); });
          } })
        )));
    document.body.append(dialog);
  }

  /* ---------- first-time tips ---------- */

  function tips(force) {
    try { if (!force && localStorage.getItem('mh-editor-tips')) return; localStorage.setItem('mh-editor-tips', '1'); } catch { /* private mode */ }
    var box = h('div', { className: 'mh-modal' },
      h('div', { className: 'mh-modal-box mh-tips' },
        h('h2', { text: 'How to edit the website' }),
        h('ol', null,
          h('li', null, h('strong', { text: 'Click any text' }), ' and type. Press Enter or click somewhere else when you\'re done.'),
          h('li', null, h('strong', { text: 'Click a button' }), ' to change its text or where it goes.'),
          h('li', null, h('strong', { text: 'Click a picture' }), ' to replace it.'),
          h('li', null, h('strong', { text: 'Hover a card or list item' }), ' to move, copy or delete it.'),
          h('li', null, h('strong', { text: 'Site settings' }), ' has the contact details, social links, announcement bar and pop-up.'),
          h('li', null, 'Changes save by themselves. Nothing changes on the real website until you press ', h('strong', { text: 'Publish' }), '.')),
        h('div', { className: 'mh-modal-row' }, h('button', { type: 'button', className: 'button button-primary', text: 'Got it', onclick: function () { box.remove(); } }))));
    document.body.append(box);
  }

  /* ---------- layout ---------- */

  function applyState(s) {
    state = s;
    undoStack = []; redoStack = [];
    sendDoc();
    setStatus();
    refreshPanel();
  }

  function build() {
    pageSelect = h('select', { className: 'mh-pages', 'aria-label': 'Page', onchange: function () { if (pageSelect.value) load(pageSelect.value); } },
      C.pages.map(function (p) { return h('option', { value: p[0], text: p[1] }); }));
    undoBtn = h('button', { type: 'button', className: 'mh-icon', title: 'Undo (Ctrl+Z)', 'aria-label': 'Undo', text: '↶', onclick: undo });
    redoBtn = h('button', { type: 'button', className: 'mh-icon', title: 'Redo (Ctrl+Shift+Z)', 'aria-label': 'Redo', text: '↷', onclick: redo });
    statusEl = h('span', { className: 'mh-status', 'aria-live': 'polite' });
    pageSettingsBtn = h('button', { type: 'button', className: 'mh-btn', text: 'Page settings', onclick: openPageSettings });
    publishBtn = state.canPublish ? h('button', { type: 'button', className: 'mh-publish', text: 'Publish', onclick: publish }) : null;
    var devices = h('div', { className: 'mh-device', role: 'group', 'aria-label': 'Screen size' },
      [['desktop', 'Computer'], ['tablet', 'Tablet'], ['phone', 'Phone']].map(function (d, i) {
        var b = h('button', { type: 'button', text: d[1], 'aria-pressed': i === 0 ? 'true' : 'false', onclick: function () { setDevice(d[0], b); } });
        return b;
      }));
    var menu = h('div', { className: 'mh-menu-list', role: 'menu' },
      C.postsUrl ? h('a', { href: C.postsUrl, role: 'menuitem', text: 'Blog posts' }) : null,
      C.legalUrl ? h('a', { href: C.legalUrl, role: 'menuitem', text: 'Legal pages' }) : null,
      state.canPublish ? h('button', { type: 'button', role: 'menuitem', text: 'History and restore', onclick: function () { more.open = false; openHistory(); } }) : null,
      h('button', { type: 'button', role: 'menuitem', text: 'How to edit', onclick: function () { more.open = false; tips(true); } }),
      h('a', { href: C.site + '/', target: '_blank', rel: 'noopener', role: 'menuitem', text: 'View the website' }));
    var more = h('details', { className: 'mh-menu' }, h('summary', { className: 'mh-btn', text: 'More' }), menu);
    document.addEventListener('click', function (e) { if (more.open && !more.contains(e.target)) more.open = false; });

    var bar = h('header', { className: 'mh-bar' },
      h('a', { className: 'mh-back', href: C.adminUrl, title: 'Back to WordPress', 'aria-label': 'Back to WordPress', text: '←' }),
      h('span', { className: 'mh-brand', text: 'Edit website' }),
      pageSelect, devices, h('span', { className: 'mh-undo' }, undoBtn, redoBtn), statusEl,
      h('span', { className: 'mh-spacer' }),
      canEdit('settings') ? h('button', { type: 'button', className: 'mh-btn', text: 'Site settings', onclick: openSiteSettings }) : null,
      pageSettingsBtn, more, publishBtn);

    panelTitle = h('h2');
    panelBody = h('div', { className: 'mh-panel-body' });
    panel = h('aside', { className: 'mh-panel', 'aria-label': 'Settings' },
      h('div', { className: 'mh-panel-head' }, panelTitle, h('button', { type: 'button', className: 'mh-icon', 'aria-label': 'Close', text: '×', onclick: closePanel })),
      panelBody);

    frame = h('iframe', { className: 'mh-frame', title: 'Your website, ready to edit' });
    var stage = h('div', { className: 'mh-stage' }, h('div', { className: 'mh-frame-wrap' }, frame, h('div', { className: 'mh-frame-loading', text: 'Loading the page…' })), panel);
    root.replaceChildren(bar, stage);
    root.dataset.device = 'desktop';

    var start = (new URLSearchParams(location.search).get('path')) || '/';
    load(start);
    setStatus();
    if (!state.editable.length) toast('Your account can\'t edit the website.', 'error');
    tips();

    // If the page never says hello, the website probably doesn't know this WordPress yet.
    setTimeout(function () {
      if (root.classList.contains('is-loading')) {
        root.classList.remove('is-loading');
        toast('The page loaded, but it isn\'t ready for editing. Publish the website once (the editor switches on with it), then reload this screen.', 'error');
      }
    }, 20000);
  }

  api('GET', '').then(function (s) { state = s; build(); }, function (e) {
    root.replaceChildren(h('div', { className: 'mh-loading', text: 'The editor could not load: ' + e.message }));
  });
})();
