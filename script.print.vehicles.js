// The vehicle lists live in their own box #lss_helper_vehicles, which script.layout.js places in the grid
// like the game boxes (see layoutBoxes there). Every list is a section with heading (+ vehicle count),
// switched on/off with show_vehicle_<key> (settings "Fahrzeuge" -> "Fahrzeuglisten").
document.lss_helper.vehicleLists = [
 { key: 'call', title: 'Sprechwunsch', hint: 'Status 5' },
 { key: 'available', title: 'Einsatzbereit', hint: 'Status 1/2' },
 { key: 'unavailable', title: 'Im Einsatz', hint: 'Status 3/4' },
 { key: 'outofservice', title: 'Nicht einsatzbereit', hint: 'Status 6' },
 { key: 'summary', title: 'Übersicht', hint: 'gesamt / einsatzbereit / Anfahrt / Einsatzort / Status 6' },
 { key: 'missing', title: 'Fehlend in Einsätzen', hint: 'offene Einsätze ohne Alarm' },
];
document.lss_helper.vehicleListKeys = document.lss_helper.vehicleLists.map((l) => l.key);
document.lss_helper.getSetting('show_vehicle_outofservice', 'false');

// Inner container of the vehicle box, null while script.container.js / the game page are not loaded yet.
// The box is hidden if no list is switched on, so the layout gives its space to the other boxes.
document.lss_helper.getVehicleContainer = () => {
 if (!document.lss_helper.getBoxContainer) {
  return null;
 }
 const container = document.lss_helper.getBoxContainer('lss_helper_vehicles', 'Fahrzeuge');
 if (!container) {
  return null;
 }
 const visible = document.lss_helper.vehicleListKeys.some((key) => document.lss_helper.getSetting('show_vehicle_' + key));
 const box = document.getElementById('lss_helper_vehicles');
 const display = visible ? '' : 'none';
 if (box.style.display !== display) {
  box.style.display = display;
 }
 return container;
};

// Section (heading + <ul>) of a list inside the vehicle box. Returns the emptied <ul>.
// Lists of older versions (directly in the box or in the helper box) are moved into their section.
document.lss_helper.getVehicleListContainer = (key) => {
 const container = document.lss_helper.getVehicleContainer();
 if (!container) {
  return null;
 }
 const def = document.lss_helper.vehicleLists.find((l) => l.key === key) ?? { key, title: key };

 const sectionId = 'lss_helper_vehicle_section_' + key;
 let section = document.getElementById(sectionId);
 if (!section) {
  section = document.createElement('section');
  section.id = sectionId;
  section.className = 'lss_vehicle_section';
  section.innerHTML = '<div class="lss_vehicle_heading"><span></span><small></small></div>';
  section.querySelector('span').textContent = def.title;
  section.firstChild.title = def.hint ?? '';
 }
 if (section.parentElement !== container) {
  container.appendChild(section);
 }
 // fixed order inside the box, independent of which list was created first
 section.style.order = document.lss_helper.vehicleListKeys.indexOf(key);
 section.style.display = document.lss_helper.getSetting('show_vehicle_' + key) ? '' : 'none';
 section.querySelector('small').textContent = '';

 const id = 'lss_helper_vehicle_' + key;
 let list = document.getElementById(id);
 if (!list) {
  list = document.createElement('ul');
  list.id = id;
 }
 if (list.parentElement !== section) {
  section.appendChild(list);
 }
 list.className = 'lss_vehicle_list';
 list.removeAttribute('style');
 list.innerHTML = '';
 return list;
};

// number of vehicles behind the heading of a list
document.lss_helper.setVehicleListCount = (key, count) => {
 const small = document.querySelector('#lss_helper_vehicle_section_' + key + ' > .lss_vehicle_heading > small');
 if (small) {
  small.textContent = count ? document.lss_helper.helper.formatNumber(count) : '';
 }
};

document.lss_helper.printVehicleList = () => {
 const containerCall = document.lss_helper.getVehicleListContainer('call');
 const containerAvailable = document.lss_helper.getVehicleListContainer('available');
 const containerUnavailable = document.lss_helper.getVehicleListContainer('unavailable');
 const containerOutOfService = document.lss_helper.getVehicleListContainer('outofservice');
 const containerSummary = document.lss_helper.getVehicleListContainer('summary');
 if (!containerCall) {
  // container script not loaded yet: render again on the next update
  document.lss_helper.renderHash = null;
  return;
 }

 const vehicles = document.lss_helper.vehicles ?? [];
 const typeName = (v) => document.lss_helper.vehicleTypes[v.type] || v.type + ' - ' + v.name;
 const byType = (list) =>
  list.reduce((acc, v) => {
   (acc[v.type] = acc[v.type] || []).push(v);
   return acc;
  }, {});

 const itemsCall = vehicles.filter((v) => v.call);
 const itemsOutOfService = vehicles.filter((v) => v.status === '6');
 const itemsAvailable = byType(vehicles.filter((v) => v.available));
 const itemsInMotion = byType(vehicles.filter((v) => !v.available && v.status === '3'));
 const itemsUnavailable = byType(vehicles.filter((v) => !v.available && v.status === '4'));
 const outOfServiceByType = byType(itemsOutOfService);
 const count = (items) => Object.values(items).reduce((sum, i) => sum + i.length, 0);

 // single vehicles with link (vehicle page) and station: "<type> <name> – <station>"
 const vehicleItem = (v, cls) => {
  const li = document.createElement('li');
  li.className = cls;
  const type = document.createElement('span');
  type.className = 'lss_vehicle_type';
  type.textContent = document.lss_helper.vehicleTypes[v.type] || v.type;
  li.append(type, ' ', v.link.cloneNode(true));
  if (v.building?.name) {
   const station = document.createElement('small');
   station.className = 'lss_vehicle_station';
   station.innerHTML = ' – ' + v.building.name;
   li.append(station);
  }
  return li;
 };

 itemsCall.forEach((v) => containerCall.append(vehicleItem(v, 'lss_call')));
 document.lss_helper.setVehicleListCount('call', itemsCall.length);

 itemsOutOfService
  .slice()
  .sort((a, b) => (typeName(a) < typeName(b) ? -1 : 1))
  .forEach((v) => containerOutOfService.append(vehicleItem(v, 'lss_out_of_service')));
 document.lss_helper.setVehicleListCount('outofservice', itemsOutOfService.length);

 // "<amount> <type>" per vehicle type
 const groupedByName = (items) =>
  Object.values(items)
   .map((i) => ({ name: typeName(i[0]), length: i.length }))
   .sort((a, b) => (a.name < b.name ? -1 : 1));
 const amountItem = (i, cls) => {
  const li = document.createElement('li');
  li.className = cls;
  li.innerHTML = document.lss_helper.helper.formatNumber(i.length) + ' ' + i.name;
  return li;
 };

 groupedByName(itemsAvailable).forEach((i) => containerAvailable.append(amountItem(i, 'lss_available')));
 document.lss_helper.setVehicleListCount('available', count(itemsAvailable));

 groupedByName(itemsInMotion).forEach((i) => containerUnavailable.append(amountItem(i, 'lss_in_motion')));
 groupedByName(itemsUnavailable).forEach((i) => containerUnavailable.append(amountItem(i, 'lss_unavailable')));
 document.lss_helper.setVehicleListCount('unavailable', count(itemsInMotion) + count(itemsUnavailable));

 // summary: total/available/on the way/on site/status 6 per vehicle type (zeros are left out)
 const summary = Object.keys({ ...itemsAvailable, ...itemsInMotion, ...itemsUnavailable, ...outOfServiceByType })
  .map((k) => ({
   name: document.lss_helper.vehicleTypes[k] || k,
   parts: [
    ['lss_available', itemsAvailable[k]?.length ?? 0],
    ['lss_in_motion', itemsInMotion[k]?.length ?? 0],
    ['lss_unavailable', itemsUnavailable[k]?.length ?? 0],
    ['lss_out_of_service', outOfServiceByType[k]?.length ?? 0],
   ],
  }))
  .sort((a, b) => (a.name < b.name ? -1 : 1));
 summary.forEach((i) => {
  const li = document.createElement('li');
  const sum = document.createElement('b');
  sum.textContent = document.lss_helper.helper.formatNumber(i.parts.reduce((s, [, n]) => s + n, 0));
  li.append(sum);
  i.parts
   .filter(([, n]) => n)
   .forEach(([cls, n]) => {
    const b = document.createElement('b');
    b.className = cls;
    b.textContent = document.lss_helper.helper.formatNumber(n);
    li.append('/', b);
   });
  li.append(' ' + i.name);
  containerSummary.append(li);
 });
 document.lss_helper.setVehicleListCount('summary', summary.length ? count(itemsAvailable) + count(itemsInMotion) + count(itemsUnavailable) + itemsOutOfService.length : 0);
};
