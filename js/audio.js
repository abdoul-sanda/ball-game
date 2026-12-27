(function (global) {
  "use strict";

  const AudioCtx = global.AudioContext || global.webkitAudioContext;

  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let reverbInput = null;

  let sfxEnabled = true;
  let musicEnabled = true;
  let musicTimer = null;
  let isPlayingMusic = false;
  let stepIndex = 0;

  // Dynamic intensity driven by background/difficulty (0..1) and visual tier (0, 1, 2)
  let currentIntensity = 0;
  let currentTier = 0;
  let currentStepMs = 320;

  // Piano chord progressions in A minor (frequencies in Hz)
  // Progression: Am -> F -> C -> G
  const CHORDS = [
    { bass: 110.0, notes: [220.0, 261.63, 329.63, 440.0, 523.25, 659.25] },   // Am
    { bass: 87.31, notes: [174.61, 220.0, 261.63, 349.23, 440.0, 523.25] },  // F
    { bass: 130.81, notes: [261.63, 329.63, 392.0, 523.25, 659.25, 783.99] }, // C
    { bass: 98.0, notes: [196.0, 246.94, 293.66, 392.0, 493.88, 587.33] }    // G
  ];

  const ARP_PATTERN_CALM = [0, 1, 2, 3, 2, 1, 4, 2];
  const ARP_PATTERN_MID = [0, 2, 3, 4, 1, 3, 5, 3];
  const ARP_PATTERN_INTENSE = [0, 3, 2, 5, 1, 4, 3, 5];

  function ensureContext() {
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();

      // Master compressor + gain for clean, punchy output without clipping
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.15;

      masterGain = ctx.createGain();
      masterGain.gain.value = 0.85;

      musicGain = ctx.createGain();
      musicGain.gain.value = 0.68;

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.78;

      // Atmospheric delay-based reverb bus for the piano
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.28;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.32;
      const wetFilter = ctx.createBiquadFilter();
      wetFilter.type = "lowpass";
      wetFilter.frequency.value = 2200;
      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.28;

      reverbInput = ctx.createGain();
      reverbInput.gain.value = 1.0;

      reverbInput.connect(delay);
      delay.connect(wetFilter);
      wetFilter.connect(feedback);
      feedback.connect(delay);
      wetFilter.connect(wetGain);
      wetGain.connect(musicGain);

      musicGain.connect(compressor);
      sfxGain.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);
    }

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  /**
   * Synthesizes a warm, expressive piano note with harmonics and hammer attack.
   */
  function playPianoNote(freq, duration, velocity, sendToReverb) {
    const ac = ensureContext();
    if (!ac) return;

    const now = ac.currentTime;
    const vel = Math.max(0.05, Math.min(0.6, velocity || 0.25));

    const noteGain = ac.createGain();
    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.linearRampToValueAtTime(vel, now + 0.012);
    noteGain.gain.exponentialRampToValueAtTime(vel * 0.42, now + 0.14);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // Warm piano lowpass filter that closes gently over the note's decay
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(5500, freq * 6.5), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.6), now + duration * 0.85);

    // Fundamental + 2nd harmonic + subtle 3rd harmonic
    const osc1 = ac.createOscillator();
    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ac.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, now);
    const osc2Gain = ac.createGain();
    osc2Gain.gain.value = 0.38;

    const osc3 = ac.createOscillator();
    osc3.type = "sine";
    osc3.frequency.setValueAtTime(freq * 3, now);
    const osc3Gain = ac.createGain();
    osc3Gain.gain.value = 0.12;

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    osc3.connect(osc3Gain);
    osc3Gain.connect(filter);

    filter.connect(noteGain);
    noteGain.connect(musicGain);
    if (sendToReverb && reverbInput) {
      noteGain.connect(reverbInput);
    }

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);

    const stopAt = now + duration + 0.05;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  function playSfxTone(freq, duration, type, volume, slideTo) {
    if (!sfxEnabled) return;
    const ac = ensureContext();
    if (!ac) return;

    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();

    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.25, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(sfxGain || ac.destination);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function scheduleMusicStep() {
    if (!musicEnabled || !isPlayingMusic) return;
    const ac = ensureContext();
    if (!ac) return;
    if (ac.state === "suspended") {
      ac.resume().catch(() => {});
    }

    const chordIndex = Math.floor(stepIndex / 8) % CHORDS.length;
    const chord = CHORDS[chordIndex];
    const barStep = stepIndex % 8;

    let pattern = ARP_PATTERN_CALM;
    if (currentTier === 1) pattern = ARP_PATTERN_MID;
    if (currentTier >= 2) pattern = ARP_PATTERN_INTENSE;

    // Bass piano note on beat 0 (and beat 4 at higher intensity)
    if (barStep === 0 || (currentTier >= 1 && barStep === 4)) {
      const bassVel = 0.22 + currentIntensity * 0.1;
      playPianoNote(chord.bass, 1.35, bassVel, true);
    }

    // Main piano arpeggio / melody note
    const noteIdx = pattern[barStep];
    const freq = chord.notes[noteIdx % chord.notes.length];
    const noteDur = currentTier >= 2 ? 0.55 : 0.9;
    const noteVel = 0.18 + currentIntensity * 0.12;
    playPianoNote(freq, noteDur, noteVel, true);

    // Extra harmony octave note as intensity rises
    if (currentTier >= 1 && (barStep === 2 || barStep === 6)) {
      playPianoNote(freq * 2, 0.45, 0.09 + currentIntensity * 0.06, true);
    }

    // Subtle rhythmic pulse on high difficulty (tier 2)
    if (currentTier >= 2 && barStep % 2 === 0) {
      playPianoNote(chord.bass * 2, 0.22, 0.12, false);
    }

    stepIndex++;

    // Reschedule dynamically so tempo evolves smoothly with background speed
    const targetMs = Math.round(330 - currentIntensity * 145); // 330ms -> 185ms
    currentStepMs = targetMs;
    musicTimer = global.setTimeout(scheduleMusicStep, currentStepMs);
  }

  const Audio = {
    configure(settings) {
      sfxEnabled = settings.sfxEnabled;
      musicEnabled = settings.musicEnabled;
      if (!musicEnabled) {
        this.stopMusic();
      }
    },

    unlock() {
      ensureContext();
    },

    setIntensity(difficultyRatio, tierIndex) {
      currentIntensity = Math.max(0, Math.min(1, difficultyRatio || 0));
      currentTier = Math.max(0, tierIndex || 0);
    },

    startMusic() {
      if (!musicEnabled) return;
      ensureContext();
      if (isPlayingMusic) return;
      isPlayingMusic = true;
      scheduleMusicStep();
    },

    stopMusic() {
      isPlayingMusic = false;
      if (musicTimer !== null) {
        global.clearTimeout(musicTimer);
        musicTimer = null;
      }
    },

    playClick() {
      playSfxTone(660, 0.07, "triangle", 0.18, 480);
    },

    playStart() {
      if (!sfxEnabled) return;
      playSfxTone(392, 0.11, "triangle", 0.22, 523.25);
      global.setTimeout(() => playSfxTone(523.25, 0.13, "triangle", 0.22, 659.25), 75);
      global.setTimeout(() => playSfxTone(659.25, 0.2, "sine", 0.24, 880), 150);
    },

    playPass(comboLevel) {
      if (!sfxEnabled) return;
      const pitch = Math.min(1180, 540 + (comboLevel || 0) * 16);
      playSfxTone(pitch, 0.13, "sine", 0.22, pitch * 1.25);
    },

    playLand() {
      playSfxTone(145, 0.07, "triangle", 0.14, 90);
    },

    playGameOver() {
      if (!sfxEnabled) return;
      playSfxTone(260, 0.24, "sawtooth", 0.22, 95);
      global.setTimeout(() => playSfxTone(165, 0.34, "sawtooth", 0.2, 55), 115);
    },

    playNewRecord() {
      if (!sfxEnabled) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        global.setTimeout(() => playSfxTone(n, 0.2, "triangle", 0.24), i * 85);
      });
    }
  };

  global.BallGame = global.BallGame || {};
  global.BallGame.Audio = Audio;
})(window);
