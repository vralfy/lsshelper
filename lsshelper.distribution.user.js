// ==UserScript==
// @name         Leistellenspiel Helper - Distribution AddOn
// @namespace    http://tampermonkey.net/
// @version      202612-03-01
// @description  try to take over the world!
// @author       You
// @match        *://*.leitstellenspiel.de/
// @icon         https://www.google.com/s2/favicons?sz=64&domain=leitstellenspiel.de
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  $([
    '<script type="text/javascript" src="https://cdn.jsdelivr.net/npm/p5@1.11.5/lib/p5.min.js"></script>',
    '<script src="https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js"></script>',
    '<script type="text/javascript" src="https://cdn.jsdelivr.net/npm/d3-delaunay@6.0.4/dist/d3-delaunay.min.js"></script>',
  ].join('\n')).appendTo("head");

  document.lss_helper_distribution = {
    version: '202612-03-01',
    graph: {
      width: 1000,
      height: 800,
      borderX: 0.05,
      borderY: 0.05,
    }
  };

  document.lss_helper_distribution.init = () => {
    if (!document.lss_helper || typeof p5 === 'undefined') {
      console.warn('Leistellenspiel Helper or p5js not found');
      setTimeout(() => document.lss_helper_distribution.init(), 1000);
      return;
    }

    document.lss_helper.getSetting('distribution_size', '1000');
    document.lss_helper.getSetting('distribution_size_ratio', '1');
    document.lss_helper.getSetting('distribution_all_names', 'false');
    document.lss_helper.getSetting('distribution_building', 'false');
    document.lss_helper.getSetting('distribution_leitstelle', 'true');
    document.lss_helper.getSetting('distribution_firehouse', 'true');
    document.lss_helper.getSetting('distribution_police', 'false');
    document.lss_helper.getSetting('distribution_rescue', 'false');
    document.lss_helper.getSetting('distribution_seg', 'false');
    document.lss_helper.getSetting('distribution_thw', 'false');
    document.lss_helper.getSetting('distribution_dlrg', 'false');
    document.lss_helper.getSetting('distribution_bepo', 'false');
    document.lss_helper.getSetting('distribution_school', 'false');

    document.lss_helper.getSetting('distribution_mission', 'true');

    var container = document.getElementById('lss_helper_addon_distribution');
    if (!container) {
      container = document.createElement("div");
      container.id = 'lss_helper_addon_distribution';
      container.classList = 'col-sm-12 overview_outer bigMapWindow';
      const buildings = document.getElementById('chat_outer');
      buildings.insertAdjacentElement('beforebegin', container);
    }
    var innerContainer = document.getElementById('lss_helper_addon_distribution_container');
    if (!innerContainer) {
      const panel = document.createElement('div');
      panel.classList = 'panel panel-default';
      container.append(panel);

      const panelHeader = document.createElement('div');
      panelHeader.classList = 'panel-heading big_map_window_head';
      panelHeader.innerHTML = 'Leitstellenspiel Helper - Distribution';
      panel.append(panelHeader);

      const body = document.createElement('div');
      body.classList = 'panel-body';
      panel.append(body);

      body.innerHTML = '<div class="container-fluid"><div class="row">' +
      '<div class="col-sm-12" id="lss_helper_addon_distribution_container" style="text-align: center"></div>' +
      '<div class="col-sm-12" id="lss_helper_addon_distribution_vehicles" style="text-align: center"></div>' +
        '</div></div>';
    }

    document.lss_helper_distribution.update();
  };

  // true if printSettingsDivider returned the container below the divider (helper since 202612-03)
  document.lss_helper_distribution.isSectionBody = (el) => !!el && typeof el.id === 'string' && /^lss_helper_settings_section_.*_body$/.test(el.id);

  // card in the "AddOns" section of the helper settings, returns the container id for printSettingsButton & co.
  // older helper versions without cards: plain settings row below the "AddOns" divider
  document.lss_helper_distribution.settingsGroup = (key, title) => {
    const s = document.lss_helper;
    if (s.printSettingsGroup && s.orderSettingsSections) {
      return s.printSettingsGroup('AddOns', key, title);
    }
    const section = s.printSettingsDivider('AddOns');
    return document.lss_helper_distribution.isSectionBody(section) ? section : undefined;
  };

  document.lss_helper_distribution.update = (timeout) => {
    if (timeout && timeout > 0) {
      setTimeout(() => { document.lss_helper_distribution.update(-1); }, timeout);
      return;
    }
    if (!document.lss_helper_distribution.p5 && document.lss_helper.getSetting('distribution')) {
      document.lss_helper_distribution.p5 = new p5((sketch) => {
        sketch.setup = document.lss_helper_distribution.p5Setup;
        sketch.draw = document.lss_helper_distribution.p5Draw;
      });
    }

    const container = document.getElementById('lss_helper_addon_distribution');
    container.style.display = document.lss_helper.getSetting('distribution') ? 'block' : 'none';

    // settings: cards in the "AddOns" section of the helper settings
    const s = document.lss_helper;
    const field = 'lss_settings_field';
    const wide = 'lss_settings_field lss_settings_field_wide';
    let group = document.lss_helper_distribution.settingsGroup('addon_distribution', 'Verteilungsgraph');
    s.printSettingsButton('distribution', 'Verteilungsgraph', wide, group);
    s.printSettingsNumberInput('distribution_size', 'Größe', field, group);
    s.printSettingsNumberInput('distribution_size_ratio', 'Breitenratio', field, group);

    group = document.lss_helper_distribution.settingsGroup('addon_distribution_buildings', 'Verteilung: Gebäude');
    [
      ['distribution_all_names', 'Alle Gebaeudenamen'],
      ['distribution_building', 'Alle Gebaeude'],
      ['distribution_leitstelle', 'Leitstelle'],
      ['distribution_firehouse', 'Feuerwehr'],
      ['distribution_police', 'Polizei'],
      ['distribution_rescue', 'Rettungswache'],
      ['distribution_rescue_heli', 'Rettungshubschrauber'],
      ['distribution_seg', 'SEG'],
      ['distribution_hospital', 'Krankenhäuser'],
      ['distribution_thw', 'THW'],
      ['distribution_dlrg', 'Wasserrettung'],
      ['distribution_bepo', 'Bereitschaftspolizei'],
      ['distribution_brw', 'Bergrettung'],
      ['distribution_srw', 'Seenotrettung'],
      ['distribution_school', 'Schulen'],
      ['distribution_other', 'Sonstige'],
    ].forEach(([key, caption]) => s.printSettingsButton(key, caption, field, group));

    group = document.lss_helper_distribution.settingsGroup('addon_distribution_vehicles', 'Verteilung: Fahrzeuge');
    [
      ['distribution_available_only', 'nur verfuegbare Fahrzeuge'],
      ['distribution_vehicle_position', 'aktuelle Fahrzeugposition'],
      ['distribution_vehicle_position_filter', 'nach Typ filtern'],
      ['distribution_mission', 'Einsatz'],
      ['distribution_all_types', 'Alle Fahrzeugtypen'],
    ].forEach(([key, caption]) => s.printSettingsButton(key, caption, field, group));

    // vehicle type filter stays below the graph, one section (divider + container) per first letter
    const typesContainer = 'lss_helper_addon_distribution_vehicles';
    let cat = null;
    let catContainer = typesContainer;
    Object.keys(document.lss_helper.vehicleTypes)
      .sort((s1, s2) => document.lss_helper.vehicleTypes[s1] < document.lss_helper.vehicleTypes[s2] ? -1 : 1)
      .forEach((gkey) => {
        const name = document.lss_helper.vehicleTypes[gkey];
        const id = 'distribution_vehicle_' + gkey;
        const catName = Array.from(String(name || '').trimStart())[0] || '';
        if (cat !== catName) {
          cat = catName;
          const section = s.printSettingsDivider('Fahrzeugtyp ' + catName, null, typesContainer);
          // current helper: container below the divider, older versions return the divider itself
          catContainer = document.lss_helper_distribution.isSectionBody(section) ? section : typesContainer;
        }
        s.printSettingsButton(id, name, null, catContainer);
      });

    const allTypes = document.lss_helper.getSetting('distribution_all_types');
    Object.keys(document.lss_helper.vehicleTypes).forEach((gkey) => {
      const id = 'lss_helper_settings_distribution_vehicle_' + gkey;
      const amount = document.lss_helper.vehicles.filter((v) => v.type === gkey).length;
      document.getElementById(id).style = 'display:' + ((amount || allTypes) ? 'block' : 'none');
    });

    if (!timeout && document.lss_helper.getSetting('updateInterval', '1000') > 0) {
      setTimeout(() => { document.lss_helper_distribution.update(); }, document.lss_helper.getSetting('updateInterval', '1000'));
    }
  };

  document.lss_helper_distribution.coord = (lng, lat) => {
    if (typeof lng === 'object') {
      lat = lng.lat; // y
      lng = lng.lng; // x
    }
    const graph = document.lss_helper_distribution.graph;
    return {
      x: (lng - graph.centerX) * graph.scaleX,
      y: (lat - graph.centerY) * graph.scaleY,
      // Map longitude and latitude to canvas coordinates relative to minLng/minLat
      // x: (lng - graph.minLng) * gr0aph.scaleX - graph.width / 2,
      // y: (lat - graph.minLat) * graph.scaleY - graph.height / 2,
    }
  }

  document.lss_helper_distribution.p5Setup = () => {
    if (!document.lss_helper_distribution.p5) {
      console.warn('p5js not ready yet');
      setTimeout(() => document.lss_helper_distribution.p5Setup(), 1000);
      return;
    }
    document.lss_helper_distribution.graph.width = document.getElementById('lss_helper_addon_distribution') ? document.getElementById('lss_helper_addon_distribution').clientWidth - 100 : document.lss_helper_distribution.graph.width;
    document.lss_helper_distribution.graph.width = Math.min(document.lss_helper_distribution.graph.width, document.lss_helper.getSetting('distribution_size', '1000'));
    document.lss_helper_distribution.graph.height = document.lss_helper_distribution.graph.width;
    document.lss_helper_distribution.graph.width *= document.lss_helper.getSetting('distribution_size_ratio', '1');
    document.lss_helper_distribution.canvas = document.lss_helper_distribution.p5.createCanvas(document.lss_helper_distribution.graph.width, document.lss_helper_distribution.graph.height);
    document.lss_helper_distribution.canvas.parent('lss_helper_addon_distribution_container');

  };

  document.lss_helper_distribution.delaunay = (buildings) => {
    const p5 = document.lss_helper_distribution.p5;
    const graph = document.lss_helper_distribution.graph;
    buildings = buildings.map(b => ({
      ...b,
      color: b.color || parseInt(Math.abs(document.lss_helper.helper.hash(b.leitstelleId === 'null' ? b.id : b.leitstelleId)).toString(16).padStart(6, '0'), 16),
    }))

    const points = buildings.reduce((acc, cur) => {
      const c = document.lss_helper_distribution.coord(cur);
      return [...acc, c.x, c.y]
    }, []);
    const delaunay = new d3.Delaunay(points);
    const voronoi = delaunay.voronoi([graph.width / -2, graph.height / -2, graph.width / 2, graph.height / 2]);
    const polygons = Array.from(voronoi.cellPolygons());

    polygons.forEach((polygon) => {
      document.lss_helper_distribution.p5.beginShape();
      polygon.forEach((p) => document.lss_helper_distribution.p5.vertex(p[0], p[1]));
      document.lss_helper_distribution.p5.endShape();
    });

    if (!document.lss_helper.getSetting('distribution_all_names')) {
      p5.fill(0);
      buildings.forEach((b) => {
        const c = document.lss_helper_distribution.coord(b);
        p5.stroke((b.color >> 16) & 0xFF, (b.color >> 8) & 0xFF, (b.color >> 0) & 0xFF);
        p5.circle(c.x, c.y, 3);
        p5.text(b.name, c.x, c.y);
      });
    }
  };

  document.lss_helper_distribution.p5Draw = () => {
    if (!document.lss_helper_distribution.p5) {
      return;
    }
    const p5 = document.lss_helper_distribution.p5;
    p5.frameRate(1);

    if (!document.lss_helper.buildings || !document.lss_helper.buildings.length) {
      return;
    }
    if (!document.lss_helper.getSetting('distribution', 'false')) {
      return;
    }

    p5.frameRate(Math.ceil(1000.0 / document.lss_helper.getSetting('updateInterval', '1000')));
    const graph = document.lss_helper_distribution.graph;
    p5.background(255);

    graph.minLat = document.lss_helper.buildings.reduce((acc, cur) => Math.min(acc, cur.lat), 720) - graph.borderY;
    graph.maxLat = document.lss_helper.buildings.reduce((acc, cur) => Math.max(acc, cur.lat), -720) + graph.borderY;
    graph.minLng = document.lss_helper.buildings.reduce((acc, cur) => Math.min(acc, cur.lng), 720) - graph.borderX;
    graph.maxLng = document.lss_helper.buildings.reduce((acc, cur) => Math.max(acc, cur.lng), -720) + graph.borderX;
    graph.offsetX = (graph.minLng + graph.maxLng) / -2;
    graph.offsetY = (graph.minLat + graph.maxLat) / -2;
    graph.centerX = graph.minLng + (graph.maxLng - graph.minLng) / 2;
    graph.centerY = graph.minLat + (graph.maxLat - graph.minLat) / 2;
    graph.scaleX = graph.width / (graph.maxLng - graph.minLng);
    graph.scaleY = graph.height / (graph.maxLat - graph.minLat) * -1;

    p5.translate(graph.width / 2, graph.height / 2);

    // DEBUG
    //p5.stroke(200, 0, 200);
    //p5.noFill();
    //p5.circle(0, 0, 10);
    //p5.circle(document.lss_helper_distribution.coord(0,0).x, document.lss_helper_distribution.coord(0,0).y, 5);
    //p5.line(graph.width, graph.height, -graph.width, -graph.height);
    if (document.lss_helper.getSetting('distribution_all_names')) {
      p5.stroke(0);
      p5.fill(0);
      document.lss_helper.buildings.forEach((b) => {
        const c = document.lss_helper_distribution.coord(b);
        p5.circle(c.x, c.y, 3);
        p5.text(b.name, c.x, c.y);
      });
    }

    if (document.lss_helper.getSetting('distribution_building')) {
      p5.stroke(0, 0, 0);
      p5.noFill();
      document.lss_helper_distribution.delaunay(document.lss_helper.buildings); // All
    }
    if (document.lss_helper.getSetting('distribution_leitstelle')) {
      p5.stroke(0, 200, 200);
      p5.noFill();
      document.lss_helper_distribution.delaunay(document.lss_helper.buildings.filter((b) => ["7"].indexOf(b.type) >= 0)); // Leitstelle
    }
    if (document.lss_helper.getSetting('distribution_firehouse')) {
      p5.stroke(255, 0, 0);
      p5.noFill();
      document.lss_helper_distribution.delaunay(document.lss_helper.buildings.filter((b) => ["0", "18"].indexOf(b.type) >= 0)); // Feuerwehr
    }
    if (document.lss_helper.getSetting('distribution_police')) {
      p5.stroke(0, 100, 0);
      p5.noFill();
      document.lss_helper_distribution.delaunay(document.lss_helper.buildings.filter((b) => ["6", "19", "29"].indexOf(b.type) >= 0)); // Polizei
    }
    if (document.lss_helper.getSetting('distribution_rescue')) {
      p5.stroke(255, 100, 100);
      p5.noFill();
      document.lss_helper_distribution.delaunay(document.lss_helper.buildings.filter((b) => ["2", "20"].indexOf(b.type) >= 0)); // Rettungswache
    }
    if (document.lss_helper.getSetting('distribution_rescue_heli')) {
      p5.stroke(255, 100, 100);
      p5.noFill();
      document.lss_helper_distribution.delaunay(document.lss_helper.buildings.filter((b) => ["5"].indexOf(b.type) >= 0)); // Rettungshubschrauber
    }
    if (document.lss_helper.getSetting('distribution_seg')) {
      p5.stroke(255, 100, 100);
      p5.noFill();
      document.lss_helper_distribution.delaunay(document.lss_helper.buildings.filter((b) => ["12"].indexOf(b.type) >= 0)); // SEG
    }
    if (document.lss_helper.getSetting('distribution_hospital')) {
      p5.stroke(200, 100, 100);
      p5.noFill();
      document.lss_helper_distribution.delaunay(document.lss_helper.buildings.filter((b) => ["4"].indexOf(b.type) >= 0)); // Krankenhaus
    }
    if (document.lss_helper.getSetting('distribution_thw')) {
      p5.stroke(0, 0, 200);
      p5.noFill();
      document.lss_helper_distribution.delaunay(document.lss_helper.buildings.filter((b) => ["9"].indexOf(b.type) >= 0)); // THW
    }
    if (document.lss_helper.getSetting('distribution_dlrg')) {
      p5.stroke(0, 0, 255);
      p5.noFill();
      document.lss_helper_distribution.delaunay(document.lss_helper.buildings.filter((b) => ["15"].indexOf(b.type) >= 0)); // Wasserrettung
    }
    if (document.lss_helper.getSetting('distribution_bepo')) {
      p5.stroke(0, 200, 0);
      p5.noFill();
      document.lss_helper_distribution.delaunay(document.lss_helper.buildings.filter((b) => ["11", "13", "17", "24"].indexOf(b.type) >= 0)); // Bereitschaftspolizei
    }
    if (document.lss_helper.getSetting('distribution_brw')) {
      p5.stroke(100, 100, 0);
      p5.noFill();
      document.lss_helper_distribution.delaunay(document.lss_helper.buildings.filter((b) => ["25"].indexOf(b.type) >= 0)); // Bergrettung
    }
    if (document.lss_helper.getSetting('distribution_srw')) {
      p5.stroke(0, 0, 200);
      p5.noFill();
      document.lss_helper_distribution.delaunay(document.lss_helper.buildings.filter((b) => ["26"].indexOf(b.type) >= 0)); // Seenotrettung
    }
    if (document.lss_helper.getSetting('distribution_school')) {
      p5.stroke(100, 200, 0);
      p5.noFill();
      document.lss_helper_distribution.delaunay(document.lss_helper.buildings.filter((b) => ["1", "3", "8", "10", "27"].indexOf(b.type) >= 0)); // Schulen
    }
    if (document.lss_helper.getSetting('distribution_other')) {
      p5.stroke(100, 200, 0);
      p5.noFill();
      document.lss_helper_distribution.delaunay(document.lss_helper.buildings.filter((b) => ["14"].indexOf(b.type) >= 0)); // Sonstige
    }

    const types = [
      ...Object.keys(document.lss_helper.vehicleTypes)
        .sort((s1, s2) => document.lss_helper.vehicleTypes[s1] < document.lss_helper.vehicleTypes[s2] ? -1 : 1)
        .filter((gkey) => {
          const name = document.lss_helper.vehicleTypes[gkey];
          const id = 'lss_helper_settings_distribution_vehicle_' + gkey;
          return document.lss_helper.getSetting('distribution_vehicle_' + gkey);
        }),
    ];

    p5.stroke(0, 0, 0);
    p5.fill(255, 0, 0, 25);
    const availableOnly = !document.lss_helper.getSetting('distribution_available_only');
    document.lss_helper_distribution.delaunay(
      document.lss_helper.vehicles
        .filter((v) => types.indexOf(v.type) >= 0)
        .filter((v) => v.available || availableOnly)
        .map((v) => {
          return { ...v, lat: v.building.lat, lng: v.building.lng }
        })
    );

    if (document.lss_helper.getSetting('distribution_vehicle_position')) {
      const filter = document.lss_helper.getSetting('distribution_vehicle_position_filter');
      p5.strokeWeight(3);
      document.lss_helper.vehicles
        .filter((v) => types.indexOf(v.type) >= 0 || !filter)
        .forEach((v) => {
          const cV = document.lss_helper_distribution.coord(v);
          const cB = document.lss_helper_distribution.coord(v.building);
          v.color = v.color || parseInt(document.lss_helper.helper.hash(v.type).toString(16).padStart(6, '0'), 16);
          v.color_building = v.color_building || parseInt(document.lss_helper.helper.hash(v.building.name).toString(16).padStart(6, '0'), 16);

          p5.stroke(v.color_building >> 16 & 0xFF, v.color_building >> 8 & 0xFF, v.color_building & 0xFF);
          p5.fill(v.color_building & 0xFF, v.color_building >> 8 & 0xFF, v.color_building >> 16 & 0xFF);
          p5.line(cV.x, cV.y, cB.x, cB.y);
          p5.circle(cB.x, cB.y, 10);

          p5.stroke(v.color & 0xFF, v.color >> 8 & 0xFF, v.color >> 16 & 0xFF);
          p5.fill(v.color >> 16 & 0xFF, v.color >> 8 & 0xFF, v.color & 0xFF);
          p5.circle(cV.x, cV.y, 5);
        });
      p5.strokeWeight(1);
    }

    if (document.lss_helper.getSetting('distribution_mission') && document.lss_helper.missionDetails) {
      p5.stroke(0, 0, 0);
      p5.fill(255, 0, 0, 255);
      const mission = document.lss_helper.missions.find((m) => m.data.id === document.lss_helper.missionDetails);
      const cm = document.lss_helper_distribution.coord(mission);
      p5.circle(cm.x, cm.y, 5);
      if (mission.proposedVehicles) {
        const vehicles = mission.proposedVehicles.reduce((acc, cur) => [...acc, ...cur], []);
        p5.stroke(255, 0, 0);
        p5.noFill();
        vehicles.forEach((v) => {
          const cv = document.lss_helper_distribution.coord(v);
          p5.line(cm.x, cm.y, cv.x, cv.y);
        });
      }
    }

    //p5.noLoop();
  };

  document.lss_helper_distribution.init();
})();