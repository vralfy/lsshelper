// https://www.leitstellenspiel.de/buildings/{{schoolId}}
// https://www.leitstellenspiel.de/buildings/{{schoolId}}/schoolingEducationCheck?education={{educationId}}&only_building_id={{buildingId}}
document.lss_helper.education = document.lss_helper.education || {};

document.lss_helper.education.educations = {
 1: {
  // Feuerwehr
  0: {
   // Feuerwehrwache
   0: { name: 'GW-Messtechnik Lehrgang', required: 2 },
   1: { name: 'GW-Gefahrgut Lehrgang', required: 2 },
   2: { name: 'Höhenrettung Lehrgang' },
   3: { name: 'ELW 2 Lehrgang', required: 3 },
   4: { name: 'Wechsellader Lehrgang' },
   5: { name: 'Dekon-P Lehrgang', required: 6 },
   6: { name: 'Feuerwehrkran Lehrgang', required: 2 },
   7: { name: 'GW-Wasserrettung Lehrgang' },
   8: { name: 'GW-Taucher Lehrgang' },
   9: { name: 'Notarzt-Ausbildung' },
   10: { name: 'Flugfeldlöschfahrzeug-Ausbildung' },
   11: { name: 'Rettungstreppen-Ausbildung' },
   12: { name: 'Werkfeuerwehr-Ausbildung' },
   13: { name: 'Intensivpflege' },
   14: { name: 'NEA200 Fortbildung', required: 10 },
   15: { name: 'Drohnen-Schulung' },
   16: { name: 'Feuerwehr-Verpflegungseinheit' },
   17: { name: 'Verpflegungshelfer' },
   18: { name: 'Bahnrettung' },
   19: { name: 'Waldbrandbekämpfung', required: 12 },
  },
 },
 3: {
  // Rettungsdienst
  2: {
   // Rettungswache
   0: { name: 'Notarzt', required: 5 },
   1: { name: 'LNA', required: 1 },
   2: { name: 'OrgL', required: 1 },
   8: { name: 'Intensivpflege' },
   12: { name: 'Höhenretter' },
   14: { name: 'Bergrettung' },
  },
  5: {
   // Rettungshubschrauber
   13: { name: 'Windenoperator', required: 5 },
  },
  12: {
   // SEG
   3: { name: 'SEG ELW', required: 2 },
   4: { name: 'SEG GW-San', required: 6 },
   5: { name: 'GW-Wasserrettung', required: 6 },
   6: { name: 'GW-Taucher', required: 4 },
   7: { name: 'Rettungshundeführer', required: 10 },
   9: { name: 'Drohnenoperator', required: 5 },
   10: { name: 'Betreuungsdienst', required: 30 }, // Kombi: 9, LKW: 3x3, GW: 3x3
   11: { name: 'Verpflegungshelfer', required: 30 },
   15: { name: 'Technik und Sicherheit', required: 25 }, // GW: 5, LKW: 0, MTW: 7
  },
  15: {
   // DLRG
   0: { name: 'Notarzt', required: 3 },
   6: { name: 'GW-Taucher', required: 4 },
   5: { name: 'GW-Wasserrettung', required: 12 },
  },
  25: {
   // BRW
   12: { name: 'Höhenretter', required: 10 },
   14: { name: 'ELW Bergrettung', required: 9 },
  },
 },
 8: {
  // Polizei
  6: {
   // Polizeiwache
   6: { name: 'Hundeführer', required: 2 },
   7: { name: 'Polizeimotorrad', required: 2 },
   9: { name: 'Kriminalpolizei', required: 2 },
   10: { name: 'Dienstgruppenleitung', required: 2 },
   11: { name: 'Reiterstaffel' },
   14: { name: 'Autobahnpolizei', required: 4 },
  },
  11: {
   // BePo
   0: { name: 'Zugführer', required: 15 }, // 5*3
   1: { name: 'Hundertschaftsführer', required: 10 },
   3: { name: 'Wasserwerfer', required: 20 },
   4: { name: 'SEK', required: 45 },
   5: { name: 'MEK', required: 45 },
   6: { name: 'Hundeführer', required: 6 }, // 2*3
   13: { name: 'Lautsprecheroperator', required: 5 },
  },
  13: {
   // BePo Heli
   2: { name: 'Polizeihubschrauber', required: 5 },
   8: { name: 'Brandbekämpfung', required: 5 },
   12: { name: 'Windenoperator', required: 5 },
  },
  17: {
   // BePo Sondereinheiten
   1: { name: 'Hundertschaftsführer', required: 15 }, // 5*3
   4: { name: 'SEK', required: 45 }, // ZF: 6*4, MTF: 9*2
   5: { name: 'MEK', required: 45 },
   6: { name: 'Hundeführer', required: 12 }, // 4*3
  },
 },
 10: {
  // THW
  9: {
   // THW
   0: { name: 'Zugtrupp', required: 10 },
   1: { name: 'Räumen', required: 10 },
   2: { name: 'Wasserrettung' },
   3: { name: 'Taucher', required: 2 },
   4: { name: 'Rettungshunde', required: 10 },
   5: { name: 'Wasserschaden/Pumpen', required: 10 },
   6: { name: 'Schwere Bergung', required: 5 },
   7: { name: 'Elektroversorgung', required: 5 },
   8: { name: 'Unbemannte Luftfahrtsysteme', required: 5 },
   9: { name: 'Führung und Kommunikation', required: 20 },
   10: { name: 'Logistik-Verpflegung', required: 10 },
   11: { name: 'Verpflegungshelfer', required: 10 },
   12: { name: 'Brückenbau', required: 10 },
   13: { name: 'Kranführer', required: 10 },
  },
 },
};

// ------------------------------------------------------------------
// Check: one request per (building, education) at the school, one after another (200ms apart).
// Results are kept in document.lss_helper.education.state and shown in the box "Ausbildungen".
// ------------------------------------------------------------------

// All checks for a school type, optionally limited to building types / education ids
document.lss_helper.education.getTasks = (schoolType, buildingTypes, educationIds) => {
 const educations = document.lss_helper.education.educations[schoolType] ?? {};
 buildingTypes = buildingTypes || Object.keys(educations);
 return (document.lss_helper.buildings ?? [])
  .filter((b) => buildingTypes.includes(b.type) && educations[b.type])
  .flatMap((building) =>
   Object.keys(educations[building.type])
    .filter((educationId) => !educationIds || educationIds.includes(educationId))
    .map((educationId) => ({ building, educationId, education: educations[building.type][educationId] })),
  );
};

document.lss_helper.education.checkOne = (school, task) => {
 const url = (document.lss_helper.url ?? 'https://www.leitstellenspiel.de') + '/buildings/' + school.id + '/schoolingEducationCheck?education=' + task.educationId + '&only_building_id=' + task.building.id;
 const result = {
  buildingId: task.building.id,
  buildingName: document.lss_helper.education.decode(task.building.name),
  educationId: task.educationId,
  name: task.education.name,
  required: task.education.required,
  inProgress: 0,
  done: 0,
  total: 0,
  // 'ok' | 'missing' (less than required) | 'optional' (nothing required) | 'error' (request failed)
  status: 'ok',
  error: null,
 };
 if (!/^\d+$/.test(String(task.building.id ?? ''))) {
  result.status = 'error';
  result.error = 'keine Gebäude-ID';
  return Promise.resolve(result);
 }
 document.lss_helper.debug('Checking education', url);
 return fetch(url, { method: 'GET', cache: 'no-cache' })
  .then((r) => {
   if (!r.ok) {
    throw new Error('HTTP ' + r.status);
   }
   return r.text();
  })
  .then((text) => {
   const inProgress = text.match(/([0-9]+) in Ausbildung/);
   const done = text.match(/([0-9]+) ausgebildete Person/);
   result.inProgress = inProgress ? parseInt(inProgress[1], 10) : 0;
   result.done = done ? parseInt(done[1], 10) : 0;
   result.total = result.inProgress + result.done;
   result.status = !result.required ? 'optional' : result.total < result.required ? 'missing' : 'ok';
   const lg = result.status === 'missing' ? document.lss_helper.warn : document.lss_helper.debug;
   lg('Checked education', school.name, task.building.name, result.name, 'in progress:', result.inProgress, 'done:', result.done, 'total:', result.total, 'required:', result.required ?? 'n/a');
   return result;
  })
  .catch((err) => {
   document.lss_helper.error('Education check failed', url, err);
   result.status = 'error';
   result.error = String(err?.message ?? err);
   return result;
  });
};

// Runs the checks one after another. Only one run at a time, cancel with education.cancel().
document.lss_helper.education.run = async (schoolType, buildingTypes, educationIds, label) => {
 const edu = document.lss_helper.education;
 if (edu.state?.running) {
  return edu.state;
 }
 const school = (document.lss_helper.buildings ?? []).find((b) => b.type === schoolType);
 const schoolIdValid = /^\d+$/.test(String(school?.id ?? ''));
 const tasks = school && schoolIdValid ? edu.getTasks(schoolType, buildingTypes, educationIds) : [];
 const state = {
  label: label || document.lss_helper.buildingTypes?.[schoolType] || 'Schule ' + schoolType,
  running: !!tasks.length,
  cancelled: false,
  total: tasks.length,
  done: 0,
  results: [],
  message: !school ? 'Keine Schule vom Typ "' + (document.lss_helper.buildingTypes?.[schoolType] ?? schoolType) + '" gefunden.' : !schoolIdValid ? 'Gebäude-ID der Schule "' + edu.decode(school.name) + '" nicht erkannt.' : !tasks.length ? 'Keine passenden Wachen gefunden.' : null,
 };
 edu.state = state;
 edu.changed();

 for (const task of tasks) {
  if (state.cancelled) {
   break;
  }
  state.results.push(await edu.checkOne(school, task));
  state.done++;
  edu.changed();
  await new Promise((resolve) => setTimeout(resolve, 200));
 }
 state.running = false;
 edu.changed();
 return state;
};

document.lss_helper.education.cancel = () => {
 if (document.lss_helper.education.state?.running) {
  document.lss_helper.education.state.cancelled = true;
  document.lss_helper.education.changed();
 }
};

// marks the box content as outdated (rendered on the next updateBox call)
document.lss_helper.education.changed = () => {
 document.lss_helper.education.version = (document.lss_helper.education.version ?? 0) + 1;
};

// building names are read via innerHTML from the building list
document.lss_helper.education.decode = (html) => {
 const el = document.createElement('textarea');
 el.innerHTML = html ?? '';
 return el.value;
};

// Selectable checks: per school all / per building type, plus a few special combinations
document.lss_helper.education.extraPresets = [
 { key: '3_12_sani', school: '3', buildings: ['12'], educations: ['3', '4'], label: 'SEG Sanität (ELW, GW-San)' },
 { key: '3_12_bt', school: '3', buildings: ['12'], educations: ['10', '11'], label: 'SEG Betreuung (Betreuung, Verpflegung)' },
 { key: '10_9_zugtrupp', school: '10', buildings: ['9'], educations: ['0'], label: 'THW Zugtrupp' },
];

document.lss_helper.education.getPresets = () => {
 const edu = document.lss_helper.education;
 const types = document.lss_helper.buildingTypes ?? {};
 return Object.keys(edu.educations).map((school) => ({
  label: types[school] ?? 'Schule ' + school,
  presets: [{ key: school, school, label: 'Alle Wachen' }, ...Object.keys(edu.educations[school]).map((bt) => ({ key: school + '_' + bt, school, buildings: [bt], label: types[bt] ?? 'Gebäudetyp ' + bt })), ...edu.extraPresets.filter((p) => p.school === school)],
 }));
};

document.lss_helper.education.runPreset = (key) => {
 const preset = document.lss_helper.education
  .getPresets()
  .flatMap((g) => g.presets.map((p) => ({ ...p, group: g.label })))
  .find((p) => p.key === key);
 if (preset) {
  document.lss_helper.education.run(preset.school, preset.buildings, preset.educations, preset.group + ': ' + preset.label);
 }
};

// console shortcuts (as before)
document.lss_helper.education.fw = { all: () => document.lss_helper.education.runPreset('1') };
document.lss_helper.education.rw = { all: () => document.lss_helper.education.runPreset('3_2') };
document.lss_helper.education.dlrg = { all: () => document.lss_helper.education.runPreset('3_15') };
document.lss_helper.education.seg = {
 all: () => document.lss_helper.education.runPreset('3_12'),
 sani: () => document.lss_helper.education.runPreset('3_12_sani'),
 bt: () => document.lss_helper.education.runPreset('3_12_bt'),
};
document.lss_helper.education.polizei = { all: () => document.lss_helper.education.runPreset('8_6') };
document.lss_helper.education.bepo = { all: () => document.lss_helper.education.run('8', ['11', '13', '17'], null, 'Bereitschaftspolizei') };
document.lss_helper.education.thw = {
 all: () => document.lss_helper.education.runPreset('10'),
 zugtrupp: () => document.lss_helper.education.runPreset('10_9_zugtrupp'),
};

// ------------------------------------------------------------------
// Box "Ausbildungen" (#lss_helper_education), switched on/off with ui_education ("Sichtbare Boxen"),
// placed by script.layout.js. Own interval, because lsshelper.user.js only knows the other boxes.
// ------------------------------------------------------------------
// controls are rebuilt when this changes (new version, building type names loaded asynchronously)
document.lss_helper.education.uiKey = () => '1' + (document.lss_helper.buildingTypes ? '+types' : '');

document.lss_helper.education.updateBox = () => {
 const s = document.lss_helper;
 const edu = s.education;
 const enabled = s.getSetting('ui_education', 'false');
 let box = document.getElementById('lss_helper_education');
 if (!enabled) {
  if (box && box.style.display !== 'none') {
   box.style.display = 'none';
  }
  return;
 }
 // script.container.js is loaded asynchronously
 const container = s.getBoxContainer ? s.getBoxContainer('lss_helper_education', 'Ausbildungen') : null;
 if (!container) {
  return;
 }
 box = document.getElementById('lss_helper_education');
 if (box.style.display === 'none') {
  box.style.display = '';
 }
 if (container.dataset.uiKey !== edu.uiKey()) {
  edu.buildControls(container);
  edu.renderedVersion = null;
 }
 if (edu.renderedVersion !== edu.version) {
  edu.renderedVersion = edu.version;
  edu.renderState();
 }
};

document.lss_helper.education.buildControls = (container) => {
 const edu = document.lss_helper.education;
 container.dataset.uiKey = edu.uiKey();
 container.innerHTML =
  '<div class="lss_education_controls">' +
  '<select id="lss_helper_education_preset"></select>' +
  '<button type="button" id="lss_helper_education_run" class="btn btn-xs btn-success">Prüfen</button>' +
  '<button type="button" id="lss_helper_education_cancel" class="btn btn-xs btn-danger">Abbrechen</button>' +
  '<label><input type="checkbox" id="lss_helper_education_missing"> nur fehlende</label>' +
  '</div>' +
  '<div id="lss_helper_education_status" class="lss_education_status"></div>' +
  '<div id="lss_helper_education_results"></div>';

 const select = container.querySelector('#lss_helper_education_preset');
 edu.getPresets().forEach((group) => {
  const optgroup = document.createElement('optgroup');
  optgroup.label = group.label;
  group.presets.forEach((preset) => {
   const option = document.createElement('option');
   option.value = preset.key;
   option.textContent = preset.label;
   optgroup.appendChild(option);
  });
  select.appendChild(optgroup);
 });
 select.value = String(document.lss_helper.getSetting('education_preset', '"3"'));
 select.onchange = () => document.lss_helper.setSetting('education_preset', JSON.stringify(select.value));

 const missing = container.querySelector('#lss_helper_education_missing');
 missing.checked = !!document.lss_helper.getSetting('education_missing_only', 'false');
 missing.onchange = () => {
  document.lss_helper.setSetting('education_missing_only', missing.checked ? 'true' : 'false');
  edu.changed();
  edu.updateBox(); // right away, not with the next interval tick
 };

 container.querySelector('#lss_helper_education_run').onclick = () => edu.runPreset(select.value);
 container.querySelector('#lss_helper_education_cancel').onclick = () => edu.cancel();
};

document.lss_helper.education.renderState = () => {
 const edu = document.lss_helper.education;
 const state = edu.state;
 const status = document.getElementById('lss_helper_education_status');
 const results = document.getElementById('lss_helper_education_results');
 if (!status || !results) {
  return;
 }
 document.getElementById('lss_helper_education_run').disabled = !!state?.running;
 document.getElementById('lss_helper_education_cancel').style.display = state?.running ? '' : 'none';

 status.innerHTML = '';
 results.innerHTML = '';
 if (!state) {
  status.textContent = 'Auswahl treffen und "Prüfen" klicken.';
  return;
 }

 const count = (status) => state.results.filter((r) => r.status === status).length;
 const errors = state.results.filter((r) => r.status === 'error');
 const title = document.createElement('div');
 title.textContent =
  state.label +
  ': ' +
  (state.message ??
   (state.running ? 'prüfe ' + state.done + '/' + state.total : state.cancelled ? 'abgebrochen nach ' + state.done + '/' + state.total : state.total + ' Prüfungen') +
    ' – ' +
    count('ok') +
    ' erfüllt, ' +
    count('missing') +
    ' fehlend, ' +
    count('optional') +
    ' ohne Soll' +
    (errors.length ? ', ' + errors.length + ' Fehler (' + errors[0].error + ')' : ''));
 status.appendChild(title);
 if (state.running) {
  const progress = document.createElement('div');
  progress.className = 'progress';
  progress.innerHTML = '<div class="progress-bar progress-bar-info progress-bar-striped active"></div>';
  progress.firstChild.style.width = Math.round((state.done / Math.max(1, state.total)) * 100) + '%';
  status.appendChild(progress);
 }

 // "nur fehlende": less than required, plus failed requests (result unknown); educations without Soll are hidden
 const rows = document.lss_helper.getSetting('education_missing_only') ? state.results.filter((r) => r.status === 'missing' || r.status === 'error') : state.results;
 if (!rows.length) {
  return;
 }
 const table = document.createElement('table');
 table.className = 'table table-condensed lss_education_table';
 table.innerHTML = '<thead><tr><th>Wache</th><th>Ausbildung</th><th title="ausgebildet">Fertig</th><th title="in Ausbildung">Lfd.</th><th title="benötigt">Soll</th></tr></thead><tbody></tbody>';
 const tbody = table.querySelector('tbody');
 let lastBuilding = null;
 rows.forEach((r) => {
  const tr = document.createElement('tr');
  tr.className = 'lss_education_' + r.status;

  // building name only on the first row of a building (name + id, so different buildings never merge)
  const building = document.createElement('td');
  const buildingKey = r.buildingId + '|' + r.buildingName;
  if (buildingKey !== lastBuilding) {
   lastBuilding = buildingKey;
   if (r.buildingId) {
    // building details: in the game's lightbox if available, otherwise in a new tab
    const link = document.createElement('a');
    link.href = (document.lss_helper.url ?? '') + '/buildings/' + r.buildingId;
    link.target = '_blank';
    link.onclick = (e) => {
     if (typeof window.lightboxOpen === 'function') {
      e.preventDefault();
      window.lightboxOpen(link.href);
     }
    };
    link.textContent = r.buildingName;
    building.appendChild(link);
   } else {
    building.textContent = r.buildingName;
   }
  }
  tr.appendChild(building);

  const name = r.error ? r.name + ' (Fehler: ' + r.error + ')' : r.name;
  [name, r.error ? '?' : r.done, r.error ? '?' : r.inProgress, r.required || '–'].forEach((value) => {
   const td = document.createElement('td');
   td.textContent = value;
   tr.appendChild(td);
  });
  tbody.appendChild(tr);
 });
 results.appendChild(table);
};

document.lss_helper.getSetting('ui_education', 'false');
document.lss_helper.education.updateBox();
document.lss_helper.education.intervalId = document.lss_helper.education.intervalId || setInterval(() => document.lss_helper.education.updateBox(), 1000);
