import { readFileSync, writeFileSync } from "fs";

const j = JSON.parse(readFileSync("./f8072798-a60c-4052-b0b6-9cf27657c81b.json", "utf8"));
const seq = j.animations.sheetsById.DEFAULT_ANIMATION_SHEET_NAME.sequence;
const objs = j.engineState.pwObjects;

// peek at one trackData entry to learn the shape
const firstObj = Object.values(seq.tracksByObject)[0];
const firstTrack = Object.values(firstObj.trackData)[0];
console.log("track shape:", JSON.stringify(firstTrack, null, 1).slice(0, 1500));
console.log("trackIdByPropPath:", JSON.stringify(firstObj.trackIdByPropPath).slice(0, 400));

// materials live where?
console.log("engineState keys:", Object.keys(j.engineState));

const out = { lengthInUnits: seq.lengthInUnits, objects: {}, tracks: {} };

for (const [id, o] of Object.entries(objs)) {
  out.objects[`${o.name}_${id.slice(0, 8)}`] = {
    type: o.type, position: o.position, rotation: o.rotation, scale: o.scale,
    fov: o.fov, near: o.near, far: o.far, zoom: o.zoom,
    color: o.color, intensity: o.intensity, angle: o.angle, penumbra: o.penumbra,
    distance: o.distance, decay: o.decay,
    fog: o.fog, background: o.background, environment: o.environment,
    ambientLight: o.ambientLight, geometry: o.geometry, materialId: o.materialId,
    visible: o.visible, url: o.url,
  };
}

for (const [oid, tv] of Object.entries(seq.tracksByObject)) {
  const name = (objs[oid]?.name || oid.slice(0, 8)) + "_" + oid.slice(0, 8);
  out.tracks[name] = {};
  // trackIdByPropPath: '["position","x"]' -> trackId
  for (const [propPath, trackId] of Object.entries(tv.trackIdByPropPath || {})) {
    const td = tv.trackData[trackId];
    if (!td) continue;
    const kfs = Array.isArray(td.keyframes)
      ? td.keyframes
      : Object.values(td.keyframes?.byId || {});
    out.tracks[name][propPath] = kfs
      .sort((a, b) => a.position - b.position)
      .map((k) => ({ p: k.position, v: k.value, handles: k.handles, cr: k.connectedRight }));
  }
}

out.materials = j.engineState.pwMaterials;
out.parents = j.engineState.parents;
out.effects = j.engineState.effects;
out.renderer = j.engineState.renderer;

writeFileSync("extracted-animation.json", JSON.stringify(out, null, 1));
console.log("written extracted-animation.json");

