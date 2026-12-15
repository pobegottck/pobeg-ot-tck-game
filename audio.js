let audioCtx = null;
let droneOsc1 = null;
let droneOsc2 = null;
let droneGain = null;

function ensureAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
}

function setupDroneAudio() {
  ensureAudio();
  if (!audioCtx || droneOsc1) return;
  droneOsc1 = audioCtx.createOscillator();
  droneOsc2 = audioCtx.createOscillator();
  droneGain = audioCtx.createGain();

  droneOsc1.type = "sine";
  droneOsc2.type = "triangle";
  droneOsc1.frequency.value = 95;
  droneOsc2.frequency.value = 190;
  droneGain.gain.value = 0.0001;

  const lowpass = audioCtx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = 260;

  droneOsc1.connect(lowpass);
  droneOsc2.connect(lowpass);
  lowpass.connect(droneGain);
  droneGain.connect(audioCtx.destination);

  droneOsc1.start();
  droneOsc2.start();
}

function updateDroneHum(proximity01, isPlaying) {
  if (!audioCtx || !droneGain) return;
  const now = audioCtx.currentTime;
  if (proximity01 <= 0.01 || !isPlaying) {
    droneGain.gain.setTargetAtTime(0.0001, now, 0.06);
    return;
  }
  const vol = Math.min(0.11, proximity01 * proximity01 * 0.11);
  const freq = 85 + proximity01 * 80;
  droneOsc1.frequency.setTargetAtTime(freq, now, 0.05);
  droneOsc2.frequency.setTargetAtTime(freq * 2.0, now, 0.05);
  droneGain.gain.setTargetAtTime(vol, now, 0.05);
}

const VOWELS = {
  a: new Array(730, 1090, 2440),
  o: new Array(570, 840, 2410),
  u: new Array(300, 870, 2240),
  e: new Array(530, 1840, 2480),
  i: new Array(270, 2290, 3010),
  y: new Array(350, 1500, 2350)
};

function speakGruffPhrase(syllables) {
  ensureAudio();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  let cursor = now + 0.02;

  syllables.forEach((syl) => {
    const dur = syl.d || 0.16;
    const pitch = syl.p || 92;
    const vowel = VOWELS[syl.v] || VOWELS.o;

    const osc = audioCtx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(pitch, cursor);
    osc.frequency.linearRampToValueAtTime(pitch * (syl.drop ? 0.82 : 0.94), cursor + dur);

    const raspOsc = audioCtx.createOscillator();
    const raspGain = audioCtx.createGain();
    raspOsc.type = "triangle";
    raspOsc.frequency.setValueAtTime(34, cursor);
    raspGain.gain.setValueAtTime(10, cursor);
    raspOsc.connect(raspGain);
    raspGain.connect(osc.frequency);

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0.001, cursor);
    env.gain.linearRampToValueAtTime(0.28, cursor + 0.025);
    env.gain.setValueAtTime(0.25, cursor + dur - 0.03);
    env.gain.exponentialRampToValueAtTime(0.001, cursor + dur);

    const merger = audioCtx.createGain();
    merger.gain.value = 1.15;

    vowel.forEach((freq, idx) => {
      const filter = audioCtx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(freq * 0.88, cursor);
      filter.Q.setValueAtTime(idx === 0 ? 5.5 : 7.5, cursor);

      const bandGain = audioCtx.createGain();
      bandGain.gain.setValueAtTime(idx === 0 ? 1.0 : idx === 1 ? 0.65 : 0.3, cursor);

      osc.connect(filter);
      filter.connect(bandGain);
      bandGain.connect(merger);
    });

    if (syl.c) {
      const bufSize = Math.floor(audioCtx.sampleRate * 0.045);
      const noiseBuf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

      const noise = audioCtx.createBufferSource();
      noise.buffer = noiseBuf;

      const cFilter = audioCtx.createBiquadFilter();
      cFilter.type = "highpass";
      cFilter.frequency.setValueAtTime(syl.c === "s" ? 3200 : 1400, cursor);

      const cGain = audioCtx.createGain();
      cGain.gain.setValueAtTime(0.14, cursor);
      cGain.gain.exponentialRampToValueAtTime(0.001, cursor + 0.045);

      noise.connect(cFilter);
      cFilter.connect(cGain);
      cGain.connect(audioCtx.destination);
      noise.start(cursor);
    }

    merger.connect(env);
    env.connect(audioCtx.destination);

    osc.start(cursor);
    raspOsc.start(cursor);
    osc.stop(cursor + dur + 0.01);
    raspOsc.stop(cursor + dur + 0.01);

    cursor += dur + (syl.gap || 0.035);
  });
}

function voiceChaseRu() {
  speakGruffPhrase([
    { v: "o", c: "s", d: 0.22, p: 98, gap: 0.08 },
    { v: "o", c: "s", d: 0.22, p: 95, gap: 0.14 },
    { v: "o", c: "s", d: 0.14, p: 90 },
    { v: "a", d: 0.12, p: 88 },
    { v: "o", d: 0.18, p: 92, gap: 0.06 },
    { v: "o", c: "k", d: 0.14, p: 94 },
    { v: "a", d: 0.15, p: 90 },
    { v: "e", d: 0.18, p: 84, drop: true }
  ]);
}

function voiceBirdHitRu() {
  speakGruffPhrase([
    { v: "a", d: 0.14, p: 92 },
    { v: "i", d: 0.22, p: 96, gap: 0.1 },
    { v: "o", d: 0.16, p: 90, gap: 0.06 },
    { v: "a", d: 0.15, p: 92 },
    { v: "a", c: "t", d: 0.16, p: 88, gap: 0.1 },
    { v: "u", d: 0.13, p: 90 },
    { v: "e", d: 0.14, p: 88 },
    { v: "a", d: 0.14, p: 85 },
    { v: "e", d: 0.18, p: 80, drop: true }
  ]);
}

function voiceCaptureRu() {
  speakGruffPhrase([
    { v: "a", d: 0.12, p: 88 },
    { v: "o", c: "k", d: 0.13, p: 90 },
    { v: "e", d: 0.16, p: 95 },
    { v: "o", c: "t", d: 0.14, p: 86, gap: 0.14 },
    { v: "a", d: 0.12, p: 88, gap: 0.05 },
    { v: "o", d: 0.12, p: 90 },
    { v: "e", d: 0.14, p: 94 },
    { v: "e", c: "s", d: 0.13, p: 90 },
    { v: "a", c: "k", d: 0.13, p: 88, gap: 0.05 },
    { v: "y", c: "t", d: 0.14, p: 90, gap: 0.07 },
    { v: "e", d: 0.13, p: 88 },
    { v: "a", d: 0.16, p: 92, gap: 0.07 },
    { v: "o", d: 0.11, p: 86 },
    { v: "o", d: 0.14, p: 90 },
    { v: "u", d: 0.13, p: 86, gap: 0.07 },
    { v: "i", d: 0.11, p: 86 },
    { v: "o", c: "s", d: 0.12, p: 88 },
    { v: "i", d: 0.13, p: 90 },
    { v: "a", d: 0.15, p: 92, gap: 0.07 },
    { v: "e", d: 0.12, p: 88 },
    { v: "e", d: 0.12, p: 88 },
    { v: "i", c: "k", d: 0.18, p: 82, drop: true }
  ]);
}
