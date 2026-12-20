// Flight model: a forgiving arcade model with real numbers on the dials.
// Speed in knots, altitude in feet on the HUD, metres inside the world.
import { buildRings, routeLength, groundHeight } from "./world.js";
import { AIRCRAFT } from "./config.js";

export function newFlight(sortie) {
  return {
    sortie,
    phase: "flying", // flying | landed | crashed | finished
    x: 0,            // metres across the route
    y: 240,          // metres above the sea
    z: 0,            // metres along the route
    speedKt: 104,
    throttle: 0.72,
    bank: 0,         // radians, visual + turn
    pitch: 0,        // radians, visual
    heading: 92,     // degrees, drifts with bank
    vy: 0,           // metres per second climb
    vx: 0,
    fuel: AIRCRAFT.fuelLitres,
    time: 0,
    score: 0,
    rings: buildRings(sortie),
    threaded: 0,
    missed: 0,
    streak: 0,
    bestStreak: 0,
    message: "",
    messageUntil: 0,
    windKt: sortie.windKt,
    gustPhase: 0,
    gearDown: true,
    flaps: 0,
    routeEnd: routeLength(sortie),
    landingGrade: "",
  };
}

export function nextRing(flight) {
  return flight.rings.find((r) => r.state === "next") || null;
}

export function altitudeFt(flight) {
  return Math.round(flight.y * 3.28084);
}

export function verticalFpm(flight) {
  return Math.round(flight.vy * 196.85);
}

function say(flight, text) {
  flight.message = text;
  flight.messageUntil = flight.time + 3.2;
}

export function stepFlight(flight, input, islands, dt) {
  if (flight.phase !== "flying") return;
  flight.time += dt;
  flight.gustPhase += dt;

  // Throttle: Shift / Ctrl or R / F, plus mouse wheel handled in input.
  if (input.throttleUp) flight.throttle = Math.min(1, flight.throttle + dt * 0.55);
  if (input.throttleDown) flight.throttle = Math.max(0, flight.throttle - dt * 0.55);
  flight.throttle = Math.max(0, Math.min(1, flight.throttle + (input.wheel || 0)));
  input.wheel = 0;

  // Bank and pitch ease toward the pilot's hands; the mouse steers too.
  const bankTarget = (input.right ? 0.85 : 0) + (input.left ? -0.85 : 0) + (input.mouseX || 0) * 0.7;
  const pitchTarget = (input.up ? 0.42 : 0) + (input.down ? -0.42 : 0) + (input.mouseY || 0) * -0.35;
  flight.bank += (bankTarget - flight.bank) * Math.min(1, dt * 3.2);
  flight.pitch += (pitchTarget - flight.pitch) * Math.min(1, dt * 3.0);
  flight.heading = (flight.heading + flight.bank * dt * 22 + 360) % 360;

  // Energy: throttle and pitch trade against speed; flaps add drag and lift.
  const targetSpeed = 34 + flight.throttle * 140 - flight.pitch * 46 - flight.flaps * 9;
  flight.speedKt += (targetSpeed - flight.speedKt) * Math.min(1, dt * 0.55);
  const stall = flight.speedKt < AIRCRAFT.stallKnots - flight.flaps * 5;

  const gust = Math.sin(flight.gustPhase * 0.9) * flight.windKt * 0.35;
  flight.vx = Math.sin(flight.bank) * flight.speedKt * 0.62 + gust;
  flight.vy = flight.pitch * flight.speedKt * 0.34 + flight.flaps * 1.6;
  if (stall) flight.vy -= 9;

  const metresPerSecond = flight.speedKt * 0.514444;
  flight.x += flight.vx * dt;
  flight.y += flight.vy * dt;
  flight.z += metresPerSecond * dt;
  flight.x = Math.max(-2400, Math.min(2400, flight.x));
  flight.y = Math.min(2900, flight.y);
  flight.fuel = Math.max(0, flight.fuel - dt * (0.1 + flight.throttle * 0.38));
  if (flight.fuel <= 0) flight.throttle = Math.max(0, flight.throttle - dt * 0.2);

  // Rings: judged as the nose crosses the ring plane.
  const ring = nextRing(flight);
  if (ring && flight.z >= ring.z) {
    const dx = flight.x - ring.x;
    const dy = flight.y - ring.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= ring.radius) {
      ring.state = "threaded";
      flight.threaded += 1;
      flight.streak += 1;
      flight.bestStreak = Math.max(flight.bestStreak, flight.streak);
      const centreBonus = Math.round(120 * (1 - dist / ring.radius));
      const streakBonus = Math.min(200, flight.streak * 25);
      flight.score += 300 + centreBonus + streakBonus;
      say(flight, `Ring ${ring.index} threaded over ${ring.place}  +${300 + centreBonus + streakBonus}`);
    } else {
      ring.state = "missed";
      flight.missed += 1;
      flight.streak = 0;
      say(flight, `Ring ${ring.index} missed — ${ring.place} slides past`);
    }
    const upcoming = flight.rings.find((r) => r.state === "waiting");
    if (upcoming) upcoming.state = "next";
    else say(flight, "All rings judged — line up on the runway ahead");
  }

  // The runway sits at the end of the route, centred on x = 0.
  const onFinal = flight.z > flight.routeEnd - 3400;
  const ground = groundHeight(islands, flight.x, flight.z);
  const contact =
    flight.y <= Math.max(2, ground + 2) ||
    (flight.z > flight.routeEnd - 1100 && flight.y <= 15);
  if (contact) {
    const aligned = Math.abs(flight.x) < 62;
    const gentle = flight.vy > -6.5;
    const slowEnough = flight.speedKt < 92;
    if (onFinal && aligned && gentle && slowEnough && flight.z < flight.routeEnd + 1500) {
      flight.phase = "landed";
      flight.y = 2;
      const ringShare = flight.threaded / flight.sortie.rings;
      flight.landingGrade =
        ringShare >= 0.9 && flight.speedKt < 66 ? "Greased it — the mail never felt a bump" :
        ringShare >= 0.6 ? "Firm and honest, cargo intact" :
        "Down safely; the letters are only slightly bent";
      flight.score += 800 + Math.round(ringShare * 1200);
      if (flight.time < flight.sortie.parSec) {
        flight.score += Math.round((flight.sortie.parSec - flight.time) * 4);
      }
    } else if (flight.z > flight.routeEnd + 1500) {
      flight.phase = "finished";
      flight.landingGrade = "Flew past the field — the mail goes by boat tonight";
    } else {
      flight.phase = "crashed";
      flight.landingGrade = stall
        ? "Stalled and dropped — keep 46 knots or more on the dial"
        : gentle === false
          ? "Came down too hard — flare with flaps (V) and less throttle"
          : "Touched down off the strip — centre the runway before descending";
    }
  }
  if (flight.z > flight.routeEnd + 2400 && flight.phase === "flying") {
    flight.phase = "finished";
    flight.landingGrade = "Past the last field with fuel to spare — turn back next sortie";
  }
}

export function toggleFlaps(flight) {
  flight.flaps = (flight.flaps + 1) % 3;
  say(flight, flight.flaps === 0 ? "Flaps up" : `Flaps ${flight.flaps} — slower, floatier, kinder stall`);
}

export function toggleGear(flight) {
  flight.gearDown = !flight.gearDown;
  say(flight, flight.gearDown ? "Gear down, three greens" : "Gear up — cleaner and quicker");
}

export function gradeLetter(flight) {
  const share = flight.threaded / flight.sortie.rings;
  if (flight.phase === "crashed") return "—";
  if (share >= 0.95) return "S";
  if (share >= 0.8) return "A";
  if (share >= 0.6) return "B";
  if (share >= 0.4) return "C";
  return "D";
}
