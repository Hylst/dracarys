// ─── Dracarys : Procedural Audio Engine ───
// Créateur : Geoffroy Streit (Hylst), avec IA

export class AudioEngine {
  ctx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  musicGain: GainNode | null = null;
  sfxGain: GainNode | null = null;
  isPlaying = false;
  private musicNodes: AudioNode[] = [];
  private fireNodes: AudioNode[] = [];
  private wingNodes: AudioNode[] = [];
  private reverbNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private chorusTimers: ReturnType<typeof setTimeout>[] = [];

  async init() {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.55;
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.0;
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.10;
    this.sfxGain.connect(this.masterGain);

    // Build reverb
    this.buildReverb();

    await this.ctx.resume();
    this.isPlaying = true;
    this.startMusic();
  }

  // ─── Reverb IR generation ───
  private buildReverb() {
    if (!this.ctx || !this.musicGain) return;
    const sr = this.ctx.sampleRate;
    const len = sr * 3.2;
    const buffer = this.ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const decay = Math.exp(-i / (sr * 1.15));
        const earlyRef = i < sr * 0.06 ? 0.6 : 1;
        data[i] = (Math.random() * 2 - 1) * decay * earlyRef * 0.5;
      }
    }
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = buffer;
    this.reverbGain = this.ctx.createGain();
    this.reverbGain.gain.value = 0.22;
    this.reverbNode.connect(this.reverbGain);
    this.reverbGain.connect(this.musicGain);
  }

  // ─── Music System ───
  private startMusic() {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(t);
    this.musicGain.gain.setValueAtTime(0, t);
    this.musicGain.gain.linearRampToValueAtTime(0.32, t + 5.0);

    // Deep drone layers (cinematic low end)
    this.addDrone(41.2, 0.14, 0.04, 0.08, 'sawtooth');   // Very deep E1
    this.addDrone(55, 0.16, 0.06, 0.10, 'sawtooth');     // A1
    this.addDrone(82.41, 0.10, 0.035, 0.14, 'triangle'); // E2
    this.addDrone(110, 0.06, 0.028, 0.18, 'sine');       // A2

    // Warm pad layer
    this.addPad();

    // Melodic arpeggio
    this.addArpeggio();

    // Choir / Ethereal voices
    this.addChoir();

    // Wind ambience
    this.addWind();

    // Distant thunder rumbles
    this.addThunderLoop();

    // Low percussion pulse
    this.addPercussionPulse();
  }

  private addDrone(freq: number, volume: number, lfoRate: number, detuneAmt: number, type: OscillatorType = 'sawtooth') {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = (Math.random() - 0.5) * detuneAmt * 100;

    // Detuned unison
    osc2.type = type;
    osc2.frequency.value = freq * 1.003;
    osc2.detune.value = -(Math.random() - 0.5) * detuneAmt * 120 + 7;

    lfo.type = 'sine';
    lfo.frequency.value = lfoRate;
    lfoGain.gain.value = detuneAmt * 25;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.detune);

    filter.type = 'lowpass';
    filter.frequency.value = freq * 3.5;
    filter.Q.value = 0.9;

    // Slow filter sweep LFO
    const filterLfo = this.ctx.createOscillator();
    const filterLfoGain = this.ctx.createGain();
    filterLfo.type = 'sine';
    filterLfo.frequency.value = 0.025 + Math.random() * 0.015;
    filterLfoGain.gain.value = freq * 1.5;
    filterLfo.connect(filterLfoGain);
    filterLfoGain.connect(filter.frequency);
    filterLfo.start();

    gain.gain.value = volume;

    const merger = this.ctx.createGain();
    merger.gain.value = 0.5;
    osc.connect(merger);
    osc2.connect(merger);
    merger.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    // Feed reverb
    if (this.reverbNode) {
      const revSend = this.ctx.createGain();
      revSend.gain.value = 0.3;
      gain.connect(revSend);
      revSend.connect(this.reverbNode);
      this.musicNodes.push(revSend);
    }

    osc.start();
    osc2.start();
    lfo.start();

    this.musicNodes.push(osc, osc2, lfo, gain, filter, lfoGain, merger, filterLfo, filterLfoGain);
  }

  private addPad() {
    if (!this.ctx || !this.musicGain) return;
    // Ethereal pad with 4 detuned sines in minor key
    const padFreqs = [164.81, 196, 246.94, 329.63]; // E3, G3, B3, E4 (Em chord)
    padFreqs.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const osc2 = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      const filter = this.ctx!.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.value = f;
      osc2.type = 'sine';
      osc2.frequency.value = f * 1.002;

      filter.type = 'lowpass';
      filter.frequency.value = 800 + idx * 200;
      filter.Q.value = 0.5;

      gain.gain.value = 0.018;

      const merge = this.ctx!.createGain();
      merge.gain.value = 0.5;
      osc.connect(merge);
      osc2.connect(merge);
      merge.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain!);

      if (this.reverbNode) {
        const rs = this.ctx!.createGain();
        rs.gain.value = 0.55;
        gain.connect(rs);
        rs.connect(this.reverbNode);
        this.musicNodes.push(rs);
      }

      osc.start();
      osc2.start();
      this.musicNodes.push(osc, osc2, gain, filter, merge);
    });
  }

  private addArpeggio() {
    if (!this.ctx || !this.musicGain) return;
    // Pentatonic minor: E, G, A, B, D, E5
    const scales = [
      [164.81, 196, 220, 246.94, 293.66, 329.63],   // Em pent
      [146.83, 174.61, 196, 220, 261.63, 293.66],    // Dm pent
      [130.81, 155.56, 174.61, 196, 233.08, 261.63], // Cm pent
    ];
    let scaleIdx = 0;
    let noteIdx = 0;
    let direction = 1;

    const playNote = () => {
      if (!this.ctx || !this.musicGain || !this.isPlaying) return;
      const scale = scales[scaleIdx % scales.length];
      const freq = scale[noteIdx];

      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.value = freq;
      osc2.type = 'sine';
      osc2.frequency.value = freq * 2.002; // Slight octave shimmer

      filter.type = 'lowpass';
      filter.frequency.value = 1600;
      filter.Q.value = 1.8;

      const t = this.ctx.currentTime;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.03, t + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 3.0);

      const merge = this.ctx.createGain();
      merge.gain.value = 0.6;
      osc.connect(merge);
      osc2.connect(merge);
      merge.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain!);

      // Reverb send
      if (this.reverbNode) {
        const rs = this.ctx.createGain();
        rs.gain.value = 0.65;
        gain.connect(rs);
        rs.connect(this.reverbNode);
      }

      osc.start(t);
      osc2.start(t);
      osc.stop(t + 3.1);
      osc2.stop(t + 3.1);

      // Advance through scale
      noteIdx += direction;
      if (noteIdx >= scale.length) {
        noteIdx = scale.length - 2;
        direction = -1;
      } else if (noteIdx < 0) {
        noteIdx = 1;
        direction = 1;
        scaleIdx++;
      }

      const timer = setTimeout(playNote, 1800 + Math.random() * 2200);
      this.chorusTimers.push(timer);
    };

    const timer = setTimeout(playNote, 2500);
    this.chorusTimers.push(timer);
  }

  private addChoir() {
    if (!this.ctx || !this.musicGain) return;
    // Simulated vocal formants using filtered oscillators
    const vowelFreqs = [
      { f1: 730, f2: 1090 },  // A
      { f1: 400, f2: 2000 },  // I
      { f1: 300, f2: 870 },   // O
    ];
    let vowelIdx = 0;

    const singNote = () => {
      if (!this.ctx || !this.musicGain || !this.isPlaying) return;

      const vowel = vowelFreqs[vowelIdx % vowelFreqs.length];
      const baseFreq = 130 + Math.random() * 40; // C3-ish range

      // 3 detuned oscillators (rich tone)
      const oscs: OscillatorNode[] = [];
      const t = this.ctx.currentTime;
      const masterG = this.ctx.createGain();
      masterG.gain.setValueAtTime(0, t);
      masterG.gain.linearRampToValueAtTime(0.012, t + 1.2);
      masterG.gain.setValueAtTime(0.012, t + 3.5);
      masterG.gain.exponentialRampToValueAtTime(0.001, t + 5.5);

      for (let i = 0; i < 3; i++) {
        const o = this.ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = baseFreq * (1 + (i - 1) * 0.004);
        o.connect(masterG);
        o.start(t);
        o.stop(t + 5.6);
        oscs.push(o);
      }

      // Formant filters
      const f1 = this.ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.value = vowel.f1;
      f1.Q.value = 12;

      const f2 = this.ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.value = vowel.f2;
      f2.Q.value = 10;

      const f1gain = this.ctx.createGain();
      f1gain.gain.value = 0.7;
      const f2gain = this.ctx.createGain();
      f2gain.gain.value = 0.4;

      masterG.connect(f1);
      masterG.connect(f2);
      f1.connect(f1gain);
      f2.connect(f2gain);

      const mixGain = this.ctx.createGain();
      mixGain.gain.value = 1;
      f1gain.connect(mixGain);
      f2gain.connect(mixGain);
      mixGain.connect(this.musicGain!);

      if (this.reverbNode) {
        const rs = this.ctx.createGain();
        rs.gain.value = 0.8;
        mixGain.connect(rs);
        rs.connect(this.reverbNode);
      }

      vowelIdx++;
      const timer = setTimeout(singNote, 6500 + Math.random() * 4000);
      this.chorusTimers.push(timer);
    };

    const timer = setTimeout(singNote, 5000);
    this.chorusTimers.push(timer);
  }

  private addWind() {
    if (!this.ctx || !this.musicGain) return;
    const sr = this.ctx.sampleRate;
    const bufLen = sr * 4;
    const buffer = this.ctx.createBuffer(2, bufLen, sr);

    // Brownian noise (warmer wind)
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < bufLen; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.5;
      }
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    // Two bandpass filters for stereo wind
    const f1 = this.ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.value = 320;
    f1.Q.value = 0.35;

    const f2 = this.ctx.createBiquadFilter();
    f2.type = 'highpass';
    f2.frequency.value = 120;
    f2.Q.value = 0.2;

    // Slow wind modulation
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.08;
    const lfoG = this.ctx.createGain();
    lfoG.gain.value = 200;
    lfo.connect(lfoG);
    lfoG.connect(f1.frequency);
    lfo.start();

    const gain = this.ctx.createGain();
    gain.gain.value = 0.055;

    source.connect(f1);
    f1.connect(f2);
    f2.connect(gain);
    gain.connect(this.musicGain);

    if (this.reverbNode) {
      const rs = this.ctx.createGain();
      rs.gain.value = 0.35;
      gain.connect(rs);
      rs.connect(this.reverbNode);
      this.musicNodes.push(rs);
    }

    source.start();
    this.musicNodes.push(source, f1, f2, gain, lfo, lfoG);
  }

  private addThunderLoop() {
    if (!this.ctx || !this.musicGain) return;

    const playRumble = () => {
      if (!this.ctx || !this.musicGain || !this.isPlaying) return;
      const t = this.ctx.currentTime;

      const sr = this.ctx.sampleRate;
      const len = sr * 2;
      const buf = this.ctx.createBuffer(1, len, sr);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        last = (last + 0.015 * (Math.random() * 2 - 1)) / 1.015;
        const env = Math.sin(Math.PI * i / len) * Math.exp(-i / (len * 0.4));
        d[i] = last * env * 6;
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 150 + Math.random() * 100;
      flt.Q.value = 0.5;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.04 + Math.random() * 0.03, t + 0.3);
      g.gain.exponentialRampToValueAtTime(0.001, t + 2.3);

      src.connect(flt);
      flt.connect(g);
      g.connect(this.musicGain!);

      if (this.reverbNode) {
        const rs = this.ctx.createGain();
        rs.gain.value = 0.7;
        g.connect(rs);
        rs.connect(this.reverbNode);
      }

      src.start(t);
      src.stop(t + 2.5);

      const timer = setTimeout(playRumble, 8000 + Math.random() * 14000);
      this.chorusTimers.push(timer);
    };

    const timer = setTimeout(playRumble, 4000);
    this.chorusTimers.push(timer);
  }

  private addPercussionPulse() {
    if (!this.ctx || !this.musicGain) return;

    const pulse = () => {
      if (!this.ctx || !this.musicGain || !this.isPlaying) return;
      const t = this.ctx.currentTime;

      // Deep taiko-like hit
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(65, t);
      osc.frequency.exponentialRampToValueAtTime(35, t + 0.5);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.04, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.6);

      osc.connect(g);
      g.connect(this.musicGain!);

      if (this.reverbNode) {
        const rs = this.ctx.createGain();
        rs.gain.value = 0.45;
        g.connect(rs);
        rs.connect(this.reverbNode);
      }

      osc.start(t);
      osc.stop(t + 1.7);

      const timer = setTimeout(pulse, 4000 + Math.random() * 3000);
      this.chorusTimers.push(timer);
    };

    const timer = setTimeout(pulse, 7000);
    this.chorusTimers.push(timer);
  }

  // ─── SFX: Fire Breath ───
  startFireSound() {
    if (!this.ctx || !this.sfxGain) return;
    this.stopFireSound();
    const t = this.ctx.currentTime;

    // Layered fire: noise + sub rumble + crackle
    const sr = this.ctx.sampleRate;

    // Layer 1: Shaped noise (main roar)
    const noiseLen = sr * 3;
    const noiseBuf = this.ctx.createBuffer(2, noiseLen, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = noiseBuf.getChannelData(ch);
      let b = 0;
      for (let i = 0; i < noiseLen; i++) {
        b = (b + 0.04 * (Math.random() * 2 - 1)) / 1.04;
        d[i] = b * 4 + (Math.random() * 2 - 1) * 0.3;
      }
    }
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 600;
    noiseFilter.Q.value = 0.8;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0, t);
    noiseGain.gain.linearRampToValueAtTime(0.30, t + 0.1);

    // Modulated filter sweep
    const fireLfo = this.ctx.createOscillator();
    fireLfo.type = 'sine';
    fireLfo.frequency.value = 5.5;
    const fireLfoG = this.ctx.createGain();
    fireLfoG.gain.value = 350;
    fireLfo.connect(fireLfoG);
    fireLfoG.connect(noiseFilter.frequency);
    fireLfo.start(t);

    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.sfxGain);
    noiseSrc.start(t);

    // Layer 2: Sub-frequency rumble
    const subOsc = this.ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.value = 42;
    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0, t);
    subGain.gain.linearRampToValueAtTime(0.15, t + 0.12);
    subOsc.connect(subGain);
    subGain.connect(this.sfxGain);
    subOsc.start(t);

    // Layer 3: High crackle
    const crackleLen = sr * 2;
    const crackleBuf = this.ctx.createBuffer(1, crackleLen, sr);
    const cd = crackleBuf.getChannelData(0);
    for (let i = 0; i < crackleLen; i++) {
      cd[i] = Math.random() > 0.97 ? (Math.random() * 2 - 1) * 0.8 : 0;
    }
    const crackleSrc = this.ctx.createBufferSource();
    crackleSrc.buffer = crackleBuf;
    crackleSrc.loop = true;
    const crackleF = this.ctx.createBiquadFilter();
    crackleF.type = 'highpass';
    crackleF.frequency.value = 2800;
    const crackleG = this.ctx.createGain();
    crackleG.gain.setValueAtTime(0, t);
    crackleG.gain.linearRampToValueAtTime(0.08, t + 0.2);
    crackleSrc.connect(crackleF);
    crackleF.connect(crackleG);
    crackleG.connect(this.sfxGain);
    crackleSrc.start(t);

    this.fireNodes = [noiseSrc, noiseFilter, noiseGain, fireLfo, fireLfoG, subOsc, subGain, crackleSrc, crackleF, crackleG];
  }

  stopFireSound() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.fireNodes.forEach(n => {
      try {
        if (n instanceof GainNode) {
          n.gain.cancelScheduledValues(t);
          n.gain.setValueAtTime(n.gain.value, t);
          n.gain.linearRampToValueAtTime(0.001, t + 0.35);
        }
        if ('stop' in n && typeof (n as any).stop === 'function') {
          (n as any).stop(t + 0.45);
        }
      } catch { /* already stopped */ }
    });
    setTimeout(() => { this.fireNodes = []; }, 600);
  }

  // ─── SFX: Wing Flap ───
  playWingFlap(intensity = 1) {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const sr = this.ctx.sampleRate;

    // Bigger woosh with body
    const len = sr * 0.35;
    const buf = this.ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let brown = 0;
      for (let i = 0; i < len; i++) {
        brown = (brown + 0.03 * (Math.random() * 2 - 1)) / 1.03;
        const env = Math.sin(Math.PI * i / len);
        const peak = Math.exp(-(i - len * 0.3) * (i - len * 0.3) / (len * len * 0.02));
        d[i] = (brown * 3 + (Math.random() * 2 - 1) * 0.15) * (env * 0.6 + peak * 0.4);
      }
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const f1 = this.ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.value = 140 + Math.random() * 80;
    f1.Q.value = 1.2;

    const f2 = this.ctx.createBiquadFilter();
    f2.type = 'lowpass';
    f2.frequency.value = 450;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.10 * intensity;

    src.connect(f1);
    f1.connect(f2);
    f2.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.35);

    this.wingNodes.push(src, f1, f2, gain);
    if (this.wingNodes.length > 40) this.wingNodes = this.wingNodes.slice(-16);
  }

  // ─── SFX: Roar ───
  playRoar() {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const sr = this.ctx.sampleRate;

    // Layer 1: Tonal roar (dual oscillators sweeping down)
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const osc3 = this.ctx.createOscillator();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(210, t);
    osc1.frequency.exponentialRampToValueAtTime(55, t + 2.2);

    osc2.type = 'square';
    osc2.frequency.setValueAtTime(105, t);
    osc2.frequency.exponentialRampToValueAtTime(28, t + 2.4);

    osc3.type = 'sawtooth';
    osc3.frequency.setValueAtTime(155, t);
    osc3.frequency.exponentialRampToValueAtTime(40, t + 2.0);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3200, t);
    filter.frequency.exponentialRampToValueAtTime(180, t + 2.2);
    filter.Q.value = 4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.25, t + 0.08);
    gain.gain.setValueAtTime(0.25, t + 0.5);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 2.5);

    osc1.connect(filter);
    osc2.connect(filter);
    osc3.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc1.start(t); osc2.start(t); osc3.start(t);
    osc1.stop(t + 2.6); osc2.stop(t + 2.6); osc3.stop(t + 2.6);

    // Layer 2: Noise burst for grit
    const nLen = sr * 2;
    const nBuf = this.ctx.createBuffer(1, nLen, sr);
    const nd = nBuf.getChannelData(0);
    let nLast = 0;
    for (let i = 0; i < nLen; i++) {
      nLast = (nLast + 0.035 * (Math.random() * 2 - 1)) / 1.035;
      nd[i] = nLast * 4;
    }
    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = nBuf;
    const nF = this.ctx.createBiquadFilter();
    nF.type = 'bandpass';
    nF.frequency.setValueAtTime(800, t);
    nF.frequency.exponentialRampToValueAtTime(150, t + 2.0);
    nF.Q.value = 1.5;
    const nG = this.ctx.createGain();
    nG.gain.setValueAtTime(0, t);
    nG.gain.linearRampToValueAtTime(0.12, t + 0.06);
    nG.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
    nSrc.connect(nF);
    nF.connect(nG);
    nG.connect(this.sfxGain);
    nSrc.start(t);
    nSrc.stop(t + 2.3);

    // Layer 3: Sub impact
    const subOsc = this.ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(80, t);
    subOsc.frequency.exponentialRampToValueAtTime(25, t + 0.8);
    const subG = this.ctx.createGain();
    subG.gain.setValueAtTime(0, t);
    subG.gain.linearRampToValueAtTime(0.2, t + 0.03);
    subG.gain.exponentialRampToValueAtTime(0.001, t + 1.0);
    subOsc.connect(subG);
    subG.connect(this.sfxGain);
    subOsc.start(t);
    subOsc.stop(t + 1.1);
  }

  // ─── Volume Controls ───
  setMasterVolume(v: number) {
    if (this.masterGain) this.masterGain.gain.value = v;
  }

  setMusicVolume(v: number) {
    if (this.musicGain) this.musicGain.gain.value = v;
  }

  setSfxVolume(v: number) {
    if (this.sfxGain) this.sfxGain.gain.value = v;
  }

  destroy() {
    this.isPlaying = false;
    this.chorusTimers.forEach(t => clearTimeout(t));
    this.chorusTimers = [];
    this.stopFireSound();
    this.musicNodes.forEach(n => {
      try { if ('stop' in n && typeof (n as any).stop === 'function') (n as any).stop(); } catch {}
    });
    this.ctx?.close();
    this.ctx = null;
  }
}

export const audioEngine = new AudioEngine();
