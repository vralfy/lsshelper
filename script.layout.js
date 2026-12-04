// Configurable grid layout for the game boxes (map, missions, buildings, chat, radio) + the own boxes
// (LSS Helper, vehicle lists).
// Loaded (and re-evaluated) via lsshelper.update.js, the CSS lives in lsshelper.css (body.lss_layout).
// Data attributes / inline CSS variables are used instead of classes, because script.container.js
// resets the classList of #lss_helper on every call.
//
// Settings (all optional, defaults below):
//   ui_layout                on/off
//   layout_columns           number of columns, 0 = automatic (by screen width and visible boxes)
//   layout_height            box height in % of the visible screen height (per grid row)
//   layout_helper            'bottom' | 'top' (own row below/above the boxes) or 'box' (placed freely in the grid)
//   layout_<box>_order       position (lower = earlier)
//   layout_<box>_span        'auto' | '1'..'4' | 'full' columns
//   layout_<box>_rows        '1'..'3' rows, own boxes also 'auto' (height of their content, no inner scrolling)

// own: box created by the helper (script.container.js), may use 'auto' height and gets the fixed height
// + inner scrolling via [data-lss-layout-box]. New boxes are appended, so existing default orders stay the same.
document.lss_helper.layoutBoxes = [
 { key: 'map', id: 'map_outer', label: 'Karte' },
 { key: 'missions', id: 'missions_outer', label: 'Einsätze' },
 { key: 'buildings', id: 'buildings_outer', label: 'Wachen' },
 { key: 'chat', id: 'chat_outer', label: 'Chat' },
 { key: 'radio', id: 'radio_outer', label: 'Funk' },
 { key: 'helper', id: 'lss_helper', label: 'LSS Helper', own: true },
 { key: 'vehicles', id: 'lss_helper_vehicles', label: 'Fahrzeuge', own: true },
 // the helper's mission list, the game's mission box is 'missions' above
 { key: 'missionlist', id: 'lss_helper_missionlist', label: 'Einsatzliste (Helper)', own: true },
 // education check (script.education.js), switched on/off with ui_education
 { key: 'education', id: 'lss_helper_education', label: 'Ausbildungen', own: true },
];

document.lss_helper.initLayoutSettings = () => {
 document.lss_helper.getSetting('ui_layout', 'true');
 document.lss_helper.getSetting('layout_columns', '0');
 document.lss_helper.getSetting('layout_height', '50');
 document.lss_helper.getSetting('layout_helper', '"bottom"');
 document.lss_helper.layoutBoxes.forEach((box, idx) => {
  document.lss_helper.getSetting('layout_' + box.key + '_order', String(idx + 1));
  document.lss_helper.getSetting('layout_' + box.key + '_span', '"auto"');
  document.lss_helper.getSetting('layout_' + box.key + '_rows', box.key === 'helper' ? '"auto"' : '"1"');
 });

 // one-time migration of the first version's defaults (100% height; the helper height was ignored anyway)
 if (!document.lss_helper.getSetting('layout_settings_v2')) {
  if (document.lss_helper.getSetting('layout_height') === 100) {
   document.lss_helper.setSetting('layout_height', '50');
  }
  if (document.lss_helper.getSetting('layout_helper_rows') === '1') {
   document.lss_helper.setSetting('layout_helper_rows', '"auto"');
  }
  document.lss_helper.setSetting('layout_settings_v2', 'true');
 }
};

document.lss_helper.getLayoutMaxCols = () => {
 const columns = parseInt(document.lss_helper.getSetting('layout_columns', '0')) || 0;
 if (columns > 0) {
  return Math.min(columns, 6);
 }
 const width = window.innerWidth;
 if (width < 1200) {
  return 2;
 }
 if (width < 1800) {
  return 3;
 }
 return 4;
};

document.lss_helper.calculateLayout = () => {
 const get = document.lss_helper.getSetting;
 const helperMode = get('layout_helper', '"bottom"');
 const fixedColumns = (parseInt(get('layout_columns', '0')) || 0) > 0;
 const maxCols = document.lss_helper.getLayoutMaxCols();

 const items = document.lss_helper.layoutBoxes
  .map((box) => ({ ...box, el: document.getElementById(box.id) }))
  .filter((box) => box.el && getComputedStyle(box.el).display !== 'none')
  .map((box) => {
   const rows = String(get('layout_' + box.key + '_rows', '"1"'));
   return {
    ...box,
    order: parseInt(get('layout_' + box.key + '_order', '0')) || 0,
    span: String(get('layout_' + box.key + '_span', '"auto"')),
    // own boxes only: height of their content instead of a fixed height with inner scrolling
    autoHeight: !!box.own && rows === 'auto',
    rows: Math.min(3, Math.max(1, parseInt(rows) || 1)),
    // helper in its own row (top/bottom): not part of the column calculation
    fullRow: box.key === 'helper' && helperMode !== 'box',
   };
  });

 const gridItems = items.filter((i) => !i.fullRow);
 const fixedSpan = (i) => (i.span === 'full' ? maxCols : parseInt(i.span) || 0);
 // 'auto': helper box and mission list 2 columns (wide rows), map 2 columns if it fits in one row next to the others, everything else 1
 const wideKeys = ['helper', 'missionlist'];
 const othersSpan = gridItems.reduce((sum, i) => sum + (i.key === 'map' ? 0 : fixedSpan(i) || (wideKeys.includes(i.key) ? 2 : 1)), 0);
 const autoSpan = (i) => {
  if (wideKeys.includes(i.key)) {
   return 2;
  }
  if (i.key === 'map') {
   return maxCols >= 3 && othersSpan + 2 <= maxCols ? 2 : 1;
  }
  return 1;
 };
 gridItems.forEach((i) => (i.colSpan = fixedSpan(i) || autoSpan(i)));

 // automatic column count: don't create more columns than the visible boxes need (no empty columns)
 const totalSpan = Math.max(
  1,
  gridItems.reduce((sum, i) => sum + i.colSpan, 0),
 );
 const cols = fixedColumns ? maxCols : Math.min(maxCols, totalSpan);

 items.forEach((i) => {
  if (i.fullRow) {
   // own row above/below the boxes: 'auto' / 'full' = whole width, otherwise the configured width
   i.colSpan = i.span === 'full' || !fixedSpan(i) ? cols : Math.min(fixedSpan(i), cols);
   i.order = helperMode === 'top' ? -1000 : 999;
  } else {
   i.colSpan = i.span === 'full' ? cols : Math.min(i.colSpan, cols);
  }
 });

 // helper box on 'auto': take whatever is left in the last row, so no hole is left next to it
 const helperItem = gridItems.find((i) => i.key === 'helper' && !fixedSpan(i));
 if (helperItem) {
  const rest = gridItems.filter((i) => i !== helperItem).reduce((sum, i) => sum + i.colSpan, 0) % cols;
  helperItem.colSpan = rest === 0 ? cols : cols - rest;
 }
 return { cols, items };
};

// The layout is only switched on once the page has finished loading: rearranging the boxes while the game
// still builds the building list / the vehicles are preloaded led to a reload loop. Until then the game keeps
// its original layout. Ready = window loaded + vehicle preload finished (or skipped), then 2s to settle.
// Fallback: 60s after this script was loaded, so the layout never stays off if the preload hangs.
document.lss_helper.layoutLoadedAt = document.lss_helper.layoutLoadedAt || Date.now();
document.lss_helper.isLayoutReady = () => {
 const s = document.lss_helper;
 if (Date.now() - s.layoutLoadedAt > 60000) {
  return true;
 }
 const loaded = document.readyState === 'complete' && !!s.vehiclesFetched && !s.vehiclesFetchRunning;
 if (!loaded) {
  s.layoutReadySince = null;
  return false;
 }
 s.layoutReadySince = s.layoutReadySince || Date.now();
 return Date.now() - s.layoutReadySince >= 2000;
};

// ------------------------------------------------------------------
// Reload guard + diagnostics. The game reloaded the page shortly after the layout started (reload loop).
// Every layout start is recorded in localStorage 'lss_helper_layout_runs' (survives the reload):
//   at / config / dom / heap     when and with what the layout started
//   leftAfter / step             seconds until the page was left (pagehide) and the last layout step
//   stable                       still running 60s after the start (no reload caused by the layout)
// Two consecutive runs left within 60s: the layout is not started automatically any more (notice in the
// layout settings with a button to start it anyway). Console: JSON.parse(localStorage.lss_helper_layout_runs)
// ------------------------------------------------------------------
// Live navigation log (no page leave needed): every navigation started by this page, with the code that
// started it, plus programmatic clicks. A navigation that is replaced by the next one before the new page is
// shown never leaves the page, so it only shows up here. Console: document.lss_helper.navigationLog
if (!document.lss_helper.navigationLog) {
 document.lss_helper.navigationLog = [];
 const log = (entry) => {
  document.lss_helper.navigationLog.push({ time: new Date().toLocaleTimeString(), ...entry });
  if (document.lss_helper.navigationLog.length > 20) {
   document.lss_helper.navigationLog.shift();
  }
 };
 const stack = () =>
  String(new Error().stack)
   .split('\n')
   .slice(2, 12)
   .map((l) => l.trim())
   .join(' | ');
 if (window.navigation?.addEventListener) {
  window.navigation.addEventListener('navigate', (e) => {
   log({ kind: 'navigate', type: e.navigationType, url: e.destination?.url, user: e.userInitiated, step: sessionStorage.getItem('lss_helper_step'), stack: stack() });
  });
 } else {
  log({ kind: 'info', text: 'navigation api not available (Chrome / Edge only)' });
 }
 // programmatic clicks (el.click() / dispatchEvent) on links and buttons
 document.addEventListener(
  'click',
  (e) => {
   const el = e.target?.closest?.('a, button, input[type=submit]');
   if (!e.isTrusted && el) {
    log({ kind: 'script click', el: el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''), href: el.getAttribute('href'), stack: stack() });
   }
  },
  true,
 );
}

document.lss_helper.layoutRunsKey = 'lss_helper_layout_runs';
document.lss_helper.readLayoutRuns = () => {
 try {
  return JSON.parse(localStorage.getItem(document.lss_helper.layoutRunsKey) || '[]').filter((r) => Date.now() - r.at < 15 * 60000);
 } catch (_e) {
  return [];
 }
};
document.lss_helper.writeLayoutRuns = (runs) => {
 try {
  localStorage.setItem(document.lss_helper.layoutRunsKey, JSON.stringify(runs.slice(-10)));
 } catch (_e) {
  // ignore
 }
};
// the last two runs (of previous page loads) both ended with leaving the page within 60s after the start
document.lss_helper.isLayoutBlocked = () => {
 if (document.lss_helper.layoutForceStart) {
  return false;
 }
 const last = document.lss_helper.readLayoutRuns().slice(-2);
 return last.length === 2 && last.every((r) => !r.stable && r.leftAfter !== undefined && r.leftAfter < document.lss_helper.layoutStableAfter);
};
// a run is "stable" (not part of a reload loop) after this many seconds without leaving the page
document.lss_helper.layoutStableAfter = 180;
document.lss_helper.layoutStep = (step) => {
 try {
  sessionStorage.setItem('lss_helper_step', step);
 } catch (_e) {
  // ignore
 }
};
document.lss_helper.recordLayoutStart = (layout) => {
 const s = document.lss_helper;
 const run = {
  at: Date.now(),
  // how this page was opened: 'reload' (location.reload / F5) or 'navigate' (link, form, location.href)
  nav: performance.getEntriesByType?.('navigation')?.[0]?.type,
  afterLoad: Math.round((Date.now() - s.layoutLoadedAt) / 1000),
  window: window.innerWidth + 'x' + window.innerHeight,
  config: layout ? layout.cols + ' cols | ' + layout.items.map((i) => i.key + ':' + i.order + '/' + i.colSpan + 'x' + (i.autoHeight ? 'auto' : i.rows)).join(' ') : 'off',
  dom: document.getElementsByTagName('*').length,
  heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + 'MB' : undefined,
 };
 s.writeLayoutRuns([...s.readLayoutRuns(), run]);
 const update = (changes) => s.writeLayoutRuns(s.readLayoutRuns().map((r) => (r.at === run.at ? { ...r, ...changes } : r)));
 // what happened right before leaving the page: last click (user = isTrusted) and form submit
 const describe = (el) => {
  if (!el?.tagName) {
   return '?';
  }
  const path = [];
  for (let e = el; e && e !== document.body && path.length < 4; e = e.parentElement) {
   path.unshift(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''));
  }
  const link = el.closest?.('a');
  return path.join(' > ') + (link?.getAttribute('href') ? ' [href=' + link.getAttribute('href') + (link.target ? ' target=' + link.target : '') + ']' : '');
 };
 let lastClick = null;
 let lastSubmit = null;
 document.addEventListener('click', (e) => (lastClick = { at: Date.now(), user: e.isTrusted, el: describe(e.target) }), true);
 document.addEventListener('submit', (e) => (lastSubmit = { at: Date.now(), user: e.isTrusted, el: describe(e.target), action: e.target?.getAttribute?.('action') }), true);
 const ago = (ev) => (ev ? { ...ev, at: undefined, secondsBefore: Math.round((Date.now() - ev.at) / 100) / 10 } : undefined);
 let beforeUnloadAt = null;
 window.addEventListener('beforeunload', () => (beforeUnloadAt = Date.now()));

 // navigation from code leaves no click / submit event, collect what could have triggered it:
 // form.submit() (no submit event), JS errors, faye messages (the server pushes JS that the game executes)
 // and faye connection changes
 const keep = (list, entry, max) => {
  list.push(entry);
  if (list.length > max) {
   list.shift();
  }
 };
 const errors = [];
 const fayeMessages = [];
 const fayeSuspicious = [];
 const fayeTransport = [];
 let formSubmit = null;
 let fayeStatus = 'hooked';
 window.addEventListener('error', (e) => keep(errors, { at: Date.now(), msg: String(e.message).slice(0, 200), src: (e.filename || '').slice(-80) + ':' + e.lineno }, 5));
 window.addEventListener('unhandledrejection', (e) => keep(errors, { at: Date.now(), msg: 'unhandled: ' + String(e.reason?.message ?? e.reason).slice(0, 200) }, 5));
 if (!HTMLFormElement.prototype.lssHelperSubmit) {
  HTMLFormElement.prototype.lssHelperSubmit = HTMLFormElement.prototype.submit;
  HTMLFormElement.prototype.submit = function (...args) {
   document.lss_helper.layoutFormSubmit = { at: Date.now(), action: this.getAttribute('action'), stack: String(new Error().stack).split('\n').slice(2, 6).join(' | ') };
   return HTMLFormElement.prototype.lssHelperSubmit.apply(this, args);
  };
 }
 try {
  if (typeof faye !== 'undefined' && typeof faye.addExtension === 'function') {
   faye.addExtension({
    incoming: (message, callback) => {
     try {
      const data = typeof message.data === 'string' ? message.data : JSON.stringify(message.data ?? '');
      const entry = { at: Date.now(), channel: message.channel, data: (data ?? '').slice(0, 300) };
      keep(fayeMessages, entry, 8);
      if (/location|reload|href/i.test(data ?? '')) {
       keep(fayeSuspicious, { ...entry, data: data.slice(0, 1000) }, 5);
      }
     } catch (_e) {
      // never break the game's message handling
     }
     callback(message);
    },
   });
   faye.on?.('transport:down', () => keep(fayeTransport, { at: Date.now(), state: 'down' }, 5));
   faye.on?.('transport:up', () => keep(fayeTransport, { at: Date.now(), state: 'up' }, 5));
  } else {
   fayeStatus = 'not found';
  }
 } catch (e) {
  fayeStatus = 'hook failed: ' + e.message;
 }
 const agoList = (list) => list.map(ago);

 // Navigation API (Chrome / Edge): fires synchronously for every navigation of this page, also for
 // location.href = ... / location.reload() from scripts. The stack trace shows which code started it.
 let navigation = null;
 let lastRemoteEval = null;
 const navApi = window.navigation;
 if (navApi?.addEventListener) {
  navApi.addEventListener('navigate', (e) => {
   navigation = {
    at: Date.now(),
    type: e.navigationType,
    url: e.destination?.url,
    user: e.userInitiated,
    // last remote script evaluated by lsshelper.user.js (fetchRemoteFile) before the navigation
    lastEval: sessionStorage.getItem('lss_helper_step'),
    stack: String(new Error().stack)
     .split('\n')
     .slice(1, 12)
     .map((l) => l.trim())
     .join(' | '),
   };
  });
 }
 // remote scripts are re-evaluated every update_scenes ms (lsshelper.update.js): remember when that happened
 const stepWatcher = setInterval(() => {
  const step = sessionStorage.getItem('lss_helper_step') ?? '';
  if (step.startsWith('eval ')) {
   lastRemoteEval = { at: Date.now(), step };
  }
 }, 200);

 window.addEventListener('pagehide', () => {
  clearInterval(stepWatcher);
  formSubmit = document.lss_helper.layoutFormSubmit;
  update({
   leftAfter: Math.round((Date.now() - run.at) / 1000),
   step: sessionStorage.getItem('lss_helper_step'),
   domAtLeave: document.getElementsByTagName('*').length,
   beforeunload: !!beforeUnloadAt,
   visibility: document.visibilityState,
   lastClick: ago(lastClick),
   lastSubmit: ago(lastSubmit),
   formSubmit: ago(formSubmit),
   errors: agoList(errors),
   fayeSuspicious: agoList(fayeSuspicious),
   fayeLast: agoList(fayeMessages.slice(-3)),
   fayeTransport: agoList(fayeTransport),
   faye: fayeStatus,
   // hidden mission iframe of autoPrisonerMission (script.autoPrisoner.js)
   hiddenFrame: ago(document.lss_helper.lastHiddenFrame),
   navigation: navApi ? ago(navigation) : 'navigation api not available',
   lastRemoteEval: ago(lastRemoteEval),
  });
 });
 setTimeout(() => update({ stable: true }), s.layoutStableAfter * 1000);
};

document.lss_helper.updateLayout = () => {
 const body = document.body;
 const row = document.getElementById('row-main-template');
 if (!body || !row) {
  return;
 }
 // once started, the layout stays active (no switching back while e.g. vehicles are reloaded)
 let firstRun = false;
 if (!document.lss_helper.layoutStarted) {
  if (!document.lss_helper.isLayoutReady()) {
   return;
  }
  if (document.lss_helper.isLayoutBlocked()) {
   if (!document.lss_helper.layoutBlockedLogged) {
    document.lss_helper.layoutBlockedLogged = true;
    document.lss_helper.warn('LSS Helper layout not started: the page was reloaded twice within 3 minutes after the layout started', document.lss_helper.readLayoutRuns());
   }
   return;
  }
  document.lss_helper.layoutStarted = true;
  firstRun = true;
  document.lss_helper.log('LSS Helper layout started after', Math.round((Date.now() - document.lss_helper.layoutLoadedAt) / 1000), 's');
 }
 // sub steps of the first run, the last one reached shows up in the diagnostics if the page reloads
 if (firstRun) {
  document.lss_helper.layoutStep('layout:calculate');
 }

 const enabled = document.lss_helper.getSetting('ui_layout', 'true') && window.innerWidth >= 768;
 const layout = enabled ? document.lss_helper.calculateLayout() : null;
 if (firstRun) {
  document.lss_helper.recordLayoutStart(layout);
  document.lss_helper.layoutStep('layout:apply');
 }

 body.classList.toggle('lss_layout', !!layout);
 const factor = Math.min(300, Math.max(20, parseInt(document.lss_helper.getSetting('layout_height', '50')) || 50)) / 100;
 if (layout) {
  row.style.setProperty('--lss-layout-cols', layout.cols);
  row.style.setProperty('--lss-height-factor', factor);
 } else {
  row.style.removeProperty('--lss-layout-cols');
  row.style.removeProperty('--lss-height-factor');
 }

 // applied on every call (cheap): boxes may have been re-created or switched on/off
 document.lss_helper.layoutBoxes.forEach((box) => {
  const el = document.getElementById(box.id);
  if (!el) {
   return;
  }
  const item = layout?.items.find((i) => i.el === el);
  if (!item) {
   el.removeAttribute('data-lss-layout-item');
   el.removeAttribute('data-lss-layout-box');
   ['--lss-span', '--lss-rows', '--lss-order'].forEach((p) => el.style.removeProperty(p));
   return;
  }
  el.setAttribute('data-lss-layout-item', box.key);
  // fixed height + inner scrolling for the own boxes, unless their height is 'auto'
  el.toggleAttribute('data-lss-layout-box', !!box.own && !item.autoHeight);
  el.style.setProperty('--lss-span', item.colSpan);
  el.style.setProperty('--lss-rows', item.autoHeight ? 1 : item.rows);
  el.style.setProperty('--lss-order', item.order);
 });

 // leaflet caches the container size, tell it about a new one
 const mapEl = document.getElementById('map');
 const size = mapEl ? mapEl.clientWidth + 'x' + mapEl.clientHeight : '';
 if (size !== document.lss_helper.layoutMapSize) {
  document.lss_helper.layoutMapSize = size;
  if (typeof map !== 'undefined' && typeof map?.invalidateSize === 'function') {
   if (firstRun) {
    document.lss_helper.layoutStep('layout:map');
   }
   map.invalidateSize();
  }
 }
 if (firstRun) {
  // everything applied, a reload after this comes from something reacting to the new layout later
  document.lss_helper.layoutStep('layout:running');
 }
};

// Settings section, called from printSettings (script.print.settings.js)
document.lss_helper.printLayoutSettings = () => {
 const s = document.lss_helper;
 // container below the divider (older script.print.settings.js versions return the divider itself: not usable)
 const section = s.printSettingsDivider('Layout');
 const sectionBody = section?.id === 'lss_helper_settings_section_Layout_body' ? section : undefined;
 // printSettingsGroup is part of script.print.settings.js, fall back to the plain settings row for older versions
 const group = s.printSettingsGroup ? s.printSettingsGroup('Layout', 'layout_general', 'Allgemein') : sectionBody;
 const field = group ? 'lss_settings_field' : 'col-sm-3';
 s.printSettingsButton('ui_layout', null, group ? 'lss_settings_field lss_settings_field_wide' : field, group);
 s.printSettingsNumberInput('layout_columns', 'Spalten (0 = auto)', field, group);
 s.printSettingsNumberInput('layout_height', 'Boxhöhe in %', field, group);
 s.printSettingsSelect(
  'layout_helper',
  'LSS Helper Position',
  group ? 'lss_settings_field lss_settings_field_wide' : field,
  [
   { value: 'bottom', label: 'Eigene Reihe unten' },
   { value: 'top', label: 'Eigene Reihe oben' },
   { value: 'box', label: 'Als Box im Raster' },
  ],
  group,
 );

 // layout held back by the reload guard: notice + start anyway
 const groupEl = typeof group === 'string' ? document.getElementById(group) : group;
 let notice = document.getElementById('lss_helper_layout_blocked');
 const blocked = !s.layoutStarted && s.getSetting('ui_layout', 'true') && s.isLayoutBlocked();
 if (blocked && groupEl) {
  if (!notice) {
   notice = document.createElement('div');
   notice.id = 'lss_helper_layout_blocked';
   notice.className = 'lss_settings_field lss_settings_field_wide alert alert-warning';
   notice.style = 'margin: 0; padding: 4px 6px; font-size: 11px';
   notice.innerHTML = 'Layout nicht gestartet: die Seite wurde zweimal innerhalb von 3 Minuten nach dem Layout-Start neu geladen. <button type="button" class="btn btn-xs btn-warning">Trotzdem starten</button>';
   notice.querySelector('button').onclick = () => {
    s.layoutForceStart = true;
    notice.remove();
    s.updateLayout();
   };
  }
  if (notice.parentElement !== groupEl) {
   groupEl.prepend(notice);
  }
 } else if (notice) {
  notice.remove();
 }

 document.lss_helper.printLayoutBoxSettings();
};

// One card per box with position / width / height side by side (instead of 18 loose fields).
// Values are stored in the same format as printSettingsNumberInput / printSettingsSelect, but saved on change.
document.lss_helper.printLayoutBoxSettings = () => {
 const settingsContainer = document.getElementById('lss_helper_settings');
 if (!settingsContainer) {
  return;
 }
 // same grid as the general layout card (printSettingsGroup), so all layout cards sit side by side
 let cards = document.getElementById('lss_helper_settings_cards_Layout') || document.getElementById('lss_helper_layout_boxes');
 if (!cards) {
  cards = document.createElement('div');
  cards.id = 'lss_helper_layout_boxes';
  cards.classList = 'col-sm-12 lss_settings_cards';
 }
 // always below the layout divider
 const sectionBody = document.getElementById('lss_helper_settings_section_Layout_body') || settingsContainer;
 if (cards.parentElement !== sectionBody) {
  sectionBody.appendChild(cards);
 }

 const fields = [
  { key: 'order', label: 'Position', type: 'number' },
  {
   key: 'span',
   label: 'Breite',
   options: [
    { value: 'auto', label: 'Automatisch' },
    { value: '1', label: '1 Spalte' },
    { value: '2', label: '2 Spalten' },
    { value: '3', label: '3 Spalten' },
    { value: '4', label: '4 Spalten' },
    { value: 'full', label: 'Volle Breite' },
   ],
  },
  {
   key: 'rows',
   label: 'Höhe',
   options: [
    { value: '1', label: '1 Reihe' },
    { value: '2', label: '2 Reihen' },
    { value: '3', label: '3 Reihen' },
   ],
  },
 ];

 document.lss_helper.layoutBoxes.forEach((box) => {
  let card = document.getElementById('lss_helper_layout_box_' + box.key);
  if (!card) {
   card = document.createElement('div');
   card.id = 'lss_helper_layout_box_' + box.key;
   card.className = 'lss_layout_card';
   card.innerHTML = '<div class="lss_layout_card_title"><span></span><small></small></div><div class="lss_layout_card_fields"></div>';
   card.querySelector('span').textContent = box.label;
   const fieldContainer = card.querySelector('.lss_layout_card_fields');

   fields.forEach((field) => {
    const setting = 'layout_' + box.key + '_' + field.key;
    const label = document.createElement('label');
    label.textContent = field.label;
    let input;
    if (field.options) {
     input = document.createElement('select');
     const options = field.key === 'rows' && box.own ? [{ value: 'auto', label: 'Automatisch' }, ...field.options] : field.options;
     options.forEach((option) => {
      const opt = document.createElement('option');
      opt.value = option.value;
      opt.textContent = option.label;
      input.appendChild(opt);
     });
     input.onchange = () => document.lss_helper.setSetting(setting, JSON.stringify(input.value));
    } else {
     input = document.createElement('input');
     input.type = 'number';
     input.step = '1';
     input.onchange = () => document.lss_helper.setSetting(setting, String(parseInt(input.value) || 0));
    }
    input.id = 'lss_helper_settings_' + setting;
    input.dataset.setting = setting;
    label.appendChild(input);
    fieldContainer.appendChild(label);
   });
   cards.appendChild(card);
  } else if (card.parentElement !== cards) {
   // created in another grid (older version / settings rendered before this script was loaded)
   cards.appendChild(card);
  }

  // keep values in sync (other tab, defaults) unless the user is editing
  card.querySelectorAll('[data-setting]').forEach((input) => {
   const v = String(document.lss_helper.getSetting(input.dataset.setting));
   if (input.value !== v && input !== document.activeElement) {
    input.value = v;
   }
  });

  const el = document.getElementById(box.id);
  const hidden = !el || getComputedStyle(el).display === 'none';
  const helperMode = box.key === 'helper' ? document.lss_helper.getSetting('layout_helper', '"bottom"') : '';
  const status = { top: 'eigene Reihe oben', bottom: 'eigene Reihe unten' }[helperMode] || '';
  card.querySelector('small').textContent = hidden ? 'ausgeblendet' : status;
  card.classList.toggle('lss_layout_card_inactive', hidden);
 });
};

document.lss_helper.initLayoutSettings();
document.lss_helper.updateLayout();
// cheap check (a few getComputedStyle calls), reacts to settings, switched boxes and window resizes
document.lss_helper.layoutIntervalId = document.lss_helper.layoutIntervalId || setInterval(() => document.lss_helper.updateLayout(), 1000);
