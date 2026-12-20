// Deterministic archipelago: the same seed always builds the same islands,
// boats, clouds and rings, so a screenshot state is a real game state.
import { PLACES, AIRFIELDS } from "./config.js";

export function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Islands are ellipses on the sea plane. z runs along the mail route,
// x across it, both in metres. height is the summit in metres.
export function buildIslands(seed = 7) {
  const rnd = seeded(seed * 7919);
  const islands = [];
  for (let i = 0; i < 64; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    islands.push({
      x: side * (950 + rnd() * 2800),
      z: i * 420 + rnd() * 300,
      rx: 300 + rnd() * 620,
      rz: 420 + rnd() * 800,
      h: 30 + rnd() * 300,
      tone: rnd(),
      palms: 3 + Math.floor(rnd() * 9),
    });
  }
  // The home island and the destination island carry the runways.
  islands.push({ x: 0, z: -500, rx: 1500, rz: 1700, h: 26, tone: 0.4, palms: 14, home: true });
  return islands;
}

export function buildBoats(seed = 7) {
  const rnd = seeded(seed * 104729);
  const boats = [];
  for (let i = 0; i < 17; i++) {
    boats.push({
      x: (rnd() - 0.5) * 3600,
      z: 600 + i * 1450 + rnd() * 700,
      heading: rnd() * Math.PI * 2,
      sail: i % 3 !== 0,
      hull: ["#c84a3a", "#2a6a8a", "#e8e0cc", "#3a7a4a"][i % 4],
    });
  }
  return boats;
}

export function buildClouds(seed = 7) {
  const rnd = seeded(seed * 15485863);
  const clouds = [];
  for (let i = 0; i < 90; i++) {
    clouds.push({
      x: (rnd() - 0.5) * 8000,
      y: 620 + rnd() * 720,
      z: i * 340 + rnd() * 260,
      r: 70 + rnd() * 150,
      puffs: 4 + Math.floor(rnd() * 5),
      shade: rnd(),
    });
  }
  return clouds;
}

export function buildBirds(seed = 7) {
  const rnd = seeded(seed * 32452843);
  const birds = [];
  for (let i = 0; i < 26; i++) {
    birds.push({
      x: (rnd() - 0.5) * 1600,
      y: 160 + rnd() * 320,
      z: 800 + i * 980 + rnd() * 500,
      phase: rnd() * Math.PI * 2,
    });
  }
  return birds;
}

// Rings thread the named places: each ring hangs near a place, offset
// toward the route so the pilot reads the place name as she lines up.
export function buildRings(sortie) {
  const rings = [];
  const spacing = 620;
  for (let i = 0; i < sortie.rings; i++) {
    const place = PLACES[Math.floor((i / sortie.rings) * PLACES.length)];
    const sway = Math.sin(i * 1.7 + sortie.id) * 150;
    rings.push({
      index: i + 1,
      x: Math.max(-260, Math.min(260, place.x * 0.28 + sway)),
      y: 170 + ((i * 137) % 260),
      z: 1100 + i * spacing,
      radius: 58,
      place: place.name,
      state: "waiting", // waiting | next | threaded | missed
    });
  }
  rings[0].state = "next";
  return rings;
}

export function routeLength(sortie) {
  return 1100 + sortie.rings * 620 + 2200;
}

export function destinationField(sortie) {
  return AIRFIELDS.find((f) => f.code === sortie.to) || AIRFIELDS[0];
}

export function originField(sortie) {
  return AIRFIELDS.find((f) => f.code === sortie.from) || AIRFIELDS[0];
}

// Ground height under a point, for crash checks and shadow placement.
export function groundHeight(islands, x, z) {
  let h = 0;
  for (const isl of islands) {
    const dx = (x - isl.x) / isl.rx;
    const dz = (z - isl.z) / isl.rz;
    const d2 = dx * dx + dz * dz;
    if (d2 < 1) h = Math.max(h, isl.h * (1 - d2));
  }
  return h;
}
