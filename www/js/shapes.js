// 색상 팔레트 (입체감 있는 타일 렌더링용)
export const PALETTE = [
  { id: 0, name: 'cyan',    base: '#0ea5e9', light: '#7dd3fc', dark: '#0369a1', glow: 'rgba(56, 189, 248, 0.55)' },
  { id: 1, name: 'amber',   base: '#f59e0b', light: '#fde68a', dark: '#b45309', glow: 'rgba(251, 191, 36, 0.55)' },
  { id: 2, name: 'rose',    base: '#f43f5e', light: '#fda4af', dark: '#be123c', glow: 'rgba(251, 113, 133, 0.55)' },
  { id: 3, name: 'emerald', base: '#10b981', light: '#6ee7b7', dark: '#047857', glow: 'rgba(52, 211, 153, 0.55)' },
  { id: 4, name: 'violet',  base: '#8b5cf6', light: '#c4b5fd', dark: '#6d28d9', glow: 'rgba(167, 139, 250, 0.55)' },
  { id: 5, name: 'orange',  base: '#f97316', light: '#fdba74', dark: '#c2410c', glow: 'rgba(251, 146, 60, 0.55)' },
  { id: 6, name: 'blue',    base: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8', glow: 'rgba(96, 165, 250, 0.55)' },
];

// 기본 블록 정의: [row, col] 좌표 목록과 등장 가중치
const RAW_SHAPES = [
  // 1칸
  { cells: [[0, 0]], weight: 5 },

  // 2칸 일자
  { cells: [[0, 0], [0, 1]], weight: 9 },
  { cells: [[0, 0], [1, 0]], weight: 9 },

  // 3칸 일자
  { cells: [[0, 0], [0, 1], [0, 2]], weight: 9 },
  { cells: [[0, 0], [1, 0], [2, 0]], weight: 9 },

  // 4칸 일자
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3]], weight: 7 },
  { cells: [[0, 0], [1, 0], [2, 0], [3, 0]], weight: 7 },

  // 5칸 일자
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], weight: 4 },
  { cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], weight: 4 },

  // 정사각형 2x2, 3x3
  { cells: [[0, 0], [0, 1], [1, 0], [1, 1]], weight: 11 },
  {
    cells: [
      [0, 0], [0, 1], [0, 2],
      [1, 0], [1, 1], [1, 2],
      [2, 0], [2, 1], [2, 2],
    ],
    weight: 4,
  },

  // 직사각형 2x3, 3x2
  { cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]], weight: 5 },
  { cells: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]], weight: 5 },

  // 작은 ㄱ자 (3칸, 4방향)
  { cells: [[0, 0], [1, 0], [1, 1]], weight: 7 },
  { cells: [[0, 1], [1, 0], [1, 1]], weight: 7 },
  { cells: [[0, 0], [0, 1], [1, 0]], weight: 7 },
  { cells: [[0, 0], [0, 1], [1, 1]], weight: 7 },

  // 큰 ㄱ자 (5칸, 4방향)
  { cells: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], weight: 3 },
  { cells: [[0, 2], [1, 2], [2, 0], [2, 1], [2, 2]], weight: 3 },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]], weight: 3 },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], weight: 3 },

  // T자 (4칸, 4방향)
  { cells: [[0, 0], [0, 1], [0, 2], [1, 1]], weight: 6 },
  { cells: [[1, 0], [1, 1], [1, 2], [0, 1]], weight: 6 },
  { cells: [[0, 0], [1, 0], [2, 0], [1, 1]], weight: 6 },
  { cells: [[0, 1], [1, 1], [2, 1], [1, 0]], weight: 6 },

  // L 테트로미노 (4칸, 4방향)
  { cells: [[0, 0], [1, 0], [2, 0], [2, 1]], weight: 5 },
  { cells: [[0, 1], [1, 1], [2, 1], [2, 0]], weight: 5 },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 0]], weight: 5 },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 2]], weight: 5 },

  // Z / S 테트로미노 (4칸)
  { cells: [[0, 0], [0, 1], [1, 1], [1, 2]], weight: 4 },
  { cells: [[0, 1], [0, 2], [1, 0], [1, 1]], weight: 4 },
  { cells: [[0, 0], [1, 0], [1, 1], [2, 1]], weight: 4 },
  { cells: [[0, 1], [1, 1], [1, 0], [2, 0]], weight: 4 },

  // 2칸 대각선 (재미 요소, 낮은 확률)
  { cells: [[0, 0], [1, 1]], weight: 2 },
  { cells: [[0, 1], [1, 0]], weight: 2 },
];

export const SHAPES = RAW_SHAPES.map((shape, idx) => {
  let maxR = 0;
  let maxC = 0;
  for (const [r, c] of shape.cells) {
    if (r > maxR) maxR = r;
    if (c > maxC) maxC = c;
  }
  return {
    shapeId: idx,
    cells: shape.cells,
    rows: maxR + 1,
    cols: maxC + 1,
    size: shape.cells.length,
    weight: shape.weight,
  };
});

let pieceUid = 1;

function pickWeightedShape(pool, rng = Math.random) {
  const totalWeight = pool.reduce((acc, s) => acc + s.weight, 0);
  let r = rng() * totalWeight;
  for (const s of pool) {
    r -= s.weight;
    if (r <= 0) return s;
  }
  return pool[pool.length - 1];
}

function makePiece(shape, colorId) {
  return {
    uid: pieceUid++,
    shapeId: shape.shapeId,
    cells: shape.cells.map(([r, c]) => [r, c]),
    rows: shape.rows,
    cols: shape.cols,
    size: shape.size,
    colorId,
    spawnAnim: 1, // 1 -> 0 애니메이션용
  };
}

/**
 * 3개짜리 트레이 생성 (과도한 억까 방지 + 색상 중복 최소화)
 */
export function generateTray(board, canFitFn, rng = Math.random) {
  const gridSize = board.length;
  let filled = 0;
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (board[r][c] !== null) filled++;
    }
  }
  const occupancy = filled / (gridSize * gridSize);

  const chosenShapes = [];
  let bigCount = 0;

  for (let i = 0; i < 3; i++) {
    // 큰 블록(5칸 이상)은 한 트레이에 최대 1개로 제한
    const candidates = bigCount >= 1
      ? SHAPES.filter((s) => s.size <= 4)
      : SHAPES;

    const picked = pickWeightedShape(candidates, rng);
    if (picked.size >= 5) bigCount++;
    chosenShapes.push(picked);
  }

  // 보드가 꽤 찼을 때(>= 35%) 최소 1개는 현재 보드에 들어가는 조각으로 보정
  const anyFits = chosenShapes.some((s) => canFitFn(s));
  if (!anyFits && occupancy >= 0.35) {
    const fittingPool = SHAPES.filter((s) => canFitFn(s));
    if (fittingPool.length > 0) {
      chosenShapes[Math.floor(rng() * 3)] = pickWeightedShape(fittingPool, rng);
    }
  }

  // 서로 다른 색상 3개 선택
  const colorIds = PALETTE.map((p) => p.id);
  for (let i = colorIds.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [colorIds[i], colorIds[j]] = [colorIds[j], colorIds[i]];
  }

  return chosenShapes.map((shape, idx) => makePiece(shape, colorIds[idx]));
}
