export type Lang = 'tr' | 'en';

export const TRANSLATIONS = {
  tr: {
    score: 'SKOR',
    subtitle: 'Çatıdan çatıya hediye yağdır, yılbaşı gecesini kurtar!',
    bestScore: 'EN YÜKSEK',
    snowflakes: 'KAR TANESİ',
    rank: 'RÜTBE',
    hintDrop: 'Hediye Bırak',
    hintJump: 'Zıpla & Engel Aş',
    playNow: 'HEMEN OYNA',
    hangar: 'Kızaklar',
    missions: 'Görevler',
    leaders: 'Sıralama',
    hangarTitle: 'Kızak Hangarı',
    missionsTitle: 'Yılbaşı Görevleri',
    leadersTitle: 'Kuzey Kutbu Sıralaması',
    paused: 'Oyun Duraklatıldı',
    resume: 'Devam Et',
    mainMenu: 'Ana Menü',
    challengeFriends: 'Arkadaşına Meydan Oku',
    saveCard: 'Kartı İndir',
    playAgain: 'Tekrar Oyna',
    newRecord: '🎉 YENİ REKOR!',
    perfect: 'MÜKEMMEL!',
    good: 'HARİKA!',
    feverStart: '🔥 RUDOLPH TURBO AKTİF! x2 PUAN!',
    midnightRush: '🎆 GECE YARISI HIZLANMASI!',
    shielded: '🛡️ KALKAN KORUDU!',
    daysLeft: (d: number) => (d > 0 ? `🎄 2027'ye ${d} Gün` : '🎆 MUTLU YILLAR 2027!'),
    challengeText: (name: string, score: number) =>
      `🔥 ${name} sana meydan okudu: ${score.toLocaleString('tr-TR')} puan! Geçebilir misin?`,
    playerPlaceholder: 'Oyuncu Adın (Meydan okuma için)',
    equipped: 'SEÇİLİ',
    equip: 'SEÇ',
    buy: 'AL',
    completed: 'TAMAMLANDI',
    claim: 'ÖDÜLÜ AL',
    howToPlay: 'Nasıl Oynanır',
    privacy: 'Gizlilik',
    legal: 'Yasal',
    ranks: ['Çaylak Elf', 'Hediye Kuryesi', 'Kızak Kaptanı', 'Rudolph Dostu', 'Kuzey Kutbu Efsanesi'],
    goTitles: ['🎄 Güzel Uçuş!', '🎅 Harika Performans!', '🌟 Efsanevi Yılbaşı!']
  },
  en: {
    score: 'SCORE',
    subtitle: 'Drop gifts into chimneys across snowy rooftops & save New Year Eve!',
    bestScore: 'BEST',
    snowflakes: 'SNOWFLAKES',
    rank: 'RANK',
    hintDrop: 'Drop Gift',
    hintJump: 'Jump / Dodge',
    playNow: 'PLAY NOW',
    hangar: 'Sleighs',
    missions: 'Missions',
    leaders: 'Leaders',
    hangarTitle: 'Sleigh Hangar',
    missionsTitle: 'New Year Missions',
    leadersTitle: 'North Pole Leaderboard',
    paused: 'Game Paused',
    resume: 'Resume',
    mainMenu: 'Main Menu',
    challengeFriends: 'Challenge Friends',
    saveCard: 'Save Card',
    playAgain: 'Play Again',
    newRecord: '🎉 NEW RECORD!',
    perfect: 'PERFECT!',
    good: 'NICE!',
    feverStart: '🔥 RUDOLPH TURBO! 2X POINTS!',
    midnightRush: '🎆 MIDNIGHT RUSH!',
    shielded: '🛡️ SHIELD SAVED YOU!',
    daysLeft: (d: number) => (d > 0 ? `🎄 ${d} Days to 2027` : '🎆 HAPPY NEW YEAR 2027!'),
    challengeText: (name: string, score: number) =>
      `🔥 ${name} challenged you: ${score.toLocaleString('en-US')} pts! Can you beat it?`,
    playerPlaceholder: 'Your Name (for challenges)',
    equipped: 'EQUIPPED',
    equip: 'EQUIP',
    buy: 'BUY',
    completed: 'CLAIMED',
    claim: 'CLAIM',
    howToPlay: 'How to Play',
    privacy: 'Privacy',
    legal: 'Legal',
    ranks: ['Rookie Elf', 'Gift Courier', 'Sleigh Captain', 'Rudolph Ace', 'North Pole Legend'],
    goTitles: ['🎄 Nice Flight!', '🎅 Awesome Run!', '🌟 Legendary New Year!']
  }
} as const;

export function getRankName(score: number, lang: Lang): string {
  const ranks = TRANSLATIONS[lang].ranks;
  if (score >= 15000) return ranks[4];
  if (score >= 7500) return ranks[3];
  if (score >= 3000) return ranks[2];
  if (score >= 1000) return ranks[1];
  return ranks[0];
}

export type InfoTab = 'howto' | 'privacy' | 'legal';

export function getInfoHtml(tab: InfoTab, lang: Lang): { title: string; html: string } {
  if (lang === 'tr') {
    if (tab === 'howto') {
      return {
        title: '❓ Nasıl Oynanır',
        html: `
          <div class="info-section">
            <h3>🎮 Kontroller (Mobil &amp; Masaüstü)</h3>
            <ul>
              <li><strong>Hediye Bırak:</strong> Ekrana dokun / Sol tık / <code>SPACE</code> veya <code>↓</code></li>
              <li><strong>Zıpla &amp; Engel Aş:</strong> Yukarı kaydır (Swipe Up) / Sağ tık / <code>↑</code> veya <code>W</code> (Çift zıplama aktif!)</li>
            </ul>
          </div>
          <div class="info-section">
            <h3>🔥 Kombo &amp; Rudolph Turbo</h3>
            <ul>
              <li>Hediyeleri yanan bacaların tam ortasına bırakarak <strong>MÜKEMMEL!</strong> bonusu ve yüksek kombo (x10'a kadar) kazan.</li>
              <li>Üstteki <strong>Rudolph Turbo</strong> barı dolduğunda 7 saniye boyunca <strong>2x Puan</strong>, gökkuşağı izi ve dokunulmazlık açılır!</li>
            </ul>
          </div>
          <div class="info-section">
            <h3>✨ Güçlendirmeler &amp; Kızak Hangarı</h3>
            <ul>
              <li>🛡️ <strong>Kalkan:</strong> 1 fırtına/buz engelinden korur.</li>
              <li>🧲 <strong>Mıknatıs:</strong> Kar tanelerini ve hediyeleri bacaya çeker.</li>
              <li>⭐ <strong>2x Yıldız:</strong> 8 saniye boyunca çift puan verir.</li>
              <li>❄️ <strong>Kar Taneleri:</strong> Hangar'dan yeni ve daha hızlı kızaklar açmanı sağlar.</li>
            </ul>
          </div>
        `
      };
    }
    if (tab === 'privacy') {
      return {
        title: '🔒 Gizlilik Politikası',
        html: `
          <div class="info-section">
            <h3>📱 Yerel Veri Saklama</h3>
            <p>Santa Rush 2027; en yüksek skorunuzu, kar tanesi bakiyenizi, açtığınız kızakları, görev ilerlemenizi ve isteğe bağlı oyuncu adınızı yalnızca kendi cihazınızda (<code>localStorage</code>) saklar. Kişisel verileriniz satılmaz veya izinsiz paylaşılmaz.</p>
          </div>
          <div class="info-section">
            <h3>🔗 Meydan Okuma Linkleri</h3>
            <p><strong>Arkadaşına Meydan Oku</strong> özelliğini kullandığınızda, yalnızca seçtiğiniz takma ad ve skor paylaşım bağlantısına (<code>?c=...&amp;n=...</code>) eklenir.</p>
          </div>
          <div class="info-section">
            <h3>📲 Web, iOS &amp; Android Sürümleri</h3>
            <p>Mobil mağaza sürümlerinde isteğe bağlı reklam veya analiz SDK'ları etkinleştirilirse, Apple App Store ve Google Play gizlilik kurallarına uygun standart cihaz tanımlayıcıları işlenebilir. Cihaz önbelleğini temizleyerek tüm yerel verileri silebilirsiniz.</p>
            <a class="info-ext-link" href="./privacy_policy.html" target="_blank" rel="noopener">Tam Gizlilik Politikası Sayfasını Aç ↗</a>
          </div>
        `
      };
    }
    return {
      title: '⚖️ Yasal Bildirimler',
      html: `
        <div class="info-section">
          <h3>© Telif Hakkı &amp; Fikri Mülkiyet</h3>
          <p><strong>Santa Rush 2027</strong> © 2026–2027 YD Digital. Tüm oyun kodları, görsel tasarımlar, skor kartı şablonları ve prosedürel ses motoru telif haklarıyla korunmaktadır.</p>
        </div>
        <div class="info-section">
          <h3>📜 Kullanım Koşulları</h3>
          <p>Oyun tamamen eğlence amaçlıdır. Oyun içi skor tabloları, rütbeler ve görev ödülleri gerçek parasal değer taşımaz. Uygulama "olduğu gibi" (as-is) sunulmaktadır.</p>
        </div>
        <div class="info-section">
          <h3>🌐 Platform &amp; Marka Bildirimi</h3>
          <p>Web (PWA), iOS (Apple App Store) ve Android (Google Play) sürümleri Capacitor altyapısı ile sunulur. Apple, App Store, Google Play ve Android markaları ilgili sahiplerine aittir.</p>
          <p style="margin-top:6px;">İletişim &amp; Destek: <strong>support@yddigital.example</strong></p>
        </div>
      `
    };
  }

  // English
  if (tab === 'howto') {
    return {
      title: '❓ How to Play',
      html: `
        <div class="info-section">
          <h3>🎮 Controls (Mobile &amp; Desktop)</h3>
          <ul>
            <li><strong>Drop Gift:</strong> Tap screen / Left Click / <code>SPACE</code> or <code>↓</code></li>
            <li><strong>Jump &amp; Dodge:</strong> Swipe Up / Right Click / <code>↑</code> or <code>W</code> (Double jump enabled!)</li>
          </ul>
        </div>
        <div class="info-section">
          <h3>🔥 Combos &amp; Rudolph Turbo</h3>
          <ul>
            <li>Drop gifts dead-center into chimneys for <strong>PERFECT!</strong> bonuses and up to <strong>x10 Combo</strong>.</li>
            <li>Fill the <strong>Rudolph Turbo</strong> bar to unlock 7 seconds of <strong>2x Points</strong>, rainbow trail, and invincibility!</li>
          </ul>
        </div>
        <div class="info-section">
          <h3>✨ Power-Ups &amp; Sleigh Hangar</h3>
          <ul>
            <li>🛡️ <strong>Shield:</strong> Protects from 1 obstacle hit.</li>
            <li>🧲 <strong>Magnet:</strong> Attracts snowflakes &amp; guides gifts to chimneys.</li>
            <li>⭐ <strong>2x Star:</strong> Double points for 8 seconds.</li>
            <li>❄️ <strong>Snowflakes:</strong> Unlock faster sleighs in the Hangar.</li>
          </ul>
        </div>
      `
    };
  }
  if (tab === 'privacy') {
    return {
      title: '🔒 Privacy Policy',
      html: `
        <div class="info-section">
          <h3>📱 Local Storage</h3>
          <p>Santa Rush 2027 stores your high scores, snowflakes, unlocked sleighs, missions, and optional nickname locally on your device (<code>localStorage</code>). We never sell your personal data.</p>
        </div>
        <div class="info-section">
          <h3>🔗 Challenge Links</h3>
          <p>When using <strong>Challenge Friends</strong>, only your chosen nickname and score are encoded into the share URL (<code>?c=...&amp;n=...</code>).</p>
        </div>
        <div class="info-section">
          <h3>📲 Web, iOS &amp; Android</h3>
          <p>If optional ad or analytics SDKs are enabled in mobile store builds, standard device identifiers may be processed per Apple App Store and Google Play policies. Clear app/browser storage anytime to erase local data.</p>
          <a class="info-ext-link" href="./privacy_policy.html" target="_blank" rel="noopener">Open Full Privacy Policy ↗</a>
        </div>
      `
    };
  }
  return {
    title: '⚖️ Legal Notices',
    html: `
      <div class="info-section">
        <h3>© Copyright &amp; Intellectual Property</h3>
        <p><strong>Santa Rush 2027</strong> © 2026–2027 YD Digital. All game code, artwork, share card templates, and procedural audio are protected by copyright.</p>
      </div>
      <div class="info-section">
        <h3>📜 Terms of Use</h3>
        <p>This game is provided for entertainment purposes only on an "as-is" basis. In-game ranks, snowflakes, and leaderboard scores hold no monetary value.</p>
      </div>
      <div class="info-section">
        <h3>🌐 Platform &amp; Trademark Notice</h3>
        <p>Web (PWA), iOS (Apple App Store), and Android (Google Play) builds are powered by Capacitor. Apple, App Store, Google Play, and Android are trademarks of their respective owners.</p>
        <p style="margin-top:6px;">Support: <strong>support@yddigital.example</strong></p>
      </div>
    `
  };
}
