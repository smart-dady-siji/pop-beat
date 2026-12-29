// Web Audio API 기반 8종 감정별 오리지널 창작 BGM 엔진 (외부 MP3 0KB)
// - 경쾌 메인 / 로파이 칠 / 칼림바 / 신스웨이브 / 8비트 / 스릴러 / 오싹 공포 / 익살 코믹
// - 메인 화면 경쾌한 테마 자동 재생 + 모드별 랜덤 감정 로테이션 + 스킨 연동 + 실시간 공감각 화음

const AUDIO_PREF_KEY = 'block_pop_audio_v1';

export const BGM_TRACKS = [
  { id: 'sunny_menu', name: '경쾌한 아케이드', icon: '🎉', mood: '경쾌',     desc: '밝고 신나는 메인 테마 팝',   bpm: 114 },
  { id: 'comical',    name: '익살 코믹 서커스', icon: '🤡', mood: '익살',     desc: '통통 튀는 유쾌한 장난감 행진', bpm: 126 },
  { id: 'thriller',   name: '긴장 스릴러',      icon: '🕵️', mood: '스릴러',   desc: '심장 쫄깃한 추격 신스',      bpm: 122 },
  { id: 'spooky',     name: '오싹 미스터리',    icon: '👻', mood: '공포',     desc: '으스스한 유령 오르골 선율',  bpm: 88  },
  { id: 'lofi',       name: '로파이 칠',        icon: '☕', mood: '힐링',     desc: '잔잔한 일렉트릭 피아노 7th', bpm: 82  },
  { id: 'kalimba',    name: '칼림바 포레스트',  icon: '🌿', mood: '포근',     desc: '맑고 따뜻한 우드 마림바',    bpm: 96  },
  { id: 'synthwave',  name: '네온 신스웨이브',  icon: '⚡', mood: '박진감',   desc: '몽환적인 사이버 아르페지오', bpm: 104 },
  { id: 'chiptune',   name: '8비트 아케이드',   icon: '👾', mood: '레트로',   desc: '경쾌한 클래식 퍼즐 칩튠',    bpm: 116 },
];

export const RESULT_BGM_META = {
  victory: { id: 'result_victory', icon: '🏆', name: '챔프 팡파레',   mood: '신기록!', msg: '신기록 대박! 완전 축하해요!' },
  tease:   { id: 'result_tease',   icon: '😜', name: '메롱 트롬본',   mood: '놀림',    msg: '에이~ 아직 손풀기죠? 빠빠빠빠~' },
  close:   { id: 'result_close',   icon: '🥹', name: '아깝다 발라드', mood: '아쉬움',  msg: '기록 코앞이었는데! 한 판만 더!' },
  chill:   { id: 'result_chill',   icon: '🌙', name: '쿨다운 재즈',   mood: '여운',    msg: '수고했어요! 바로 다시 도전!' },
};

// 모드별 감정 랜덤 풀 (매 판·모드마다 다양한 감정선으로 회전!)
const MODE_RANDOM_POOLS = {
  classic:       ['sunny_menu', 'comical', 'lofi', 'kalimba', 'spooky', 'chiptune', 'thriller'],
  roguelike:     ['thriller', 'spooky', 'synthwave', 'comical', 'chiptune', 'kalimba'],
  roguelikeBoss: ['thriller', 'spooky', 'synthwave'],
  daily:         ['sunny_menu', 'kalimba', 'comical', 'lofi', 'chiptune', 'thriller'],
  timeattack:    ['thriller', 'synthwave', 'chiptune', 'comical', 'sunny_menu'],
  pvp_live:      ['thriller', 'synthwave', 'chiptune', 'comical'],
  pvp_challenge: ['thriller', 'sunny_menu', 'synthwave', 'comical', 'chiptune'],
};

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function resolveTrackForSkin(skinConfig) {
  if (!skinConfig) return 'lofi';
  if (skinConfig.block === 'pixel' || skinConfig.board === 'retro') return 'chiptune';
  if (skinConfig.bg === 'cyber' || skinConfig.block === 'neon') return 'synthwave';
  if (skinConfig.bg === 'wood' || skinConfig.bg === 'pastel') return 'kalimba';
  return 'lofi';
}

// ========================
// 8곡 오리지널 악보 데이터 (64스텝 = 8마디, 8분음표 기준)
// ========================
const COMPOSITIONS = {
  // 1. 🎉 경쾌한 메인 테마 (C - G - Am - F, 114 BPM, 밝은 아케이드 팝)
  sunny_menu: {
    bpm: 114,
    scale: [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84],
    chords: [
      [60, 64, 67], // C
      [55, 59, 62], // G
      [57, 60, 64], // Am
      [53, 57, 60], // F
    ],
    bass: [48, 43, 45, 41],
    melody: [
      // Phrase A — 밝게 튀어오르는 캐치한 메인 멜로디
      72, 0, 76, 79, 0, 84, 79, 76,
      74, 0, 79, 76, 74, 0, 71, 0,
      72, 0, 76, 81, 0, 79, 76, 72,
      74, 76, 77, 76, 74, 0, 72, 0,
      // Phrase B — 신나는 후렴 도약
      79, 0, 84, 83, 84, 0, 79, 76,
      79, 0, 83, 81, 79, 0, 74, 0,
      76, 79, 81, 84, 0, 81, 79, 76,
      77, 76, 74, 71, 72, 0, 0, 0,
    ],
    feverArp: [79, 84, 88, 91],
  },

  // 2. 🤡 익살 코믹 서커스 (F - C7 - Bb - C7, 126 BPM, 쿵짝 튜바 + 장난스러운 멜로디)
  comical: {
    bpm: 126,
    scale: [65, 67, 69, 70, 72, 74, 76, 77, 79, 81, 84],
    chords: [
      [53, 57, 60],     // F
      [52, 55, 58, 60], // C7
      [58, 62, 65],     // Bb
      [52, 55, 58, 60], // C7
    ],
    bass: [41, 48, 46, 48],
    melody: [
      // 반음계 장난기 넘치는 통통 튀는 선율
      77, 76, 77, 81, 0, 77, 72, 0,
      76, 75, 76, 79, 0, 76, 72, 0,
      74, 73, 74, 77, 81, 79, 77, 74,
      72, 0, 76, 0, 79, 76, 72, 0,
      // Phrase B — 익살스러운 도약
      81, 0, 84, 81, 77, 0, 74, 77,
      79, 0, 82, 79, 76, 0, 72, 76,
      77, 79, 81, 82, 81, 79, 77, 74,
      76, 79, 76, 72, 77, 0, 0, 0,
    ],
    feverArp: [77, 81, 84, 89],
  },

  // 3. 🕵️ 긴장 스릴러 (Dm - Bb - Gm - A7, 122 BPM, 긴박한 추격 오스티나토)
  thriller: {
    bpm: 122,
    scale: [62, 64, 65, 67, 69, 70, 73, 74, 76, 77, 81], // D Harmonic Minor
    chords: [
      [50, 53, 57],     // Dm
      [46, 50, 53],     // Bb
      [43, 46, 50],     // Gm
      [45, 49, 52, 55], // A7
    ],
    bass: [38, 34, 43, 45],
    melody: [
      // 긴박하게 몰아치는 스타카토 스릴러 테마
      74, 0, 74, 77, 76, 0, 74, 73,
      74, 0, 70, 0, 69, 0, 70, 74,
      79, 0, 79, 81, 79, 77, 76, 74,
      73, 0, 76, 0, 73, 0, 69, 0,
      // Phrase B — 고조되는 추격전
      74, 76, 77, 0, 81, 0, 79, 77,
      74, 0, 70, 74, 77, 0, 74, 0,
      79, 77, 76, 74, 73, 74, 76, 79,
      81, 0, 76, 73, 74, 0, 0, 0,
    ],
    feverArp: [74, 77, 81, 85],
  },

  // 4. 👻 오싹 공포 미스터리 (Cm - Ab - Fm - G7b9, 88 BPM, 유령 오르골)
  spooky: {
    bpm: 88,
    scale: [60, 62, 63, 65, 67, 68, 71, 72, 74, 75, 79], // C Harmonic Minor
    chords: [
      [48, 51, 55],     // Cm
      [44, 48, 51],     // Ab
      [41, 44, 48],     // Fm
      [43, 47, 50, 56], // G7b9 (오싹한 증2도 긴장!)
    ],
    bass: [36, 32, 41, 43],
    melody: [
      // 천천히 울려 퍼지는 오싹한 오르골 멜로디
      72, 0, 75, 0, 79, 0, 78, 79,
      80, 0, 75, 0, 72, 0, 0, 0,
      77, 0, 75, 74, 72, 0, 68, 0,
      71, 0, 74, 0, 71, 0, 67, 0,
      // Phrase B — 고음 미스터리 종소리
      84, 0, 83, 84, 79, 0, 75, 0,
      80, 0, 79, 80, 75, 0, 72, 0,
      77, 0, 80, 77, 74, 0, 71, 74,
      72, 0, 0, 71, 72, 0, 0, 0,
    ],
    feverArp: [75, 79, 83, 84],
  },

  // 5. ☕ 로파이 칠 (Fmaj7 - Em7 - Dm7 - Cmaj7, 82 BPM)
  lofi: {
    bpm: 82,
    scale: [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 79, 81],
    chords: [
      [53, 57, 60, 64],
      [52, 55, 59, 62],
      [50, 53, 57, 60],
      [48, 52, 55, 59],
    ],
    bass: [41, 40, 38, 36],
    melody: [
      0, 72, 0, 76, 74, 0, 72, 0,
      0, 71, 0, 74, 72, 0, 67, 0,
      0, 69, 0, 72, 74, 0, 76, 74,
      72, 0, 67, 0, 0, 64, 67, 0,
      0, 76, 77, 76, 72, 0, 69, 0,
      0, 74, 76, 74, 71, 0, 67, 0,
      0, 72, 74, 76, 79, 0, 76, 74,
      72, 0, 0, 71, 72, 0, 0, 0,
    ],
    feverArp: [76, 79, 81, 84],
  },

  // 6. 🌿 칼림바 포레스트 (Cmaj9 - G6 - Am7 - Fmaj7, 96 BPM)
  kalimba: {
    bpm: 96,
    scale: [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84],
    chords: [
      [60, 64, 67, 74],
      [55, 59, 62, 64],
      [57, 60, 64, 67],
      [53, 57, 60, 64],
    ],
    bass: [48, 43, 45, 41],
    melody: [
      72, 0, 76, 79, 0, 76, 74, 0,
      71, 0, 74, 79, 0, 74, 72, 0,
      69, 0, 72, 76, 0, 79, 76, 74,
      72, 74, 76, 0, 72, 0, 69, 0,
      76, 0, 79, 84, 0, 81, 79, 0,
      74, 0, 79, 83, 0, 79, 74, 0,
      72, 0, 76, 81, 0, 79, 76, 72,
      74, 0, 76, 74, 72, 0, 0, 0,
    ],
    feverArp: [79, 84, 88, 91],
  },

  // 7. ⚡ 네온 신스웨이브 (Am - F - C - G, 104 BPM)
  synthwave: {
    bpm: 104,
    scale: [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84],
    chords: [
      [57, 60, 64],
      [53, 57, 60],
      [48, 52, 55],
      [55, 59, 62],
    ],
    bass: [45, 41, 36, 43],
    melody: [
      69, 0, 72, 0, 76, 0, 79, 76,
      77, 0, 76, 0, 72, 0, 69, 0,
      72, 0, 76, 0, 79, 0, 84, 79,
      74, 0, 76, 74, 71, 0, 67, 0,
      81, 0, 79, 76, 72, 0, 76, 0,
      77, 0, 76, 72, 69, 0, 72, 0,
      79, 0, 76, 72, 76, 79, 84, 0,
      83, 0, 79, 74, 76, 0, 0, 0,
    ],
    feverArp: [81, 84, 88, 91],
  },

  // 8. 👾 8비트 아케이드 (G - D - Em - C, 116 BPM)
  chiptune: {
    bpm: 116,
    scale: [67, 69, 71, 74, 76, 79, 81, 83, 86, 88],
    chords: [
      [55, 59, 62],
      [50, 54, 57],
      [52, 55, 59],
      [48, 52, 55],
    ],
    bass: [43, 38, 40, 36],
    melody: [
      79, 0, 74, 79, 83, 0, 79, 0,
      78, 0, 74, 78, 81, 0, 78, 0,
      76, 0, 71, 76, 79, 78, 76, 74,
      72, 74, 76, 79, 76, 0, 74, 0,
      83, 0, 79, 83, 86, 0, 83, 79,
      81, 0, 78, 81, 83, 0, 81, 78,
      79, 0, 76, 79, 83, 81, 79, 76,
      74, 76, 79, 81, 79, 0, 0, 0,
    ],
    feverArp: [83, 86, 91, 95],
  },

  // ========================
  // 🎬 게임오버 / 대결 결과 전용 리액션 BGM 4곡
  // ========================

  // 9. 🏆 신기록 & 승리 팡파레 (C - G - Am - F, 132 BPM, 빵빠레 브라스 + 축제 아케이드)
  result_victory: {
    bpm: 132,
    scale: [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84],
    chords: [
      [60, 64, 67, 72], // C
      [55, 59, 62, 67], // G
      [57, 60, 64, 69], // Am
      [53, 57, 60, 65], // F
    ],
    bass: [48, 43, 45, 41],
    melody: [
      72, 76, 79, 0, 84, 0, 84, 88,
      86, 0, 83, 79, 83, 0, 86, 0,
      84, 81, 76, 81, 84, 0, 88, 0,
      89, 88, 86, 84, 83, 0, 86, 0,
      84, 0, 88, 91, 0, 88, 84, 79,
      83, 0, 86, 91, 0, 86, 83, 79,
      81, 84, 88, 91, 0, 88, 84, 81,
      86, 88, 86, 83, 84, 0, 0, 0,
    ],
    feverArp: [84, 88, 91, 96],
  },

  // 10. 😜 기록 한참 미달 놀리는 곡 (C - G7 - C - G7, 116 BPM, 빠-빠-빠-빠아아아~ 메롱 트롬본!)
  result_tease: {
    bpm: 116,
    scale: [60, 62, 63, 64, 66, 67, 69, 70, 72, 74, 76],
    chords: [
      [60, 64, 67],
      [55, 59, 62, 65],
      [60, 64, 67],
      [55, 59, 62, 65],
    ],
    bass: [48, 43, 48, 43],
    melody: [
      62, 0, 61, 0, 60, 0, 59, 0,
      0, 0, 0, 0, 72, 76, 72, 0,
      79, 79, 76, 79, 81, 0, 79, 0,
      74, 74, 71, 74, 76, 0, 72, 0,
      76, 75, 76, 79, 0, 76, 72, 0,
      74, 73, 74, 77, 0, 74, 71, 0,
      79, 76, 74, 72, 71, 0, 74, 0,
      72, 0, 67, 0, 60, 0, 0, 0,
    ],
    feverArp: [72, 76, 79, 84],
  },

  // 11. 🥹 기록 코앞 아깝다 발라드 (Am - F - C - G, 84 BPM, 서정적이고 아쉬운 피아노)
  result_close: {
    bpm: 84,
    scale: [57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 76],
    chords: [
      [57, 60, 64, 69],
      [53, 57, 60, 64],
      [48, 52, 55, 60],
      [55, 59, 62, 67],
    ],
    bass: [45, 41, 36, 43],
    melody: [
      76, 0, 74, 72, 71, 0, 69, 0,
      72, 0, 71, 69, 64, 0, 0, 0,
      72, 0, 74, 76, 79, 0, 76, 74,
      71, 0, 74, 71, 67, 0, 0, 0,
      81, 0, 79, 76, 74, 0, 72, 0,
      76, 0, 74, 72, 69, 0, 0, 0,
      72, 74, 76, 0, 74, 0, 71, 0,
      69, 0, 0, 0, 0, 0, 0, 0,
    ],
    feverArp: [76, 79, 81, 84],
  },

  // 12. 🌙 일반 게임오버 쿨다운 재즈 (Dm7 - G7 - Cmaj7 - A7, 92 BPM, 세련된 로즈 라운지)
  result_chill: {
    bpm: 92,
    scale: [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 79],
    chords: [
      [50, 53, 57, 60],
      [55, 59, 62, 65],
      [48, 52, 55, 59],
      [45, 49, 52, 55],
    ],
    bass: [38, 43, 36, 45],
    melody: [
      0, 69, 72, 74, 0, 72, 69, 0,
      0, 71, 74, 77, 0, 74, 71, 0,
      0, 72, 76, 79, 0, 76, 72, 0,
      73, 0, 76, 73, 69, 0, 0, 0,
      0, 74, 77, 76, 74, 0, 72, 0,
      0, 71, 74, 72, 71, 0, 67, 0,
      0, 72, 74, 76, 72, 0, 67, 0,
      69, 0, 71, 72, 0, 0, 0, 0,
    ],
    feverArp: [72, 76, 79, 83],
  },
};

export class BGMPlayer {
  constructor(audioManager) {
    this.audio = audioManager;
    this.prefs = this._loadPrefs();

    this.enabled = this.prefs.bgmEnabled;
    this.mode = this.prefs.bgmMode; // 'random' | 'auto' | trackId
    this.volume = this.prefs.bgmVolume;
    this.skinConfig = null;
    this.inMenu = true;
    this._inResult = false;
    this._savedGameplayTrack = null;
    this.currentGameMode = 'classic';
    this.activeTrackId = this.mode === 'random' || this.mode === 'auto' ? 'sunny_menu' : this.mode;
    this.feverLevel = 0;

    this._running = false;
    this._pausedByVisibility = false;
    this._timerId = null;
    this._step = 0;
    this._nextNoteTime = 0;

    this._currentChordIdx = 0;
    this._lastBeatTime = 0;
    this._currentBeatSec = 60 / 114;

    this._busReady = false;
    this._masterGain = null;
    this._compressor = null;
    this._dryFilter = null;
    this._delaySend = null;
    this._noiseBuf = null;
    this.onStateChange = null;

    this._bindVisibility();
  }

  _loadPrefs() {
    try {
      const raw = localStorage.getItem(AUDIO_PREF_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        const validMode = p.bgmMode === 'random' || p.bgmMode === 'auto' || Boolean(COMPOSITIONS[p.bgmMode]);
        // 기존 'auto' 저장 사용자도 새 'random' 경험 또는 기존 선택 유지
        const migratedMode = p.bgmModeV2 ? (validMode ? p.bgmMode : 'random') : 'random';
        return {
          sfxEnabled: typeof p.sfxEnabled === 'boolean' ? p.sfxEnabled : true,
          vibrateEnabled: typeof p.vibrateEnabled === 'boolean' ? p.vibrateEnabled : true,
          bgmEnabled: typeof p.bgmEnabled === 'boolean' ? p.bgmEnabled : true,
          synesthesia: typeof p.synesthesia === 'boolean' ? p.synesthesia : true,
          bgmMode: migratedMode,
          bgmVolume: typeof p.bgmVolume === 'number' ? Math.max(0, Math.min(1, p.bgmVolume)) : 0.55,
        };
      }
    } catch (_) {}
    return { sfxEnabled: true, vibrateEnabled: true, bgmEnabled: true, synesthesia: true, bgmMode: 'random', bgmVolume: 0.55 };
  }

  savePrefs(sfxEnabled, synesthesia = this.prefs.synesthesia, vibrateEnabled = this.prefs.vibrateEnabled) {
    this.prefs.synesthesia = Boolean(synesthesia);
    this.prefs.vibrateEnabled = Boolean(vibrateEnabled);
    try {
      localStorage.setItem(
        AUDIO_PREF_KEY,
        JSON.stringify({
          sfxEnabled: Boolean(sfxEnabled),
          vibrateEnabled: this.prefs.vibrateEnabled,
          bgmEnabled: this.enabled,
          synesthesia: this.prefs.synesthesia,
          bgmMode: this.mode,
          bgmModeV2: true,
          bgmVolume: this.volume,
        })
      );
    } catch (_) {}
  }

  getActiveTrackMeta() {
    const res = Object.values(RESULT_BGM_META).find((r) => r.id === this.activeTrackId);
    if (res) return res;
    return BGM_TRACKS.find((t) => t.id === this.activeTrackId) || BGM_TRACKS[0];
  }

  /**
   * 🎬 게임오버 / 대결 결과 리액션 BGM 즉시 전환!
   * outcome: 'victory' | 'tease' | 'close' | 'chill'
   */
  enterResultTheme(outcome = 'chill') {
    const meta = RESULT_BGM_META[outcome] || RESULT_BGM_META.chill;
    if (!this._inResult) {
      this._savedGameplayTrack = this.activeTrackId;
    }
    this._inResult = true;
    this.inMenu = false;
    this.feverLevel = 0;
    this.activeTrackId = meta.id;
    this._step = 0;
    if (this._ctx && this._running) {
      this._nextNoteTime = Math.min(this._nextNoteTime, this._ctx.currentTime + 0.04);
      this._currentBeatSec = 60 / (COMPOSITIONS[meta.id]?.bpm || 100);
    }
    if (this.enabled) {
      this.start();
    }
    this._notifyState();
    return meta;
  }

  /**
   * 💣 아이템 이어하기 / 되돌리기 시 결과 BGM 종료하고 원래 게임 BGM 복귀
   */
  exitResultTheme() {
    if (!this._inResult) return;
    this._inResult = false;
    const restore =
      this._savedGameplayTrack && COMPOSITIONS[this._savedGameplayTrack]
        ? this._savedGameplayTrack
        : this.mode === 'auto'
          ? resolveTrackForSkin(this.skinConfig)
          : COMPOSITIONS[this.mode]
            ? this.mode
            : 'sunny_menu';
    this.activeTrackId = restore;
    this._step = 0;
    if (this._ctx && this._running) {
      this._nextNoteTime = Math.min(this._nextNoteTime, this._ctx.currentTime + 0.05);
    }
    this._notifyState();
  }

  /**
   * 🎉 메인 화면 진입 시 경쾌한 메인 테마 재생 (수동 고정 모드가 아닌 경우)
   */
  enterMenuTheme() {
    this.inMenu = true;
    this._inResult = false;
    if (this.mode === 'random' || this.mode === 'auto') {
      if (this.activeTrackId !== 'sunny_menu') {
        this.activeTrackId = 'sunny_menu';
        this._step = 0;
      }
    } else if (COMPOSITIONS[this.mode]) {
      this.activeTrackId = this.mode;
      this._step = 0;
    }
    if (this.enabled && this._running) {
      this._currentBeatSec = 60 / (COMPOSITIONS[this.activeTrackId]?.bpm || 114);
    }
    this._notifyState();
  }

  /**
   * 🎲 게임 모드 진입 / 새 판 / 보스 라운드 시 감정별 BGM 랜덤 로테이션!
   */
  enterGameMode(gameMode, isBoss = false) {
    this.inMenu = false;
    this._inResult = false;
    this.currentGameMode = gameMode || 'classic';
    if (this.mode === 'auto') {
      const next = resolveTrackForSkin(this.skinConfig);
      if (next !== this.activeTrackId) {
        this.activeTrackId = next;
        this._step = 0;
      }
      return this.getActiveTrackMeta();
    }
    if (this.mode !== 'random') {
      if (COMPOSITIONS[this.mode] && this.activeTrackId !== this.mode) {
        this.activeTrackId = this.mode;
        this._step = 0;
      }
      return this.getActiveTrackMeta();
    }

    const poolKey = gameMode === 'roguelike' && isBoss ? 'roguelikeBoss' : gameMode;
    const pool = MODE_RANDOM_POOLS[poolKey] || MODE_RANDOM_POOLS.classic;
    const filtered = pool.filter((id) => id !== this.activeTrackId);
    const candidates = filtered.length > 0 ? filtered : pool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    this.activeTrackId = picked;
    this._step = 0;
    return this.getActiveTrackMeta();
  }

  shuffleNow() {
    this._inResult = false;
    const allIds = BGM_TRACKS.map((t) => t.id).filter((id) => id !== this.activeTrackId);
    this.activeTrackId = allIds[Math.floor(Math.random() * allIds.length)];
    this._step = 0;
    if (this.enabled) this.start();
    return this.getActiveTrackMeta();
  }

  getHarmonyState() {
    const comp = COMPOSITIONS[this.activeTrackId] || COMPOSITIONS.sunny_menu;
    const idx = this._currentChordIdx % comp.chords.length;
    return {
      isPlaying: this._running && this.enabled,
      trackId: this.activeTrackId,
      chord: comp.chords[idx],
      bass: comp.bass[idx],
      scale: comp.scale,
      bpm: comp.bpm,
      beatPulse: this.getBeatPulse(),
    };
  }

  getBeatPulse() {
    if (!this._running || !this.enabled || !this._ctx || !this._lastBeatTime) return 0;
    const elapsed = this._ctx.currentTime - this._lastBeatTime;
    if (elapsed < 0 || elapsed > this._currentBeatSec * 1.2) return 0;
    const norm = Math.max(0, 1 - elapsed / (this._currentBeatSec * 0.72));
    return norm * norm;
  }

  _bindVisibility() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this._running) {
          this._pausedByVisibility = true;
          this._stopScheduler(true);
        }
      } else if (this._pausedByVisibility) {
        this._pausedByVisibility = false;
        if (this.enabled) this.start();
      }
    });
  }

  isAudible() {
    return Boolean(this.enabled && this._running && this._ctx && this._ctx.state === 'running');
  }

  _notifyState() {
    if (typeof this.onStateChange === 'function') {
      this.onStateChange(this.isAudible());
    }
  }

  _ensureBus() {
    const ctx = this.audio.getContext();
    if (!ctx) return null;
    if (this._busReady && this._ctx === ctx) return ctx;

    this._ctx = ctx;
    this._masterGain = ctx.createGain();
    this._masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    // 모바일 스피커에서도 또렷하고 클리핑 없는 다이내믹 컴프레서
    if (typeof ctx.createDynamicsCompressor === 'function') {
      this._compressor = ctx.createDynamicsCompressor();
      this._compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      this._compressor.knee.setValueAtTime(18, ctx.currentTime);
      this._compressor.ratio.setValueAtTime(4, ctx.currentTime);
      this._compressor.attack.setValueAtTime(0.005, ctx.currentTime);
      this._compressor.release.setValueAtTime(0.15, ctx.currentTime);
      this._masterGain.connect(this._compressor);
      this._compressor.connect(ctx.destination);
    } else {
      this._masterGain.connect(ctx.destination);
    }

    ctx.addEventListener('statechange', () => {
      if (ctx.state === 'running' && this._running && this.enabled) {
        this._nextNoteTime = ctx.currentTime + 0.04;
        this._masterGain.gain.cancelScheduledValues(ctx.currentTime);
        this._masterGain.gain.setTargetAtTime(this._effectiveGain(), ctx.currentTime, 0.12);
      }
      this._notifyState();
    });

    this._dryFilter = ctx.createBiquadFilter();
    this._dryFilter.type = 'lowpass';
    this._dryFilter.frequency.setValueAtTime(3400, ctx.currentTime);
    this._dryFilter.connect(this._masterGain);

    const delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.32, ctx.currentTime);
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.setValueAtTime(1450, ctx.currentTime);
    const feedback = ctx.createGain();
    feedback.gain.setValueAtTime(0.24, ctx.currentTime);
    const wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(0.24, ctx.currentTime);

    this._delaySend = ctx.createGain();
    this._delaySend.gain.setValueAtTime(0.45, ctx.currentTime);
    this._delaySend.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(delay);
    delayFilter.connect(wetGain);
    wetGain.connect(this._masterGain);

    const len = Math.floor(ctx.sampleRate * 0.25);
    this._noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = this._noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;

    this._busReady = true;
    return ctx;
  }

  setSkinConfig(skinConfig) {
    this.skinConfig = skinConfig;
    if (this.mode === 'auto' && !this.inMenu) {
      const nextTrack = resolveTrackForSkin(skinConfig);
      if (nextTrack !== this.activeTrackId) {
        this.activeTrackId = nextTrack;
        this._step = 0;
      }
    }
  }

  setFever(combo) {
    this.feverLevel = combo >= 2 ? Math.min(3, combo - 1) : 0;
  }

  setMode(mode) {
    if (mode !== 'random' && mode !== 'auto' && !COMPOSITIONS[mode]) return;
    this.mode = mode;
    if (mode === 'random') {
      if (this.inMenu) this.enterMenuTheme();
      else this.enterGameMode(this.currentGameMode, false);
    } else if (mode === 'auto') {
      this.activeTrackId = this.inMenu ? 'sunny_menu' : resolveTrackForSkin(this.skinConfig);
      this._step = 0;
    } else {
      this.activeTrackId = mode;
      this._step = 0;
    }
    this.savePrefs(this.audio.enabled);
    if (this.enabled) this.start();
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    this.savePrefs(this.audio.enabled);
    if (this.enabled) this.start();
    else this._stopScheduler(false);
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val)));
    this.savePrefs(this.audio.enabled);
    if (this._busReady && this._ctx && this._running) {
      this._masterGain.gain.setTargetAtTime(this._effectiveGain(), this._ctx.currentTime, 0.04);
    }
  }

  _effectiveGain() {
    return Math.max(0.0001, this.volume * 0.88);
  }

  tryAutoStart() {
    if (!this.enabled) return;
    this.start();
  }

  unlockAndMaybeStart() {
    if (!this.enabled) return Promise.resolve(false);
    const unlockP = this.audio.unlock();
    this.start();
    if (unlockP && typeof unlockP.then === 'function') {
      return unlockP.then((ok) => {
        if (ok && this.enabled && this._ctx && this._running) {
          this._nextNoteTime = this._ctx.currentTime + 0.04;
          this._masterGain.gain.cancelScheduledValues(this._ctx.currentTime);
          this._masterGain.gain.setTargetAtTime(this._effectiveGain(), this._ctx.currentTime, 0.12);
          this._notifyState();
        }
        return this.isAudible();
      });
    }
    return Promise.resolve(this.isAudible());
  }

  start() {
    if (!this.enabled) return;
    const ctx = this._ensureBus();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume()
        .then(() => {
          if (ctx.state === 'running' && this._running && this.enabled) {
            this._nextNoteTime = ctx.currentTime + 0.04;
            this._masterGain.gain.cancelScheduledValues(ctx.currentTime);
            this._masterGain.gain.setTargetAtTime(this._effectiveGain(), ctx.currentTime, 0.12);
          }
          this._notifyState();
        })
        .catch(() => {});
    }
    if (ctx.state === 'running') {
      this._masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this._masterGain.gain.setTargetAtTime(this._effectiveGain(), ctx.currentTime, 0.14);
    }
    if (!this._running) {
      this._running = true;
      this._nextNoteTime = ctx.currentTime + 0.06;
      this._timerId = setInterval(() => this._scheduler(), 45);
    }
    this._notifyState();
  }

  _stopScheduler(immediate = false) {
    this._running = false;
    if (this._timerId) {
      clearInterval(this._timerId);
      this._timerId = null;
    }
    if (this._busReady && this._ctx) {
      const now = this._ctx.currentTime;
      this._masterGain.gain.cancelScheduledValues(now);
      if (immediate) this._masterGain.gain.setValueAtTime(0.0001, now);
      else this._masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
    }
    this._notifyState();
  }

  _scheduler() {
    if (!this._running || !this._ctx) return;
    // 브라우저 오디오 잠금 상태(suspended)에서는 노트를 미리 쌓아두지 않고 대기
    if (this._ctx.state !== 'running') {
      this._nextNoteTime = this._ctx.currentTime + 0.05;
      return;
    }
    // 백그라운드 복귀 등으로 시간이 크게 벌어졌으면 현재 시점으로 깔끔하게 재정렬
    if (this._nextNoteTime < this._ctx.currentTime - 0.25) {
      this._nextNoteTime = this._ctx.currentTime + 0.04;
    }
    const lookahead = 0.16;
    while (this._nextNoteTime < this._ctx.currentTime + lookahead) {
      this._scheduleStep(this._step, this._nextNoteTime);
      const comp = COMPOSITIONS[this.activeTrackId] || COMPOSITIONS.sunny_menu;
      const eighthSec = 60 / comp.bpm / 2;
      this._nextNoteTime += eighthSec;
      this._step = (this._step + 1) % 64;
    }
  }

  _playVoice({ freq, time, dur, type = 'sine', vol = 0.12, attack = 0.015, sendDelay = true, filterHz = null }) {
    const ctx = this._ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    if (filterHz) {
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(filterHz, time);
      osc.connect(flt);
      flt.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(this._dryFilter);
    if (sendDelay) gain.connect(this._delaySend);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  // 🎺 트롬본 글리산도(빠아아아~) & 카툰 휘슬 피치 슬라이드 신스
  _playSlideVoice({ startFreq, endFreq, time, dur, type = 'sawtooth', vol = 0.11, attack = 0.015, sendDelay = true, filterHz = 1350 }) {
    const ctx = this._ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), time + dur * 0.92);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + attack);
    gain.gain.setValueAtTime(vol * 0.9, time + dur * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    if (filterHz) {
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(filterHz, time);
      osc.connect(flt);
      flt.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(this._dryFilter);
    if (sendDelay) gain.connect(this._delaySend);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  _playKick(time, vol = 0.22, pitch = 115) {
    const ctx = this._ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, time);
    osc.frequency.exponentialRampToValueAtTime(36, time + 0.11);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

    osc.connect(gain);
    gain.connect(this._dryFilter);
    osc.start(time);
    osc.stop(time + 0.16);
  }

  _playHat(time, vol = 0.045, hpHz = 5200, dur = 0.05) {
    const ctx = this._ctx;
    const src = ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = 'highpass';
    flt.frequency.setValueAtTime(hpHz, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    src.connect(flt);
    flt.connect(gain);
    gain.connect(this._dryFilter);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  _scheduleStep(step, time) {
    const trackId = this.activeTrackId;
    const comp = COMPOSITIONS[trackId] || COMPOSITIONS.sunny_menu;
    const eighth = 60 / comp.bpm / 2;
    const barStep = step % 8;
    const chordIdx = Math.floor(step / 8) % 4;
    this._currentChordIdx = chordIdx;
    this._currentBeatSec = 60 / comp.bpm;
    if (barStep % 2 === 0) this._lastBeatTime = time;

    const chord = comp.chords[chordIdx];
    const bassMidi = comp.bass[chordIdx];
    const melMidi = comp.melody[step];

    if (trackId === 'sunny_menu') {
      // 🎉 경쾌한 메인 팝 아케이드: 산뜻한 촙 코드 + 워킹 베이스 + 반짝이는 벨 멜로디
      if (barStep === 0 || barStep === 3 || barStep === 6) {
        chord.forEach((m, i) => {
          this._playVoice({
            freq: midiToFreq(m),
            time: time + i * 0.01,
            dur: eighth * 1.4,
            type: 'triangle',
            vol: 0.07,
            attack: 0.008,
            filterHz: 2300,
          });
        });
      }
      if (barStep === 0 || barStep === 4) {
        this._playVoice({
          freq: midiToFreq(bassMidi + (barStep === 4 ? 7 : 0)),
          time,
          dur: eighth * 2.2,
          type: 'sine',
          vol: 0.16,
          attack: 0.01,
          sendDelay: false,
        });
      }
      if (melMidi > 0) {
        this._playVoice({ freq: midiToFreq(melMidi), time, dur: eighth * 1.7, type: 'triangle', vol: 0.125, attack: 0.007, filterHz: 2600 });
        this._playVoice({ freq: midiToFreq(melMidi + 12), time, dur: eighth * 0.9, type: 'sine', vol: 0.04, attack: 0.006 });
      }
      if (barStep === 0 || barStep === 4) this._playKick(time, 0.18, 128);
      if (barStep === 2 || barStep === 6) this._playHat(time, 0.048, 3200, 0.065);
      else if (barStep % 2 === 1) this._playHat(time, 0.02, 6800, 0.03);
    } else if (trackId === 'comical') {
      // 🤡 익살 코믹: 쿵-짝-쿵-짝 튜바 베이스 + 톡톡 튀는 실로폰/클라리넷 스타카토
      if (barStep % 2 === 0) {
        const shift = barStep === 2 || barStep === 6 ? 7 : 0;
        this._playVoice({
          freq: midiToFreq(bassMidi + shift),
          time,
          dur: eighth * 0.85,
          type: 'triangle',
          vol: 0.17,
          attack: 0.006,
          sendDelay: false,
          filterHz: 600,
        });
      } else {
        // 익살스러운 오프비트 짝! 화음
        chord.forEach((m) => {
          this._playVoice({
            freq: midiToFreq(m),
            time,
            dur: eighth * 0.55,
            type: 'triangle',
            vol: 0.06,
            attack: 0.005,
            filterHz: 1800,
            sendDelay: false,
          });
        });
      }
      if (melMidi > 0) {
        // 실로폰처럼 짧고 경쾌하게 톡톡!
        this._playVoice({ freq: midiToFreq(melMidi), time, dur: eighth * 0.95, type: 'triangle', vol: 0.135, attack: 0.004, filterHz: 2800 });
      }
      if (barStep === 0 || barStep === 4) this._playKick(time, 0.14, 145);
      if (barStep === 2 || barStep === 6) this._playHat(time, 0.04, 4200, 0.04);
    } else if (trackId === 'thriller') {
      // 🕵️ 긴장 스릴러: 8비트 맥박 베이스 + 긴박한 스타카토 현악 신스 + 시계 틱톡
      const pulseNote = barStep % 2 === 0 ? bassMidi : bassMidi + 12;
      this._playVoice({
        freq: midiToFreq(pulseNote),
        time,
        dur: eighth * 0.72,
        type: 'sawtooth',
        vol: 0.095,
        attack: 0.005,
        sendDelay: false,
        filterHz: 650,
      });
      if (barStep === 0 || barStep === 3 || barStep === 6) {
        chord.forEach((m) => {
          this._playVoice({
            freq: midiToFreq(m + 12),
            time,
            dur: eighth * 0.65,
            type: 'sawtooth',
            vol: 0.042,
            attack: 0.006,
            filterHz: 1450,
          });
        });
      }
      if (melMidi > 0) {
        this._playVoice({ freq: midiToFreq(melMidi), time, dur: eighth * 1.15, type: 'sawtooth', vol: 0.075, attack: 0.008, filterHz: 1950 });
      }
      if (barStep === 0 || barStep === 3 || barStep === 4) this._playKick(time, 0.21, 108);
      this._playHat(time, barStep % 2 === 0 ? 0.042 : 0.022, 5800, 0.032);
    } else if (trackId === 'spooky') {
      // 👻 오싹 공포 미스터리: 깊은 유령 드론 + 유리 오르골 벨 + 먼 종소리 에코
      if (barStep === 0) {
        this._playVoice({
          freq: midiToFreq(bassMidi),
          time,
          dur: eighth * 7.8,
          type: 'sine',
          vol: 0.17,
          attack: 0.22,
          sendDelay: false,
        });
        chord.forEach((m) => {
          this._playVoice({
            freq: midiToFreq(m),
            time,
            dur: eighth * 7.2,
            type: 'triangle',
            vol: 0.052,
            attack: 0.28,
            filterHz: 900,
          });
        });
      }
      if (melMidi > 0) {
        // 차갑고 맑은 유령 오르골 (sine + 미묘한 고배음)
        this._playVoice({ freq: midiToFreq(melMidi), time, dur: eighth * 2.8, type: 'sine', vol: 0.125, attack: 0.008 });
        this._playVoice({ freq: midiToFreq(melMidi + 12), time, dur: eighth * 1.5, type: 'sine', vol: 0.035, attack: 0.005 });
      }
      if (barStep === 0) this._playKick(time, 0.12, 72);
      if (barStep === 4) this._playHat(time, 0.018, 2800, 0.09);
    } else if (trackId === 'lofi') {
      if (barStep === 0 || barStep === 5) {
        const dur = barStep === 0 ? eighth * 4.5 : eighth * 2.8;
        const vol = barStep === 0 ? 0.09 : 0.055;
        chord.forEach((m, i) => {
          this._playVoice({ freq: midiToFreq(m), time: time + i * 0.018, dur, type: 'triangle', vol, attack: 0.025, filterHz: 1450 });
        });
      }
      if (barStep === 0 || barStep === 4) {
        this._playVoice({ freq: midiToFreq(bassMidi), time, dur: eighth * 3.4, type: 'sine', vol: 0.16, attack: 0.03, sendDelay: false });
      }
      if (melMidi > 0) {
        this._playVoice({ freq: midiToFreq(melMidi), time, dur: eighth * 2.4, type: 'sine', vol: 0.13, attack: 0.012 });
      }
      if (barStep === 0 || barStep === 5) this._playKick(time, 0.15, 98);
      if (barStep === 2 || barStep === 6) this._playHat(time, 0.035, 3600, 0.065);
      else if (barStep % 2 === 1) this._playHat(time, 0.016, 6200, 0.035);
    } else if (trackId === 'kalimba') {
      const arpNote = chord[barStep % chord.length];
      this._playVoice({ freq: midiToFreq(arpNote), time, dur: eighth * 2.2, type: 'sine', vol: 0.085, attack: 0.006 });
      if (barStep === 0) {
        this._playVoice({ freq: midiToFreq(bassMidi), time, dur: eighth * 6.5, type: 'sine', vol: 0.15, attack: 0.03, sendDelay: false });
      }
      if (melMidi > 0) {
        this._playVoice({ freq: midiToFreq(melMidi), time, dur: eighth * 2.1, type: 'triangle', vol: 0.11, attack: 0.005, filterHz: 2200 });
      }
      if (barStep === 0 || barStep === 4) this._playKick(time, 0.1, 130);
      if (barStep === 2 || barStep === 6) this._playHat(time, 0.022, 4800, 0.04);
    } else if (trackId === 'synthwave') {
      const octaveBump = barStep % 2 === 1 ? 12 : 0;
      this._playVoice({ freq: midiToFreq(bassMidi + octaveBump), time, dur: eighth * 0.92, type: 'sawtooth', vol: 0.085, attack: 0.008, sendDelay: false, filterHz: 720 });
      if (barStep === 0) {
        chord.forEach((m) => {
          this._playVoice({ freq: midiToFreq(m), time, dur: eighth * 7.5, type: 'triangle', vol: 0.065, attack: 0.12, filterHz: 1500 });
        });
      }
      if (melMidi > 0) {
        this._playVoice({ freq: midiToFreq(melMidi), time, dur: eighth * 1.9, type: 'sawtooth', vol: 0.075, attack: 0.015, filterHz: 2100 });
      }
      if (barStep === 0 || barStep === 4) this._playKick(time, 0.22, 125);
      if (barStep === 2 || barStep === 6) this._playHat(time, 0.06, 2200, 0.1);
      else this._playHat(time, 0.02, 6500, 0.03);
    } else if (trackId === 'result_victory') {
      // 🏆 신기록 & 승리 챔프 팡파레! 브라스 코드 + 팡파레 리드 + 축제 벨 아르페지오
      if (barStep === 0 || barStep === 3 || barStep === 6) {
        chord.forEach((m, i) => {
          this._playVoice({
            freq: midiToFreq(m),
            time: time + i * 0.008,
            dur: eighth * 1.5,
            type: 'sawtooth',
            vol: 0.055,
            attack: 0.008,
            filterHz: 2400,
          });
        });
      }
      if (barStep === 0 || barStep === 2 || barStep === 4 || barStep === 6) {
        const shift = barStep === 4 ? 7 : barStep === 6 ? 12 : 0;
        this._playVoice({
          freq: midiToFreq(bassMidi + shift),
          time,
          dur: eighth * 1.15,
          type: 'triangle',
          vol: 0.17,
          attack: 0.006,
          sendDelay: false,
        });
      }
      if (melMidi > 0) {
        this._playVoice({ freq: midiToFreq(melMidi), time, dur: eighth * 1.75, type: 'sawtooth', vol: 0.085, attack: 0.006, filterHz: 2800 });
        this._playVoice({ freq: midiToFreq(melMidi + 12), time, dur: eighth * 1.1, type: 'sine', vol: 0.048, attack: 0.004 });
      }
      if (barStep % 2 === 1) {
        const bell = comp.feverArp[(step + barStep) % comp.feverArp.length];
        this._playVoice({ freq: midiToFreq(bell), time, dur: eighth * 0.85, type: 'sine', vol: 0.038, attack: 0.004 });
      }
      if (barStep === 0 || barStep === 4) this._playKick(time, 0.21, 138);
      if (barStep === 2 || barStep === 6) this._playHat(time, 0.06, 2600, 0.085);
      else this._playHat(time, 0.025, 6500, 0.03);
    } else if (trackId === 'result_tease') {
      // 😜 메롱 트롬본: 첫 12스텝 "빠~ 빠~ 빠~ 빠아아아아~" 슬라이드 트롬본 + 깐죽대는 쿵짝 카툰 행진!
      if (step === 0 || step === 2 || step === 4) {
        const f = midiToFreq(melMidi);
        this._playSlideVoice({ startFreq: f * 1.03, endFreq: f * 0.985, time, dur: eighth * 1.75, type: 'sawtooth', vol: 0.125, filterHz: 1150 });
        this._playVoice({ freq: midiToFreq(bassMidi), time, dur: eighth * 1.4, type: 'triangle', vol: 0.15, sendDelay: false, filterHz: 520 });
      } else if (step === 6) {
        const fStart = midiToFreq(59);
        const fEnd = midiToFreq(55.2);
        this._playSlideVoice({ startFreq: fStart, endFreq: fEnd, time, dur: eighth * 5.2, type: 'sawtooth', vol: 0.135, filterHz: 1050 });
        this._playSlideVoice({ startFreq: fStart * 0.5, endFreq: fEnd * 0.5, time, dur: eighth * 5.2, type: 'triangle', vol: 0.14, sendDelay: false, filterHz: 460 });
      } else if (step >= 12) {
        if (barStep % 2 === 0) {
          const shift = barStep === 2 || barStep === 6 ? 7 : 0;
          this._playVoice({ freq: midiToFreq(bassMidi + shift), time, dur: eighth * 0.8, type: 'triangle', vol: 0.16, attack: 0.005, sendDelay: false, filterHz: 560 });
        } else {
          chord.forEach((m) => {
            this._playVoice({ freq: midiToFreq(m), time, dur: eighth * 0.48, type: 'triangle', vol: 0.055, attack: 0.004, filterHz: 1700, sendDelay: false });
          });
        }
        if (melMidi > 0) {
          if (step === 12 || step === 28 || step === 56) {
            const f = midiToFreq(melMidi);
            this._playSlideVoice({ startFreq: f * 0.9, endFreq: f * 1.06, time, dur: eighth * 0.85, type: 'triangle', vol: 0.13, filterHz: 2400 });
          } else {
            this._playVoice({ freq: midiToFreq(melMidi), time, dur: eighth * 0.85, type: 'square', vol: 0.055, attack: 0.004, filterHz: 1650 });
            this._playVoice({ freq: midiToFreq(melMidi), time, dur: eighth * 0.8, type: 'triangle', vol: 0.085, attack: 0.004, filterHz: 2400 });
          }
        }
        if (barStep === 0 || barStep === 4) this._playKick(time, 0.13, 152);
        if (barStep === 2 || barStep === 6) this._playHat(time, 0.042, 4600, 0.038);
      }
    } else if (trackId === 'result_close') {
      // 🥹 아깝다 발라드: 따뜻한 서정 피아노 + 잔잔한 스트링 패드
      if (barStep === 0) {
        this._playVoice({ freq: midiToFreq(bassMidi), time, dur: eighth * 7.4, type: 'sine', vol: 0.17, attack: 0.06, sendDelay: false });
        chord.forEach((m, i) => {
          this._playVoice({ freq: midiToFreq(m), time: time + i * 0.035, dur: eighth * 7.0, type: 'triangle', vol: 0.062, attack: 0.08, filterHz: 1350 });
        });
      }
      if (barStep === 4) {
        this._playVoice({ freq: midiToFreq(chord[1]), time, dur: eighth * 3.0, type: 'sine', vol: 0.055, attack: 0.04 });
      }
      if (melMidi > 0) {
        this._playVoice({ freq: midiToFreq(melMidi), time, dur: eighth * 2.8, type: 'sine', vol: 0.14, attack: 0.014 });
        this._playVoice({ freq: midiToFreq(melMidi), time, dur: eighth * 1.6, type: 'triangle', vol: 0.048, attack: 0.02, filterHz: 1600 });
      }
      if (barStep === 0) this._playKick(time, 0.11, 88);
      if (barStep === 4) this._playHat(time, 0.022, 3400, 0.075);
    } else if (trackId === 'result_chill') {
      // 🌙 쿨다운 재즈 라운지: 부드러운 로즈 코드 + 워킹 베이스 + 브러시 하이햇
      if (barStep === 0 || barStep === 5) {
        chord.forEach((m, i) => {
          this._playVoice({ freq: midiToFreq(m), time: time + i * 0.016, dur: eighth * 3.6, type: 'triangle', vol: 0.07, attack: 0.02, filterHz: 1550 });
        });
      }
      if (barStep % 2 === 0) {
        const walk = [0, 4, 7, 5][Math.floor(barStep / 2) % 4];
        this._playVoice({ freq: midiToFreq(bassMidi + walk), time, dur: eighth * 1.8, type: 'sine', vol: 0.15, attack: 0.015, sendDelay: false });
      }
      if (melMidi > 0) {
        this._playVoice({ freq: midiToFreq(melMidi), time, dur: eighth * 2.2, type: 'sine', vol: 0.125, attack: 0.01 });
      }
      if (barStep === 0 || barStep === 4) this._playKick(time, 0.12, 96);
      if (barStep === 2 || barStep === 6) this._playHat(time, 0.032, 4200, 0.07);
      else if (barStep % 2 === 1) this._playHat(time, 0.015, 6200, 0.035);
    } else {
      const bassShift = barStep % 4 === 2 ? 7 : 0;
      this._playVoice({ freq: midiToFreq(bassMidi + bassShift), time, dur: eighth * 0.85, type: 'triangle', vol: 0.14, attack: 0.005, sendDelay: false });
      if (barStep === 0 || barStep === 3 || barStep === 6) {
        const arpNote = chord[barStep % chord.length];
        this._playVoice({ freq: midiToFreq(arpNote), time, dur: eighth * 0.9, type: 'square', vol: 0.038, attack: 0.004, filterHz: 1650 });
      }
      if (melMidi > 0) {
        this._playVoice({ freq: midiToFreq(melMidi), time, dur: eighth * 1.25, type: 'square', vol: 0.055, attack: 0.005, filterHz: 1950 });
      }
      if (barStep === 0 || barStep === 4) this._playKick(time, 0.16, 135);
      if (barStep === 2 || barStep === 6) this._playHat(time, 0.048, 3400, 0.06);
    }

    if (this.feverLevel >= 1 && barStep % 2 === 1) {
      const fNote = comp.feverArp[(step + this.feverLevel) % comp.feverArp.length];
      this._playVoice({ freq: midiToFreq(fNote), time, dur: eighth * 1.4, type: 'sine', vol: 0.045 + this.feverLevel * 0.012, attack: 0.008 });
    }
  }
}
