// 📅 일일 챌린지(Daily Seed) 결정론적 시드 난수 생성기 + 출석 달력 스탬프 저장

const DAILY_RECORD_KEY = 'block_pop_daily_calendar_v1';

export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function hashDateSeed(dateKey) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Mulberry32 — 빠르고 품질 좋은 결정론적 PRNG (상태 직렬화 가능)
export function createSeededRng(seedInt) {
  let state = seedInt >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.getState = () => state >>> 0;
  return next;
}

/**
 * 오늘 날짜 기반 일일 챌린지 규칙 생성 (전 세계 모든 플레이어 동일!)
 */
export function getDailySpec(dateKey = getTodayKey()) {
  const seed = hashDateSeed(`BLOCKPOP_DAILY_${dateKey}`);
  const rng = createSeededRng(seed);
  const goalOptions = [420, 480, 520, 560, 600];
  const target = goalOptions[Math.floor(rng() * goalOptions.length)];
  const moves = 20;

  // 날짜별 초기 장애물/보너스 패턴 (보드 위 6~8개 고정 시드 블록 배치로 매일 다른 시작판!)
  const starterCells = [];
  const count = 6 + Math.floor(rng() * 4);
  const used = new Set();
  for (let i = 0; i < count; i++) {
    const r = 1 + Math.floor(rng() * 6);
    const c = 1 + Math.floor(rng() * 6);
    const key = `${r},${c}`;
    if (!used.has(key)) {
      used.add(key);
      starterCells.push({ r, c, colorId: Math.floor(rng() * 7) });
    }
  }

  return {
    dateKey,
    seed: rng.getState(),
    target,
    moves,
    starterCells,
  };
}

export class DailyCalendarStore {
  constructor() {
    this.data = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(DAILY_RECORD_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.stamps === 'object') {
          return {
            stamps: parsed.stamps || {}, // { 'YYYY-MM-DD': { bestScore, maxCombo, clearedAt } }
            bestStreak: Number(parsed.bestStreak) || 0,
          };
        }
      }
    } catch (_) {}
    return { stamps: {}, bestStreak: 0 };
  }

  _save() {
    try {
      localStorage.setItem(DAILY_RECORD_KEY, JSON.stringify(this.data));
    } catch (_) {}
  }

  isCleared(dateKey = getTodayKey()) {
    return Boolean(this.data.stamps[dateKey]);
  }

  markCleared(dateKey, score, maxCombo) {
    const prev = this.data.stamps[dateKey];
    const newlyStamped = !prev;
    this.data.stamps[dateKey] = {
      bestScore: Math.max(prev?.bestScore || 0, score || 0),
      maxCombo: Math.max(prev?.maxCombo || 0, maxCombo || 0),
      clearedAt: prev?.clearedAt || Date.now(),
    };
    const streak = this.getCurrentStreak();
    if (streak > this.data.bestStreak) this.data.bestStreak = streak;
    this._save();
    return { newlyStamped, streak };
  }

  getTotalStamps() {
    return Object.keys(this.data.stamps).length;
  }

  getCurrentStreak() {
    const now = new Date();
    let streak = 0;
    const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const fmt = (dt) =>
      `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;

    // 오늘 안 깼어도 어제까지 연속이면 어제 기준 계산
    if (!this.data.stamps[fmt(cursor)]) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (this.data.stamps[fmt(cursor)]) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  getMonthCalendar(year, monthIndex) {
    const firstDay = new Date(year, monthIndex, 1).getDay();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const todayKey = getTodayKey();
    const cells = [];

    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        day: d,
        key,
        isToday: key === todayKey,
        stamp: this.data.stamps[key] || null,
      });
    }
    return {
      year,
      month: monthIndex + 1,
      cells,
      monthStamps: cells.filter((c) => c && c.stamp).length,
      totalStamps: this.getTotalStamps(),
      currentStreak: this.getCurrentStreak(),
      bestStreak: this.data.bestStreak,
    };
  }
}
