// Vehicle tools: towing vehicle check, labeling vehicles, missing vehicles per building, vehicles far away from their base.
// Usable from the console (document.lss_helper.vehicleTools.*) and in the box "Fahrzeugtools" (ui_vehicletools).
document.lss_helper.vehicleTools = document.lss_helper.vehicleTools || {};

// ------------------------------------------------------------------
// Tool configuration
// ------------------------------------------------------------------

// trailers: checkbox "Zugfahrzeug zufällig wählen" is set although the trailer needs a fixed towing vehicle
document.lss_helper.vehicleTools.towingGroups = {
 ffw: { label: 'Feuerwehr', types: ['115', '143', '168', '186', '191'] },
 seg: { label: 'SEG', types: ['70', '132', '174', '175'] },
 thw: { label: 'THW', types: ['44', '92', '101', '102', '110', '112', '146', '178', '183'] },
 pol: { label: 'Polizei', types: ['136'] },
 brw: { label: 'Bergrettung', types: ['155'] },
 nea: { label: 'NEA', types: ['110', '111', '112', '175'] },
};

// own vehicle caption (vehicle_type_caption), e.g. for own AAO entries
document.lss_helper.vehicleTools.labelPresets = {
 boot: { label: 'Boote', buildings: ['15', '12', '9'], types: ['70', '66', '67', '68'], caption: 'BOOT' },
 bootdiver: { label: 'Boote THW (Taucher)', buildings: ['9'], types: ['70', '66', '67', '68'], caption: 'BOOTDIVER' },
 dogpol: { label: 'Diensthunde Polizei', buildings: ['11', '17', '6'], types: ['94'], caption: 'DOG' },
 dogrescue: { label: 'Rettungshunde', buildings: ['2', '12', '9', '21', '25'], types: ['91', '92', '153'], caption: 'DOG' },
 drohne: { label: 'Drohnen', buildings: ['0', '12', '9'], types: ['126', '128', '129', '127', '125'], caption: 'DROHNE' },
 mek: { label: 'MEK', buildings: ['11', '17', '6'], types: ['81', '82'], caption: 'MEK' },
 sek: { label: 'SEK', buildings: ['11', '17', '6'], types: ['79', '80'], caption: 'SEK' },
 nea50: { label: 'NEA50', buildings: ['0', '9'], types: ['111', '179', '110'], caption: 'NEA50' },
 nea200: { label: 'NEA200', buildings: ['0', '9'], types: ['113', '180', '112'], caption: 'NEA200' },
 wasserrettung: { label: 'Wasserrettung', buildings: ['0', '15', '12'], types: ['64'], caption: 'WASSERRETTUNG' },
 slf: { label: 'Sonderlöschmittelfahrzeuge', buildings: ['0'], types: ['167', '168', '169'], caption: 'SLF', ignoreAao: true },
};

// target amount of a vehicle type per building type
document.lss_helper.vehicleTools.missingPresets = {
 ff: {
  ELWDrohne: { type: '128', building: '0', amount: 1 },
  HLF20: { type: '30', building: '0', amount: 3 },
  Luefter: { type: '114', building: '0', amount: 1 },
  GWTierrrettung: { type: '185', building: '0', amount: 1 },
  HLFSchiene: { type: '163', building: '0', amount: 1 },
 },
 rw: {
  rtw: { type: '28', building: '2', amount: 6 },
  nef: { type: '29', building: '2', amount: 2 },
  ktw: { type: '38', building: '2', amount: 5 },
  lna: { type: '55', building: '2', amount: 1 },
  orgl: { type: '56', building: '2', amount: 1 },
  // grtw: { type: '73', building: '2', amount: 0 },
  naw: { type: '74', building: '2', amount: 1 },
  // itw: { type: '97', building: '2', amount: 0 },
 },
 pol: {
  fustw: { type: '32', building: '6', amount: 6 },
  // gefkw: { type: '52', building: '6', amount: 0 },
  dog: { type: '94', building: '6', amount: 1 },
  bike: { type: '95', building: '6', amount: 2 },
  ziv: { type: '98', building: '6', amount: 1 },
  dgl: { type: '103', building: '6', amount: 1 },
  ap: { type: '184', building: '6', amount: 2 },
 },
 seg: {},
 thw: {},
};

// ------------------------------------------------------------------
// Runner: one request after another, only one run at a time. Results are kept in vehicleTools.state
// and shown in the box. Row: { status: 'ok' | 'problem' | 'warn' | 'error' | 'list', building, vehicle, cells: [] }
// ------------------------------------------------------------------
document.lss_helper.vehicleTools.baseUrl = () => document.lss_helper.url ?? 'https://www.leitstellenspiel.de';

// names are read via innerHTML from the building list
document.lss_helper.vehicleTools.decode = (html) => {
 const el = document.createElement('textarea');
 el.innerHTML = html ?? '';
 return el.value;
};

document.lss_helper.vehicleTools.changed = () => {
 document.lss_helper.vehicleTools.version = (document.lss_helper.vehicleTools.version ?? 0) + 1;
};

// state for tools without requests (result is available right away)
document.lss_helper.vehicleTools.setResult = (label, columns, results, message) => {
 const vt = document.lss_helper.vehicleTools;
 if (vt.state?.running) {
  return vt.state;
 }
 vt.state = { label, columns, running: false, cancelled: false, total: results.length, done: results.length, results, message: message ?? null, instant: true };
 vt.changed();
 return vt.state;
};

document.lss_helper.vehicleTools.run = async (label, columns, items, worker, delay) => {
 const vt = document.lss_helper.vehicleTools;
 if (vt.state?.running) {
  document.lss_helper.warn('Vehicle tools: another run is still active', vt.state.label);
  return vt.state;
 }
 const state = { label, columns, running: !!items.length, cancelled: false, total: items.length, done: 0, results: [], message: items.length ? null : 'Keine passenden Fahrzeuge gefunden.' };
 vt.state = state;
 vt.changed();

 for (const item of items) {
  if (state.cancelled) {
   break;
  }
  try {
   state.results.push(await worker(item));
  } catch (err) {
   document.lss_helper.error('Vehicle tool failed', item, err);
   state.results.push({ status: 'error', vehicle: item, building: item.building, error: String(err?.message ?? err), cells: [item.status] });
  }
  state.done++;
  vt.changed();
  await new Promise((resolve) => setTimeout(resolve, delay ?? 500));
 }
 state.running = false;
 vt.changed();
 return state;
};

document.lss_helper.vehicleTools.cancel = () => {
 if (document.lss_helper.vehicleTools.state?.running) {
  document.lss_helper.vehicleTools.state.cancelled = true;
  document.lss_helper.vehicleTools.changed();
 }
};

// ------------------------------------------------------------------
// Towing vehicle check
// ------------------------------------------------------------------
document.lss_helper.vehicleTools._carsWithoutTowingVehicle = (vehicleIds, label) => {
 const vt = document.lss_helper.vehicleTools;
 vehicleIds = vehicleIds || vt.towingGroups.nea.types;
 const vehiclesToCheck = (document.lss_helper.vehicles ?? []).filter((v) => vehicleIds.includes(v.type));
 document.lss_helper.log('Checking', vehiclesToCheck.length, 'vehicles of types', vehicleIds, 'for towing vehicle');

 return vt.run('Zugfahrzeug: ' + (label ?? vehicleIds.join(', ')), ['Fahrzeug', 'Wache', 'Status', 'Ergebnis'], vehiclesToCheck, (v) =>
  fetch(vt.baseUrl() + '/vehicles/' + v.id + '/edit', { method: 'GET', cache: 'no-cache' })
   .then((r) => {
    if (!r.ok) {
     throw new Error('HTTP ' + r.status);
    }
    return r.text();
   })
   .then((text) => {
    const checkbox = new DOMParser().parseFromString(text, 'text/html').getElementById('vehicle_tractive_random');
    const row = { vehicle: v, building: v.building, cells: [v.status], status: 'ok', result: 'festes Zugfahrzeug' };
    if (!checkbox) {
     document.lss_helper.error('no checkbox found for vehicle', v, v.building.name);
     row.status = 'error';
     row.result = 'Checkbox nicht gefunden';
    } else if (checkbox.checked) {
     // at the station / out of service: not urgent, but should be fixed
     const idle = v.status === '2' || v.status === '6';
     (idle ? document.lss_helper.warn : document.lss_helper.error)('vehicle without towing vehicle', v, v.building.name);
     row.status = idle ? 'warn' : 'problem';
     row.result = 'kein festes Zugfahrzeug';
    }
    row.cells.push(row.result);
    return row;
   }),
 );
};

document.lss_helper.vehicleTools.carsWithoutTowingVehicle = Object.fromEntries(Object.entries(document.lss_helper.vehicleTools.towingGroups).map(([key, group]) => [key, () => document.lss_helper.vehicleTools._carsWithoutTowingVehicle(group.types, group.label)]));

// ------------------------------------------------------------------
// Label vehicles (changes the vehicles!)
// ------------------------------------------------------------------
document.lss_helper.vehicleTools.getVehiclesToLabel = (buildingIds, vehicleTypes, start, end) => (document.lss_helper.vehicles ?? []).filter((v) => (buildingIds || []).includes(v.building.type) && (vehicleTypes || []).includes(v.type)).slice(start || 0, end || undefined);

document.lss_helper.vehicleTools._labelVehicle = (buildingIds, vehicleTypes, label, ignore_aa0, start, end) => {
 const vt = document.lss_helper.vehicleTools;
 label = label || '';
 ignore_aa0 = ignore_aa0 ? 1 : 0;
 const vehiclesToLabel = vt.getVehiclesToLabel(buildingIds, vehicleTypes, start, end);
 document.lss_helper.log('Labeling', vehiclesToLabel.length, vehiclesToLabel, 'vehicles of types', vehicleTypes, 'in buildings', buildingIds, 'with label', label);

 return vt
  .run('Beschriften: "' + label + '"', ['Fahrzeug', 'Wache', 'Status', 'Ergebnis'], vehiclesToLabel, (v) => {
   const postData = {
    '_method': 'patch',
    'authenticity_token': document.lss_helper.authToken,
    'vehicle[vehicle_type_caption]': label,
    'vehicle[vehicle_type_ignore_default_aao]': ignore_aa0,
   };
   document.lss_helper.log('Labeling vehicle', v, v.building.name, 'with label', label, new URLSearchParams(postData).toString());
   return fetch(vt.baseUrl() + '/vehicles/' + v.id, {
    method: 'POST',
    body: new URLSearchParams(postData),
    headers: { 'Content-type': 'application/x-www-form-urlencoded; charset=UTF-8' },
   })
    .then((response) => {
     if (!response.ok) {
      throw new Error('HTTP ' + response.status);
     }
     return response.text();
    })
    .then((text) => {
     document.lss_helper.debug(text);
     document.lss_helper.warn('Labeled vehicle', v, v.building.name, 'with label', label);
     return { vehicle: v, building: v.building, status: 'ok', cells: [v.status, 'beschriftet'] };
    });
  })
  .then((state) => {
   // reload the vehicle lists once, not per vehicle
   if (state.results.length) {
    document.lss_helper.update(-1);
   }
   return state;
  });
};

document.lss_helper.vehicleTools.labelVehicle = Object.fromEntries(Object.entries(document.lss_helper.vehicleTools.labelPresets).map(([key, p]) => [key, (label, start, end) => document.lss_helper.vehicleTools._labelVehicle(p.buildings, p.types, label ?? p.caption, !!p.ignoreAao, start, end)]));

// ------------------------------------------------------------------
// Vehicles far away from their base
// ------------------------------------------------------------------
document.lss_helper.vehicleTools.getFarMostVehicles = (minDistance = 0) => {
 return (document.lss_helper.vehicles ?? [])
  .map((v) => {
   return {
    ...v,
    distanceToBase: document.lss_helper.helper.getPrintableDistance(v.building, v),
   };
  })
  .filter((v) => v.distanceToBase >= minDistance)
  .sort((a, b) => b.distanceToBase - a.distanceToBase);
};

document.lss_helper.vehicleTools.printFarMostVehicles = (minDistance = 0) =>
 document.lss_helper.vehicleTools.getFarMostVehicles(minDistance).forEach((v) => {
  document.lss_helper.warn('Vehicle', v.name, 'is', v.distanceToBase.toFixed(2), 'km away from base', v.building.name);
 });

document.lss_helper.vehicleTools.showFarMostVehicles = (minDistance = 0) => {
 const vehicles = document.lss_helper.vehicleTools.getFarMostVehicles(minDistance);
 return document.lss_helper.vehicleTools.setResult(
  'Entfernte Fahrzeuge (ab ' + minDistance + ' km)',
  ['Fahrzeug', 'Wache', 'Status', 'km'],
  vehicles.map((v) => ({ vehicle: v, building: v.building, status: 'list', cells: [v.status, v.distanceToBase.toFixed(1)] })),
  vehicles.length ? null : 'Keine Fahrzeuge ab ' + minDistance + ' km Entfernung.',
 );
};

// ------------------------------------------------------------------
// Buildings with less vehicles of a type than wanted
// ------------------------------------------------------------------
document.lss_helper.vehicleTools._countVehicles = (building, vehicletype) => (document.lss_helper.vehicles ?? []).filter((v) => v.building.id === building.id && v.type === vehicletype).length;

document.lss_helper.vehicleTools._getMissingVehicles = (vehicletype, buildingtype, amount) => {
 buildingtype = buildingtype || '0';
 amount = amount || 1;
 return (document.lss_helper.buildings ?? []).filter((b) => b.type === buildingtype && document.lss_helper.vehicleTools._countVehicles(b, vehicletype) < amount);
};

document.lss_helper.vehicleTools.getMissingVehicles = Object.fromEntries(
 Object.entries(document.lss_helper.vehicleTools.missingPresets).map(([group, presets]) => [group, Object.fromEntries(Object.entries(presets).map(([key, p]) => [key, (amount) => document.lss_helper.vehicleTools._getMissingVehicles(p.type, p.building, amount ?? p.amount)]))]),
);

document.lss_helper.vehicleTools.showMissingVehicles = (vehicletype, buildingtype, amount) => {
 const vt = document.lss_helper.vehicleTools;
 const typeName = document.lss_helper.vehicleTypes?.[vehicletype] ?? 'Typ ' + vehicletype;
 const buildings = vt._getMissingVehicles(vehicletype, buildingtype, amount);
 return vt.setResult(
  'Fehlende Fahrzeuge: ' + typeName + ' (Soll ' + amount + ')',
  ['Wache', 'Vorhanden', 'Soll'],
  buildings.map((b) => ({ building: b, status: 'problem', cells: [vt._countVehicles(b, vehicletype), amount] })),
  buildings.length ? null : 'Alle Wachen haben genug ' + typeName + '.',
 );
};

// ------------------------------------------------------------------
// Box "Fahrzeugtools" (#lss_helper_vehicletools), switched on/off with ui_vehicletools ("Sichtbare Boxen"),
// placed by script.layout.js.
// Tool keys: 'towing:<group>', 'label:<preset>', 'missing:<group>.<preset>', 'far'
// ------------------------------------------------------------------
document.lss_helper.vehicleTools.getToolGroups = () => {
 const vt = document.lss_helper.vehicleTools;
 const types = document.lss_helper.vehicleTypes ?? {};
 const buildingTypes = document.lss_helper.buildingTypes ?? {};
 return [
  {
   label: 'Zugfahrzeug prüfen',
   tools: Object.entries(vt.towingGroups).map(([key, g]) => ({ key: 'towing:' + key, label: g.label })),
  },
  {
   label: 'Fahrzeuge beschriften (ändert Fahrzeuge!)',
   tools: Object.entries(vt.labelPresets).map(([key, p]) => ({ key: 'label:' + key, label: p.label + ' → ' + p.caption })),
  },
  ...Object.entries(vt.missingPresets)
   .filter(([, presets]) => Object.keys(presets).length)
   .map(([group, presets]) => ({
    label: 'Fehlende Fahrzeuge: ' + (buildingTypes[Object.values(presets)[0].building] ?? group),
    tools: Object.entries(presets).map(([key, p]) => ({ key: 'missing:' + group + '.' + key, label: types[p.type] ?? key })),
   })),
  {
   label: 'Sonstiges',
   tools: [{ key: 'far', label: 'Fahrzeuge weit weg von der Wache' }],
  },
 ];
};

// parameter field of a tool: { type, label, value }
document.lss_helper.vehicleTools.getToolParam = (key) => {
 const vt = document.lss_helper.vehicleTools;
 const [kind, name] = String(key).split(':');
 if (kind === 'label') {
  return { type: 'text', label: 'Beschriftung', value: vt.labelPresets[name]?.caption ?? '' };
 }
 if (kind === 'missing') {
  const [group, preset] = name.split('.');
  return { type: 'number', label: 'Soll pro Wache', value: vt.missingPresets[group]?.[preset]?.amount ?? 1 };
 }
 if (kind === 'far') {
  return { type: 'number', label: 'ab km', value: 2 };
 }
 return null;
};

// options: { ignoreAao } for 'label' (default: the preset's value)
document.lss_helper.vehicleTools.runTool = (key, param, options) => {
 const vt = document.lss_helper.vehicleTools;
 const [kind, name] = String(key).split(':');
 if (kind === 'towing' && vt.towingGroups[name]) {
  return vt._carsWithoutTowingVehicle(vt.towingGroups[name].types, vt.towingGroups[name].label);
 }
 if (kind === 'label' && vt.labelPresets[name]) {
  const p = vt.labelPresets[name];
  const caption = String(param ?? p.caption).trim();
  const ignoreAao = !!(options?.ignoreAao ?? p.ignoreAao);
  const count = vt.getVehiclesToLabel(p.buildings, p.types).length;
  if (!count) {
   return vt.setResult('Beschriften: "' + caption + '"', [], [], 'Keine passenden Fahrzeuge gefunden.');
  }
  if (!window.confirm(count + ' Fahrzeuge (' + p.label + ') mit "' + caption + '" beschriften?\nStandard-AAO wird für diese Fahrzeuge ' + (ignoreAao ? 'ignoriert.' : 'verwendet.'))) {
   return null;
  }
  return vt._labelVehicle(p.buildings, p.types, caption, ignoreAao);
 }
 if (kind === 'missing') {
  const [group, preset] = name.split('.');
  const p = vt.missingPresets[group]?.[preset];
  if (p) {
   return vt.showMissingVehicles(p.type, p.building, Math.max(1, parseInt(param, 10) || p.amount));
  }
 }
 if (kind === 'far') {
  return vt.showFarMostVehicles(Math.max(0, parseFloat(param) || 0));
 }
 return null;
};

// controls are rebuilt when this changes (new version, type names loaded asynchronously)
document.lss_helper.vehicleTools.uiKey = () => '2' + (document.lss_helper.buildingTypes ? '+b' : '') + (document.lss_helper.vehicleTypes ? '+v' : '');

document.lss_helper.vehicleTools.updateBox = () => {
 const s = document.lss_helper;
 const vt = s.vehicleTools;
 const enabled = s.getSetting('ui_vehicletools', 'false');
 let box = document.getElementById('lss_helper_vehicletools');
 if (!enabled) {
  if (box && box.style.display !== 'none') {
   box.style.display = 'none';
  }
  return;
 }
 // script.container.js is loaded asynchronously
 const container = s.getBoxContainer ? s.getBoxContainer('lss_helper_vehicletools', 'Fahrzeugtools') : null;
 if (!container) {
  return;
 }
 box = document.getElementById('lss_helper_vehicletools');
 if (box.style.display === 'none') {
  box.style.display = '';
 }
 if (container.dataset.uiKey !== vt.uiKey()) {
  vt.buildControls(container);
  vt.renderedVersion = null;
 }
 if (vt.renderedVersion !== vt.version) {
  vt.renderedVersion = vt.version;
  vt.renderState();
 }
};

document.lss_helper.vehicleTools.buildControls = (container) => {
 const vt = document.lss_helper.vehicleTools;
 container.dataset.uiKey = vt.uiKey();
 container.innerHTML =
  '<div class="lss_tools_controls">' +
  '<select id="lss_helper_vehicletools_tool"></select>' +
  '<input type="text" id="lss_helper_vehicletools_param" class="lss_tools_param">' +
  '<label id="lss_helper_vehicletools_aao_label" title="Standard-AAO für die beschrifteten Fahrzeuge ignorieren"><input type="checkbox" id="lss_helper_vehicletools_aao"> AAO ignorieren</label>' +
  '<button type="button" id="lss_helper_vehicletools_run" class="btn btn-xs btn-success">Ausführen</button>' +
  '<button type="button" id="lss_helper_vehicletools_cancel" class="btn btn-xs btn-danger">Abbrechen</button>' +
  '<label><input type="checkbox" id="lss_helper_vehicletools_problems"> nur Probleme</label>' +
  '</div>' +
  '<div id="lss_helper_vehicletools_status" class="lss_tools_status"></div>' +
  '<div id="lss_helper_vehicletools_results"></div>';

 const select = container.querySelector('#lss_helper_vehicletools_tool');
 vt.getToolGroups().forEach((group) => {
  const optgroup = document.createElement('optgroup');
  optgroup.label = group.label;
  group.tools.forEach((tool) => {
   const option = document.createElement('option');
   option.value = tool.key;
   option.textContent = tool.label;
   optgroup.appendChild(option);
  });
  select.appendChild(optgroup);
 });
 select.value = String(document.lss_helper.getSetting('vehicletools_tool', '"towing:ffw"'));
 if (!select.value) {
  select.selectedIndex = 0;
 }

 const param = container.querySelector('#lss_helper_vehicletools_param');
 const aao = container.querySelector('#lss_helper_vehicletools_aao');
 const aaoLabel = container.querySelector('#lss_helper_vehicletools_aao_label');
 const updateParam = () => {
  // "AAO ignorieren" only for labeling, preset value as default
  const [kind, name] = select.value.split(':');
  const preset = kind === 'label' ? vt.labelPresets[name] : null;
  aaoLabel.style.display = preset ? '' : 'none';
  aao.checked = !!preset?.ignoreAao;
  const p = vt.getToolParam(select.value);
  param.style.display = p ? '' : 'none';
  if (p) {
   param.type = p.type;
   param.value = p.value;
   param.title = p.label;
   param.placeholder = p.label;
   param.min = p.type === 'number' ? '0' : '';
  }
 };
 updateParam();
 select.onchange = () => {
  document.lss_helper.setSetting('vehicletools_tool', JSON.stringify(select.value));
  updateParam();
 };

 const problems = container.querySelector('#lss_helper_vehicletools_problems');
 problems.checked = !!document.lss_helper.getSetting('vehicletools_problems_only', 'false');
 problems.onchange = () => {
  document.lss_helper.setSetting('vehicletools_problems_only', problems.checked ? 'true' : 'false');
  vt.changed();
  vt.updateBox(); // right away, not with the next interval tick
 };

 container.querySelector('#lss_helper_vehicletools_run').onclick = () => vt.runTool(select.value, param.style.display === 'none' ? undefined : param.value, { ignoreAao: aao.checked });
 container.querySelector('#lss_helper_vehicletools_cancel').onclick = () => vt.cancel();
};

// link opening in the game's lightbox if available, otherwise in a new tab
document.lss_helper.vehicleTools.createLink = (path, text) => {
 const link = document.createElement('a');
 link.href = document.lss_helper.vehicleTools.baseUrl() + path;
 link.target = '_blank';
 link.onclick = (e) => {
  if (typeof window.lightboxOpen === 'function') {
   e.preventDefault();
   window.lightboxOpen(link.href);
  }
 };
 link.textContent = text;
 return link;
};

document.lss_helper.vehicleTools.renderState = () => {
 const vt = document.lss_helper.vehicleTools;
 const state = vt.state;
 const status = document.getElementById('lss_helper_vehicletools_status');
 const results = document.getElementById('lss_helper_vehicletools_results');
 if (!status || !results) {
  return;
 }
 document.getElementById('lss_helper_vehicletools_run').disabled = !!state?.running;
 document.getElementById('lss_helper_vehicletools_cancel').style.display = state?.running ? '' : 'none';

 status.innerHTML = '';
 results.innerHTML = '';
 if (!state) {
  status.textContent = 'Werkzeug wählen und "Ausführen" klicken.';
  return;
 }

 const count = (s) => state.results.filter((r) => r.status === s).length;
 const errors = state.results.filter((r) => r.status === 'error');
 const title = document.createElement('div');
 const summary = state.instant
  ? state.results.length + ' Treffer'
  : (state.running ? 'läuft ' + state.done + '/' + state.total : state.cancelled ? 'abgebrochen nach ' + state.done + '/' + state.total : state.total + ' Fahrzeuge') +
    ' – ' +
    count('ok') +
    ' ok' +
    (count('problem') ? ', ' + count('problem') + ' Probleme' : '') +
    (count('warn') ? ', ' + count('warn') + ' Hinweise' : '') +
    (errors.length ? ', ' + errors.length + ' Fehler (' + errors[0].error + ')' : '');
 title.textContent = state.label + ': ' + (state.message ?? summary);
 status.appendChild(title);
 if (state.running) {
  const progress = document.createElement('div');
  progress.className = 'progress';
  progress.innerHTML = '<div class="progress-bar progress-bar-info progress-bar-striped active"></div>';
  progress.firstChild.style.width = Math.round((state.done / Math.max(1, state.total)) * 100) + '%';
  status.appendChild(progress);
 }

 const rows = document.lss_helper.getSetting('vehicletools_problems_only') ? state.results.filter((r) => r.status !== 'ok') : state.results;
 if (!rows.length || !state.columns?.length) {
  return;
 }
 const table = document.createElement('table');
 table.className = 'table table-condensed lss_tools_table';
 const head = document.createElement('tr');
 state.columns.forEach((c) => {
  const th = document.createElement('th');
  th.textContent = c;
  head.appendChild(th);
 });
 table.createTHead().appendChild(head);
 const tbody = table.createTBody();
 rows.forEach((r) => {
  const tr = document.createElement('tr');
  tr.className = 'lss_tools_' + r.status;
  const cells = [];
  if (r.vehicle) {
   cells.push(vt.createLink('/vehicles/' + r.vehicle.id, vt.decode(r.vehicle.name)));
  }
  if (r.building) {
   cells.push(vt.createLink('/buildings/' + r.building.id, vt.decode(r.building.name)));
  }
  cells.push(...(r.error ? [...r.cells, 'Fehler: ' + r.error] : r.cells));
  cells.forEach((value) => {
   const td = document.createElement('td');
   if (value instanceof Node) {
    td.appendChild(value);
   } else {
    td.textContent = value ?? '';
   }
   tr.appendChild(td);
  });
  tbody.appendChild(tr);
 });
 results.appendChild(table);
};

document.lss_helper.getSetting('ui_vehicletools', 'false');
document.lss_helper.vehicleTools.updateBox();
document.lss_helper.vehicleTools.intervalId = document.lss_helper.vehicleTools.intervalId || setInterval(() => document.lss_helper.vehicleTools.updateBox(), 1000);
