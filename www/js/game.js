import { generateTray, SHAPES, PALETTE } from './shapes.js';
import { getRoundSpec, pickRelicChoices, RELIC_MAP } from './relics.js';
import { getTodayKey, getDailySpec, createSeededRng, DailyCalendarStore } from './daily.js';
import { AchievementManager } from './achievements.js';
import { DailyMissionManager, PlayerProfileStore } from './missions.js';

export const AI_BOT_PROFILES = {
  easy: {
    id: 'easy',
    name: '🟢 슬라임 봇',
    badge: 'Lv.1 입문',
    desc: '천천히 점수를 쌓고 가끔 1칸 얼음 공격',
    duration: 60,
    minInterval: 2.0,
    maxInterval: 3.1,
    minPts: 8,
    maxPts: 24,
    lineChance: 0.24,
    multiChance: 0.16,
    attackCooldown: 14,
  },
  normal: {
    id: 'normal',
    name: '🔵 비트 봇',
    badge: 'Lv.2 실전',
    desc: '꾸준한 콤보와 2칸 얼음 공격으로 압박',
    duration: 60,
    minInterval: 1.4,
    maxInterval: 2.3,
    minPts: 14,
    maxPts: 36,
    lineChance: 0.38,
    multiChance: 0.28,
    attackCooldown: 10,
  },
  hard: {
    id: 'hard',
    name: '🔴 마스터 봇',
    badge: 'Lv.3 고수',
    desc: '초고속 폭풍 콤보 & 강력한 연쇄 얼음 공격!',
    duration: 60,
    minInterval: 0.95,
    maxInterval: 1.65,
    minPts: 22,
    maxPts: 54,
    lineChance: 0.52,
    multiChance: 0.42,
    attackCooldown: 7.5,
  },
};

const SAVE_KEYS = {
  classic: 'block_pop_save_v1',
  roguelike: 'block_pop_rogue_v1',
  daily: 'block_pop_daily_v1',
  timeattack: 'block_pop_timeattack_v1',
};
const META_KEY = 'block_pop_meta_v1';
const TUTORIAL_KEY = 'block_pop_tutorial_v1';
const GRID_SIZE = 8;
const INITIAL_UNDOS = 2;
const MAX_ITEM_COUNT = 5;
const TIMEATTACK_START = 60.0;
const TIMEATTACK_MAX = 90.0;

export const INITIAL_ITEMS = {
  rotate: 3,
  bomb3: 2,
  bomb5: 1,
  reroll: 2,
  laser: 1,
};

const ITEM_META = {
  rotate: { name: '회전', icon: '🔄' },
  bomb3: { name: '3×3 폭탄', icon: '💣' },
  bomb5: { name: '5×5 폭탄', icon: '🧨' },
  reroll: { name: '블록교체', icon: '🎲' },
  laser: { name: '십자레이저', icon: '⚡' },
};

export class BlockPuzzleGame {
  constructor(canvas, renderer, audio, uiCallbacks) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.audio = audio;
    this.ui = uiCallbacks;

    this.board = this._emptyBoard();
    this.iceGrid = this._emptyBoolGrid();
    this.lockedGrid = this._emptyBoolGrid();
    this.tray = [null, null, null];
    this.trayFitFlags = [true, true, true];

    this.mode = 'classic'; // 'classic' | 'roguelike' | 'daily'
    this.round = 1;
    this.roundScore = 0;
    this.roundTarget = 0;
    this.movesLeft = 0;
    this.bossMod = null;
    this.relics = [];
    this.awaitingRelic = false;
    this.pendingRelicChoices = [];

    // 일일 챌린지, 업적, 데일리 미션 & 전적
    this.dailyCalendar = new DailyCalendarStore();
    this.achievements = new AchievementManager();
    this.missions = new DailyMissionManager();
    this.profile = new PlayerProfileStore();
    this.dailyDate = getTodayKey();
    this.dailyTarget = 0;
    this.dailyClearedThisRun = false;
    this._dailyRng = null;

    // ⏱️ 타임어택 모드 상태
    this.timeLeft = TIMEATTACK_START;
    this.timeStarted = false;
    this.timeElapsed = 0;
    this._lastTickSec = 11;
    this._timeUiAccum = 0;

    // ⚔️ 1:1 유저 대결(PvP) 상태
    this.pvp = null;
    this._pvpRng = null;

    this.score = 0;
    this.bestScore = 0;
    this.bestCombo = 0;
    this.comboRecordToBeat = 0;
    this.linesCleared = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboGrace = 0;
    this.undosLeft = INITIAL_UNDOS;
    this.items = { ...INITIAL_ITEMS };
    this.activeItem = null; // null | 'rotate' | 'bomb3' | 'bomb5' | 'laser'
    this.itemTarget = null; // { row, col }
    this._itemAiming = false;

    this.undoHistory = [];
    this.isGameOver = false;
    this.beatBestThisRun = false;
    this._prevBestAtStart = 0;
    this._celebratedNewBest = false;
    this.facesEnabled = true;
    this.tutorialDone = this._loadTutorialDone();
    this.forceTutorial = false;

    // 드래그 및 이펙트 상태
    this.drag = null;
    this.hoverPos = null;
    this.hoverClear = null;
    this.particles = [];
    this.clearAnims = [];
    this.placeAnims = [];
    this.ripples = [];
    this.waveRipples = [];
    this.embers = [];
    this.scoreOrbs = [];
    this.lineBeams = [];
    this.starbursts = [];
    this.floatingTexts = [];
    this.banner = null;
    this.screenFlash = { alpha: 0, color: '#ffffff' };
    this.returnAnim = null;
    this.trayWobble = [0, 0, 0];
    this.shake = 0;
    this.dropKickY = 0;
    this._emberTimer = 0;

    this._lastTime = performance.now();
    this._rafId = null;

    this._loadMeta();
    this._bindInput();
    if (!this._loadSave(this.mode)) {
      this.newGame(false);
    } else {
      this._recomputeTrayFits();
      this._checkAchievements({
        score: Math.max(this.score, this.bestScore),
        combo: Math.max(this.maxCombo, this.bestCombo),
        rogueRound: this.mode === 'roguelike' ? this.round : 1,
        dailyClears: this.dailyCalendar.getTotalStamps(),
      }, true);
      this._syncUI(false);
      if (this.awaitingRelic && this.pendingRelicChoices.length > 0 && this.ui.onRelicChoices) {
        this.ui.onRelicChoices(this.pendingRelicChoices, this.round);
      } else if (this.isGameOver) {
        this.ui.onGameOver(this._stats());
      }
    }
    this._startLoop();
  }

  _emptyBoard() {
    return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
  }

  _emptyBoolGrid() {
    return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(false));
  }

  _cloneBoard(b) {
    return b.map((row) => row.slice());
  }

  _cloneTray(t) {
    return t.map((p) => (p ? { ...p, cells: p.cells.map(([r, c]) => [r, c]) } : null));
  }

  hasRelic(id) {
    return this.mode === 'roguelike' && this.relics.includes(id);
  }

  setComboRecordToBeat(topCombo) {
    const val = Math.max(this.bestCombo, Number(topCombo) || 0);
    this.comboRecordToBeat = val;
    this._syncUI(false);
  }

  isPvpMode() {
    return this.mode === 'pvp_live' || this.mode === 'pvp_challenge';
  }

  startPvpMatch({
    type,
    seed,
    duration = 75,
    opponentName = '상대',
    targetScore = 0,
    challengeId = null,
    isCreator = false,
    isBot = false,
    botTier = 'normal',
  }) {
    if (!this.isPvpMode()) {
      this._saveState();
    }
    const botCfg = isBot ? (AI_BOT_PROFILES[botTier] || AI_BOT_PROFILES.normal) : null;
    const finalDur = botCfg ? botCfg.duration : duration;
    const finalOppName = botCfg ? botCfg.name : opponentName;
    this.mode = type === 'pvp_live' ? 'pvp_live' : 'pvp_challenge';
    this.pvp = {
      type: this.mode,
      seed,
      duration: finalDur,
      opponentName: finalOppName,
      oppScore: targetScore || 0,
      oppMaxCombo: 0,
      oppAttacks: 0,
      oppBoard: this._emptyBoard(),
      oppIce: this._emptyBoolGrid(),
      oppFlash: null,
      targetScore: targetScore || 0,
      challengeId,
      isCreator: Boolean(isCreator),
      isBot: Boolean(isBot),
      botTier: botCfg ? botCfg.id : null,
      botNextActionSec: botCfg ? 1.5 : 0,
      botAttackCd: botCfg ? botCfg.attackCooldown * 0.7 : 0,
      botCombo: 0,
      botStunSec: 0,
      attacksSent: 0,
      attacksReceived: 0,
      countdownMs: this.mode === 'pvp_live' ? 2200 : 0,
      finished: false,
    };
    this._pvpRng = createSeededRng(seed);
    this._recordMissions([['pvpPlay', 1, false]]);

    this.board = this._emptyBoard();
    this.iceGrid = this._emptyBoolGrid();
    this.lockedGrid = this._emptyBoolGrid();
    this.score = 0;
    this.linesCleared = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboGrace = 0;
    this.undosLeft = 1;
    this.items = { rotate: 2, bomb3: 1, bomb5: 0, reroll: 2, laser: 1 };
    this.activeItem = null;
    this.itemTarget = null;
    this._itemAiming = false;
    this.undoHistory = [];
    this.isGameOver = false;
    this.beatBestThisRun = false;
    this.relics = [];
    this.awaitingRelic = false;
    this.pendingRelicChoices = [];
    this.bossMod = null;

    this.timeLeft = finalDur;
    this.timeStarted = this.mode === 'pvp_live';
    this.timeElapsed = 0;
    this._lastTickSec = 11;

    this.drag = null;
    this.hoverPos = null;
    this.hoverClear = null;
    this.particles = [];
    this.clearAnims = [];
    this.placeAnims = [];
    this.ripples = [];
    this.waveRipples = [];
    this.embers = [];
    this.scoreOrbs = [];
    this.lineBeams = [];
    this.starbursts = [];
    this.floatingTexts = [];
    this.banner = {
      text: this.mode === 'pvp_live' ? `⚔️ VS ${finalOppName}` : isCreator ? '⚔️ 도전장 생성전!' : `⚔️ VS ${finalOppName}`,
      subText: this.mode === 'pvp_live' ? '2줄+ 클리어 시 얼음 방해 발사!' : isCreator ? `${finalDur}초 최고 점수 기록 남기기` : `목표 ${targetScore.toLocaleString()}점을 넘겨라!`,
      color: '#fde047',
      glowColor: 'rgba(249, 115, 22, 0.95)',
      life: 1.5,
      maxLife: 1.5,
    };
    this.screenFlash = { alpha: 0, color: '#ffffff' };
    this.returnAnim = null;
    this.trayWobble = [0, 0, 0];
    this.shake = 0;
    this.dropKickY = 0;

    this._spawnNewTray();
    this._syncUI(false);
    this.ui.onCloseModals();
    this.audio.playPickup();
  }

  receivePvpAttack(count) {
    if (this.mode !== 'pvp_live' || !this.pvp || this.isGameOver || count <= 0) return;
    const empties = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.board[r][c] === null && !this.lockedGrid[r][c]) {
          empties.push([r, c]);
        }
      }
    }
    if (empties.length === 0) return;

    // 무작위 빈 칸에 얼음 방해 블록 투하!
    for (let i = empties.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [empties[i], empties[j]] = [empties[j], empties[i]];
    }
    const dropCount = Math.min(count, empties.length);
    for (let i = 0; i < dropCount; i++) {
      const [r, c] = empties[i];
      this.board[r][c] = Math.floor(Math.random() * PALETTE.length);
      this.iceGrid[r][c] = true;
      this.placeAnims.push({ r, c, life: 0.34, maxLife: 0.34 });
      this._spawnCellParticles(r, c, 0, 5, true);
    }

    this.pvp.attacksReceived += dropCount;
    this.shake = Math.max(this.shake, 11);
    this.screenFlash = { alpha: 0.28, color: '#f43f5e' };
    this.audio.playExplosion(false);
    this.banner = {
      text: `⚠️ 상대 공격! +${dropCount}`,
      subText: '얼음 방해 블록 투하!',
      color: '#fb7185',
      glowColor: 'rgba(244, 63, 94, 0.95)',
      life: 1.0,
      maxLife: 1.0,
    };

    this._recomputeTrayFits();
    this._checkGameOver();
    this._syncUI(false);
  }

  syncPvpFromServer(data) {
    if (this.mode !== 'pvp_live' || !this.pvp || this.pvp.finished) return;
    this.pvp.countdownMs = data.countdownMs || 0;
    if (typeof data.remainingSec === 'number') {
      this.timeLeft = data.remainingSec;
    }
    if (data.opponent) {
      const prevScore = this.pvp.oppScore || 0;
      this.pvp.opponentName = data.opponent.name || '상대';
      this.pvp.oppScore = data.opponent.score || 0;
      this.pvp.oppMaxCombo = data.opponent.maxCombo || 0;
      if (typeof data.opponent.board64 === 'string' && data.opponent.board64.length === 64) {
        const decoded = this._decodeBoard64(data.opponent.board64);
        this.pvp.oppBoard = decoded.board;
        this.pvp.oppIce = decoded.ice;
      }
      if (this.pvp.oppScore >= prevScore + 18) {
        this.pvp.oppFlash = { type: 'clear', until: performance.now() + 360 };
      }
    }
    if (data.incomingAttack > 0) {
      this.receivePvpAttack(data.incomingAttack);
    }
    if (this.ui.onPvpHudUpdate) {
      this.ui.onPvpHudUpdate(this.getPvpSnapshot());
    }
    if (data.status === 'finished' && !this.pvp.finished) {
      this.pvp.finished = true;
      this.isGameOver = true;
      this.drag = null;
      this.hoverPos = null;
      this.hoverClear = null;
      const myRole = data.role;
      const outcome =
        data.winner === 'draw' ? 'draw' : data.winner === myRole ? 'win' : 'lose';
      if (outcome === 'win') this.audio.playAllClear();
      else this.audio.playTimeUp();
      if (this.ui.onPvpFinished) {
        this.ui.onPvpFinished({
          type: 'pvp_live',
          outcome,
          myScore: this.score,
          myCombo: this.maxCombo,
          myAttacks: this.pvp.attacksSent,
          oppName: data.opponent?.name || this.pvp.opponentName,
          oppScore: data.opponent?.score ?? this.pvp.oppScore,
          oppCombo: data.opponent?.maxCombo ?? this.pvp.oppMaxCombo,
          oppAttacks: data.opponent?.attacksSent || 0,
        });
      }
    }
  }

  getPvpSnapshot() {
    if (!this.pvp) return null;
    return {
      ...this.pvp,
      myScore: this.score,
      myCombo: this.maxCombo,
      timeLeft: this.timeLeft,
      timeStarted: this.timeStarted,
    };
  }

  switchMode(nextMode) {
    const valid = ['classic', 'roguelike', 'daily', 'timeattack'];
    const target = valid.includes(nextMode) ? nextMode : 'classic';
    if (target === this.mode && !this.isPvpMode()) return;
    if (!this.isPvpMode()) {
      this._saveState();
    }
    this.pvp = null;
    this._pvpRng = null;
    this.mode = target;
    this._saveMeta();
    this.activeItem = null;
    this.itemTarget = null;
    this.drag = null;
    this.hoverPos = null;
    this.hoverClear = null;
    this.banner = null;
    this.ui.onCloseModals();

    if (!this._loadSave(target)) {
      this.newGame(true);
    } else {
      this._recomputeTrayFits();
      this._syncUI(false);
      if (this.awaitingRelic && this.pendingRelicChoices.length > 0 && this.ui.onRelicChoices) {
        this.ui.onRelicChoices(this.pendingRelicChoices, this.round);
      } else if (this.isGameOver) {
        this.ui.onGameOver(this._stats());
      }
      this.audio.playPickup();
    }
  }

  _checkAchievements(updates, silent = false) {
    const newly = this.achievements.record(updates);
    if (!silent && newly.length > 0 && this.ui.onAchievementsUnlocked) {
      this.ui.onAchievementsUnlocked(newly);
    }
  }

  newGame(playSound = true) {
    this.board = this._emptyBoard();
    this.iceGrid = this._emptyBoolGrid();
    this.lockedGrid = this._emptyBoolGrid();
    this.score = 0;
    this.linesCleared = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboGrace = 0;
    this.undosLeft = INITIAL_UNDOS;
    this.items = { ...INITIAL_ITEMS };
    this.activeItem = null;
    this.itemTarget = null;
    this._itemAiming = false;
    this.undoHistory = [];
    this.isGameOver = false;
    this.beatBestThisRun = false;
    this._prevBestAtStart = this.bestScore;
    this._celebratedNewBest = false;
    this.relics = [];
    this.awaitingRelic = false;
    this.pendingRelicChoices = [];

    if (this.mode === 'roguelike') {
      this._setupRound(1);
    } else if (this.mode === 'daily') {
      const spec = getDailySpec(getTodayKey());
      this.dailyDate = spec.dateKey;
      this.dailyTarget = spec.target;
      this.movesLeft = spec.moves;
      this.dailyClearedThisRun = false;
      this._dailyRng = createSeededRng(spec.seed);
      this.round = 1;
      this.roundScore = 0;
      this.roundTarget = 0;
      this.bossMod = null;
      for (const sc of spec.starterCells) {
        this.board[sc.r][sc.c] = sc.colorId;
      }
    } else if (this.mode === 'timeattack') {
      this.timeLeft = TIMEATTACK_START;
      this.timeStarted = false;
      this.timeElapsed = 0;
      this._lastTickSec = 11;
      this.round = 1;
      this.roundScore = 0;
      this.roundTarget = 0;
      this.movesLeft = 0;
      this.bossMod = null;
    } else {
      this.round = 1;
      this.roundScore = 0;
      this.roundTarget = 0;
      this.movesLeft = 0;
      this.bossMod = null;
    }

    this.drag = null;
    this.hoverPos = null;
    this.hoverClear = null;
    this.particles = [];
    this.clearAnims = [];
    this.placeAnims = [];
    this.ripples = [];
    this.waveRipples = [];
    this.embers = [];
    this.scoreOrbs = [];
    this.lineBeams = [];
    this.starbursts = [];
    this.floatingTexts = [];
    this.banner = null;
    this.screenFlash = { alpha: 0, color: '#ffffff' };
    this.returnAnim = null;
    this.trayWobble = [0, 0, 0];
    this.shake = 0;
    this.dropKickY = 0;

    this._spawnNewTray();
    this._syncUI(false);
    this._saveState();
    this.ui.onCloseModals();
    if (playSound) this.audio.playPickup();
  }

  _setupRound(roundNum) {
    const spec = getRoundSpec(roundNum, this.hasRelic('hourglass'));
    this.round = spec.round;
    this.roundScore = 0;
    this.roundTarget = spec.target;
    this.movesLeft = spec.moves;
    this.bossMod = spec.bossMod;
    this.iceGrid = this._emptyBoolGrid();
    this.lockedGrid = this._emptyBoolGrid();

    if (spec.bossMod) {
      if (spec.bossMod.id === 'lock') {
        // 중앙 2x2 칸 봉인 (기존 블록이 있으면 정리)
        for (const r of [3, 4]) {
          for (const c of [3, 4]) {
            this.board[r][c] = null;
            this.lockedGrid[r][c] = true;
          }
        }
      } else if (spec.bossMod.id === 'ice') {
        // 보드에 얼음 블록 5개 생성/변환
        const existing = [];
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            if (this.board[r][c] !== null) existing.push([r, c]);
          }
        }
        let iced = 0;
        for (let i = existing.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [existing[i], existing[j]] = [existing[j], existing[i]];
        }
        for (const [r, c] of existing) {
          if (iced >= 5) break;
          this.iceGrid[r][c] = true;
          iced++;
        }
        // 빈 칸이 많으면 랜덤 위치에 얼음 블록 추가
        let guard = 0;
        while (iced < 5 && guard < 80) {
          guard++;
          const r = 1 + Math.floor(Math.random() * (GRID_SIZE - 2));
          const c = 1 + Math.floor(Math.random() * (GRID_SIZE - 2));
          if (this.board[r][c] === null && !this.lockedGrid[r][c]) {
            this.board[r][c] = Math.floor(Math.random() * PALETTE.length);
            this.iceGrid[r][c] = true;
            iced++;
          }
        }
      }
    }
  }

  chooseRelic(relicId) {
    if (!this.awaitingRelic) return;
    if (RELIC_MAP[relicId] && !this.relics.includes(relicId)) {
      this.relics.push(relicId);
    }
    this.awaitingRelic = false;
    this.pendingRelicChoices = [];

    const nextRound = this.round + 1;
    this._setupRound(nextRound);
    this._recomputeTrayFits();

    // 새 보스 기믹 때문에 현재 트레이가 못 들어가면 트레이 자동 리필
    if (!this.trayFitFlags.some(Boolean)) {
      this._spawnNewTray();
    }

    const L = this.renderer.layout;
    if (L) {
      const label = this.bossMod
        ? `BOSS R${this.round}: ${this.bossMod.icon} ${this.bossMod.name}`
        : `ROUND ${this.round} START!`;
      this.banner = {
        text: label,
        subText: `목표 ${this.roundTarget.toLocaleString()}점 · ${this.movesLeft}수`,
        color: this.bossMod ? '#fb7185' : '#38bdf8',
        glowColor: this.bossMod ? 'rgba(244, 63, 94, 0.9)' : 'rgba(56, 189, 248, 0.9)',
        life: 1.2,
        maxLife: 1.2,
      };
    }

    this.audio.playItemGain();
    this._checkAchievements({ rogueRound: this.round });
    this.ui.onCloseModals();
    this._syncUI(false);
    this._saveState();
  }

  rescueWithItems() {
    if (!this.hasAnyItem()) return false;
    this.isGameOver = false;
    this.ui.onCloseModals();
    this._syncUI(false);
    this._saveState();
    this.audio.playPickup();
    return true;
  }

  hasAnyItem() {
    return Object.values(this.items).some((count) => count > 0);
  }

  _spawnNewTray() {
    const rng =
      this.isPvpMode() && this._pvpRng
        ? this._pvpRng
        : this.mode === 'daily' && this._dailyRng
          ? this._dailyRng
          : Math.random;
    this.tray = generateTray(this.board, (shape) => this.canFitAnywhere(shape), rng);
    this._recomputeTrayFits();
  }

  canPlaceAt(piece, baseRow, baseCol) {
    for (const [dr, dc] of piece.cells) {
      const r = baseRow + dr;
      const c = baseCol + dc;
      if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return false;
      if (this.board[r][c] !== null || this.lockedGrid[r][c]) return false;
    }
    return true;
  }

  canFitAnywhere(piece) {
    for (let r = 0; r <= GRID_SIZE - piece.rows; r++) {
      for (let c = 0; c <= GRID_SIZE - piece.cols; c++) {
        if (this.canPlaceAt(piece, r, c)) return true;
      }
    }
    return false;
  }

  _recomputeTrayFits() {
    this.trayFitFlags = this.tray.map((p) => (p ? this.canFitAnywhere(p) : false));
  }

  _checkGameOver() {
    const remaining = this.tray.filter((p) => p !== null);
    if (remaining.length === 0) return false;
    const anyPlayable = remaining.some((p) => this.canFitAnywhere(p));
    if (!anyPlayable) {
      this.isGameOver = true;
      this.activeItem = null;
      this.itemTarget = null;
      this.audio.playGameOver();
      this._syncUI(true);
      if (this.mode === 'pvp_live') {
        if (this.pvp && this.pvp.isBot) {
          this._finishBotMatch(true);
          return true;
        }
        if (this.ui.onPvpLocalGameOver) this.ui.onPvpLocalGameOver(this.getPvpSnapshot());
        return true;
      }
      if (this.mode === 'pvp_challenge') {
        this._finishChallengeMatch();
        return true;
      }
      this._saveState();
      setTimeout(() => {
        if (this.isGameOver) this.ui.onGameOver(this._stats());
      }, 460);
      return true;
    }
    return false;
  }

  _finishChallengeMatch() {
    if (!this.pvp || this.pvp.finished) return;
    this.pvp.finished = true;
    this.isGameOver = true;
    this.drag = null;
    this.hoverPos = null;
    this.hoverClear = null;
    const outcome = this.pvp.isCreator
      ? 'created'
      : this.score > this.pvp.targetScore
        ? 'win'
        : this.score < this.pvp.targetScore
          ? 'lose'
          : 'draw';
    if (outcome === 'win' || outcome === 'created') this.audio.playAllClear();
    else this.audio.playTimeUp();
    if (this.ui.onPvpFinished) {
      this.ui.onPvpFinished({
        type: 'pvp_challenge',
        outcome,
        isCreator: this.pvp.isCreator,
        challengeId: this.pvp.challengeId,
        seed: this.pvp.seed,
        duration: this.pvp.duration,
        myScore: this.score,
        myCombo: this.maxCombo,
        linesCleared: this.linesCleared,
        oppName: this.pvp.opponentName,
        oppScore: this.pvp.targetScore,
      });
    }
  }

  _finishBotMatch(playerBlocked = false) {
    if (!this.pvp || !this.pvp.isBot || this.pvp.finished) return;
    this.pvp.finished = true;
    this.isGameOver = true;
    this.drag = null;
    this.hoverPos = null;
    this.hoverClear = null;
    const outcome =
      this.score > this.pvp.oppScore
        ? 'win'
        : this.score < this.pvp.oppScore
          ? 'lose'
          : playerBlocked
            ? 'lose'
            : 'draw';
    if (outcome === 'win') this.audio.playAllClear();
    else this.audio.playTimeUp();
    if (this.ui.onPvpFinished) {
      this.ui.onPvpFinished({
        type: 'pvp_live',
        isBot: true,
        botTier: this.pvp.botTier,
        outcome,
        myScore: this.score,
        myCombo: this.maxCombo,
        myAttacks: this.pvp.attacksSent,
        oppName: this.pvp.opponentName,
        oppScore: this.pvp.oppScore,
        oppCombo: this.pvp.oppMaxCombo,
        oppAttacks: this.pvp.oppAttacks || 0,
      });
    }
  }

  getBoard64() {
    let out = '';
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const v = this.board[r][c];
        if (v === null) {
          out += '0';
        } else {
          const ci = Math.max(0, Math.min(7, Number(v) || 0));
          out += this.iceGrid[r][c] ? String.fromCharCode(65 + ci) : String(ci + 1);
        }
      }
    }
    return out;
  }

  _decodeBoard64(str) {
    const board = this._emptyBoard();
    const ice = this._emptyBoolGrid();
    for (let i = 0; i < 64; i++) {
      const ch = str.charCodeAt(i);
      const r = Math.floor(i / GRID_SIZE);
      const c = i % GRID_SIZE;
      if (ch >= 49 && ch <= 56) {
        board[r][c] = ch - 49;
      } else if (ch >= 65 && ch <= 72) {
        board[r][c] = ch - 65;
        ice[r][c] = true;
      }
    }
    return { board, ice };
  }

  _botCanPlace(board, cells, baseR, baseC) {
    for (const [dr, dc] of cells) {
      const r = baseR + dr;
      const c = baseC + dc;
      if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE || board[r][c] !== null) return false;
    }
    return true;
  }

  _dropIceOnOppBoard(count) {
    if (!this.pvp || !this.pvp.oppBoard || count <= 0) return;
    const empties = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.pvp.oppBoard[r][c] === null) empties.push([r, c]);
      }
    }
    for (let i = empties.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [empties[i], empties[j]] = [empties[j], empties[i]];
    }
    const n = Math.min(count, empties.length);
    for (let i = 0; i < n; i++) {
      const [r, c] = empties[i];
      this.pvp.oppBoard[r][c] = Math.floor(Math.random() * PALETTE.length);
      this.pvp.oppIce[r][c] = true;
    }
    this.pvp.oppFlash = { type: 'hit', until: performance.now() + 480 };
  }

  _updateBotPvp(dt) {
    const p = this.pvp;
    const cfg = AI_BOT_PROFILES[p.botTier] || AI_BOT_PROFILES.normal;
    if (p.botStunSec > 0) {
      p.botStunSec = Math.max(0, p.botStunSec - dt);
    }
    if (p.botAttackCd > 0) {
      p.botAttackCd = Math.max(0, p.botAttackCd - dt);
    }
    const speedFactor = p.botStunSec > 0 ? 0.35 : 1.0;
    p.botNextActionSec -= dt * speedFactor;
    if (p.botNextActionSec <= 0) {
      p.botNextActionSec = cfg.minInterval + Math.random() * (cfg.maxInterval - cfg.minInterval);

      // 실제 8x8 상대 미니 보드 위에 블록 배치 시뮬레이션!
      const b = p.oppBoard;
      const ice = p.oppIce;
      const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      const cells = shape.cells;
      let maxR = 0;
      let maxC = 0;
      for (const [dr, dc] of cells) {
        if (dr > maxR) maxR = dr;
        if (dc > maxC) maxC = dc;
      }
      const rowsH = maxR + 1;
      const colsW = maxC + 1;

      let bestPos = null;
      let bestEval = -999;
      const tryLimit = p.botTier === 'hard' ? 28 : p.botTier === 'normal' ? 16 : 8;
      for (let t = 0; t < tryLimit; t++) {
        const rr = Math.floor(Math.random() * (GRID_SIZE - rowsH + 1));
        const cc = Math.floor(Math.random() * (GRID_SIZE - colsW + 1));
        if (!this._botCanPlace(b, cells, rr, cc)) continue;
        let scoreEval = Math.random() * 2;
        if (p.botTier !== 'easy') {
          // 줄 완성에 가까운 배치 선호
          for (const [dr, dc] of cells) {
            let rFill = 0;
            let cFill = 0;
            for (let k = 0; k < GRID_SIZE; k++) {
              if (b[rr + dr][k] !== null) rFill++;
              if (b[k][cc + dc] !== null) cFill++;
            }
            if (rFill >= 6) scoreEval += 5;
            if (cFill >= 6) scoreEval += 5;
          }
        }
        if (scoreEval > bestEval) {
          bestEval = scoreEval;
          bestPos = [rr, cc];
        }
      }

      // 공간이 꽉 차면 봇이 폭탄/정리하는 것처럼 무작위 2줄 비워줌
      if (!bestPos) {
        for (let k = 0; k < 2; k++) {
          const rmRow = Math.floor(Math.random() * GRID_SIZE);
          for (let c = 0; c < GRID_SIZE; c++) {
            b[rmRow][c] = null;
            ice[rmRow][c] = false;
          }
        }
        bestPos = [0, 0];
      }

      const colorId = Math.floor(Math.random() * PALETTE.length);
      if (this._botCanPlace(b, cells, bestPos[0], bestPos[1])) {
        for (const [dr, dc] of cells) {
          b[bestPos[0] + dr][bestPos[1] + dc] = colorId;
        }
      }

      // 실제 완성된 가로/세로 줄 체크 & 제거
      const fullRows = [];
      const fullCols = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        if (b[r].every((v) => v !== null)) fullRows.push(r);
      }
      for (let c = 0; c < GRID_SIZE; c++) {
        let full = true;
        for (let r = 0; r < GRID_SIZE; r++) {
          if (b[r][c] === null) { full = false; break; }
        }
        if (full) fullCols.push(c);
      }

      let totalLines = fullRows.length + fullCols.length;
      // 봇 난이도 밸런스 보정: 자연스러운 클리어 템포 유지
      if (totalLines === 0 && Math.random() < cfg.lineChance * 0.65) {
        let densestRow = 0;
        let maxCnt = -1;
        for (let r = 0; r < GRID_SIZE; r++) {
          const cnt = b[r].filter((v) => v !== null).length;
          if (cnt > maxCnt) { maxCnt = cnt; densestRow = r; }
        }
        if (maxCnt >= 4) {
          fullRows.push(densestRow);
          totalLines = 1;
        }
      }

      for (const r of fullRows) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (ice[r][c]) ice[r][c] = false;
          else b[r][c] = null;
        }
      }
      for (const c of fullCols) {
        for (let r = 0; r < GRID_SIZE; r++) {
          if (ice[r][c]) ice[r][c] = false;
          else b[r][c] = null;
        }
      }

      let pts = Math.round(cfg.minPts + Math.random() * (cfg.maxPts - cfg.minPts));
      if (totalLines > 0) {
        p.botCombo = Math.min(8, p.botCombo + 1);
        if (p.botCombo > p.oppMaxCombo) p.oppMaxCombo = p.botCombo;
        p.oppFlash = { type: 'clear', until: performance.now() + 360 };
        const isMulti = totalLines >= 2 || Math.random() < cfg.multiChance;
        pts += isMulti ? 32 + p.botCombo * 8 : 16 + p.botCombo * 4;
        if (isMulti && p.botAttackCd <= 0) {
          const atk = p.botTier === 'hard' && Math.random() < 0.4 ? 2 : 1;
          p.oppAttacks = (p.oppAttacks || 0) + atk;
          p.botAttackCd = cfg.attackCooldown * (0.85 + Math.random() * 0.35);
          this.receivePvpAttack(atk);
        }
      } else if (Math.random() < 0.45) {
        p.botCombo = 0;
      }
      p.oppScore += pts;
    }
  }

  _recordMissions(events) {
    if (!this.missions || !Array.isArray(events)) return;
    const newly = [];
    for (const [type, val, isMax] of events) {
      const done = this.missions.record(type, val, Boolean(isMax));
      if (done && done.length > 0) newly.push(...done);
    }
    if (newly.length > 0 && this.ui.onMissionsCompleted) {
      this.ui.onMissionsCompleted(newly);
    }
  }

  grantMissionRewardItem() {
    const keys = Object.keys(this.items).filter((k) => this.items[k] < MAX_ITEM_COUNT);
    const pool = keys.length > 0 ? keys : Object.keys(this.items);
    const picked = pool[Math.floor(Math.random() * pool.length)];
    this.items[picked] = Math.min(MAX_ITEM_COUNT + 2, (this.items[picked] || 0) + 1);
    const meta = ITEM_META[picked];
    this.audio.playItemGain();
    this._syncUI(false);
    this._saveState();
    return meta;
  }

  _previewClears(piece, baseRow, baseCol) {
    const placed = new Set();
    for (const [dr, dc] of piece.cells) {
      placed.add(`${baseRow + dr},${baseCol + dc}`);
    }

    const rows = [];
    const cols = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      let full = true;
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.board[r][c] === null && !this.lockedGrid[r][c] && !placed.has(`${r},${c}`)) {
          full = false;
          break;
        }
      }
      if (full) rows.push(r);
    }

    for (let c = 0; c < GRID_SIZE; c++) {
      let full = true;
      for (let r = 0; r < GRID_SIZE; r++) {
        if (this.board[r][c] === null && !this.lockedGrid[r][c] && !placed.has(`${r},${c}`)) {
          full = false;
          break;
        }
      }
      if (full) cols.push(c);
    }

    return { rows, cols };
  }

  _pushUndoSnapshot() {
    this.undoHistory.push({
      board: this._cloneBoard(this.board),
      iceGrid: this._cloneBoard(this.iceGrid),
      lockedGrid: this._cloneBoard(this.lockedGrid),
      tray: this._cloneTray(this.tray),
      score: this.score,
      roundScore: this.roundScore,
      movesLeft: this.movesLeft,
      linesCleared: this.linesCleared,
      combo: this.combo,
      maxCombo: this.maxCombo,
      comboGrace: this.comboGrace,
      items: { ...this.items },
    });
    if (this.undoHistory.length > 6) {
      this.undoHistory.shift();
    }
  }

  undo() {
    if (this.undosLeft <= 0 || this.undoHistory.length === 0 || this.awaitingRelic) return false;
    const prev = this.undoHistory.pop();
    this.board = prev.board;
    if (prev.iceGrid) this.iceGrid = prev.iceGrid;
    if (prev.lockedGrid) this.lockedGrid = prev.lockedGrid;
    this.tray = prev.tray;
    this.score = prev.score;
    if (typeof prev.roundScore === 'number') this.roundScore = prev.roundScore;
    if (typeof prev.movesLeft === 'number') this.movesLeft = prev.movesLeft;
    this.linesCleared = prev.linesCleared;
    this.combo = prev.combo;
    this.maxCombo = prev.maxCombo;
    this.comboGrace = prev.comboGrace;
    if (prev.items) this.items = { ...prev.items };
    this.undosLeft -= 1;
    this.isGameOver = false;
    this.activeItem = null;
    this.itemTarget = null;
    this.drag = null;
    this.hoverPos = null;
    this.hoverClear = null;

    this._recomputeTrayFits();
    this._syncUI(false);
    this._saveState();
    this.ui.onCloseModals();
    this.audio.playUndo();
    return true;
  }

  // ========================
  // 아이템 시스템
  // ========================
  selectItem(itemKey) {
    if (this.isGameOver) return;
    if (!Object.prototype.hasOwnProperty.call(this.items, itemKey)) return;

    if (this.items[itemKey] <= 0) {
      this.audio.playInvalid();
      return;
    }

    if (itemKey === 'reroll') {
      this._useReroll();
      return;
    }

    // 토글 방식 (이미 선택된 아이템 다시 누르면 취소)
    if (this.activeItem === itemKey) {
      this.activeItem = null;
      this.itemTarget = null;
      this._itemAiming = false;
      this.audio.playInvalid();
    } else {
      this.activeItem = itemKey;
      this.itemTarget = null;
      this._itemAiming = false;
      this.drag = null;
      this.hoverPos = null;
      this.hoverClear = null;
      this.audio.playPickup();
    }
    this._syncUI(false);
  }

  cancelActiveItem() {
    if (!this.activeItem) return;
    this.activeItem = null;
    this.itemTarget = null;
    this._itemAiming = false;
    this._syncUI(false);
  }

  getItemAffectedCells(itemKey, row, col) {
    const cells = [];
    if (itemKey === 'bomb3' || itemKey === 'bomb5') {
      const rad = itemKey === 'bomb5' ? 2 : 1;
      for (let r = Math.max(0, row - rad); r <= Math.min(GRID_SIZE - 1, row + rad); r++) {
        for (let c = Math.max(0, col - rad); c <= Math.min(GRID_SIZE - 1, col + rad); c++) {
          cells.push([r, c]);
        }
      }
    } else if (itemKey === 'laser') {
      const seen = new Set();
      for (let c = 0; c < GRID_SIZE; c++) {
        seen.add(`${row},${c}`);
        cells.push([row, c]);
      }
      for (let r = 0; r < GRID_SIZE; r++) {
        if (!seen.has(`${r},${col}`)) {
          cells.push([r, col]);
        }
      }
    }
    return cells;
  }

  _useRotateOnSlot(slotIndex) {
    const piece = this.tray[slotIndex];
    if (!piece || this.items.rotate <= 0) return;

    // 시계방향 90도 회전: (r, c) -> (c, rows - 1 - r)
    const rotated = piece.cells.map(([r, c]) => [c, piece.rows - 1 - r]);
    let minR = Infinity;
    let minC = Infinity;
    for (const [r, c] of rotated) {
      if (r < minR) minR = r;
      if (c < minC) minC = c;
    }
    const norm = rotated.map(([r, c]) => [r - minR, c - minC]);

    const sig = (list) =>
      list
        .map(([r, c]) => `${r},${c}`)
        .sort()
        .join('|');

    const center = this.renderer.slotCenter(slotIndex);

    if (sig(piece.cells) === sig(norm)) {
      // 정사각형/1칸 등 대칭 블록은 횟수 차감 없이 안내
      this.trayWobble[slotIndex] = 1.0;
      this.audio.playInvalid();
      this._addFloatingText(center.x, center.y - 26, '대칭 블록!', '#fbbf24', 15);
      return;
    }

    this._pushUndoSnapshot();
    let maxR = 0;
    let maxC = 0;
    for (const [r, c] of norm) {
      if (r > maxR) maxR = r;
      if (c > maxC) maxC = c;
    }

    piece.cells = norm;
    piece.rows = maxR + 1;
    piece.cols = maxC + 1;
    piece.spawnAnim = 0.55;

    this.items.rotate -= 1;
    this._recordMissions([['itemUse', 1, false]]);
    this.activeItem = null;
    this.trayWobble[slotIndex] = 0.9;

    const pal = this.renderer.getColor(piece.colorId);
    this.ripples.push({
      x: center.x,
      y: center.y,
      radius: 12,
      maxRadius: this.renderer.layout.slotW * 0.48,
      color: pal.light,
      life: 0.28,
      maxLife: 0.28,
    });
    this.audio.playRotate();

    this._recomputeTrayFits();
    this._syncUI(false);
    this._saveState();
  }

  _useReroll() {
    if (this.items.reroll <= 0) return;
    const occupiedSlots = [];
    for (let i = 0; i < 3; i++) {
      if (this.tray[i] !== null) occupiedSlots.push(i);
    }
    if (occupiedSlots.length === 0) return;

    this._pushUndoSnapshot();

    const fresh = generateTray(this.board, (shape) => this.canFitAnywhere(shape));
    const L = this.renderer.layout;

    occupiedSlots.forEach((slotIdx, k) => {
      const nextPiece = fresh[k % fresh.length];
      // 기존과 완전히 같은 모양을 최대한 피함
      if (this.tray[slotIdx] && nextPiece.shapeId === this.tray[slotIdx].shapeId) {
        const alt = fresh[(k + 1) % fresh.length];
        this.tray[slotIdx] = alt;
      } else {
        this.tray[slotIdx] = nextPiece;
      }
      this.tray[slotIdx].spawnAnim = 1;
      this.trayWobble[slotIdx] = 0.8;

      const c = this.renderer.slotCenter(slotIdx);
      const pal = this.renderer.getColor(this.tray[slotIdx].colorId);
      this.ripples.push({
        x: c.x,
        y: c.y,
        radius: 10,
        maxRadius: L.slotW * 0.44,
        color: pal.light,
        life: 0.28,
        maxLife: 0.28,
      });
    });

    // 보드에 최소 1개는 들어갈 수 있게 보정
    this._recomputeTrayFits();
    if (!this.trayFitFlags.some(Boolean)) {
      const fitting = SHAPES.filter((s) => this.canFitAnywhere(s));
      if (fitting.length > 0) {
        const pick = fitting[Math.floor(Math.random() * fitting.length)];
        const slotIdx = occupiedSlots[0];
        this.tray[slotIdx] = {
          uid: Date.now(),
          shapeId: pick.shapeId,
          cells: pick.cells.map(([r, c]) => [r, c]),
          rows: pick.rows,
          cols: pick.cols,
          size: pick.size,
          colorId: Math.floor(Math.random() * PALETTE.length),
          spawnAnim: 1,
        };
        this._recomputeTrayFits();
      }
    }

    this.items.reroll -= 1;
    this._recordMissions([['itemUse', 1, false]]);
    this.activeItem = null;
    this.itemTarget = null;
    this.shake = Math.max(this.shake, 2.6);
    this.audio.playReroll();

    if (!this._checkGameOver()) {
      this._syncUI(false);
      this._saveState();
    }
  }

  _executeBoardItem(itemKey, row, col) {
    if (this.items[itemKey] <= 0) return;
    const cells = this.getItemAffectedCells(itemKey, row, col);
    const filledCells = cells.filter(([r, c]) => this.board[r][c] !== null);

    const centerRect = this.renderer.cellRect(row, col);
    const cx = centerRect.x + centerRect.size / 2;
    const cy = centerRect.y + centerRect.size / 2;
    const L = this.renderer.layout;

    if (filledCells.length === 0) {
      this.audio.playInvalid();
      this._addFloatingText(cx, cy - 12, '블록이 없어요!', '#fbbf24', 16);
      this.shake = Math.max(this.shake, 2.2);
      return;
    }

    this._pushUndoSnapshot();

    const isBomb = itemKey === 'bomb3' || itemKey === 'bomb5';
    const isBig = itemKey === 'bomb5';

    for (const [r, c] of filledCells) {
      const cid = this.board[r][c];
      this.board[r][c] = null;
      this.iceGrid[r][c] = false;
      this.clearAnims.push({
        r,
        c,
        colorId: cid,
        life: 0.34,
        maxLife: 0.34,
      });
      this._spawnCellParticles(r, c, cid, isBig ? 9 : 7, true);
    }

    const gained = filledCells.length * 5;
    this._addScore(gained);
    if (this.mode === 'timeattack' && filledCells.length >= 5) {
      this._grantTimeBonus(2);
    }
    this._spawnScoreOrbs(filledCells, isBig ? 9 : 6, '#fde047');
    this.waveRipples.push({
      originR: row,
      originC: col,
      radius: 0.4,
      maxRadius: 8.5,
      strength: isBig ? 1.5 : 1.15,
      speed: 14,
    });

    if (isBomb) {
      this.audio.playExplosion(isBig);
      this.shake = Math.max(this.shake, isBig ? 17 : 12);
      this.dropKickY = isBig ? 7 : 5;
      this.screenFlash = { alpha: isBig ? 0.34 : 0.22, color: '#fb923c' };

      const maxRad = L.cellSize * (isBig ? 3.5 : 2.3);
      this.ripples.push({
        x: cx,
        y: cy,
        radius: L.cellSize * 0.3,
        maxRadius: maxRad,
        color: '#fde047',
        life: 0.42,
        maxLife: 0.42,
      });
      this.ripples.push({
        x: cx,
        y: cy,
        radius: L.cellSize * 0.15,
        maxRadius: maxRad * 0.72,
        color: '#fb7185',
        life: 0.32,
        maxLife: 0.32,
      });
      this.starbursts.push({
        x: cx,
        y: cy,
        color: '#fde047',
        radius: L.cellSize * (isBig ? 2.4 : 1.6),
        rays: 10,
        life: 0.4,
        maxLife: 0.4,
      });
      this._spawnFireworkBurst(cx, cy, isBig ? 28 : 18, ['#fde047', '#fb923c', '#f43f5e', '#ffffff']);

      this.banner = {
        text: isBig ? '5×5 MEGA BOOM!' : '3×3 BOOM!',
        subText: `+${gained} PTS`,
        color: '#fde047',
        glowColor: 'rgba(249, 115, 22, 0.9)',
        life: 0.95,
        maxLife: 0.95,
      };
    } else if (itemKey === 'laser') {
      this.audio.playLaser();
      this.shake = Math.max(this.shake, 13);
      this.screenFlash = { alpha: 0.28, color: '#38bdf8' };

      this.lineBeams.push(
        { axis: 'row', index: row, color: '#38bdf8', lightColor: '#e0f2fe', life: 0.46, maxLife: 0.46, intensity: 1.5 },
        { axis: 'col', index: col, color: '#38bdf8', lightColor: '#e0f2fe', life: 0.46, maxLife: 0.46, intensity: 1.5 }
      );
      this.starbursts.push({
        x: cx,
        y: cy,
        color: '#7dd3fc',
        radius: L.cellSize * 2.1,
        rays: 8,
        life: 0.46,
        maxLife: 0.46,
      });
      this._spawnFireworkBurst(cx, cy, 24, ['#38bdf8', '#a5f3fc', '#fde047', '#ffffff']);

      this.banner = {
        text: 'CROSS LASER!',
        subText: `+${gained} PTS`,
        color: '#7dd3fc',
        glowColor: 'rgba(56, 189, 248, 0.9)',
        life: 0.95,
        maxLife: 0.95,
      };
    }

    this.items[itemKey] -= 1;
    this.activeItem = null;
    this.itemTarget = null;
    this._itemAiming = false;

    this._recomputeTrayFits();
    if (this.mode === 'roguelike' && this.roundScore >= this.roundTarget) {
      this._handleRoundClear();
      return;
    }
    this._checkDailyMilestone();
    this._checkAchievements({ score: this.score });
    this._syncUI(true);
    this._saveState();
  }

  _rewardRandomItem() {
    const keys = Object.keys(this.items).filter((k) => this.items[k] < MAX_ITEM_COUNT);
    if (keys.length === 0) return;
    const picked = keys[Math.floor(Math.random() * keys.length)];
    this.items[picked] += 1;
    const meta = ITEM_META[picked];
    const L = this.renderer.layout;
    this.audio.playItemGain();
    this._addFloatingText(
      L.W / 2,
      L.boardY + L.boardOuter * 0.24,
      `+1 ${meta.icon} ${meta.name}!`,
      '#a7f3d0',
      20
    );
  }

  // ========================
  // 블록 배치 & 다중 클리어 스펙터클
  // ========================
  _placePiece(slotIndex, baseRow, baseCol) {
    if (this.awaitingRelic) return false;
    const piece = this.tray[slotIndex];
    if (!piece || !this.canPlaceAt(piece, baseRow, baseCol)) return false;

    this._pushUndoSnapshot();

    for (const [dr, dc] of piece.cells) {
      this.board[baseRow + dr][baseCol + dc] = piece.colorId;
    }
    this.tray[slotIndex] = null;
    this._markTutorialDone();
    if (this.mode === 'roguelike' || this.mode === 'daily') {
      this.movesLeft = Math.max(0, this.movesLeft - 1);
    }

    let gained = piece.size;
    const relicNotes = [];

    // 유물 시너지: 배치 트리거
    if (this.hasRelic('gold_square') && ((piece.rows === 2 && piece.cols === 2 && piece.size === 4) || (piece.rows === 3 && piece.cols === 3 && piece.size === 9))) {
      gained += 30;
      relicNotes.push('💎 +30');
    }
    if (this.hasRelic('tiny_boost') && piece.size <= 2) {
      gained += 15;
      relicNotes.push('🧩 +15');
    }
    if (this.hasRelic('giant_power') && piece.size >= 5) {
      gained += 35;
      relicNotes.push('👑 +35');
    }

    const fullRows = [];
    const fullCols = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      let full = true;
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.board[r][c] === null && !this.lockedGrid[r][c]) {
          full = false;
          break;
        }
      }
      if (full) fullRows.push(r);
    }
    for (let c = 0; c < GRID_SIZE; c++) {
      let full = true;
      for (let r = 0; r < GRID_SIZE; r++) {
        if (this.board[r][c] === null && !this.lockedGrid[r][c]) {
          full = false;
          break;
        }
      }
      if (full) fullCols.push(c);
    }

    const totalLines = fullRows.length + fullCols.length;
    const L = this.renderer.layout;

    const centerRect = this.renderer.cellRect(
      baseRow + (piece.rows - 1) / 2,
      baseCol + (piece.cols - 1) / 2
    );
    const fx = centerRect.x + centerRect.size / 2;
    const fy = centerRect.y + centerRect.size / 2;

    // 착지 시 미세한 떨림 + 묵직한 착지 바운스 + 잔광 링 + 미세 스파크
    const pal = this.renderer.getColor(piece.colorId);
    this.shake = Math.max(this.shake, Math.min(4.2, 2.0 + piece.size * 0.35));
    this.dropKickY = Math.min(4.5, 2.2 + piece.size * 0.35);
    this.ripples.push({
      x: fx,
      y: fy,
      radius: L.cellSize * 0.4,
      maxRadius: L.cellSize * (1.1 + Math.max(piece.rows, piece.cols) * 0.32),
      color: pal.light,
      life: 0.24,
      maxLife: 0.24,
    });
    this._spawnLandingParticles(baseRow, baseCol, piece);
    for (const [dr, dc] of piece.cells) {
      this.placeAnims.push({
        r: baseRow + dr,
        c: baseCol + dc,
        life: 0.24,
        maxLife: 0.24,
      });
    }

    // 🌊 블록 착지 물결 파동 (주변 배치된 블록들이 도미노처럼 출렁임)
    this.waveRipples.push({
      originR: baseRow + (piece.rows - 1) / 2,
      originC: baseCol + (piece.cols - 1) / 2,
      radius: 0.5,
      maxRadius: totalLines > 0 ? 9.0 : 5.2,
      strength: totalLines > 0 ? 1.35 : 0.95,
      speed: totalLines > 0 ? 15 : 11.5,
    });

    if (relicNotes.length > 0) {
      this._addFloatingText(Math.max(85, Math.min(L.W - 85, fx)), Math.max(L.boardY + 22, fy - 34), relicNotes.join(' '), '#fde047', 16);
    }

    if (totalLines > 0) {
      const toClear = new Map();
      for (const r of fullRows) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (this.board[r][c] !== null && !this.lockedGrid[r][c]) {
            toClear.set(`${r},${c}`, { r, c, colorId: this.board[r][c] });
          }
        }
      }
      for (const c of fullCols) {
        for (let r = 0; r < GRID_SIZE; r++) {
          if (this.board[r][c] !== null && !this.lockedGrid[r][c]) {
            toClear.set(`${r},${c}`, { r, c, colorId: this.board[r][c] });
          }
        }
      }

      const particlePerCell = totalLines >= 3 ? 11 : totalLines === 2 ? 8 : 5;
      const clearedCoords = [];
      for (const cell of toClear.values()) {
        clearedCoords.push([cell.r, cell.c]);
        // 🧊 얼음 블록은 1회 클리어 시 얼음만 깨지고, 2회차에 제거!
        if (this.iceGrid[cell.r][cell.c]) {
          this.iceGrid[cell.r][cell.c] = false;
          this.placeAnims.push({ r: cell.r, c: cell.c, life: 0.28, maxLife: 0.28 });
          this._spawnCellParticles(cell.r, cell.c, 0, 6, true);
          continue;
        }
        this.board[cell.r][cell.c] = null;
        this.clearAnims.push({
          r: cell.r,
          c: cell.c,
          colorId: cell.colorId,
          life: totalLines >= 2 ? 0.36 : 0.28,
          maxLife: totalLines >= 2 ? 0.36 : 0.28,
        });
        this._spawnCellParticles(cell.r, cell.c, cell.colorId, particlePerCell, totalLines >= 2);
      }

      // 🧲 점수판으로 날아가는 빛나는 점수 구슬 생성
      this._spawnScoreOrbs(
        clearedCoords,
        Math.min(12, 4 + totalLines * 3),
        totalLines >= 3 ? '#fde047' : pal.light
      );

      // 라인 에너지 빔 (모든 클리어 줄에 적용, 다중 클리어 시 더 굵고 화려하게)
      const beamColor = totalLines >= 3 ? '#fde047' : totalLines === 2 ? '#38bdf8' : pal.base;
      const beamLight = totalLines >= 3 ? '#ffffff' : pal.light;
      const beamLife = totalLines >= 3 ? 0.54 : totalLines === 2 ? 0.44 : 0.32;
      const beamIntensity = Math.min(2.1, 0.85 + totalLines * 0.38);

      for (const r of fullRows) {
        this.lineBeams.push({
          axis: 'row',
          index: r,
          color: beamColor,
          lightColor: beamLight,
          life: beamLife,
          maxLife: beamLife,
          intensity: beamIntensity,
        });
      }
      for (const c of fullCols) {
        this.lineBeams.push({
          axis: 'col',
          index: c,
          color: beamColor,
          lightColor: beamLight,
          life: beamLife,
          maxLife: beamLife,
          intensity: beamIntensity,
        });
      }

      // 가로×세로 교차점 스타버스트 섬광
      for (const r of fullRows) {
        for (const c of fullCols) {
          const ir = this.renderer.cellRect(r, c);
          const ix = ir.x + ir.size / 2;
          const iy = ir.y + ir.size / 2;
          this.starbursts.push({
            x: ix,
            y: iy,
            color: '#fde047',
            radius: L.cellSize * (1.5 + totalLines * 0.25),
            rays: 8,
            life: 0.48,
            maxLife: 0.48,
          });
          this.ripples.push({
            x: ix,
            y: iy,
            radius: L.cellSize * 0.3,
            maxRadius: L.cellSize * 2.6,
            color: '#fde047',
            life: 0.42,
            maxLife: 0.42,
          });
        }
      }

      this.linesCleared += totalLines;
      this.combo += 1;
      this.comboGrace = this.hasRelic('flame_chain') ? 5 : 3;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;

      // 🔥 최대 콤보 기록 경쟁 체크!
      if (this.combo > this.bestCombo) {
        this.bestCombo = this.combo;
        this._saveMeta();
      }
      if (this.comboRecordToBeat > 0 && this.combo === this.comboRecordToBeat && this.combo >= 2) {
        this._addFloatingText(L.W / 2, L.boardY + 24, `🔥 콤보 1위 타이! (x${this.combo})`, '#fdba74', 18);
      } else if (this.combo >= 3 && this.combo > this.comboRecordToBeat) {
        this.comboRecordToBeat = this.combo;
        this._addFloatingText(L.W / 2, L.boardY + 24, `👑 NEW COMBO KING! x${this.combo}`, '#fde047', 21);
        this._spawnFireworkBurst(L.W * 0.5, L.boardY + 42, 22, ['#fde047', '#fb7185', '#fb923c', '#ffffff']);
        if (this.ui.onComboRecord) this.ui.onComboRecord(this.combo);
      }

      const lineBonus = totalLines * 10 * totalLines;
      let comboBonus = this.combo > 1 ? this.combo * 15 : 0;
      if (this.hasRelic('flame_chain')) comboBonus = Math.round(comboBonus * 1.5);

      let clearPts = lineBonus + comboBonus;
      if (this.hasRelic('row_ace') && fullRows.length > 0) clearPts += fullRows.length * 25;
      if (this.hasRelic('col_ace') && fullCols.length > 0) clearPts += fullCols.length * 25;
      if (this.hasRelic('combo_amp') && this.combo >= 2) clearPts = Math.round(clearPts * 1.5);
      if (this.hasRelic('multi_master') && totalLines >= 2) clearPts = Math.round(clearPts * 1.6);
      if (this.bossMod && this.bossMod.id === 'blitz') clearPts = Math.round(clearPts * 1.5);

      // 미니멀리스트 유물: 남은 블록 10칸 이하일 때 2배
      if (this.hasRelic('clean_boost')) {
        let remain = 0;
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            if (this.board[r][c] !== null) remain++;
          }
        }
        if (remain <= 10) clearPts *= 2;
      }

      // 폭발 체질 유물: 2줄 이상 동시 클리어 시 3x3 폭탄 +1
      if (this.hasRelic('bomb_body') && totalLines >= 2 && this.items.bomb3 < MAX_ITEM_COUNT) {
        this.items.bomb3 += 1;
        this.audio.playItemGain();
        this._addFloatingText(L.W / 2, L.boardY + L.boardOuter * 0.2, '+1 💣 폭발체질!', '#fde047', 18);
      }

      gained += clearPts;

      const isAllClear = this.board.every((row) => row.every((cell) => cell === null));
      const boardCx = L.boardX + L.boardOuter / 2;
      const boardCy = L.boardY + L.boardOuter / 2;

      if (isAllClear) {
        gained += 300;
        if (this.mode === 'timeattack') this._grantTimeBonus(15);
        this.audio.playAllClear();
        this.shake = 18;
        this.screenFlash = { alpha: 0.42, color: '#fde047' };
        this.banner = {
          text: 'ALL CLEAR!!',
          subText: '+300 BONUS',
          color: '#fde047',
          glowColor: 'rgba(250, 204, 21, 0.95)',
          life: 1.25,
          maxLife: 1.25,
        };
        this._spawnMultiClearSpectacle(boardCx, boardCy, 4);
        this._rewardRandomItem();
      } else {
        this.audio.playClear(totalLines, this.combo);
        this.shake = Math.min(18, 4 + totalLines * 3.4);

        if (totalLines >= 2) {
          const tiers = {
            2: { text: 'DOUBLE CLEAR!', color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.9)', flash: '#38bdf8', flashAlpha: 0.2 },
            3: { text: 'TRIPLE BLAST!!', color: '#fde047', glow: 'rgba(250, 204, 21, 0.95)', flash: '#fde047', flashAlpha: 0.32 },
            4: { text: 'QUAD MEGA!!', color: '#f472b6', glow: 'rgba(244, 114, 182, 0.95)', flash: '#f472b6', flashAlpha: 0.38 },
          };
          const tier = tiers[Math.min(totalLines, 4)] || {
            text: `${totalLines}× ULTRA!!`,
            color: '#c084fc',
            glow: 'rgba(192, 132, 252, 0.98)',
            flash: '#e879f9',
            flashAlpha: 0.42,
          };
          if (totalLines >= 5) {
            tier.text = `${totalLines}× ULTRA!!`;
          }

          this.screenFlash = { alpha: tier.flashAlpha, color: tier.flash };
          this.banner = {
            text: tier.text,
            subText: this.combo >= 2 ? `COMBO x${this.combo} · +${gained}` : `+${gained} PTS`,
            color: tier.color,
            glowColor: tier.glow,
            life: totalLines >= 3 ? 1.15 : 0.95,
            maxLife: totalLines >= 3 ? 1.15 : 0.95,
          };
          this._spawnMultiClearSpectacle(boardCx, boardCy, totalLines);

          // 3줄 이상 동시 클리어 시 보너스 아이템 +1 지급!
          if (totalLines >= 3) {
            this._rewardRandomItem();
          }
        }
      }

      const clampedX = Math.max(95, Math.min(L.W - 95, fx));
      const clampedY = Math.max(L.boardY + 34, fy - 10);
      this._addFloatingText(clampedX, clampedY, `+${gained}`, '#38bdf8', totalLines >= 2 ? 25 : 22);

      // ⏱️ 타임어택: 줄 클리어 & 콤보 시 시간 보너스 지급!
      if (this.mode === 'timeattack' && !isAllClear) {
        const lineSec = totalLines >= 4 ? 16 : totalLines === 3 ? 12 : totalLines === 2 ? 7 : 3;
        const comboSec = this.combo >= 2 ? 2 : 0;
        this._grantTimeBonus(lineSec + comboSec);
      }

      // ⚔️ 실시간 PvP: 2줄 이상 또는 3콤보 이상 시 상대 보드에 얼음 방해 블록 발사!
      if (this.mode === 'pvp_live' && this.pvp) {
        let atk = 0;
        if (totalLines === 2) atk += 1;
        else if (totalLines === 3) atk += 2;
        else if (totalLines >= 4) atk += 3;
        if (isAllClear) atk += 2;
        if (this.combo >= 3) atk += 1;
        if (atk > 0) {
          this.pvp.attacksSent += atk;
          if (this.pvp.isBot) {
            this.pvp.botStunSec = Math.min(6, (this.pvp.botStunSec || 0) + atk * 1.5);
            this._dropIceOnOppBoard(atk);
            this._addFloatingText(L.W / 2, L.boardY + 30, `💥 봇 얼음 공격 +${atk} (경직!)`, '#fde047', 21);
          } else {
            this.pvp.oppFlash = { type: 'hit', until: performance.now() + 450 };
            this._addFloatingText(L.W / 2, L.boardY + 30, `💥 상대 공격 +${atk} 발사!`, '#fde047', 22);
            if (this.ui.onPvpAttackSent) this.ui.onPvpAttackSent(atk);
          }
        }
      }

      if (this.combo >= 2 && totalLines === 1) {
        this._addFloatingText(L.W / 2, L.boardY + L.boardOuter * 0.36, `COMBO x${this.combo}!`, '#fb7185', 24);
      }
    } else {
      if (this.comboGrace > 0) {
        this.comboGrace -= 1;
        if (this.comboGrace === 0) this.combo = 0;
      }
      this.audio.playPlace(piece.size);
    }

    this._addScore(gained);

    // 🏅 업적, 🎯 데일리 미션 & 📊 내 전적 통계 기록
    const isAllClearNow = totalLines > 0 && this.board.every((row) => row.every((cell) => cell === null));
    this._checkAchievements({
      placedDelta: 1,
      multiLine: totalLines,
      combo: this.combo,
      score: this.score,
      allClearDelta: isAllClearNow ? 1 : 0,
    });
    this.profile.recordPlacement(totalLines, this.score, this.maxCombo);
    const mEvents = [
      ['place', 1, false],
      ['scoreRun', this.score, true],
      ['combo', this.combo, true],
    ];
    if (totalLines > 0) mEvents.push(['lines', totalLines, false]);
    if (totalLines >= 2) mEvents.push(['multiClear', 1, false]);
    if (this.mode === 'timeattack') mEvents.push(['timePlay', 1, false]);
    this._recordMissions(mEvents);

    // 📅 일일 챌린지 목표 달성 스탬프 체크
    this._checkDailyMilestone();

    if (this.tray.every((p) => p === null)) {
      this._spawnNewTray();
    } else {
      this._recomputeTrayFits();
    }

    // ⚔️ 로그라이크 라운드 클리어 / 제한 수 소진 체크
    if (this.mode === 'roguelike') {
      if (this.roundScore >= this.roundTarget) {
        this._handleRoundClear();
        return true;
      }
      if (this.movesLeft <= 0) {
        this.isGameOver = true;
        this.activeItem = null;
        this.itemTarget = null;
        this.audio.playGameOver();
        this._syncUI(true);
        this._saveState();
        setTimeout(() => {
          if (this.isGameOver) this.ui.onGameOver(this._stats());
        }, 460);
        return true;
      }
    }

    // 📅 일일 챌린지 20수 소진 시 정산 종료
    if (this.mode === 'daily' && this.movesLeft <= 0) {
      if (this.dailyClearedThisRun) {
        this.dailyCalendar.markCleared(this.dailyDate, this.score, this.maxCombo);
      }
      this.isGameOver = true;
      this.activeItem = null;
      this.itemTarget = null;
      this.audio.playAllClear();
      this._syncUI(true);
      this._saveState();
      setTimeout(() => {
        if (this.isGameOver) this.ui.onGameOver(this._stats());
      }, 460);
      return true;
    }

    if (this._checkGameOver()) {
      return true;
    }

    this._syncUI(true);
    this._saveState();
    return true;
  }

  _grantTimeBonus(seconds) {
    if (this.mode !== 'timeattack' || this.isGameOver || seconds <= 0) return;
    this.timeStarted = true;
    this.timeLeft = Math.min(TIMEATTACK_MAX, this.timeLeft + seconds);
    this._lastTickSec = Math.ceil(this.timeLeft);
    const L = this.renderer.layout;
    if (L) {
      this._addFloatingText(L.W / 2, L.boardY + 28, `⏱️ +${seconds}초!`, '#34d399', 22);
    }
    if (this.ui.onTimeBonus) this.ui.onTimeBonus(seconds);
    if (this.ui.onTimeUpdate) this.ui.onTimeUpdate(this.timeLeft, this.timeStarted, TIMEATTACK_START);
  }

  _checkDailyMilestone() {
    if (this.mode !== 'daily' || this.dailyClearedThisRun) return;
    if (this.score >= this.dailyTarget && this.dailyTarget > 0) {
      this.dailyClearedThisRun = true;
      const { newlyStamped, streak } = this.dailyCalendar.markCleared(
        this.dailyDate,
        this.score,
        this.maxCombo
      );
      this._checkAchievements({ dailyClears: this.dailyCalendar.getTotalStamps() });
      const L = this.renderer.layout;
      if (L) {
        this._spawnMultiClearSpectacle(L.boardX + L.boardOuter / 2, L.boardY + L.boardOuter / 2, 3);
        this.banner = {
          text: '📅 일일 챌린지 클리어!',
          subText: newlyStamped ? `스탬프 획득! 🔥 ${streak}일 연속` : '남은 수로 최고 점수에 도전하세요!',
          color: '#34d399',
          glowColor: 'rgba(16, 185, 129, 0.95)',
          life: 1.3,
          maxLife: 1.3,
        };
      }
      this.audio.playAllClear();
      if (this.ui.onDailyStamped) this.ui.onDailyStamped(streak);
    }
  }

  _handleRoundClear() {
    const moveBonus = this.movesLeft * 10;
    if (moveBonus > 0) {
      this._addScore(moveBonus);
    }
    if (this.hasRelic('tactician')) {
      this.items.rotate = Math.min(MAX_ITEM_COUNT, this.items.rotate + 1);
      this.items.reroll = Math.min(MAX_ITEM_COUNT, this.items.reroll + 1);
    }

    const L = this.renderer.layout;
    if (L) {
      this._spawnMultiClearSpectacle(L.boardX + L.boardOuter / 2, L.boardY + L.boardOuter / 2, 3);
      this.banner = {
        text: `🎉 ROUND ${this.round} CLEAR!`,
        subText: moveBonus > 0 ? `잔여 수 보너스 +${moveBonus}` : '유물을 선택하세요!',
        color: '#fde047',
        glowColor: 'rgba(250, 204, 21, 0.95)',
        life: 1.1,
        maxLife: 1.1,
      };
    }

    this.audio.playAllClear();
    this.awaitingRelic = true;
    this.pendingRelicChoices = pickRelicChoices(this.relics, 3);
    this._syncUI(true);
    this._saveState();

    setTimeout(() => {
      if (this.awaitingRelic && this.ui.onRelicChoices) {
        this.ui.onRelicChoices(this.pendingRelicChoices, this.round);
      }
    }, 520);
  }

  _addScore(points) {
    this.score += points;
    if (this.mode === 'roguelike') {
      this.roundScore += points;
    }
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.beatBestThisRun = true;

      // 👑 플레이 중 기존 최고 기록 돌파 시 실시간 황금 폭죽 축하!
      if (this._prevBestAtStart > 0 && !this._celebratedNewBest) {
        this._celebratedNewBest = true;
        this._triggerNewBestCelebration();
      }
    }
  }

  _triggerNewBestCelebration() {
    const L = this.renderer.layout;
    if (!L) return;
    this.audio.playNewBest();
    this.screenFlash = { alpha: 0.26, color: '#fbbf24' };
    this._spawnFireworkBurst(L.W * 0.28, L.boardY + 26, 20, ['#fde047', '#fbbf24', '#ffffff', '#fb923c']);
    this._spawnFireworkBurst(L.W * 0.72, L.boardY + 26, 20, ['#fde047', '#fbbf24', '#ffffff', '#38bdf8']);
    if (!this.banner) {
      this.banner = {
        text: '👑 NEW BEST!!',
        subText: `${this.bestScore.toLocaleString()} PTS`,
        color: '#fde047',
        glowColor: 'rgba(250, 204, 21, 0.95)',
        life: 1.15,
        maxLife: 1.15,
      };
    } else {
      this._addFloatingText(L.W / 2, L.boardY + 26, '👑 NEW BEST!!', '#fde047', 24);
    }
    if (this.ui.onNewBest) this.ui.onNewBest();
  }

  _spawnScoreOrbs(coords, count, color) {
    const L = this.renderer.layout;
    if (!L || !coords || coords.length === 0) return;
    const targetX = L.W * 0.5;
    const targetY = -22;

    for (let i = 0; i < count; i++) {
      const [r, c] = coords[Math.floor((i / count) * coords.length)];
      const rect = this.renderer.cellRect(r, c);
      const sx = rect.x + rect.size / 2 + (Math.random() - 0.5) * 10;
      const sy = rect.y + rect.size / 2 + (Math.random() - 0.5) * 10;
      const spreadX = (Math.random() - 0.5) * 150;
      const cpX = (sx + targetX) * 0.5 + spreadX;
      const cpY = Math.min(sy, L.boardY + L.boardOuter * 0.35) - 35 - Math.random() * 55;
      const duration = 0.44 + Math.random() * 0.24;

      this.scoreOrbs.push({
        sx,
        sy,
        cpX,
        cpY,
        tx: targetX,
        ty: targetY,
        x: sx,
        y: sy,
        color,
        size: 4.5 + Math.random() * 2.5,
        t: -i * 0.025, // 살짝 시차를 두고 연속 발사
        duration,
      });
    }
  }

  _boardOccupancy() {
    let filled = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.board[r][c] !== null) filled++;
      }
    }
    return filled / (GRID_SIZE * GRID_SIZE);
  }

  setFacesEnabled(flag) {
    this.facesEnabled = Boolean(flag);
    this._saveState();
  }

  _spawnMultiClearSpectacle(cx, cy, lines) {
    const L = this.renderer.layout;
    const festive = ['#fde047', '#38bdf8', '#fb7185', '#34d399', '#c084fc', '#ffffff'];

    // 중앙 다중 충격파 링
    const ringCount = Math.min(3, lines);
    for (let i = 0; i < ringCount; i++) {
      this.ripples.push({
        x: cx,
        y: cy,
        radius: L.cellSize * (0.4 + i * 0.35),
        maxRadius: L.boardOuter * (0.48 + i * 0.16),
        color: festive[i % festive.length],
        life: 0.45 + i * 0.1,
        maxLife: 0.45 + i * 0.1,
      });
    }

    // 중앙 스타버스트
    this.starbursts.push({
      x: cx,
      y: cy,
      color: lines >= 3 ? '#fde047' : '#38bdf8',
      radius: L.boardOuter * (0.28 + Math.min(3, lines) * 0.06),
      rays: lines >= 3 ? 12 : 8,
      life: 0.5,
      maxLife: 0.5,
    });

    // 폭죽 콘페티 + 별 버스트
    this._spawnFireworkBurst(cx, cy, lines >= 3 ? 42 : 24, festive);

    if (lines >= 3) {
      // 3줄 이상이면 양쪽 코너에서 추가 불꽃놀이
      const offsets = [
        [-L.boardOuter * 0.26, -L.boardOuter * 0.18],
        [L.boardOuter * 0.26, -L.boardOuter * 0.14],
        [0, L.boardOuter * 0.22],
      ];
      for (const [ox, oy] of offsets) {
        this._spawnFireworkBurst(cx + ox, cy + oy, 18, festive);
      }
    }
  }

  _spawnFireworkBurst(cx, cy, count, colors) {
    const shapes = ['star', 'spark', 'rect', 'circle'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = 110 + Math.random() * 260;
      const life = 0.5 + Math.random() * 0.42;
      const shape = shapes[i % shapes.length];
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 14,
        y: cy + (Math.random() - 0.5) * 14,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 65,
        size: shape === 'star' ? 7 + Math.random() * 6 : 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        color: colors[i % colors.length],
        shape,
        life,
        maxLife: life,
      });
    }
  }

  _spawnLandingParticles(baseRow, baseCol, piece) {
    const pal = this.renderer.getColor(piece.colorId);
    for (const [dr, dc] of piece.cells) {
      const rect = this.renderer.cellRect(baseRow + dr, baseCol + dc);
      const cx = rect.x + rect.size / 2;
      const cy = rect.y + rect.size / 2;
      for (let i = 0; i < 2; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 32 + Math.random() * 68;
        const life = 0.2 + Math.random() * 0.14;
        this.particles.push({
          x: cx + Math.cos(angle) * rect.size * 0.38,
          y: cy + Math.sin(angle) * rect.size * 0.38,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 12,
          size: 3 + Math.random() * 3,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 9,
          color: i === 0 ? pal.light : pal.base,
          shape: 'rect',
          life,
          maxLife: life,
        });
      }
    }
  }

  _spawnCellParticles(r, c, colorId, count, festive = false) {
    const rect = this.renderer.cellRect(r, c);
    const pal = this.renderer.getColor(colorId);
    const cx = rect.x + rect.size / 2;
    const cy = rect.y + rect.size / 2;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (festive ? 95 : 75) + Math.random() * (festive ? 240 : 190);
      const life = (festive ? 0.46 : 0.38) + Math.random() * 0.34;
      const shape = festive && i % 3 === 0 ? 'star' : festive && i % 3 === 1 ? 'spark' : 'rect';
      this.particles.push({
        x: cx + (Math.random() - 0.5) * rect.size * 0.5,
        y: cy + (Math.random() - 0.5) * rect.size * 0.5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (festive ? 70 : 45),
        size: shape === 'star' ? 6 + Math.random() * 5 : 5 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 13,
        color: festive && i === 0 ? '#ffffff' : i % 2 === 0 ? pal.light : pal.base,
        shape,
        life,
        maxLife: life,
      });
    }
  }

  _addFloatingText(x, y, text, color, fontSize = 22) {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      fontSize,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  _stats() {
    const timeUp = this.mode === 'timeattack' && this.timeLeft <= 0;
    return {
      mode: this.mode,
      dailyDate: this.dailyDate,
      dailyTarget: this.dailyTarget,
      dailyCleared: this.dailyClearedThisRun,
      timeUp,
      timeElapsed: Math.round(this.timeElapsed),
      score: this.score,
      bestScore: this.bestScore,
      prevBest: this._prevBestAtStart,
      linesCleared: this.linesCleared,
      maxCombo: this.maxCombo,
      bestCombo: this.bestCombo,
      round: this.round,
      relics: this.relics.slice(),
      movesOut: (this.mode === 'roguelike' && this.movesLeft <= 0 && this.roundScore < this.roundTarget) || (this.mode === 'daily' && this.movesLeft <= 0),
      beatBest: this.beatBestThisRun,
      canUndo: this.undosLeft > 0 && this.undoHistory.length > 0 && !timeUp,
      hasItems: this.hasAnyItem() && !timeUp && !((this.mode === 'roguelike' || this.mode === 'daily') && this.movesLeft <= 0),
    };
  }

  _syncUI(animateScore) {
    this.ui.onUpdateHUD({
      mode: this.mode,
      score: this.score,
      bestScore: this.bestScore,
      combo: this.combo,
      maxCombo: this.maxCombo,
      bestCombo: this.bestCombo,
      comboRecordToBeat: this.comboRecordToBeat,
      round: this.round,
      roundScore: this.roundScore,
      roundTarget: this.roundTarget,
      movesLeft: this.movesLeft,
      bossMod: this.bossMod,
      relics: this.relics.slice(),
      dailyDate: this.dailyDate,
      dailyTarget: this.dailyTarget,
      dailyCleared: this.dailyClearedThisRun || this.dailyCalendar.isCleared(this.dailyDate),
      dailyStreak: this.dailyCalendar.getCurrentStreak(),
      timeLeft: this.timeLeft,
      timeStarted: this.timeStarted,
      timeBase: TIMEATTACK_START,
      pvp: this.getPvpSnapshot(),
      achieveSummary: this.achievements.getSummary(),
      undosLeft: this.undosLeft,
      canUndo: this.undosLeft > 0 && this.undoHistory.length > 0 && !this.awaitingRelic && !(this.mode === 'timeattack' && this.timeLeft <= 0),
      items: { ...this.items },
      activeItem: this.activeItem,
      animateScore,
    });
  }

  _boardCellFromPoint(pt) {
    const L = this.renderer.layout;
    if (!L) return null;
    const step = L.cellSize + L.cellGap;
    const relX = pt.x - L.gridOriginX;
    const relY = pt.y - L.gridOriginY;
    const inner = GRID_SIZE * step - L.cellGap;
    if (relX < -8 || relY < -8 || relX > inner + 8 || relY > inner + 8) return null;
    const col = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(relX / step)));
    const row = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(relY / step)));
    return { row, col };
  }

  // 입력 처리 (마우스 + 모바일 터치 통합 Pointer Events)
  _bindInput() {
    const getCanvasPoint = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.isGameOver) return;
      if (this.mode === 'pvp_live' && this.pvp && this.pvp.countdownMs > 0) return;
      this.audio.unlock();

      const pt = getCanvasPoint(e);
      const L = this.renderer.layout;
      if (!L) return;

      // 1) 아이템: 블록 회전 모드
      if (this.activeItem === 'rotate') {
        if (pt.y >= L.trayY - 14 && pt.y <= L.trayY + L.trayH + 20) {
          const relX = pt.x - L.trayX;
          if (relX >= -10 && relX <= L.trayW + 10) {
            const slotIndex = Math.max(0, Math.min(2, Math.floor(relX / L.slotW)));
            if (this.tray[slotIndex]) {
              this._useRotateOnSlot(slotIndex);
              return;
            }
          }
        }
        // 트레이 외부를 누르면 회전 모드 취소
        this.cancelActiveItem();
        return;
      }

      // 2) 아이템: 보드 타겟형 (3x3 폭탄, 5x5 폭탄, 십자 레이저)
      if (this.activeItem === 'bomb3' || this.activeItem === 'bomb5' || this.activeItem === 'laser') {
        const cell = this._boardCellFromPoint(pt);
        if (cell) {
          this._itemAiming = true;
          this.itemTarget = cell;
          this.canvas.setPointerCapture(e.pointerId);
        } else {
          this.cancelActiveItem();
        }
        return;
      }

      // 3) 기본 모드: 트레이에서 블록 드래그
      if (pt.y >= L.trayY - 14 && pt.y <= L.trayY + L.trayH + 20) {
        const relX = pt.x - L.trayX;
        if (relX < -10 || relX > L.trayW + 10) return;

        const slotIndex = Math.max(0, Math.min(2, Math.floor(relX / L.slotW)));
        const piece = this.tray[slotIndex];
        if (!piece) return;

        const liftY = e.pointerType === 'touch' ? Math.max(76, L.cellSize * 1.95) : 0;

        if (this.returnAnim && this.returnAnim.slotIndex === slotIndex) {
          this.returnAnim = null;
        }

        this.drag = {
          pointerId: e.pointerId,
          slotIndex,
          piece,
          x: pt.x,
          y: pt.y - liftY,
          liftY,
          scale: L.trayCellSize / L.cellSize,
          targetScale: 0.96,
          wobble: 1.0,
        };

        const slotCenter = this.renderer.slotCenter(slotIndex);
        const pal = this.renderer.getColor(piece.colorId);
        this.ripples.push({
          x: slotCenter.x,
          y: slotCenter.y,
          radius: L.trayCellSize * 0.5,
          maxRadius: L.slotW * 0.42,
          color: pal.light,
          life: 0.22,
          maxLife: 0.22,
        });
        this.shake = Math.max(this.shake, 1.4);

        this.canvas.setPointerCapture(e.pointerId);
        this.canvas.classList.add('dragging');
        if ((this.mode === 'timeattack' || this.mode === 'pvp_challenge') && !this.timeStarted) {
          this.timeStarted = true;
          if (this.ui.onTimeUpdate) this.ui.onTimeUpdate(this.timeLeft, true, this.pvp ? this.pvp.duration : TIMEATTACK_START);
        }
        this.audio.playPickup();
        this._updateHover();
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const pt = getCanvasPoint(e);

      // 보드 조준형 아이템 호버/드래그 미리보기
      if (this.activeItem === 'bomb3' || this.activeItem === 'bomb5' || this.activeItem === 'laser') {
        this.itemTarget = this._boardCellFromPoint(pt);
        return;
      }

      if (!this.drag || e.pointerId !== this.drag.pointerId) return;
      this.drag.x = pt.x;
      this.drag.y = pt.y - this.drag.liftY;
      this._updateHover();
    });

    const endDrag = (e) => {
      // 보드 조준형 아이템 발동
      if (this._itemAiming && (this.activeItem === 'bomb3' || this.activeItem === 'bomb5' || this.activeItem === 'laser')) {
        this._itemAiming = false;
        try {
          this.canvas.releasePointerCapture(e.pointerId);
        } catch (_) {}
        const pt = getCanvasPoint(e);
        const cell = this._boardCellFromPoint(pt) || this.itemTarget;
        if (cell) {
          this._executeBoardItem(this.activeItem, cell.row, cell.col);
        }
        return;
      }

      if (!this.drag || e.pointerId !== this.drag.pointerId) return;
      const { slotIndex, piece, x, y, scale } = this.drag;
      const target = this.hoverPos;

      this.drag = null;
      this.hoverPos = null;
      this.hoverClear = null;
      this.canvas.classList.remove('dragging');
      try {
        this.canvas.releasePointerCapture(e.pointerId);
      } catch (_) {}

      if (target) {
        this._placePiece(slotIndex, target.row, target.col);
      } else {
        this.returnAnim = {
          slotIndex,
          piece,
          fromX: x,
          fromY: y,
          fromScale: scale,
          t: 0,
          duration: 0.14,
        };
        this.shake = Math.max(this.shake, 1.8);
        this.audio.playInvalid();
      }
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
    this.canvas.addEventListener('pointerleave', () => {
      if (!this._itemAiming && this.activeItem) {
        this.itemTarget = null;
      }
    });
  }

  _updateHover() {
    if (!this.drag) {
      this.hoverPos = null;
      this.hoverClear = null;
      return;
    }

    const L = this.renderer.layout;
    const { piece, x, y } = this.drag;
    const step = L.cellSize + L.cellGap;

    const pieceW = piece.cols * L.cellSize + (piece.cols - 1) * L.cellGap;
    const pieceH = piece.rows * L.cellSize + (piece.rows - 1) * L.cellGap;
    const topLeftX = x - pieceW / 2;
    const topLeftY = y - pieceH / 2;

    const exactCol = (topLeftX - L.gridOriginX) / step;
    const exactRow = (topLeftY - L.gridOriginY) / step;

    const roundRow = Math.round(exactRow);
    const roundCol = Math.round(exactCol);

    let best = null;
    let bestDist = Infinity;

    const candidates = [
      [roundRow, roundCol],
      [roundRow - 1, roundCol],
      [roundRow + 1, roundCol],
      [roundRow, roundCol - 1],
      [roundRow, roundCol + 1],
    ];

    for (const [r, c] of candidates) {
      const dist = Math.hypot(r - exactRow, c - exactCol);
      const maxTolerance = r === roundRow && c === roundCol ? 0.65 : 0.45;
      if (dist <= maxTolerance && dist < bestDist && this.canPlaceAt(piece, r, c)) {
        best = { row: r, col: c };
        bestDist = dist;
      }
    }

    const prevRow = this.hoverPos ? this.hoverPos.row : -1;
    const prevCol = this.hoverPos ? this.hoverPos.col : -1;
    this.hoverPos = best;
    this.hoverClear = best ? this._previewClears(piece, best.row, best.col) : null;

    // 🎹 새 칸으로 스냅될 때마다 현재 BGM 음계에 맞춰 부드러운 하모니 틱 연주!
    if (best && (best.row !== prevRow || best.col !== prevCol)) {
      const hasClear = Boolean(this.hoverClear && (this.hoverClear.rows.length > 0 || this.hoverClear.cols.length > 0));
      this.audio.playHoverSnap(best.row, best.col, hasClear);
    }
  }

  _startLoop() {
    const tick = (now) => {
      const dt = Math.min(0.05, (now - this._lastTime) / 1000);
      this._lastTime = now;

      this._update(dt);

      const itemPreviewCells =
        this.activeItem && this.itemTarget
          ? this.getItemAffectedCells(this.activeItem, this.itemTarget.row, this.itemTarget.col)
          : null;

      const beatPulse = this.ui.getBeatPulse ? this.ui.getBeatPulse() : 0;
      const tutorialHint = this._computeTutorialHint();

      this.renderer.render(
        {
          board: this.board,
          iceGrid: this.iceGrid,
          lockedGrid: this.lockedGrid,
          tray: this.tray,
          trayFitFlags: this.trayFitFlags,
          drag: this.drag,
          hoverPos: this.hoverPos,
          hoverClear: this.hoverClear,
          activeItem: this.activeItem,
          itemTarget: this.itemTarget,
          itemPreviewCells,
          tutorialHint,
          particles: this.particles,
          clearAnims: this.clearAnims,
          placeAnims: this.placeAnims,
          ripples: this.ripples,
          waveRipples: this.waveRipples,
          embers: this.embers,
          scoreOrbs: this.scoreOrbs,
          lineBeams: this.lineBeams,
          starbursts: this.starbursts,
          banner: this.banner,
          screenFlash: this.screenFlash,
          returnAnim: this.returnAnim,
          trayWobble: this.trayWobble,
          floatingTexts: this.floatingTexts,
          shake: this.shake,
          dropKickY: this.dropKickY,
          combo: this.combo,
          occupancy: this._boardOccupancy(),
          timeUrgent: this.mode === 'timeattack' && this.timeStarted && this.timeLeft <= 10 && this.timeLeft > 0,
          facesEnabled: this.facesEnabled,
          isGameOver: this.isGameOver,
          beatPulse,
        },
        now
      );

      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _update(dt) {
    // ⏱️ 타임어택 & ⚔️ PvP 카운트다운
    if ((this.mode === 'timeattack' || this.mode === 'pvp_challenge') && this.timeStarted && !this.isGameOver) {
      const paused = document.hidden || (this.ui.isTimerPaused && this.ui.isTimerPaused());
      if (!paused) {
        this.timeLeft = Math.max(0, this.timeLeft - dt);
        this.timeElapsed += dt;

        const secCeil = Math.ceil(this.timeLeft);
        if (secCeil <= 10 && secCeil > 0 && secCeil < this._lastTickSec) {
          this._lastTickSec = secCeil;
          this.audio.playTimerTick(secCeil <= 3);
        }

        this._timeUiAccum += dt;
        if (this._timeUiAccum >= 0.06 || this.timeLeft <= 0) {
          this._timeUiAccum = 0;
          if (this.mode === 'pvp_challenge') {
            if (this.ui.onPvpHudUpdate) this.ui.onPvpHudUpdate(this.getPvpSnapshot());
          } else if (this.ui.onTimeUpdate) {
            this.ui.onTimeUpdate(this.timeLeft, true, TIMEATTACK_START);
          }
        }

        if (this.timeLeft <= 0) {
          if (this.mode === 'pvp_challenge') {
            this._finishChallengeMatch();
          } else {
            this.isGameOver = true;
            this.drag = null;
            this.hoverPos = null;
            this.hoverClear = null;
            this.activeItem = null;
            this.itemTarget = null;
            this.canvas.classList.remove('dragging');
            this.audio.playTimeUp();
            this.shake = 10;
            this.banner = {
              text: '⏱️ TIME UP!',
              subText: `${this.score.toLocaleString()} PTS`,
              color: '#fb7185',
              glowColor: 'rgba(244, 63, 94, 0.95)',
              life: 1.0,
              maxLife: 1.0,
            };
            this._syncUI(false);
            this._saveState();
            setTimeout(() => {
              if (this.isGameOver) this.ui.onGameOver(this._stats());
            }, 480);
          }
        }
      }
    } else if (this.mode === 'pvp_live' && this.pvp && !this.isGameOver) {
      const paused = this.pvp.isBot && (document.hidden || (this.ui.isTimerPaused && this.ui.isTimerPaused()));
      if (!paused) {
        if (this.pvp.countdownMs > 0) {
          this.pvp.countdownMs = Math.max(0, this.pvp.countdownMs - dt * 1000);
        } else {
          this.timeLeft = Math.max(0, this.timeLeft - dt);
          if (this.pvp.isBot) {
            this._updateBotPvp(dt);
          }
          const secCeil = Math.ceil(this.timeLeft);
          if (secCeil <= 10 && secCeil > 0 && secCeil < this._lastTickSec) {
            this._lastTickSec = secCeil;
            this.audio.playTimerTick(secCeil <= 3);
          }
          if (this.pvp.isBot && this.timeLeft <= 0) {
            this._finishBotMatch(false);
          }
        }
      }
      this._timeUiAccum += dt;
      if (this._timeUiAccum >= 0.08) {
        this._timeUiAccum = 0;
        if (this.ui.onPvpHudUpdate) this.ui.onPvpHudUpdate(this.getPvpSnapshot());
      }
    }

    if (this.drag) {
      this.drag.scale += (this.drag.targetScale - this.drag.scale) * Math.min(1, dt * 18);
      if (this.drag.wobble > 0) {
        this.drag.wobble = Math.max(0, this.drag.wobble - dt * 4.6);
      }
    }

    if (this.returnAnim) {
      this.returnAnim.t += dt / this.returnAnim.duration;
      if (this.returnAnim.t >= 1) {
        const idx = this.returnAnim.slotIndex;
        this.returnAnim = null;
        this.trayWobble[idx] = 1.0;
      }
    }

    for (let i = 0; i < 3; i++) {
      if (this.trayWobble[i] > 0) {
        this.trayWobble[i] = Math.max(0, this.trayWobble[i] - dt * 4.5);
      }
    }

    for (let i = this.placeAnims.length - 1; i >= 0; i--) {
      this.placeAnims[i].life -= dt;
      if (this.placeAnims[i].life <= 0) this.placeAnims.splice(i, 1);
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.life -= dt;
      if (rp.life <= 0) {
        this.ripples.splice(i, 1);
        continue;
      }
      const p = 1 - rp.life / rp.maxLife;
      const eased = 1 - (1 - p) * (1 - p);
      rp.radius = rp.maxRadius * (0.28 + 0.72 * eased);
    }

    // 🌊 보드 물결 파동 진행
    for (let i = this.waveRipples.length - 1; i >= 0; i--) {
      const w = this.waveRipples[i];
      w.radius += w.speed * dt;
      if (w.radius > w.maxRadius) {
        this.waveRipples.splice(i, 1);
      }
    }

    // 🔥 콤보 피버 상승 불씨 파티클 생성 및 갱신
    if (this.combo >= 2 && !this.isGameOver && this.renderer.layout) {
      const L = this.renderer.layout;
      this._emberTimer -= dt;
      const interval = this.combo >= 4 ? 0.045 : this.combo >= 3 ? 0.075 : 0.12;
      if (this._emberTimer <= 0) {
        this._emberTimer = interval;
        const colors = this.combo >= 4
          ? ['#fde047', '#f472b6', '#38bdf8', '#fb923c']
          : this.combo >= 3
            ? ['#fde047', '#fb923c', '#fb7185']
            : ['#fbbf24', '#38bdf8'];
        const fromSide = Math.random() < 0.4;
        const ex = fromSide
          ? (Math.random() < 0.5 ? L.boardX + 4 : L.boardX + L.boardOuter - 4)
          : L.boardX + 10 + Math.random() * (L.boardOuter - 20);
        const ey = fromSide
          ? L.boardY + L.boardOuter * (0.3 + Math.random() * 0.7)
          : L.boardY + L.boardOuter + 4;
        const life = 0.85 + Math.random() * 0.75;
        this.embers.push({
          x: ex,
          y: ey,
          vx: (Math.random() - 0.5) * 18,
          vy: -(38 + Math.random() * 52),
          phase: Math.random() * Math.PI * 2,
          size: 2.5 + Math.random() * 3.2,
          color: colors[Math.floor(Math.random() * colors.length)],
          life,
          maxLife: life,
        });
      }
    }
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const em = this.embers[i];
      em.life -= dt;
      if (em.life <= 0) {
        this.embers.splice(i, 1);
        continue;
      }
      em.phase += dt * 5;
      em.x += (em.vx + Math.sin(em.phase) * 16) * dt;
      em.y += em.vy * dt;
    }

    // 🧲 점수판으로 날아가는 구슬 업데이트
    for (let i = this.scoreOrbs.length - 1; i >= 0; i--) {
      const orb = this.scoreOrbs[i];
      orb.t += dt / orb.duration;
      if (orb.t < 0) continue;
      if (orb.t >= 1) {
        this.scoreOrbs.splice(i, 1);
        this.audio.playOrbTick();
        if (this.ui.onOrbArrived) this.ui.onOrbArrived();
        continue;
      }
      // Ease-in-out quadratic Bezier
      const p = orb.t < 0.5 ? 2 * orb.t * orb.t : 1 - Math.pow(-2 * orb.t + 2, 2) / 2;
      const inv = 1 - p;
      orb.x = inv * inv * orb.sx + 2 * inv * p * orb.cpX + p * p * orb.tx;
      orb.y = inv * inv * orb.sy + 2 * inv * p * orb.cpY + p * p * orb.ty;
    }

    for (let i = this.lineBeams.length - 1; i >= 0; i--) {
      this.lineBeams[i].life -= dt;
      if (this.lineBeams[i].life <= 0) this.lineBeams.splice(i, 1);
    }

    for (let i = this.starbursts.length - 1; i >= 0; i--) {
      this.starbursts[i].life -= dt;
      if (this.starbursts[i].life <= 0) this.starbursts.splice(i, 1);
    }

    if (this.banner) {
      this.banner.life -= dt;
      if (this.banner.life <= 0) this.banner = null;
    }

    if (this.screenFlash.alpha > 0) {
      this.screenFlash.alpha = Math.max(0, this.screenFlash.alpha - dt * 1.45);
    }

    for (const piece of this.tray) {
      if (piece && piece.spawnAnim > 0) {
        piece.spawnAnim = Math.max(0, piece.spawnAnim - dt * 4.5);
      }
    }

    for (let i = this.clearAnims.length - 1; i >= 0; i--) {
      this.clearAnims[i].life -= dt;
      if (this.clearAnims[i].life <= 0) this.clearAnims.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += (p.shape === 'star' ? 320 : 420) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 44 * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 28);
    }
    if (this.dropKickY > 0.05) {
      this.dropKickY *= Math.pow(0.001, dt);
    } else {
      this.dropKickY = 0;
    }
  }

  _saveMeta() {
    try {
      localStorage.setItem(
        META_KEY,
        JSON.stringify({
          mode: this.mode,
          bestCombo: this.bestCombo,
          facesEnabled: this.facesEnabled,
          soundEnabled: this.audio.enabled,
        })
      );
    } catch (_) {}
  }

  _loadMeta() {
    try {
      const raw = localStorage.getItem(META_KEY);
      if (!raw) return;
      const m = JSON.parse(raw);
      if (['classic', 'roguelike', 'daily', 'timeattack'].includes(m.mode)) this.mode = m.mode;
      if (typeof m.bestCombo === 'number') this.bestCombo = m.bestCombo;
      if (typeof m.facesEnabled === 'boolean') this.facesEnabled = m.facesEnabled;
      if (typeof m.soundEnabled === 'boolean') {
        this.audio.setEnabled(m.soundEnabled);
        this.ui.onSoundChanged(m.soundEnabled);
      }
    } catch (_) {}
  }

  _saveState() {
    if (this.isPvpMode()) return;
    this._saveMeta();
    try {
      const key = SAVE_KEYS[this.mode] || SAVE_KEYS.classic;
      const data = {
        board: this.board,
        iceGrid: this.iceGrid,
        lockedGrid: this.lockedGrid,
        tray: this.tray,
        score: this.score,
        bestScore: this.bestScore,
        linesCleared: this.linesCleared,
        combo: this.combo,
        maxCombo: this.maxCombo,
        comboGrace: this.comboGrace,
        undosLeft: this.undosLeft,
        items: this.items,
        round: this.round,
        roundScore: this.roundScore,
        roundTarget: this.roundTarget,
        movesLeft: this.movesLeft,
        bossMod: this.bossMod,
        relics: this.relics,
        awaitingRelic: this.awaitingRelic,
        pendingRelicChoices: this.pendingRelicChoices,
        dailyDate: this.dailyDate,
        dailyTarget: this.dailyTarget,
        dailyClearedThisRun: this.dailyClearedThisRun,
        dailyRngState: this._dailyRng ? this._dailyRng.getState() : null,
        timeLeft: this.timeLeft,
        timeStarted: this.timeStarted,
        timeElapsed: this.timeElapsed,
        isGameOver: this.isGameOver,
        soundEnabled: this.audio.enabled,
        facesEnabled: this.facesEnabled,
      };
      localStorage.setItem(key, JSON.stringify(data));
    } catch (_) {}
  }

  _loadSave(mode = this.mode) {
    try {
      const key = SAVE_KEYS[mode] || SAVE_KEYS.classic;
      const raw = localStorage.getItem(key);
      if (!raw) return false;
      const d = JSON.parse(raw);
      if (!Array.isArray(d.board) || d.board.length !== GRID_SIZE) return false;
      if (!Array.isArray(d.tray) || d.tray.length !== 3) return false;
      // 일일 모드는 날짜가 바뀌었으면 오늘의 새 퍼즐로 리셋
      if (mode === 'daily' && d.dailyDate !== getTodayKey()) return false;

      this.board = d.board;
      this.iceGrid = Array.isArray(d.iceGrid) && d.iceGrid.length === GRID_SIZE ? d.iceGrid : this._emptyBoolGrid();
      this.lockedGrid = Array.isArray(d.lockedGrid) && d.lockedGrid.length === GRID_SIZE ? d.lockedGrid : this._emptyBoolGrid();
      this.tray = d.tray.map((p) => (p ? { ...p, spawnAnim: 0 } : null));
      this.score = Number(d.score) || 0;
      this.bestScore = Number(d.bestScore) || 0;
      this._prevBestAtStart = this.bestScore;
      this._celebratedNewBest = this.score > 0 && this.score >= this.bestScore;
      this.linesCleared = Number(d.linesCleared) || 0;
      this.combo = Number(d.combo) || 0;
      this.maxCombo = Number(d.maxCombo) || 0;
      if (this.maxCombo > this.bestCombo) this.bestCombo = this.maxCombo;
      this.comboGrace = Number(d.comboGrace) || 0;
      this.undosLeft = typeof d.undosLeft === 'number' ? d.undosLeft : INITIAL_UNDOS;
      if (d.items && typeof d.items === 'object') {
        this.items = {
          rotate: typeof d.items.rotate === 'number' ? d.items.rotate : INITIAL_ITEMS.rotate,
          bomb3: typeof d.items.bomb3 === 'number' ? d.items.bomb3 : INITIAL_ITEMS.bomb3,
          bomb5: typeof d.items.bomb5 === 'number' ? d.items.bomb5 : INITIAL_ITEMS.bomb5,
          reroll: typeof d.items.reroll === 'number' ? d.items.reroll : INITIAL_ITEMS.reroll,
          laser: typeof d.items.laser === 'number' ? d.items.laser : INITIAL_ITEMS.laser,
        };
      }
      this.round = Number(d.round) || 1;
      this.roundScore = Number(d.roundScore) || 0;
      this.roundTarget = Number(d.roundTarget) || (mode === 'roguelike' ? getRoundSpec(this.round, false).target : 0);
      this.movesLeft = typeof d.movesLeft === 'number' ? d.movesLeft : (mode === 'roguelike' ? getRoundSpec(this.round, false).moves : 0);
      this.bossMod = d.bossMod || null;
      this.relics = Array.isArray(d.relics) ? d.relics : [];
      this.awaitingRelic = Boolean(d.awaitingRelic);
      this.pendingRelicChoices = Array.isArray(d.pendingRelicChoices) ? d.pendingRelicChoices : [];
      if (mode === 'daily') {
        const spec = getDailySpec(getTodayKey());
        this.dailyDate = spec.dateKey;
        this.dailyTarget = Number(d.dailyTarget) || spec.target;
        this.dailyClearedThisRun = Boolean(d.dailyClearedThisRun);
        this._dailyRng = createSeededRng(typeof d.dailyRngState === 'number' ? d.dailyRngState : spec.seed);
        if (typeof d.movesLeft === 'number') this.movesLeft = d.movesLeft;
      }
      if (mode === 'timeattack') {
        this.timeLeft = typeof d.timeLeft === 'number' ? Math.max(0, d.timeLeft) : TIMEATTACK_START;
        this.timeStarted = Boolean(d.timeStarted) && this.timeLeft > 0;
        this.timeElapsed = Number(d.timeElapsed) || 0;
        this._lastTickSec = Math.ceil(this.timeLeft);
      }
      this.isGameOver = Boolean(d.isGameOver);
      return true;
    } catch (_) {
      return false;
    }
  }

  _loadTutorialDone() {
    try {
      return localStorage.getItem(TUTORIAL_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  _markTutorialDone() {
    const wasActive = !this.tutorialDone || this.forceTutorial;
    this.forceTutorial = false;
    if (this.tutorialDone) {
      if (wasActive && this.ui.onTutorialCompleted) this.ui.onTutorialCompleted();
      return;
    }
    this.tutorialDone = true;
    try {
      localStorage.setItem(TUTORIAL_KEY, '1');
    } catch (_) {}
    if (wasActive && this.ui.onTutorialCompleted) this.ui.onTutorialCompleted();
  }

  resetTutorial() {
    this.tutorialDone = false;
    this.forceTutorial = true;
    try {
      localStorage.removeItem(TUTORIAL_KEY);
    } catch (_) {}
  }

  _computeTutorialHint() {
    if (this.tutorialDone || this.isGameOver || this.drag || this.activeItem || this.awaitingRelic) return null;
    if (!this.forceTutorial && (this.score > 0 || this.bestScore > 0)) return null;
    for (let i = 0; i < 3; i++) {
      const piece = this.tray[i];
      if (!piece || !this.trayFitFlags[i]) continue;
      const prefR = Math.max(0, Math.floor((GRID_SIZE - piece.rows) / 2));
      const prefC = Math.max(0, Math.floor((GRID_SIZE - piece.cols) / 2));
      if (this.canPlaceAt(piece, prefR, prefC)) {
        return { slotIndex: i, piece, row: prefR, col: prefC };
      }
      for (let r = 0; r <= GRID_SIZE - piece.rows; r++) {
        for (let c = 0; c <= GRID_SIZE - piece.cols; c++) {
          if (this.canPlaceAt(piece, r, c)) {
            return { slotIndex: i, piece, row: r, col: c };
          }
        }
      }
    }
    return null;
  }

  setSoundEnabled(flag) {
    this.audio.setEnabled(flag);
    this._saveState();
  }
}
