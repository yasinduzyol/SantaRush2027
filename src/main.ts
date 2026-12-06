import './style.css';
import { sfx } from './audio';
import { RunStats, SantaGame } from './game';
import { getInfoHtml, getRankName, InfoTab, TRANSLATIONS } from './i18n';
import { downloadCard, renderShareCard, shareChallenge } from './shareCard';
import { loadSave, MISSIONS, persistSave, SLEIGH_SKINS } from './storage';

const save = loadSave();
sfx.muted = save.muted;

// DOM Elements
const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
const hud = document.getElementById('hud')!;
const hudScore = document.getElementById('hudScore')!;
const hudSnow = document.getElementById('hudSnow')!;
const comboBadge = document.getElementById('comboBadge')!;
const comboText = document.getElementById('comboText')!;
const feverBar = document.getElementById('feverBar')!;
const heartsContainer = document.getElementById('heartsContainer')!;
const activePowerups = document.getElementById('activePowerups')!;
const toastBanner = document.getElementById('toastBanner')!;

const menuOverlay = document.getElementById('menuOverlay')!;
const shopOverlay = document.getElementById('shopOverlay')!;
const missionsOverlay = document.getElementById('missionsOverlay')!;
const leaderboardOverlay = document.getElementById('leaderboardOverlay')!;
const pauseOverlay = document.getElementById('pauseOverlay')!;
const gameOverOverlay = document.getElementById('gameOverOverlay')!;

const countdownBadge = document.getElementById('countdownBadge')!;
const challengeBanner = document.getElementById('challengeBanner')!;
const menuBestScore = document.getElementById('menuBestScore')!;
const menuSnow = document.getElementById('menuSnow')!;
const menuRank = document.getElementById('menuRank')!;
const playerNameInput = document.getElementById('playerNameInput') as HTMLInputElement;

const btnPlay = document.getElementById('btnPlay')!;
const btnLang = document.getElementById('btnLang')!;
const btnMute = document.getElementById('btnMute')!;
const btnMenuMute = document.getElementById('btnMenuMute')!;
const btnPause = document.getElementById('btnPause')!;
const btnResume = document.getElementById('btnResume')!;
const btnQuit = document.getElementById('btnQuit')!;

const btnShop = document.getElementById('btnShop')!;
const btnCloseShop = document.getElementById('btnCloseShop')!;
const shopList = document.getElementById('shopList')!;
const shopSnow = document.getElementById('shopSnow')!;

const btnMissions = document.getElementById('btnMissions')!;
const btnCloseMissions = document.getElementById('btnCloseMissions')!;
const missionsList = document.getElementById('missionsList')!;

const btnLeaderboard = document.getElementById('btnLeaderboard')!;
const btnCloseLeaderboard = document.getElementById('btnCloseLeaderboard')!;
const leaderboardList = document.getElementById('leaderboardList')!;

const infoOverlay = document.getElementById('infoOverlay')!;
const infoModalTitle = document.getElementById('infoModalTitle')!;
const infoModalBody = document.getElementById('infoModalBody')!;
const btnHowTo = document.getElementById('btnHowTo')!;
const btnPrivacy = document.getElementById('btnPrivacy')!;
const btnLegal = document.getElementById('btnLegal')!;
const btnCloseInfo = document.getElementById('btnCloseInfo')!;
const infoTabs = document.querySelectorAll<HTMLButtonElement>('.info-tab');

const goNewRecord = document.getElementById('goNewRecord')!;
const goTitle = document.getElementById('goTitle')!;
const goScore = document.getElementById('goScore')!;
const goDelivered = document.getElementById('goDelivered')!;
const goMaxCombo = document.getElementById('goMaxCombo')!;
const goSnowEarned = document.getElementById('goSnowEarned')!;
const shareCardCanvas = document.getElementById('shareCardCanvas') as HTMLCanvasElement;
const btnShareChallenge = document.getElementById('btnShareChallenge')!;
const btnDownloadCard = document.getElementById('btnDownloadCard')!;
const btnRetry = document.getElementById('btnRetry')!;
const btnGoMenu = document.getElementById('btnGoMenu')!;

let toastTimeout: number | undefined;
let lastRunStats: RunStats | null = null;

function showToast(msg: string): void {
  toastBanner.textContent = msg;
  toastBanner.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    toastBanner.classList.add('hidden');
  }, 2400);
}

const game = new SantaGame(canvas, {
  onHudUpdate: (d) => {
    hudScore.textContent = d.score.toLocaleString(save.lang === 'tr' ? 'tr-TR' : 'en-US');
    hudSnow.textContent = String(save.snowflakes + d.snow);
    heartsContainer.textContent = '❤️'.repeat(Math.max(0, d.hearts));
    feverBar.style.width = `${Math.min(100, d.feverPct)}%`;

    if (d.combo > 1) {
      comboBadge.classList.remove('hidden');
      comboText.textContent = `x${d.combo} COMBO!`;
    } else {
      comboBadge.classList.add('hidden');
    }

    const chips: string[] = [];
    if (d.shield) chips.push('<span class="powerup-chip">🛡️ SHIELD</span>');
    if (d.magnetSec > 0) chips.push(`<span class="powerup-chip">🧲 ${d.magnetSec}s</span>`);
    if (d.doubleSec > 0) chips.push(`<span class="powerup-chip">⭐ 2X ${d.doubleSec}s</span>`);
    activePowerups.innerHTML = chips.join('');
  },
  onToast: showToast,
  onGameOver: handleGameOver
});

// Idle snow loop while in menu
function idleLoop(): void {
  if (!game.running) {
    game.renderIdleBackground();
  }
  requestAnimationFrame(idleLoop);
}
idleLoop();

function getDaysTo2027(): number {
  const now = new Date();
  const target = new Date('2027-01-01T00:00:00');
  const diff = target.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function applyTranslations(): void {
  const t = TRANSLATIONS[save.lang];
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n as keyof typeof t;
    const val = t[key];
    if (typeof val === 'string') {
      el.textContent = val;
    }
  });

  countdownBadge.textContent = t.daysLeft(getDaysTo2027());
  playerNameInput.placeholder = t.playerPlaceholder;
  playerNameInput.value = save.playerName;
  menuBestScore.textContent = save.bestScore.toLocaleString(save.lang === 'tr' ? 'tr-TR' : 'en-US');
  menuSnow.textContent = `❄️ ${save.snowflakes}`;
  menuRank.textContent = getRankName(save.bestScore, save.lang);
  btnMute.textContent = save.muted ? '🔇' : '🔊';
  btnMenuMute.textContent = save.muted ? '🔇' : '🔊';

  // Check URL challenge param
  const params = new URLSearchParams(window.location.search);
  const cScore = Number(params.get('c'));
  const cName = params.get('n');
  if (cScore > 0 && cName) {
    challengeBanner.textContent = t.challengeText(cName, cScore);
    challengeBanner.classList.remove('hidden');
  } else {
    challengeBanner.classList.add('hidden');
  }
}

function startGame(): void {
  sfx.unlock();
  save.playerName = playerNameInput.value.trim() || save.playerName;
  persistSave(save);

  menuOverlay.classList.add('hidden');
  gameOverOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  hud.classList.remove('hidden');

  const skin = SLEIGH_SKINS.find((s) => s.id === save.equippedSkin) || SLEIGH_SKINS[0];
  game.start(skin, save.lang);
}

function handleGameOver(stats: RunStats): void {
  lastRunStats = stats;
  hud.classList.add('hidden');

  const isNewRecord = stats.score > save.bestScore;
  if (isNewRecord) save.bestScore = stats.score;

  save.snowflakes += stats.snowEarned;
  save.totalGifts += stats.giftsDelivered;
  save.totalPerfects += stats.perfectDrops;
  save.totalGames += 1;

  // Update local leaderboard
  save.localLeaderboard.push({
    name: save.playerName,
    score: stats.score,
    date: new Date().toISOString().slice(0, 10)
  });
  save.localLeaderboard.sort((a, b) => b.score - a.score);
  save.localLeaderboard = save.localLeaderboard.slice(0, 10);

  persistSave(save);
  applyTranslations();

  const t = TRANSLATIONS[save.lang];
  goNewRecord.style.display = isNewRecord ? 'inline-block' : 'none';
  goNewRecord.textContent = t.newRecord;
  goTitle.textContent =
    stats.score >= 8000 ? t.goTitles[2] : stats.score >= 2500 ? t.goTitles[1] : t.goTitles[0];
  goScore.textContent = stats.score.toLocaleString(save.lang === 'tr' ? 'tr-TR' : 'en-US');
  goDelivered.textContent = `🎁 ${stats.giftsDelivered}`;
  goMaxCombo.textContent = `🔥 x${stats.maxCombo}`;
  goSnowEarned.textContent = `❄️ +${stats.snowEarned}`;

  renderShareCard(shareCardCanvas, save.playerName, stats, save.lang);
  gameOverOverlay.classList.remove('hidden');
}

function renderShop(): void {
  const t = TRANSLATIONS[save.lang];
  shopSnow.textContent = String(save.snowflakes);
  shopList.innerHTML = '';

  for (const skin of SLEIGH_SKINS) {
    const owned = save.unlockedSkins.includes(skin.id);
    const equipped = save.equippedSkin === skin.id;

    const div = document.createElement('div');
    div.className = `shop-item ${equipped ? 'equipped' : ''}`;
    div.innerHTML = `
      <div class="item-info">
        <div class="item-title">${skin.emoji} ${save.lang === 'tr' ? skin.nameTr : skin.nameEn}</div>
        <div class="item-desc">${save.lang === 'tr' ? skin.descTr : skin.descEn}</div>
      </div>
      <button class="btn-mini ${equipped ? 'equipped' : owned ? 'owned' : ''}">
        ${equipped ? t.equipped : owned ? t.equip : `❄️ ${skin.price} ${t.buy}`}
      </button>
    `;

    div.querySelector('button')!.addEventListener('click', () => {
      if (owned) {
        save.equippedSkin = skin.id;
        persistSave(save);
        renderShop();
      } else if (save.snowflakes >= skin.price) {
        save.snowflakes -= skin.price;
        save.unlockedSkins.push(skin.id);
        save.equippedSkin = skin.id;
        sfx.playFever();
        persistSave(save);
        applyTranslations();
        renderShop();
      } else {
        sfx.playHit();
      }
    });
    shopList.appendChild(div);
  }
}

function renderMissions(): void {
  const t = TRANSLATIONS[save.lang];
  missionsList.innerHTML = '';

  for (const m of MISSIONS) {
    const claimed = save.claimedMissions.includes(m.id);
    const current =
      m.type === 'gifts'
        ? save.totalGifts
        : m.type === 'perfects'
        ? save.totalPerfects
        : m.type === 'score'
        ? save.bestScore
        : save.totalGames;
    const ready = !claimed && current >= m.target;

    const div = document.createElement('div');
    div.className = 'mission-item';
    div.innerHTML = `
      <div class="item-info">
        <div class="item-title">${save.lang === 'tr' ? m.titleTr : m.titleEn}</div>
        <div class="item-desc">${Math.min(current, m.target)} / ${m.target} • ❄️ +${m.reward}</div>
      </div>
      <button class="btn-mini ${claimed ? 'owned' : ''}" ${!ready ? 'disabled style="opacity:0.5"' : ''}>
        ${claimed ? t.completed : t.claim}
      </button>
    `;

    if (ready) {
      div.querySelector('button')!.addEventListener('click', () => {
        save.claimedMissions.push(m.id);
        save.snowflakes += m.reward;
        sfx.playFever();
        persistSave(save);
        applyTranslations();
        renderMissions();
      });
    }
    missionsList.appendChild(div);
  }
}

function renderLeaderboard(): void {
  leaderboardList.innerHTML = '';
  save.localLeaderboard.forEach((entry, idx) => {
    const div = document.createElement('div');
    div.className = 'lb-item';
    const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
    div.innerHTML = `
      <div class="item-info">
        <div class="item-title">${medal} ${entry.name}</div>
        <div class="item-desc">${entry.date}</div>
      </div>
      <div class="stat-val">${entry.score.toLocaleString(save.lang === 'tr' ? 'tr-TR' : 'en-US')}</div>
    `;
    leaderboardList.appendChild(div);
  });
}

// Event Listeners
btnPlay.addEventListener('click', startGame);
btnRetry.addEventListener('click', startGame);
btnGoMenu.addEventListener('click', () => {
  gameOverOverlay.classList.add('hidden');
  menuOverlay.classList.remove('hidden');
});

btnLang.addEventListener('click', () => {
  save.lang = save.lang === 'tr' ? 'en' : 'tr';
  persistSave(save);
  applyTranslations();
});

function toggleMute(): void {
  save.muted = !save.muted;
  sfx.muted = save.muted;
  persistSave(save);
  applyTranslations();
}
btnMute.addEventListener('click', toggleMute);
btnMenuMute.addEventListener('click', toggleMute);

btnPause.addEventListener('click', () => {
  game.setPaused(true);
  pauseOverlay.classList.remove('hidden');
});
btnResume.addEventListener('click', () => {
  pauseOverlay.classList.add('hidden');
  game.setPaused(false);
});
btnQuit.addEventListener('click', () => {
  game.stop();
  pauseOverlay.classList.add('hidden');
  hud.classList.add('hidden');
  menuOverlay.classList.remove('hidden');
});

btnShop.addEventListener('click', () => {
  renderShop();
  shopOverlay.classList.remove('hidden');
});
btnCloseShop.addEventListener('click', () => shopOverlay.classList.add('hidden'));

btnMissions.addEventListener('click', () => {
  renderMissions();
  missionsOverlay.classList.remove('hidden');
});
btnCloseMissions.addEventListener('click', () => missionsOverlay.classList.add('hidden'));

btnLeaderboard.addEventListener('click', () => {
  renderLeaderboard();
  leaderboardOverlay.classList.remove('hidden');
});
btnCloseLeaderboard.addEventListener('click', () => leaderboardOverlay.classList.add('hidden'));

let activeInfoTab: InfoTab = 'howto';
function openInfoModal(tab: InfoTab): void {
  activeInfoTab = tab;
  const content = getInfoHtml(tab, save.lang);
  infoModalTitle.textContent = content.title;
  infoModalBody.innerHTML = content.html;
  infoTabs.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  infoOverlay.classList.remove('hidden');
}

btnHowTo.addEventListener('click', () => openInfoModal('howto'));
btnPrivacy.addEventListener('click', () => openInfoModal('privacy'));
btnLegal.addEventListener('click', () => openInfoModal('legal'));
btnCloseInfo.addEventListener('click', () => infoOverlay.classList.add('hidden'));
infoTabs.forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = (btn.dataset.tab as InfoTab) || 'howto';
    openInfoModal(tab);
  });
});
void activeInfoTab;

btnShareChallenge.addEventListener('click', async () => {
  if (!lastRunStats) return;
  const ok = await shareChallenge(save.playerName, lastRunStats.score, save.lang);
  if (ok) {
    showToast(save.lang === 'tr' ? '🔗 Meydan okuma linki hazır!' : '🔗 Challenge link ready!');
  }
});

btnDownloadCard.addEventListener('click', () => {
  downloadCard(shareCardCanvas);
});

// Controls: Touch (Tap = Drop, Swipe Up = Jump) + Mouse + Keyboard
let touchStartY = 0;
let swiped = false;

canvas.addEventListener(
  'touchstart',
  (e) => {
    if (!game.running || game.paused) return;
    touchStartY = e.touches[0].clientY;
    swiped = false;
  },
  { passive: true }
);

canvas.addEventListener(
  'touchmove',
  (e) => {
    if (!game.running || game.paused || swiped) return;
    const dy = touchStartY - e.touches[0].clientY;
    if (dy > 32) {
      swiped = true;
      game.jump();
    }
  },
  { passive: true }
);

canvas.addEventListener('touchend', () => {
  if (!game.running || game.paused) return;
  if (!swiped) {
    game.dropGift();
  }
});

canvas.addEventListener('mousedown', (e) => {
  if (!game.running || game.paused) return;
  if (e.button === 2) {
    game.jump();
  } else {
    game.dropGift();
  }
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  if (!game.running || game.paused) return;
  if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'KeyS') {
    e.preventDefault();
    game.dropGift();
  } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    game.jump();
  }
});

// Register PWA Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

applyTranslations();
