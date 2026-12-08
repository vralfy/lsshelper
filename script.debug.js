// Performance measurement for the browser console (does nothing until it is started):
//   document.lss_helper.perf.start()      measure 60 seconds, then print a table
//   document.lss_helper.perf.start(120)   measure 120 seconds
//   document.lss_helper.perf.stop()       stop now and print the table
// Times are inclusive: update contains updateLists, updateLists contains getMissionsList, ...
// requestUpdate is additionally counted per reason (which game event triggered the update).
document.lss_helper.perf = document.lss_helper.perf || {};

document.lss_helper.perf.targets = [
 'update',
 'updateLists',
 'getBuildingsList',
 'getVehiclesList',
 'getMissionsList',
 'loadVehiclesMap',
 'getVehiclesByMission',
 'getVehiclesByScene',
 'pruneMarkers',
 'requestUpdate',
 'autoAccept',
 'autoResend',
 'autoPatient',
 'autoPrisoner',
 'autoPrisonerMission',
 'printSettings',
 'printMissions',
 'printVehicleList',
 'printMissingVehicles',
 'printScene',
 'updateLayout',
 'updateTheme',
 'helper.hash',
];

// object and property name of a target ('helper.hash' -> document.lss_helper.helper, 'hash')
document.lss_helper.perf.resolve = (target) => {
 const parts = target.split('.');
 const name = parts.pop();
 const owner = parts.reduce((obj, key) => obj?.[key], document.lss_helper);
 return { owner, name };
};

// Wraps every target that is not wrapped yet. Called every second while measuring: the remote scripts are
// re-evaluated on updates (fetchRemotes) and replace the functions, the new ones are wrapped again.
document.lss_helper.perf.wrapAll = () => {
 const perf = document.lss_helper.perf;
 perf.targets.forEach((target) => {
  const { owner, name } = perf.resolve(target);
  const fn = owner?.[name];
  if (typeof fn !== 'function' || fn.lssPerfWrapped) {
   return;
  }
  const wrapped = function (...args) {
   const start = performance.now();
   try {
    return fn.apply(this, args);
   } finally {
    const ms = performance.now() - start;
    const stat = (perf.stats[target] = perf.stats[target] || { calls: 0, ms: 0, max: 0 });
    stat.calls++;
    stat.ms += ms;
    stat.max = Math.max(stat.max, ms);
    if (target === 'requestUpdate') {
     const reason = String(args[0] ?? '?');
     perf.reasons[reason] = (perf.reasons[reason] || 0) + 1;
    }
   }
  };
  wrapped.lssPerfWrapped = true;
  wrapped.lssPerfOriginal = fn;
  owner[name] = wrapped;
 });
};

// puts the original functions back (only where our wrapper is still in place)
document.lss_helper.perf.unwrapAll = () => {
 const perf = document.lss_helper.perf;
 perf.targets.forEach((target) => {
  const { owner, name } = perf.resolve(target);
  if (owner?.[name]?.lssPerfWrapped) {
   owner[name] = owner[name].lssPerfOriginal;
  }
 });
};

document.lss_helper.perf.report = () => {
 const perf = document.lss_helper.perf;
 const seconds = (performance.now() - perf.startedAt) / 1000;
 const rows = Object.fromEntries(
  Object.entries(perf.stats)
   .sort((a, b) => b[1].ms - a[1].ms)
   .map(([target, st]) => [
    target,
    {
     'calls': st.calls,
     'calls/min': Math.round((st.calls / seconds) * 60),
     'ms total': Math.round(st.ms),
     'ms/call': +(st.ms / st.calls).toFixed(1),
     'ms max': Math.round(st.max),
     'CPU %': +((st.ms / (seconds * 1000)) * 100).toFixed(1),
    },
   ]),
 );
 console.log(
  'LSS Helper perf: ' +
   Math.round(seconds) +
   's measured, tab ' +
   (document.hidden ? 'hidden (timers may be throttled)' : 'visible') +
   ', updateInterval ' +
   document.lss_helper.getSetting('updateInterval', '1000') +
   ', channel ' +
   document.lss_helper.getSetting('channel', '"master"') +
   ', event updates ' +
   (typeof document.lss_helper.requestUpdate === 'function' ? 'active' : 'not loaded'),
 );
 console.table(rows);
 if (Object.keys(perf.reasons).length) {
  console.log('requestUpdate by reason:');
  console.table(perf.reasons);
 }
 return { seconds, stats: perf.stats, reasons: perf.reasons };
};

document.lss_helper.perf.stop = () => {
 const perf = document.lss_helper.perf;
 if (!perf.running) {
  return null;
 }
 perf.running = false;
 clearInterval(perf.rewrapInterval);
 clearTimeout(perf.stopTimeout);
 perf.unwrapAll();
 const result = perf.report();
 perf.resolveDone?.(result);
 return result;
};

document.lss_helper.perf.start = (seconds = 60) => {
 const perf = document.lss_helper.perf;
 perf.stop();
 perf.stats = {};
 perf.reasons = {};
 perf.startedAt = performance.now();
 perf.running = true;
 perf.wrapAll();
 perf.rewrapInterval = setInterval(() => perf.wrapAll(), 1000);
 perf.stopTimeout = setTimeout(() => perf.stop(), seconds * 1000);
 console.log('LSS Helper perf: measuring for ' + seconds + 's ...');
 return new Promise((resolve) => (perf.resolveDone = resolve));
};
