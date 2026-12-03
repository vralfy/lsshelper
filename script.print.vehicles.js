// The vehicle lists (call, available, unavailable, summary, missing) live in their own box #lss_helper_vehicles,
// which script.layout.js places in the grid like the game boxes (see layoutBoxes there).
document.lss_helper.vehicleListKeys = ['call', 'available', 'unavailable', 'summary', 'missing'];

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

// One <ul> per list inside the vehicle box (emptied). Lists created by an older version
// (or the fallback in lsshelper.user.js) inside the helper box are moved over.
document.lss_helper.getVehicleListContainer = (key) => {
 const container = document.lss_helper.getVehicleContainer();
 if (!container) {
  return null;
 }
 const id = 'lss_helper_vehicle_' + key;
 let list = document.getElementById(id);
 if (!list) {
  list = document.createElement('ul');
  list.id = id;
 }
 if (list.parentElement !== container) {
  container.appendChild(list);
 }
 list.className = 'lss_vehicle_list';
 // fixed order inside the box, independent of which list was created first
 list.style.order = document.lss_helper.vehicleListKeys.indexOf(key);
 list.style.display = document.lss_helper.getSetting('show_vehicle_' + key) ? '' : 'none';
 list.innerHTML = '';
 return list;
};

document.lss_helper.printVehicleList = () => {
 const containerCall = document.lss_helper.getVehicleListContainer('call');
 const containerAvailable = document.lss_helper.getVehicleListContainer('available');
 const containerUnavailable = document.lss_helper.getVehicleListContainer('unavailable');
 const containerSummary = document.lss_helper.getVehicleListContainer('summary');
 if (!containerCall) {
  // container script not loaded yet: render again on the next update
  document.lss_helper.renderHash = null;
  return;
 }

 const settings = {
  show_vehicle_call: document.lss_helper.getSetting('show_vehicle_call'),
  show_vehicle_available: document.lss_helper.getSetting('show_vehicle_available'),
  show_vehicle_unavailable: document.lss_helper.getSetting('show_vehicle_unavailable'),
  show_vehicle_summary: document.lss_helper.getSetting('show_vehicle_summary'),
 };

 const itemsAvailable = {};
 const itemsInMotion = {};
 const itemsUnavailable = {};

 const itemsCall = document.lss_helper.vehicles.filter((v) => v.call);

 document.lss_helper.vehicles
  .filter((v) => v.available)
  .forEach((v) => {
   const idx = v.type;
   itemsAvailable[idx] = itemsAvailable[idx] || [];
   itemsAvailable[idx].push(v);
  });

 document.lss_helper.vehicles
  .filter((v) => !v.available)
  .filter((v) => v.status === '3')
  .forEach((v) => {
   const idx = v.type;
   itemsInMotion[idx] = itemsInMotion[idx] || [];
   itemsInMotion[idx].push(v);
  });

 document.lss_helper.vehicles
  .filter((v) => !v.available)
  .filter((v) => v.status === '4')
  .forEach((v) => {
   const idx = v.type;
   itemsUnavailable[idx] = itemsUnavailable[idx] || [];
   itemsUnavailable[idx].push(v);
  });

 if (settings.show_vehicle_call) {
  Object.values(itemsCall).forEach((i) => {
   const li = document.createElement('li');
   li.classList = 'lss_call';
   li.innerHTML = (document.lss_helper.vehicleTypes[i.type] || i.type) + ' - ' + i.name;
   li.append(i.link);
   if (settings.show_vehicle_summary) {
    containerSummary.append(li);
   } else if (settings.show_vehicle_available) {
    containerAvailable.append(li);
   } else {
    containerCall.append(li);
   }
  });
 }

 const groupedByName = (items) =>
  Object.values(items)
   .map((i) => {
    const name = document.lss_helper.vehicleTypes[i[0].type] || i[0].type + ' - ' + i[0].name;
    return {
     sort: name,
     name: name,
     length: i.length,
    };
   })
   .sort((a, b) => (a.sort < b.sort ? -1 : 1));

 groupedByName(itemsAvailable).forEach((i) => {
  const li = document.createElement('li');
  li.classList = 'lss_available';
  li.innerHTML = document.lss_helper.helper.formatNumber(i.length) + ' ' + i.name;
  containerAvailable.append(li);
 });

 groupedByName(itemsInMotion).forEach((i) => {
  const li = document.createElement('li');
  li.classList = 'lss_in_motion';
  li.innerHTML = document.lss_helper.helper.formatNumber(i.length) + ' ' + i.name;
  containerUnavailable.append(li);
 });

 groupedByName(itemsUnavailable).forEach((i) => {
  const li = document.createElement('li');
  li.classList = 'lss_unavailable';
  li.innerHTML = document.lss_helper.helper.formatNumber(i.length) + ' ' + i.name;
  containerUnavailable.append(li);
 });

 Object.keys({ ...itemsAvailable, ...itemsInMotion, ...itemsUnavailable })
  .map((k) => {
   return {
    sort: document.lss_helper.vehicleTypes[k] || k,
    name: document.lss_helper.vehicleTypes[k] || k,
    available: itemsAvailable[k] ? itemsAvailable[k].length : 0,
    inMotion: itemsInMotion[k] ? itemsInMotion[k].length : 0,
    unavailable: itemsUnavailable[k] ? itemsUnavailable[k].length : 0,
   };
  })
  .map((i) => {
   return {
    ...i,
    sum: i.available + i.inMotion + i.unavailable,
   };
  })
  .sort((a, b) => (a.sort < b.sort ? -1 : 1))
  .forEach((i) => {
   const li = document.createElement('li');
   containerSummary.append(li);

   const sum = document.createElement('b');
   const available = document.createElement('b');
   const unavailable = document.createElement('b');
   const inMotion = document.createElement('b');
   available.classList = 'lss_available';
   unavailable.classList = 'lss_unavailable';
   inMotion.classList = 'lss_in_motion';
   sum.innerHTML = document.lss_helper.helper.formatNumber(i.sum);
   available.innerHTML = document.lss_helper.helper.formatNumber(i.available);
   unavailable.innerHTML = document.lss_helper.helper.formatNumber(i.unavailable);
   inMotion.innerHTML = document.lss_helper.helper.formatNumber(i.inMotion);
   li.append(sum);
   if (i.available) {
    li.innerHTML += '/';
    li.append(available);
   }
   if (i.inMotion) {
    li.innerHTML += '/';
    li.append(inMotion);
   }
   if (i.unavailable) {
    li.innerHTML += '/';
    li.append(unavailable);
   }
   li.innerHTML += i.name;
  });
};
