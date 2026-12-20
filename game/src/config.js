// Sinta Larasati & the 24 Rings of Teluk Arang
// 12 airfields - 36 named places - 24 rings - 6 sorties - 9 instruments
// Original data for an original archipelago. Every name, number and route
// below was invented for this game; the counted density is printed on the
// title screen, the HUD and the footer so a pilot always knows the size
// of the world she is flying.

export const PILOT = {
  name: "Sinta Larasati",
  callsign: "ARANG-9",
  homeField: "Teluk Arang Strip",
  licence: "Archipelago Mail Pilot, Class 2, 4,812 hours",
};

export const AIRCRAFT = {
  name: "Kestrel-9 'Arang'",
  engine: "1 x 210 hp Kencana flat-six",
  cruiseKnots: 118,
  stallKnots: 46,
  ceilingFeet: 9800,
  fuelLitres: 142,
  wingspanMetres: 10.4,
};

// 12 airfields. elevation in feet, runway length in metres, heading degrees.
export const AIRFIELDS = [
  { name: "Teluk Arang Strip", code: "TAR", elevFt: 38, runwayM: 840, heading: 92, surface: "coral gravel" },
  { name: "Batu Layar Field", code: "BLY", elevFt: 112, runwayM: 720, heading: 47, surface: "grass" },
  { name: "Kuala Senja Aerodrome", code: "KSJ", elevFt: 21, runwayM: 1150, heading: 178, surface: "asphalt" },
  { name: "Gunung Kapur Strip", code: "GKP", elevFt: 1640, runwayM: 610, heading: 305, surface: "packed earth" },
  { name: "Pasir Putih Beach Strip", code: "PPB", elevFt: 9, runwayM: 900, heading: 134, surface: "firm sand" },
  { name: "Muara Belida Field", code: "MBD", elevFt: 54, runwayM: 780, heading: 266, surface: "grass" },
  { name: "Tanjung Beras Strip", code: "TBR", elevFt: 87, runwayM: 660, heading: 18, surface: "coral gravel" },
  { name: "Danau Cermin Field", code: "DCM", elevFt: 920, runwayM: 700, heading: 221, surface: "grass" },
  { name: "Pulau Kumbang Strip", code: "PKB", elevFt: 44, runwayM: 590, heading: 73, surface: "packed earth" },
  { name: "Kampung Nelayan Field", code: "KNL", elevFt: 16, runwayM: 1020, heading: 159, surface: "asphalt" },
  { name: "Bukit Sagu Strip", code: "BSG", elevFt: 1210, runwayM: 640, heading: 338, surface: "grass" },
  { name: "Selat Ombak Aerodrome", code: "SOB", elevFt: 63, runwayM: 1280, heading: 201, surface: "asphalt" },
];

// 36 named places the rings thread between. x is lateral offset in metres
// from the mail route, z is distance along it, peak is summit height in feet.
export const PLACES = [
  { name: "Mercusuar Arang", kind: "lighthouse", x: -420, z: 900, peakFt: 214 },
  { name: "Kampung Bara", kind: "village", x: 380, z: 1400, peakFt: 96 },
  { name: "Gunung Tiga Saudara", kind: "volcano", x: -1500, z: 2600, peakFt: 6214 },
  { name: "Teluk Kaca", kind: "bay", x: 900, z: 3200, peakFt: 12 },
  { name: "Jembatan Gantung Rani", kind: "bridge", x: -260, z: 3900, peakFt: 180 },
  { name: "Kebun Cengkeh Sari", kind: "plantation", x: 640, z: 4500, peakFt: 430 },
  { name: "Batu Menangis", kind: "rock", x: -720, z: 5100, peakFt: 388 },
  { name: "Pasar Terapung Leman", kind: "market", x: 300, z: 5700, peakFt: 24 },
  { name: "Air Terjun Sembilan", kind: "waterfall", x: -980, z: 6400, peakFt: 812 },
  { name: "Pulau Penyu", kind: "island", x: 1250, z: 7000, peakFt: 154 },
  { name: "Kuil Batu Purnama", kind: "temple", x: -540, z: 7600, peakFt: 502 },
  { name: "Sawah Tangga Dewi", kind: "terraces", x: 820, z: 8200, peakFt: 666 },
  { name: "Pelabuhan Garam", kind: "harbour", x: -350, z: 8900, peakFt: 41 },
  { name: "Hutan Bakau Rimbun", kind: "mangrove", x: 560, z: 9500, peakFt: 58 },
  { name: "Menara Jam Kota Lama", kind: "clocktower", x: -180, z: 10100, peakFt: 266 },
  { name: "Danau Dua Warna", kind: "lake", x: 1080, z: 10800, peakFt: 940 },
  { name: "Kawah Biru Kecil", kind: "crater", x: -1320, z: 11500, peakFt: 3980 },
  { name: "Kampung Penenun Ikat", kind: "village", x: 440, z: 12100, peakFt: 132 },
  { name: "Tanjung Layar Sobek", kind: "cape", x: -860, z: 12800, peakFt: 296 },
  { name: "Kebun Kopi Arabika Wae", kind: "plantation", x: 730, z: 13400, peakFt: 1875 },
  { name: "Benteng Portugis Tua", kind: "fort", x: -410, z: 14100, peakFt: 174 },
  { name: "Sungai Ular Perak", kind: "river", x: 260, z: 14700, peakFt: 88 },
  { name: "Pulau Kalaweit", kind: "island", x: -1150, z: 15400, peakFt: 221 },
  { name: "Gua Kelelawar Seribu", kind: "cave", x: 620, z: 16000, peakFt: 455 },
  { name: "Puncak Angin Ribut", kind: "peak", x: -1680, z: 16700, peakFt: 5402 },
  { name: "Kampung Pembuat Perahu", kind: "village", x: 390, z: 17300, peakFt: 67 },
  { name: "Taman Laut Karang Merah", kind: "reef", x: -690, z: 18000, peakFt: 6 },
  { name: "Stasiun Kereta Senja", kind: "station", x: 510, z: 18600, peakFt: 119 },
  { name: "Kebun Vanili Murni", kind: "plantation", x: -480, z: 19300, peakFt: 388 },
  { name: "Bukit Kincir Angin", kind: "hill", x: 940, z: 19900, peakFt: 731 },
  { name: "Dermaga Ikan Tuna", kind: "harbour", x: -300, z: 20600, peakFt: 33 },
  { name: "Hutan Pinus Kabut", kind: "forest", x: 780, z: 21200, peakFt: 1290 },
  { name: "Kampung Pande Besi", kind: "village", x: -560, z: 21900, peakFt: 203 },
  { name: "Danau Kawah Hijau", kind: "lake", x: 1180, z: 22600, peakFt: 2110 },
  { name: "Tebing Burung Walet", kind: "cliff", x: -920, z: 23300, peakFt: 618 },
  { name: "Kota Pelabuhan Terakhir", kind: "town", x: 240, z: 24100, peakFt: 145 },
];

// 6 sorties. rings = target rings to thread, wind in knots, par in seconds.
export const SORTIES = [
  { id: 1, name: "Dawn Mail to Batu Layar", from: "TAR", to: "BLY", rings: 8, windKt: 4, parSec: 190, cargo: "38 letters, 2 kg quinine", hour: "dawn" },
  { id: 2, name: "Senja Ferry Run", from: "KSJ", to: "KNL", rings: 12, windKt: 7, parSec: 260, cargo: "1 midwife, 14 kg rice", hour: "golden" },
  { id: 3, name: "The 24 Rings of Teluk Arang", from: "TAR", to: "SOB", rings: 24, windKt: 9, parSec: 420, cargo: "the Governor's sealed chart tube", hour: "morning" },
  { id: 4, name: "Kapur Ridge Crossing", from: "GKP", to: "BSG", rings: 14, windKt: 13, parSec: 300, cargo: "radio valves, 6 kg", hour: "noon" },
  { id: 5, name: "Monsoon Edge", from: "PPB", to: "PKB", rings: 16, windKt: 18, parSec: 330, cargo: "storm warnings for 9 villages", hour: "storm" },
  { id: 6, name: "Night Post over Ombak", from: "SOB", to: "TAR", rings: 18, windKt: 6, parSec: 360, cargo: "214 letters home", hour: "dusk" },
];

// The 9 lit instruments on the panel, left to right.
export const INSTRUMENTS = [
  "airspeed", "attitude", "altimeter", "turn coordinator", "heading",
  "vertical speed", "throttle", "fuel", "ring counter",
];

export const COUNTS = {
  airfields: AIRFIELDS.length,
  places: PLACES.length,
  sorties: SORTIES.length,
  rings: 24,
  instruments: INSTRUMENTS.length,
  boats: 17,
  lighthouses: 5,
  windmills: 11,
};

export const DENSITY_LINE =
  "12 airfields · 36 named places · 24 rings · 6 sorties · 9 instruments · 17 boats · 5 lighthouses · 11 windmills";

export const PALETTES = {
  dawn:    { skyTop: "#2b4a7a", skyMid: "#e8906a", skyLow: "#ffd9a0", sea: "#1d5f6e", seaDeep: "#123f52", land: "#3e7a4a", landFar: "#6a8a72", sun: "#fff2c8", cloud: "#ffe8d8" },
  morning: { skyTop: "#3a7bd5", skyMid: "#8ec9e8", skyLow: "#dff2f2", sea: "#1a7a8c", seaDeep: "#0f5568", land: "#2e7d46", landFar: "#5f9a6a", sun: "#fffbe8", cloud: "#ffffff" },
  golden:  { skyTop: "#4a3a7a", skyMid: "#e06a4a", skyLow: "#ffb36a", sea: "#2a4a6e", seaDeep: "#182f4a", land: "#3a5f3e", landFar: "#6a7a5a", sun: "#ffd9a0", cloud: "#ffcfb0" },
  noon:    { skyTop: "#2a6ad4", skyMid: "#7ab8ec", skyLow: "#e8f6ff", sea: "#12809a", seaDeep: "#0a5a72", land: "#27803e", landFar: "#54a064", sun: "#ffffff", cloud: "#ffffff" },
  storm:   { skyTop: "#3a4452", skyMid: "#6a7a86", skyLow: "#a8b4b8", sea: "#2a4a52", seaDeep: "#182f36", land: "#33523a", landFar: "#55685a", sun: "#d8dee2", cloud: "#8a969e" },
  dusk:    { skyTop: "#241a4a", skyMid: "#7a3a6a", skyLow: "#e87a5a", sea: "#1c2f52", seaDeep: "#101c36", land: "#26402e", landFar: "#46584a", sun: "#ffb08a", cloud: "#c88aa8" },
};
