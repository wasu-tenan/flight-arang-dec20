// Sinta Larasati & the 24 Rings of Teluk Arang — main loop and screens.
// 12 airfields · 36 named places · 24 rings · 6 sorties · 9 instruments.
import { SORTIES } from "./config.js";
import { buildIslands, buildBoats, buildClouds, buildBirds } from "./world.js";
import { newFlight, stepFlight, toggleFlaps, toggleGear } from "./flight.js";
import { makeInput } from "./input.js";
import { makeAudio } from "./audio.js";
import { drawWorld, drawTitle, drawEnd, drawPaused, VIEW_W, VIEW_H } from "./render.js";

const canvas = document.getElementById("game");
const status = document.getElementById("status");
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext("2d");
const input = makeInput(canvas);
const audio = makeAudio();

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);
const world = {
  islands: buildIslands(seed),
  boats: buildBoats(seed),
  clouds: buildClouds(seed),
  birds: buildBirds(seed),
};

let screen = "title"; // title | flying | paused | end
let selected = 2; // the 24-ring sortie is the cover story
let flight = newFlight(SORTIES[selected]);
let lastRingCount = 0;
let lastPhase = flight.phase;
let cameraZoom = 1;

function announce(text) {
  if (status) status.textContent = text;
}

function launch(index) {
  selected = index;
  flight = newFlight(SORTIES[selected]);
  lastRingCount = 0;
  lastPhase = flight.phase;
  screen = "flying";
  audio.unlock();
  announce(
    `Takeoff: ${flight.sortie.name}, ${flight.sortie.rings} rings, cargo ${flight.sortie.cargo}. ` +
    "Arrow keys or mouse to fly, Shift and Control for throttle.",
  );
}

// Deterministic screenshot states: real game states posed mid-flight,
// reached with ?shot=start|play|ring|land&seed=7. The game code renders
// them exactly as it renders play; nothing is composited.
function poseShot(name) {
  if (name === "start") {
    selected = 2;
    flight = newFlight(SORTIES[2]);
    flight.z = 2600;
    flight.y = 300;
    flight.bank = 0.18;
    screen = "title";
    return true;
  }
  if (name === "play") {
    selected = 2;
    flight = newFlight(SORTIES[2]);
    // Thread the first five rings, then pose lining up on ring 6.
    flight.rings.forEach((ring, i) => {
      if (i < 5) ring.state = "threaded";
      else if (i === 5) ring.state = "next";
      else ring.state = "waiting";
    });
    const ring = flight.rings[5];
    flight.threaded = 5;
    flight.streak = 5;
    flight.bestStreak = 5;
    flight.score = 2615;
    flight.z = ring.z - 620;
    flight.x = ring.x - 42;
    flight.y = ring.y + 26;
    flight.speedKt = 116;
    flight.throttle = 0.78;
    flight.bank = -0.22;
    flight.pitch = 0.08;
    flight.heading = 94;
    flight.vy = 3.4;
    flight.time = 74;
    flight.message = `Ring 5 threaded over ${flight.rings[4].place}  +525`;
    flight.messageUntil = 999;
    screen = "flying";
    return true;
  }
  if (name === "ring") {
    selected = 0;
    flight = newFlight(SORTIES[0]);
    flight.rings.forEach((ring, i) => {
      ring.state = i < 3 ? "threaded" : i === 3 ? "next" : "waiting";
    });
    const ring = flight.rings[3];
    flight.threaded = 3;
    flight.streak = 3;
    flight.score = 1490;
    flight.z = ring.z - 300;
    flight.x = ring.x + 14;
    flight.y = ring.y - 8;
    flight.speedKt = 98;
    flight.throttle = 0.64;
    flight.bank = 0.3;
    flight.pitch = -0.05;
    flight.heading = 88;
    flight.time = 41;
    flight.message = `Ring 3 threaded over ${flight.rings[2].place}  +470`;
    flight.messageUntil = 999;
    screen = "flying";
    return true;
  }
  if (name === "land") {
    selected = 2;
    flight = newFlight(SORTIES[2]);
    flight.rings.forEach((ring, i) => {
      ring.state = i < 21 ? "threaded" : "missed";
    });
    flight.threaded = 21;
    flight.missed = 3;
    flight.bestStreak = 11;
    flight.score = 9840;
    flight.z = flight.routeEnd - 1150;
    flight.x = 74;
    flight.y = 152;
    flight.speedKt = 72;
    flight.throttle = 0.34;
    flight.flaps = 2;
    flight.bank = -0.06;
    flight.pitch = -0.12;
    flight.heading = 92;
    flight.vy = -2.6;
    flight.time = 318;
    flight.fuel = 47;
    flight.message = "All rings judged — line up on the runway ahead";
    flight.messageUntil = 999;
    screen = "flying";
    return true;
  }
  return false;
}

const shot = params.get("shot");
const posed = shot ? poseShot(shot) : false;

function handleKeys() {
  if (screen === "title") {
    for (let i = 0; i < SORTIES.length; i++) {
      if (input.take(`Digit${i + 1}`)) selected = i;
    }
    if (input.take("Enter") || input.take("Space")) launch(selected);
    if (input.take("ArrowRight")) selected = (selected + 1) % SORTIES.length;
    if (input.take("ArrowLeft")) selected = (selected + SORTIES.length - 1) % SORTIES.length;
    flight = flight.sortie === SORTIES[selected] && flight.z > 0 && posed
      ? flight
      : Object.assign(flight, { sortie: SORTIES[selected] });
    return;
  }
  if (screen === "flying") {
    if (input.take("KeyP") || input.take("Escape")) screen = "paused";
    if (input.take("KeyV")) toggleFlaps(flight);
    if (input.take("KeyG")) toggleGear(flight);
    if (input.take("KeyC")) cameraZoom = cameraZoom === 1 ? 1.18 : 1;
    if (input.take("KeyM")) announce(audio.toggleMute() ? "Sound off" : "Sound on");
    if (input.take("KeyT")) screen = "title";
    return;
  }
  if (screen === "paused") {
    if (input.take("KeyP") || input.take("Escape") || input.take("Enter")) screen = "flying";
    if (input.take("KeyT")) screen = "title";
    return;
  }
  if (screen === "end") {
    if (input.take("Enter") || input.take("Space")) launch(selected);
    if (input.take("KeyT")) screen = "title";
  }
}

let previous = performance.now();
let clock = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  clock += dt;
  if (!posed) handleKeys();
  else input.clearPressed();

  if (screen === "flying" && !posed) {
    stepFlight(flight, input, world.islands, dt);
    if (flight.threaded !== lastRingCount) {
      lastRingCount = flight.threaded;
      audio.ringChime(flight.streak);
      announce(flight.message);
    }
    if (flight.missed + flight.threaded > 0 && flight.phase !== lastPhase) {
      lastPhase = flight.phase;
    }
    if (flight.phase !== "flying") {
      screen = "end";
      if (flight.phase === "landed") audio.touchdown();
      else if (flight.phase === "crashed") audio.crash();
      announce(`${flight.landingGrade}. Score ${flight.score}. Press Enter to fly again.`);
    }
  }
  if (screen === "title" && !posed) {
    // A slow scenic drift behind the title cards.
    flight.z += dt * 42;
    flight.bank = Math.sin(clock * 0.35) * 0.16;
    if (flight.z > 9000) flight.z = 400;
  }

  ctx.save();
  if (cameraZoom !== 1) {
    ctx.translate(VIEW_W / 2, VIEW_H / 2);
    ctx.scale(cameraZoom, cameraZoom);
    ctx.translate(-VIEW_W / 2, -VIEW_H / 2);
  }
  const state = { flight, ...world };
  if (screen === "title") drawTitle(ctx, state, clock, selected);
  else if (screen === "paused") drawPaused(ctx, state, clock);
  else if (screen === "end") drawEnd(ctx, state, clock);
  else drawWorld(ctx, state, clock);
  ctx.restore();

  audio.update(flight, screen === "flying" && !posed);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

canvas.addEventListener("pointerdown", () => {
  audio.unlock();
  if (screen === "title") launch(selected);
  else if (screen === "end") launch(selected);
});
