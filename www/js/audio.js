// Web Audio API 기반 공감각(Synesthesia) 신스 효과음 & 햅틱 피드백 (외부 오디오 파일 불필요)
function midiHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.vibrateEnabled = true;
    this.synesthesia = true;
    this.harmonyProvider = null;
    this._noiseBuffer = null;
    this._lastHoverTime = 0;
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
  }

  setVibrateEnabled(flag) {
    this.vibrateEnabled = Boolean(flag);
  }

  setSynesthesia(flag) {
    this.synesthesia = Boolean(flag);
  }

  setHarmonyProvider(fn) {
    this.harmonyProvider = typeof fn === 'function' ? fn : null;
  }

  _getHarmony() {
    if (!this.synesthesia || !this.harmonyProvider) return null;
    return this.harmonyProvider();
  }

  _trackWave(trackId) {
    if (trackId === 'chiptune') return 'square';
    if (trackId === 'synthwave') return 'sawtooth';
    if (trackId === 'kalimba') return 'sine';
    return 'triangle';
  }

  getContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _ensureContext() {
    if (!this.enabled) return null;
    return this.getContext();
  }

  _getNoiseBuffer(ctx) {
    if (this._noiseBuffer) return this._noiseBuffer;
    const len = ctx.sampleRate * 0.6;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this._noiseBuffer = buf;
    return buf;
  }

  isRunning() {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  unlock() {
    const ctx = this.getContext();
    if (!ctx) return Promise.resolve(false);
    try {
      // iOS Safari / 모바일 WebKit 무음 버퍼로 하드웨어 오디오 즉시 해제
      if (!this._silentUnlocked) {
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
        this._silentUnlocked = true;
      }
    } catch (_) {}
    if (ctx.state === 'suspended') {
      return ctx.resume().then(() => ctx.state === 'running').catch(() => false);
    }
    return Promise.resolve(ctx.state === 'running');
  }

  _tone(freq, duration, type = 'sine', volume = 0.14, delay = 0, slideTo = null) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noiseBurst(duration = 0.25, volume = 0.18, startFreq = 900, endFreq = 120, delay = 0) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playPickup() {
    const h = this._getHarmony();
    if (h && h.chord) {
      const wave = this._trackWave(h.trackId);
      const n1 = h.chord[0] + 12;
      const n2 = h.chord[Math.min(2, h.chord.length - 1)] + 12;
      const vol = wave === 'square' || wave === 'sawtooth' ? 0.06 : 0.11;
      this._tone(midiHz(n1), 0.09, wave, vol, 0, midiHz(n2));
      this._tone(midiHz(n2), 0.07, 'sine', 0.06, 0.015);
    } else {
      this._tone(340, 0.065, 'triangle', 0.11, 0, 520);
    }
    this.vibrate(8);
  }

  playHoverSnap(row, col, willClear = false) {
    const h = this._getHarmony();
    if (!h || !h.scale) return;
    const now = performance.now();
    if (now - this._lastHoverTime < 42) return;
    this._lastHoverTime = now;

    // 보드 좌표를 현재 BGM 음계에 매핑 -> 드래그 자체가 부드러운 하프 글리산도로 연주됨!
    const idx = (row + col) % h.scale.length;
    const midi = h.scale[idx] + (willClear ? 12 : 0);
    this._tone(midiHz(midi), willClear ? 0.12 : 0.065, 'sine', willClear ? 0.065 : 0.036, 0);
    if (willClear) {
      this._tone(midiHz(midi + 7), 0.11, 'triangle', 0.04, 0.02);
    }
  }

  playPlace(cellCount = 3) {
    const h = this._getHarmony();
    if (h && h.chord) {
      // 현재 BGM 베이스 근음 펀치 + 화음 구성음 1~2개 톡! 연주
      const bassHz = midiHz(h.bass);
      this._tone(bassHz * 1.5, 0.095, 'triangle', 0.15, 0, bassHz);
      const pick = h.chord[cellCount % h.chord.length] + 12;
      const wave = h.trackId === 'kalimba' ? 'sine' : 'triangle';
      this._tone(midiHz(pick), 0.14, wave, 0.1, 0.008);
      if (cellCount >= 4) {
        const pick2 = h.chord[(cellCount + 1) % h.chord.length] + 12;
        this._tone(midiHz(pick2), 0.16, 'sine', 0.075, 0.035);
      }
    } else {
      this._tone(190, 0.085, 'triangle', 0.16, 0, 120);
      this._tone(420, 0.05, 'sine', 0.07, 0.01, 300);
    }
    this.vibrate(14);
  }

  playInvalid() {
    this._tone(160, 0.08, 'sine', 0.09, 0, 120);
  }

  playRotate() {
    const h = this._getHarmony();
    if (h && h.chord) {
      const m1 = h.chord[0] + 12;
      const m2 = h.chord[h.chord.length - 1] + 12;
      this._tone(midiHz(m1), 0.065, 'triangle', 0.1, 0, midiHz(m2));
      this._tone(midiHz(m2 + 12), 0.08, 'sine', 0.075, 0.035);
    } else {
      this._tone(460, 0.06, 'triangle', 0.11, 0, 680);
      this._tone(740, 0.07, 'sine', 0.08, 0.04, 920);
    }
    this.vibrate(10);
  }

  playReroll() {
    this._tone(330, 0.06, 'triangle', 0.1, 0, 440);
    this._tone(440, 0.06, 'triangle', 0.1, 0.05, 587);
    this._tone(587, 0.09, 'sine', 0.12, 0.1, 880);
    this.vibrate([10, 20, 14]);
  }

  playExplosion(big = false) {
    // 묵직한 저음 펀치 + 폭발 노이즈 스윕
    this._tone(big ? 115 : 140, big ? 0.42 : 0.3, 'sawtooth', big ? 0.18 : 0.14, 0, 32);
    this._tone(big ? 75 : 95, big ? 0.48 : 0.34, 'sine', big ? 0.24 : 0.19, 0, 26);
    this._noiseBurst(big ? 0.44 : 0.3, big ? 0.24 : 0.18, big ? 1400 : 1000, 90, 0);
    if (big) {
      this._tone(520, 0.22, 'triangle', 0.08, 0.06, 180);
    }
    this.vibrate(big ? [35, 25, 60] : [25, 20, 35]);
  }

  playLaser() {
    this._tone(1280, 0.24, 'sawtooth', 0.11, 0, 240);
    this._tone(880, 0.28, 'triangle', 0.13, 0.02, 1760);
    this._noiseBurst(0.2, 0.12, 2600, 500, 0.02);
    this.vibrate([18, 18, 40]);
  }

  playItemGain() {
    this._tone(659.25, 0.1, 'sine', 0.11, 0);
    this._tone(987.77, 0.16, 'triangle', 0.13, 0.07);
  }

  playNewBest() {
    const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
    notes.forEach((f, i) => {
      this._tone(f, 0.24, 'triangle', 0.13, i * 0.055);
    });
    this.vibrate([20, 30, 20, 30, 50]);
  }

  playOrbTick() {
    const h = this._getHarmony();
    if (h && h.chord) {
      const note = h.chord[Math.floor(Math.random() * h.chord.length)] + 24;
      this._tone(midiHz(note), 0.06, 'sine', 0.048, 0);
    } else {
      this._tone(1046.5 + Math.random() * 220, 0.045, 'sine', 0.045, 0);
    }
  }

  playClear(lines, combo) {
    const h = this._getHarmony();
    let root, third, fifth, sparkle;
    if (h && h.scale && h.chord) {
      // 현재 BGM 화음·음계에 100% 어울리는 상승 아르페지오!
      const shift = Math.min(Math.max(0, combo - 1), h.scale.length - 4);
      root = midiHz(h.scale[shift]);
      third = midiHz(h.scale[shift + 1]);
      fifth = midiHz(h.scale[shift + 2]);
      sparkle = midiHz(h.scale[Math.min(shift + 3, h.scale.length - 1)] + 12);
    } else {
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
      const baseIdx = Math.min(Math.max(0, combo - 1), scale.length - 3);
      root = scale[baseIdx];
      third = scale[Math.min(baseIdx + 1, scale.length - 1)];
      fifth = scale[Math.min(baseIdx + 2, scale.length - 1)];
      sparkle = fifth * 1.25;
    }

    const leadWave = h && h.trackId === 'chiptune' ? 'square' : 'triangle';
    const leadVol = leadWave === 'square' ? 0.07 : 0.15;

    this._tone(root, 0.19, leadWave, leadVol, 0);
    this._tone(third, 0.21, leadWave, leadVol * 0.88, 0.055);
    this._tone(fifth, 0.29, 'sine', 0.14, 0.11);

    if (lines >= 2) {
      const bassHz = h ? midiHz(h.bass) : 130;
      this._tone(bassHz * 2, 0.24, 'sine', 0.18, 0, bassHz);
      this._tone(sparkle, 0.32, 'sine', 0.12, 0.14);
      this._tone(root * 2, 0.34, 'triangle', 0.11, 0.19);
    }
    if (lines >= 3) {
      this._noiseBurst(0.22, 0.11, 2400, 420, 0.02);
      this._tone(third * 2, 0.36, 'sine', 0.12, 0.23);
      this._tone(fifth * 2, 0.42, 'sine', 0.13, 0.28);
    }
    if (lines >= 4) {
      this._tone(root * 3, 0.45, 'triangle', 0.1, 0.33);
    }

    if (lines >= 3) {
      this.vibrate([25, 25, 35, 25, 55]);
    } else if (lines === 2) {
      this.vibrate([20, 28, 38]);
    } else {
      this.vibrate(24);
    }
  }

  playAllClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    this._tone(110, 0.35, 'sine', 0.2, 0, 55);
    notes.forEach((freq, i) => {
      this._tone(freq, 0.28, 'triangle', 0.14, i * 0.06);
    });
    this.vibrate([25, 35, 25, 35, 65]);
  }

  playUndo() {
    this._tone(440, 0.09, 'sine', 0.1, 0, 310);
    this.vibrate(10);
  }

  playGameOver() {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((freq, i) => {
      this._tone(freq, 0.24, 'triangle', 0.12, i * 0.12);
    });
    this.vibrate([40, 50, 70]);
  }

  playTimerTick(urgent = false) {
    this._tone(urgent ? 980 : 720, urgent ? 0.065 : 0.045, 'triangle', urgent ? 0.1 : 0.065, 0);
    if (urgent) this.vibrate(12);
  }

  playTimeUp() {
    this._tone(587.33, 0.14, 'triangle', 0.14, 0);
    this._tone(440.0, 0.16, 'triangle', 0.14, 0.12);
    this._tone(329.63, 0.38, 'sawtooth', 0.1, 0.25, 220);
    this.vibrate([40, 40, 90]);
  }

  vibrate(pattern) {
    if (!this.vibrateEnabled) return;
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) {}
  }
}
