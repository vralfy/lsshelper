document.lss_helper.functions = document.lss_helper.functions || {
  original: {},
  addition: {},
  replacement: {},
  create: (f) => {
    document.lss_helper.log('intersecting', f);
    document.lss_helper.functions.original[f] = eval(f);
    document.lss_helper.functions.addition[f] = document.lss_helper.functions.addition[f] || function (...args) {
      document.lss_helper.error(f, 'called with', ...args);
    };
    document.lss_helper.functions.replacement[f] = (...args) => {
      document.lss_helper.functions.original[f](...args);
      document.lss_helper.functions.addition[f](...args);
    };
    eval(f + '=document.lss_helper.functions.replacement.' + f + ';');
  },
};

[
  'buildingMarkerAddSingle',
  'vehicleMarkerAdd',
  'missionMarkerAddSingle',
  // 'missionMarkerBulkAdd',
  // 'patientMarkerAdd',
  // 'prisonerMarkerAdd',
  // 'radioMessage',
  // 'vehicleDrive',
]
  .filter(f => !document.lss_helper.functions.original[f])
  .forEach((f) => {
    document.lss_helper.functions.create(f);
  });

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
};
document.lss_helper.functions.addition.missionMarkerAddSingle = (a1) => {
  document.lss_helper.marker.missions[a1.id] = a1;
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
  incoming: function(message, callback) {
    console.error('incoming message', message);
    document.lss_helper.log('incoming message', message);
    callback(message);
  },
  outgoing: function(message, callback) {
    console.error('outgoing message', message);
    document.lss_helper.log('outgoing message', message);
    callback(message);
  },
};
//faye.addExtension(document.lss_helper.faye);