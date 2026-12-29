import { PALETTE as DEFAULT_PALETTE } from './shapes.js';

function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

/**
 * 👀 살아있는 블록 귀여운 표정 렌더러 (idle 깜빡임 / surprised 들림 / happy 클리어 예정 / nervous 위기)
 */
function drawBlockFace(ctx, x, y, size, mood, now, seed = 0, isNeon = false) {
  if (size < 20) return;
  const cx = x + size * 0.5;
  const cy = y + size * 0.46;
  const eyeDX = size * 0.175;
  const eyeY = cy - size * 0.05;
  const eyeR = Math.max(1.8, size * 0.072);
  const ink = isNeon ? 'rgba(255, 255, 255, 0.92)' : 'rgba(15, 23, 42, 0.78)';
  const highlight = isNeon ? 'rgba(125, 211, 252, 0.95)' : 'rgba(255, 255, 255, 0.92)';

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (mood === 'happy') {
    // ^ ‿ ^ 반짝이며 신난 표정
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1.6, size * 0.065);
    for (const dir of [-1, 1]) {
      const ex = cx + dir * eyeDX;
      ctx.beginPath();
      ctx.arc(ex, eyeY + eyeR * 0.35, eyeR * 1.1, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    // 환한 미소
    ctx.beginPath();
    ctx.arc(cx, cy + size * 0.04, size * 0.11, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (mood === 'surprised') {
    // ㅇ0ㅇ 들렸을 때 놀란 표정
    for (const dir of [-1, 1]) {
      const ex = cx + dir * eyeDX;
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(ex, eyeY, eyeR * 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = highlight;
      ctx.beginPath();
      ctx.arc(ex - eyeR * 0.35, eyeY - eyeR * 0.35, eyeR * 0.44, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(cx, cy + size * 0.11, size * 0.065, size * 0.085, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // idle 또는 nervous: 자연스러운 개별 주기 깜빡임
    const period = 3600 + ((seed * 419) % 2400);
    const phase = (now + seed * 733) % period;
    const blinking = mood === 'idle' && phase < 130;

    if (blinking) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(1.5, size * 0.06);
      for (const dir of [-1, 1]) {
        const ex = cx + dir * eyeDX;
        ctx.beginPath();
        ctx.moveTo(ex - eyeR, eyeY);
        ctx.lineTo(ex + eyeR, eyeY);
        ctx.stroke();
      }
    } else {
      for (const dir of [-1, 1]) {
        const ex = cx + dir * eyeDX;
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = highlight;
        ctx.beginPath();
        ctx.arc(ex - eyeR * 0.32, eyeY - eyeR * 0.32, eyeR * 0.38, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1.4, size * 0.055);
    if (mood === 'nervous') {
      // 살짝 긴장한 물결 입 + 파란 땀방울
      ctx.beginPath();
      ctx.moveTo(cx - size * 0.09, cy + size * 0.11);
      ctx.quadraticCurveTo(cx, cy + size * 0.06, cx + size * 0.09, cy + size * 0.11);
      ctx.stroke();

      const dropX = x + size * 0.78;
      const dropY = y + size * 0.25 + Math.sin(now * 0.008 + seed) * 1.4;
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(dropX, dropY - size * 0.08);
      ctx.quadraticCurveTo(dropX + size * 0.07, dropY + size * 0.03, dropX, dropY + size * 0.07);
      ctx.quadraticCurveTo(dropX - size * 0.07, dropY + size * 0.03, dropX, dropY - size * 0.08);
      ctx.fill();
    } else {
      // 평온한 작은 미소
      ctx.beginPath();
      ctx.arc(cx, cy + size * 0.05, size * 0.085, 0.25, Math.PI - 0.25);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  if (radius <= 0.5) {
    ctx.rect(x, y, w, h);
    ctx.closePath();
    return;
  }
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * 2.5D 입체 스킨 스타일별 블록 타일 공용 렌더러 (돌출 측면 두께 + 접지 그림자 + 상단 광택 림)
 */
export function drawStyledTile(ctx, x, y, size, colorObj, styleId = 'glossy', options = {}) {
  const palette = colorObj || DEFAULT_PALETTE[0];
  const { alpha = 1, glow = false, highlightPulse = 0, scale = 1 } = options;

  ctx.save();
  ctx.globalAlpha = alpha;

  if (scale !== 1) {
    const cx = x + size / 2;
    const cy = y + size / 2;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);
  }

  const depth = Math.max(2.5, size * 0.145);
  const faceH = size - depth;
  const baseRadius =
    styleId === 'pixel'
      ? 0
      : styleId === 'jelly'
        ? Math.max(5, size * 0.34)
        : styleId === 'wood' || styleId === 'gem'
          ? Math.max(3, size * 0.16)
          : Math.max(4, size * 0.2);

  // 접지 그림자 (입체감의 핵심: 슬롯 바닥에 떨어지는 은은한 그림자)
  if (alpha >= 0.85 && !glow && styleId !== 'neon') {
    ctx.save();
    drawRoundedRect(ctx, x + 0.5, y + 2.5, size - 1, size - 0.5, baseRadius);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
    ctx.fill();
    ctx.restore();
  }

  if (glow || styleId === 'neon') {
    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = styleId === 'neon' ? 12 + highlightPulse * 10 : 14 + highlightPulse * 8;
  }

  // 2.5D 공통 돌출 하단 측면 (Extruded Side Wall)
  if (styleId !== 'neon') {
    drawRoundedRect(ctx, x, y + depth * 0.35, size, size - depth * 0.35, baseRadius);
    ctx.fillStyle = palette.dark;
    ctx.fill();
    ctx.shadowBlur = 0;

    // 측면 어두운 입체 음영
    drawRoundedRect(ctx, x, y + depth * 0.35, size, size - depth * 0.35, baseRadius);
    const sideShade = ctx.createLinearGradient(x, y + faceH, x, y + size);
    sideShade.addColorStop(0, 'rgba(0, 0, 0, 0.16)');
    sideShade.addColorStop(0.75, 'rgba(0, 0, 0, 0.36)');
    sideShade.addColorStop(1, 'rgba(0, 0, 0, 0.48)');
    ctx.fillStyle = sideShade;
    ctx.fill();
  }

  if (styleId === 'pixel') {
    const b = Math.max(2, Math.round(size * 0.13));
    ctx.fillStyle = palette.base;
    ctx.fillRect(x, y, size, faceH);

    // 8비트 상단/좌측 밝은 베벨
    ctx.fillStyle = palette.light;
    ctx.fillRect(x, y, size, b);
    ctx.fillRect(x, y, b, faceH);

    // 8비트 하단/우측 어두운 베벨
    ctx.fillStyle = palette.dark;
    ctx.fillRect(x, y + faceH - b, size, b);
    ctx.fillRect(x + size - b, y, b, faceH);

    // 좌상단 픽셀 하이라이트 점
    const dot = Math.max(2, Math.round(size * 0.12));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.fillRect(x + b + 1, y + b + 1, dot, dot);

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
  } else if (styleId === 'neon') {
    const radius = baseRadius;
    // 3D 네온 하단 베이스 받침
    drawRoundedRect(ctx, x + 1, y + depth, size - 2, faceH - 1, radius);
    ctx.fillStyle = 'rgba(6, 4, 16, 0.9)';
    ctx.fill();
    ctx.strokeStyle = palette.dark;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 떠 있는 네온 상판
    drawRoundedRect(ctx, x + 1, y + 0.5, size - 2, faceH - 1, radius);
    ctx.fillStyle = 'rgba(11, 8, 28, 0.88)';
    ctx.fill();

    drawRoundedRect(ctx, x + 3, y + 2.5, size - 6, faceH - 5, Math.max(2, radius - 2));
    const innerGrad = ctx.createRadialGradient(
      x + size * 0.5, y + faceH * 0.48, size * 0.05,
      x + size * 0.5, y + faceH * 0.5, size * 0.62
    );
    innerGrad.addColorStop(0, palette.glow);
    innerGrad.addColorStop(1, 'rgba(0, 0, 0, 0.05)');
    ctx.fillStyle = innerGrad;
    ctx.fill();

    drawRoundedRect(ctx, x + 1.5, y + 1, size - 3, faceH - 2, radius);
    ctx.strokeStyle = palette.base;
    ctx.lineWidth = Math.max(2, size * 0.085);
    ctx.stroke();

    ctx.shadowBlur = 0;
    drawRoundedRect(ctx, x + 2.2, y + 1.7, size - 4.4, faceH - 3.4, Math.max(2, radius - 1));
    ctx.strokeStyle = palette.light;
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (styleId === 'wood') {
    const radius = baseRadius;
    const grad = ctx.createLinearGradient(x, y, x + size, y + faceH);
    grad.addColorStop(0, palette.light);
    grad.addColorStop(0.5, palette.base);
    grad.addColorStop(1, palette.dark);

    drawRoundedRect(ctx, x, y, size, faceH, radius);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.save();
    drawRoundedRect(ctx, x + 1, y + 1, size - 2, faceH - 2, radius);
    ctx.clip();
    ctx.strokeStyle = 'rgba(55, 25, 8, 0.22)';
    ctx.lineWidth = Math.max(1, size * 0.04);
    for (let i = 1; i <= 3; i++) {
      const ly = y + (faceH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(x - 2, ly);
      ctx.bezierCurveTo(
        x + size * 0.35, ly - faceH * 0.08,
        x + size * 0.65, ly + faceH * 0.08,
        x + size + 2, ly
      );
      ctx.stroke();
    }
    ctx.restore();

    drawRoundedRect(ctx, x + 1, y + 1, size - 2, faceH - 2, radius);
    ctx.strokeStyle = 'rgba(255, 240, 215, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (styleId === 'jelly') {
    const radius = baseRadius;
    const grad = ctx.createRadialGradient(
      x + size * 0.34, y + faceH * 0.26, size * 0.06,
      x + size * 0.5, y + faceH * 0.55, size * 0.78
    );
    grad.addColorStop(0, palette.light);
    grad.addColorStop(0.58, palette.base);
    grad.addColorStop(1, palette.dark);

    drawRoundedRect(ctx, x, y, size, faceH + 1, radius);
    ctx.fillStyle = grad;
    ctx.fill();

    // 젤리 하단 내부 반사광
    drawRoundedRect(ctx, x + size * 0.14, y + faceH * 0.66, size * 0.72, faceH * 0.2, radius * 0.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fill();

    // 좌상단 돔 광택 물방울
    ctx.save();
    ctx.translate(x + size * 0.32, y + faceH * 0.26);
    ctx.rotate(-0.42);
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.19, size * 0.095, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fill();
    ctx.restore();

    drawRoundedRect(ctx, x + 0.8, y + 0.8, size - 1.6, faceH - 0.6, radius);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (styleId === 'gem') {
    const radius = baseRadius;
    const inset = size * 0.21;

    drawRoundedRect(ctx, x, y, size, faceH, radius);
    ctx.fillStyle = palette.base;
    ctx.fill();

    ctx.save();
    drawRoundedRect(ctx, x, y, size, faceH, radius);
    ctx.clip();

    // 상단 밝은 면
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x + size - inset, y + inset);
    ctx.lineTo(x + inset, y + inset);
    ctx.closePath();
    ctx.fillStyle = palette.light;
    ctx.fill();

    // 좌측 중간 면
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + inset, y + inset);
    ctx.lineTo(x + inset, y + faceH - inset);
    ctx.lineTo(x, y + faceH);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.fill();

    // 우측 어두운 면
    ctx.beginPath();
    ctx.moveTo(x + size, y);
    ctx.lineTo(x + size, y + faceH);
    ctx.lineTo(x + size - inset, y + faceH - inset);
    ctx.lineTo(x + size - inset, y + inset);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fill();

    // 하단 어두운 면
    ctx.beginPath();
    ctx.moveTo(x, y + faceH);
    ctx.lineTo(x + inset, y + faceH - inset);
    ctx.lineTo(x + size - inset, y + faceH - inset);
    ctx.lineTo(x + size, y + faceH);
    ctx.closePath();
    ctx.fillStyle = palette.dark;
    ctx.fill();

    // 중앙 테이블 패싯 광택
    const cGrad = ctx.createLinearGradient(x + inset, y + inset, x + size - inset, y + faceH - inset);
    cGrad.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
    cGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
    cGrad.addColorStop(1, 'rgba(0, 0, 0, 0.08)');
    ctx.fillStyle = cGrad;
    ctx.fillRect(x + inset, y + inset, size - inset * 2, Math.max(2, faceH - inset * 2));
    ctx.restore();

    drawRoundedRect(ctx, x + 0.75, y + 0.75, size - 1.5, faceH - 1.5, radius);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (styleId === 'royal') {
    const radius = baseRadius;
    const grad = ctx.createLinearGradient(x, y, x + size, y + faceH);
    grad.addColorStop(0, palette.light);
    grad.addColorStop(0.4, palette.base);
    grad.addColorStop(1, palette.dark);

    drawRoundedRect(ctx, x, y, size, faceH, radius);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.save();
    drawRoundedRect(ctx, x + 2, y + 2, size - 4, faceH - 4, Math.max(2, radius - 2));
    ctx.clip();
    const sheen = ctx.createLinearGradient(x, y, x + size, y + faceH);
    sheen.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
    sheen.addColorStop(0.42, 'rgba(255, 255, 255, 0.06)');
    sheen.addColorStop(0.58, 'rgba(254, 240, 138, 0.3)');
    sheen.addColorStop(1, 'rgba(0, 0, 0, 0.14)');
    ctx.fillStyle = sheen;
    ctx.fillRect(x, y, size, faceH);
    ctx.restore();

    const goldGrad = ctx.createLinearGradient(x, y, x + size, y + faceH);
    goldGrad.addColorStop(0, '#fef08a');
    goldGrad.addColorStop(0.5, '#eab308');
    goldGrad.addColorStop(1, '#a16207');
    drawRoundedRect(ctx, x + 1.2, y + 1.2, size - 2.4, faceH - 2.4, radius);
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = Math.max(1.8, size * 0.08);
    ctx.stroke();

    const innerPad = Math.max(4, size * 0.16);
    drawRoundedRect(ctx, x + innerPad, y + innerPad, size - innerPad * 2, Math.max(2, faceH - innerPad * 2), Math.max(2, radius * 0.5));
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.58)';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    // glossy (2.5D 아크릴 입체 광택 상판)
    const radius = baseRadius;
    const grad = ctx.createLinearGradient(x, y, x + size * 0.85, y + faceH);
    grad.addColorStop(0, palette.light);
    grad.addColorStop(0.32, palette.base);
    grad.addColorStop(1, palette.dark);

    drawRoundedRect(ctx, x, y, size, faceH, radius);
    ctx.fillStyle = grad;
    ctx.fill();

    // 상단 유리 광택 하이라이트
    const inset = Math.max(2, size * 0.095);
    drawRoundedRect(ctx, x + inset, y + inset, size - inset * 2, (faceH - inset * 2) * 0.44, radius * 0.65);
    const sheen = ctx.createLinearGradient(x, y + inset, x, y + faceH * 0.55);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.46)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0.03)');
    ctx.fillStyle = sheen;
    ctx.fill();

    // 상판 테두리 림 라이트
    drawRoundedRect(ctx, x + 0.75, y + 0.75, size - 1.5, faceH - 1.5, radius);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // 상단 엣지 스페큘러 하이라이트 (빛이 위에서 떨어지는 2.5D 입체 포인트)
  if (styleId !== 'pixel' && styleId !== 'neon' && size >= 18) {
    ctx.beginPath();
    ctx.moveTo(x + baseRadius, y + 1.1);
    ctx.lineTo(x + size - baseRadius, y + 1.1);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // 완성 예정 줄 반짝임 오버레이
  if (highlightPulse > 0) {
    drawRoundedRect(ctx, x, y, size, size, baseRadius);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.18 + highlightPulse * 0.24})`;
    ctx.fill();
  }

  ctx.restore();
}

export class Renderer {
  constructor(canvas, gridSize = 8, skin = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.gridSize = gridSize;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.width = 0;
    this.height = 0;
    this.layout = null;
    this.skin = skin;
  }

  setSkin(resolvedSkin) {
    this.skin = resolvedSkin;
  }

  getColor(colorId) {
    const colors = this.skin?.palette?.colors || DEFAULT_PALETTE;
    return colors[colorId] || colors[0];
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(280, rect.width);
    this.height = Math.max(380, rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this._computeLayout();
    return this.layout;
  }

  _computeLayout() {
    const W = this.width;
    const H = this.height;
    const padX = 6;
    const gapBetween = Math.max(14, Math.min(24, H * 0.032));
    const minTrayHeight = Math.max(116, Math.min(155, H * 0.25));

    const maxBoardW = W - padX * 2;
    const maxBoardH = H - minTrayHeight - gapBetween - 12;
    const boardOuter = Math.floor(Math.min(maxBoardW, maxBoardH));

    const boardPad = Math.max(8, Math.round(boardOuter * 0.026));
    const cellGap = Math.max(4, Math.round(boardOuter * 0.012));
    const innerSize = boardOuter - boardPad * 2;
    const cellSize = (innerSize - cellGap * (this.gridSize - 1)) / this.gridSize;

    const trayH = Math.min(156, Math.max(112, H - boardOuter - gapBetween - 12));
    const totalContentH = boardOuter + gapBetween + trayH;
    const startY = Math.max(4, Math.floor((H - totalContentH) * 0.45));

    const boardX = Math.floor((W - boardOuter) / 2);
    const boardY = startY;

    const trayX = boardX;
    const trayY = boardY + boardOuter + gapBetween;
    const trayW = boardOuter;
    const slotW = trayW / 3;

    const trayCellSize = Math.min(
      cellSize * 0.56,
      (slotW - 18) / 5.2,
      (trayH - 22) / 5.2
    );

    this.layout = {
      W,
      H,
      boardX,
      boardY,
      boardOuter,
      boardPad,
      cellGap,
      cellSize,
      gridOriginX: boardX + boardPad,
      gridOriginY: boardY + boardPad,
      trayX,
      trayY,
      trayW,
      trayH,
      slotW,
      trayCellSize,
    };
  }

  cellRect(r, c) {
    const { gridOriginX, gridOriginY, cellSize, cellGap } = this.layout;
    return {
      x: gridOriginX + c * (cellSize + cellGap),
      y: gridOriginY + r * (cellSize + cellGap),
      size: cellSize,
    };
  }

  slotCenter(index) {
    const { trayX, trayY, slotW, trayH } = this.layout;
    return {
      x: trayX + slotW * (index + 0.5),
      y: trayY + trayH * 0.5,
    };
  }

  drawTile(x, y, size, colorId, options = {}) {
    const colorObj = this.getColor(colorId);
    const blockStyle = this.skin?.block?.id || 'glossy';
    drawStyledTile(this.ctx, x, y, size, colorObj, blockStyle, options);
  }

  render(state, now) {
    if (!this.layout) this.resize();
    const ctx = this.ctx;
    const L = this.layout;
    const boardTheme = this.skin?.board || {
      frameBg: 'rgba(15, 23, 42, 0.84)',
      frameBorder: 'rgba(148, 163, 184, 0.22)',
      trayBg: 'rgba(15, 23, 42, 0.6)',
      trayBorder: 'rgba(148, 163, 184, 0.16)',
      cellBg: 'rgba(30, 41, 59, 0.9)',
      cellBorder: 'rgba(15, 23, 42, 0.72)',
      radius: 20,
      cellRadiusFactor: 0.2,
      glow: null,
    };
    const blockStyle = this.skin?.block?.id || 'glossy';

    ctx.clearRect(0, 0, L.W, L.H);

    ctx.save();
    let offsetX = 0;
    let offsetY = 0;
    if (state.shake > 0.15) {
      offsetX += (Math.random() - 0.5) * state.shake * 1.4;
      offsetY += (Math.random() - 0.5) * state.shake * 1.4;
    }
    if (state.dropKickY > 0.05) {
      offsetY += state.dropKickY;
    }
    if (offsetX !== 0 || offsetY !== 0) {
      ctx.translate(offsetX, offsetY);
    }

    const pulse = (Math.sin(now * 0.012) + 1) * 0.5;
    const isFever = (state.combo || 0) >= 2 && !state.isGameOver;
    const isDanger = ((state.occupancy || 0) >= 0.72 || Boolean(state.timeUrgent)) && !state.isGameOver;

    // ⚠️ 위기 심장박동 (두근-두근 2박자 커브)
    let heartbeat = 0;
    if (isDanger) {
      const cyc = (now % 950) / 950;
      if (cyc < 0.14) heartbeat = Math.sin((cyc / 0.14) * Math.PI);
      else if (cyc > 0.22 && cyc < 0.36) heartbeat = Math.sin(((cyc - 0.22) / 0.14) * Math.PI) * 0.75;
    }

    // 방금 배치된 셀 바운스 맵
    const placeAnimMap = new Map();
    if (state.placeAnims) {
      for (const pa of state.placeAnims) {
        placeAnimMap.set(`${pa.r},${pa.c}`, pa);
      }
    }

    // 🔥 콤보 피버 상승 불씨 (보드 뒤/테두리 주변)
    if (state.embers && state.embers.length > 0) {
      for (const em of state.embers) {
        const a = Math.max(0, (em.life / em.maxLife) * 0.85);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a;
        ctx.shadowColor = em.color;
        ctx.shadowBlur = 10;
        ctx.fillStyle = em.color;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.size * (0.5 + 0.5 * (em.life / em.maxLife)), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 1. 2.5D 입체 보드 프레임 (하단 돌출 받침대 + 드롭 섀도우 + 상단 림 하이라이트)
    const bp = state.beatPulse || 0;
    ctx.save();
    // 보드 하단 3D 받침대(두께) & 바닥 그림자
    ctx.shadowColor = 'rgba(2, 6, 23, 0.48)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    drawRoundedRect(ctx, L.boardX, L.boardY + 6, L.boardOuter, L.boardOuter, boardTheme.radius);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    if (isFever) {
      const feverColor =
        state.combo >= 4
          ? `hsl(${(now * 0.18) % 360}, 95%, 62%)`
          : state.combo >= 3
            ? '#fb7185'
            : '#fbbf24';
      ctx.shadowColor = feverColor;
      ctx.shadowBlur = 18 + pulse * 14 + bp * 12;
      drawRoundedRect(ctx, L.boardX, L.boardY, L.boardOuter, L.boardOuter, boardTheme.radius);
      ctx.fillStyle = boardTheme.frameBg;
      ctx.fill();
      ctx.lineWidth = 2.6 + pulse * 0.7 + bp * 0.8;
      ctx.strokeStyle = feverColor;
      ctx.stroke();
    } else if (isDanger) {
      ctx.shadowColor = `rgba(244, 63, 94, ${0.3 + heartbeat * 0.55})`;
      ctx.shadowBlur = 14 + heartbeat * 18;
      drawRoundedRect(ctx, L.boardX, L.boardY, L.boardOuter, L.boardOuter, boardTheme.radius);
      ctx.fillStyle = boardTheme.frameBg;
      ctx.fill();
      ctx.lineWidth = 1.8 + heartbeat * 1.4;
      ctx.strokeStyle = `rgba(251, 113, 133, ${0.42 + heartbeat * 0.5})`;
      ctx.stroke();
    } else {
      if (boardTheme.glow || bp > 0.05) {
        ctx.shadowColor = boardTheme.glow || 'rgba(56, 189, 248, 0.35)';
        ctx.shadowBlur = (boardTheme.glow ? 20 : 8) + bp * 14;
      }
      drawRoundedRect(ctx, L.boardX, L.boardY, L.boardOuter, L.boardOuter, boardTheme.radius);
      ctx.fillStyle = boardTheme.frameBg;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 1.6 + bp * 0.75;
      ctx.strokeStyle = boardTheme.frameBorder;
      ctx.stroke();
    }

    // 보드 프레임 상단 미세 스페큘러 림 라이트
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(L.boardX + boardTheme.radius, L.boardY + 1.2);
    ctx.lineTo(L.boardX + L.boardOuter - boardTheme.radius, L.boardY + 1.2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    const previewRows = new Set(state.hoverClear?.rows || []);
    const previewCols = new Set(state.hoverClear?.cols || []);
    const draggedColor = state.drag ? state.drag.piece.colorId : null;

    // 2. 빈 셀 + 배치된 블록 렌더링
    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        const { x, y, size } = this.cellRect(r, c);
        const cellR = size * boardTheme.cellRadiusFactor;

        // 빈 슬롯 오목 홈 (또는 🔒 보스 봉인 칸)
        const isLocked = Boolean(state.lockedGrid && state.lockedGrid[r] && state.lockedGrid[r][c]);
        drawRoundedRect(ctx, x, y, size, size, cellR);
        ctx.fillStyle = isLocked ? 'rgba(71, 85, 105, 0.72)' : boardTheme.cellBg;
        ctx.fill();

        // 오목하게 파인 내부 상단 그림자 + 하단 엣지 하이라이트
        if (!isLocked) {
          ctx.save();
          drawRoundedRect(ctx, x, y, size, size, cellR);
          ctx.clip();
          const wellGrad = ctx.createLinearGradient(x, y, x, y + size);
          wellGrad.addColorStop(0, 'rgba(0, 0, 0, 0.28)');
          wellGrad.addColorStop(0.24, 'rgba(0, 0, 0, 0.05)');
          wellGrad.addColorStop(0.84, 'rgba(255, 255, 255, 0)');
          wellGrad.addColorStop(1, 'rgba(255, 255, 255, 0.08)');
          ctx.fillStyle = wellGrad;
          ctx.fillRect(x, y, size, size);
          ctx.restore();
        }

        drawRoundedRect(ctx, x, y, size, size, cellR);
        ctx.strokeStyle = isLocked ? 'rgba(248, 113, 113, 0.65)' : boardTheme.cellBorder;
        ctx.lineWidth = isLocked ? 1.5 : 1;
        ctx.stroke();

        if (isLocked) {
          ctx.save();
          ctx.font = `${Math.max(13, Math.round(size * 0.44))}px -apple-system, BlinkMacSystemFont, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🔒', x + size / 2, y + size / 2 + 1);
          ctx.restore();
          continue;
        }

        const cellColor = state.board[r][c];
        if (cellColor !== null) {
          const isIced = Boolean(state.iceGrid && state.iceGrid[r] && state.iceGrid[r][c]);
          const willClear = previewRows.has(r) || previewCols.has(c);
          const pa = placeAnimMap.get(`${r},${c}`);
          let tileX = x;
          let tileY = y;
          let tileScale = 1;
          let tileRot = 0;
          let landingFlash = 0;

          if (pa) {
            const p = 1 - pa.life / pa.maxLife;
            const damp = 1 - p;
            tileScale = 1 + Math.sin(p * Math.PI * 2.5 - 0.7) * 0.11 * damp;
            tileX += Math.sin(p * 34) * 1.6 * damp;
            tileY += Math.cos(p * 28) * 1.1 * damp;
            landingFlash = Math.max(0, 1 - p * 2.2) * 0.7;
          }

          // 🌊 블록 물결 파동 (주변 배치된 블록 도미노 출렁임)
          if (state.waveRipples && state.waveRipples.length > 0 && !pa) {
            for (const w of state.waveRipples) {
              const dist = Math.hypot(r - w.originR, c - w.originC);
              const band = Math.abs(dist - w.radius);
              if (band < 1.25 && dist > 0.25) {
                const crest = Math.cos((band / 1.25) * (Math.PI / 2));
                const fade = Math.max(0, 1 - w.radius / w.maxRadius);
                const power = crest * fade * w.strength;
                tileScale += power * 0.095;
                tileY -= power * 3.4;
                landingFlash = Math.max(landingFlash, power * 0.35);
              }
            }
          }

          // ✨ 클리어 예정 줄 통통 댄스!
          if (willClear) {
            const hopPhase = now * 0.013 + (r + c) * 0.55;
            tileY -= Math.abs(Math.sin(hopPhase)) * 4.2;
            tileRot = Math.sin(hopPhase * 1.2) * 0.055;
            tileScale *= 1.03 + pulse * 0.03;
          }

          ctx.save();
          if (tileRot !== 0) {
            const tcx = tileX + size / 2;
            const tcy = tileY + size / 2;
            ctx.translate(tcx, tcy);
            ctx.rotate(tileRot);
            ctx.translate(-tcx, -tcy);
          }

          this.drawTile(tileX, tileY, size, willClear ? draggedColor : cellColor, {
            glow: willClear || Boolean(pa),
            highlightPulse: willClear ? pulse : landingFlash,
            scale: tileScale,
          });

          // 👀 살아있는 블록 표정
          if (state.facesEnabled) {
            const mood = willClear ? 'happy' : isDanger ? 'nervous' : 'idle';
            drawBlockFace(ctx, tileX, tileY, size, mood, now, r * 13 + c * 7 + 1, blockStyle === 'neon');
          }

          // 🧊 얼음 보스 기믹 크리스탈 오버레이
          if (isIced) {
            drawRoundedRect(ctx, tileX, tileY, size, size, cellR);
            ctx.fillStyle = 'rgba(186, 230, 253, 0.42)';
            ctx.fill();
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(tileX + size * 0.2, tileY + size * 0.2);
            ctx.lineTo(tileX + size * 0.45, tileY + size * 0.42);
            ctx.moveTo(tileX + size * 0.8, tileY + size * 0.25);
            ctx.lineTo(tileX + size * 0.58, tileY + size * 0.52);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }

    // 3. 고스트 프리뷰
    if (state.drag && state.hoverPos) {
      const { piece } = state.drag;
      const { row, col } = state.hoverPos;
      const hasClear = previewRows.size > 0 || previewCols.size > 0;
      const pal = this.getColor(piece.colorId);

      for (const [dr, dc] of piece.cells) {
        const r = row + dr;
        const c = col + dc;
        const { x, y, size } = this.cellRect(r, c);

        this.drawTile(x, y, size, piece.colorId, {
          alpha: hasClear ? 0.58 + pulse * 0.2 : 0.36,
          glow: hasClear,
        });

        ctx.save();
        const outlineR = blockStyle === 'pixel' ? 0 : size * boardTheme.cellRadiusFactor;
        drawRoundedRect(ctx, x + 1, y + 1, size - 2, size - 2, outlineR);
        ctx.strokeStyle = pal.light;
        ctx.globalAlpha = 0.78;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4. 클리어 플래시 애니메이션
    for (const anim of state.clearAnims) {
      const { x, y, size } = this.cellRect(anim.r, anim.c);
      const t = 1 - anim.life / anim.maxLife;
      const scale = 1 + t * 0.18 - t * t * 0.95;
      if (scale > 0.05) {
        this.drawTile(x, y, size, anim.colorId, {
          alpha: Math.max(0, 1 - t),
          scale,
          glow: true,
          highlightPulse: 1 - t,
        });
      }
    }

    // 4.5. 아이템 조준 미리보기 (3x3 폭탄, 5x5 폭탄, 십자 레이저)
    if (state.activeItem && state.itemPreviewCells && state.itemTarget) {
      const isBomb = state.activeItem === 'bomb3' || state.activeItem === 'bomb5';
      const fillCol = isBomb
        ? `rgba(249, 115, 22, ${0.26 + pulse * 0.16})`
        : `rgba(56, 189, 248, ${0.24 + pulse * 0.16})`;
      const strokeCol = isBomb ? '#fde047' : '#7dd3fc';

      for (const [r, c] of state.itemPreviewCells) {
        const { x, y, size } = this.cellRect(r, c);
        const rad = size * boardTheme.cellRadiusFactor;
        ctx.save();
        drawRoundedRect(ctx, x, y, size, size, rad);
        ctx.fillStyle = fillCol;
        ctx.fill();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }

      // 중심 셀 타겟 마커
      const cr = this.cellRect(state.itemTarget.row, state.itemTarget.col);
      const tcx = cr.x + cr.size / 2;
      const tcy = cr.y + cr.size / 2;
      ctx.save();
      ctx.font = `900 ${Math.max(11, Math.round(cr.size * 0.34))}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.lineWidth = 4;
      const label = state.activeItem === 'bomb5' ? '5×5' : state.activeItem === 'bomb3' ? '3×3' : '⚡';
      ctx.strokeText(label, tcx, tcy);
      ctx.fillText(label, tcx, tcy);
      ctx.restore();
    }

    // 4.8. 라인 에너지 빔 이펙트 (다중 클리어 / 십자 레이저)
    if (state.lineBeams && state.lineBeams.length > 0) {
      const boardInner = L.boardOuter - L.boardPad * 2;
      for (const beam of state.lineBeams) {
        const t = beam.life / beam.maxLife; // 1 -> 0
        const thickness = L.cellSize * (0.28 + 0.72 * t) * Math.min(1.35, beam.intensity * 0.85);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(1, t * 1.25);
        ctx.shadowColor = beam.color;
        ctx.shadowBlur = 18 * beam.intensity;

        if (beam.axis === 'row') {
          const rect = this.cellRect(beam.index, 0);
          const cy = rect.y + rect.size / 2;
          // 외곽 컬러 빔
          drawRoundedRect(ctx, L.gridOriginX - 4, cy - thickness / 2, boardInner + 8, thickness, thickness / 2);
          ctx.fillStyle = beam.color;
          ctx.fill();
          // 중앙 화이트 코어
          const coreH = thickness * 0.42;
          drawRoundedRect(ctx, L.gridOriginX - 2, cy - coreH / 2, boardInner + 4, coreH, coreH / 2);
          ctx.fillStyle = beam.lightColor || '#ffffff';
          ctx.fill();
        } else {
          const rect = this.cellRect(0, beam.index);
          const cx = rect.x + rect.size / 2;
          drawRoundedRect(ctx, cx - thickness / 2, L.gridOriginY - 4, thickness, boardInner + 8, thickness / 2);
          ctx.fillStyle = beam.color;
          ctx.fill();
          const coreW = thickness * 0.42;
          drawRoundedRect(ctx, cx - coreW / 2, L.gridOriginY - 2, coreW, boardInner + 4, coreW / 2);
          ctx.fillStyle = beam.lightColor || '#ffffff';
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 5. 2.5D 입체 하단 트레이 받침대
    ctx.save();
    ctx.shadowColor = 'rgba(2, 6, 23, 0.36)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    drawRoundedRect(ctx, L.trayX, L.trayY + 5, L.trayW, L.trayH, boardTheme.radius);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    drawRoundedRect(ctx, L.trayX, L.trayY, L.trayW, L.trayH, boardTheme.radius);
    ctx.fillStyle = boardTheme.trayBg;
    ctx.fill();
    ctx.lineWidth = state.activeItem === 'rotate' ? 2.2 : 1.3;
    ctx.strokeStyle = state.activeItem === 'rotate' ? '#38bdf8' : boardTheme.trayBorder;
    ctx.stroke();

    // 트레이 상단 림 하이라이트
    ctx.beginPath();
    ctx.moveTo(L.trayX + boardTheme.radius, L.trayY + 1.1);
    ctx.lineTo(L.trayX + L.trayW - boardTheme.radius, L.trayY + 1.1);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    // 6. 트레이 내부 3개 블록 조각 렌더링
    const trayGap = Math.max(2, L.trayCellSize * 0.12);
    const isRotateMode = state.activeItem === 'rotate';
    for (let i = 0; i < 3; i++) {
      const piece = state.tray[i];
      if (!piece) continue;
      if (state.drag && state.drag.slotIndex === i) continue;
      if (state.returnAnim && state.returnAnim.slotIndex === i) continue;

      const center = this.slotCenter(i);
      const canFit = state.trayFitFlags[i];
      const spawnScale = 1 - piece.spawnAnim * 0.45;
      const wobble = state.trayWobble ? state.trayWobble[i] : 0;
      const wobbleX = wobble > 0 ? Math.sin(wobble * 26) * 4.5 * wobble : 0;
      const wobbleScale = wobble > 0 ? 1 + Math.sin(wobble * Math.PI) * 0.08 : 1;

      const cs = L.trayCellSize * spawnScale * wobbleScale;
      const cg = trayGap * spawnScale * wobbleScale;

      const pw = piece.cols * cs + (piece.cols - 1) * cg;
      const ph = piece.rows * cs + (piece.rows - 1) * cg;

      ctx.save();
      if (isRotateMode) {
        // 회전 모드일 때 슬롯 하이라이트 링 + 살짝 흔들림
        ctx.beginPath();
        ctx.arc(center.x, center.y, Math.min(L.slotW, L.trayH) * 0.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(56, 189, 248, ${0.1 + pulse * 0.1})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(56, 189, 248, ${0.55 + pulse * 0.35})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.translate(center.x + wobbleX, center.y);
        ctx.rotate(Math.sin(now * 0.008 + i) * 0.07);
        const ox = -pw / 2;
        const oy = -ph / 2;
        for (const [r, c] of piece.cells) {
          this.drawTile(ox + c * (cs + cg), oy + r * (cs + cg), cs, piece.colorId, { alpha: 1 });
        }
      } else {
        // 위기 시 못 놓는 블록 미세한 긴장 떨림
        const cantFitShake = !canFit && isDanger ? Math.sin(now * 0.032 + i * 2) * 1.2 : 0;
        const ox = center.x + wobbleX + cantFitShake - pw / 2;
        const oy = center.y - ph / 2;
        for (const [r, c] of piece.cells) {
          const tx = ox + c * (cs + cg);
          const ty = oy + r * (cs + cg);
          this.drawTile(tx, ty, cs, piece.colorId, { alpha: canFit ? 1 : 0.34 });
          if (state.facesEnabled && cs >= 20) {
            drawBlockFace(ctx, tx, ty, cs, canFit ? 'idle' : 'nervous', now, i * 31 + r * 5 + c, blockStyle === 'neon');
          }
        }
      }
      ctx.restore();
    }

    // 6.5. 잔광 링(Ripple) 이펙트 (들기/놓기 미세 펄스)
    if (state.ripples) {
      for (const rp of state.ripples) {
        const alpha = Math.max(0, (rp.life / rp.maxLife) * 0.48);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = 2.4 * (rp.life / rp.maxLife) + 0.8;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 6.8. 슬롯으로 복귀 중인 블록 애니메이션
    if (state.returnAnim) {
      const ra = state.returnAnim;
      const target = this.slotCenter(ra.slotIndex);
      const ease = 1 - Math.pow(1 - Math.min(1, ra.t), 3);
      const rx = ra.fromX + (target.x - ra.fromX) * ease;
      const ry = ra.fromY + (target.y - ra.fromY) * ease;
      const targetScale = L.trayCellSize / L.cellSize;
      const rScale = ra.fromScale + (targetScale - ra.fromScale) * ease;
      const cs = L.cellSize * rScale;
      const cg = L.cellGap * rScale;
      const pw = ra.piece.cols * cs + (ra.piece.cols - 1) * cg;
      const ph = ra.piece.rows * cs + (ra.piece.rows - 1) * cg;
      const ox = rx - pw / 2;
      const oy = ry - ph / 2;

      for (const [r, c] of ra.piece.cells) {
        this.drawTile(ox + c * (cs + cg), oy + r * (cs + cg), cs, ra.piece.colorId, {});
      }
    }

    // 7. 스타버스트 섬광 & 다층 파티클 이펙트
    if (state.starbursts && state.starbursts.length > 0) {
      for (const sb of state.starbursts) {
        const t = sb.life / sb.maxLife;
        const rad = sb.radius * (0.45 + (1 - t) * 0.75);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = t * 0.9;
        ctx.translate(sb.x, sb.y);
        ctx.rotate((1 - t) * 0.7);

        drawStar(ctx, 0, 0, sb.rays || 8, rad, rad * 0.16);
        ctx.fillStyle = sb.color;
        ctx.shadowColor = sb.color;
        ctx.shadowBlur = 16;
        ctx.fill();

        drawStar(ctx, 0, 0, sb.rays || 8, rad * 0.55, rad * 0.1);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.restore();
      }
    }

    for (const p of state.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;

      if (p.shape === 'star') {
        ctx.rotate(p.rot);
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        drawStar(ctx, 0, 0, 5, p.size * 0.72, p.size * 0.3);
        ctx.fill();
      } else if (p.shape === 'spark') {
        const ang = Math.atan2(p.vy, p.vx);
        ctx.rotate(ang);
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        drawRoundedRect(ctx, -p.size * 1.4, -p.size * 0.24, p.size * 2.8, p.size * 0.48, p.size * 0.24);
        ctx.fill();
      } else if (p.shape === 'circle') {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.rotate(p.rot);
        drawRoundedRect(
          ctx,
          -p.size / 2,
          -p.size / 2,
          p.size,
          p.size,
          blockStyle === 'pixel' ? 0 : p.size * 0.25
        );
        ctx.fill();
      }
      ctx.restore();
    }

    // 8. 드래그 중인 블록 (최상단 + 들었을 때 미세 떨림/탄성)
    if (state.drag) {
      const { piece, x, y, scale, wobble = 0 } = state.drag;
      const punch = wobble > 0 ? 1 + Math.sin(wobble * Math.PI) * 0.08 : 1;
      const rot = wobble > 0 ? Math.sin(wobble * 28) * 0.065 * wobble : 0;
      const cs = L.cellSize * scale * punch;
      const cg = L.cellGap * scale * punch;
      const pw = piece.cols * cs + (piece.cols - 1) * cg;
      const ph = piece.rows * cs + (piece.rows - 1) * cg;

      ctx.save();
      ctx.translate(x, y);
      if (rot !== 0) ctx.rotate(rot);

      const ox = -pw / 2;
      const oy = -ph / 2;

      ctx.save();
      ctx.shadowColor = 'rgba(2, 6, 23, 0.5)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
      const shadowR = blockStyle === 'pixel' ? 0 : blockStyle === 'jelly' ? cs * 0.34 : cs * 0.2;
      for (const [r, c] of piece.cells) {
        drawRoundedRect(
          ctx,
          ox + c * (cs + cg) + 6,
          oy + r * (cs + cg) + 15,
          cs * 0.96,
          cs * 0.96,
          shadowR
        );
        ctx.fill();
      }
      ctx.restore();

      for (const [r, c] of piece.cells) {
        const tx = ox + c * (cs + cg);
        const ty = oy + r * (cs + cg);
        this.drawTile(tx, ty, cs, piece.colorId, { glow: true });
        if (state.facesEnabled) {
          const dragMood = previewRows.size > 0 || previewCols.size > 0 ? 'happy' : 'surprised';
          drawBlockFace(ctx, tx, ty, cs, dragMood, now, r * 11 + c * 3 + 99, blockStyle === 'neon');
        }
      }
      ctx.restore();
    }

    // 8.5. 🧲 점수판으로 날아가는 빛나는 점수 구슬
    if (state.scoreOrbs && state.scoreOrbs.length > 0) {
      for (const orb of state.scoreOrbs) {
        if (orb.t < 0) continue;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.shadowColor = orb.color;
        ctx.shadowBlur = 14;
        ctx.fillStyle = orb.color;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.size * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 9. 플로팅 텍스트
    for (const ft of state.floatingTexts) {
      const progress = 1 - ft.life / ft.maxLife;
      const alpha = progress < 0.7 ? 1 : (1 - progress) / 0.3;
      const scale = progress < 0.16 ? 0.7 + (progress / 0.16) * 0.42 : 1.05;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(ft.x, ft.y);
      ctx.scale(scale, scale);
      ctx.font = `900 ${ft.fontSize}px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeText(ft.text, 0, 0);

      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }

    // 10. 보드 전체 임팩트 플래시 (다중 클리어 / 폭탄 / 레이저)
    if (state.screenFlash && state.screenFlash.alpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = state.screenFlash.alpha;
      drawRoundedRect(ctx, L.boardX, L.boardY, L.boardOuter, L.boardOuter, boardTheme.radius);
      const fg = ctx.createRadialGradient(
        L.boardX + L.boardOuter / 2,
        L.boardY + L.boardOuter / 2,
        L.boardOuter * 0.1,
        L.boardX + L.boardOuter / 2,
        L.boardY + L.boardOuter / 2,
        L.boardOuter * 0.72
      );
      fg.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
      fg.addColorStop(1, state.screenFlash.color);
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.restore();
    }

    // 10.5. 👆 첫 방문 1수 드래그 튜토리얼 가이드
    if (state.tutorialHint) {
      const { slotIndex, piece, row, col } = state.tutorialHint;
      const from = this.slotCenter(slotIndex);
      const tl = this.cellRect(row, col);
      const br = this.cellRect(row + piece.rows - 1, col + piece.cols - 1);
      const toX = (tl.x + br.x + br.size) / 2;
      const toY = (tl.y + br.y + br.size) / 2;
      const cycle = (now % 2100) / 2100; // 0..1

      ctx.save();
      // 1) 보드 위 목표 위치 반짝이는 고스트 + 점선 테두리
      const ghostAlpha = 0.24 + 0.14 * Math.sin(now * 0.007);
      const tutCellR = blockStyle === 'pixel' ? 0 : Math.max(4, L.cellSize * 0.2);
      for (const [dr, dc] of piece.cells) {
        const cr = this.cellRect(row + dr, col + dc);
        this.drawTile(cr.x, cr.y, cr.size, piece.colorId, { alpha: ghostAlpha });
        drawRoundedRect(ctx, cr.x + 1, cr.y + 1, cr.size - 2, cr.size - 2, tutCellR);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // 2) 트레이 -> 보드 곡선 점선 화살표
      const ctrlX = (from.x + toX) / 2 + (from.x < toX ? -26 : 26);
      const ctrlY = (from.y + toY) / 2;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo(ctrlX, ctrlY, toX, toY);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -(now * 0.035);
      ctx.stroke();
      ctx.setLineDash([]);

      // 3) 손가락 포인터 애니메이션 (0..0.15 집기 -> 0.15..0.72 이동 -> 0.72..0.92 착지 펄스 -> 페이드)
      let moveT = 0;
      let handAlpha = 1;
      let ringR = 0;
      let ringAlpha = 0;
      if (cycle < 0.15) {
        moveT = 0;
        const p = cycle / 0.15;
        ringR = 10 + p * 14;
        ringAlpha = (1 - p) * 0.85;
      } else if (cycle < 0.72) {
        const raw = (cycle - 0.15) / 0.57;
        moveT = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
      } else if (cycle < 0.92) {
        moveT = 1;
        const p = (cycle - 0.72) / 0.2;
        ringR = 10 + p * 22;
        ringAlpha = (1 - p) * 0.9;
      } else {
        moveT = 1;
        handAlpha = Math.max(0, 1 - (cycle - 0.92) / 0.08);
      }

      const inv = 1 - moveT;
      const hx = inv * inv * from.x + 2 * inv * moveT * ctrlX + moveT * moveT * toX;
      const hy = inv * inv * from.y + 2 * inv * moveT * ctrlY + moveT * moveT * toY;

      if (ringAlpha > 0.02) {
        ctx.beginPath();
        ctx.arc(hx, hy, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(125, 211, 252, ${ringAlpha.toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      ctx.globalAlpha = handAlpha;
      ctx.font = '32px -apple-system, BlinkMacSystemFont, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(2, 6, 23, 0.75)';
      ctx.shadowBlur = 10;
      ctx.fillText('👆', hx + 4, hy + 14);

      // 4) 상단 안내 알약 배지
      ctx.globalAlpha = 0.96;
      const tipText = '블록을 여기로 드래그해 놓아보세요!';
      ctx.font = '800 13px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
      const tw = ctx.measureText(tipText).width;
      const pw = tw + 26;
      const ph = 30;
      const px = Math.max(L.boardX + 8, Math.min(L.boardX + L.boardOuter - pw - 8, toX - pw / 2));
      const py = Math.max(L.boardY + 10, tl.y - ph - 12);

      drawRoundedRect(ctx, px, py, pw, ph, 15);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(tipText, px + pw / 2, py + ph / 2 + 0.5);
      ctx.restore();
    }

    // 11. 대형 스펙터클 콜아웃 배너 (DOUBLE / TRIPLE / QUAD / BOOM / LASER)
    if (state.banner) {
      const b = state.banner;
      const p = 1 - b.life / b.maxLife; // 0 -> 1
      const alpha = p < 0.72 ? 1 : Math.max(0, (1 - p) / 0.28);
      // 탄성 팝인 스케일
      const pop = p < 0.18 ? 0.5 + (p / 0.18) * 0.68 : p < 0.3 ? 1.18 - ((p - 0.18) / 0.12) * 0.18 : 1.0;
      const cx = L.boardX + L.boardOuter / 2;
      const cy = L.boardY + L.boardOuter * 0.46 - p * 16;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);
      ctx.scale(pop, pop);

      ctx.font = `900 ${Math.min(34, Math.max(24, Math.round(L.boardOuter * 0.088)))}px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = b.glowColor || b.color;
      ctx.shadowBlur = 22;
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.92)';
      ctx.strokeText(b.text, 0, 0);
      ctx.fillStyle = b.color;
      ctx.fillText(b.text, 0, 0);

      if (b.subText) {
        ctx.shadowBlur = 10;
        ctx.font = `800 15px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif`;
        ctx.lineWidth = 4;
        ctx.strokeText(b.subText, 0, 28);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(b.subText, 0, 28);
      }
      ctx.restore();
    }

    ctx.restore();
  }
}
