// Configurable grid layout for the game boxes (map, missions, buildings, chat, radio) + LSS Helper.
// Loaded (and re-evaluated) via lsshelper.update.js, the CSS lives in lsshelper.css (body.lss_layout).
// Data attributes / inline CSS variables are used instead of classes, because script.container.js
// resets the classList of #lss_helper on every call.
//
// Settings (all optional, defaults below):
//   ui_layout                on/off
//   layout_columns           number of columns, 0 = automatic (by screen width and visible boxes)
//   layout_height            box height in % of the visible screen height (per grid row)
//   layout_helper            'bottom' | 'top' (own full row) or 'box' (regular box in the grid)
//   layout_<box>_order       position (lower = earlier)
//   layout_<box>_span        'auto' | '1'..'4' | 'full' columns
//   layout_<box>_rows        '1'..'3' rows

document.lss_helper.layoutBoxes = [
  { key: 'map', id: 'map_outer', label: 'Karte' },
  { key: 'missions', id: 'missions_outer', label: 'Einsätze' },
  { key: 'buildings', id: 'buildings_outer', label: 'Wachen' },
  { key: 'chat', id: 'chat_outer', label: 'Chat' },
  { key: 'radio', id: 'radio_outer', label: 'Funk' },
  { key: 'helper', id: 'lss_helper', label: 'LSS Helper' },
];

document.lss_helper.initLayoutSettings = () => {
  document.lss_helper.getSetting('ui_layout', 'true');
  document.lss_helper.getSetting('layout_columns', '0');
  document.lss_helper.getSetting('layout_height', '100');
  document.lss_helper.getSetting('layout_helper', '"bottom"');
  document.lss_helper.layoutBoxes.forEach((box, idx) => {
    document.lss_helper.getSetting('layout_' + box.key + '_order', String(idx + 1));
    document.lss_helper.getSetting('layout_' + box.key + '_span', '"auto"');
    document.lss_helper.getSetting('layout_' + box.key + '_rows', '"1"');
  });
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
    .map((box) => ({
     ...box,
     order: parseInt(get('layout_' + box.key + '_order', '0')) || 0,
     span: String(get('layout_' + box.key + '_span', '"auto"')),
     rows: Math.min(3, Math.max(1, parseInt(get('layout_' + box.key + '_rows', '"1"')) || 1)),
     // helper as own row: not part of the column calculation
     fullRow: box.key === 'helper' && helperMode !== 'box',
    }));

  const gridItems = items.filter((i) => !i.fullRow);
  const fixedSpan = (i) => (i.span === 'full' ? maxCols : parseInt(i.span) || 0);
  // 'auto': helper box 2 columns, map 2 columns if it fits in one row next to the others, everything else 1
  const othersSpan = gridItems.reduce((sum, i) => sum + (i.key === 'map' ? 0 : fixedSpan(i) || (i.key === 'helper' ? 2 : 1)), 0);
  const autoSpan = (i) => {
    if (i.key === 'helper') {
      return 2;
    }
    if (i.key === 'map') {
      return maxCols >= 3 && othersSpan + 2 <= maxCols ? 2 : 1;
    }
    return 1;
  };
  gridItems.forEach((i) => (i.colSpan = fixedSpan(i) || autoSpan(i)));

  // automatic column count: don't create more columns than the visible boxes need (no empty columns)
  const totalSpan = Math.max(1, gridItems.reduce((sum, i) => sum + i.colSpan, 0));
  const cols = fixedColumns ? maxCols : Math.min(maxCols, totalSpan);

  items.forEach((i) => {
    if (i.fullRow) {
      i.colSpan = cols;
      i.rows = 1;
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

document.lss_helper.updateLayout = () => {
  const body = document.body;
  const row = document.getElementById('row-main-template');
  if (!body || !row) {
    return;
  }

  const enabled = document.lss_helper.getSetting('ui_layout', 'true') && window.innerWidth >= 768;
  const layout = enabled ? document.lss_helper.calculateLayout() : null;

  body.classList.toggle('lss_layout', !!layout);
  const factor = Math.min(300, Math.max(20, parseInt(document.lss_helper.getSetting('layout_height', '100')) || 100)) / 100;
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
    el.toggleAttribute('data-lss-layout-box', box.key === 'helper' && !item.fullRow);
    el.style.setProperty('--lss-span', item.colSpan);
    el.style.setProperty('--lss-rows', item.rows);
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
  s.printSettingsDivider('Layout');
  s.printSettingsButton('ui_layout', null, 'col-sm-3');
  s.printSettingsNumberInput('layout_columns', 'Spalten (0 = automatisch)', 'col-sm-3');
  s.printSettingsNumberInput('layout_height', 'Boxhöhe in % des Bildschirms', 'col-sm-3');
  s.printSettingsSelect('layout_helper', 'LSS Helper Position', 'col-sm-3', [
    { value: 'bottom', label: 'Eigene Reihe unten' },
    { value: 'top', label: 'Eigene Reihe oben' },
    { value: 'box', label: 'Als Box im Raster' },
  ]);

  const spanOptions = [{ value: 'auto', label: 'Automatisch' }, { value: '1', label: '1 Spalte' }, { value: '2', label: '2 Spalten' }, { value: '3', label: '3 Spalten' }, { value: '4', label: '4 Spalten' }, { value: 'full', label: 'Volle Breite' }];
  const rowOptions = [{ value: '1', label: '1 Reihe' }, { value: '2', label: '2 Reihen' }, { value: '3', label: '3 Reihen' }];
  document.lss_helper.layoutBoxes.forEach((box) => {
    s.printSettingsNumberInput('layout_' + box.key + '_order', box.label + ': Position', 'col-sm-4 col-md-2');
    s.printSettingsSelect('layout_' + box.key + '_span', box.label + ': Breite', 'col-sm-4 col-md-2', spanOptions);
    s.printSettingsSelect('layout_' + box.key + '_rows', box.label + ': Höhe', 'col-sm-4 col-md-2', rowOptions);
  });
};

document.lss_helper.initLayoutSettings();
document.lss_helper.updateLayout();
// cheap check (a few getComputedStyle calls), reacts to settings, switched boxes and window resizes
document.lss_helper.layoutIntervalId = document.lss_helper.layoutIntervalId || setInterval(() => document.lss_helper.updateLayout(), 1000);
