// All sound is synthesized: a flat-six engine hum that follows the
// throttle, wind that follows the airspeed, a chime for a threaded ring,
// a soft thud for a miss, and a two-note horn on touchdown. No audio files.
export function makeAudio() {
  let ctx = null;
  let engine = null;
  let windGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return false;
    }
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = 72;
    const sub = ctx.createOscillator();
    sub.type = "triangle";
    sub.frequency.value = 36;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.0;
    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    sub.start();
    engine = { osc, sub, filter, gain };

    const noiseLength = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < noiseLength; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 900;
    windGain = ctx.createGain();
    windGain.gain.value = 0.0;
    noise.connect(band);
    band.connect(windGain);
    windGain.connect(ctx.destination);
    noise.start();
    return true;
  }

  function tone(freq, seconds, type = "sine", volume = 0.12, when = 0) {
    if (!ensure() || muted) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === "suspended") ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      if (engine) engine.gain.gain.value = 0;
      if (windGain) windGain.gain.value = 0;
      return muted;
    },
    update(flight, flying) {
      if (!ctx || !engine) return;
      const on = flying && !muted;
      const rpm = 46 + flight.throttle * 96;
      engine.osc.frequency.value = rpm;
      engine.sub.frequency.value = rpm / 2;
      engine.filter.frequency.value = 300 + flight.throttle * 700;
      engine.gain.gain.value = on ? 0.028 + flight.throttle * 0.05 : 0;
      windGain.gain.value = on ? Math.min(0.09, flight.speedKt / 1600) : 0;
    },
    ringChime(streak) {
      const base = 660 + Math.min(8, streak) * 55;
      tone(base, 0.35, "sine", 0.14);
      tone(base * 1.5, 0.45, "sine", 0.1, 0.07);
    },
    missThud() {
      tone(140, 0.3, "triangle", 0.12);
      tone(98, 0.4, "triangle", 0.1, 0.05);
    },
    touchdown() {
      tone(392, 0.4, "triangle", 0.14);
      tone(523, 0.6, "triangle", 0.14, 0.16);
      tone(659, 0.8, "triangle", 0.12, 0.32);
    },
    crash() {
      tone(90, 0.7, "sawtooth", 0.1);
      tone(60, 0.9, "triangle", 0.14, 0.05);
    },
  };
}
