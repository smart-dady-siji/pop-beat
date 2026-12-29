// 실시간 서버 리더보드 + 오프라인(로컬) 폴백 + 결과 카드 이미지 생성 & 공유 모듈
import { RELIC_MAP } from './relics.js';
import { getTodayKey } from './daily.js';
import { apiUrl, canUseRemoteApi } from './config.js';

const LOCAL_LB_KEY = 'block_pop_leaderboard_v1';
const NICKNAME_KEY = 'block_pop_nickname_v1';

export class LeaderboardClient {
  constructor() {
    this.nickname = this._loadNickname();
    this.online = false;
    this.rankings = this._computeLocalRankings();
  }

  _loadNickname() {
    try {
      return localStorage.getItem(NICKNAME_KEY) || '';
    } catch (_) {
      return '';
    }
  }

  setNickname(name) {
    const clean = String(name || '').trim().slice(0, 14) || '플레이어';
    this.nickname = clean;
    try {
      localStorage.setItem(NICKNAME_KEY, clean);
    } catch (_) {}
    return clean;
  }

  _loadLocalEntries() {
    try {
      const raw = localStorage.getItem(LOCAL_LB_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  _saveLocalEntries(entries) {
    try {
      localStorage.setItem(LOCAL_LB_KEY, JSON.stringify(entries.slice(0, 100)));
    } catch (_) {}
  }

  _computeLocalRankings() {
    const entries = this._loadLocalEntries();
    const todayKey = getTodayKey();
    const classic = entries
      .filter((e) => e.mode === 'classic')
      .sort((a, b) => b.score - a.score || b.maxCombo - a.maxCombo)
      .slice(0, 20);
    const roguelike = entries
      .filter((e) => e.mode === 'roguelike')
      .sort((a, b) => b.score - a.score || (b.round || 1) - (a.round || 1))
      .slice(0, 20);
    const daily = entries
      .filter((e) => e.mode === 'daily' && e.dailyDate === todayKey)
      .sort((a, b) => b.score - a.score || b.maxCombo - a.maxCombo)
      .slice(0, 20);
    const timeattack = entries
      .filter((e) => e.mode === 'timeattack')
      .sort((a, b) => b.score - a.score || b.maxCombo - a.maxCombo)
      .slice(0, 20);
    const combo = entries
      .filter((e) => (e.maxCombo || 0) > 0)
      .sort((a, b) => b.maxCombo - a.maxCombo || b.score - a.score)
      .slice(0, 20);

    return {
      classic,
      roguelike,
      daily,
      timeattack,
      combo,
      topCombo: combo[0]?.maxCombo || 0,
      topComboName: combo[0]?.name || '',
      totalEntries: entries.length,
    };
  }

  async fetchRankings() {
    if (!canUseRemoteApi()) {
      this.online = false;
      this.rankings = this._computeLocalRankings();
      return this.rankings;
    }
    try {
      const res = await fetch(apiUrl(`/api/leaderboard?date=${encodeURIComponent(getTodayKey())}`), { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (data && Array.isArray(data.classic)) {
        this.online = true;
        this.rankings = data;
        return data;
      }
    } catch (_) {
      this.online = false;
    }
    this.rankings = this._computeLocalRankings();
    return this.rankings;
  }

  async submitScore(payload) {
    const cleanName = this.setNickname(payload.name || this.nickname || '플레이어');
    const mode =
      payload.mode === 'roguelike' || payload.mode === 'daily' || payload.mode === 'timeattack'
        ? payload.mode
        : 'classic';
    const entry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      mode,
      dailyDate: mode === 'daily' ? (payload.dailyDate || getTodayKey()) : '',
      score: Math.max(0, Math.round(Number(payload.score) || 0)),
      maxCombo: Math.max(0, Math.round(Number(payload.maxCombo) || 0)),
      linesCleared: Math.max(0, Math.round(Number(payload.linesCleared) || 0)),
      round: Math.max(1, Math.round(Number(payload.round) || 1)),
      relics: Array.isArray(payload.relics) ? payload.relics.slice(0, 12) : [],
      ts: Date.now(),
    };

    // 로컬에도 항상 백업 저장
    const localEntries = this._loadLocalEntries();
    localEntries.push(entry);
    this._saveLocalEntries(localEntries);

    if (canUseRemoteApi()) {
      try {
        const res = await fetch(apiUrl('/api/leaderboard'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry),
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.rankings) {
            this.online = true;
            this.rankings = data.rankings;
            return {
              ok: true,
              online: true,
              scoreRank: data.scoreRank,
              comboRank: data.comboRank,
              rankings: data.rankings,
            };
          }
        }
      } catch (_) {
        this.online = false;
      }
    }

    this.rankings = this._computeLocalRankings();
    const list = this.rankings[entry.mode];
    const scoreRank = list.findIndex((e) => e.id === entry.id) + 1 || null;
    const comboRank = this.rankings.combo.findIndex((e) => e.id === entry.id) + 1 || null;
    return {
      ok: true,
      online: false,
      scoreRank,
      comboRank,
      rankings: this.rankings,
    };
  }

  /**
   * 현재 점수·최대 콤보 기준 실시간 서버/로컬 순위 계산 (미등록 상태에서도 정확한 예상/현재 순위 산출)
   */
  computeLiveRanks(mode, score, maxCombo) {
    const m = ['classic', 'roguelike', 'daily', 'timeattack'].includes(mode) ? mode : 'classic';
    const list = this.rankings[m] || [];
    const comboList = this.rankings.combo || [];

    let scoreRank = null;
    let scoreTotal = list.length;
    if (score > 0) {
      const exactIdx = list.findIndex((e) => e.score === score && (!maxCombo || e.maxCombo === maxCombo));
      if (exactIdx !== -1) {
        scoreRank = exactIdx + 1;
      } else {
        const higher = list.filter((e) => (e.score || 0) > score).length;
        scoreRank = higher + 1;
        scoreTotal = list.length + 1;
      }
    }

    let comboRank = null;
    let comboTotal = comboList.length;
    if (maxCombo > 0) {
      const exactC = comboList.findIndex((e) => e.maxCombo === maxCombo && (!score || e.score === score));
      if (exactC !== -1) {
        comboRank = exactC + 1;
      } else {
        const higherC = comboList.filter((e) => (e.maxCombo || 0) > maxCombo).length;
        comboRank = higherC + 1;
        comboTotal = comboList.length + 1;
      }
    }

    const leader = list[0] || null;
    return {
      online: this.online,
      scoreRank,
      scoreTotal,
      comboRank,
      comboTotal,
      top1Score: leader ? leader.score : 0,
      top1Name: leader ? leader.name : '',
    };
  }
}

/**
 * SNS / 카카오톡 공유용 고해상도 결과 카드 PNG 생성 (외부 라이브러리 불필요)
 */
export function renderShareCardBlob(info) {
  return new Promise((resolve) => {
    const W = 720;
    const H = 900;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    // 배경 그라데이션
    const grad = ctx.createLinearGradient(0, 0, W, H);
    if (info.mode === 'roguelike') {
      grad.addColorStop(0, '#31104a');
      grad.addColorStop(0.5, '#131636');
      grad.addColorStop(1, '#09192e');
    } else {
      grad.addColorStop(0, '#1e293b');
      grad.addColorStop(0.55, '#0f172a');
      grad.addColorStop(1, '#1e1b4b');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // 장식 빛망울
    const orb1 = ctx.createRadialGradient(130, 150, 20, 130, 150, 260);
    orb1.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    orb1.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = orb1;
    ctx.fillRect(0, 0, W, H);

    const orb2 = ctx.createRadialGradient(600, 740, 20, 600, 740, 280);
    orb2.addColorStop(0, 'rgba(251, 191, 36, 0.25)');
    orb2.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = orb2;
    ctx.fillRect(0, 0, W, H);

    // 메인 카드 박스
    const roundRect = (x, y, w, h, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };

    roundRect(46, 46, W - 92, H - 92, 36);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.stroke();

    // 헤더 배지
    ctx.textAlign = 'center';
    const modeLabel =
      info.mode === 'roguelike'
        ? `⚔️ 로그라이크 · ROUND ${info.round || 1}`
        : info.mode === 'daily'
          ? `📅 일일 챌린지 · ${info.dailyDate || getTodayKey()}`
          : info.mode === 'timeattack'
            ? '⏱️ 타임어택 60s'
            : '🧩 클래식 모드';
    roundRect(W / 2 - 190, 92, 380, 50, 25);
    ctx.fillStyle = info.mode === 'roguelike' ? 'rgba(168, 85, 247, 0.3)' : 'rgba(56, 189, 248, 0.25)';
    ctx.fill();
    ctx.strokeStyle = info.mode === 'roguelike' ? '#c084fc' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 23px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
    ctx.fillText(modeLabel, W / 2, 125);

    // 게임 타이틀 & 닉네임
    ctx.fillStyle = '#fde047';
    ctx.font = '900 46px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
    ctx.fillText('POP BEAT!', W / 2, 204);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
    ctx.fillText(`PLAYER · ${info.name || '플레이어'}`, W / 2, 244);

    // 빅 점수
    ctx.fillStyle = '#38bdf8';
    ctx.font = '900 98px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
    ctx.shadowColor = 'rgba(56, 189, 248, 0.5)';
    ctx.shadowBlur = 24;
    ctx.fillText(Number(info.score || 0).toLocaleString(), W / 2, 360);
    ctx.shadowBlur = 0;

    // 🌐 실시간 서버 순위 배지 필
    const serverPrefix = info.online ? '🌐 LIVE 서버' : '📱 로컬';
    const rankStr = info.scoreRank
      ? `${info.scoreRank === 1 ? '👑' : '🏆'} ${serverPrefix} #${info.scoreRank}위${info.scoreTotal ? ` / ${info.scoreTotal}명` : ''}`
      : 'SCORE';
    roundRect(W / 2 - 220, 384, 440, 48, 24);
    ctx.fillStyle = info.scoreRank === 1 ? 'rgba(251, 191, 36, 0.24)' : 'rgba(56, 189, 248, 0.2)';
    ctx.fill();
    ctx.strokeStyle = info.scoreRank === 1 ? '#fbbf24' : 'rgba(125, 211, 252, 0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = info.scoreRank === 1 ? '#fde047' : '#e0f2fe';
    ctx.font = '800 22px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
    ctx.fillText(rankStr, W / 2, 416);

    // 2열 하이라이트 박스 (최대 콤보 + 제거한 줄)
    const boxY = 460;
    const boxW = 278;
    const boxH = 160;

    // 좌: 최대 콤보 + 콤보 서버 순위
    roundRect(74, boxY, boxW, boxH, 24);
    ctx.fillStyle = 'rgba(249, 115, 22, 0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fdba74';
    ctx.font = '800 21px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
    ctx.fillText('🔥 최대 콤보', 74 + boxW / 2, boxY + 40);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 52px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
    ctx.fillText(`x${info.maxCombo || 0}`, 74 + boxW / 2, boxY + 102);
    if (info.comboRank) {
      ctx.fillStyle = info.comboRank === 1 ? '#fde047' : '#fed7aa';
      ctx.font = '800 18px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
      ctx.fillText(
        info.comboRank === 1 ? '👑 콤보 킹 1위!' : `콤보 서버 #${info.comboRank}위`,
        74 + boxW / 2,
        boxY + 138
      );
    }

    // 우: 제거한 줄
    roundRect(W - 74 - boxW, boxY, boxW, boxH, 24);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#7dd3fc';
    ctx.font = '800 21px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
    ctx.fillText('✨ 제거한 줄', W - 74 - boxW / 2, boxY + 40);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 52px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
    ctx.fillText(`${info.linesCleared || 0}`, W - 74 - boxW / 2, boxY + 102);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 17px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
    ctx.fillText(info.online ? '실시간 순위 연동' : '오프라인 기록', W - 74 - boxW / 2, boxY + 138);

    // 유물 목록 (로그라이크 모드)
    if (info.mode === 'roguelike' && Array.isArray(info.relics) && info.relics.length > 0) {
      roundRect(74, 646, W - 148, 92, 22);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.8)';
      ctx.fill();
      ctx.fillStyle = '#c4b5fd';
      ctx.font = '800 20px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
      const icons = info.relics.map((id) => RELIC_MAP[id]?.icon || '🃏').join('  ');
      ctx.fillText('획득 유물 빌드', W / 2, 680);
      ctx.font = '400 32px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(icons, W / 2, 722);
    }

    // 하단 챌린지 문구 (+ 1위와의 격차 표시)
    ctx.fillStyle = '#fde047';
    ctx.font = '800 22px -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif';
    if (info.scoreRank === 1 && info.score > 0) {
      ctx.fillText('👑 현재 서버 1위 왕좌 수성 중! 도전해봐 🔥', W / 2, 804);
    } else if (info.top1Score && info.top1Score > (info.score || 0)) {
      const gap = info.top1Score - (info.score || 0);
      ctx.fillText(`🎯 1위(${info.top1Score.toLocaleString()}점)까지 +${gap.toLocaleString()}점 남음!`, W / 2, 804);
    } else {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText('나보다 높은 콤보 & 점수 낼 수 있어? 🔥', W / 2, 804);
    }

    c.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export async function shareGameRecord(info) {
  const modeTag =
    info.mode === 'roguelike'
      ? `⚔️ 로그라이크 R${info.round || 1}`
      : info.mode === 'daily'
        ? `📅 일일 챌린지 ${info.dailyDate || getTodayKey()}`
        : info.mode === 'timeattack'
          ? '⏱️ 타임어택 60s'
          : '🧩 클래식';
  const srvTag = info.online ? 'LIVE 서버' : '로컬';
  const rankPart = info.scoreRank
    ? ` (${srvTag} #${info.scoreRank}위${info.scoreTotal ? ` / ${info.scoreTotal}명` : ''})`
    : '';
  const comboRankPart =
    info.comboRank === 1
      ? ` 👑 ${srvTag} 콤보 킹 1위!`
      : info.comboRank
        ? ` (콤보 #${info.comboRank}위)`
        : '';
  const relicIcons = (info.relics || []).map((id) => RELIC_MAP[id]?.icon || '').join('');
  const url = location.protocol.startsWith('http') ? location.origin + location.pathname : '';

  const textLines = [
    `🎵 POP BEAT! (팝비트) [${modeTag}]`,
    `🏆 점수: ${Number(info.score || 0).toLocaleString()}점${rankPart}`,
    `🔥 최대 콤보: x${info.maxCombo || 0}${comboRankPart}`,
    relicIcons ? `🃏 유물: ${relicIcons}` : '',
    `나보다 높은 콤보 & 점수 낼 수 있어? 👇`,
    url,
  ].filter(Boolean);
  const shareText = textLines.join('\n');

  const blob = await renderShareCardBlob(info);

  // 1) 모바일 Web Share API (이미지 카드 + 텍스트 공유)
  if (navigator.share) {
    try {
      if (blob && navigator.canShare) {
        const file = new File([blob], 'PopBeat_Record.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'POP BEAT! (팝비트) 기록 도전장',
            text: shareText,
            files: [file],
          });
          return { ok: true, method: 'share-image', message: '기록 카드 공유 완료!' };
        }
      }
      await navigator.share({
        title: 'POP BEAT! (팝비트) 기록 도전장',
        text: shareText,
      });
      return { ok: true, method: 'share-text', message: '기록 텍스트 공유 완료!' };
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return { ok: false, method: 'cancelled', message: '' };
      }
    }
  }

  // 2) 데스크톱/미지원 브라우저: 클립보드 복사 + 결과 카드 PNG 다운로드
  let copied = false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(shareText);
      copied = true;
    }
  } catch (_) {}

  if (blob) {
    const a = document.createElement('a');
    const objUrl = URL.createObjectURL(blob);
    a.href = objUrl;
    a.download = `BlockPop_${info.score || 0}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objUrl), 2500);
  }

  return {
    ok: true,
    method: 'fallback',
    message: copied ? '📋 텍스트 복사 & 결과 카드 저장 완료!' : '🖼️ 결과 카드 이미지 저장 완료!',
  };
}
