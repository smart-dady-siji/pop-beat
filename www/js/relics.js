// 로그라이크 모드 유물(Relic) 카드 & 보스 라운드 기믹 정의

export const RELICS = [
  {
    id: 'flame_chain',
    icon: '🔥',
    name: '불꽃 연쇄',
    rarity: 'RARE',
    desc: '콤보 유지 유예 3수 → 5수 연장 + 콤보 보너스 +50%',
  },
  {
    id: 'combo_amp',
    icon: '⚡',
    name: '콤보 증폭기',
    rarity: 'EPIC',
    desc: '콤보 x2 이상일 때 모든 줄 클리어 점수 ×1.5배!',
  },
  {
    id: 'multi_master',
    icon: '🌈',
    name: '멀티 마스터',
    rarity: 'EPIC',
    desc: '한 번에 2줄 이상 동시 클리어 시 점수 +60%',
  },
  {
    id: 'row_ace',
    icon: '📏',
    name: '가로 장인',
    rarity: 'COMMON',
    desc: '가로줄을 지울 때마다 줄당 +25 추가 점수',
  },
  {
    id: 'col_ace',
    icon: '📐',
    name: '세로 장인',
    rarity: 'COMMON',
    desc: '세로줄을 지울 때마다 줄당 +25 추가 점수',
  },
  {
    id: 'gold_square',
    icon: '💎',
    name: '황금 사각형',
    rarity: 'RARE',
    desc: '2×2 또는 3×3 정사각형 배치 시 즉시 +30점',
  },
  {
    id: 'bomb_body',
    icon: '💣',
    name: '폭발 체질',
    rarity: 'EPIC',
    desc: '2줄 이상 동시 클리어 시 3×3 폭탄 +1 자동 충전',
  },
  {
    id: 'tactician',
    icon: '🔄',
    name: '전술가의 가방',
    rarity: 'RARE',
    desc: '매 라운드 클리어 시 회전 +1 & 교체 +1 지급',
  },
  {
    id: 'tiny_boost',
    icon: '🧩',
    name: '작은 거인',
    rarity: 'COMMON',
    desc: '1~2칸 작은 블록 배치 시 즉시 +15점',
  },
  {
    id: 'giant_power',
    icon: '👑',
    name: '빅 블록 파워',
    rarity: 'RARE',
    desc: '5칸 이상 큰 블록 배치 시 즉시 +35점',
  },
  {
    id: 'hourglass',
    icon: '⏳',
    name: '시간의 모래시계',
    rarity: 'RARE',
    desc: '매 라운드 시작 시 제한 배치 수 +3 추가',
  },
  {
    id: 'clean_boost',
    icon: '✨',
    name: '미니멀리스트',
    rarity: 'EPIC',
    desc: '보드 잔여 블록 10칸 이하일 때 줄 클리어 2배!',
  },
];

export const RELIC_MAP = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const BOSS_MODIFIERS = [
  {
    id: 'ice',
    icon: '🧊',
    name: '얼음 봉인',
    desc: '얼음 블록은 줄을 2번 지워야 깨집니다!',
  },
  {
    id: 'lock',
    icon: '🔒',
    name: '중앙 봉인',
    desc: '이번 라운드 동안 중앙 2×2 칸을 쓸 수 없습니다!',
  },
  {
    id: 'blitz',
    icon: '⏱️',
    name: '스피드 보스',
    desc: '남은 수 -2 대신 줄 클리어 점수 +50%!',
  },
];

export function getRoundSpec(round, hasHourglass = false) {
  const isBoss = round > 0 && round % 3 === 0;
  // 점진적으로 올라가는 라운드 목표 점수
  const baseTarget = Math.round(110 * round + 35 * (round - 1) * (round - 1));
  const bossMod = isBoss
    ? BOSS_MODIFIERS[(Math.floor(round / 3) - 1) % BOSS_MODIFIERS.length]
    : null;

  let moves = 12 + Math.min(5, Math.floor((round - 1) / 2));
  if (bossMod && bossMod.id === 'blitz') moves = Math.max(8, moves - 2);
  if (hasHourglass) moves += 3;

  return {
    round,
    target: baseTarget,
    moves,
    isBoss,
    bossMod,
  };
}

export function pickRelicChoices(ownedIds, count = 3) {
  const ownedSet = new Set(ownedIds || []);
  const unowned = RELICS.filter((r) => !ownedSet.has(r.id));
  const pool = unowned.length >= count ? unowned.slice() : RELICS.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
