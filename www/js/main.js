import { AudioManager } from './audio.js';
import { BGMPlayer, BGM_TRACKS, resolveTrackForSkin } from './bgm.js';
import { Renderer, drawStyledTile, drawRoundedRect } from './renderer.js';
import { BlockPuzzleGame } from './game.js';
import { RELIC_MAP } from './relics.js';
import { LeaderboardClient, shareGameRecord } from './leaderboard.js';
import { PvPClient } from './pvp.js';
import {
  SkinManager,
  PRESETS,
  BACKGROUNDS,
  BLOCK_STYLES,
  PALETTES,
  BOARD_STYLES,
} from './skins.js';

const $ = (id) => document.getElementById(id);

const canvas = $('gameCanvas');
const scoreEl = $('scoreValue');
const bestEl = $('bestScore');
const comboBadge = $('comboBadge');
const btnSkin = $('btnSkin');
const btnHome = $('btnHome');
const btnHelp = $('btnHelp');
const btnUndo = $('btnUndo');
const undoCountEl = $('undoCount');
const btnSound = $('btnSound');
const iconSoundOn = $('iconSoundOn');
const iconSoundOff = $('iconSoundOff');
const btnRestart = $('btnRestart');

const introOverlay = $('introOverlay');
const introStartBtn = $('introStartBtn');
const introTapHint = $('introTapHint');
const menuOverlay = $('menuOverlay');
const menuBrandLogo = $('menuBrandLogo');
const btnMenuBgmPill = $('btnMenuBgmPill');
const menuBgmPillText = $('menuBgmPillText');
const btnMenuSound = $('btnMenuSound');
const btnMenuHelp = $('btnMenuHelp');
const btnMenuClassic = $('btnMenuClassic');
const btnMenuRogue = $('btnMenuRogue');
const btnMenuDaily = $('btnMenuDaily');
const btnMenuTime = $('btnMenuTime');
const btnMenuPvp = $('btnMenuPvp');
const btnMenuSkin = $('btnMenuSkin');
const btnMenuRank = $('btnMenuRank');
const btnMenuAchieve = $('btnMenuAchieve');
const btnMenuCalendar = $('btnMenuCalendar');
const menuBestScore = $('menuBestScore');
const menuBestCombo = $('menuBestCombo');
const menuAchieveStat = $('menuAchieveStat');
const btnMenuMissions = $('btnMenuMissions');
const menuMissionStat = $('menuMissionStat');
const menuMissionDot = $('menuMissionDot');
const menuClassicTag = $('menuClassicTag');
const menuRogueTag = $('menuRogueTag');
const menuDailyTag = $('menuDailyTag');
const menuDailyDesc = $('menuDailyDesc');
const menuTimeTag = $('menuTimeTag');

const gameOverModal = $('gameOverModal');
const gameOverSub = $('gameOverSub');
const gameOverBgmTag = $('gameOverBgmTag');
const gameOverRankNote = $('gameOverRankNote');
const newBestTag = $('newBestTag');
const finalScoreEl = $('finalScore');
const finalBestEl = $('finalBest');
const finalLinesEl = $('finalLines');
const finalComboEl = $('finalCombo');
const btnPlayAgain = $('btnPlayAgain');
const btnModalUndo = $('btnModalUndo');
const btnModalRescue = $('btnModalRescue');
const btnModalShare = $('btnModalShare');
const btnCloseGameOver = $('btnCloseGameOver');
const btnPeekBoard = $('btnPeekBoard');
const gameOverPeekBar = $('gameOverPeekBar');
const btnPeekResult = $('btnPeekResult');
const btnPeekRestart = $('btnPeekRestart');

let inMenu = true;

const btnModeClassic = $('btnModeClassic');
const btnModeRogue = $('btnModeRogue');
const btnModeDaily = $('btnModeDaily');
const btnModeTime = $('btnModeTime');

const timeBar = $('timeBar');
const timeStatusHint = $('timeStatusHint');
const timeBonusTag = $('timeBonusTag');
const timeLeftText = $('timeLeftText');
const timeProgressFill = $('timeProgressFill');
let timeBonusTimer = null;

// ⚔️ PvP UI 요소
const pvpBar = $('pvpBar');
const pvpMyName = $('pvpMyName');
const pvpMyScore = $('pvpMyScore');
const pvpOppName = $('pvpOppName');
const pvpOppScore = $('pvpOppScore');
const pvpClockText = $('pvpClockText');
const pvpAttackBadge = $('pvpAttackBadge');
const pvpTugFill = $('pvpTugFill');
const pvpOppMiniWrap = $('pvpOppMiniWrap');
const pvpOppCanvas = $('pvpOppCanvas');
const pvpOppMiniTag = $('pvpOppMiniTag');
const pvpOppCtx = pvpOppCanvas ? pvpOppCanvas.getContext('2d') : null;

const pvpModal = $('pvpModal');
const btnClosePvp = $('btnClosePvp');
const pvpNickInput = $('pvpNickInput');
const pvpTabs = Array.from(document.querySelectorAll('.pvp-tab'));
const pvpBotPane = $('pvpBotPane');
const pvpRecordSummary = $('pvpRecordSummary');
const botTierButtons = Array.from(document.querySelectorAll('.bot-tier-card'));
const pvpLivePane = $('pvpLivePane');
const pvpChallengePane = $('pvpChallengePane');

const missionModal = $('missionModal');
const btnCloseMission = $('btnCloseMission');
const btnMissionDone = $('btnMissionDone');
const missionCountPill = $('missionCountPill');
const profileRankTitle = $('profileRankTitle');
const profilePvpRate = $('profilePvpRate');
const profGames = $('profGames');
const profLines = $('profLines');
const profPvpRec = $('profPvpRec');
const profCombo = $('profCombo');
const missionListEl = $('missionList');
const pvpRoomIdle = $('pvpRoomIdle');
const pvpRoomWaiting = $('pvpRoomWaiting');
const pvpRoomCodeText = $('pvpRoomCodeText');
const btnCreateRoom = $('btnCreateRoom');
const btnShareRoomInvite = $('btnShareRoomInvite');
const btnCancelRoom = $('btnCancelRoom');
const pvpJoinCodeInput = $('pvpJoinCodeInput');
const btnJoinRoom = $('btnJoinRoom');

const btnStartChallengeCreate = $('btnStartChallengeCreate');
const pvpChallengeCodeInput = $('pvpChallengeCodeInput');
const btnJoinChallenge = $('btnJoinChallenge');
const pvpChallengePreview = $('pvpChallengePreview');
const pvpChallengeInfo = $('pvpChallengeInfo');
const btnAcceptChallenge = $('btnAcceptChallenge');

const pvpResultModal = $('pvpResultModal');
const pvpResultBadge = $('pvpResultBadge');
const pvpResultTitle = $('pvpResultTitle');
const pvpResultSub = $('pvpResultSub');
const pvpResultBgmTag = $('pvpResultBgmTag');
const pvpResMyName = $('pvpResMyName');
const pvpResMyScore = $('pvpResMyScore');
const pvpResMyMeta = $('pvpResMyMeta');
const pvpResOppName = $('pvpResOppName');
const pvpResOppScore = $('pvpResOppScore');
const pvpResOppMeta = $('pvpResOppMeta');
const btnPvpResultShare = $('btnPvpResultShare');
const btnPvpRematch = $('btnPvpRematch');
const btnPvpHome = $('btnPvpHome');

const pvpClient = new PvPClient();
let loadedChallenge = null;
let lastPvpShareText = '';
const btnRank = $('btnRank');
const topComboChip = $('topComboChip');
const btnAchieve = $('btnAchieve');
const achieveChip = $('achieveChip');
const btnQuickShare = $('btnQuickShare');

const dailyBar = $('dailyBar');
const dailyDateBadge = $('dailyDateBadge');
const dailyStreakTag = $('dailyStreakTag');
const dailyGoalText = $('dailyGoalText');
const dailyMovesBadge = $('dailyMovesBadge');
const dailyProgressFill = $('dailyProgressFill');
const btnOpenCalendar = $('btnOpenCalendar');

const calendarModal = $('calendarModal');
const btnCloseCalendar = $('btnCloseCalendar');
const btnCalendarDone = $('btnCalendarDone');
const calMonthStamps = $('calMonthStamps');
const calCurStreak = $('calCurStreak');
const calBestStreak = $('calBestStreak');
const calMonthLabel = $('calMonthLabel');
const calGrid = $('calGrid');

const achieveModal = $('achieveModal');
const btnCloseAchieve = $('btnCloseAchieve');
const btnAchieveDone = $('btnAchieveDone');
const achieveCountPill = $('achieveCountPill');
const achieveListEl = $('achieveList');

const rogueBar = $('rogueBar');
const rogueRoundBadge = $('rogueRoundBadge');
const rogueBossTag = $('rogueBossTag');
const rogueGoalText = $('rogueGoalText');
const rogueMovesBadge = $('rogueMovesBadge');
const rogueProgressFill = $('rogueProgressFill');
const rogueRelicStrip = $('rogueRelicStrip');

const relicModal = $('relicModal');
const relicRoundClearTag = $('relicRoundClearTag');
const relicChoiceList = $('relicChoiceList');

const rankModal = $('rankModal');
const rankStatusPill = $('rankStatusPill');
const btnCloseRank = $('btnCloseRank');
const btnRankDone = $('btnRankDone');
const btnRankShare = $('btnRankShare');
const nicknameInput = $('nicknameInput');
const btnSubmitScore = $('btnSubmitScore');
const comboKingText = $('comboKingText');
const rankTabs = Array.from(document.querySelectorAll('.rank-tab'));
const rankListEl = $('rankList');
const toastEl = $('toast');

const leaderboard = new LeaderboardClient();
let lastSubmittedRanks = { scoreRank: null, comboRank: null };
let pendingSubmitPromise = null;
let toastTimer = null;

function showToast(msg, ms = 2400) {
  if (!toastEl || !msg) return;
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), ms);
}

const itemBar = $('itemBar');
const itemButtons = Array.from(document.querySelectorAll('.item-btn'));
const itemBanner = $('itemBanner');
const itemBannerText = $('itemBannerText');
const btnCancelItem = $('btnCancelItem');

const ITEM_PROMPTS = {
  rotate: '🔄 회전할 하단 블록을 탭하세요',
  bomb3: '💣 3×3 폭발시킬 보드 위치를 탭·드래그하세요',
  bomb5: '🧨 5×5 대폭발 위치를 탭·드래그하세요',
  laser: '⚡ 가로+세로 십자 레이저 위치를 선택하세요',
};

const confirmModal = $('confirmModal');
const btnCancelRestart = $('btnCancelRestart');
const btnConfirmRestart = $('btnConfirmRestart');

const skinModal = $('skinModal');
const btnCloseSkin = $('btnCloseSkin');
const btnSkinDone = $('btnSkinDone');
const toggleFaces = $('toggleFaces');
const bestBox = document.querySelector('.best-box');

const helpModal = $('helpModal');
const btnCloseHelp = $('btnCloseHelp');
const btnHelpDone = $('btnHelpDone');
const btnReplayTutorial = $('btnReplayTutorial');
const skinPreviewCanvas = $('skinPreviewCanvas');
const skinPreviewLabel = $('skinPreviewLabel');
const skinOptionsGrid = $('skinOptionsGrid');
const skinTabs = Array.from(document.querySelectorAll('.skin-tab'));

const audioModal = $('audioModal');
const btnCloseAudio = $('btnCloseAudio');
const btnAudioDone = $('btnAudioDone');
const toggleSfx = $('toggleSfx');
const toggleVibrate = $('toggleVibrate');
const toggleBgm = $('toggleBgm');
const toggleSynesthesia = $('toggleSynesthesia');
const bgmVolumeSlider = $('bgmVolumeSlider');
const bgmVolumeText = $('bgmVolumeText');
const btnBgmRandom = $('btnBgmRandom');
const btnBgmShuffle = $('btnBgmShuffle');
const btnBgmAuto = $('btnBgmAuto');
const bgmAutoSub = $('bgmAutoSub');
const bgmTrackGrid = $('bgmTrackGrid');

const audio = new AudioManager();
const bgm = new BGMPlayer(audio);
audio.setEnabled(bgm.prefs.sfxEnabled);
audio.setVibrateEnabled(bgm.prefs.vibrateEnabled);
audio.setSynesthesia(bgm.prefs.synesthesia);
audio.setHarmonyProvider(() => bgm.getHarmonyState());

const skinManager = new SkinManager();
skinManager.applyToDOM();
bgm.setSkinConfig(skinManager.config);

const renderer = new Renderer(canvas, 8, skinManager.getResolved());

skinManager.subscribe((resolved, skinCfg) => {
  renderer.setSkin(resolved);
  bgm.setSkinConfig(skinCfg);
  renderSkinPreview();
  renderSkinOptions();
  renderAudioUI();
});

function updateMenuBgmPill() {
  if (!btnMenuBgmPill || !menuBgmPillText) return;
  btnMenuBgmPill.classList.remove('locked', 'playing', 'muted');
  if (!bgm.enabled) {
    btnMenuBgmPill.classList.add('muted');
    menuBgmPillText.textContent = '🔇 BGM 꺼짐';
    return;
  }
  const meta = bgm.getActiveTrackMeta();
  if (bgm.isAudible()) {
    btnMenuBgmPill.classList.add('playing');
    menuBgmPillText.textContent = `${meta.icon} ${meta.name}`;
  } else {
    btnMenuBgmPill.classList.add('locked');
    menuBgmPillText.textContent = '🔊 음악 켜기 (터치)';
  }
}

function updateSoundIcon() {
  const anyOn = audio.enabled || bgm.enabled;
  iconSoundOn.classList.toggle('hidden', !anyOn);
  iconSoundOff.classList.toggle('hidden', anyOn);
  updateMenuBgmPill();
}
bgm.onStateChange = () => {
  updateSoundIcon();
  if (typeof renderAudioUI === 'function') {
    try { renderAudioUI(); } catch (_) {}
  }
};
updateSoundIcon();

// 페이지 로드 즉시 자동재생 시도 (허용된 브라우저/PWA에서는 인트로부터 바로 재생!)
bgm.tryAutoStart();

// 모바일(iOS Safari / Android Chrome) 오디오 정책 완벽 해제: 실제 재생될 때까지 제스처 감지
const GESTURE_EVENTS = ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'];
function handleAudioGestureUnlock() {
  audio.unlock();
  const p = bgm.unlockAndMaybeStart();
  const checkDone = () => {
    updateSoundIcon();
    const done = bgm.enabled ? bgm.isAudible() : audio.isRunning();
    if (done) {
      for (const ev of GESTURE_EVENTS) {
        window.removeEventListener(ev, handleAudioGestureUnlock, true);
      }
    }
  };
  if (p && typeof p.then === 'function') p.then(checkDone);
  else checkDone();
}
for (const ev of GESTURE_EVENTS) {
  window.addEventListener(ev, handleAudioGestureUnlock, { capture: true, passive: true });
}

let scoreBumpTimer = null;
let displayedScore = 0;
let targetScore = 0;
let scoreRollRaf = null;

function triggerScoreBump() {
  scoreEl.classList.remove('bump');
  void scoreEl.offsetWidth;
  scoreEl.classList.add('bump');
  clearTimeout(scoreBumpTimer);
  scoreBumpTimer = setTimeout(() => scoreEl.classList.remove('bump'), 160);
}

function animateScoreTo(nextScore, smooth) {
  targetScore = nextScore;
  if (!smooth || Math.abs(targetScore - displayedScore) <= 1) {
    displayedScore = targetScore;
    scoreEl.textContent = displayedScore.toLocaleString();
    if (scoreRollRaf) {
      cancelAnimationFrame(scoreRollRaf);
      scoreRollRaf = null;
    }
    return;
  }
  if (scoreRollRaf) return;
  const step = () => {
    const diff = targetScore - displayedScore;
    if (Math.abs(diff) <= 1) {
      displayedScore = targetScore;
      scoreEl.textContent = displayedScore.toLocaleString();
      scoreRollRaf = null;
      return;
    }
    const delta = diff > 0 ? Math.max(1, Math.ceil(diff * 0.22)) : Math.min(-1, Math.floor(diff * 0.22));
    displayedScore += delta;
    scoreEl.textContent = displayedScore.toLocaleString();
    scoreRollRaf = requestAnimationFrame(step);
  };
  scoreRollRaf = requestAnimationFrame(step);
}

const game = new BlockPuzzleGame(canvas, renderer, audio, {
  onUpdateHUD({
    mode,
    score,
    bestScore,
    combo,
    maxCombo,
    bestCombo,
    comboRecordToBeat,
    round,
    roundScore,
    roundTarget,
    movesLeft,
    bossMod,
    relics,
    dailyDate,
    dailyTarget,
    dailyCleared,
    dailyStreak,
    timeLeft,
    timeStarted,
    timeBase,
    pvp,
    achieveSummary,
    undosLeft,
    canUndo,
    items,
    activeItem,
    animateScore,
  }) {
    animateScoreTo(score, animateScore);
    bestEl.textContent = bestScore.toLocaleString();
    undoCountEl.textContent = String(undosLeft);
    btnUndo.disabled = !canUndo;

    // 모드 탭 상태
    const isRogue = mode === 'roguelike';
    const isDaily = mode === 'daily';
    const isTime = mode === 'timeattack';
    const isPvp = mode === 'pvp_live' || mode === 'pvp_challenge';
    btnModeClassic.classList.toggle('active', !isRogue && !isDaily && !isTime && !isPvp);
    btnModeClassic.setAttribute('aria-selected', String(!isRogue && !isDaily && !isTime && !isPvp));
    btnModeRogue.classList.toggle('active', isRogue);
    btnModeRogue.setAttribute('aria-selected', String(isRogue));
    btnModeDaily.classList.toggle('active', isDaily);
    btnModeDaily.setAttribute('aria-selected', String(isDaily));
    btnModeTime.classList.toggle('active', isTime);
    btnModeTime.setAttribute('aria-selected', String(isTime));

    // ⚔️ PvP 실시간 줄다리기 바 갱신
    if (isPvp && pvp) {
      pvpBar.classList.remove('hidden');
      renderPvpBar(pvp);
    } else {
      pvpBar.classList.add('hidden');
    }

    // ⏱️ 타임어택 타이머 바 갱신
    if (isTime) {
      timeBar.classList.remove('hidden');
      renderTimeBar(timeLeft ?? 60, Boolean(timeStarted), timeBase || 60);
    } else {
      timeBar.classList.add('hidden');
    }

    // 최대 콤보 경쟁 & 업적 칩 갱신
    const topC = Math.max(comboRecordToBeat || 0, bestCombo || 0, maxCombo || 0);
    topComboChip.textContent = `🔥x${topC}`;
    if (achieveSummary && achieveChip) {
      achieveChip.textContent = `${achieveSummary.unlockedCount}/${achieveSummary.totalCount}`;
    }

    // 📅 일일 챌린지 진행 바 갱신
    if (isDaily) {
      dailyBar.classList.remove('hidden');
      const shortDate = dailyDate ? dailyDate.slice(5).replace('-', '/') : '';
      dailyDateBadge.textContent = `📅 ${shortDate}`;
      dailyStreakTag.textContent = `🔥 ${dailyStreak || 0}일 연속`;
      dailyGoalText.textContent = dailyCleared
        ? `✅ 클리어! (${score.toLocaleString()}점)`
        : `${score.toLocaleString()} / ${(dailyTarget || 500).toLocaleString()}점`;
      dailyMovesBadge.textContent = `남은 ${movesLeft}수`;
      dailyMovesBadge.classList.toggle('low', movesLeft <= 4);
      const dpct = dailyTarget > 0 ? Math.min(100, Math.round((score / dailyTarget) * 100)) : 0;
      dailyProgressFill.style.width = `${dpct}%`;
    } else {
      dailyBar.classList.add('hidden');
    }

    // 로그라이크 라운드 진행 바 갱신
    if (isRogue) {
      rogueBar.classList.remove('hidden');
      rogueRoundBadge.textContent = bossMod ? `👹 BOSS R${round}` : `R${round}`;
      if (bossMod) {
        rogueBossTag.textContent = `${bossMod.icon} ${bossMod.name}`;
        rogueBossTag.classList.remove('hidden');
      } else {
        rogueBossTag.classList.add('hidden');
      }
      rogueGoalText.textContent = `${roundScore.toLocaleString()} / ${roundTarget.toLocaleString()}점`;
      rogueMovesBadge.textContent = `남은 ${movesLeft}수`;
      rogueMovesBadge.classList.toggle('low', movesLeft <= 3);
      const pct = roundTarget > 0 ? Math.min(100, Math.round((roundScore / roundTarget) * 100)) : 0;
      rogueProgressFill.style.width = `${pct}%`;

      if (relics && relics.length > 0) {
        rogueRelicStrip.innerHTML = '';
        for (const rid of relics) {
          const r = RELIC_MAP[rid];
          if (!r) continue;
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'rogue-relic-chip';
          chip.textContent = `${r.icon} ${r.name}`;
          chip.addEventListener('click', () => showToast(`${r.icon} ${r.name}: ${r.desc}`, 3000));
          rogueRelicStrip.appendChild(chip);
        }
      } else {
        rogueRelicStrip.innerHTML = '<span class="rogue-relic-empty">목표 달성 시 유물 카드 3택 1 획득!</span>';
      }
    } else {
      rogueBar.classList.add('hidden');
    }

    if (items) {
      for (const btn of itemButtons) {
        const key = btn.dataset.item;
        const count = items[key] ?? 0;
        const badge = btn.querySelector('.item-count');
        if (badge) badge.textContent = String(count);
        btn.disabled = count <= 0;
        btn.classList.toggle('active', activeItem === key);
      }
    }

    if (activeItem && ITEM_PROMPTS[activeItem]) {
      itemBannerText.textContent = ITEM_PROMPTS[activeItem];
      itemBanner.classList.remove('hidden');
      canvas.classList.toggle('aiming', activeItem !== 'rotate');
      canvas.classList.toggle('rotating', activeItem === 'rotate');
    } else {
      itemBanner.classList.add('hidden');
      canvas.classList.remove('aiming', 'rotating');
    }

    if (combo >= 2) {
      comboBadge.textContent = `COMBO x${combo}`;
      comboBadge.classList.remove('hidden');
    } else {
      comboBadge.classList.add('hidden');
    }
    bgm.setFever(combo);

    if (animateScore) {
      triggerScoreBump();
    }
  },

  onOrbArrived() {
    triggerScoreBump();
  },

  getBeatPulse() {
    return audio.synesthesia ? bgm.getBeatPulse() : 0;
  },

  isTimerPaused() {
    if (inMenu) return true;
    const modals = [skinModal, audioModal, helpModal, rankModal, achieveModal, calendarModal, missionModal, confirmModal, gameOverModal, relicModal, pvpModal, pvpResultModal];
    return modals.some((m) => m && !m.classList.contains('hidden'));
  },

  onPvpHudUpdate(snap) {
    renderPvpBar(snap);
  },

  onPvpAttackSent(atk) {
    pvpClient.queueAttack(atk);
  },

  onPvpLocalGameOver(snap) {
    pvpClient
      .sendFinalState({ score: snap.myScore, maxCombo: snap.myCombo, alive: false, board64: game.getBoard64() })
      .then((res) => {
        if (res && res.ok) game.syncPvpFromServer(res);
      });
  },

  async onPvpFinished(summary) {
    pvpClient.stopPolling();
    const myNick = leaderboard.nickname || '플레이어';

    if (summary.type === 'pvp_challenge' && summary.isCreator) {
      // 내가 만든 도전장 판 완료 -> 서버에 도전장 생성 & 공유 링크 발급!
      pvpResultBadge.textContent = '⚔️ 도전장 완성!';
      pvpResultTitle.textContent = '친구에게 도전장을 보내세요!';
      pvpResultSub.textContent = '친구가 링크를 열면 나와 똑같은 블록 순서로 대결합니다';
      pvpResMyName.textContent = myNick;
      pvpResMyScore.textContent = summary.myScore.toLocaleString();
      pvpResMyMeta.textContent = `🔥 x${summary.myCombo} · ${summary.linesCleared}줄`;
      pvpResOppName.textContent = '도전자 대기';
      pvpResOppScore.textContent = '?';
      pvpResOppMeta.textContent = '링크로 초대';
      btnPvpResultShare.textContent = '📤 친구에게 도전장 링크 보내기';
      applyResultBgmTag(pvpResultBgmTag, summary.myScore >= 300 ? 'victory' : 'chill');
      pvpResultModal.classList.remove('hidden');

      try {
        const created = await pvpClient.createChallenge({
          name: myNick,
          score: summary.myScore,
          maxCombo: summary.myCombo,
          linesCleared: summary.linesCleared,
          seed: summary.seed,
          duration: summary.duration,
        });
        const url = pvpClient.buildChallengeUrl(created.id);
        pvpResultSub.textContent = `도전장 코드: ${created.id} (링크 복사 후 카톡 전송!)`;
        lastPvpShareText = [
          `⚔️ POP BEAT! (팝비트) 1:1 동일 시드 도전장!`,
          `👤 ${myNick} 기록: ${summary.myScore.toLocaleString()}점 (🔥콤보 x${summary.myCombo})`,
          `똑같은 블록 순서로 나 이길 수 있어? 👇`,
          url,
        ].join('\n');
      } catch (err) {
        pvpResultSub.textContent = err.message || '서버 연결 실패 (로컬 기록 저장됨)';
        lastPvpShareText = `⚔️ POP BEAT! 도전장: ${myNick} ${summary.myScore.toLocaleString()}점 (🔥x${summary.myCombo})`;
      }
      return;
    }

    // 실시간 방 대결 또는 도전장 승부 결과
    if (summary.type === 'pvp_challenge' && summary.challengeId) {
      pvpClient.submitChallengeResult(summary.challengeId, {
        name: myNick,
        score: summary.myScore,
        maxCombo: summary.myCombo,
      });
    }

    const win = summary.outcome === 'win';
    const draw = summary.outcome === 'draw';
    game.profile.recordPvpResult(summary.outcome, Boolean(summary.isBot), summary.myScore, summary.myCombo);
    pvpResultBadge.textContent = win ? '🏆 VICTORY!' : draw ? '🤝 DRAW!' : '😢 DEFEAT';
    pvpResultTitle.textContent = win ? '대결 승리!' : draw ? '아쉬운 무승부!' : '아쉽게 패배!';
    pvpResultSub.textContent =
      summary.type === 'pvp_live'
        ? `${summary.isBot ? '🤖 AI 봇 대결 · ' : ''}내가 보낸 얼음 공격: 💥 ${summary.myAttacks || 0}회`
        : `${summary.oppName}님의 동일 시드 도전장 결과`;

    pvpResMyName.textContent = myNick;
    pvpResMyScore.textContent = summary.myScore.toLocaleString();
    pvpResMyMeta.textContent = `🔥 x${summary.myCombo}${summary.type === 'pvp_live' ? ` · 💥${summary.myAttacks || 0}` : ''}`;

    pvpResOppName.textContent = summary.oppName || '상대';
    pvpResOppScore.textContent = Number(summary.oppScore || 0).toLocaleString();
    pvpResOppMeta.textContent =
      summary.type === 'pvp_live'
        ? `🔥 x${summary.oppCombo || 0} · 💥${summary.oppAttacks || 0}`
        : '목표 점수';

    btnPvpResultShare.textContent = '📤 승부 결과 공유하기';
    const resultWord = win ? '승리 🏆' : draw ? '무승부 🤝' : '패배 😢';
    lastPvpShareText = [
      `⚔️ POP BEAT! (팝비트) 1:1 대결 ${resultWord}`,
      `${myNick} ${summary.myScore.toLocaleString()}점 vs ${summary.oppName || '상대'} ${Number(summary.oppScore || 0).toLocaleString()}점`,
      `🔥 내 최대 콤보: x${summary.myCombo}`,
      location.protocol.startsWith('http') ? location.origin + location.pathname : '',
    ]
      .filter(Boolean)
      .join('\n');

    const pvpOutcome = win
      ? 'victory'
      : !draw && (Number(summary.oppScore || 0) >= Number(summary.myScore || 0) * 1.35 || Number(summary.myScore || 0) < 120)
        ? 'tease'
        : 'close';
    applyResultBgmTag(pvpResultBgmTag, pvpOutcome);
    pvpResultModal.classList.remove('hidden');
  },

  onTimeUpdate(timeLeft, started, baseSec) {
    renderTimeBar(timeLeft, started, baseSec);
  },

  onTimeBonus(sec) {
    if (!timeBonusTag) return;
    timeBonusTag.textContent = `+${sec}초!`;
    timeBonusTag.classList.remove('hidden');
    clearTimeout(timeBonusTimer);
    timeBonusTimer = setTimeout(() => timeBonusTag.classList.add('hidden'), 1100);
  },

  onNewBest() {
    if (!bestBox) return;
    bestBox.classList.remove('new-best-pop');
    void bestBox.offsetWidth;
    bestBox.classList.add('new-best-pop');
    setTimeout(() => bestBox.classList.remove('new-best-pop'), 900);
  },

  onComboRecord(newCombo) {
    showToast(`👑 최대 콤보 신기록 달성! x${newCombo}`, 2800);
  },

  onDailyStamped(streak) {
    showToast(`📅 오늘의 일일 스탬프 획득! 🔥 ${streak}일 연속`, 3200);
  },

  onAchievementsUnlocked(list) {
    const first = list[0];
    if (!first) return;
    const rewardPart = first.reward ? ` · ${first.reward.label}!` : '';
    showToast(`🏅 업적 달성: ${first.icon} ${first.name}${rewardPart}`, 3400);
    audio.playItemGain();
  },

  onMissionsCompleted(list) {
    const first = list[0];
    if (!first) return;
    showToast(`🎯 데일리 미션 달성: ${first.icon} ${first.title}! (메뉴에서 보상 받기)`, 3400);
    audio.playItemGain();
    updateMenuSummary();
  },

  onTutorialCompleted() {
    showToast('👏 완벽해요! 줄을 채워 콤보를 터뜨리세요 (🏠 메뉴에서 5가지 모드!)', 3400);
  },

  onRelicChoices(choices, clearedRound) {
    relicRoundClearTag.textContent = `🎉 ROUND ${clearedRound} CLEAR!`;
    relicChoiceList.innerHTML = '';
    for (const relic of choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `relic-choice-btn rarity-${relic.rarity}`;
      btn.dataset.relic = relic.id;
      btn.innerHTML = `
        <span class="relic-choice-ico">${relic.icon}</span>
        <div class="relic-choice-meta">
          <div class="relic-choice-top">
            <span class="relic-choice-name">${relic.name}</span>
            <span class="relic-rarity-badge">${relic.rarity}</span>
          </div>
          <div class="relic-choice-desc">${relic.desc}</div>
        </div>
      `;
      btn.addEventListener('click', () => {
        audio.unlock();
        game.chooseRelic(relic.id);
        // 다음 라운드가 보스(R3, R6...)면 스릴러/공포 BGM으로 자동 전환!
        if (game.bossMod) {
          rotateBgmForMode('roguelike', true);
        }
      });
      relicChoiceList.appendChild(btn);
    }
    relicModal.classList.remove('hidden');
  },

  onSoundChanged() {
    updateSoundIcon();
  },

  onGameOver(stats) {
    finalScoreEl.textContent = stats.score.toLocaleString();
    finalBestEl.textContent = stats.bestScore.toLocaleString();
    finalLinesEl.textContent = String(stats.linesCleared);
    finalComboEl.textContent = `x${stats.maxCombo}`;
    if (gameOverSub) {
      if (stats.mode === 'timeattack') {
        gameOverSub.textContent = stats.timeUp
          ? `⏱️ TIME UP! 총 ${stats.timeElapsed || 60}초 동안 플레이했습니다`
          : '더 이상 놓을 수 있는 공간이 없습니다';
      } else if (stats.mode === 'daily') {
        gameOverSub.textContent = stats.dailyCleared
          ? `📅 ${stats.dailyDate} 일일 챌린지 완주! 스탬프 획득 완료`
          : `📅 ${stats.dailyDate} 목표 ${(stats.dailyTarget || 500).toLocaleString()}점에 조금 아쉽네요!`;
      } else {
        gameOverSub.textContent = stats.movesOut
          ? `ROUND ${stats.round} 제한 배치 수를 모두 소진했습니다`
          : '더 이상 놓을 수 있는 공간이 없습니다';
      }
    }
    newBestTag.classList.toggle('hidden', !stats.beatBest || stats.score === 0);
    btnModalUndo.classList.toggle('hidden', !stats.canUndo);
    btnModalRescue.classList.toggle('hidden', !stats.hasItems);
    gameOverRankNote.classList.add('hidden');
    if (gameOverPeekBar) gameOverPeekBar.classList.add('hidden');
    if (!inMenu) {
      game.profile.recordGameFinished(stats.score, stats.maxCombo);
      const outcome = pickGameOverOutcome(stats);
      applyResultBgmTag(gameOverBgmTag, outcome);
      gameOverModal.classList.remove('hidden');
    }

    // 점수 또는 콤보 기록이 있으면 자동 순위 등록
    if (!inMenu && (stats.score > 0 || stats.maxCombo > 0)) {
      pendingSubmitPromise = leaderboard
        .submitScore({
          name: leaderboard.nickname || '플레이어',
          mode: stats.mode,
          dailyDate: stats.dailyDate,
          score: stats.score,
          maxCombo: stats.maxCombo,
          linesCleared: stats.linesCleared,
          round: stats.round,
          relics: stats.relics,
        })
        .then((res) => {
          lastSubmittedRanks = { scoreRank: res.scoreRank, comboRank: res.comboRank };
          if (res.rankings) {
            game.setComboRecordToBeat(res.rankings.topCombo);
          }
          const parts = [];
          const mName =
            stats.mode === 'roguelike'
              ? '로그라이크'
              : stats.mode === 'daily'
                ? '일일'
                : stats.mode === 'timeattack'
                  ? '타임어택'
                  : '클래식';
          if (res.scoreRank) parts.push(`🏆 ${mName} #${res.scoreRank}위`);
          if (res.comboRank === 1 && stats.maxCombo > 0) parts.push('🔥 콤보 킹 1위!');
          else if (res.comboRank && stats.maxCombo > 0) parts.push(`🔥 콤보 #${res.comboRank}위`);
          if (parts.length > 0) {
            gameOverRankNote.textContent = parts.join(' · ');
            gameOverRankNote.classList.remove('hidden');
          }
        })
        .catch(() => {})
        .finally(() => {
          pendingSubmitPromise = null;
        });
    }
  },

  onCloseModals() {
    gameOverModal.classList.add('hidden');
    if (gameOverPeekBar) gameOverPeekBar.classList.add('hidden');
    confirmModal.classList.add('hidden');
    relicModal.classList.add('hidden');
    pvpResultModal.classList.add('hidden');
  },
});

// ========================
// 🎬 인트로 스플래시, 🏠 메인 메뉴 & 👀 게임 오버 보드 확인
// ========================
function readSavedSummary(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function renderTimeBar(timeLeft, started, baseSec = 60) {
  if (!timeBar) return;
  const clamped = Math.max(0, Number(timeLeft) || 0);
  timeLeftText.textContent = `${clamped.toFixed(1)}s`;
  const pct = Math.min(100, Math.max(0, (clamped / baseSec) * 100));
  timeProgressFill.style.width = `${pct}%`;
  timeStatusHint.textContent = started ? (clamped <= 10 ? '서두르세요!' : '줄 클리어 시 시간 연장!') : '블록을 들면 시작!';
  timeBar.classList.toggle('urgent', started && clamped <= 10 && clamped > 0);
}

function updateMenuSummary() {
  const cSave = readSavedSummary('block_pop_save_v1');
  const rSave = readSavedSummary('block_pop_rogue_v1');
  const tSave = readSavedSummary('block_pop_timeattack_v1');
  const topBest = Math.max(game.bestScore || 0, cSave?.bestScore || 0, rSave?.bestScore || 0, tSave?.bestScore || 0);
  const topCombo = Math.max(game.bestCombo || 0, game.comboRecordToBeat || 0);
  const ach = game.achievements.getSummary();
  const mis = game.missions.getSummary();

  if (menuBestScore) menuBestScore.textContent = topBest.toLocaleString();
  if (menuBestCombo) menuBestCombo.textContent = `x${topCombo}`;
  if (menuAchieveStat) menuAchieveStat.textContent = `${ach.unlockedCount}/${ach.totalCount}`;
  if (menuMissionStat) menuMissionStat.textContent = `${mis.completedCount}/${mis.totalCount}`;
  if (menuMissionDot) menuMissionDot.classList.toggle('hidden', mis.claimableCount <= 0);

  if (menuClassicTag) {
    menuClassicTag.textContent = cSave && cSave.score > 0 && !cSave.isGameOver ? `${cSave.score.toLocaleString()}점 이어하기` : 'PLAY';
  }
  if (menuRogueTag) {
    menuRogueTag.textContent = rSave && rSave.score > 0 && !rSave.isGameOver ? `R${rSave.round || 1} 이어하기` : '유물 3택1';
  }
  if (menuTimeTag) {
    menuTimeTag.textContent = tSave && tSave.bestScore > 0 ? `최고 ${tSave.bestScore.toLocaleString()}점` : '60초 + 연장';
  }
  const todayCleared = game.dailyCalendar.isCleared();
  const streak = game.dailyCalendar.getCurrentStreak();
  if (menuDailyTag) {
    menuDailyTag.textContent = todayCleared ? '✅ 오늘 완료' : '도전 가능';
  }
  if (menuDailyDesc) {
    menuDailyDesc.textContent = streak > 0
      ? `🔥 ${streak}일 연속 출석 중 · 매일 동일한 퍼즐 도전`
      : '매일 동일한 퍼즐 · 출석 스탬프 획득';
  }
}

function pickGameOverOutcome(stats) {
  const score = Number(stats?.score) || 0;
  const prevBest = Number(stats?.prevBest) || 0;
  if ((stats?.beatBest && score > 0) || stats?.dailyCleared) {
    return 'victory';
  }
  if (score < 120 || (prevBest >= 240 && score < prevBest * 0.45)) {
    return 'tease';
  }
  if (prevBest >= 150 && score >= prevBest * 0.78) {
    return 'close';
  }
  return 'chill';
}

function applyResultBgmTag(el, outcome) {
  const meta = bgm.enterResultTheme(outcome);
  if (!el || !meta) return;
  el.className = `result-bgm-tag mood-${outcome}`;
  el.textContent = `🎵 ${meta.icon} ${meta.name} · ${meta.msg}`;
  el.classList.remove('hidden');
  renderAudioUI();
}

function rotateBgmForMode(mode, isBoss = false, silent = false) {
  const prevId = bgm.activeTrackId;
  const meta = bgm.enterGameMode(mode, isBoss);
  if (bgm.enabled && bgm.mode === 'random' && meta && meta.id !== prevId && !silent) {
    showToast(`🎵 BGM: ${meta.icon} ${meta.name} (${meta.mood})`, 2000);
  }
  renderAudioUI();
}

function openMainMenu() {
  inMenu = true;
  gameOverModal.classList.add('hidden');
  if (gameOverPeekBar) gameOverPeekBar.classList.add('hidden');
  bgm.enterMenuTheme();
  updateMenuSummary();
  updateMenuBgmPill();
  menuOverlay.classList.remove('hidden');
}

function enterGameMode(mode) {
  audio.unlock();
  bgm.unlockAndMaybeStart();
  inMenu = false;
  menuOverlay.classList.add('hidden');
  if (game.mode !== mode) {
    game.switchMode(mode);
  }
  if (game.isGameOver) {
    game.newGame(true);
  } else {
    audio.playPickup();
  }
  rotateBgmForMode(mode, Boolean(game.bossMod));
  requestAnimationFrame(() => renderer.resize());
}

function isFirstTimeVisitor() {
  if (game.tutorialDone) return false;
  try {
    const params = new URLSearchParams(location.search);
    if (params.get('room') || params.get('challenge')) return false;
  } catch (_) {}
  const cSave = readSavedSummary('block_pop_save_v1');
  const rSave = readSavedSummary('block_pop_rogue_v1');
  const tSave = readSavedSummary('block_pop_timeattack_v1');
  const anyProgress =
    game.score > 0 ||
    game.bestScore > 0 ||
    (cSave && (cSave.score > 0 || cSave.bestScore > 0)) ||
    (rSave && (rSave.score > 0 || rSave.bestScore > 0)) ||
    (tSave && (tSave.score > 0 || tSave.bestScore > 0));
  return !anyProgress;
}

// 인트로 전환:
// - 최초 방문자라면 인트로 직후 1수 드래그 튜토리얼로 자동 진입!
// - 기존 방문자라면 메인 메뉴(모드 선택 화면)로 진입!
let introFinished = false;
function finishIntro(fromUserTap = false, skipAutoTutorial = false) {
  if (introFinished) return;
  introFinished = true;
  if (fromUserTap) {
    audio.unlock();
    bgm.enterMenuTheme();
    bgm.unlockAndMaybeStart();
    audio.playPickup();
  }
  updateMenuSummary();
  updateMenuBgmPill();

  if (introOverlay) {
    introOverlay.classList.add('fade-out');
    setTimeout(() => introOverlay.classList.add('hidden'), 380);
  }

  if (!skipAutoTutorial && isFirstTimeVisitor()) {
    game.resetTutorial();
    enterGameMode('classic');
    showToast('🎉 환영해요! 첫 블록을 보드로 드래그해 보세요!', 3200);
    return;
  }

  menuOverlay.classList.remove('hidden');
}

if (introOverlay) {
  const onIntroTap = (e) => {
    e.stopPropagation();
    finishIntro(true);
  };
  introOverlay.addEventListener('click', onIntroTap);
  if (introStartBtn) introStartBtn.addEventListener('click', onIntroTap);

  // 350ms 후 오디오 자동재생 성공 여부 확인:
  // 이미 음악이 나오고 있으면(또는 BGM OFF 설정이면) 1.4초 뒤 자동 전환, 아니면 터치 대기!
  setTimeout(() => {
    if (introFinished) return;
    if (!bgm.enabled || bgm.isAudible()) {
      if (introStartBtn) introStartBtn.textContent = '▶ 바로 시작하기';
      if (introTapHint) introTapHint.textContent = '🎵 경쾌한 메인 BGM 재생 중...';
      setTimeout(() => finishIntro(false), 1250);
    }
  }, 350);
} else {
  openMainMenu();
}

btnHome.addEventListener('click', () => {
  audio.unlock();
  audio.playPickup();
  pvpClient.leaveRoom();
  if (game.isPvpMode()) game.switchMode('classic');
  openMainMenu();
});

btnMenuClassic.addEventListener('click', () => enterGameMode('classic'));
btnMenuRogue.addEventListener('click', () => enterGameMode('roguelike'));
btnMenuDaily.addEventListener('click', () => enterGameMode('daily'));
btnMenuTime.addEventListener('click', () => enterGameMode('timeattack'));
btnMenuPvp.addEventListener('click', () => openPvpModal('bot'));
if (btnMenuMissions) btnMenuMissions.addEventListener('click', openMissionModal);

// ========================
// ⚔️ 유저 1:1 대결 (실시간 방 + 링크 도전장) UI
// ========================
function renderPvpBar(snap) {
  if (!pvpBar || !snap) return;
  pvpMyName.textContent = leaderboard.nickname || '나';
  pvpMyScore.textContent = Number(snap.myScore || 0).toLocaleString();
  pvpOppName.textContent = snap.isCreator ? '도전장 생성' : (snap.opponentName || '상대');
  pvpOppScore.textContent = snap.isCreator ? '—' : Number(snap.oppScore || 0).toLocaleString();

  if (snap.type === 'pvp_live' && snap.countdownMs > 0) {
    pvpClockText.textContent = `시작 ${Math.ceil(snap.countdownMs / 1000)}!`;
  } else {
    pvpClockText.textContent = `${Math.max(0, Number(snap.timeLeft || 0)).toFixed(1)}s`;
  }
  pvpAttackBadge.textContent = snap.type === 'pvp_live' ? `💥 ${snap.attacksSent || 0}` : '⚔️ 1:1';

  const mine = Math.max(0, Number(snap.myScore || 0));
  const opp = snap.isCreator ? 0 : Math.max(0, Number(snap.oppScore || 0));
  const total = mine + opp;
  const pct = total === 0 ? 50 : Math.max(8, Math.min(92, Math.round((mine / total) * 100)));
  pvpTugFill.style.width = `${pct}%`;

  // 👀 상대방 실시간 8×8 미니 보드 렌더링 (실시간 방 + AI 봇 대결)
  if (pvpOppMiniWrap && pvpOppCtx && pvpOppCanvas) {
    const showMini = snap.type === 'pvp_live';
    pvpOppMiniWrap.classList.toggle('hidden', !showMini);
    if (showMini && Array.isArray(snap.oppBoard)) {
      const w = pvpOppCanvas.width;
      const h = pvpOppCanvas.height;
      const pad = 4;
      const gap = 2;
      const cell = (w - pad * 2 - gap * 7) / 8;

      pvpOppCtx.clearRect(0, 0, w, h);
      pvpOppCtx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      pvpOppCtx.fillRect(0, 0, w, h);

      let iceCount = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const x = pad + c * (cell + gap);
          const y = pad + r * (cell + gap);
          const val = snap.oppBoard[r]?.[c];
          if (val === null || val === undefined) {
            pvpOppCtx.fillStyle = 'rgba(148, 163, 184, 0.14)';
            pvpOppCtx.fillRect(x, y, cell, cell);
          } else {
            const pal = renderer.getColor(val);
            const iced = Boolean(snap.oppIce?.[r]?.[c]);
            if (iced) iceCount++;
            pvpOppCtx.fillStyle = pal.dark;
            pvpOppCtx.fillRect(x, y, cell, cell);
            pvpOppCtx.fillStyle = pal.base;
            pvpOppCtx.fillRect(x, y, cell, cell * 0.8);
            pvpOppCtx.fillStyle = iced ? 'rgba(224, 242, 254, 0.88)' : pal.light;
            pvpOppCtx.fillRect(x + 1, y + 1, cell - 2, Math.max(2, cell * 0.34));
            if (iced) {
              pvpOppCtx.strokeStyle = '#7dd3fc';
              pvpOppCtx.lineWidth = 1.5;
              pvpOppCtx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
            }
          }
        }
      }

      const now = performance.now();
      const flash = snap.oppFlash && snap.oppFlash.until > now ? snap.oppFlash.type : null;
      pvpOppMiniWrap.classList.toggle('flash-clear', flash === 'clear');
      pvpOppMiniWrap.classList.toggle('flash-hit', flash === 'hit');
      if (pvpOppMiniTag) {
        if (flash === 'hit') {
          pvpOppMiniTag.textContent = '❄️';
          pvpOppMiniTag.classList.remove('hidden');
        } else if (iceCount > 0) {
          pvpOppMiniTag.textContent = `❄️${iceCount}`;
          pvpOppMiniTag.classList.remove('hidden');
        } else {
          pvpOppMiniTag.classList.add('hidden');
        }
      }
    }
  }
}

if (pvpOppMiniWrap) {
  pvpOppMiniWrap.addEventListener('click', () => {
    const opp = game.pvp?.opponentName || '상대';
    showToast(`👀 ${opp}의 실시간 8×8 보드! 2줄+ 클리어 시 얼음이 여기로 꽂혀요 ❄️`, 2600);
  });
}

function setPvpTab(tab) {
  for (const t of pvpTabs) {
    const on = t.dataset.pvpTab === tab;
    t.classList.toggle('active', on);
    t.setAttribute('aria-selected', String(on));
  }
  if (pvpBotPane) pvpBotPane.classList.toggle('hidden', tab !== 'bot');
  pvpLivePane.classList.toggle('hidden', tab !== 'live');
  pvpChallengePane.classList.toggle('hidden', tab !== 'challenge');
}

function openPvpModal(defaultTab = 'bot') {
  audio.unlock();
  audio.playPickup();
  pvpNickInput.value = leaderboard.nickname || '';
  if (pvpRecordSummary) {
    const prof = game.profile.getSummary();
    pvpRecordSummary.textContent = `⚔️ 내 1:1 전적: ${prof.pvpWins}승 ${prof.pvpDraws}무 ${prof.pvpLosses}패 (승률 ${prof.winRate}%)`;
  }
  setPvpTab(defaultTab);
  pvpRoomWaiting.classList.add('hidden');
  pvpRoomIdle.classList.remove('hidden');
  pvpModal.classList.remove('hidden');
}

function startBotPvpMatch(tier) {
  audio.unlock();
  bgm.unlockAndMaybeStart();
  const nick = leaderboard.setNickname(pvpNickInput.value || '플레이어');
  pvpNickInput.value = nick;
  const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  inMenu = false;
  menuOverlay.classList.add('hidden');
  pvpModal.classList.add('hidden');
  game.startPvpMatch({
    type: 'pvp_live',
    seed,
    duration: 60,
    isBot: true,
    botTier: tier,
  });
  rotateBgmForMode('pvp_live', true);
  requestAnimationFrame(() => renderer.resize());
}

for (const bBtn of botTierButtons) {
  bBtn.addEventListener('click', () => startBotPvpMatch(bBtn.dataset.botTier || 'normal'));
}

function renderMissionModal() {
  const mis = game.missions.getSummary();
  const prof = game.profile.getSummary();
  if (missionCountPill) missionCountPill.textContent = `${mis.completedCount} / ${mis.totalCount}`;
  if (profileRankTitle) profileRankTitle.textContent = `${prof.title.icon} ${prof.title.name}`;
  if (profilePvpRate) profilePvpRate.textContent = `⚔️ 1:1 승률 ${prof.winRate}%`;
  if (profGames) profGames.textContent = `${prof.gamesPlayed}판`;
  if (profLines) profLines.textContent = `${prof.totalLinesCleared}줄`;
  if (profPvpRec) profPvpRec.textContent = `${prof.pvpWins}승 ${prof.pvpLosses}패`;
  if (profCombo) profCombo.textContent = `x${Math.max(prof.bestCombo, game.bestCombo || 0)}`;

  if (!missionListEl) return;
  missionListEl.innerHTML = '';
  for (const m of mis.missions) {
    const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
    const row = document.createElement('div');
    row.className = `mission-row${m.claimed ? ' claimed' : m.completed ? ' done' : ''}`;
    row.innerHTML = `
      <span class="mission-ico">${m.icon}</span>
      <div class="mission-body">
        <div class="mission-title">${m.title}</div>
        <div class="mission-meta">
          <span>🎁 ${m.rewardLabel}</span>
          <span>${m.progress} / ${m.target}</span>
        </div>
        <div class="achieve-bar"><div class="achieve-bar-fill" style="width:${pct}%"></div></div>
      </div>
      ${
        m.claimed
          ? '<span class="mission-claimed-tag">✅ 수령</span>'
          : m.completed
            ? `<button class="mission-claim-btn" type="button" data-claim-id="${m.id}">🎁 받기</button>`
            : ''
      }
    `;
    const claimBtn = row.querySelector('.mission-claim-btn');
    if (claimBtn) {
      claimBtn.addEventListener('click', () => {
        audio.unlock();
        const claimed = game.missions.claim(m.id);
        if (!claimed) return;
        const itemMeta = game.grantMissionRewardItem();
        game.profile.recordMissionClaimed();
        showToast(`🎁 미션 보상 획득! ${itemMeta.icon} ${itemMeta.name} +1`, 2600);
        updateMenuSummary();
        renderMissionModal();
      });
    }
    missionListEl.appendChild(row);
  }
}

function openMissionModal() {
  audio.unlock();
  audio.playPickup();
  renderMissionModal();
  if (missionModal) missionModal.classList.remove('hidden');
}

function closeMissionModal() {
  if (missionModal) missionModal.classList.add('hidden');
}

if (btnCloseMission) btnCloseMission.addEventListener('click', closeMissionModal);
if (btnMissionDone) btnMissionDone.addEventListener('click', closeMissionModal);
if (missionModal) {
  missionModal.addEventListener('click', (e) => {
    if (e.target === missionModal) closeMissionModal();
  });
}

function closePvpModal() {
  pvpClient.leaveRoom();
  pvpModal.classList.add('hidden');
}

btnClosePvp.addEventListener('click', closePvpModal);
pvpModal.addEventListener('click', (e) => {
  if (e.target === pvpModal) closePvpModal();
});
for (const tabBtn of pvpTabs) {
  tabBtn.addEventListener('click', () => setPvpTab(tabBtn.dataset.pvpTab));
}

function beginLivePvpSession({ seed, duration, opponentName }) {
  inMenu = false;
  menuOverlay.classList.add('hidden');
  pvpModal.classList.add('hidden');
  game.startPvpMatch({
    type: 'pvp_live',
    seed,
    duration,
    opponentName: opponentName || '상대',
  });
  rotateBgmForMode('pvp_live', true);
  requestAnimationFrame(() => renderer.resize());
  pvpClient.startPolling(
    () => ({ score: game.score, maxCombo: game.maxCombo, alive: !game.isGameOver, board64: game.getBoard64() }),
    (syncData) => game.syncPvpFromServer(syncData)
  );
}

btnCreateRoom.addEventListener('click', async () => {
  audio.unlock();
  const nick = leaderboard.setNickname(pvpNickInput.value || '플레이어');
  pvpNickInput.value = nick;
  try {
    const created = await pvpClient.createRoom(nick, 75);
    pvpRoomCodeText.textContent = created.code;
    pvpRoomIdle.classList.add('hidden');
    pvpRoomWaiting.classList.remove('hidden');
    audio.playItemGain();

    // 상대 입장 대기 폴링
    pvpClient.startPolling(
      () => ({ score: 0, maxCombo: 0, alive: true }),
      (syncData) => {
        if (syncData.status === 'playing' && syncData.opponent) {
          beginLivePvpSession({
            seed: syncData.seed,
            duration: syncData.duration,
            opponentName: syncData.opponent.name,
          });
        }
      }
    );
  } catch (err) {
    showToast(err.message || '방 생성 실패');
  }
});

btnShareRoomInvite.addEventListener('click', async () => {
  if (!pvpClient.roomCode) return;
  const url = pvpClient.buildRoomUrl(pvpClient.roomCode);
  const text = `🔥 POP BEAT! (팝비트) 실시간 1:1 대결 초대!\n방 코드: ${pvpClient.roomCode}\n링크 누르면 바로 대결 시작 👇\n${url}`;
  const msg = await pvpClient.shareTextOrCopy('POP BEAT! 1:1 대결 초대', text);
  if (msg) showToast(msg, 2800);
});

btnCancelRoom.addEventListener('click', () => {
  pvpClient.leaveRoom();
  pvpRoomWaiting.classList.add('hidden');
  pvpRoomIdle.classList.remove('hidden');
});

btnJoinRoom.addEventListener('click', async () => {
  audio.unlock();
  const code = pvpJoinCodeInput.value.trim();
  if (!code) {
    showToast('4자리 방 코드를 입력해 주세요!');
    return;
  }
  const nick = leaderboard.setNickname(pvpNickInput.value || '도전자');
  pvpNickInput.value = nick;
  try {
    const joined = await pvpClient.joinRoom(code, nick);
    audio.playItemGain();
    beginLivePvpSession({
      seed: joined.seed,
      duration: joined.duration,
      opponentName: joined.opponentName,
    });
  } catch (err) {
    showToast(err.message || '방 입장 실패');
  }
});

// 링크 도전장 생성 (60초 동일 시드)
btnStartChallengeCreate.addEventListener('click', () => {
  audio.unlock();
  bgm.unlockAndMaybeStart();
  const nick = leaderboard.setNickname(pvpNickInput.value || '플레이어');
  pvpNickInput.value = nick;
  const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  inMenu = false;
  menuOverlay.classList.add('hidden');
  pvpModal.classList.add('hidden');
  game.startPvpMatch({
    type: 'pvp_challenge',
    seed,
    duration: 60,
    opponentName: '도전자',
    targetScore: 0,
    isCreator: true,
  });
  rotateBgmForMode('pvp_challenge', false);
  requestAnimationFrame(() => renderer.resize());
});

async function lookupChallengeByCode(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) {
    showToast('도전장 코드를 입력해 주세요!');
    return;
  }
  try {
    const ch = await pvpClient.getChallenge(code);
    loadedChallenge = ch;
    pvpChallengeInfo.innerHTML = `
      ⚔️ <strong>${ch.creatorName}</strong>님의 동일 시드 도전장 (${ch.id})<br/>
      🎯 목표 점수: <strong>${Number(ch.creatorScore || 0).toLocaleString()}점</strong> · 🔥 콤보 x${ch.creatorMaxCombo || 0} (${ch.duration}초)
    `;
    pvpChallengePreview.classList.remove('hidden');
    audio.playPickup();
  } catch (err) {
    pvpChallengePreview.classList.add('hidden');
    showToast(err.message || '도전장을 찾을 수 없습니다.');
  }
}

btnJoinChallenge.addEventListener('click', () => lookupChallengeByCode(pvpChallengeCodeInput.value));

btnAcceptChallenge.addEventListener('click', () => {
  if (!loadedChallenge) return;
  audio.unlock();
  bgm.unlockAndMaybeStart();
  const nick = leaderboard.setNickname(pvpNickInput.value || '도전자');
  pvpNickInput.value = nick;
  inMenu = false;
  menuOverlay.classList.add('hidden');
  pvpModal.classList.add('hidden');
  game.startPvpMatch({
    type: 'pvp_challenge',
    seed: loadedChallenge.seed,
    duration: loadedChallenge.duration || 60,
    opponentName: loadedChallenge.creatorName,
    targetScore: loadedChallenge.creatorScore || 0,
    challengeId: loadedChallenge.id,
    isCreator: false,
  });
  rotateBgmForMode('pvp_challenge', false);
  requestAnimationFrame(() => renderer.resize());
});

btnPvpResultShare.addEventListener('click', async () => {
  if (!lastPvpShareText) return;
  const msg = await pvpClient.shareTextOrCopy('POP BEAT! 1:1 대결', lastPvpShareText);
  if (msg) showToast(msg, 2800);
});

btnPvpRematch.addEventListener('click', () => {
  pvpResultModal.classList.add('hidden');
  pvpClient.leaveRoom();
  openPvpModal(game.pvp && game.pvp.isBot ? 'bot' : game.mode === 'pvp_challenge' ? 'challenge' : 'live');
});

btnPvpHome.addEventListener('click', () => {
  pvpResultModal.classList.add('hidden');
  pvpClient.leaveRoom();
  game.switchMode('classic');
  openMainMenu();
});

// URL 쿼리(?room=4821 또는 ?challenge=XXXXXX)로 들어오면 즉시 대결 모달 오픈!
(() => {
  try {
    const params = new URLSearchParams(location.search);
    const roomParam = params.get('room');
    const challengeParam = params.get('challenge');
    if (roomParam) {
      finishIntro(false, true);
      openPvpModal('live');
      pvpJoinCodeInput.value = roomParam;
      showToast(`🔥 방 코드 ${roomParam} 초대장! '입장'을 눌러 시작하세요`, 3600);
    } else if (challengeParam) {
      finishIntro(false, true);
      openPvpModal('challenge');
      pvpChallengeCodeInput.value = challengeParam.toUpperCase();
      lookupChallengeByCode(challengeParam);
    }
  } catch (_) {}
})();
btnMenuSkin.addEventListener('click', openSkinModal);
btnMenuRank.addEventListener('click', openRankModal);
btnMenuAchieve.addEventListener('click', openAchieveModal);
btnMenuCalendar.addEventListener('click', openCalendarModal);
btnMenuHelp.addEventListener('click', openHelpModal);
if (menuBrandLogo) {
  menuBrandLogo.addEventListener('click', () => {
    audio.unlock();
    bgm.unlockAndMaybeStart();
    audio.playPickup();
    menuBrandLogo.classList.remove('super-pop');
    void menuBrandLogo.offsetWidth;
    menuBrandLogo.classList.add('super-pop');
  });
}
btnMenuSound.addEventListener('click', () => {
  audio.unlock();
  bgm.unlockAndMaybeStart();
  openAudioModal();
});
if (btnMenuBgmPill) {
  btnMenuBgmPill.addEventListener('click', () => {
    audio.unlock();
    if (!bgm.enabled) {
      bgm.setEnabled(true);
      bgm.enterMenuTheme();
      bgm.unlockAndMaybeStart();
      updateSoundIcon();
      showToast('🎵 경쾌한 메인 BGM이 켜졌습니다!', 1800);
      return;
    }
    if (!bgm.isAudible()) {
      bgm.enterMenuTheme();
      bgm.unlockAndMaybeStart();
      updateSoundIcon();
      showToast('🎵 경쾌한 메인 BGM 재생 시작!', 1800);
      return;
    }
    openAudioModal();
  });
}

// 👀 게임 오버 창 닫기 -> 보드 확인 모드 전환
function peekBoardOnGameOver() {
  audio.unlock();
  audio.playPickup();
  gameOverModal.classList.add('hidden');
  if (game.isGameOver && gameOverPeekBar) {
    gameOverPeekBar.classList.remove('hidden');
  }
}

btnCloseGameOver.addEventListener('click', peekBoardOnGameOver);
btnPeekBoard.addEventListener('click', peekBoardOnGameOver);
gameOverModal.addEventListener('click', (e) => {
  if (e.target === gameOverModal) peekBoardOnGameOver();
});

btnPeekResult.addEventListener('click', () => {
  audio.unlock();
  audio.playPickup();
  if (gameOverPeekBar) gameOverPeekBar.classList.add('hidden');
  gameOverModal.classList.remove('hidden');
});

btnPeekRestart.addEventListener('click', () => {
  audio.unlock();
  game.newGame(true);
  rotateBgmForMode(game.mode, Boolean(game.bossMod));
});

// ========================
// 모드 전환, 순위표 & 공유 기능
// ========================
btnModeClassic.addEventListener('click', () => {
  audio.unlock();
  game.switchMode('classic');
  rotateBgmForMode('classic', false);
});

btnModeRogue.addEventListener('click', () => {
  audio.unlock();
  game.switchMode('roguelike');
  rotateBgmForMode('roguelike', Boolean(game.bossMod));
});

btnModeDaily.addEventListener('click', () => {
  audio.unlock();
  game.switchMode('daily');
  rotateBgmForMode('daily', false);
});

btnModeTime.addEventListener('click', () => {
  audio.unlock();
  game.switchMode('timeattack');
  rotateBgmForMode('timeattack', false);
});

// ========================
// 📆 일일 달력 & 🏅 업적 모달
// ========================
function openCalendarModal() {
  audio.unlock();
  audio.playPickup();
  const now = new Date();
  const cal = game.dailyCalendar.getMonthCalendar(now.getFullYear(), now.getMonth());
  calMonthStamps.textContent = `${cal.monthStamps}개`;
  calCurStreak.textContent = `🔥 ${cal.currentStreak}일`;
  calBestStreak.textContent = `${cal.bestStreak}일`;
  calMonthLabel.textContent = `${cal.year}년 ${cal.month}월`;

  calGrid.innerHTML = '';
  for (const cell of cal.cells) {
    const div = document.createElement('div');
    if (!cell) {
      div.className = 'cal-cell empty';
    } else {
      div.className = `cal-cell${cell.isToday ? ' today' : ''}${cell.stamp ? ' stamped' : ''}`;
      div.innerHTML = `<span>${cell.day}</span>${cell.stamp ? '<span class="cal-star">⭐</span>' : ''}`;
      if (cell.stamp) {
        div.title = `${cell.key}: ${cell.stamp.bestScore.toLocaleString()}점 (🔥x${cell.stamp.maxCombo})`;
      }
    }
    calGrid.appendChild(div);
  }
  calendarModal.classList.remove('hidden');
}

function closeCalendarModal() {
  calendarModal.classList.add('hidden');
}

btnOpenCalendar.addEventListener('click', openCalendarModal);
btnCloseCalendar.addEventListener('click', closeCalendarModal);
btnCalendarDone.addEventListener('click', closeCalendarModal);
calendarModal.addEventListener('click', (e) => {
  if (e.target === calendarModal) closeCalendarModal();
});

function openAchieveModal() {
  audio.unlock();
  audio.playPickup();
  const summary = game.achievements.getSummary();
  achieveCountPill.textContent = `${summary.unlockedCount} / ${summary.totalCount}`;
  const items = game.achievements.getListWithProgress();
  achieveListEl.innerHTML = '';

  for (const a of items) {
    const pct = Math.min(100, Math.round((a.current / a.goal) * 100));
    const row = document.createElement('div');
    row.className = `achieve-row${a.unlocked ? ' unlocked' : ''}`;
    row.innerHTML = `
      <span class="achieve-ico">${a.icon}</span>
      <div class="achieve-info">
        <div class="achieve-top">
          <span class="achieve-name">${a.name}</span>
          <span class="achieve-prog-txt">${a.unlocked ? '✓ 달성' : `${a.current}/${a.goal}`}</span>
        </div>
        <div class="achieve-desc">${a.desc}</div>
        ${a.reward ? `<div class="achieve-reward-tag">${a.unlocked ? '🔓 ' : '🔒 '}${a.reward.label}</div>` : ''}
        <div class="achieve-bar"><div class="achieve-bar-fill" style="width:${pct}%"></div></div>
      </div>
    `;
    achieveListEl.appendChild(row);
  }
  achieveModal.classList.remove('hidden');
}

function closeAchieveModal() {
  achieveModal.classList.add('hidden');
}

btnAchieve.addEventListener('click', openAchieveModal);
btnCloseAchieve.addEventListener('click', closeAchieveModal);
btnAchieveDone.addEventListener('click', closeAchieveModal);
achieveModal.addEventListener('click', (e) => {
  if (e.target === achieveModal) closeAchieveModal();
});

let activeRankTab = 'classic';

function renderRankList() {
  const data = leaderboard.rankings;
  rankStatusPill.textContent = leaderboard.online ? 'LIVE 서버' : '로컬 저장';
  rankStatusPill.classList.toggle('local', !leaderboard.online);

  if (data.topCombo > 0) {
    comboKingText.textContent = `${data.topComboName || '플레이어'} · x${data.topCombo}`;
  } else {
    comboKingText.textContent = '기록 없음 — 첫 도전자 되어보세요!';
  }

  const list = (data[activeRankTab] || []).slice(0, 10);
  rankListEl.innerHTML = '';

  const formatSub = (entry) => {
    const relicStr = (entry.relics || []).map((id) => RELIC_MAP[id]?.icon || '').join('');
    if (activeRankTab === 'combo') {
      const m =
        entry.mode === 'roguelike'
          ? `⚔️ R${entry.round || 1}`
          : entry.mode === 'daily'
            ? `📅 ${entry.dailyDate || '일일'}`
            : entry.mode === 'timeattack'
              ? '⏱️ 타임어택'
              : '🧩 클래식';
      return `${m} · ${Number(entry.score || 0).toLocaleString()}점`;
    }
    if (entry.mode === 'roguelike') return `R${entry.round || 1} · 🔥x${entry.maxCombo || 0} ${relicStr}`;
    if (entry.mode === 'daily') return `📅 ${entry.dailyDate || '오늘'} · 🔥x${entry.maxCombo || 0}`;
    if (entry.mode === 'timeattack') return `⏱️ 60s · 🔥x${entry.maxCombo || 0} · ${entry.linesCleared || 0}줄`;
    return `🔥최대 콤보 x${entry.maxCombo || 0} · ${entry.linesCleared || 0}줄`;
  };

  // 👑 1위 챔피언 대형 카드
  const champ = list[0];
  const champCard = document.createElement('div');
  champCard.className = 'rank-champ';
  if (champ) {
    const mainVal =
      activeRankTab === 'combo'
        ? `x${champ.maxCombo || 0}`
        : `${Number(champ.score || 0).toLocaleString()}`;
    const champTag = activeRankTab === 'combo' ? '🔥 COMBO KING #1' : '👑 #1 CHAMPION';
    champCard.innerHTML = `
      <span class="rank-champ-crown">👑</span>
      <div class="rank-champ-info">
        <span class="rank-champ-tag">${champTag}</span>
        <div class="rank-champ-name"></div>
        <div class="rank-champ-sub">${formatSub(champ)}</div>
      </div>
      <span class="rank-champ-val${activeRankTab === 'combo' ? ' combo-val' : ''}">${mainVal}</span>
    `;
    champCard.querySelector('.rank-champ-name').textContent = champ.name || '플레이어';
  } else {
    champCard.innerHTML = `
      <span class="rank-champ-crown">👑</span>
      <div class="rank-champ-info">
        <span class="rank-champ-tag">#1 CHAMPION 대기 중</span>
        <div class="rank-champ-name">첫 1위 주인공이 되어보세요!</div>
        <div class="rank-champ-sub">기록 등록으로 1위 왕좌 차지</div>
      </div>
      <span class="rank-champ-val">—</span>
    `;
  }
  rankListEl.appendChild(champCard);

  // 2위 ~ 10위 리스트 (빈 자리는 도전자 슬롯으로 10위까지 표시해 경쟁심 자극!)
  for (let rank = 2; rank <= 10; rank++) {
    const entry = list[rank - 1];
    const row = document.createElement('div');
    const rankBadge = rank === 2 ? '🥈' : rank === 3 ? '🥉' : `${rank}`;

    if (entry) {
      row.className = `rank-row${rank === 2 ? ' top2' : rank === 3 ? ' top3' : ''}`;
      const mainVal =
        activeRankTab === 'combo'
          ? `x${entry.maxCombo || 0}`
          : `${Number(entry.score || 0).toLocaleString()}`;
      row.innerHTML = `
        <span class="rank-num">${rankBadge}</span>
        <div class="rank-user">
          <div class="rank-name"></div>
          <div class="rank-sub">${formatSub(entry)}</div>
        </div>
        <span class="rank-val${activeRankTab === 'combo' ? ' combo-val' : ''}">${mainVal}</span>
      `;
      row.querySelector('.rank-name').textContent = entry.name || '플레이어';
    } else {
      row.className = 'rank-row empty-slot';
      row.innerHTML = `
        <span class="rank-num">${rankBadge}</span>
        <div class="rank-user">
          <div class="rank-name">빈 자리 · 도전자 대기 중</div>
        </div>
        <span class="rank-val">—</span>
      `;
    }
    rankListEl.appendChild(row);
  }
}

async function openRankModal() {
  audio.unlock();
  audio.playPickup();
  nicknameInput.value = leaderboard.nickname || '';
  activeRankTab =
    game.mode === 'roguelike'
      ? 'roguelike'
      : game.mode === 'daily'
        ? 'daily'
        : game.mode === 'timeattack'
          ? 'timeattack'
          : 'classic';
  for (const t of rankTabs) {
    const on = t.dataset.rankTab === activeRankTab;
    t.classList.toggle('active', on);
    t.setAttribute('aria-selected', String(on));
  }
  rankModal.classList.remove('hidden');
  renderRankList();
  const data = await leaderboard.fetchRankings();
  if (data) {
    game.setComboRecordToBeat(data.topCombo);
    renderRankList();
  }
}

function closeRankModal() {
  rankModal.classList.add('hidden');
}

btnRank.addEventListener('click', openRankModal);
btnCloseRank.addEventListener('click', closeRankModal);
btnRankDone.addEventListener('click', closeRankModal);
rankModal.addEventListener('click', (e) => {
  if (e.target === rankModal) closeRankModal();
});

for (const tabBtn of rankTabs) {
  tabBtn.addEventListener('click', () => {
    activeRankTab = tabBtn.dataset.rankTab;
    for (const t of rankTabs) {
      const on = t === tabBtn;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', String(on));
    }
    renderRankList();
  });
}

btnSubmitScore.addEventListener('click', async () => {
  audio.unlock();
  const name = leaderboard.setNickname(nicknameInput.value || '플레이어');
  nicknameInput.value = name;
  const bestToSubmit = Math.max(game.score, game.bestScore);
  const comboToSubmit = Math.max(game.maxCombo, game.bestCombo);
  if (bestToSubmit <= 0 && comboToSubmit <= 0) {
    showToast('먼저 블록을 배치해 점수를 쌓아보세요!');
    return;
  }
  const res = await leaderboard.submitScore({
    name,
    mode: game.mode,
    dailyDate: game.dailyDate,
    score: game.score > 0 ? game.score : game.bestScore,
    maxCombo: game.score > 0 ? game.maxCombo : game.bestCombo,
    linesCleared: game.linesCleared,
    round: game.round,
    relics: game.relics,
  });
  lastSubmittedRanks = { scoreRank: res.scoreRank, comboRank: res.comboRank };
  if (res.rankings) game.setComboRecordToBeat(res.rankings.topCombo);
  renderRankList();
  audio.playItemGain();
  showToast(res.scoreRank ? `🏆 #${res.scoreRank}위로 기록 등록 완료!` : '🏆 기록이 등록되었습니다!');
});

async function triggerShare() {
  audio.unlock();
  audio.playPickup();
  const useScore = game.score > 0 ? game.score : game.bestScore;
  const useCombo = game.score > 0 ? Math.max(game.maxCombo, game.combo) : game.bestCombo;

  // 진행 중인 자동 순위 등록이 있으면 완료 대기 후 최신 서버 순위 반영!
  if (pendingSubmitPromise) {
    try {
      await pendingSubmitPromise;
    } catch (_) {}
  } else {
    await leaderboard.fetchRankings();
  }

  const live = leaderboard.computeLiveRanks(game.mode, useScore, useCombo);
  const res = await shareGameRecord({
    name: leaderboard.nickname || '플레이어',
    mode: game.mode,
    dailyDate: game.dailyDate,
    score: useScore,
    maxCombo: useCombo,
    linesCleared: game.linesCleared,
    round: game.round,
    relics: game.relics,
    online: live.online,
    scoreRank: live.scoreRank || lastSubmittedRanks.scoreRank,
    scoreTotal: live.scoreTotal,
    comboRank: live.comboRank || lastSubmittedRanks.comboRank,
    top1Score: live.top1Score,
    top1Name: live.top1Name,
  });
  if (res && res.message) showToast(res.message, 2800);
}

btnQuickShare.addEventListener('click', triggerShare);
btnModalShare.addEventListener('click', triggerShare);
btnRankShare.addEventListener('click', triggerShare);

// 초기 진입 시 서버 순위 & 최대 콤보 기록 동기화
leaderboard.fetchRankings().then((data) => {
  if (data) game.setComboRecordToBeat(data.topCombo);
});

// ========================
// 스킨 커스터마이징 UI
// ========================
let activeSkinTab = 'preset';

function renderSkinPreview() {
  if (!skinPreviewCanvas) return;
  const resolved = skinManager.getResolved();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = skinPreviewCanvas.clientWidth || 320;
  const h = skinPreviewCanvas.clientHeight || 106;
  skinPreviewCanvas.width = Math.round(w * dpr);
  skinPreviewCanvas.height = Math.round(h * dpr);

  const ctx = skinPreviewCanvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 배경 그라데이션 모사
  const bg = resolved.bg;
  const grad = ctx.createLinearGradient(0, 0, w, h);
  if (bg.id === 'pastel') {
    grad.addColorStop(0, '#fff1f8');
    grad.addColorStop(0.5, '#e8eeff');
    grad.addColorStop(1, '#e6f9f2');
  } else if (bg.id === 'wood') {
    grad.addColorStop(0, '#6b4735');
    grad.addColorStop(1, '#23140d');
  } else if (bg.id === 'cyber') {
    grad.addColorStop(0, '#240747');
    grad.addColorStop(1, '#031525');
  } else if (bg.id === 'sunset') {
    grad.addColorStop(0, '#9a3412');
    grad.addColorStop(0.55, '#581c87');
    grad.addColorStop(1, '#1e1b4b');
  } else if (bg.id === 'ocean') {
    grad.addColorStop(0, '#0f766e');
    grad.addColorStop(1, '#071e36');
  } else if (bg.id === 'aurora') {
    grad.addColorStop(0, '#065f46');
    grad.addColorStop(0.5, '#312e81');
    grad.addColorStop(1, '#581c87');
  } else {
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(1, '#1e1b4b');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 미니 보드 프레임 (7x2 샘플)
  const cols = 7;
  const rows = 2;
  const cell = 28;
  const gap = 4;
  const pad = 8;
  const bw = cols * cell + (cols - 1) * gap + pad * 2;
  const bh = rows * cell + (rows - 1) * gap + pad * 2;
  const bx = (w - bw) / 2;
  const by = Math.max(8, (h - bh) / 2 - 5);

  const board = resolved.board;
  drawRoundedRect(ctx, bx, by, bw, bh, Math.min(14, board.radius));
  ctx.fillStyle = board.frameBg;
  ctx.fill();
  ctx.strokeStyle = board.frameBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 샘플 배치 (0~6 색상 전부 노출)
  const sample = [
    [0, 0, 1, null, 3, 4, 4],
    [null, 2, 1, 5, 3, 6, null],
  ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = bx + pad + c * (cell + gap);
      const cy = by + pad + r * (cell + gap);

      drawRoundedRect(ctx, cx, cy, cell, cell, cell * board.cellRadiusFactor);
      ctx.fillStyle = board.cellBg;
      ctx.fill();
      ctx.strokeStyle = board.cellBorder;
      ctx.lineWidth = 1;
      ctx.stroke();

      const cid = sample[r][c];
      if (cid !== null) {
        drawStyledTile(
          ctx,
          cx,
          cy,
          cell,
          resolved.palette.colors[cid],
          resolved.block.id,
          {}
        );
      }
    }
  }

  skinPreviewLabel.textContent = `${resolved.bg.name} · ${resolved.block.name} · ${resolved.palette.name}`;
}

function makeTileIconCanvas(styleId, colorObj) {
  const c = document.createElement('canvas');
  const size = 34;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = size * dpr;
  c.height = size * dpr;
  c.style.width = `${size}px`;
  c.style.height = `${size}px`;
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawStyledTile(ctx, 2, 2, size - 4, colorObj, styleId, {});
  return c;
}

function renderSkinOptions() {
  skinOptionsGrid.innerHTML = '';
  const cfg = skinManager.config;
  const resolved = skinManager.getResolved();
  const activePreset = skinManager.getActivePresetId();

  if (activeSkinTab === 'preset') {
    for (const preset of PRESETS) {
      const bg = BACKGROUNDS[preset.config.bg];
      const pal = PALETTES[preset.config.palette];
      const isSel = activePreset === preset.id;

      const btn = document.createElement('button');
      btn.className = `skin-option${isSel ? ' selected' : ''}`;
      btn.innerHTML = `
        ${isSel ? '<span class="skin-check">✓</span>' : ''}
        <div class="skin-swatch-box" style="background:${bg.swatch}"></div>
        <div class="skin-opt-row">
          <span class="skin-opt-name">${preset.name}</span>
          <span class="skin-opt-badge">${preset.badge}</span>
        </div>
      `;
      const swatchBox = btn.querySelector('.skin-swatch-box');
      for (let i = 0; i < 3; i++) {
        swatchBox.appendChild(makeTileIconCanvas(preset.config.block, pal.colors[i]));
      }
      btn.addEventListener('click', () => {
        audio.unlock();
        audio.playPickup();
        skinManager.applyPreset(preset.id);
      });
      skinOptionsGrid.appendChild(btn);
    }
  } else if (activeSkinTab === 'bg') {
    for (const bg of Object.values(BACKGROUNDS)) {
      const lockReq = game.achievements.getLockInfo('bg', bg.id);
      const isSel = cfg.bg === bg.id;
      const btn = document.createElement('button');
      btn.className = `skin-option${isSel ? ' selected' : ''}${lockReq ? ' locked' : ''}`;
      btn.innerHTML = `
        ${lockReq ? '<span class="skin-lock-badge">🔒 업적</span>' : isSel ? '<span class="skin-check">✓</span>' : ''}
        <div class="skin-swatch-box" style="background:${bg.swatch}"></div>
        <div class="skin-opt-row">
          <span class="skin-opt-name">${bg.name}</span>
          <span class="skin-opt-badge">${bg.isLight ? 'LIGHT' : 'DARK'}</span>
        </div>
        ${lockReq ? `<span class="skin-opt-desc">${lockReq.desc}</span>` : ''}
      `;
      btn.addEventListener('click', () => {
        audio.unlock();
        if (lockReq) {
          audio.playInvalid();
          showToast(`🔒 해금 조건: ${lockReq.desc}`, 2600);
          return;
        }
        audio.playPickup();
        skinManager.setPart('bg', bg.id);
      });
      skinOptionsGrid.appendChild(btn);
    }
  } else if (activeSkinTab === 'block') {
    for (const block of Object.values(BLOCK_STYLES)) {
      const lockReq = game.achievements.getLockInfo('block', block.id);
      const isSel = cfg.block === block.id;
      const btn = document.createElement('button');
      btn.className = `skin-option${isSel ? ' selected' : ''}${lockReq ? ' locked' : ''}`;
      btn.innerHTML = `
        ${lockReq ? '<span class="skin-lock-badge">🔒 업적</span>' : isSel ? '<span class="skin-check">✓</span>' : ''}
        <div class="skin-swatch-box" style="background:rgba(15,23,42,0.5)"></div>
        <span class="skin-opt-name">${block.name}</span>
        <span class="skin-opt-desc">${lockReq ? lockReq.desc : block.desc}</span>
      `;
      const box = btn.querySelector('.skin-swatch-box');
      box.appendChild(makeTileIconCanvas(block.id, resolved.palette.colors[0]));
      box.appendChild(makeTileIconCanvas(block.id, resolved.palette.colors[2]));
      box.appendChild(makeTileIconCanvas(block.id, resolved.palette.colors[3]));
      btn.addEventListener('click', () => {
        audio.unlock();
        if (lockReq) {
          audio.playInvalid();
          showToast(`🔒 해금 조건: ${lockReq.desc}`, 2600);
          return;
        }
        audio.playPickup();
        skinManager.setPart('block', block.id);
      });
      skinOptionsGrid.appendChild(btn);
    }
  } else if (activeSkinTab === 'palette') {
    for (const pal of Object.values(PALETTES)) {
      const lockReq = game.achievements.getLockInfo('palette', pal.id);
      const isSel = cfg.palette === pal.id;
      const btn = document.createElement('button');
      btn.className = `skin-option${isSel ? ' selected' : ''}${lockReq ? ' locked' : ''}`;
      const dotsHtml = pal.colors
        .map((c) => `<span class="palette-dot" style="background:${c.base}"></span>`)
        .join('');
      btn.innerHTML = `
        ${lockReq ? '<span class="skin-lock-badge">🔒 업적</span>' : isSel ? '<span class="skin-check">✓</span>' : ''}
        <div class="palette-dots">${dotsHtml}</div>
        <span class="skin-opt-name">${pal.name}</span>
        ${lockReq ? `<span class="skin-opt-desc">${lockReq.desc}</span>` : ''}
      `;
      btn.addEventListener('click', () => {
        audio.unlock();
        if (lockReq) {
          audio.playInvalid();
          showToast(`🔒 해금 조건: ${lockReq.desc}`, 2600);
          return;
        }
        audio.playPickup();
        skinManager.setPart('palette', pal.id);
      });
      skinOptionsGrid.appendChild(btn);
    }
  } else if (activeSkinTab === 'board') {
    for (const board of Object.values(BOARD_STYLES)) {
      const lockReq = game.achievements.getLockInfo('board', board.id);
      const isSel = cfg.board === board.id;
      const btn = document.createElement('button');
      btn.className = `skin-option${isSel ? ' selected' : ''}${lockReq ? ' locked' : ''}`;
      const cells = Array.from({ length: 6 })
        .map(
          () =>
            `<span class="board-mini-cell" style="background:${board.cellBg};border:1px solid ${board.cellBorder}"></span>`
        )
        .join('');
      btn.innerHTML = `
        ${lockReq ? '<span class="skin-lock-badge">🔒 업적</span>' : isSel ? '<span class="skin-check">✓</span>' : ''}
        <div class="skin-swatch-box" style="background:rgba(15,23,42,0.3)">
          <div class="board-mini" style="background:${board.frameBg};border:1.5px solid ${board.frameBorder}">
            ${cells}
          </div>
        </div>
        <span class="skin-opt-name">${board.name}</span>
        ${lockReq ? `<span class="skin-opt-desc">${lockReq.desc}</span>` : ''}
      `;
      btn.addEventListener('click', () => {
        audio.unlock();
        if (lockReq) {
          audio.playInvalid();
          showToast(`🔒 해금 조건: ${lockReq.desc}`, 2600);
          return;
        }
        audio.playPickup();
        skinManager.setPart('board', board.id);
      });
      skinOptionsGrid.appendChild(btn);
    }
  }
}

function openSkinModal() {
  audio.unlock();
  audio.playPickup();
  if (toggleFaces) toggleFaces.checked = game.facesEnabled;
  skinModal.classList.remove('hidden');
  requestAnimationFrame(() => {
    renderSkinPreview();
    renderSkinOptions();
  });
}

if (toggleFaces) {
  toggleFaces.checked = game.facesEnabled;
  toggleFaces.addEventListener('change', () => {
    audio.unlock();
    audio.playPickup();
    game.setFacesEnabled(toggleFaces.checked);
  });
}

function closeSkinModal() {
  skinModal.classList.add('hidden');
}

btnSkin.addEventListener('click', openSkinModal);
btnCloseSkin.addEventListener('click', closeSkinModal);
btnSkinDone.addEventListener('click', closeSkinModal);
skinModal.addEventListener('click', (e) => {
  if (e.target === skinModal) closeSkinModal();
});

function openHelpModal() {
  audio.unlock();
  audio.playPickup();
  helpModal.classList.remove('hidden');
}

function closeHelpModal() {
  helpModal.classList.add('hidden');
}

btnHelp.addEventListener('click', openHelpModal);
btnCloseHelp.addEventListener('click', closeHelpModal);
btnHelpDone.addEventListener('click', closeHelpModal);
if (btnReplayTutorial) {
  btnReplayTutorial.addEventListener('click', () => {
    audio.unlock();
    audio.playPickup();
    closeHelpModal();
    game.resetTutorial();
    if (inMenu) {
      enterGameMode('classic');
    }
    showToast('👆 블록을 드래그해서 보드에 놓아보세요!', 2400);
  });
}
helpModal.addEventListener('click', (e) => {
  if (e.target === helpModal) closeHelpModal();
});

for (const tabBtn of skinTabs) {
  tabBtn.addEventListener('click', () => {
    activeSkinTab = tabBtn.dataset.tab;
    for (const t of skinTabs) {
      const active = t === tabBtn;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
    }
    renderSkinOptions();
  });
}

// 초기 리사이즈 및 반응형 처리
const handleResize = () => renderer.resize();
window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', () => setTimeout(handleResize, 120));
handleResize();

// 버튼 이벤트
btnUndo.addEventListener('click', () => {
  audio.unlock();
  game.undo();
});

btnModalUndo.addEventListener('click', () => {
  audio.unlock();
  bgm.exitResultTheme();
  game.undo();
});

btnSound.addEventListener('click', () => {
  audio.unlock();
  bgm.unlockAndMaybeStart();
  openAudioModal();
});

// ========================
// 사운드 & BGM 설정 모달
// ========================
function renderAudioUI() {
  if (!bgmTrackGrid) return;
  toggleSfx.checked = audio.enabled;
  if (toggleVibrate) toggleVibrate.checked = audio.vibrateEnabled;
  toggleBgm.checked = bgm.enabled;
  if (toggleSynesthesia) toggleSynesthesia.checked = audio.synesthesia;
  updateMenuBgmPill();
  const volPct = Math.round(bgm.volume * 100);
  bgmVolumeSlider.value = String(volPct);
  bgmVolumeText.textContent = `${volPct}%`;

  const recommendedId = resolveTrackForSkin(skinManager.config);
  const recTrack = BGM_TRACKS.find((t) => t.id === recommendedId) || BGM_TRACKS[0];
  bgmAutoSub.textContent = `${recTrack.icon} ${recTrack.name}`;
  if (btnBgmRandom) btnBgmRandom.classList.toggle('selected', bgm.mode === 'random');
  btnBgmAuto.classList.toggle('selected', bgm.mode === 'auto');

  bgmTrackGrid.innerHTML = '';
  for (const tr of BGM_TRACKS) {
    const isManualSelected = bgm.mode === tr.id;
    const isCurrentlyPlaying = bgm.enabled && bgm.activeTrackId === tr.id;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `bgm-track-btn${isManualSelected ? ' selected' : ''}`;
    btn.dataset.track = tr.id;
    btn.innerHTML = `
      <div class="bgm-track-head">
        <span class="bgm-track-ico">${tr.icon}</span>
        ${isCurrentlyPlaying ? '<span class="bgm-playing-pill">♪ 재생 중</span>' : `<span class="skin-opt-badge">${tr.mood}</span>`}
      </div>
      <div class="bgm-track-name">${tr.name}</div>
      <div class="bgm-track-desc">${tr.desc}</div>
    `;
    btn.addEventListener('click', () => {
      audio.unlock();
      if (!bgm.enabled) bgm.setEnabled(true);
      bgm.setMode(tr.id);
      audio.playPickup();
      updateSoundIcon();
      renderAudioUI();
    });
    bgmTrackGrid.appendChild(btn);
  }
}

function openAudioModal() {
  renderAudioUI();
  audioModal.classList.remove('hidden');
}

function closeAudioModal() {
  audioModal.classList.add('hidden');
}

btnCloseAudio.addEventListener('click', closeAudioModal);
btnAudioDone.addEventListener('click', closeAudioModal);
audioModal.addEventListener('click', (e) => {
  if (e.target === audioModal) closeAudioModal();
});

toggleSfx.addEventListener('change', () => {
  const next = toggleSfx.checked;
  game.setSoundEnabled(next);
  bgm.savePrefs(next);
  updateSoundIcon();
  if (next) audio.playPickup();
});

if (toggleVibrate) {
  toggleVibrate.addEventListener('change', () => {
    const next = toggleVibrate.checked;
    audio.setVibrateEnabled(next);
    bgm.savePrefs(audio.enabled, audio.synesthesia, next);
    if (next) audio.vibrate(18);
  });
}

toggleBgm.addEventListener('change', () => {
  audio.unlock();
  bgm.setEnabled(toggleBgm.checked);
  updateSoundIcon();
  renderAudioUI();
});

if (toggleSynesthesia) {
  toggleSynesthesia.addEventListener('change', () => {
    audio.unlock();
    audio.setSynesthesia(toggleSynesthesia.checked);
    bgm.savePrefs(audio.enabled, toggleSynesthesia.checked);
    if (toggleSynesthesia.checked) audio.playPickup();
  });
}

bgmVolumeSlider.addEventListener('input', () => {
  const v = Number(bgmVolumeSlider.value) / 100;
  bgmVolumeText.textContent = `${bgmVolumeSlider.value}%`;
  bgm.setVolume(v);
});

if (btnBgmRandom) {
  btnBgmRandom.addEventListener('click', () => {
    audio.unlock();
    if (!bgm.enabled) bgm.setEnabled(true);
    bgm.setMode('random');
    audio.playPickup();
    updateSoundIcon();
    renderAudioUI();
  });
}

if (btnBgmShuffle) {
  btnBgmShuffle.addEventListener('click', () => {
    audio.unlock();
    if (!bgm.enabled) bgm.setEnabled(true);
    const meta = bgm.shuffleNow();
    audio.playPickup();
    updateSoundIcon();
    renderAudioUI();
    if (meta) showToast(`🎵 BGM 변경: ${meta.icon} ${meta.name} (${meta.mood})`, 2000);
  });
}

btnBgmAuto.addEventListener('click', () => {
  audio.unlock();
  if (!bgm.enabled) bgm.setEnabled(true);
  bgm.setMode('auto');
  audio.playPickup();
  updateSoundIcon();
  renderAudioUI();
});

btnRestart.addEventListener('click', () => {
  audio.unlock();
  if (game.score === 0 && !game.isGameOver) {
    game.newGame(true);
  } else {
    confirmModal.classList.remove('hidden');
  }
});

btnCancelRestart.addEventListener('click', () => {
  confirmModal.classList.add('hidden');
});

btnConfirmRestart.addEventListener('click', () => {
  game.newGame(true);
  rotateBgmForMode(game.mode, Boolean(game.bossMod));
});

btnPlayAgain.addEventListener('click', () => {
  game.newGame(true);
  rotateBgmForMode(game.mode, Boolean(game.bossMod));
});

btnModalRescue.addEventListener('click', () => {
  audio.unlock();
  bgm.exitResultTheme();
  game.rescueWithItems();
});

for (const btn of itemButtons) {
  btn.addEventListener('click', () => {
    audio.unlock();
    game.selectItem(btn.dataset.item);
  });
}

btnCancelItem.addEventListener('click', () => {
  audio.unlock();
  game.cancelActiveItem();
});

// 아이템 배너 표시 시 캔버스 높이가 달라지므로 자동 리사이즈 관찰
if (typeof ResizeObserver !== 'undefined') {
  const stageEl = $('stage');
  if (stageEl) {
    const ro = new ResizeObserver(() => renderer.resize());
    ro.observe(stageEl);
  }
}

// PWA 서비스 워커 등록
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
