// ─── Parrot Card — Procedural Sound Engine (Web Audio API) ───────────────────
// All sounds are synthesized; no audio files needed.

let _ctx: AudioContext | null = null;
let _masterGain: GainNode | null = null;
let _bgGain: GainNode | null = null;
let _muted = false;
let _bgRunning = false;
let _bgNodes: AudioNode[] = [];

function ctx(): AudioContext {
  if (!_ctx) {
    _ctx = new AudioContext();
    _masterGain = _ctx.createGain();
    _masterGain.gain.value = 0.7;
    _masterGain.connect(_ctx.destination);

    _bgGain = _ctx.createGain();
    _bgGain.gain.value = 0;
    _bgGain.connect(_masterGain);
  }
  if (_ctx.state === "suspended") _ctx.resume();
  return _ctx;
}

function master(): GainNode {
  ctx();
  return _masterGain!;
}

function bgGain(): GainNode {
  ctx();
  return _bgGain!;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function noise(duration: number, gain = 0.3): void {
  if (_muted) return;
  const c = ctx();
  const bufferSize = c.sampleRate * duration;
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1);
  const src = c.createBufferSource();
  src.buffer = buffer;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
  const filter = c.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 800;
  filter.Q.value = 0.8;
  src.connect(filter);
  filter.connect(g);
  g.connect(master());
  src.start();
  src.stop(c.currentTime + duration);
}

function tone(
  freq: number,
  duration: number,
  gain = 0.3,
  type: OscillatorType = "sine",
  freqEnd?: number,
): void {
  if (_muted) return;
  const c = ctx();
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime);
  if (freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(freqEnd, c.currentTime + duration);
  }
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
  osc.connect(g);
  g.connect(master());
  osc.start();
  osc.stop(c.currentTime + duration);
}

function chord(freqs: number[], duration: number, gain = 0.2, delay = 0): void {
  freqs.forEach((f) => {
    if (_muted) return;
    const c = ctx();
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sine";
    osc.frequency.value = f;
    g.gain.setValueAtTime(0, c.currentTime + delay);
    g.gain.linearRampToValueAtTime(gain, c.currentTime + delay + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + duration);
    osc.connect(g);
    g.connect(master());
    osc.start(c.currentTime + delay);
    osc.stop(c.currentTime + delay + duration);
  });
}

// ── Sound Effects ─────────────────────────────────────────────────────────────

export function playCardPlay(): void {
  if (_muted) return;
  // Rising swoosh
  tone(180, 0.12, 0.18, "sawtooth", 480);
  tone(240, 0.18, 0.12, "sine", 640);
  noise(0.1, 0.08);
}

export function playAttack(): void {
  if (_muted) return;
  // Metallic clang + low thud
  tone(80, 0.25, 0.4, "sawtooth", 40);
  tone(320, 0.08, 0.25, "square", 160);
  noise(0.15, 0.2);
}

export function playMinionDeath(): void {
  if (_muted) return;
  // Descending pop
  tone(200, 0.3, 0.3, "sawtooth", 60);
  noise(0.2, 0.18);
}

export function playTurnStart(): void {
  if (_muted) return;
  // Two-note chime
  tone(523, 0.3, 0.22, "sine");
  tone(784, 0.4, 0.18, "sine");
  setTimeout(() => tone(1047, 0.35, 0.15, "sine"), 160);
}

export function playEnemyTurnStart(): void {
  if (_muted) return;
  tone(220, 0.3, 0.15, "sawtooth", 180);
  tone(165, 0.4, 0.12, "sine");
}

export function playDraw(): void {
  if (_muted) return;
  tone(660, 0.08, 0.12, "sine");
  tone(880, 0.1, 0.08, "sine");
}

export function playTimerUrgent(): void {
  if (_muted) return;
  tone(880, 0.06, 0.15, "square");
}

export function playHeroHit(): void {
  if (_muted) return;
  tone(60, 0.4, 0.35, "sawtooth", 30);
  noise(0.2, 0.25);
}

export function playBurnCrackle(): void {
  if (_muted) return;
  const c = ctx();
  const duration = 0.9;
  const sr = c.sampleRate;
  const bufferSize = sr * duration;
  const buffer = c.createBuffer(1, bufferSize, sr);
  const data = buffer.getChannelData(0);

  // Sparse crackle impulses + low-level hiss — mimics a fire's irregular pops
  for (let i = 0; i < bufferSize; i++) {
    const r = Math.random();
    if (r < 0.0025) {
      // Sharp pop
      data[i] = (Math.random() * 2 - 1) * 0.9;
    } else if (r < 0.06) {
      // Soft hiss
      data[i] = (Math.random() * 2 - 1) * 0.12;
    } else {
      data[i] = 0;
    }
  }

  const src = c.createBufferSource();
  src.buffer = buffer;

  // Warm lowpass to soften the harshest highs
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 3200;
  lp.Q.value = 0.5;

  // Slight low-mid boost for warmth
  const peak = c.createBiquadFilter();
  peak.type = "peaking";
  peak.frequency.value = 600;
  peak.gain.value = 6;
  peak.Q.value = 1;

  const g = c.createGain();
  g.gain.setValueAtTime(0.55, c.currentTime);
  g.gain.linearRampToValueAtTime(0.7, c.currentTime + 0.08);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);

  src.connect(lp);
  lp.connect(peak);
  peak.connect(g);
  g.connect(master());
  src.start();
  src.stop(c.currentTime + duration);

  // Accompanying low whomp for the "ignition" feel
  tone(90, 0.18, 0.22, "sawtooth", 45);
  tone(220, 0.08, 0.08, "sine", 110);
}

export function playVictory(): void {
  if (_muted) return;
  // Ascending major fanfare
  chord([261, 329, 392], 0.6, 0.18, 0);
  chord([329, 415, 523], 0.6, 0.18, 0.25);
  chord([392, 494, 587], 0.6, 0.18, 0.5);
  chord([523, 659, 784], 1.2, 0.22, 0.75);
  tone(1047, 1.0, 0.15, "sine");
}

export function playDefeat(): void {
  if (_muted) return;
  // Descending minor
  chord([392, 466, 587], 0.7, 0.18, 0);
  chord([330, 392, 494], 0.7, 0.18, 0.4);
  chord([262, 311, 392], 1.5, 0.2, 0.8);
}

export function playLifesteal(): void {
  if (_muted) return;
  tone(440, 0.2, 0.15, "sine", 660);
  tone(660, 0.25, 0.1, "sine", 880);
}

export function playTauntBlock(): void {
  if (_muted) return;
  tone(150, 0.2, 0.25, "square", 100);
  noise(0.1, 0.12);
}

// ── Background Music ──────────────────────────────────────────────────────────
// Ambient drone layered with a slow arpeggio

export function startBackgroundMusic(): void {
  if (_bgRunning || _muted) return;
  _bgRunning = true;
  const c = ctx();
  const bg = bgGain();

  // Fade in
  bg.gain.cancelScheduledValues(c.currentTime);
  bg.gain.setValueAtTime(bg.gain.value, c.currentTime);
  bg.gain.linearRampToValueAtTime(0.18, c.currentTime + 2.5);

  // Low drone oscillators
  const drones: [number, OscillatorType][] = [
    [55, "sawtooth"],
    [82.5, "sine"],
    [110, "triangle"],
  ];

  drones.forEach(([freq, type]) => {
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;

    // Gentle LFO on frequency for movement
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 0.8;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start();
    _bgNodes.push(lfo, lfoGain);

    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 400;
    filter.Q.value = 1.2;

    const g = c.createGain();
    g.gain.value = type === "sawtooth" ? 0.4 : 0.6;

    osc.connect(filter);
    filter.connect(g);
    g.connect(bg);
    osc.start();
    _bgNodes.push(osc, filter, g);
  });

  // Slow rhythmic pulse on the gain for a breathing effect
  const pulseOsc = c.createOscillator();
  pulseOsc.frequency.value = 0.12;
  const pulseGain = c.createGain();
  pulseGain.gain.value = 0.06;
  pulseOsc.connect(pulseGain);
  pulseGain.connect(bg.gain);
  pulseOsc.start();
  _bgNodes.push(pulseOsc, pulseGain);

  // Sparse high melodic arpeggio
  const arpeggioNotes = [220, 277, 330, 415, 330, 277];
  let step = 0;
  function scheduleArp() {
    if (!_bgRunning) return;
    const freq = arpeggioNotes[step % arpeggioNotes.length];
    const osc = c.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(0, c.currentTime);
    g.gain.linearRampToValueAtTime(0.07, c.currentTime + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.9);
    osc.connect(g);
    g.connect(bg);
    osc.start();
    osc.stop(c.currentTime + 0.9);
    step++;
    const tid = setTimeout(scheduleArp, 1400 + Math.random() * 600);
    _bgNodes.push({ disconnect: () => clearTimeout(tid) } as unknown as AudioNode);
  }
  setTimeout(scheduleArp, 1500);
}

export function stopBackgroundMusic(): void {
  if (!_bgRunning) return;
  _bgRunning = false;
  const c = ctx();
  const bg = bgGain();
  bg.gain.cancelScheduledValues(c.currentTime);
  bg.gain.setValueAtTime(bg.gain.value, c.currentTime);
  bg.gain.linearRampToValueAtTime(0, c.currentTime + 1.2);
  setTimeout(() => {
    _bgNodes.forEach((n) => {
      try { (n as OscillatorNode).stop?.(); } catch { /* already stopped */ }
      try { n.disconnect(); } catch { /* fine */ }
    });
    _bgNodes = [];
  }, 1300);
}

export function setMuted(muted: boolean): void {
  _muted = muted;
  if (_masterGain) {
    const c = ctx();
    _masterGain.gain.cancelScheduledValues(c.currentTime);
    _masterGain.gain.setValueAtTime(_masterGain.gain.value, c.currentTime);
    _masterGain.gain.linearRampToValueAtTime(muted ? 0 : 0.7, c.currentTime + 0.1);
  }
  if (muted && _bgRunning) stopBackgroundMusic();
  if (!muted && !_bgRunning) startBackgroundMusic();
}

export function isMuted(): boolean {
  return _muted;
}

export function resumeContext(): void {
  if (_ctx?.state === "suspended") _ctx.resume();
}
