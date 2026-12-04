// Missing vehicles of unattended missions, shown as list in the vehicle box (script.print.vehicles.js).
document.lss_helper.printMissingVehicles = () => {
 // script.print.vehicles.js / script.container.js are loaded asynchronously
 const container = document.lss_helper.getVehicleListContainer ? document.lss_helper.getVehicleListContainer('missing') : null;
 if (!container) {
  document.lss_helper.renderHash = null;
  return;
 }

 const missing = {};
 document.lss_helper.missions
  .filter((m) => m.unattended)
  .filter((m) => !m.hasAlert)
  .filter((m) => Object.values(m.missing ?? {}).length)
  .forEach((m) => {
   Object.keys(m.missing).forEach((vt) => {
    missing[vt] = missing[vt] || 0;
    missing[vt] += m.missing[vt];
   });
  });

 Object.keys(missing).forEach((vt) => {
  const li = document.createElement('li');
  li.classList = 'lss_unavailable';
  container.appendChild(li);
  let name = vt;
  name = (document.lss_helper.vehicleGroups[name] ?? [name])[0] ?? name;
  name = document.lss_helper.vehicleTypes[name] ?? name;
  li.innerHTML = document.lss_helper.helper.formatNumber(missing[vt]) + ' x ' + name;
 });
 document.lss_helper.setVehicleListCount?.(
  'missing',
  Object.values(missing).reduce((sum, n) => sum + n, 0),
 );
};
