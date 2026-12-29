// ⚔️ 유저 1:1 대결 클라이언트 (실시간 방 대결 + 동일 시드 링크 도전장)
import { apiUrl, canUseRemoteApi } from './config.js';

export class PvPClient {
  constructor() {
    this.roomCode = null;
    this.playerId = null;
    this.role = null; // 'host' | 'guest'
    this.pollTimer = null;
    this.queuedAttack = 0;
    this.onSyncCallback = null;
  }

  _requireHttp() {
    if (!canUseRemoteApi()) {
      throw new Error('실시간 대결은 웹 링크(http/https) 또는 API 서버 연동 환경에서 이용할 수 있습니다.');
    }
  }

  async createRoom(name, duration = 75) {
    this._requireHttp();
    const res = await fetch(apiUrl('/api/pvp/create'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, duration }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || '방 생성 실패');
    this.roomCode = data.code;
    this.playerId = data.playerId;
    this.role = data.role;
    this.queuedAttack = 0;
    return data;
  }

  async joinRoom(code, name) {
    this._requireHttp();
    const clean = String(code || '').trim();
    const res = await fetch(apiUrl('/api/pvp/join'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: clean, name }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || '방 입장 실패');
    this.roomCode = data.code;
    this.playerId = data.playerId;
    this.role = data.role;
    this.queuedAttack = 0;
    return data;
  }

  queueAttack(count) {
    if (count > 0) this.queuedAttack += count;
  }

  startPolling(getLocalState, onSync) {
    this.stopPolling();
    this.onSyncCallback = onSync;
    const tick = async () => {
      if (!this.roomCode || !this.playerId) return;
      const local = getLocalState();
      const atk = this.queuedAttack;
      this.queuedAttack = 0;
      try {
        const res = await fetch(apiUrl('/api/pvp/sync'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: this.roomCode,
            playerId: this.playerId,
            score: local.score,
            maxCombo: local.maxCombo,
            alive: local.alive,
            board64: local.board64 || '',
            attackDelta: atk,
          }),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.ok && this.onSyncCallback) {
          this.onSyncCallback(data);
        }
      } catch (_) {
        // 일시적 네트워크 지연은 다음 주기에 재시도
        this.queuedAttack += atk;
      }
    };
    tick();
    this.pollTimer = setInterval(tick, 500);
  }

  async sendFinalState(local) {
    if (!this.roomCode || !this.playerId) return null;
    try {
      const res = await fetch(apiUrl('/api/pvp/sync'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: this.roomCode,
          playerId: this.playerId,
          score: local.score,
          maxCombo: local.maxCombo,
          alive: local.alive,
          board64: local.board64 || '',
          attackDelta: this.queuedAttack,
        }),
      });
      this.queuedAttack = 0;
      if (res.ok) return await res.json();
    } catch (_) {}
    return null;
  }

  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  leaveRoom() {
    this.stopPolling();
    this.roomCode = null;
    this.playerId = null;
    this.role = null;
    this.queuedAttack = 0;
  }

  // === 동일 시드 링크 도전장 API ===
  async createChallenge({ name, score, maxCombo, linesCleared, seed, duration = 60 }) {
    this._requireHttp();
    const res = await fetch(apiUrl('/api/pvp/challenge/create'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, score, maxCombo, linesCleared, seed, duration }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || '도전장 생성 실패');
    return data;
  }

  async getChallenge(id) {
    this._requireHttp();
    const clean = String(id || '').trim().toUpperCase();
    const res = await fetch(apiUrl(`/api/pvp/challenge/${encodeURIComponent(clean)}`), { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || '도전장을 찾을 수 없습니다.');
    return data.challenge;
  }

  async submitChallengeResult(id, { name, score, maxCombo }) {
    if (!canUseRemoteApi()) return null;
    try {
      const res = await fetch(apiUrl(`/api/pvp/challenge/${encodeURIComponent(id)}/result`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, score, maxCombo }),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return null;
  }

  buildRoomUrl(code) {
    return `${location.origin}${location.pathname}?room=${encodeURIComponent(code)}`;
  }

  buildChallengeUrl(id) {
    return `${location.origin}${location.pathname}?challenge=${encodeURIComponent(id)}`;
  }

  async shareTextOrCopy(title, text) {
    if (navigator.share) {
      try {
        await navigator.share({ title, text });
        return '공유 완료!';
      } catch (e) {
        if (e && e.name === 'AbortError') return '';
      }
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return '📋 초대 링크 복사 완료! 친구에게 붙여넣기 하세요';
      }
    } catch (_) {}
    return '링크를 복사해 친구에게 보내세요!';
  }
}
