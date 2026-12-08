// Resolves the `container` argument of the printSettings* functions: an element, an element id or
// nothing (= the main settings container #lss_helper_settings, created inside the helper box if missing).
document.lss_helper.getSettingsContainer = (container) => {
 if (container && typeof container !== 'string') {
  return container;
 }
 const requested = container ? document.getElementById(container) : null;
 if (requested) {
  return requested;
 }
 let settingsContainer = document.getElementById('lss_helper_settings');
 if (!settingsContainer) {
  const wrapper = document.createElement('div');
  wrapper.classList = 'col-sm-12 container-fluid';
  document.lss_helper.getHelperContainer().appendChild(wrapper);

  settingsContainer = document.createElement('div');
  settingsContainer.id = 'lss_helper_settings';
  settingsContainer.classList = 'row';
  wrapper.appendChild(settingsContainer);
 }
 return settingsContainer;
};

// A settings section: divider (caption) + the container below it.
// Returns that container (id 'lss_helper_settings_section_<caption>_body'), pass it as `container`
// to printSettingsButton / printSettingsNumberInput / printSettingsSelect / printSettingsDivider,
// so the new elements are guaranteed to end up below the divider (also when created later).
document.lss_helper.printSettingsDivider = (caption, cls, container) => {
 caption = caption || '';
 const parent = document.lss_helper.getSettingsContainer(container);
 const id = 'lss_helper_settings_section_' + caption;

 let section = document.getElementById(id);
 if (!section) {
  // divider of an older version (without section) directly in the settings: replaced by the section
  document.getElementById('lss_helper_settings_divider_' + caption)?.remove();

  section = document.createElement('div');
  section.id = id;
  section.className = cls || 'col-sm-12';
  section.classList.add('lss_settings_section');

  const divider = document.createElement('div');
  divider.id = 'lss_helper_settings_divider_' + caption;
  divider.innerHTML = '<div class="separator"></div>';
  section.appendChild(divider);

  const body = document.createElement('div');
  body.id = id + '_body';
  body.className = 'row lss_settings_section_body';
  section.appendChild(body);
 } else if (cls) {
  section.className = cls + ' lss_settings_section';
 }
 if (section.parentElement !== parent) {
  parent.appendChild(section);
 }

 const separator = section.querySelector('.separator');
 const text = document.lss_helper.translate(caption);
 if (separator.textContent !== text) {
  separator.textContent = text;
 }
 return document.getElementById(id + '_body');
};

// Brings the sections of the main settings into the given order: `first` at the beginning, `last` at the end,
// everything else (addons, ...) in between. Only moves elements that are out of place (runs on every update).
document.lss_helper.orderSettingsSections = (first, last) => {
 const parent = document.lss_helper.getSettingsContainer();
 const sections = (captions) => captions.map((caption) => document.getElementById('lss_helper_settings_section_' + caption)).filter((el) => el && el.parentElement === parent);

 let prev = null;
 sections(first).forEach((el) => {
  if (prev ? prev.nextElementSibling !== el : parent.firstElementChild !== el) {
   prev ? prev.after(el) : parent.prepend(el);
  }
  prev = el;
 });

 const end = sections(last);
 end.forEach((el, idx) => {
  if (el.nextElementSibling !== (end[idx + 1] ?? null)) {
   parent.appendChild(el);
  }
 });
};

document.lss_helper.printSettingsButton = (setting, caption, cls, container) => {
 caption = caption || setting;
 cls = cls || 'col-sm-2';
 const settingsContainer = document.lss_helper.getSettingsContainer(container);

 let btn = document.getElementById('lss_helper_settings_' + setting);
 if (!btn) {
  btn = document.createElement('div');
  btn.id = 'lss_helper_settings_' + setting;
  btn.onclick = () => {
   document.lss_helper.setSetting(setting, document.lss_helper.getSetting(setting) ? 'false' : 'true');
   document.lss_helper.renderHash = null;
  };
  settingsContainer.appendChild(btn);
 }
 if (btn.parentElement !== settingsContainer) {
  // created by an older version / in another group: move it into the requested container
  settingsContainer.appendChild(btn);
 }
 btn.classList = cls + ' btn btn-xs ' + (document.lss_helper.getSetting(setting) ? 'btn-success' : 'btn-danger');
 btn.innerHTML = document.lss_helper.translate(caption);
 return btn;
};

document.lss_helper.printSettingsNumberInput = (setting, caption, cls, container) => {
 caption = caption || setting;
 cls = cls || 'col-sm-3';
 const settingsContainer = document.lss_helper.getSettingsContainer(container);

 let input = document.getElementById('lss_helper_settings_' + setting);
 if (!input) {
  const container = document.createElement('div');
  container.classList = cls;
  container.style = 'display: flex; flex-direction:column';
  container.innerHTML = document.lss_helper.translate(caption) + ': ';
  settingsContainer.appendChild(container);

  input = document.createElement('input');
  input.id = 'lss_helper_settings_' + setting;
  input.onblur = () => {
   document.lss_helper.setSetting(setting, input.value);
   document.lss_helper.renderHash = null;
  };
  container.appendChild(input);
 }

 if (input.parentElement.parentElement !== settingsContainer) {
  // created by an older version / in another group: move it (with its caption) into the requested container
  input.parentElement.classList = cls;
  settingsContainer.appendChild(input.parentElement);
 }

 const v = document.lss_helper.getSetting(setting, '0');
 if (input.value != v && input !== document.activeElement) {
  input.value = v;
 }

 return input;
};

document.lss_helper.printSettingsSelect = (setting, caption, cls, options, container) => {
 caption = caption || setting;
 cls = cls || 'col-sm-3';
 const settingsContainer = document.lss_helper.getSettingsContainer(container);

 let input = document.getElementById('lss_helper_settings_' + setting);
 if (!input) {
  const container = document.createElement('div');
  container.classList = cls;
  container.style = 'display: flex; flex-direction:column';
  container.innerHTML = document.lss_helper.translate(caption) + ': ';
  settingsContainer.appendChild(container);

  input = document.createElement('select');
  input.id = 'lss_helper_settings_' + setting;
  input.onblur = () => {
   document.lss_helper.setSetting(setting, JSON.stringify(input.value));
   document.lss_helper.renderHash = null;
  };
  container.appendChild(input);

  options.forEach((option) => {
   const opt = document.createElement('option');
   opt.value = option.value;
   opt.innerHTML = option.label ?? option.value;
   input.appendChild(opt);
  });
 }

 if (input.parentElement.parentElement !== settingsContainer) {
  // created by an older version / in another group: move it (with its caption) into the requested container
  input.parentElement.classList = cls;
  settingsContainer.appendChild(input.parentElement);
 }

 const v = document.lss_helper.getSetting(setting, '0');
 if (input.value != v && input !== document.activeElement) {
  input.value = v;
 }

 return input;
};

// A card (same look as the layout box cards) in the section below the divider `section` (see printSettingsDivider).
// Returns the id of its field container, which can be passed as `container` to printSettingsButton /
// printSettingsNumberInput / printSettingsSelect.
document.lss_helper.printSettingsGroup = (section, key, title, fieldsClass) => {
 const body = document.lss_helper.printSettingsDivider(section);

 const gridId = 'lss_helper_settings_cards_' + section;
 let grid = document.getElementById(gridId);
 if (!grid) {
  grid = document.createElement('div');
  grid.id = gridId;
  grid.className = 'col-sm-12 lss_settings_cards';
 }
 // also moves the grid of an older version (directly in the settings) below its divider
 if (grid.parentElement !== body) {
  body.appendChild(grid);
 }

 const id = 'lss_helper_settings_group_' + key;
 if (!document.getElementById(id)) {
  const card = document.createElement('div');
  card.id = id;
  card.className = 'lss_layout_card lss_settings_card';
  card.innerHTML = '<div class="lss_layout_card_title"><span></span><small></small></div><div class="lss_settings_card_fields"></div>';
  card.querySelector('span').textContent = document.lss_helper.translate(title);
  const fields = card.querySelector('.lss_settings_card_fields');
  fields.id = id + '_fields';
  if (fieldsClass) {
   fields.classList.add(fieldsClass);
  }
  grid.appendChild(card);
 }
 return id + '_fields';
};

document.lss_helper.printSettings = () => {
 const s = document.lss_helper;
 s.getSettingsContainer();
 const field = 'lss_settings_field';
 const wide = 'lss_settings_field lss_settings_field_wide';
 let group;

 // automation first, it is changed most often
 group = s.printSettingsGroup('AutoAccept', 'auto_main', 'Automatik', 'lss_settings_card_fields_2');
 s.printSettingsButton('autoAccept', null, field, group);
 s.printSettingsButton('autoResend', null, field, group);
 s.printSettingsButton('autoPatient', null, field, group);
 s.printSettingsButton('autoPrisoner', null, field, group);

 group = s.printSettingsGroup('AutoAccept', 'auto_accept', 'Einsätze annehmen');
 s.printSettingsButton('acceptSicherheitswache', null, field, group);
 s.printSettingsButton('autoVerband', null, field, group);
 s.printSettingsNumberInput('autoAcceptInterval', null, field, group);
 s.printSettingsNumberInput('autoAcceptMaxAttended', null, field, group);
 s.printSettingsNumberInput('autoAcceptMaxDistance', null, field, group);
 s.printSettingsNumberInput('autoAcceptMaxUnits', null, field, group);

 group = s.printSettingsGroup('AutoAccept', 'auto_resend', 'Nachalarmieren');
 s.printSettingsButton('autoResendAll', null, field, group);
 s.printSettingsButton('optimize_scene', null, field, group);

 group = s.printSettingsGroup('AutoAccept', 'auto_transport', 'Patienten & Gefangene');
 s.printSettingsButton('autoPrisonerMission', null, field, group);
 s.printSettingsNumberInput('maxRTW', null, field, group);

 group = s.printSettingsGroup('Vehicles', 'vehicles_lists', 'Fahrzeuglisten');
 ['show_vehicle_call', 'show_vehicle_available', 'show_vehicle_unavailable', 'show_vehicle_outofservice', 'show_vehicle_summary', 'show_vehicle_missing'].forEach((key) => s.printSettingsButton(key, null, field, group));

 group = s.printSettingsGroup('Missions', 'missions_list', 'Liste');
 s.printSettingsButton('show_missions', null, field, group);
 s.printSettingsButton('mission_verband', null, field, group);
 s.printSettingsButton('mission_stuck', null, field, group);
 s.printSettingsSelect(
  'mission_sort',
  'Sortierung',
  wide,
  [
   { value: 'none', label: 'Standard' },
   { value: 'age', label: 'Alter' },
   { value: 'creditRate', label: 'Credits/Fahrzeug' },
   { value: 'credits', label: 'Credits' },
   { value: 'maxDistance', label: 'Entfernung' },
   { value: 'maxTime', label: 'Zeit' },
   { value: 'patients', label: 'Patienten' },
   { value: 'prisoners', label: 'Gefangene' },
   { value: 'vehicles', label: 'Fahrzeuge' },
   { value: 'missionId', label: 'Missions ID' },
   { value: 'missionType', label: 'Missions Typ' },
   { value: 'missionTitle', label: 'Missions Titel' },
  ],
  group,
 );

 // state | state with alert side by side
 group = s.printSettingsGroup('Missions', 'missions_states', 'Status', 'lss_settings_card_fields_2');
 ['unattended', 'attended', 'finishing'].forEach((state) => {
  s.printSettingsButton('show_mission_' + state, null, field, group);
  s.printSettingsButton('show_mission_' + state + '_alert', null, field, group);
 });

 group = s.printSettingsGroup('Missions', 'missions_details', 'Angezeigte Details');
 ['show_mission_age', 'show_mission_credits', 'show_mission_credits_rate', 'show_mission_max_distance', 'show_mission_type'].forEach((key) => s.printSettingsButton(key, null, field, group));

 if (Object.keys(s.scenesDefault || {}).length) {
  group = s.printSettingsGroup('Missions', 'missions_scenes', 'Szenen');
  Object.keys(s.scenesDefault).forEach((sceneKey) => {
   s.printSettingsButton('show_mission_' + sceneKey, 'Szene ' + s.scenesDefault[sceneKey], field, group);
  });
 }

 group = s.printSettingsGroup('General', 'general_update', 'Aktualisierung');
 s.printSettingsNumberInput('updateInterval', null, field, group);
 s.getSetting('updateThrottle', '3000');
 s.printSettingsNumberInput('updateThrottle', null, field, group);
 s.printSettingsNumberInput('update_scenes', null, field, group);
 s.printSettingsSelect(
  'channel',
  'Version',
  field,
  [
   { value: 'master', label: 'Stabil' },
   { value: 'dev', label: 'Instabil' },
  ],
  group,
 );

 group = s.printSettingsGroup('General', 'general_debug', 'Diagnose');
 s.printSettingsNumberInput('loglevel', null, field, group);

 // script.log.js is loaded asynchronously
 if (s.printNotificationSettings) {
  s.printNotificationSettings();
 }

 group = s.printSettingsGroup('UI Elements', 'ui_boxes', 'Sichtbare Boxen');
 // ui_education / ui_vehicletools: own boxes of script.education.js / script.vehicles.js (default off)
 ['ui_map', 'ui_missions', 'ui_buildings', 'ui_chat', 'ui_radio', 'ui_education', 'ui_vehicletools'].forEach((key) => s.printSettingsButton(key, null, field, group));

 group = s.printSettingsGroup('UI Elements', 'ui_look', 'Darstellung');
 // script.theme.js is loaded asynchronously, options are only rendered once it is available
 if (s.themes) {
  s.printSettingsSelect('theme', null, wide, s.themes, group);
  // light / dark (dropdown, more variants may follow), no effect on 'original'
  s.printSettingsSelect('theme_variant', null, wide, s.themeVariants, group);
 }

 // script.layout.js is loaded asynchronously
 if (s.printLayoutSettings) {
  s.printLayoutSettings();
 }

 group = s.printSettingsGroup('Other', 'other', 'Sonstiges');
 s.printSettingsButton('scrollVehicles', null, field, group);

 let hash = document.getElementById('lss_helper_settings_hash');
 if (!hash) {
  hash = document.createElement('div');
  hash.id = 'lss_helper_settings_hash';
  hash.classList = wide + ' lss_settings_hash';
 }
 if (hash.parentElement?.id !== group) {
  document.getElementById(group).appendChild(hash);
 }
 hash.innerHTML = s.helper.hash();

 // fixed order, also for sections that already existed (older version) or are created later
 // (asynchronously loaded scripts, addons in between)
 s.orderSettingsSections(['AutoAccept', 'General', 'UI Elements', 'Vehicles', 'Missions', 'Layout'], ['AddOns', 'Other']);
};
