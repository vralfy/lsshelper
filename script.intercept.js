document.lss_helper.functions = document.lss_helper.functions || {
 original: {},
 addition: {},
 replacement: {},
};

// Wraps a global function of the game: the original runs first (its result is returned), then the helper's
// addition. An error in the addition must never break the game, so it is only logged.
// (assigned on every evaluation: this file is re-evaluated on updates, the object above is kept)
document.lss_helper.functions.create = (f) => {
 let original;
 try {
  original = eval(f);
 } catch (_e) {
  original = undefined;
 }
 if (typeof original !== 'function') {
  document.lss_helper.debug('intercept: game function not found', f);
  return;
 }
 document.lss_helper.log('intersecting', f);
 document.lss_helper.functions.original[f] = original;
 document.lss_helper.functions.addition[f] = document.lss_helper.functions.addition[f] || function () {};
 document.lss_helper.functions.replacement[f] = function (...args) {
  const result = document.lss_helper.functions.original[f].apply(this, args);
  try {
   document.lss_helper.functions.addition[f](...args);
  } catch (e) {
   document.lss_helper.error('intercept', f, e);
  }
  return result;
 };
 eval(f + '=document.lss_helper.functions.replacement.' + f + ';');
};

[
 'buildingMarkerAddSingle',
 'vehicleMarkerAdd',
 'missionMarkerAddSingle',
 'missionDelete',
 'radioMessage',
 // 'missionMarkerBulkAdd',
 // 'patientMarkerAdd',
 // 'prisonerMarkerAdd',
 // 'vehicleDrive',
]
 .filter((f) => !document.lss_helper.functions.original[f])
 .forEach((f) => {
  document.lss_helper.functions.create(f);
 });

// Event driven update: the game calls the functions above whenever a mission or vehicle changes (after it has
// updated its own lists, which the helper reads). Instead of waiting for the next tick of the update loop
// (updateInterval) the update runs soon: all events until then are merged into one update, and triggered
// updates run at most every updateThrottle ms (setting, default 3000, 0 = off). Vehicle status changes arrive
// almost every second in big accounts, a gap of 1s meant a full update every second (measured: ~35% CPU).
// The update loop stays as a fallback, so updateInterval can be set much higher.
document.lss_helper.requestUpdate = (reason) => {
 const s = document.lss_helper;
 // before the page is completely loaded the update loop has not started yet on purpose (see lsshelper.user.js)
 if (s.updateRequestTimer || document.readyState !== 'complete' || typeof s.update !== 'function') {
  return;
 }
 const gap = parseInt(s.getSetting('updateThrottle', '3000'));
 if (!(gap > 0)) {
  return;
 }
 const wait = Math.max(200, (s.lastRequestedUpdate ?? 0) + gap - Date.now());
 s.debug('LSS Helper update requested by', reason, 'in', wait, 'ms');
 s.updateRequestTimer = setTimeout(() => {
  s.updateRequestTimer = null;
  s.lastRequestedUpdate = Date.now();
  s.update(-1);
 }, wait);
};

document.lss_helper.marker = document.lss_helper.marker || {
 buildings: {},
 vehicles: {},
 missions: {},
};

document.lss_helper.functions.addition.buildingMarkerAddSingle = (a1) => {
 document.lss_helper.marker.buildings[a1.id] = a1;
};
document.lss_helper.functions.addition.vehicleMarkerAdd = (a1) => {
 document.lss_helper.marker.vehicles[a1.id] = a1;
 document.lss_helper.requestUpdate('vehicleMarkerAdd');
};
document.lss_helper.functions.addition.missionMarkerAddSingle = (a1) => {
 document.lss_helper.marker.missions[a1.id] = a1;
 document.lss_helper.requestUpdate('missionMarkerAddSingle');
};
document.lss_helper.functions.addition.missionDelete = () => {
 document.lss_helper.requestUpdate('missionDelete');
};
// vehicle status changes (FMS) arrive as radio messages
document.lss_helper.functions.addition.radioMessage = () => {
 document.lss_helper.requestUpdate('radioMessage');
};

// The marker caches above are filled for every mission / vehicle the map ever showed and were never emptied
// (memory grew for hours). Entries not in the lists for 10 minutes are removed, checked at most once a minute.
document.lss_helper.pruneMarkers = () => {
 const now = Date.now();
 const state = (document.lss_helper.markerPrune = document.lss_helper.markerPrune || { at: 0, seen: { missions: {}, vehicles: {} } });
 if (now - state.at < 60000) {
  return;
 }
 state.at = now;
 const current = {
  missions: (document.lss_helper.missionsSimple ?? []).map((m) => parseInt(m.missionId)),
  vehicles: (document.lss_helper.vehiclesSimple ?? []).map((v) => v.id),
 };
 Object.keys(current).forEach((kind) => {
  const cache = document.lss_helper.marker[kind];
  const seen = state.seen[kind];
  current[kind].forEach((id) => (seen[id] = now));
  Object.keys(cache).forEach((id) => {
   seen[id] = seen[id] ?? now;
   if (now - seen[id] > 600000) {
    delete cache[id];
    delete seen[id];
   }
  });
  Object.keys(seen).forEach((id) => {
   if (!(id in cache) && now - seen[id] > 600000) {
    delete seen[id];
   }
  });
 });
};

document.lss_helper.faye = document.lss_helper.faye || {
 incoming: function (message, callback) {
  console.error('incoming message', message);
  document.lss_helper.log('incoming message', message);
  callback(message);
 },
 outgoing: function (message, callback) {
  console.error('outgoing message', message);
  document.lss_helper.log('outgoing message', message);
  callback(message);
 },
};
//faye.addExtension(document.lss_helper.faye);
