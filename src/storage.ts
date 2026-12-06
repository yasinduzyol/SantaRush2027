import { Lang } from './i18n';

export interface SleighSkin {
  id: string;
  nameTr: string;
  nameEn: string;
  descTr: string;
  descEn: string;
  price: number;
  primaryColor: string;
  accentColor: string;
  trailColor: string;
  emoji: string;
  speedBonus: number;
}

export const SLEIGH_SKINS: SleighSkin[] = [
  {
    id: 'classic',
    nameTr: 'Klasik Noel Kızağı',
    nameEn: 'Classic Santa Sleigh',
    descTr: 'Altın detaylı geleneksel kırmızı kızak.',
    descEn: 'Traditional crimson sleigh with gold trim.',
    price: 0,
    primaryColor: '#ef233c',
    accentColor: '#ffd166',
    trailColor: 'rgba(255, 209, 102, 0.7)',
    emoji: '🛷',
    speedBonus: 1
  },
  {
    id: 'cyber',
    nameTr: 'Siber Kızak 2027',
    nameEn: 'Cyber Sleigh 2027',
    descTr: 'Neon buz mavisi plazma izi bırakır.',
    descEn: 'Leaves a neon ice-blue plasma trail.',
    price: 120,
    primaryColor: '#00bbf9',
    accentColor: '#00f5d4',
    trailColor: 'rgba(0, 245, 212, 0.8)',
    emoji: '⚡',
    speedBonus: 1.05
  },
  {
    id: 'emerald',
    nameTr: 'Kuzey Işığı Ekspresi',
    nameEn: 'Aurora Express',
    descTr: 'Aurora yeşili ve yıldız tozu büyüsü.',
    descEn: 'Aurora emerald glow with stardust magic.',
    price: 280,
    primaryColor: '#06d6a0',
    accentColor: '#ffd166',
    trailColor: 'rgba(6, 214, 160, 0.8)',
    emoji: '✨',
    speedBonus: 1.08
  },
  {
    id: 'golden',
    nameTr: 'Altın Geyik VIP',
    nameEn: 'Golden Reindeer VIP',
    descTr: 'Saf altın kaplama ve şampanya kıvılcımları.',
    descEn: 'Pure gold finish with champagne sparks.',
    price: 600,
    primaryColor: '#ffd166',
    accentColor: '#ffffff',
    trailColor: 'rgba(255, 235, 130, 0.9)',
    emoji: '👑',
    speedBonus: 1.12
  }
];

export interface MissionDef {
  id: string;
  titleTr: string;
  titleEn: string;
  target: number;
  reward: number;
  type: 'gifts' | 'perfects' | 'score' | 'games';
}

export const MISSIONS: MissionDef[] = [
  {
    id: 'm_gifts_15',
    titleTr: '15 Hediye Teslim Et',
    titleEn: 'Deliver 15 Gifts',
    target: 15,
    reward: 60,
    type: 'gifts'
  },
  {
    id: 'm_perfect_8',
    titleTr: '8 Mükemmel Atış Yap',
    titleEn: 'Land 8 Perfect Drops',
    target: 8,
    reward: 90,
    type: 'perfects'
  },
  {
    id: 'm_score_3000',
    titleTr: 'Tek Oyunda 3.000 Puan Geç',
    titleEn: 'Reach 3,000 Score in 1 Run',
    target: 3000,
    reward: 120,
    type: 'score'
  },
  {
    id: 'm_games_5',
    titleTr: '5 Uçuş Tamamla',
    titleEn: 'Complete 5 Flights',
    target: 5,
    reward: 100,
    type: 'games'
  }
];

export interface SaveData {
  lang: Lang;
  muted: boolean;
  playerName: string;
  bestScore: number;
  snowflakes: number;
  unlockedSkins: string[];
  equippedSkin: string;
  totalGifts: number;
  totalPerfects: number;
  totalGames: number;
  claimedMissions: string[];
  localLeaderboard: { name: string; score: number; date: string }[];
}

const STORAGE_KEY = 'santa_rush_2027_save_v1';

const DEFAULT_LEADERBOARD = [
  { name: 'Rudolph_TR', score: 18400, date: '2026-12-05' },
  { name: 'ElfQueen', score: 12950, date: '2026-12-05' },
  { name: 'NoelKaptan', score: 8600, date: '2026-12-04' },
  { name: 'SnowPilot', score: 4500, date: '2026-12-04' }
];

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return {
        lang: parsed.lang === 'en' ? 'en' : 'tr',
        muted: Boolean(parsed.muted),
        playerName: parsed.playerName || 'Noel Pilot',
        bestScore: parsed.bestScore || 0,
        snowflakes: parsed.snowflakes ?? 50,
        unlockedSkins: parsed.unlockedSkins?.length ? parsed.unlockedSkins : ['classic'],
        equippedSkin: parsed.equippedSkin || 'classic',
        totalGifts: parsed.totalGifts || 0,
        totalPerfects: parsed.totalPerfects || 0,
        totalGames: parsed.totalGames || 0,
        claimedMissions: parsed.claimedMissions || [],
        localLeaderboard: parsed.localLeaderboard?.length
          ? parsed.localLeaderboard
          : [...DEFAULT_LEADERBOARD]
      };
    }
  } catch {
    // ignore storage parse errors
  }
  const browserLang: Lang = navigator.language?.toLowerCase().startsWith('tr') ? 'tr' : 'en';
  return {
    lang: browserLang,
    muted: false,
    playerName: browserLang === 'tr' ? 'Noel Pilot' : 'Santa Pilot',
    bestScore: 0,
    snowflakes: 50,
    unlockedSkins: ['classic'],
    equippedSkin: 'classic',
    totalGifts: 0,
    totalPerfects: 0,
    totalGames: 0,
    claimedMissions: [],
    localLeaderboard: [...DEFAULT_LEADERBOARD]
  };
}

export function persistSave(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}
