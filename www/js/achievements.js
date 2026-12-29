// 🏅 업적 & 해금형 스킨 컬렉션 시스템

const ACHIEVE_KEY = 'block_pop_achievements_v1';

export const ACHIEVEMENTS = [
  {
    id: 'first_10',
    icon: '🎯',
    name: '첫 발걸음',
    desc: '누적 블록 10개 배치하기',
    metric: 'totalPlaced',
    goal: 10,
    reward: null,
  },
  {
    id: 'double_clear',
    icon: '💥',
    name: '더블 쇼타임',
    desc: '한 번에 2줄 이상 동시 클리어',
    metric: 'maxMultiLine',
    goal: 2,
    reward: null,
  },
  {
    id: 'triple_master',
    icon: '⚡',
    name: '트리플 마스터',
    desc: '한 번에 3줄 이상 동시 클리어',
    metric: 'maxMultiLine',
    goal: 3,
    reward: { part: 'block', id: 'royal', label: '👑 로열 골드 블록 해금' },
  },
  {
    id: 'combo_3',
    icon: '🔥',
    name: '콤보 파이터',
    desc: '연속 콤보 x3 달성하기',
    metric: 'bestCombo',
    goal: 3,
    reward: null,
  },
  {
    id: 'combo_4',
    icon: '🐉',
    name: '콤보의 제왕',
    desc: '연속 콤보 x4 달성하기',
    metric: 'bestCombo',
    goal: 4,
    reward: { part: 'board', id: 'dragon', label: '🔥 드래곤 파이어 보드 해금' },
  },
  {
    id: 'score_500',
    icon: '🌌',
    name: '스코어 헌터',
    desc: '한 판에 500점 달성하기',
    metric: 'bestScoreAny',
    goal: 500,
    reward: { part: 'bg', id: 'aurora', label: '🌌 오로라 갤럭시 배경 해금' },
  },
  {
    id: 'score_1500',
    icon: '🏆',
    name: '마스터 퍼즐러',
    desc: '한 판에 1,500점 달성하기',
    metric: 'bestScoreAny',
    goal: 1500,
    reward: null,
  },
  {
    id: 'rogue_boss',
    icon: '⚔️',
    name: '보스 슬레이어',
    desc: '로그라이크 3라운드 보스 돌파',
    metric: 'maxRogueRound',
    goal: 4,
    reward: null,
  },
  {
    id: 'daily_first',
    icon: '🌸',
    name: '오늘의 정복자',
    desc: '일일 챌린지 첫 클리어 달성',
    metric: 'dailyClears',
    goal: 1,
    reward: { part: 'palette', id: 'sakura', label: '🌸 벚꽃 에디션 팔레트 해금' },
  },
  {
    id: 'all_clear',
    icon: '✨',
    name: '완벽주의자',
    desc: '보드 올 클리어(ALL CLEAR) 달성',
    metric: 'allClears',
    goal: 1,
    reward: null,
  },
];

export const REWARD_LOCK_MAP = {};
for (const a of ACHIEVEMENTS) {
  if (a.reward) {
    REWARD_LOCK_MAP[`${a.reward.part}:${a.reward.id}`] = a;
  }
}

export class AchievementManager {
  constructor() {
    this.state = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(ACHIEVE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        return {
          stats: {
            totalPlaced: Number(d.stats?.totalPlaced) || 0,
            maxMultiLine: Number(d.stats?.maxMultiLine) || 0,
            bestCombo: Number(d.stats?.bestCombo) || 0,
            bestScoreAny: Number(d.stats?.bestScoreAny) || 0,
            maxRogueRound: Number(d.stats?.maxRogueRound) || 1,
            dailyClears: Number(d.stats?.dailyClears) || 0,
            allClears: Number(d.stats?.allClears) || 0,
          },
          unlocked: Array.isArray(d.unlocked) ? d.unlocked : [],
        };
      }
    } catch (_) {}
    return {
      stats: {
        totalPlaced: 0,
        maxMultiLine: 0,
        bestCombo: 0,
        bestScoreAny: 0,
        maxRogueRound: 1,
        dailyClears: 0,
        allClears: 0,
      },
      unlocked: [],
    };
  }

  _save() {
    try {
      localStorage.setItem(ACHIEVE_KEY, JSON.stringify(this.state));
    } catch (_) {}
  }

  isUnlocked(achievementId) {
    return this.state.unlocked.includes(achievementId);
  }

  getLockInfo(part, itemId) {
    const req = REWARD_LOCK_MAP[`${part}:${itemId}`];
    if (!req) return null;
    if (this.isUnlocked(req.id)) return null;
    return req;
  }

  /**
   * 통계 갱신 후 새로 달성된 업적 배열 반환
   */
  record(updates) {
    const s = this.state.stats;
    if (updates.placedDelta) s.totalPlaced += updates.placedDelta;
    if (updates.multiLine && updates.multiLine > s.maxMultiLine) s.maxMultiLine = updates.multiLine;
    if (updates.combo && updates.combo > s.bestCombo) s.bestCombo = updates.combo;
    if (updates.score && updates.score > s.bestScoreAny) s.bestScoreAny = updates.score;
    if (updates.rogueRound && updates.rogueRound > s.maxRogueRound) s.maxRogueRound = updates.rogueRound;
    if (updates.dailyClears && updates.dailyClears > s.dailyClears) s.dailyClears = updates.dailyClears;
    if (updates.allClearDelta) s.allClears += updates.allClearDelta;

    const newlyUnlocked = [];
    for (const a of ACHIEVEMENTS) {
      if (this.isUnlocked(a.id)) continue;
      const cur = s[a.metric] || 0;
      if (cur >= a.goal) {
        this.state.unlocked.push(a.id);
        newlyUnlocked.push(a);
      }
    }
    this._save();
    return newlyUnlocked;
  }

  getListWithProgress() {
    return ACHIEVEMENTS.map((a) => {
      const current = Math.min(a.goal, this.state.stats[a.metric] || 0);
      return {
        ...a,
        current,
        unlocked: this.isUnlocked(a.id),
      };
    });
  }

  getSummary() {
    return {
      unlockedCount: this.state.unlocked.length,
      totalCount: ACHIEVEMENTS.length,
    };
  }
}
