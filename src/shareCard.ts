import { Share } from '@capacitor/share';
import { RunStats } from './game';
import { getRankName, Lang } from './i18n';

export function renderShareCard(
  canvas: HTMLCanvasElement,
  playerName: string,
  stats: RunStats,
  lang: Lang
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;

  // Festive background
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#070b1e');
  grad.addColorStop(0.5, '#142452');
  grad.addColorStop(1, '#2b0f2c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Decorative stars
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 36; i++) {
    const sx = ((i * 97) % (w - 20)) + 10;
    const sy = ((i * 53) % (h - 20)) + 10;
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 3) + 1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gold border
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Title
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🎅 SANTA RUSH 2027 🎄', w / 2, 54);

  // Player & Rank
  const rank = getRankName(stats.score, lang);
  ctx.fillStyle = '#90e0ef';
  ctx.font = '700 18px sans-serif';
  ctx.fillText(`${playerName} • ${rank}`, w / 2, 92);

  // Big Score
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 64px sans-serif';
  ctx.fillText(stats.score.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US'), w / 2, 175);

  // Stats pill row
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(60, 205, w - 120, 48, 24);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 18px sans-serif';
  const giftsLabel = lang === 'tr' ? 'Hediye' : 'Gifts';
  const comboLabel = lang === 'tr' ? 'Kombo' : 'Combo';
  ctx.fillText(
    `🎁 ${stats.giftsDelivered} ${giftsLabel}   |   🔥 x${stats.maxCombo} ${comboLabel}   |   ❄️ +${stats.snowEarned}`,
    w / 2,
    235
  );

  // Call to action
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 17px sans-serif';
  ctx.fillText(
    lang === 'tr' ? '🔥 SKORUMU GEÇEBİLİR MİSİN? HEMEN OYNA!' : '🔥 CAN YOU BEAT MY SCORE? PLAY NOW!',
    w / 2,
    296
  );
}

export async function shareChallenge(
  playerName: string,
  score: number,
  lang: Lang
): Promise<boolean> {
  const baseUrl = window.location.origin + window.location.pathname;
  const url = `${baseUrl}?c=${score}&n=${encodeURIComponent(playerName)}`;
  const text =
    lang === 'tr'
      ? `🎅 Santa Rush 2027'de ${score.toLocaleString('tr-TR')} puan yaptım! Beni geçebilir misin? 🎄🔥`
      : `🎅 I scored ${score.toLocaleString('en-US')} in Santa Rush 2027! Can you beat me? 🎄🔥`;

  try {
    await Share.share({
      title: 'Santa Rush 2027',
      text,
      url,
      dialogTitle: lang === 'tr' ? 'Arkadaşına Meydan Oku' : 'Challenge a Friend'
    });
    return true;
  } catch {
    // Fallback to Web Share or Clipboard
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Santa Rush 2027', text, url });
        return true;
      } catch {
        // cancelled
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      return true;
    } catch {
      return false;
    }
  }
}

export function downloadCard(canvas: HTMLCanvasElement): void {
  const link = document.createElement('a');
  link.download = `santa-rush-2027-score.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
