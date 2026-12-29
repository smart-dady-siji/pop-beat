// 🎯 오늘의 데일리 미션 3종 & 📊 내 전적(프로필) 매니저
import { getTodayKey, createSeededRng } from './daily.js';

const MISSION_KEY = 'pop_beat_missions_v1';
const PROFILE_KEY = 'pop_beat_profile_v1';

const MISSION_POOL = [
  { id: 'place_18',    type: 'place',      target: 18,  icon: '🧩', title: '블록 18회 배치하기',         rewardLabel: '랜덤 아이템 +1' },
  { id: 'lines_10',    type: 'lines',      target: 10,  icon: '✨', title: '총 10줄 클리어하기',         rewardLabel: '랜덤 아이템 +1' },
  { id: 'multi_2',     type: 'multiClear', target: 2,   icon: '💥', title: '2줄 이상 동시 클리어 2회',    rewardLabel: '랜덤 아이템 +1' },
  { id: 'combo_3',     type: 'combo',      target: 3,   icon: '🔥', title: '연속 콤보 x3 달성하기',       rewardLabel: '랜덤 아이템 +1' },
  { id: 'score_400',   type: 'scoreRun',   target: 400, icon: '🏆', title: '한 판에 400점 이상 달성',     rewardLabel: '랜덤 아이템 +1' },
  { id: 'item_2',      type: 'itemUse',    target: 2,   icon: '🎒', title: '아이템 2회 사용하기',         rewardLabel: '랜덤 아이템 +1' },
  { id: 'pvp_1',       type: 'pvpPlay',    target: 1,   icon: '⚔️', title: 'AI 또는 유저 1:1 대결 1판',   rewardLabel: '랜덤 아이템 +1' },
  { id: 'time_1',      type: 'timePlay',   target: 1,   icon: '⏱️', title: '타임어택 모드 1판 플레이',    rewardLabel: '랜덤 아이템 +1' },
];

function dateSeed(dateKey) {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class DailyMissionManager {
  constructor() {
    this.dateKey = getTodayKey();
    this.missions = [];
    this._loadOrCreate();
  }

  _pickDailyMissions(dateKey) {
    const rng = createSeededRng(dateSeed(`popbeat_m_${dateKey}`));
    const pool = MISSION_POOL.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 3).map((m) => ({
      ...m,
      progress: 0,
      completed: false,
      claimed: false,
    }));
  }

  _loadOrCreate() {
    const today = getTodayKey();
    this.dateKey = today;
    try {
      const raw = localStorage.getItem(MISSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.dateKey === today && Array.isArray(parsed.missions) && parsed.missions.length === 3) {
          this.missions = parsed.missions;
          return;
        }
      }
    } catch (_) {}
    this.missions = this._pickDailyMissions(today);
    this._save();
  }

  _save() {
    try {
      localStorage.setItem(
        MISSION_KEY,
        JSON.stringify({ dateKey: this.dateKey, missions: this.missions })
      );
    } catch (_) {}
  }

  ensureToday() {
    if (this.dateKey !== getTodayKey()) {
      this._loadOrCreate();
    }
  }

  /**
   * 이벤트 기록 -> 새로 달성된 미션 목록 반환
   */
  record(type, value = 1, isMaxMetric = false) {
    this.ensureToday();
    const newlyDone = [];
    let dirty = false;
    for (const m of this.missions) {
      if (m.type !== type || m.completed) continue;
      const next = isMaxMetric ? Math.max(m.progress, value) : m.progress + value;
      if (next !== m.progress) {
        m.progress = Math.min(m.target, next);
        dirty = true;
      }
      if (m.progress >= m.target && !m.completed) {
        m.completed = true;
        newlyDone.push(m);
        dirty = true;
      }
    }
    if (dirty) this._save();
    return newlyDone;
  }

  claim(missionId) {
    this.ensureToday();
    const m = this.missions.find((item) => item.id === missionId);
    if (!m || !m.completed || m.claimed) return null;
    m.claimed = true;
    this._save();
    return m;
  }

  getSummary() {
    this.ensureToday();
    const completedCount = this.missions.filter((m) => m.completed).length;
    const claimableCount = this.missions.filter((m) => m.completed && !m.claimed).length;
    return {
      dateKey: this.dateKey,
      missions: this.missions.map((m) => ({ ...m })),
      completedCount,
      claimableCount,
      totalCount: this.missions.length,
    };
  }
}

export class PlayerProfileStore {
  constructor() {
    this.data = this._load();
  }

  _load() {
    const fallback = {
      gamesPlayed: 0,
      totalBlocksPlaced: 0,
      totalLinesCleared: 0,
      bestScore: 0,
      bestCombo: 0,
      pvpWins: 0,
      pvpLosses: 0,
      pvpDraws: 0,
      botWins: 0,
      missionsClaimed: 0,
    };
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) return fallback;
      return { ...fallback, ...JSON.parse(raw) };
    } catch (_) {
      return fallback;
    }
  }

  _save() {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(this.data));
    } catch (_) {}
  }

  recordPlacement(linesCleared = 0, score = 0, maxCombo = 0) {
    this.data.totalBlocksPlaced += 1;
    this.data.totalLinesCleared += Math.max(0, Number(linesCleared) || 0);
    if (score > this.data.bestScore) this.data.bestScore = score;
    if (maxCombo > this.data.bestCombo) this.data.bestCombo = maxCombo;
    this._save();
  }

  recordGameFinished(score = 0, maxCombo = 0) {
    this.data.gamesPlayed += 1;
    if (score > this.data.bestScore) this.data.bestScore = score;
    if (maxCombo > this.data.bestCombo) this.data.bestCombo = maxCombo;
    this._save();
  }

  recordPvpResult(outcome, isBot = false, myScore = 0, myCombo = 0) {
    this.data.gamesPlayed += 1;
    if (outcome === 'win') {
      this.data.pvpWins += 1;
      if (isBot) this.data.botWins += 1;
    } else if (outcome === 'draw') {
      this.data.pvpDraws += 1;
    } else {
      this.data.pvpLosses += 1;
    }
    if (myScore > this.data.bestScore) this.data.bestScore = myScore;
    if (myCombo > this.data.bestCombo) this.data.bestCombo = myCombo;
    this._save();
  }

  recordMissionClaimed() {
    this.data.missionsClaimed += 1;
    this._save();
  }

  getRankTitle() {
    const pts =
      this.data.bestScore +
      this.data.totalLinesCleared * 8 +
      this.data.pvpWins * 180 +
      this.data.missionsClaimed * 60;
    if (pts >= 5000) return { icon: '👑', name: '팝비트 전설' };
    if (pts >= 2400) return { icon: '💎', name: '비트 마스터' };
    if (pts >= 1000) return { icon: '🔥', name: '콤보 헌터' };
    if (pts >= 350)  return { icon: '🎵', name: '리듬 루키' };
    return { icon: '🌱', name: '퍼즐 새싹' };
  }

  getSummary() {
    const totalPvp = this.data.pvpWins + this.data.pvpLosses + this.data.pvpDraws;
    const winRate = totalPvp > 0 ? Math.round((this.data.pvpWins / totalPvp) * 100) : 0;
    return {
      ...this.data,
      totalPvp,
      winRate,
      title: this.getRankTitle(),
    };
  }
}
