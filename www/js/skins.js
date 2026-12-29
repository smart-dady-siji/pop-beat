// 스킨(테마) 정의: 프리셋 + 개별 커스터마이징(배경, 블록 스타일, 색상 팔레트, 보드 스타일)

const SKIN_STORAGE_KEY = 'block_pop_skin_v1';

export const BACKGROUNDS = {
  midnight: {
    id: 'midnight',
    name: '미드나잇',
    swatch: 'linear-gradient(135deg, #1e293b 0%, #0f172a 55%, #1e1b4b 100%)',
    pageBg: 'radial-gradient(circle at 50% 0%, #1e293b 0%, #0f172a 55%, #1e1b4b 100%)',
    themeColor: '#0f172a',
    isLight: false,
    panel: 'rgba(30, 41, 59, 0.78)',
    panelBorder: 'rgba(148, 163, 184, 0.2)',
    textMain: '#f8fafc',
    textSub: '#94a3b8',
    accent: '#38bdf8',
    scoreGlow: 'rgba(56, 189, 248, 0.32)',
    gridOverlay: 'none',
  },
  wood: {
    id: 'wood',
    name: '코지 우드',
    swatch: 'linear-gradient(135deg, #5c3d2e 0%, #3b2419 60%, #24150e 100%)',
    pageBg: 'radial-gradient(circle at 50% 0%, #6b4735 0%, #3d261b 55%, #23140d 100%)',
    themeColor: '#3d261b',
    isLight: false,
    panel: 'rgba(74, 46, 32, 0.82)',
    panelBorder: 'rgba(245, 208, 169, 0.24)',
    textMain: '#fef3c7',
    textSub: '#d6b494',
    accent: '#f59e0b',
    scoreGlow: 'rgba(245, 158, 11, 0.32)',
    gridOverlay: 'repeating-linear-gradient(90deg, rgba(255,220,180,0.025) 0px, rgba(255,220,180,0.025) 2px, transparent 2px, transparent 28px)',
  },
  pastel: {
    id: 'pastel',
    name: '파스텔 캔디',
    swatch: 'linear-gradient(135deg, #fde2f3 0%, #e0e7ff 55%, #dcfce7 100%)',
    pageBg: 'radial-gradient(circle at 50% 0%, #fff1f8 0%, #e8eeff 55%, #e6f9f2 100%)',
    themeColor: '#f3e8ff',
    isLight: true,
    panel: 'rgba(255, 255, 255, 0.82)',
    panelBorder: 'rgba(148, 163, 184, 0.32)',
    textMain: '#1e293b',
    textSub: '#64748b',
    accent: '#ec4899',
    scoreGlow: 'rgba(236, 72, 153, 0.22)',
    gridOverlay: 'none',
  },
  cyber: {
    id: 'cyber',
    name: '사이버 네온',
    swatch: 'linear-gradient(135deg, #1b0633 0%, #090314 55%, #021d2b 100%)',
    pageBg: 'radial-gradient(circle at 50% 0%, #240747 0%, #090314 55%, #031525 100%)',
    themeColor: '#090314',
    isLight: false,
    panel: 'rgba(22, 10, 46, 0.82)',
    panelBorder: 'rgba(34, 211, 238, 0.32)',
    textMain: '#ecfeff',
    textSub: '#a5b4fc',
    accent: '#22d3ee',
    scoreGlow: 'rgba(34, 211, 238, 0.5)',
    gridOverlay: 'linear-gradient(rgba(34,211,238,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(232,121,249,0.05) 1px, transparent 1px)',
  },
  sunset: {
    id: 'sunset',
    name: '선셋 글로우',
    swatch: 'linear-gradient(135deg, #7c2d12 0%, #581c87 55%, #1e1b4b 100%)',
    pageBg: 'radial-gradient(circle at 50% 0%, #9a3412 0%, #581c87 50%, #1e1b4b 100%)',
    themeColor: '#581c87',
    isLight: false,
    panel: 'rgba(49, 20, 74, 0.78)',
    panelBorder: 'rgba(251, 146, 60, 0.28)',
    textMain: '#fff7ed',
    textSub: '#fdba74',
    accent: '#fb923c',
    scoreGlow: 'rgba(251, 146, 60, 0.42)',
    gridOverlay: 'none',
  },
  ocean: {
    id: 'ocean',
    name: '오션 브리즈',
    swatch: 'linear-gradient(135deg, #0e7490 0%, #0c4a6e 55%, #082f49 100%)',
    pageBg: 'radial-gradient(circle at 50% 0%, #0f766e 0%, #0c4a6e 52%, #071e36 100%)',
    themeColor: '#0c4a6e',
    isLight: false,
    panel: 'rgba(8, 47, 73, 0.78)',
    panelBorder: 'rgba(103, 232, 249, 0.24)',
    textMain: '#ecfeff',
    textSub: '#7dd3fc',
    accent: '#2dd4bf',
    scoreGlow: 'rgba(45, 212, 191, 0.38)',
    gridOverlay: 'none',
  },
  aurora: {
    id: 'aurora',
    name: '🌌 오로라 갤럭시',
    swatch: 'linear-gradient(135deg, #065f46 0%, #312e81 52%, #581c87 100%)',
    pageBg: 'radial-gradient(circle at 22% 8%, rgba(16,185,129,0.52) 0%, transparent 45%), radial-gradient(circle at 80% 15%, rgba(168,85,247,0.48) 0%, transparent 48%), linear-gradient(180deg, #090d24 0%, #160e33 55%, #061826 100%)',
    themeColor: '#160e33',
    isLight: false,
    panel: 'rgba(18, 22, 54, 0.8)',
    panelBorder: 'rgba(110, 231, 183, 0.32)',
    textMain: '#f0fdf4',
    textSub: '#a7f3d0',
    accent: '#34d399',
    scoreGlow: 'rgba(52, 211, 153, 0.45)',
    gridOverlay: 'none',
  },
};

export const BLOCK_STYLES = {
  glossy: { id: 'glossy', name: '3D 글로시', desc: '입체 광택 베벨' },
  jelly:  { id: 'jelly',  name: '말랑 젤리', desc: '둥글고 탱글한 반사' },
  wood:   { id: 'wood',   name: '우드 블록', desc: '따뜻한 나뭇결 텍스처' },
  neon:   { id: 'neon',   name: '네온 와이어', desc: '발광 테두리 + 코어' },
  pixel:  { id: 'pixel',  name: '레트로 픽셀', desc: '각진 8비트 아케이드' },
  gem:    { id: 'gem',    name: '크리스탈 젬', desc: '보석 다면체 커팅' },
  royal:  { id: 'royal',  name: '👑 로열 골드', desc: '황금 테두리 엠보싱' },
};

export const PALETTES = {
  vivid: {
    id: 'vivid',
    name: '비비드 기본',
    colors: [
      { id: 0, base: '#0ea5e9', light: '#7dd3fc', dark: '#0369a1', glow: 'rgba(56, 189, 248, 0.55)' },
      { id: 1, base: '#f59e0b', light: '#fde68a', dark: '#b45309', glow: 'rgba(251, 191, 36, 0.55)' },
      { id: 2, base: '#f43f5e', light: '#fda4af', dark: '#be123c', glow: 'rgba(251, 113, 133, 0.55)' },
      { id: 3, base: '#10b981', light: '#6ee7b7', dark: '#047857', glow: 'rgba(52, 211, 153, 0.55)' },
      { id: 4, base: '#8b5cf6', light: '#c4b5fd', dark: '#6d28d9', glow: 'rgba(167, 139, 250, 0.55)' },
      { id: 5, base: '#f97316', light: '#fdba74', dark: '#c2410c', glow: 'rgba(251, 146, 60, 0.55)' },
      { id: 6, base: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8', glow: 'rgba(96, 165, 250, 0.55)' },
    ],
  },
  pastel: {
    id: 'pastel',
    name: '파스텔 마카롱',
    colors: [
      { id: 0, base: '#7dd3fc', light: '#e0f2fe', dark: '#38bdf8', glow: 'rgba(125, 211, 252, 0.6)' },
      { id: 1, base: '#fcd34d', light: '#fef9c3', dark: '#f59e0b', glow: 'rgba(252, 211, 77, 0.6)' },
      { id: 2, base: '#f9a8d4', light: '#fce7f3', dark: '#ec4899', glow: 'rgba(249, 168, 212, 0.6)' },
      { id: 3, base: '#6ee7b7', light: '#d1fae5', dark: '#10b981', glow: 'rgba(110, 231, 183, 0.6)' },
      { id: 4, base: '#c4b5fd', light: '#ede9fe', dark: '#8b5cf6', glow: 'rgba(196, 181, 253, 0.6)' },
      { id: 5, base: '#fdba74', light: '#ffedd5', dark: '#f97316', glow: 'rgba(253, 186, 116, 0.6)' },
      { id: 6, base: '#a5b4fc', light: '#e0e7ff', dark: '#6366f1', glow: 'rgba(165, 180, 252, 0.6)' },
    ],
  },
  wood: {
    id: 'wood',
    name: '내추럴 우드',
    colors: [
      { id: 0, base: '#d99b52', light: '#f4ce97', dark: '#9e6627', glow: 'rgba(217, 155, 82, 0.55)' },
      { id: 1, base: '#c27442', light: '#e8a679', dark: '#874820', glow: 'rgba(194, 116, 66, 0.55)' },
      { id: 2, base: '#b55644', light: '#de8776', dark: '#7a3022', glow: 'rgba(181, 86, 68, 0.55)' },
      { id: 3, base: '#7c9a5e', light: '#b3cf94', dark: '#4d6636', glow: 'rgba(124, 154, 94, 0.55)' },
      { id: 4, base: '#8e6c53', light: '#c4a48b', dark: '#593f2d', glow: 'rgba(142, 108, 83, 0.55)' },
      { id: 5, base: '#d4a74a', light: '#f5d990', dark: '#946d1f', glow: 'rgba(212, 167, 74, 0.55)' },
      { id: 6, base: '#5f878d', light: '#95bcc2', dark: '#37585e', glow: 'rgba(95, 135, 141, 0.55)' },
    ],
  },
  neon: {
    id: 'neon',
    name: '네온 사이버',
    colors: [
      { id: 0, base: '#00f0ff', light: '#a5fbff', dark: '#0088aa', glow: 'rgba(0, 240, 255, 0.75)' },
      { id: 1, base: '#ffe600', light: '#fff7a3', dark: '#b39f00', glow: 'rgba(255, 230, 0, 0.75)' },
      { id: 2, base: '#ff2a85', light: '#ff99c5', dark: '#a6004b', glow: 'rgba(255, 42, 133, 0.75)' },
      { id: 3, base: '#39ff14', light: '#b4ffa6', dark: '#1a8f05', glow: 'rgba(57, 255, 20, 0.75)' },
      { id: 4, base: '#c026d3', light: '#f0abfc', dark: '#701a75', glow: 'rgba(192, 38, 211, 0.75)' },
      { id: 5, base: '#ff6b00', light: '#ffb885', dark: '#a84200', glow: 'rgba(255, 107, 0, 0.75)' },
      { id: 6, base: '#4f46e5', light: '#a5b4fc', dark: '#27209e', glow: 'rgba(99, 102, 241, 0.75)' },
    ],
  },
  ocean: {
    id: 'ocean',
    name: '오션 코랄',
    colors: [
      { id: 0, base: '#06b6d4', light: '#67e8f9', dark: '#0e7490', glow: 'rgba(6, 182, 212, 0.6)' },
      { id: 1, base: '#fb7185', light: '#fecdd3', dark: '#be123c', glow: 'rgba(251, 113, 133, 0.6)' },
      { id: 2, base: '#2dd4bf', light: '#99f6e4', dark: '#0f766e', glow: 'rgba(45, 212, 191, 0.6)' },
      { id: 3, base: '#38bdf8', light: '#bae6fd', dark: '#0369a1', glow: 'rgba(56, 189, 248, 0.6)' },
      { id: 4, base: '#fbbf24', light: '#fef08a', dark: '#b45309', glow: 'rgba(251, 191, 36, 0.6)' },
      { id: 5, base: '#818cf8', light: '#c7d2fe', dark: '#4338ca', glow: 'rgba(129, 140, 248, 0.6)' },
      { id: 6, base: '#34d399', light: '#a7f3d0', dark: '#047857', glow: 'rgba(52, 211, 153, 0.6)' },
    ],
  },
  gold: {
    id: 'gold',
    name: '럭스 메탈',
    colors: [
      { id: 0, base: '#eab308', light: '#fef08a', dark: '#854d0e', glow: 'rgba(234, 179, 8, 0.55)' },
      { id: 1, base: '#94a3b8', light: '#e2e8f0', dark: '#475569', glow: 'rgba(148, 163, 184, 0.55)' },
      { id: 2, base: '#e18d96', light: '#fbcfe8', dark: '#9d4452', glow: 'rgba(225, 141, 150, 0.55)' },
      { id: 3, base: '#cd7f32', light: '#f3c18c', dark: '#7c4514', glow: 'rgba(205, 127, 50, 0.55)' },
      { id: 4, base: '#38bdf8', light: '#bae6fd', dark: '#075985', glow: 'rgba(56, 189, 248, 0.55)' },
      { id: 5, base: '#10b981', light: '#a7f3d0', dark: '#065f46', glow: 'rgba(16, 185, 129, 0.55)' },
      { id: 6, base: '#a855f7', light: '#e9d5ff', dark: '#581c87', glow: 'rgba(168, 85, 247, 0.55)' },
    ],
  },
  sakura: {
    id: 'sakura',
    name: '🌸 벚꽃 에디션',
    colors: [
      { id: 0, base: '#f472b6', light: '#fbcfe8', dark: '#be185d', glow: 'rgba(244, 114, 182, 0.65)' },
      { id: 1, base: '#fda4af', light: '#ffe4e6', dark: '#e11d48', glow: 'rgba(253, 164, 175, 0.65)' },
      { id: 2, base: '#fb923c', light: '#fed7aa', dark: '#c2410c', glow: 'rgba(251, 146, 60, 0.6)' },
      { id: 3, base: '#86efac', light: '#dcfce7', dark: '#15803d', glow: 'rgba(134, 239, 172, 0.6)' },
      { id: 4, base: '#d8b4fe', light: '#f3e8ff', dark: '#7e22ce', glow: 'rgba(216, 180, 254, 0.65)' },
      { id: 5, base: '#fde047', light: '#fef9c3', dark: '#ca8a04', glow: 'rgba(253, 224, 71, 0.6)' },
      { id: 6, base: '#7dd3fc', light: '#e0f2fe', dark: '#0284c7', glow: 'rgba(125, 211, 252, 0.6)' },
    ],
  },
};

export const BOARD_STYLES = {
  slate: {
    id: 'slate',
    name: '다크 글래스',
    swatch: '#1e293b',
    frameBg: 'rgba(15, 23, 42, 0.84)',
    frameBorder: 'rgba(148, 163, 184, 0.22)',
    trayBg: 'rgba(15, 23, 42, 0.6)',
    trayBorder: 'rgba(148, 163, 184, 0.16)',
    cellBg: 'rgba(30, 41, 59, 0.9)',
    cellBorder: 'rgba(15, 23, 42, 0.72)',
    radius: 20,
    cellRadiusFactor: 0.2,
    glow: null,
  },
  wood: {
    id: 'wood',
    name: '월넛 원목',
    swatch: '#4a2c1d',
    frameBg: 'rgba(56, 33, 22, 0.94)',
    frameBorder: 'rgba(217, 155, 82, 0.45)',
    trayBg: 'rgba(56, 33, 22, 0.76)',
    trayBorder: 'rgba(217, 155, 82, 0.3)',
    cellBg: 'rgba(84, 51, 34, 0.9)',
    cellBorder: 'rgba(38, 21, 13, 0.8)',
    radius: 18,
    cellRadiusFactor: 0.16,
    glow: null,
  },
  light: {
    id: 'light',
    name: '밀크 화이트',
    swatch: '#f8fafc',
    frameBg: 'rgba(255, 255, 255, 0.86)',
    frameBorder: 'rgba(148, 163, 184, 0.35)',
    trayBg: 'rgba(255, 255, 255, 0.72)',
    trayBorder: 'rgba(148, 163, 184, 0.28)',
    cellBg: 'rgba(226, 232, 240, 0.88)',
    cellBorder: 'rgba(203, 213, 225, 0.9)',
    radius: 22,
    cellRadiusFactor: 0.24,
    glow: null,
  },
  cyber: {
    id: 'cyber',
    name: '사이버 그리드',
    swatch: '#0c0521',
    frameBg: 'rgba(10, 4, 24, 0.9)',
    frameBorder: 'rgba(34, 211, 238, 0.55)',
    trayBg: 'rgba(10, 4, 24, 0.76)',
    trayBorder: 'rgba(232, 121, 249, 0.38)',
    cellBg: 'rgba(22, 11, 48, 0.88)',
    cellBorder: 'rgba(34, 211, 238, 0.2)',
    radius: 14,
    cellRadiusFactor: 0.12,
    glow: 'rgba(34, 211, 238, 0.22)',
  },
  retro: {
    id: 'retro',
    name: '레트로 아케이드',
    swatch: '#172554',
    frameBg: 'rgba(15, 23, 66, 0.94)',
    frameBorder: 'rgba(147, 197, 253, 0.55)',
    trayBg: 'rgba(15, 23, 66, 0.8)',
    trayBorder: 'rgba(147, 197, 253, 0.35)',
    cellBg: 'rgba(28, 39, 94, 0.92)',
    cellBorder: 'rgba(8, 12, 38, 0.9)',
    radius: 8,
    cellRadiusFactor: 0.04,
    glow: null,
  },
  dragon: {
    id: 'dragon',
    name: '🔥 드래곤 파이어',
    swatch: '#450a0a',
    frameBg: 'rgba(28, 10, 14, 0.94)',
    frameBorder: 'rgba(251, 146, 60, 0.72)',
    trayBg: 'rgba(28, 10, 14, 0.78)',
    trayBorder: 'rgba(244, 63, 94, 0.52)',
    cellBg: 'rgba(54, 18, 22, 0.9)',
    cellBorder: 'rgba(127, 29, 29, 0.7)',
    radius: 16,
    cellRadiusFactor: 0.16,
    glow: 'rgba(249, 115, 22, 0.38)',
  },
};

export const PRESETS = [
  {
    id: 'midnight_neon',
    name: '미드나잇 기본',
    badge: 'CLASSIC',
    config: { bg: 'midnight', block: 'glossy', palette: 'vivid', board: 'slate' },
  },
  {
    id: 'cozy_wood',
    name: '따뜻한 우드',
    badge: 'WOOD',
    config: { bg: 'wood', block: 'wood', palette: 'wood', board: 'wood' },
  },
  {
    id: 'pastel_candy',
    name: '파스텔 캔디',
    badge: 'LIGHT',
    config: { bg: 'pastel', block: 'jelly', palette: 'pastel', board: 'light' },
  },
  {
    id: 'cyberpunk',
    name: '사이버펑크',
    badge: 'NEON',
    config: { bg: 'cyber', block: 'neon', palette: 'neon', board: 'cyber' },
  },
  {
    id: 'retro_arcade',
    name: '레트로 8비트',
    badge: 'PIXEL',
    config: { bg: 'midnight', block: 'pixel', palette: 'vivid', board: 'retro' },
  },
  {
    id: 'ocean_gem',
    name: '오션 크리스탈',
    badge: 'GEM',
    config: { bg: 'ocean', block: 'gem', palette: 'ocean', board: 'slate' },
  },
];

export const DEFAULT_SKIN = {
  bg: 'midnight',
  block: 'glossy',
  palette: 'vivid',
  board: 'slate',
};

export class SkinManager {
  constructor() {
    this.config = this._load();
    this.listeners = new Set();
  }

  _load() {
    try {
      const raw = localStorage.getItem(SKIN_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SKIN };
      const parsed = JSON.parse(raw);
      return {
        bg: BACKGROUNDS[parsed.bg] ? parsed.bg : DEFAULT_SKIN.bg,
        block: BLOCK_STYLES[parsed.block] ? parsed.block : DEFAULT_SKIN.block,
        palette: PALETTES[parsed.palette] ? parsed.palette : DEFAULT_SKIN.palette,
        board: BOARD_STYLES[parsed.board] ? parsed.board : DEFAULT_SKIN.board,
      };
    } catch (_) {
      return { ...DEFAULT_SKIN };
    }
  }

  _save() {
    try {
      localStorage.setItem(SKIN_STORAGE_KEY, JSON.stringify(this.config));
    } catch (_) {}
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _notify() {
    const resolved = this.getResolved();
    this.applyToDOM();
    for (const fn of this.listeners) fn(resolved, this.config);
  }

  setPart(part, id) {
    const tables = {
      bg: BACKGROUNDS,
      block: BLOCK_STYLES,
      palette: PALETTES,
      board: BOARD_STYLES,
    };
    if (!tables[part] || !tables[part][id]) return;
    this.config = { ...this.config, [part]: id };
    this._save();
    this._notify();
  }

  applyPreset(presetId) {
    const preset = PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    this.config = { ...preset.config };
    this._save();
    this._notify();
  }

  getActivePresetId() {
    const found = PRESETS.find(
      (p) =>
        p.config.bg === this.config.bg &&
        p.config.block === this.config.block &&
        p.config.palette === this.config.palette &&
        p.config.board === this.config.board
    );
    return found ? found.id : null;
  }

  getResolved() {
    return {
      bg: BACKGROUNDS[this.config.bg] || BACKGROUNDS.midnight,
      block: BLOCK_STYLES[this.config.block] || BLOCK_STYLES.glossy,
      palette: PALETTES[this.config.palette] || PALETTES.vivid,
      board: BOARD_STYLES[this.config.board] || BOARD_STYLES.slate,
    };
  }

  applyToDOM() {
    const { bg } = this.getResolved();
    const root = document.documentElement;
    root.style.setProperty('--page-bg', bg.pageBg);
    root.style.setProperty('--grid-overlay', bg.gridOverlay);
    root.style.setProperty('--panel', bg.panel);
    root.style.setProperty('--panel-border', bg.panelBorder);
    root.style.setProperty('--text-main', bg.textMain);
    root.style.setProperty('--text-sub', bg.textSub);
    root.style.setProperty('--accent', bg.accent);
    root.style.setProperty('--score-glow', bg.scoreGlow);
    document.body.classList.toggle('theme-light', Boolean(bg.isLight));

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', bg.themeColor);
  }
}
