// Starlight Survey — tuning and content tables.
// One place for every number a designer would tweak: the ship, the
// mission clock, the planets of the Aurelia Reach and what hides on them.

export const VIEW = { width: 1280, height: 800 };

export const WORLD = {
  width: 4000,
  height: 3000,
  starX: 2000,
  starY: 1500,
  starRadius: 110, // flying inside this cooks the hull
  starHeatRadius: 190,
};

export const SHIP = {
  radius: 13,
  thrust: 200, // px/s^2
  maxSpeed: 230,
  drag: 0.55, // per second, gives the drift its feel
  turnRate: 0, // the skiff flies nose-first: it points where it moves
  scanRange: 120, // must be this close to a site to scan it
  scanTime: 2.5, // seconds of holding SCAN to reveal a site
};

export const MISSION = {
  days: 60, // the survey window; day 60 ends the run
  secondsPerDay: 4,
  fuelMax: 100,
  fuelDrainPerSecond: 1.6, // while thrusting
  fuelIdleDrain: 0.04,
  hullMax: 100,
  asteroidHit: 14,
  heatDamagePerSecond: 9,
  refuelRate: 26, // fuel per second docked at the station
  dockRange: 95,
};

// The six worlds of the Aurelia Reach. Orbit radius and speed are in
// world units; colour and size are what the pilot reads at a glance.
export const PLANETS = [
  { name: 'Vesta Minor', orbit: 380, size: 34, speed: 0.021, colour: '#c98f4e', ring: false },
  { name: 'Thalassa', orbit: 560, size: 46, speed: -0.016, colour: '#4ea8c9', ring: false },
  { name: 'Kargath', orbit: 740, size: 58, speed: 0.012, colour: '#b0543a', ring: true },
  { name: 'Ilyria', orbit: 920, size: 40, speed: -0.010, colour: '#7ec98a', ring: false },
  { name: 'Nocturne', orbit: 1110, size: 52, speed: 0.008, colour: '#8a6fc9', ring: true },
  { name: 'Frostfall', orbit: 1300, size: 38, speed: -0.006, colour: '#cfe8f2', ring: false },
];

// What a scan can find. Rarity weights the points: the rarer the find,
// the more it is worth — and the further out it hides.
export const SITE_KINDS = [
  { kind: 'mineral', label: 'Crystal veins', points: 100, blurb: 'lattice crystal, industrial grade' },
  { kind: 'ruins', label: 'Ancient ruins', points: 200, blurb: 'pre-collapse masonry, still warm' },
  { kind: 'vents', label: 'Ice vents', points: 150, blurb: 'geysers venting frozen volatiles' },
  { kind: 'bio', label: 'Bio-signatures', points: 250, blurb: 'chlorophyll bloom under the ice' },
  { kind: 'derelict', label: 'Derelict lander', points: 200, blurb: 'a lost surveyor, hull intact' },
  { kind: 'anomaly', label: 'Signal anomaly', points: 300, blurb: 'a beacon answering in prime numbers' },
];

export const RANKS = [
  { min: 1400, title: 'Master Cartographer' },
  { min: 1000, title: 'Veteran Surveyor' },
  { min: 600, title: 'Journeyman Scout' },
  { min: 300, title: 'Rookie Prospector' },
  { min: 0, title: 'Drifter' },
];
