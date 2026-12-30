'use strict';

// Preview coordinates only. Vehicle clearance is still pending agreement.
const layout = Object.freeze({
  deckX: -159, deckZ: 384,
  walk: Object.freeze({startZ: 361, finish: 420, pads: Object.freeze([346,365,384,403])}),
  joint: Object.freeze({x: -57, y: 3, z: -59})
});

function assembleMap(T, levels) {
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({antialias: true, alpha: false});
  document.body.append(renderer.domElement);
  const geometry = createGeometry(T, scene);
  const world = {T, scene, renderer, layout};
  buildEnvironment({...world, models: createModels(geometry, 137)});
  for (const [build, seed] of levels) {
    build({...world, models: createModels(geometry, seed)});
  }
  geometry.flush();
  return world;
}

// Fixed seeds retain the original preview even if another level is omitted.
const world = assembleMap(THREE, [
  [buildSubmarine, 101],
  [buildBoardwalk, 1776291450],
  [buildRace, 472935969],
]);
const camera = startCamera(world);
