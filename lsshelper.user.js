// ==UserScript==
// @name         Leistellenspiel Helper
// @namespace    http://tampermonkey.net/
// @version      202612-04-03
// @description  try to take over the world!
// @author       You
// @match        *://*.leitstellenspiel.de/*
// @run-at       document-start
// @icon         https://www.google.com/s2/favicons?sz=64&domain=leitstellenspiel.de
// @grant        none
// ==/UserScript==

// Runs at document-start on every page of the game (also inside the mission/vehicle popups):
// applies the last loaded lsshelper.css + theme from localStorage right away, so the original colors
// do not flash up while the current files are fetched from github (see script.styles.js / script.theme.js).
(function () {
 'use strict';
 const root = document.documentElement;
 const ids = ['lss_helper_style_inline', 'lss_helper_theme_vars'];
 const upsertStyle = (id, content) => {
  let style = document.getElementById(id);
  if (!style) {
   style = document.createElement('style');
   style.id = id;
   (document.head || root).appendChild(style);
  }
  style.textContent = content;
 };

 try {
  const css = localStorage.getItem('lss_helper_cache_style');
  const cached = JSON.parse(localStorage.getItem('lss_helper_cache_theme') || 'null');
  const theme = JSON.parse(localStorage.getItem('lss_helper_theme') || '"original"');
  if (css) {
   upsertStyle(ids[0], css);
  }
  if (cached && cached.theme === theme && theme !== 'original') {
   upsertStyle(ids[1], cached.vars || '');
   root.setAttribute('data-lss-theme', theme);
   // light/dark variant: chosen one, or the theme's own variant (script.theme.js validates it later)
   const variant = JSON.parse(localStorage.getItem('lss_helper_theme_variant') || '"default"');
   const resolved = variant && variant !== 'default' ? variant : cached.variant;
   if (resolved) {
    root.setAttribute('data-lss-variant', resolved);
   }
  }
 } catch (e) {
  console.error('LSS Helper could not apply cached theme', e);
 }

 // at document-start there is no <head> yet: once parsed, move the styles behind the game's stylesheets
 document.addEventListener('DOMContentLoaded', () => {
  ids.forEach((id) => {
   const style = document.getElementById(id);
   if (style && document.head) {
    document.head.appendChild(style);
   }
  });
 });
})();

const lssHelperMain = function () {
 'use strict';
 document.lss_helper = {
  version: '202612-04-03',
  storage: localStorage,
  vehicleTypes: {
   0: '🚒 LF20',
  },
  vehicles: [],
  vehicleGroups: {
   TEST: [1, 2],
  },
  vehicleAAO: { AAODEBUG: { 107: 2, 108: 3 } },
  vehicleResend: {},
  vehicleResendMissing: [],
  stateOrder: ['2', '1', '7', '3', '4', '5', '8', '9', '6'],
  statesAvailable: ['1', '2'],
  statesCall: ['5'],
  statesTransit: ['7'],
  vehicleStatesAvailable: {},
  vehicleSpeed:
   [
    { t: 49, s: 0.64 },
    { t: 636, s: 14.42 },
    { t: 370, s: 5.15 },
   ]
    .map((o) => o.s / o.t)
    .reduce((acc, cur) => acc + cur, 0) / 3,
  sending_vehicles: false,
  scenes: {
   X: { LF: 2 },
   lf1: { LF: 1 },
   lf2: { LF: 2 },
  },
  buildings: [],
  missions: [],
  helper: {
   formatNumber: (arg) => {
    return arg;
   },
   hash: () => {
    return '' + Math.floor(Math.random() * 1000000);
   },
   getDistance: (_obj1, _obj2) => 0,
   getDistanceInKm: (_distance) => 0,
   getPrintableDistance: (_obj1, _obj2) => 0,
  },
 };

 document.lss_helper.debug = console.debug;
 document.lss_helper.log = console.log;
 document.lss_helper.warn = console.warn;
 document.lss_helper.error = console.error;
 document.lss_helper.info = console.info;

 document.lss_helper.getSetting = (key, def) => {
  if (!localStorage.getItem('lss_helper_' + key) && def !== undefined) {
   localStorage.setItem('lss_helper_' + key, def ?? 'false');
  }
  return JSON.parse(localStorage.getItem('lss_helper_' + key) ?? def ?? 'false');
 };

 document.lss_helper.setSetting = (key, def) => {
  localStorage.setItem('lss_helper_' + key, def ?? 'false');
 };

 document.lss_helper.setDefaultSetting = (key, def) => {
  const v = document.lss_helper.getSetting(key, def);
  document.lss_helper.setSetting(key, v ? v : def);
 };

 document.lss_helper.translate = (key, _lang) => {
  return key;
 };

 document.lss_helper.init = () => {
  document.lss_helper.log('initiating');

  document.lss_helper.getSetting('ui_map', 'true');
  document.lss_helper.getSetting('ui_missions', 'true');
  document.lss_helper.getSetting('ui_buildings', 'true');
  document.lss_helper.getSetting('ui_chat', 'true');
  document.lss_helper.getSetting('ui_radio', 'true');

  document.lss_helper.getSetting('channel', '"master"');

  document.lss_helper.setSetting('autoAccept', 'false');
  document.lss_helper.setSetting('autoResend', 'false');
  document.lss_helper.getSetting('autoResendAll', 'true');
  document.lss_helper.setSetting('autoPatient', 'false');
  document.lss_helper.setSetting('autoPrisoner', 'false');

  document.lss_helper.setDefaultSetting('loglevel', '550');
  document.lss_helper.setDefaultSetting('updateInterval', '1000');
  document.lss_helper.setDefaultSetting('autoAcceptInterval', '5000');
  document.lss_helper.setDefaultSetting('autoAcceptMaxAttended', '5');
  document.lss_helper.setDefaultSetting('autoAcceptMaxDistance', '9999');
  document.lss_helper.setDefaultSetting('autoAcceptMaxUnits', '9999');
  document.lss_helper.setDefaultSetting('maxRTW', '99');
  document.lss_helper.setDefaultSetting('update_scenes', '100000');

  document.lss_helper.getSetting('mission_sort', '"none"');
  document.lss_helper.getSetting('show_vehicle_available', 'true');
  document.lss_helper.getSetting('show_vehicle_call', 'true');
  document.lss_helper.getSetting('show_vehicle_unavailable', 'true');
  document.lss_helper.getSetting('show_vehicle_summary', 'false');
  document.lss_helper.getSetting('show_vehicle_missing', 'false');
  document.lss_helper.getSetting('show_missions', 'true');

  document.lss_helper.getSetting('show_mission_age', 'true');
  document.lss_helper.getSetting('show_mission_credits', 'true');
  document.lss_helper.getSetting('show_mission_credits_rate', 'false');
  document.lss_helper.getSetting('show_mission_max_distance', 'false');
  document.lss_helper.getSetting('show_mission_lf1', 'true');
  document.lss_helper.getSetting('show_mission_lf2', 'true');
  document.lss_helper.getSetting('show_mission_type', 'true');
  document.lss_helper.getSetting('show_mission_unattended', 'true');
  document.lss_helper.getSetting('show_mission_attended', 'false');
  document.lss_helper.getSetting('show_mission_finishing', 'false');

  document.lss_helper.getSetting('mission_verband', 'false');
  document.lss_helper.getSetting('optimize_scene', 'false');
 };

 // Reload-safe guard for switching a mission filter off (see update()): records every automatic switch-off
 // in sessionStorage (survives reloads of the tab). 2 within a minute -> blocked for this tab.
 document.lss_helper.allowFilterSwitchOff = (id) => {
  const key = 'lss_helper_filter_off';
  let rec = {};
  try {
   rec = JSON.parse(sessionStorage.getItem(key) || '{}');
  } catch (_e) {
   rec = {};
  }
  if (rec.blocked) {
   return false;
  }
  const recent = (rec.clicks ?? []).filter((at) => Date.now() - at < 60000);
  if (recent.length >= 2) {
   rec.blocked = true;
   document.lss_helper.warn('LSS Helper: switching mission filters off reloads the page, automatic switch-off disabled for this tab', id);
  } else {
   rec.clicks = [...recent, Date.now()];
  }
  try {
   sessionStorage.setItem(key, JSON.stringify(rec));
  } catch (_e) {
   return false;
  }
  return !rec.blocked;
 };

 document.lss_helper.update = (timeout) => {
  if (timeout && timeout > 0) {
   document.lss_helper.debug('LSS Helper Update sheduled in', timeout, 'ms');
   setTimeout(() => {
    document.lss_helper.update(-1);
   }, timeout);
   return;
  }
  document.lss_helper.debug('LSS Helper Update', timeout);
  if (!document.lss_helper.sending_vehicles) {
   document.lss_helper.updateLists(-1);
   const currentHash = document.lss_helper.helper.hash();
   if (currentHash !== document.lss_helper.renderHash) {
    document.lss_helper.printVehicleList();
    document.lss_helper.printMissions();
    document.lss_helper.printMissingVehicles();
    document.lss_helper.printScene();
    document.lss_helper.renderHash = currentHash;
   }
  }

  ['map', 'missions', 'buildings', 'chat', 'radio'].forEach((s) => {
   const display = document.lss_helper.getSetting('ui_' + s, 'true') ? 'block' : 'none';
   if (document.getElementById(s + '_outer')?.style) {
    document.getElementById(s + '_outer').style.display = display;
   }
  });

  // Sync the game's mission filter buttons with the settings by clicking them. Only once the page and the
  // vehicles are completely loaded (game handlers attached, building list built), at most every 5s per button
  // and after 3 clicks without effect (button state unchanged) not any more on this page.
  // Switching a filter OFF used to end in a reload loop (the page reloaded with the filter active again and
  // the helper switched it off again). A page limit does not catch that, so switching off is guarded across
  // reloads (sessionStorage): 2 automatic switch-offs within a minute -> no automatic switch-off in this tab.
  document.lss_helper.missionSelectClicks = document.lss_helper.missionSelectClicks || {};
  ['unattended', 'attended', 'finishing'].forEach((s) => {
   const btn = document.getElementById('mission_select_' + s);
   if (!btn || document.readyState !== 'complete' || !document.lss_helper.vehiclesFetched || document.lss_helper.vehiclesFetchRunning) {
    return;
   }
   const show = document.lss_helper.getSetting('show_mission_' + s, 'false') || document.lss_helper.getSetting('show_mission_' + s + '_alert', 'false');
   const active = btn.classList.contains('btn-success');
   const state = (document.lss_helper.missionSelectClicks[s] = document.lss_helper.missionSelectClicks[s] || { count: 0, at: 0 });
   if (show === active) {
    state.count = 0;
    return;
   }
   if (state.count >= 3) {
    if (!state.warned) {
     state.warned = true;
     document.lss_helper.warn('LSS Helper: mission filter button', btn.id, 'does not react, not clicking it any more', btn);
    }
    return;
   }
   if (Date.now() - state.at < 5000) {
    return;
   }
   if (!show && !document.lss_helper.allowFilterSwitchOff(btn.id)) {
    return;
   }
   state.count++;
   state.at = Date.now();
   btn.click();
  });

  document.lss_helper.printSettings();
  document.lss_helper.lists_updated = !document.lss_helper.sending_vehicles;
  if (!timeout && document.lss_helper.getSetting('updateInterval', '1000') > 0) {
   setTimeout(
    () => {
     document.lss_helper.update();
    },
    document.lss_helper.getSetting('updateInterval', '1000'),
   );
  }
 };

 document.lss_helper.isMobile = lssHelperIsMobile;

 document.lss_helper.loadVehiclesMap = () => {
  if (document.lss_helper.vehiclesFetched || document.lss_helper.vehiclesFetchRunning) {
   return;
  }
  document.lss_helper.vehiclesFetchRunning = true;
  lssHelperStep('loadVehiclesMap');

  // The game lazy loads the vehicles of a building when it scrolls into view:
  // scroll handler -> buildingsVehicleLoadVisible() -> batchBuildingsVehicleLoad(ids), which fetches
  // /buildings/vehiclesMap and renders the vehicles into the building list (where getVehiclesList reads them).
  // Calling it directly for all not yet loaded buildings avoids scrolling (and the page jumping around).
  // Not available with the virtual building list (betaOptions.buildings_vl), there we fall back to the old behavior.
  if (typeof batchBuildingsVehicleLoad === 'function' && !(typeof betaOptions !== 'undefined' && betaOptions?.buildings_vl)) {
   // Preloading all vehicles builds a huge DOM. On phones this can run out of memory and the browser
   // reloads the tab (endless reload loop), so it is optional (default off on mobile) and skipped in safe mode.
   if (!document.lss_helper.getSetting('scrollVehicles', document.lss_helper.isMobile() ? 'false' : 'true') || lssHelperSafeMode) {
    if (lssHelperSafeMode) {
     document.lss_helper.warn('LSS Helper safe mode (page restarted several times): vehicles are not preloaded');
    }
    // the game still loads the vehicles of the buildings scrolled into view
    document.lss_helper.vehiclesFetched = true;
    document.lss_helper.vehiclesFetchRunning = false;
    return;
   }
   if (!document.querySelector('.building_list_vehicles')) {
    // building list not rendered yet (async load), try again on the next update
    document.lss_helper.vehiclesFetchRunning = false;
    return;
   }
   const pending = Array.from(document.querySelectorAll('.building_list_vehicles[data-vehicles-loaded="0"]'));
   const buildingIds = pending.map((el) => {
    // same flag the game sets, so its own scroll handler does not load them a second time
    el.setAttribute('data-vehicles-loaded', '1');
    return parseInt(el.getAttribute('data-building_id'));
   });
   const batchSize = document.lss_helper.isMobile() ? 20 : 50;
   const batches = [];
   for (let i = 0; i < buildingIds.length; i += batchSize) {
    batches.push(buildingIds.slice(i, i + batchSize));
   }
   document.lss_helper.info('Load vehicles of', buildingIds.length, 'buildings in', batches.length, 'batches');

   const progress = { total: buildingIds.length, done: 0, failed: 0, lastProgress: Date.now() };
   const open = new Map(batches.map((ids) => [String(ids[0]), ids.length]));
   let watchdog = null;
   let next = 0;
   // one request at a time: the next batch is sent once the game has rendered the previous one
   const sendNext = () => {
    if (next < batches.length) {
     batchBuildingsVehicleLoad(batches[next++]);
    }
   };
   const finish = () => {
    $(document).off('ajaxComplete', onComplete);
    clearInterval(watchdog);
    document.lss_helper.vehiclesFetched = true;
    document.lss_helper.vehiclesFetchRunning = false;
    document.lss_helper.printVehicleLoadProgress(progress, true);
   };
   // batchBuildingsVehicleLoad has no callback, but it uses $.post which triggers jQuery's global ajaxComplete.
   // Our batches are recognized by their first building id (fires after the game rendered the vehicles).
   const onComplete = (_event, xhr, settings) => {
    if (!settings?.url?.includes('/buildings/vehiclesMap') || typeof settings.data !== 'string') {
     return;
    }
    const key = new URLSearchParams(settings.data).getAll('building_ids[]')[0];
    if (!open.has(key)) {
     return;
    }
    if (xhr.status >= 200 && xhr.status < 300) {
     progress.done += open.get(key);
    } else {
     progress.failed += open.get(key);
    }
    open.delete(key);
    progress.lastProgress = Date.now();
    document.lss_helper.printVehicleLoadProgress(progress);
    if (open.size === 0) {
     finish();
    } else {
     setTimeout(sendNext, document.lss_helper.isMobile() ? 300 : 100);
    }
   };

   if (batches.length === 0) {
    finish();
    return;
   }
   $(document).on('ajaxComplete', onComplete);
   document.lss_helper.printVehicleLoadProgress(progress);
   sendNext();
   // don't block the helper forever if a request gets lost: continue with the next batch, give up at the end
   watchdog = setInterval(() => {
    if (Date.now() - progress.lastProgress > 20000) {
     progress.lastProgress = Date.now();
     if (next < batches.length) {
      document.lss_helper.warn('Vehicle loading: no response, continue with the next batch');
      sendNext();
     } else {
      document.lss_helper.warn('Vehicle loading timed out', open.size, 'batches missing');
      finish();
     }
    }
   }, 1000);
   return;
  }

  if (document.lss_helper.getSetting('scrollVehicles', 'true')) {
   const vehicleListElement = document.getElementById('building_panel_body');
   vehicleListElement.scrollTo(0, 0);

   const scrollInterval = setInterval(() => {
    if (vehicleListElement) {
     document.lss_helper.log('Try to scroll down vehicle list');
     const scroll = 400;
     vehicleListElement.scrollTo(0, vehicleListElement.scrollTop + scroll);
     if (vehicleListElement.scrollHeight < vehicleListElement.scrollTop + 2 * scroll) {
      clearInterval(scrollInterval);
      document.lss_helper.vehiclesFetched = true;
     }
    }
   }, 500);
  } else {
   document.lss_helper.info('Update buildings');
   const buildings = document.lss_helper.buildings.map((b) => 'building_ids[]=' + b.id).join('&');
   const params = {
    method: 'POST',
    body: new URLSearchParams(buildings),
    headers: {
     'Content-type': 'application/x-www-form-urlencoded; charset=UTF-8',
     'X-Csrf-token': document.lss_helper.authToken,
    },
   };
   fetch('/buildings/vehiclesMap', params)
    .then((response) => response.text())
    .then((json) => {
     document.lss_helper.vehiclesFetched = true;
     eval(json);
    });
  }
 };

 document.lss_helper.getBuildingsList = () => {
  return [];
 };

 document.lss_helper.getVehiclesList = () => {
  return [];
 };

 document.lss_helper.getMissionsList = () => {
  return [];
 };

 // Progress bar overlaid on the bottom edge of the buildings window heading while loadVehiclesMap is running.
 // Absolutely positioned (no layout shift) and click-through (pointer-events: none).
 document.lss_helper.printVehicleLoadProgress = (progress, finished) => {
  let container = document.getElementById('lss_helper_vehicle_progress');
  if (!container) {
   const heading = document.getElementById('building_panel_heading');
   if (!heading) {
    return;
   }
   if (getComputedStyle(heading).position === 'static') {
    heading.style.position = 'relative';
   }
   container = document.createElement('div');
   container.id = 'lss_helper_vehicle_progress';
   container.style = 'position: absolute; left: 0; right: 0; bottom: 0; z-index: 5; pointer-events: none; opacity: .9';
   container.innerHTML =
    '<div class="progress" style="margin: 0; height: 14px; border-radius: 0; background: transparent">' +
    '<div class="progress-bar progress-bar-info progress-bar-striped active" role="progressbar" style="min-width: 2em; width: 0%; transition: width .3s; font-size: 10px; line-height: 14px; white-space: nowrap; overflow: visible"></div>' +
    '</div>';
   heading.appendChild(container);
  }
  clearTimeout(document.lss_helper.vehicleProgressTimeout);

  const handled = progress.done + progress.failed;
  const percent = progress.total ? Math.round((handled / progress.total) * 100) : 100;
  const bar = container.querySelector('.progress-bar');
  bar.style.width = percent + '%';
  bar.textContent = 'Fahrzeuge: ' + handled + '/' + progress.total + ' Wachen' + (progress.failed ? ' (' + progress.failed + ' Fehler)' : '');

  if (finished) {
   bar.classList.remove('active', 'progress-bar-striped', 'progress-bar-info');
   bar.classList.add(progress.failed || handled < progress.total ? 'progress-bar-warning' : 'progress-bar-success');
   document.lss_helper.vehicleProgressTimeout = setTimeout(() => container.remove(), 3000);
  }
 };

 document.lss_helper.updateLists = (timeout) => {
  if (timeout && timeout > 0) {
   document.lss_helper.debug('LSS List Update sheduled in', timeout, 'ms');
   setTimeout(() => {
    document.lss_helper.updateLists(-1);
   }, timeout);
   return;
  }

  document.lss_helper.authToken = Array.from(document.getElementsByName('csrf-token'))[0].content;

  document.lss_helper.buildings = document.lss_helper.getBuildingsList();

  document.lss_helper.loadVehiclesMap();
  document.lss_helper.vehicles = document.lss_helper.getVehiclesList();

  document.lss_helper.missions = document.lss_helper.getMissionsList();
 };

 document.lss_helper.getHelperContainer = () => {
  var container = document.getElementById('lss_helper');
  if (!container) {
   container = document.createElement('div');
   container.id = 'lss_helper';
   container.classList = 'col-sm-12 col-md-8 overview_outer bigMapWindow';
   const buildings = document.getElementById('buildings_outer');
   buildings.insertAdjacentElement('afterend', container);
  }
  var innerContainer = document.getElementById('lss_helper_container');
  if (!innerContainer) {
   const panel = document.createElement('div');
   panel.classList = 'panel panel-default';
   container.append(panel);

   const panelHeader = document.createElement('div');
   panelHeader.classList = 'panel-heading big_map_window_head';
   panelHeader.innerHTML = 'Leitstellenspiel Helper';
   panelHeader.onclick = () => {
    document.lss_helper.updateLists(-1);
   };
   panel.append(panelHeader);

   const body = document.createElement('div');
   body.classList = 'panel-body';
   panel.append(body);

   const bsContainer = document.createElement('div');
   bsContainer.classList = 'container-fluid';
   body.append(bsContainer);

   innerContainer = document.createElement('div');
   innerContainer.classList = 'row';
   innerContainer.id = 'lss_helper_container';
   bsContainer.append(innerContainer);
  }
  return innerContainer;
 };

 document.lss_helper.printSettingsButton = (setting, caption, cls, container) => {
  caption = caption || setting;
  cls = cls || 'col-sm-2';
  container = container || 'lss_helper_settings';
  let settingsContainer = document.getElementById(container);
  if (!settingsContainer) {
   const container = document.createElement('div');
   container.classList = 'col-sm-12 container-fluid';
   const main = document.lss_helper.getHelperContainer();
   main.appendChild(container);

   settingsContainer = document.createElement('div');
   settingsContainer.id = 'lss_helper_settings';
   settingsContainer.classList = 'row';
   container.appendChild(settingsContainer);
  }

  let btn = document.getElementById('lss_helper_settings_' + setting);
  if (!btn) {
   btn = document.createElement('div');
   btn.id = 'lss_helper_settings_' + setting;
   btn.innerHTML = caption;
   btn.onclick = () => {
    document.lss_helper.setSetting(setting, document.lss_helper.getSetting(setting) ? 'false' : 'true');
    document.lss_helper.renderHash = null;
   };
   settingsContainer.appendChild(btn);
  }
  btn.classList = cls + ' btn btn-xs ' + (document.lss_helper.getSetting(setting) ? 'btn-success' : 'btn-danger');
  return btn;
 };

 document.lss_helper.printSettingsNumberInput = (setting, caption, cls, container) => {
  caption = caption || setting;
  cls = cls || 'col-sm-3';
  container = container || 'lss_helper_settings';
  let settingsContainer = document.getElementById(container);
  if (!settingsContainer) {
   const container = document.createElement('div');
   container.classList = 'col-sm-12 container-fluid';
   const main = document.lss_helper.getHelperContainer();
   main.appendChild(container);

   settingsContainer = document.createElement('div');
   settingsContainer.id = 'lss_helper_settings';
   settingsContainer.classList = 'row';
   container.appendChild(settingsContainer);
  }

  let input = document.getElementById('lss_helper_settings_' + setting);
  if (!input) {
   const container = document.createElement('div');
   container.classList = cls;
   container.style = 'display: flex; flex-direction:column';
   container.innerHTML = caption + ': ';
   settingsContainer.appendChild(container);

   input = document.createElement('input');
   input.id = 'lss_helper_settings_' + setting;
   input.onblur = () => {
    document.lss_helper.setSetting(setting, input.value);
    document.lss_helper.renderHash = null;
   };
   container.appendChild(input);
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
  container = container || 'lss_helper_settings';
  let settingsContainer = document.getElementById(container);
  if (!settingsContainer) {
   const container = document.createElement('div');
   container.classList = 'col-sm-12 container-fluid';
   const main = document.lss_helper.getHelperContainer();
   main.appendChild(container);

   settingsContainer = document.createElement('div');
   settingsContainer.id = 'lss_helper_settings';
   settingsContainer.classList = 'row';
   container.appendChild(settingsContainer);
  }

  let input = document.getElementById('lss_helper_settings_' + setting);
  if (!input) {
   const container = document.createElement('div');
   container.classList = cls;
   container.style = 'display: flex; flex-direction:column';
   container.innerHTML = caption + ': ';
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

  const v = document.lss_helper.getSetting(setting, '0');
  if (input.value != v && input !== document.activeElement) {
   input.value = v;
  }

  return input;
 };

 document.lss_helper.printSettings = () => {
  let settingsContainer = document.getElementById('lss_helper_settings');
  if (!settingsContainer) {
   const container = document.createElement('div');
   container.classList = 'col-sm-12 container-fluid';
   const main = document.lss_helper.getHelperContainer();
   main.appendChild(container);

   settingsContainer = document.createElement('div');
   settingsContainer.id = 'lss_helper_settings';
   settingsContainer.classList = 'row';
   container.appendChild(settingsContainer);
  }
 };

 document.lss_helper.printVehicleList = () => {
  const main = document.lss_helper.getHelperContainer();
  let containerCall = document.getElementById('lss_helper_vehicle_call');
  let containerAvailable = document.getElementById('lss_helper_vehicle_available');
  let containerUnavailable = document.getElementById('lss_helper_vehicle_unavailable');
  let containerSummary = document.getElementById('lss_helper_vehicle_summary');

  if (!containerCall) {
   containerCall = document.createElement('ul');
   containerCall.id = 'lss_helper_vehicle_call';
   containerCall.classList = 'col-sm-12';
   main.appendChild(containerCall);
  }
  if (!containerAvailable) {
   containerAvailable = document.createElement('ul');
   containerAvailable.id = 'lss_helper_vehicle_available';
   containerAvailable.classList = 'col-sm-6 col-md-3';
   main.appendChild(containerAvailable);
  }

  if (!containerUnavailable) {
   containerUnavailable = document.createElement('ul');
   containerUnavailable.id = 'lss_helper_vehicle_unavailable';
   containerUnavailable.classList = 'col-sm-6 col-md-3';
   main.appendChild(containerUnavailable);
  }

  if (!containerSummary) {
   containerSummary = document.createElement('ul');
   containerSummary.id = 'lss_helper_vehicle_summary';
   containerSummary.classList = 'col-sm-6 col-md-4';
   main.appendChild(containerSummary);
  }
 };

 document.lss_helper.printMissingVehicles = () => {
  const main = document.lss_helper.getHelperContainer();
  let container = document.getElementById('lss_helper_vehicle_missing');

  if (!container) {
   container = document.createElement('ul');
   container.id = 'lss_helper_vehicle_missing';
   container.classList = 'col-sm-12 col-md-3';
   main.appendChild(container);
  }
 };

 document.lss_helper.printMissions = () => {
  let missionsContainer = document.getElementById('lss_helper_missions');
  if (!missionsContainer) {
   missionsContainer = document.createElement('ul');
   missionsContainer.id = 'lss_helper_missions';
   missionsContainer.classList = 'col-sm-12 col-md-6';

   const main = document.lss_helper.getHelperContainer();
   main.appendChild(missionsContainer);
  }
 };

 document.lss_helper.printScene = (_missionId) => {
  let sceneContainer = document.getElementById('lss_helper_scene');
  if (!sceneContainer) {
   sceneContainer = document.createElement('div');
   sceneContainer.id = 'lss_helper_scene';
   sceneContainer.classList = 'col-sm-12 container-fluid';

   const main = document.lss_helper.getHelperContainer();
   main.appendChild(sceneContainer);
  }
 };

 document.lss_helper.getScene = (scene, debug) => {
  return document.lss_helper.addAAOtoScene(scene, debug);
 };

 document.lss_helper.addAAOtoScene = (scene, _debug) => {
  return scene;
 };

 document.lss_helper.getVehiclesByScene = (_mission, _scene, _noFillOrKill, _debug) => {
  document.lss_helper.debug('Needs to be updated');
  return null;
 };

 document.lss_helper.getVehiclesByMission = (mission, scene, noFillOrKill) => {
  return document.lss_helper.getVehiclesByScene(mission, scene, noFillOrKill);
 };

 document.lss_helper.sendByScene = (_mission, _scene, _noFillOrKill) => {
  document.lss_helper.debug('Needs to be updated');
 };

 document.lss_helper.sendVehicles = (_missionid, _vehicles) => {
  document.lss_helper.debug('Needs to be updated');
 };

 document.lss_helper.fetchRemoteFile = (filename, repoUrl) => {
  document.lss_helper.debug('LSS Helper fetch', filename, 'from github');
  const header = { method: 'GET', cache: 'no-cache' };
  // https://raw.githubusercontent.com/vralfy/lsshelper/refs/heads/master/lsshelper.user.js
  // https://github.com/vralfy/lsshelper/raw/master/lsshelper.user.js
  // https://raw.githubusercontent.com/vralfy/lsshelper/dev/lsshelper.user.js

  const settingsRepo = document.lss_helper.getSetting('repository_url');
  const repo = settingsRepo ? settingsRepo : (repoUrl ?? 'https://raw.githubusercontent.com/vralfy/lsshelper/refs/heads');
  const channel = document.lss_helper.getSetting('channel', '"master"');
  // document.lss_helper.error(repo + '/' + channel + '/' + filename);
  return fetch(repo + '/' + channel + '/' + filename, header)
   .then((response) => response.text())
   .then((response) => {
    lssHelperStep('eval ' + filename);
    eval(response);
    lssHelperStep('idle');
    return response;
   })
   .catch((err) => {
    document.lss_helper.error(err);
    if (!repoUrl) {
     setTimeout(() => {
      document.lss_helper.fetchRemoteFile(filename, 'https://raw.githubusercontent.com/vralfy/lsshelper');
     }, 10000);
    }
   });
 };

 document.lss_helper.fetchRemotes = () => {
  document.lss_helper.debug('LSS Helper fetch settings from github');
  setTimeout(
   () => {
    document.lss_helper.fetchRemotes();
   },
   Math.max(1000, document.lss_helper.getSetting('update_scenes', '100000')),
  );
  if (document.lss_helper.getSetting('update_scenes', '100000') < 1) {
   return;
  }
  document.lss_helper.fetchRemoteFile('lsshelper.update.js');
 };

 document.lss_helper.autoAccept = (force) => {
  if (!force) {
   setTimeout(
    () => {
     document.lss_helper.autoAccept();
    },
    document.lss_helper.getSetting('autoAcceptInterval', '5000'),
   );
  }
 };

 document.lss_helper.autoPatient = (force) => {
  if (!force) {
   setTimeout(
    () => {
     document.lss_helper.autoPatient();
    },
    document.lss_helper.getSetting('autoAcceptInterval', '5000'),
   );
  }
 };

 document.lss_helper.autoPrisoner = (force) => {
  if (!force) {
   setTimeout(
    () => {
     document.lss_helper.autoPrisoner();
    },
    document.lss_helper.getSetting('autoAcceptInterval', '5000'),
   );
  }
 };

 document.lss_helper.autoPrisonerMission = (force) => {
  if (!force) {
   setTimeout(
    () => {
     document.lss_helper.autoPrisonerMission();
    },
    document.lss_helper.getSetting('autoAcceptInterval', '5000'),
   );
  }
 };

 Array.prototype.shuffle = function () {
  return [...this];
 };

 document.lss_helper.init();
 // The update loop starts once the page is completely loaded (window load): before that the game's scripts
 // may not be initialized yet (e.g. handlers of the mission filter buttons that update() clicks) and the
 // building list is still being built. Starting right at DOMContentLoaded led to a navigation loop.
 const lssHelperStartUpdate = () => {
  lssHelperStep('update start');
  document.lss_helper.update();
 };
 if (document.readyState === 'complete') {
  lssHelperStartUpdate();
 } else {
  window.addEventListener('load', lssHelperStartUpdate, { once: true });
 }
 document.lss_helper.autoAccept();
 document.lss_helper.autoPatient();
 document.lss_helper.autoPrisoner();
 document.lss_helper.autoPrisonerMission();

 document.lss_helper.fetchRemotes();
};

// ---------------------------------------------------------------------------------------------------------
// Restart guard. Mobile browsers silently reload a tab that ran out of memory, other causes may reload the page too.
// Every start of the helper is recorded (localStorage survives reloads and crashes):
//   3 starts within 5 minutes (none of them running 90s): safe mode, vehicles are not preloaded
//   4 starts: the helper is not started at all, a notice with diagnostics is shown instead
// ---------------------------------------------------------------------------------------------------------
let lssHelperSafeMode = false;
const lssHelperIsMobile = () => navigator.maxTouchPoints > 0 || window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768;
const lssHelperStep = (step) => {
 try {
  sessionStorage.setItem('lss_helper_step', step);
 } catch (_e) {
  // ignore
 }
};

const lssHelperGuard = () => {
 const now = Date.now();
 const read = (key, def) => {
  try {
   return JSON.parse(localStorage.getItem(key) || def);
  } catch (_e) {
   return JSON.parse(def);
  }
 };
 // the previous run: did it leave the page normally (pagehide) and what was it doing?
 const lastUnload = read('lss_helper_last_unload', 'null');
 const starts = read('lss_helper_starts', '[]').filter((st) => now - st.at < 300000);
 const previous = starts[starts.length - 1];
 if (previous) {
  previous.left = !!lastUnload && lastUnload.at >= previous.at;
  previous.uptime = Math.round(((previous.left ? lastUnload.at : now) - previous.at) / 1000);
  previous.step = previous.left ? lastUnload.step : sessionStorage.getItem('lss_helper_step') || previous.step;
 }
 starts.push({ at: now, nav: performance.getEntriesByType?.('navigation')?.[0]?.type || '?', step: 'start' });
 localStorage.setItem('lss_helper_starts', JSON.stringify(starts.slice(-8)));
 lssHelperStep('start');

 window.addEventListener('pagehide', () => {
  localStorage.setItem('lss_helper_last_unload', JSON.stringify({ at: Date.now(), step: sessionStorage.getItem('lss_helper_step') }));
 });
 // running stable for 90s: forget the restarts
 setTimeout(() => localStorage.removeItem('lss_helper_starts'), 90000);

 lssHelperSafeMode = starts.length >= 3;
 return { stop: starts.length >= 4, starts };
};

const lssHelperShowStopNotice = (starts) => {
 const notice = document.createElement('div');
 notice.id = 'lss_helper_restart_notice';
 notice.style = 'position:fixed;left:8px;right:8px;top:8px;z-index:100000;padding:10px;background:#fff3cd;color:#333;border:2px solid #c90;border-radius:6px;font:13px/1.4 sans-serif;max-height:60vh;overflow:auto';
 const time = (t) => new Date(t).toLocaleTimeString();
 const rows = starts.map((st) => '<li>' + time(st.at) + ' · Typ: ' + st.nav + (st.uptime === undefined ? ' · läuft gerade' : ' · Laufzeit: ' + st.uptime + 's · normal verlassen: ' + (st.left ? 'ja' : 'nein')) + ' · letzter Schritt: ' + (st.step || '?') + '</li>').join('');
 notice.innerHTML =
  '<b>LSS Helper angehalten</b>: die Seite wurde ' +
  starts.length +
  '× innerhalb von 5 Minuten neu gestartet.<br>' +
  'Das Spiel läuft ohne Helper weiter. Bitte die folgenden Zeilen weitergeben:<ol style="margin:6px 0;padding-left:20px">' +
  rows +
  '</ol>' +
  '<button type="button" data-action="start">Helper trotzdem starten</button> <button type="button" data-action="close">Schließen</button>';
 notice.querySelector('[data-action="start"]').onclick = () => {
  localStorage.removeItem('lss_helper_starts');
  notice.remove();
  lssHelperMain();
 };
 notice.querySelector('[data-action="close"]').onclick = () => notice.remove();
 document.body.appendChild(notice);
 console.warn('LSS Helper stopped after repeated restarts', starts);
};

// the helper itself only runs on the main page, not in popups or other pages
if (window.top === window.self && window.location.pathname === '/') {
 let guard = { stop: false, starts: [] };
 try {
  guard = lssHelperGuard();
 } catch (e) {
  console.error('LSS Helper restart detection failed', e);
 }
 // default for "preload all vehicles", set before any script reads it with its own default: off on phones / tablets
 if (localStorage.getItem('lss_helper_scrollVehicles') === null) {
  localStorage.setItem('lss_helper_scrollVehicles', lssHelperIsMobile() ? 'false' : 'true');
 }

 const run = guard.stop ? () => lssHelperShowStopNotice(guard.starts) : lssHelperMain;
 if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', run);
 } else {
  run();
 }
}
