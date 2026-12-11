document.lss_helper.getScene = (scene, debug) => {
  if (!document.lss_helper.scenes[scene]) {
    return null;
  }
  scene = JSON.parse(JSON.stringify(document.lss_helper.scenes[scene]));

  return document.lss_helper.addAAOtoScene(scene, debug);
};

document.lss_helper.addAAOtoScene = (scene, debug) => {
  if (debug) {
    scene = { ...scene, "AAODEBUG": 2 };
  }
  const aao = Object.keys(scene)
    .filter(k => document.lss_helper.vehicleAAO[k])
    .map(k => ({ amount: scene[k], aao: document.lss_helper.vehicleAAO[k] }));
  aao.forEach(aao => {
    Object.keys(aao.aao).forEach((v) => { scene[v] = (scene[v] || 0) + aao.amount * aao.aao[v]; });
  });
  Object.keys(scene)
    .filter(k => document.lss_helper.vehicleAAO[k])
    .forEach(k => delete scene[k]);

  if (debug) {
    document.lss_helper.debug(scene, aao);
  }

  return scene;
};

document.lss_helper.getVehiclesByScene = (mission, scene, noFillOrKill, _debug) => {
  mission = mission || {};
  mission.missing = {};
  const sortKey = 'time';
  let optimizedAvailable = null;
  let optimizedOrder = null;
  const remainingScene = { ...scene };
  const nonReplaceableByScene = {};

  document.lss_helper.vehicleIgnoreDistance = document.lss_helper.vehicleIgnoreDistance ?? [];
  document.lss_helper.vehicleMultiplyDistance = document.lss_helper.vehicleMultiplyDistance ?? {};

  if (document.lss_helper.getSetting('optimize_scene')) {
    optimizedAvailable = document.lss_helper.vehicles
      .filter((v) => v.available)
      .map((v) => {
        if (document.lss_helper.vehicleIgnoreDistance.indexOf(v.type) >= 0) {
          return {
            distance: 0,
            time: 0,
            ...v,
          };
        }
        const mult = document.lss_helper.vehicleMultiplyDistance[v.type] ?? 1;
        return {
          distance: mult * document.lss_helper.helper.getDistance(mission, v),
          time: mult * vehicleDistanceDirectTimeToObject(20, mission.lat, mission.lng, v.lat, v.lng, true),
          ...v,
        };
      })
      .sort((v1, v2) => {
        return v1[sortKey] - v2[sortKey];
      });
    optimizedOrder = new Map(optimizedAvailable.map((v, index) => [v.id, index]));
    let available = [...optimizedAvailable];
    const vehiclesByScene = new Map();
    Object.keys(scene).forEach((vt) => {
      const groups = (document.lss_helper.vehicleGroups[vt] ?? [vt]).map((v) => '' + v);
      const r = available.filter((v) => groups.indexOf(v.type) >= 0).slice(0, scene[vt]);
      const ids = r.map(v => v.id);
      available = available.filter((v) => ids.indexOf(v.id) < 0);
      if (r.length < scene[vt]) {
        mission.missing[vt] = scene[vt];
      }
      if (r.length === scene[vt]) vehiclesByScene.set(vt, r);
    });

    vehiclesByScene.forEach((vehicles, requestedType) => {
      const replacements = vehicles.filter((vehicle) =>
        (document.lss_helper.vehicleReplacements?.[vehicle.type] ?? [])
          .map((type) => '' + type)
          .includes(requestedType),
      );
      if (!replacements.length) return;

      nonReplaceableByScene[requestedType] = replacements;
      remainingScene[requestedType] -= replacements.length;
    });
  }

  const nonReplaceableIds = new Set(Object.values(nonReplaceableByScene).flat().map((v) => v.id));
  let available = optimizedAvailable
    ? (optimizedAvailable.filter((v) => !nonReplaceableIds.has(v.id)))
    : (
      document.lss_helper.vehicles
        .filter((v) => !nonReplaceableIds.has(v.id))
        .filter((v) => v.available)
        .map((v) => {
          if (document.lss_helper.vehicleIgnoreDistance.indexOf(v.type) >= 0) {
            return {
              distance: 0,
              time: 0,
              ...v,
            };
          }
          const mult = document.lss_helper.vehicleMultiplyDistance[v.type] ?? 1;
          return {
            distance: mult * document.lss_helper.helper.getDistance(mission, v),
            time: mult * vehicleDistanceDirectTimeToObject(20, mission.lat, mission.lng, v.lat, v.lng, true),
            ...v,
          };
        })
        .sort((v1, v2) => {
          return v1[sortKey] - v2[sortKey];
        })
    );
  let vehicles = Object.keys(scene).filter((vt) => scene[vt] > 0).map((vt) => {
    const groups = (document.lss_helper.vehicleGroups[vt] ?? [vt]).map((v) => '' + v);
    const r = available.filter((v) => groups.indexOf(v.type) >= 0).slice(0, remainingScene[vt]);
    const ids = r.map(v => v.id);
    available = available.filter((v) => ids.indexOf(v.id) < 0);
    const selected = [...(nonReplaceableByScene[vt] ?? []), ...r];
    if (optimizedOrder) {
      selected.sort((a, b) => optimizedOrder.get(a.id) - optimizedOrder.get(b.id));
    }
    if (selected.length < scene[vt]) {
      mission.missing[vt] = scene[vt];
    }
    // noFillOrKill: send what is available, e.g. 3 of 10 requested vehicles
    return selected.length === scene[vt] || (noFillOrKill && selected.length) ? selected : null;
  });

  //if (nonReplaceable.length) {
  //document.lss_helper.warn('counts', vehicleCounts, 'replacements', nonReplaceable, 'ids', nonReplaceableIds, 'scene', scene, 'send', vehicles);
  //}
  return JSON.parse(JSON.stringify((vehicles.filter((v) => v === null).length && !noFillOrKill) ? null : vehicles.filter((v) => v !== null)));
};

document.lss_helper.getVehiclesByMission = (mission, scene, noFillOrKill) => {
  scene = document.lss_helper.getScene(scene || (mission.missionType || 'X'));
  if (!scene) {
    return null;
  }

  const countLNA = ((document.lss_helper.vehiclesByType ?? {})[55] ?? []).filter(v => v.available).length;
  const countORGL = ((document.lss_helper.vehiclesByType ?? {})[56] ?? []).filter(v => v.available).length;
  const countELW = ((document.lss_helper.vehiclesByType ?? {})[59] ?? []).filter(v => v.available).length;

  if (scene['RTW'] && mission.patients) {
    if (mission.patients > document.lss_helper.getSetting('maxRTW', 10) && countELW) {
      scene['SEGELW'] = 1;
    }
    scene['RTW'] = Math.min(mission.patients, document.lss_helper.getSetting('maxRTW', 10));
  } else if (scene['KTW'] && mission.patients) {
    scene['KTW'] = mission.patients;
  }

  if (countLNA && mission.patients >= 5) {
    scene['LNA'] = 1;
  }
  if (countORGL && mission.patients >= 10) {
    scene['ORGL'] = 1;
  }

  if (mission.prisoners) {
    scene['POL'] = mission.prisoners;
  }

  return document.lss_helper.getVehiclesByScene(mission, scene, noFillOrKill);
};

document.lss_helper.sendByScene = (mission, scene, noFillOrKill) => {
  const vehicles = document.lss_helper.getVehiclesByMission(mission, scene, noFillOrKill);
  if (vehicles) {
    document.lss_helper.warn('Sending:', mission.missionType, vehicles, mission);
    const v = vehicles.reduce((acc, cur) => [...acc, ...cur], []);
    document.lss_helper.sendVehicles(mission.missionId, v);
  } else {
    document.lss_helper.warn('Not enough vehicles');
  }
};

document.lss_helper.sendVehicles = (missionid, vehicles) => {
  if (document.lss_helper.sending_vehicles || !document.lss_helper.lists_updated) {
    document.lss_helper.debug('Sending vehicles is already in progress or lists not updated yet');
    return;
  }
  const url = "/missions/" + missionid + "/alarm";
  const body = {
    //utf8: "",
    authenticity_token: document.lss_helper.authToken,
    commit: "Alarmieren",
    next_mission: 0,
    next_mission_id: 0,
    alliance_mission_publish: 0,
    sk: "ac",
    sd: "d",
    ifs: "fi",
  };

  document.lss_helper.sending_vehicles = true;
  document.lss_helper.lists_updated = false;
  const vehicleids = vehicles.map((v) => new URLSearchParams('vehicle_ids[]') + v.id).join('&');
  fetch(url, { method: 'POST', body: new URLSearchParams(body) + '&' + vehicleids, headers: { "Content-type": "application/x-www-form-urlencoded; charset=UTF-8" } })
    .then((response) => response.text())
    .then((json) => {
      document.lss_helper.debug(json);
      document.lss_helper.sending_vehicles = false;
      setTimeout(() => document.lss_helper.update(-1), Math.min(Math.max(1000, 200 * vehicles.length), document.lss_helper.getSetting('updateInterval', '1000')));
    })
};