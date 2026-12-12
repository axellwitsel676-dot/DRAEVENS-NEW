class DraevenSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientNodes: AudioNode[] = [];
  private chargeOsc: OscillatorNode | null = null;
  private chargeGain: GainNode | null = null;
  private enabled = true;
  private ambientRunning = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.65 : 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended' && this.enabled) {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public unlock() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (ctx && !this.ambientRunning) {
      this.startAmbient();
    }
  }

  public setEnabled(next: boolean) {
    this.enabled = next;
    if (!this.ctx || !this.masterGain) {
      if (next) {
        this.unlock();
      }
      return;
    }
    const now = this.ctx.currentTime;
    if (next) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.65, now, 0.08);
      if (!this.ambientRunning) {
        this.startAmbient();
      }
    } else {
      this.stopCharge();
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.05);
    }
  }

  public isEnabled() {
    return this.enabled;
  }

  public startAmbient() {
    if (!this.enabled || this.ambientRunning) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    try {
      const ambGain = ctx.createGain();
      ambGain.gain.value = 0.08;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      filter.Q.value = 1.2;

      // Deep D2 + A2 obsidian drone
      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = 73.42; // D2

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 110.0; // A2

      const osc2Gain = ctx.createGain();
      osc2Gain.gain.value = 0.28;

      // Slow LFO breathing on filter
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 110;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      osc1.connect(filter);
      osc2.connect(osc2Gain);
      osc2Gain.connect(filter);
      filter.connect(ambGain);
      ambGain.connect(this.masterGain);

      osc1.start();
      osc2.start();
      lfo.start();

      this.ambientGain = ambGain;
      this.ambientNodes = [osc1, osc2, lfo, osc2Gain, lfoGain, filter, ambGain];
      this.ambientRunning = true;
    } catch {
      // Ignore audio errors on restricted devices
    }
  }

  public playClick() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.06);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playNav() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.09);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playRotate() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // Stone mechanical detent + subtle silver ring
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.11);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);

    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(880, now);
    chimeGain.gain.setValueAtTime(0.045, now);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    chime.connect(chimeGain);
    chimeGain.connect(this.masterGain);
    chime.start(now);
    chime.stop(now + 0.19);
  }

  public playLock() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const freqs = [587.33, 880.0, 1174.66]; // D5, A5, D6

    freqs.forEach((f, idx) => {
      if (!this.masterGain) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.055;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);

      gain.gain.setValueAtTime(0.11, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.58);
    });
  }

  private chargeFilter: BiquadFilterNode | null = null;
  private chargeInZone = false;

  public startCharge() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.chargeOsc) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, now);
    filter.Q.value = 3.2;

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.25);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    this.chargeOsc = osc;
    this.chargeGain = gain;
    this.chargeFilter = filter;
    this.chargeInZone = false;
  }

  public updateCharge(percent: number) {
    if (!this.enabled || !this.ctx || !this.chargeOsc || !this.chargeFilter) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(100, percent));
    const freq = 110 + (clamped / 100) * 240;
    const cutoff = 260 + (clamped / 100) * 1500;
    this.chargeOsc.frequency.setTargetAtTime(freq, now, 0.03);
    this.chargeFilter.frequency.setTargetAtTime(cutoff, now, 0.03);

    const inZone = clamped >= 62 && clamped <= 86;
    if (inZone && !this.chargeInZone && this.masterGain) {
      this.chargeInZone = true;
      // Subtle crystalline ping when entering the exact target zone
      const ping = this.ctx.createOscillator();
      const pingGain = this.ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(1046.5, now);
      pingGain.gain.setValueAtTime(0.08, now);
      pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      ping.connect(pingGain);
      pingGain.connect(this.masterGain);
      ping.start(now);
      ping.stop(now + 0.24);
    } else if (!inZone) {
      this.chargeInZone = false;
    }
  }

  public stopCharge() {
    if (this.chargeOsc && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        this.chargeGain?.gain.cancelScheduledValues(now);
        this.chargeGain?.gain.setTargetAtTime(0.0001, now, 0.04);
        this.chargeOsc.stop(now + 0.08);
      } catch {
        // Ignore already stopped
      }
    }
    this.chargeOsc = null;
    this.chargeGain = null;
    this.chargeFilter = null;
    this.chargeInZone = false;
  }

  public playFail() {
    this.stopCharge();
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.exponentialRampToValueAtTime(82, now + 0.25);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playFeed(step: number) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    // Ascending D minor pentatonic notes for steps 1..5
    const notes = [440, 523.25, 587.33, 659.25, 880];
    const freq = notes[Math.max(0, Math.min(notes.length - 1, step - 1))];

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 0.16);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 1.5, now);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc.connect(gain);
    overtone.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.45);
    overtone.stop(now + 0.45);
  }

  public playGateOpen() {
    this.stopCharge();
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // Deep monumental stone door rumble
    const bass = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bass.type = 'triangle';
    bass.frequency.setValueAtTime(98, now);
    bass.frequency.exponentialRampToValueAtTime(42, now + 1.45);
    bassGain.gain.setValueAtTime(0.32, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
    bass.connect(bassGain);
    bassGain.connect(this.masterGain);
    bass.start(now);
    bass.stop(now + 1.65);

    // Emerald chord swell (D4, F4, A4, E5)
    const chord = [293.66, 349.23, 440.0, 659.25];
    chord.forEach((freq, idx) => {
      if (!this.masterGain) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + 0.08);

      gain.gain.setValueAtTime(0.001, now + 0.08);
      gain.gain.linearRampToValueAtTime(0.11 / (idx * 0.35 + 1), now + 0.45);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.1);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + 0.08);
      osc.stop(now + 2.15);
    });
  }
}

export const soundEngine = new DraevenSoundEngine();
