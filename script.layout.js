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

document.lss_helper.updateLayout = () => {
 const body = document.body;
 const row = document.getElementById('row-main-template');
 if (!body || !row) {
  return;
 }
 // once started, the layout stays active (no switching back while e.g. vehicles are reloaded)
 if (!document.lss_helper.layoutStarted) {
  if (!document.lss_helper.isLayoutReady()) {
   return;
  }
  document.lss_helper.layoutStarted = true;
  document.lss_helper.log('LSS Helper layout started after', Math.round((Date.now() - document.lss_helper.layoutLoadedAt) / 1000), 's');
  // shows up as "letzter Schritt" in the restart notice of lsshelper.user.js if the page crashes right after this
  try {
   sessionStorage.setItem('lss_helper_step', 'layout');
  } catch (_e) {
   // ignore
  }
 }

 const enabled = document.lss_helper.getSetting('ui_layout', 'true') && window.innerWidth >= 768;
 const layout = enabled ? document.lss_helper.calculateLayout() : null;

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
   map.invalidateSize();
  }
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
