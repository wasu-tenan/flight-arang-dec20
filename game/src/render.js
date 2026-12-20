// Chase-view renderer. Everything is drawn with canvas paths at render
// time: sky, sea, 64 islands, 17 boats, clouds, birds, rings, the runway,
// the Kestrel-9 in frame, and a lit panel of 9 instruments. No images.
import { PILOT, AIRCRAFT, SORTIES, PLACES, DENSITY_LINE, PALETTES } from "./config.js";
import { altitudeFt, verticalFpm, nextRing, gradeLetter } from "./flight.js";
import { destinationField, originField } from "./world.js";

export const VIEW_W = 1280;
export const VIEW_H = 720;
const HORIZON = 330;

function projector(flight) {
  const camX = flight.x * 0.84;
  const camY = flight.y + 30;
  const camZ = flight.z - 105;
  const focal = 760;
  return (x, y, z) => {
    const dz = z - camZ;
    if (dz < 6) return null;
    const scale = focal / dz;
    return {
      sx: VIEW_W / 2 + (x - camX) * scale,
      sy: HORIZON - (y - camY) * scale + flight.pitch * 90,
      scale,
      dz,
    };
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, palette, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON + 140);
  grad.addColorStop(0, palette.skyTop);
  grad.addColorStop(0.55, palette.skyMid);
  grad.addColorStop(1, palette.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(-260, -260, VIEW_W + 520, HORIZON + 420);
  // Sun with a soft halo, low over the route.
  const sunX = VIEW_W * 0.68;
  const sunY = 150;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, palette.sun);
  halo.addColorStop(0.25, palette.skyLow + "cc");
  halo.addColorStop(1, "transparent");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = palette.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  // Far volcano silhouettes named on the chart.
  ctx.fillStyle = palette.landFar;
  ctx.globalAlpha = 0.55;
  const peaks = [[90, 150, 420], [430, 105, 520], [900, 135, 460], [1210, 95, 380]];
  for (const [px, ph, pw] of peaks) {
    ctx.beginPath();
    ctx.moveTo(px - pw / 2, HORIZON + 6);
    ctx.lineTo(px - pw * 0.12, HORIZON - ph);
    ctx.lineTo(px + pw * 0.1, HORIZON - ph * 0.92);
    ctx.lineTo(px + pw / 2, HORIZON + 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  void time;
}

function drawSea(ctx, palette, flight) {
  const grad = ctx.createLinearGradient(0, HORIZON, 0, VIEW_H);
  grad.addColorStop(0, palette.sea);
  grad.addColorStop(1, palette.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(-260, HORIZON, VIEW_W + 520, VIEW_H - HORIZON + 260);
  // Sun glitter: short bright dashes that stream toward the pilot.
  ctx.strokeStyle = "rgba(255,240,200,0.5)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 70; i++) {
    const row = ((i * 97 + flight.z * 0.9) % 340);
    const y = HORIZON + 12 + row;
    const spread = 60 + row * 2.6;
    const x = VIEW_W * 0.68 + Math.sin(i * 12.9898) * spread;
    const len = 8 + row * 0.12;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.lineTo(x + len / 2, y);
    ctx.stroke();
  }
}

function drawIslands(ctx, palette, flight, islands, project) {
  const visible = islands
    .filter((isl) => isl.z + isl.rz > flight.z - 200 && isl.z - isl.rz < flight.z + 6500)
    .sort((a, b) => b.z - a.z);
  for (const isl of visible) {
    const centre = project(isl.x, 0, isl.z);
    if (!centre) continue;
    const w = isl.rx * 2 * centre.scale;
    if (w < 6) continue;
    const peakY = centre.sy - isl.h * centre.scale;
    const baseY = centre.sy + isl.rz * centre.scale * 0.32;
    // Sandy rim, then green mound with a lit and a shaded face.
    ctx.fillStyle = "#e6cf9a";
    ctx.beginPath();
    ctx.ellipse(centre.sx, baseY, w * 0.56, Math.max(3, w * 0.075), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isl.tone > 0.5 ? palette.land : palette.landFar;
    ctx.beginPath();
    ctx.moveTo(centre.sx - w / 2, baseY);
    ctx.quadraticCurveTo(centre.sx - w * 0.18, peakY, centre.sx, peakY);
    ctx.quadraticCurveTo(centre.sx + w * 0.3, peakY + (baseY - peakY) * 0.25, centre.sx + w / 2, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath();
    ctx.moveTo(centre.sx, peakY);
    ctx.quadraticCurveTo(centre.sx + w * 0.3, peakY + (baseY - peakY) * 0.25, centre.sx + w / 2, baseY);
    ctx.lineTo(centre.sx, baseY);
    ctx.closePath();
    ctx.fill();
    // Palm crowns on near islands.
    if (centre.dz < 2600 && w > 90) {
      ctx.strokeStyle = "#1e5a30";
      ctx.lineWidth = Math.max(1.5, centre.scale * 2.2);
      for (let p = 0; p < isl.palms; p++) {
        const px = centre.sx + Math.sin(p * 2.39 + isl.x) * w * 0.34;
        const py = baseY - (baseY - peakY) * (0.25 + 0.5 * Math.abs(Math.cos(p * 1.7)));
        const s = Math.max(4, centre.scale * 16);
        for (let frond = -2; frond <= 2; frond++) {
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px + frond * s * 0.5, py - s * 0.7, px + frond * s * 0.85, py - s * 0.15);
          ctx.stroke();
        }
      }
    }
  }
}

function drawBoats(ctx, flight, boats, project) {
  for (const boat of boats) {
    if (boat.z < flight.z - 100 || boat.z > flight.z + 5200) continue;
    const p = project(boat.x, 0, boat.z);
    if (!p || p.scale < 0.012) continue;
    const s = p.scale * 46;
    ctx.fillStyle = boat.hull;
    ctx.beginPath();
    ctx.moveTo(p.sx - s, p.sy);
    ctx.lineTo(p.sx + s, p.sy);
    ctx.lineTo(p.sx + s * 0.66, p.sy + s * 0.34);
    ctx.lineTo(p.sx - s * 0.66, p.sy + s * 0.34);
    ctx.closePath();
    ctx.fill();
    if (boat.sail) {
      ctx.fillStyle = "rgba(255,250,238,0.95)";
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy - s * 2.1);
      ctx.lineTo(p.sx, p.sy);
      ctx.lineTo(p.sx + s * 0.95, p.sy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(232,120,80,0.9)";
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy - s * 1.8);
      ctx.lineTo(p.sx, p.sy);
      ctx.lineTo(p.sx - s * 0.7, p.sy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.sx - s * 1.7, p.sy + s * 0.42);
    ctx.lineTo(p.sx + s * 1.7, p.sy + s * 0.42);
    ctx.stroke();
  }
}

function drawClouds(ctx, palette, flight, clouds, project) {
  const visible = clouds
    .filter((c) => c.z > flight.z + 900 && c.z < flight.z + 7000)
    .sort((a, b) => b.z - a.z);
  for (const cloud of visible) {
    const p = project(cloud.x, cloud.y, cloud.z);
    if (!p) continue;
    const r = cloud.r * p.scale;
    if (r < 4) continue;
    ctx.fillStyle = palette.cloud;
    ctx.globalAlpha = 0.62;
    for (let i = 0; i < cloud.puffs; i++) {
      const px = p.sx + (i - cloud.puffs / 2) * r * 0.52;
      const py = p.sy + Math.sin(i * 2.1 + cloud.shade * 9) * r * 0.14;
      ctx.beginPath();
      ctx.ellipse(px, py, r * (0.52 - Math.abs(i - cloud.puffs / 2) * 0.05), r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawBirds(ctx, flight, birds, project, time) {
  ctx.strokeStyle = "rgba(30,40,55,0.85)";
  ctx.lineWidth = 2;
  for (const bird of birds) {
    if (bird.z < flight.z || bird.z > flight.z + 3200) continue;
    const p = project(bird.x + Math.sin(time * 0.7 + bird.phase) * 40, bird.y, bird.z);
    if (!p) continue;
    const s = Math.max(3, p.scale * 26);
    const flap = Math.sin(time * 9 + bird.phase) * s * 0.55;
    ctx.beginPath();
    ctx.moveTo(p.sx - s, p.sy + flap);
    ctx.quadraticCurveTo(p.sx, p.sy - s * 0.3, p.sx + s, p.sy + flap);
    ctx.stroke();
  }
}

function drawPlaceLabels(ctx, flight, project) {
  ctx.font = "600 15px Georgia, serif";
  ctx.textAlign = "center";
  for (const place of PLACES) {
    const dz = place.z - flight.z;
    if (dz < 250 || dz > 3400) continue;
    const p = project(place.x, Math.min(320, place.peakFt * 0.09), place.z);
    if (!p) continue;
    const alpha = dz > 2600 ? (3400 - dz) / 800 : 1;
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha)) * 0.92;
    const label = `${place.name} · ${place.peakFt.toLocaleString("en-US")} ft`;
    const w = ctx.measureText(label).width + 18;
    ctx.fillStyle = "rgba(16,32,44,0.55)";
    roundRect(ctx, p.sx - w / 2, p.sy - 30, w, 24, 12);
    ctx.fill();
    ctx.fillStyle = "#ffeec9";
    ctx.fillText(label, p.sx, p.sy - 13);
    ctx.strokeStyle = "rgba(255,238,201,0.6)";
    ctx.beginPath();
    ctx.moveTo(p.sx, p.sy - 6);
    ctx.lineTo(p.sx, p.sy + 12);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawRunway(ctx, flight, project) {
  const endZ = flight.routeEnd;
  if (endZ - flight.z > 7200) return;
  const near = project(0, 0, endZ - 900);
  const far = project(0, 0, endZ + 500);
  if (!near || !far) return;
  const nearHalf = 44 * near.scale;
  const farHalf = 44 * far.scale;
  // Island apron under the strip, sand rim first.
  ctx.fillStyle = "#e6cf9a";
  ctx.beginPath();
  ctx.ellipse(near.sx, near.sy + 22 * near.scale, nearHalf * 5.2, Math.max(9, 66 * near.scale), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4a8a52";
  ctx.beginPath();
  ctx.ellipse(near.sx, near.sy + 18 * near.scale, nearHalf * 4.6, Math.max(8, 58 * near.scale), 0, 0, Math.PI * 2);
  ctx.fill();
  // Strip, threshold piano keys, centreline dashes, edge lights.
  ctx.fillStyle = "#3c4148";
  ctx.beginPath();
  ctx.moveTo(near.sx - nearHalf, near.sy);
  ctx.lineTo(near.sx + nearHalf, near.sy);
  ctx.lineTo(far.sx + farHalf, far.sy);
  ctx.lineTo(far.sx - farHalf, far.sy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f4f1e4";
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const x = near.sx + i * nearHalf * 0.24;
    ctx.fillRect(x - nearHalf * 0.07, near.sy - 3, nearHalf * 0.14, Math.max(3, 26 * near.scale));
  }
  for (let i = 0; i < 9; i++) {
    const t = i / 9;
    const z = endZ - 820 + t * 1240;
    const p = project(0, 0, z);
    if (!p) continue;
    ctx.fillRect(p.sx - 2.4 * p.scale * 8, p.sy, Math.max(2, 38 * p.scale), Math.max(2, 70 * p.scale));
  }
  for (let i = 0; i < 12; i++) {
    const z = endZ - 900 + i * 128;
    for (const side of [-1, 1]) {
      const p = project(side * 34, 3, z);
      if (!p) continue;
      ctx.fillStyle = i % 2 ? "#ffd76a" : "#7ae8c8";
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, Math.max(1.6, 5 * p.scale), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const dest = destinationField(flight.sortie);
  const label = project(0, 90, endZ - 500);
  if (label && endZ - flight.z < 4200) {
    ctx.font = "700 19px Georgia, serif";
    ctx.textAlign = "center";
    const text = `${dest.name} (${dest.code}) · ${dest.runwayM} m ${dest.surface} · elev ${dest.elevFt} ft`;
    const w = ctx.measureText(text).width + 26;
    ctx.fillStyle = "rgba(16,32,44,0.62)";
    roundRect(ctx, label.sx - w / 2, label.sy - 34, w, 30, 15);
    ctx.fill();
    ctx.fillStyle = "#d8ffe9";
    ctx.fillText(text, label.sx, label.sy - 13);
  }
}

function drawRings(ctx, flight, project, time) {
  const sorted = [...flight.rings].sort((a, b) => b.z - a.z);
  for (const ring of sorted) {
    if (ring.z < flight.z - 60 || ring.z > flight.z + 6800) continue;
    const p = project(ring.x, ring.y, ring.z);
    if (!p) continue;
    const r = ring.radius * p.scale;
    if (r < 3) continue;
    const isNext = ring.state === "next";
    const colour =
      ring.state === "threaded" ? "#57e389" :
      ring.state === "missed" ? "rgba(200,90,80,0.55)" :
      isNext ? "#ffd76a" : "rgba(110,225,220,0.8)";
    if (isNext) {
      const pulse = 1 + Math.sin(time * 4.2) * 0.045;
      const glow = ctx.createRadialGradient(p.sx, p.sy, r * 0.6, p.sx, p.sy, r * 1.7);
      glow.addColorStop(0, "rgba(255,215,106,0.28)");
      glow.addColorStop(1, "transparent");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, r * 1.7 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(2.5, r * 0.09);
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, r, r * 0.94, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = Math.max(1, r * 0.028);
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, r * 0.93, r * 0.87, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Four pennants on the next ring, and its number at the top.
    if (isNext && r > 26) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + time * 0.6;
        const px = p.sx + Math.cos(a) * r;
        const py = p.sy + Math.sin(a) * r * 0.94;
        ctx.fillStyle = i % 2 ? "#e85a4a" : "#ffd76a";
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + 20, py + 6);
        ctx.lineTo(px, py + 13);
        ctx.closePath();
        ctx.fill();
      }
      ctx.font = "800 22px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff3cf";
      ctx.strokeStyle = "rgba(60,40,0,0.7)";
      ctx.lineWidth = 4;
      const text = `RING ${ring.index} · ${ring.place}`;
      ctx.strokeText(text, p.sx, p.sy - r - 16);
      ctx.fillText(text, p.sx, p.sy - r - 16);
    }
  }
}

function drawAircraft(ctx, flight, time) {
  const cx = VIEW_W / 2;
  const cy = 512 + Math.sin(time * 2.1) * 3 - flight.pitch * 26;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(flight.bank * 0.82);
  // Shadow of the wing on the water is drawn in the world pass; here the
  // Kestrel-9 herself: cream fuselage, coral wings, teal tail, lit cabin.
  const wing = ctx.createLinearGradient(-224, 0, 224, 0);
  wing.addColorStop(0, "#c84a3a");
  wing.addColorStop(0.5, "#e87a5a");
  wing.addColorStop(1, "#c84a3a");
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-224, 30);
  ctx.quadraticCurveTo(-130, -8, -34, -12);
  ctx.lineTo(34, -12);
  ctx.quadraticCurveTo(130, -8, 224, 30);
  ctx.quadraticCurveTo(130, 28, 40, 26);
  ctx.lineTo(-40, 26);
  ctx.quadraticCurveTo(-130, 28, -224, 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fff3e0";
  ctx.fillRect(-224, 27, 448, 5);
  // Tailplane and fin.
  ctx.fillStyle = "#1d6a72";
  ctx.beginPath();
  ctx.moveTo(-96, 84);
  ctx.quadraticCurveTo(0, 66, 96, 84);
  ctx.quadraticCurveTo(0, 96, -96, 84);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-9, 92);
  ctx.lineTo(0, 18);
  ctx.lineTo(13, 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffd76a";
  ctx.font = "800 17px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("9", 1, 66);
  // Fuselage tapering to the nose, away from the camera.
  const body = ctx.createLinearGradient(0, -70, 0, 96);
  body.addColorStop(0, "#fff8ea");
  body.addColorStop(0.6, "#f2e2c4");
  body.addColorStop(1, "#d8bd8e");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -86);
  ctx.quadraticCurveTo(30, -40, 34, 18);
  ctx.quadraticCurveTo(30, 78, 12, 96);
  ctx.lineTo(-12, 96);
  ctx.quadraticCurveTo(-30, 78, -34, 18);
  ctx.quadraticCurveTo(-30, -40, 0, -86);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#c84a3a";
  ctx.fillRect(-33, 34, 66, 9);
  // Cabin glass with Sinta's silhouette and a lit instrument glow.
  const glass = ctx.createLinearGradient(0, -52, 0, 14);
  glass.addColorStop(0, "#bfe8f2");
  glass.addColorStop(1, "#2a5a72");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(0, -20, 25, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,190,90,0.85)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 19, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#40281c";
  ctx.beginPath();
  ctx.arc(0, -26, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e8b48a";
  ctx.beginPath();
  ctx.arc(0, -22, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8a2f22";
  ctx.beginPath();
  ctx.arc(0, -30, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  // Propeller disc at the nose.
  ctx.strokeStyle = "rgba(240,248,255,0.5)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, -88, 62, 13, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#333";
  ctx.beginPath();
  ctx.arc(0, -88, 7, 0, Math.PI * 2);
  ctx.fill();
  // Gear legs when down, nav lights always.
  if (flight.gearDown) {
    ctx.strokeStyle = "#2c2c30";
    ctx.lineWidth = 6;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 26, 42);
      ctx.lineTo(side * 40, 82);
      ctx.stroke();
      ctx.fillStyle = "#1c1c20";
      ctx.beginPath();
      ctx.ellipse(side * 42, 88, 10, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const blink = Math.sin(time * 5) > 0.4;
  ctx.fillStyle = "#ff4a3a";
  ctx.beginPath(); ctx.arc(-224, 29, blink ? 6 : 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#3ae87a";
  ctx.beginPath(); ctx.arc(224, 29, blink ? 6 : 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function gauge(ctx, x, y, r, label, value, fraction, colour = "#ffd76a") {
  ctx.fillStyle = "#141c26";
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8a97a5";
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i % 5 === 0 ? "#ffeec9" : "#5a6a78";
    ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7));
    ctx.lineTo(x + Math.cos(a) * (r - 13), y + Math.sin(a) * (r - 13));
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * (r - 12), y + Math.sin(a) * (r - 12));
  ctx.stroke();
  ctx.fillStyle = "#ffeec9";
  ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  ctx.font = "700 12px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#cfe3ee";
  ctx.fillText(value, x, y + r - 14);
  ctx.font = "600 10px Georgia, serif";
  ctx.fillStyle = "#8fb4c4";
  ctx.fillText(label.toUpperCase(), x, y + r + 13);
}

function drawPanel(ctx, flight) {
  const y0 = 596;
  const grad = ctx.createLinearGradient(0, y0, 0, VIEW_H);
  grad.addColorStop(0, "#26313e");
  grad.addColorStop(1, "#10161f");
  ctx.fillStyle = grad;
  ctx.fillRect(0, y0, VIEW_W, VIEW_H - y0);
  ctx.fillStyle = "#c84a3a";
  ctx.fillRect(0, y0, VIEW_W, 4);
  const cy = y0 + 56;
  const xs = [86, 216, 346, 470, 596, 722, 842, 956, 1076];
  gauge(ctx, xs[0], cy, 46, "airspeed kt", String(Math.round(flight.speedKt)), flight.speedKt / 180,
    flight.speedKt < 46 ? "#ff6a5a" : "#ffd76a");
  // Attitude ball.
  ctx.save();
  ctx.beginPath(); ctx.arc(xs[1], cy, 46, 0, Math.PI * 2); ctx.clip();
  ctx.translate(xs[1], cy);
  ctx.rotate(-flight.bank);
  ctx.fillStyle = "#3a7bd5";
  ctx.fillRect(-60, -60 + flight.pitch * 60, 120, 60);
  ctx.fillStyle = "#7a5230";
  ctx.fillRect(-60, flight.pitch * 60, 120, 60);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-60, flight.pitch * 60); ctx.lineTo(60, flight.pitch * 60); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = "#8a97a5"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(xs[1], cy, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(xs[1] - 30, cy); ctx.lineTo(xs[1] - 10, cy);
  ctx.lineTo(xs[1], cy + 7); ctx.lineTo(xs[1] + 10, cy); ctx.lineTo(xs[1] + 30, cy);
  ctx.stroke();
  ctx.font = "600 10px Georgia, serif"; ctx.textAlign = "center"; ctx.fillStyle = "#8fb4c4";
  ctx.fillText("ATTITUDE", xs[1], cy + 59);
  gauge(ctx, xs[2], cy, 46, "altitude ft", altitudeFt(flight).toLocaleString("en-US"), (flight.y * 3.28084) / 10000);
  gauge(ctx, xs[3], cy, 46, "turn", `${Math.round(flight.bank * 57)}°`, 0.5 + flight.bank / 2);
  gauge(ctx, xs[4], cy, 46, "heading", `${String(Math.round(flight.heading)).padStart(3, "0")}°`, flight.heading / 360, "#7ae8c8");
  const fpm = verticalFpm(flight);
  gauge(ctx, xs[5], cy, 46, "vert ft/min", String(fpm), 0.5 + fpm / 4000, fpm < -900 ? "#ff6a5a" : "#ffd76a");
  gauge(ctx, xs[6], cy, 46, "throttle", `${Math.round(flight.throttle * 100)}%`, flight.throttle, "#ff9a5a");
  gauge(ctx, xs[7], cy, 46, "fuel litres", String(Math.round(flight.fuel)), flight.fuel / 142,
    flight.fuel < 25 ? "#ff6a5a" : "#7ae8c8");
  gauge(ctx, xs[8], cy, 46, "rings", `${flight.threaded}/${flight.sortie.rings}`,
    flight.threaded / flight.sortie.rings, "#57e389");
  // Placard at the right end of the panel.
  ctx.font = "700 13.5px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffeec9";
  ctx.fillText(`${PILOT.callsign} · Kestrel-9`, 1142, cy - 22);
  ctx.font = "600 12px Georgia, serif";
  ctx.fillStyle = "#9fc4d4";
  ctx.fillText(`flaps ${flight.flaps} · gear ${flight.gearDown ? "down" : "up"}`, 1142, cy + 2);
  ctx.fillText(`wind ${flight.windKt} kt · 210 hp`, 1142, cy + 22);
}

function drawHud(ctx, flight, time) {
  ctx.fillStyle = "rgba(12,24,36,0.66)";
  roundRect(ctx, 18, 16, 1244, 58, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,215,106,0.55)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.textAlign = "left";
  ctx.font = "800 24px Georgia, serif";
  ctx.fillStyle = "#fff3cf";
  ctx.fillText(`Sinta Larasati & the ${flight.sortie.rings} Rings`, 38, 44);
  ctx.font = "600 15px Georgia, serif";
  ctx.fillStyle = "#bfe3ee";
  const origin = originField(flight.sortie);
  const dest = destinationField(flight.sortie);
  ctx.fillText(
    `${flight.sortie.name} · ${origin.code} → ${dest.code} · cargo: ${flight.sortie.cargo}`,
    38, 66,
  );
  ctx.textAlign = "right";
  ctx.font = "800 24px Georgia, serif";
  ctx.fillStyle = "#ffd76a";
  const mins = Math.floor(flight.time / 60);
  const secs = Math.floor(flight.time % 60);
  ctx.fillText(
    `ALT ${altitudeFt(flight).toLocaleString("en-US")} ft · ${Math.round(flight.speedKt)} kt · HDG ${String(Math.round(flight.heading)).padStart(3, "0")}°`,
    1242, 44,
  );
  ctx.font = "600 15px Georgia, serif";
  ctx.fillStyle = "#bfe3ee";
  ctx.fillText(
    `score ${flight.score.toLocaleString("en-US")} · rings ${flight.threaded}/${flight.sortie.rings} · streak x${flight.streak} · ${mins}:${String(secs).padStart(2, "0")} / par ${Math.floor(flight.sortie.parSec / 60)}:${String(flight.sortie.parSec % 60).padStart(2, "0")}`,
    1242, 66,
  );
  // Next-ring arrow at the top centre.
  const ring = nextRing(flight);
  if (ring) {
    const dx = ring.x - flight.x;
    const dy = ring.y - flight.y;
    const dist = Math.max(0, Math.round(ring.z - flight.z));
    ctx.save();
    ctx.translate(VIEW_W / 2, 104);
    ctx.rotate(Math.atan2(-dy, dx) * 0.55);
    ctx.fillStyle = "#ffd76a";
    ctx.beginPath();
    ctx.moveTo(26, 0); ctx.lineTo(-14, -11); ctx.lineTo(-6, 0); ctx.lineTo(-14, 11);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.font = "700 16px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff3cf";
    ctx.strokeStyle = "rgba(40,26,0,0.75)";
    ctx.lineWidth = 4;
    const text = `ring ${ring.index} · ${ring.place} · ${dist} m`;
    ctx.strokeText(text, VIEW_W / 2, 140);
    ctx.fillText(text, VIEW_W / 2, 140);
  } else if (flight.phase === "flying") {
    ctx.font = "800 19px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#d8ffe9";
    ctx.strokeStyle = "rgba(10,40,30,0.8)";
    ctx.lineWidth = 4;
    const text = `FINAL APPROACH · ${dest.name} · slow below 92 kt, centre the strip, flare`;
    ctx.strokeText(text, VIEW_W / 2, 116);
    ctx.fillText(text, VIEW_W / 2, 116);
  }
  if (flight.message && time < flight.messageUntil) {
    ctx.font = "700 21px Georgia, serif";
    ctx.textAlign = "center";
    const w = ctx.measureText(flight.message).width + 44;
    ctx.fillStyle = "rgba(12,24,36,0.72)";
    roundRect(ctx, VIEW_W / 2 - w / 2, 150, w, 40, 20);
    ctx.fill();
    ctx.fillStyle = "#ffeec9";
    ctx.fillText(flight.message, VIEW_W / 2, 177);
  }
  // Footer density line above the panel.
  ctx.font = "600 14px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,243,207,0.92)";
  ctx.strokeStyle = "rgba(20,30,40,0.8)";
  ctx.lineWidth = 3.5;
  ctx.strokeText(DENSITY_LINE, VIEW_W / 2, 586);
  ctx.fillText(DENSITY_LINE, VIEW_W / 2, 586);
}

function drawMinimap(ctx, flight) {
  const x0 = 1092, y0 = 92, w = 170, h = 330;
  ctx.fillStyle = "rgba(12,30,44,0.68)";
  roundRect(ctx, x0, y0, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,215,106,0.5)";
  ctx.stroke();
  ctx.font = "700 13px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffeec9";
  ctx.fillText("MAIL CHART", x0 + w / 2, y0 + 22);
  const mapZ = (z) => y0 + h - 26 - (z / flight.routeEnd) * (h - 64);
  const mapX = (x) => x0 + w / 2 + (x / 2400) * (w / 2 - 14);
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(mapX(0), mapZ(0));
  ctx.lineTo(mapX(0), mapZ(flight.routeEnd));
  ctx.stroke();
  ctx.setLineDash([]);
  for (const ring of flight.rings) {
    ctx.fillStyle =
      ring.state === "threaded" ? "#57e389" :
      ring.state === "missed" ? "#c85a4a" :
      ring.state === "next" ? "#ffd76a" : "#6ee1dc";
    ctx.beginPath();
    ctx.arc(mapX(ring.x), mapZ(ring.z), ring.state === "next" ? 5 : 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Runway tick and the Kestrel herself.
  ctx.fillStyle = "#f4f1e4";
  ctx.fillRect(mapX(0) - 14, mapZ(flight.routeEnd) - 3, 28, 6);
  ctx.save();
  ctx.translate(mapX(flight.x), mapZ(flight.z));
  ctx.rotate(flight.bank * 0.8);
  ctx.fillStyle = "#ff8a6a";
  ctx.beginPath();
  ctx.moveTo(0, -11); ctx.lineTo(8, 8); ctx.lineTo(0, 3); ctx.lineTo(-8, 8);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.font = "600 11px Georgia, serif";
  ctx.fillStyle = "#9fc4d4";
  ctx.fillText(`${originField(flight.sortie).code} → ${destinationField(flight.sortie).code}`, x0 + w / 2, y0 + h - 8);
}

export function drawWorld(ctx, state, time, bare = false) {
  const { flight, islands, boats, clouds, birds } = state;
  const palette = PALETTES[flight.sortie.hour] || PALETTES.dawn;
  const project = projector(flight);
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.rotate(-flight.bank * 0.42);
  ctx.translate(-VIEW_W / 2, -VIEW_H / 2);
  drawSky(ctx, palette, time);
  drawSea(ctx, palette, flight);
  drawIslands(ctx, palette, flight, islands, project);
  drawBoats(ctx, flight, boats, project);
  drawRunway(ctx, flight, project);
  drawPlaceLabels(ctx, flight, project);
  drawRings(ctx, flight, project, time);
  drawBirds(ctx, flight, birds, project, time);
  drawClouds(ctx, palette, flight, clouds, project);
  ctx.restore();
  drawAircraft(ctx, flight, time);
  if (!bare) {
    drawHud(ctx, flight, time);
    drawMinimap(ctx, flight);
  }
  drawPanel(ctx, flight);
}

export function drawTitle(ctx, state, time, selected) {
  drawWorld(ctx, state, time, true);
  ctx.fillStyle = "rgba(10,20,34,0.58)";
  ctx.fillRect(0, 0, VIEW_W, 596);
  ctx.textAlign = "center";
  ctx.font = "900 58px Georgia, serif";
  ctx.fillStyle = "#fff3cf";
  ctx.strokeStyle = "rgba(60,32,8,0.85)";
  ctx.lineWidth = 7;
  ctx.strokeText("Sinta Larasati & the 24 Rings", VIEW_W / 2, 128);
  ctx.fillText("Sinta Larasati & the 24 Rings", VIEW_W / 2, 128);
  ctx.font = "700 25px Georgia, serif";
  ctx.fillStyle = "#ffd76a";
  ctx.fillText("of Teluk Arang — archipelago mail pilot", VIEW_W / 2, 166);
  ctx.font = "600 19px Georgia, serif";
  ctx.fillStyle = "#d8eef6";
  ctx.fillText(DENSITY_LINE, VIEW_W / 2, 200);
  ctx.fillText(
    `${PILOT.name} (${PILOT.callsign}, ${PILOT.licence}) flies the ${AIRCRAFT.name}, ${AIRCRAFT.engine}`,
    VIEW_W / 2, 228,
  );
  // Six sortie cards.
  SORTIES.forEach((sortie, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 92 + col * 378;
    const y = 256 + row * 128;
    const active = i === selected;
    ctx.fillStyle = active ? "rgba(255,215,106,0.92)" : "rgba(16,34,50,0.82)";
    roundRect(ctx, x, y, 356, 112, 16);
    ctx.fill();
    ctx.strokeStyle = active ? "#fff3cf" : "rgba(255,215,106,0.45)";
    ctx.lineWidth = active ? 3.4 : 1.6;
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.font = "800 20px Georgia, serif";
    ctx.fillStyle = active ? "#40260a" : "#ffeec9";
    ctx.fillText(`${sortie.id}. ${sortie.name}`, x + 18, y + 32);
    ctx.font = "600 15.5px Georgia, serif";
    ctx.fillStyle = active ? "#5a3a14" : "#bfe3ee";
    ctx.fillText(
      `${sortie.from} → ${sortie.to} · ${sortie.rings} rings · wind ${sortie.windKt} kt · par ${Math.floor(sortie.parSec / 60)}:${String(sortie.parSec % 60).padStart(2, "0")}`,
      x + 18, y + 58,
    );
    ctx.fillText(`cargo: ${sortie.cargo}`, x + 18, y + 82);
    ctx.fillText(`press ${sortie.id}`, x + 18, y + 102);
  });
  ctx.textAlign = "center";
  ctx.font = "800 24px Georgia, serif";
  ctx.fillStyle = "#fff3cf";
  ctx.fillText("ENTER — take off      ←→↑↓ / WASD / mouse — fly      SHIFT/CTRL — throttle", VIEW_W / 2, 540);
  ctx.font = "600 18px Georgia, serif";
  ctx.fillStyle = "#bfe3ee";
  ctx.fillText("V flaps · G gear · C camera · P pause · M mute · thread the gold ring, then land on the strip", VIEW_W / 2, 570);
}

export function drawEnd(ctx, state, time) {
  drawWorld(ctx, state, time, true);
  const { flight } = state;
  ctx.fillStyle = "rgba(10,20,34,0.62)";
  ctx.fillRect(0, 0, VIEW_W, 596);
  ctx.textAlign = "center";
  const title =
    flight.phase === "landed" ? "Mail delivered" :
    flight.phase === "crashed" ? "Down in the archipelago" : "Sortie over";
  ctx.font = "900 62px Georgia, serif";
  ctx.fillStyle = "#fff3cf";
  ctx.strokeStyle = "rgba(60,32,8,0.85)";
  ctx.lineWidth = 7;
  ctx.strokeText(title, VIEW_W / 2, 170);
  ctx.fillText(title, VIEW_W / 2, 170);
  ctx.font = "700 24px Georgia, serif";
  ctx.fillStyle = "#ffd76a";
  ctx.fillText(flight.landingGrade, VIEW_W / 2, 214);
  const dest = destinationField(flight.sortie);
  const lines = [
    `${flight.sortie.name} · ${originField(flight.sortie).name} → ${dest.name}`,
    `rings threaded ${flight.threaded} of ${flight.sortie.rings} · missed ${flight.missed} · best streak x${flight.bestStreak}`,
    `time ${Math.floor(flight.time / 60)}:${String(Math.floor(flight.time % 60)).padStart(2, "0")} against par ${Math.floor(flight.sortie.parSec / 60)}:${String(flight.sortie.parSec % 60).padStart(2, "0")} · fuel left ${Math.round(flight.fuel)} of ${AIRCRAFT.fuelLitres} litres`,
    `score ${flight.score.toLocaleString("en-US")} · grade ${gradeLetter(flight)} · ${PILOT.name}, ${PILOT.callsign}`,
    DENSITY_LINE,
  ];
  ctx.font = "600 21px Georgia, serif";
  ctx.fillStyle = "#d8eef6";
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 272 + i * 38));
  ctx.font = "800 25px Georgia, serif";
  ctx.fillStyle = "#fff3cf";
  ctx.fillText("ENTER — fly it again      T — title & the 6 sorties", VIEW_W / 2, 520);
}

export function drawPaused(ctx, state, time) {
  drawWorld(ctx, state, time, true);
  ctx.fillStyle = "rgba(10,20,34,0.55)";
  ctx.fillRect(0, 0, VIEW_W, 596);
  ctx.textAlign = "center";
  ctx.font = "900 54px Georgia, serif";
  ctx.fillStyle = "#fff3cf";
  ctx.fillText("Holding over Teluk Arang", VIEW_W / 2, 300);
  ctx.font = "700 23px Georgia, serif";
  ctx.fillStyle = "#bfe3ee";
  ctx.fillText("P — resume · ←→↑↓/WASD/mouse fly · SHIFT/CTRL throttle · V flaps · G gear", VIEW_W / 2, 348);
}
