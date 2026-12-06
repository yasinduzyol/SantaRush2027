import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { sfx } from './audio';
import { Lang, TRANSLATIONS } from './i18n';
import { SleighSkin } from './storage';

export interface RunStats {
  score: number;
  giftsDelivered: number;
  perfectDrops: number;
  maxCombo: number;
  snowEarned: number;
}

interface Rooftop {
  x: number;
  w: number;
  y: number;
  color: string;
  windows: { rx: number; ry: number; lit: boolean }[];
  chimney?: {
    offsetX: number;
    w: number;
    h: number;
    hit: boolean;
  };
}

interface Gift {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  color: string;
  ribbon: string;
  alive: boolean;
}

interface Obstacle {
  x: number;
  y: number;
  r: number;
  kind: 'cloud' | 'icicle';
  alive: boolean;
}

interface Collectible {
  x: number;
  y: number;
  r: number;
  kind: 'snow' | 'shield' | 'magnet' | 'star2x';
  bobPhase: number;
  alive: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface GameCallbacks {
  onHudUpdate: (data: {
    score: number;
    snow: number;
    combo: number;
    hearts: number;
    feverPct: number;
    feverActive: boolean;
    shield: boolean;
    magnetSec: number;
    doubleSec: number;
  }) => void;
  onToast: (msg: string) => void;
  onGameOver: (stats: RunStats) => void;
}

export class SantaGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: GameCallbacks;

  private width = 0;
  private height = 0;
  private dpr = 1;

  public running = false;
  public paused = false;
  private rafId = 0;
  private lastTime = 0;

  public lang: Lang = 'tr';
  private skin!: SleighSkin;

  // Player state
  private santaX = 0;
  private santaY = 0;
  private santaBaseY = 0;
  private santaVy = 0;
  private jumpCount = 0;
  private tilt = 0;

  // World & progression
  private speed = 260;
  private elapsed = 0;
  private score = 0;
  private snowEarned = 0;
  private giftsDelivered = 0;
  private perfectDrops = 0;
  private combo = 1;
  private maxCombo = 1;
  private hearts = 3;
  private invulnTimer = 0;
  private shakeTimer = 0;

  // Fever & powerups
  private feverCharge = 0; // 0..100
  private feverTimer = 0;
  private hasShield = false;
  private magnetTimer = 0;
  private doubleTimer = 0;

  // Entities
  private stars: { x: number; y: number; r: number; phase: number }[] = [];
  private snowBg: { x: number; y: number; r: number; speed: number; drift: number }[] = [];
  private rooftops: Rooftop[] = [];
  private gifts: Gift[] = [];
  private obstacles: Obstacle[] = [];
  private collectibles: Collectible[] = [];
  private particles: Particle[] = [];
  private texts: FloatingText[] = [];
  private trail: { x: number; y: number; life: number }[] = [];

  private nextRoofX = 0;
  private obstacleTimer = 2.4;
  private collectibleTimer = 1.2;
  private dropCooldown = 0;

  constructor(canvas: HTMLCanvasElement, callbacks: GameCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D not supported');
    this.ctx = context;
    this.callbacks = callbacks;

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.initBackdrop();
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.santaX = Math.min(this.width * 0.24, 180);
    this.santaBaseY = this.height * 0.34;
    if (!this.running) {
      this.santaY = this.santaBaseY;
    }
  }

  private initBackdrop(): void {
    this.stars = Array.from({ length: 65 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height * 0.6,
      r: 0.8 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2
    }));

    this.snowBg = Array.from({ length: 55 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      r: 1.2 + Math.random() * 2.5,
      speed: 35 + Math.random() * 55,
      drift: (Math.random() - 0.5) * 28
    }));
  }

  public start(skin: SleighSkin, lang: Lang): void {
    this.skin = skin;
    this.lang = lang;
    this.running = true;
    this.paused = false;

    this.speed = 270 * skin.speedBonus;
    this.elapsed = 0;
    this.score = 0;
    this.snowEarned = 0;
    this.giftsDelivered = 0;
    this.perfectDrops = 0;
    this.combo = 1;
    this.maxCombo = 1;
    this.hearts = 3;
    this.invulnTimer = 0;
    this.shakeTimer = 0;

    this.feverCharge = 0;
    this.feverTimer = 0;
    this.hasShield = false;
    this.magnetTimer = 0;
    this.doubleTimer = 0;

    this.santaBaseY = this.height * 0.34;
    this.santaY = this.santaBaseY;
    this.santaVy = 0;
    this.jumpCount = 0;
    this.tilt = 0;

    this.rooftops = [];
    this.gifts = [];
    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.texts = [];
    this.trail = [];

    this.nextRoofX = 0;
    while (this.nextRoofX < this.width + 300) {
      this.spawnRooftop(this.rooftops.length < 2);
    }

    this.obstacleTimer = 2.5;
    this.collectibleTimer = 1.0;
    this.dropCooldown = 0;

    this.lastTime = performance.now();
    cancelAnimationFrame(this.rafId);
    this.loop(this.lastTime);
  }

  public stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    if (!p && this.running) {
      this.lastTime = performance.now();
      this.loop(this.lastTime);
    }
  }

  public renderIdleBackground(): void {
    this.drawSky(performance.now() * 0.001);
    this.drawSnowfall(0.016);
  }

  public dropGift(): void {
    if (!this.running || this.paused || this.dropCooldown > 0) return;
    this.dropCooldown = 0.16;

    const colors = [
      { box: '#ef233c', rib: '#ffd166' },
      { box: '#06d6a0', rib: '#ffffff' },
      { box: '#3a86ff', rib: '#ffd166' },
      { box: '#9b5de5', rib: '#f15bb5' }
    ];
    const pick = colors[Math.floor(Math.random() * colors.length)];

    this.gifts.push({
      x: this.santaX + 10,
      y: this.santaY + 18,
      vx: this.speed * 0.12,
      vy: 140,
      rot: (Math.random() - 0.5) * 0.4,
      vrot: (Math.random() - 0.5) * 4,
      color: pick.box,
      ribbon: pick.rib,
      alive: true
    });

    sfx.playDrop();
    this.haptic(ImpactStyle.Light);
  }

  public jump(): void {
    if (!this.running || this.paused) return;
    if (this.jumpCount < 2) {
      this.santaVy = -430;
      this.jumpCount++;
      sfx.playJump();
      this.spawnParticles(this.santaX - 18, this.santaY + 10, '#90e0ef', 8);
      this.haptic(ImpactStyle.Light);
    }
  }

  private haptic(style: ImpactStyle): void {
    Haptics.impact({ style }).catch(() => {});
  }

  private spawnRooftop(safe = false): void {
    const w = 130 + Math.random() * 110;
    const roofTopY = this.height * (0.72 + Math.random() * 0.12);
    const palette = ['#1b263b', '#2b2d42', '#1d3557', '#264653'];
    const color = palette[Math.floor(Math.random() * palette.length)];

    const windows: { rx: number; ry: number; lit: boolean }[] = [];
    const cols = Math.floor((w - 24) / 28);
    for (let c = 0; c < cols; c++) {
      windows.push({
        rx: 16 + c * 28,
        ry: 24,
        lit: Math.random() > 0.25
      });
    }

    const hasChimney = !safe && Math.random() > 0.18;
    const chimneyW = 36;
    const chimney = hasChimney
      ? {
          offsetX: 24 + Math.random() * Math.max(12, w - 48 - chimneyW),
          w: chimneyW,
          h: 30 + Math.random() * 14,
          hit: false
        }
      : undefined;

    this.rooftops.push({
      x: this.nextRoofX,
      w,
      y: roofTopY,
      color,
      windows,
      chimney
    });

    this.nextRoofX += w + 18 + Math.random() * 28;
  }

  private spawnParticles(x: number, y: number, color: string, count = 12): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 170;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 2.5 + Math.random() * 3.5,
        color
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string): void {
    this.texts.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  private loop = (now: number): void => {
    if (!this.running || this.paused) return;
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(rawDt, 0.05);

    this.update(dt, now * 0.001);
    this.draw(now * 0.001);

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number, t: number): void {
    this.elapsed += dt;
    this.dropCooldown = Math.max(0, this.dropCooldown - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    this.doubleTimer = Math.max(0, this.doubleTimer - dt);

    // Speed ramp
    const targetSpeed = (275 + Math.min(this.elapsed * 3.2, 240)) * this.skin.speedBonus;
    const feverMultSpeed = this.feverTimer > 0 ? 1.28 : 1;
    this.speed += (targetSpeed * feverMultSpeed - this.speed) * dt * 2.5;

    // Fever countdown
    if (this.feverTimer > 0) {
      this.feverTimer -= dt;
      this.feverCharge = (this.feverTimer / 7) * 100;
      if (this.feverTimer <= 0) {
        this.feverTimer = 0;
        this.feverCharge = 0;
      }
    }

    // Santa physics
    if (this.santaY < this.santaBaseY || this.santaVy < 0) {
      this.santaVy += 1150 * dt;
      this.santaY += this.santaVy * dt;
      if (this.santaY >= this.santaBaseY) {
        this.santaY = this.santaBaseY;
        this.santaVy = 0;
        this.jumpCount = 0;
      }
    } else {
      // Gentle hover bob
      this.santaY = this.santaBaseY + Math.sin(t * 4.5) * 6;
    }

    this.tilt = Math.max(-0.35, Math.min(0.25, this.santaVy * 0.0007));

    // Trail
    this.trail.push({ x: this.santaX - 28, y: this.santaY + 8, life: 0.45 });
    for (const tr of this.trail) {
      tr.x -= this.speed * dt;
      tr.life -= dt;
    }
    this.trail = this.trail.filter((tr) => tr.life > 0);

    // Passive distance score
    const scoreMult = (this.feverTimer > 0 ? 2 : 1) * (this.doubleTimer > 0 ? 2 : 1);
    this.score += dt * 18 * scoreMult;

    // Rooftops
    this.nextRoofX -= this.speed * dt;
    for (const r of this.rooftops) {
      r.x -= this.speed * dt;
    }
    this.rooftops = this.rooftops.filter((r) => r.x + r.w > -100);
    while (this.nextRoofX < this.width + 320) {
      this.spawnRooftop(false);
    }

    // Spawn obstacles
    this.obstacleTimer -= dt;
    if (this.obstacleTimer <= 0) {
      this.obstacleTimer = Math.max(1.15, 2.5 - this.elapsed * 0.015) + Math.random() * 1.1;
      const isCloud = Math.random() > 0.45;
      this.obstacles.push({
        x: this.width + 60,
        y: isCloud ? this.santaBaseY - 12 - Math.random() * 45 : this.santaBaseY + 12,
        r: 22,
        kind: isCloud ? 'cloud' : 'icicle',
        alive: true
      });
    }

    // Spawn collectibles
    this.collectibleTimer -= dt;
    if (this.collectibleTimer <= 0) {
      this.collectibleTimer = 0.85 + Math.random() * 1.1;
      const roll = Math.random();
      let kind: Collectible['kind'] = 'snow';
      if (roll > 0.93) kind = 'shield';
      else if (roll > 0.87) kind = 'magnet';
      else if (roll > 0.81) kind = 'star2x';

      this.collectibles.push({
        x: this.width + 50,
        y: this.santaBaseY - 80 + Math.random() * 110,
        r: kind === 'snow' ? 13 : 16,
        kind,
        bobPhase: Math.random() * Math.PI * 2,
        alive: true
      });
    }

    // Update Gifts & check chimney hits
    for (const g of this.gifts) {
      if (!g.alive) continue;
      g.vy += 680 * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.rot += g.vrot * dt;

      // Magnet gentle pull toward nearest unhit chimney
      if (this.magnetTimer > 0 || this.feverTimer > 0) {
        for (const r of this.rooftops) {
          if (r.chimney && !r.chimney.hit) {
            const cx = r.x + r.chimney.offsetX + r.chimney.w / 2;
            const cy = r.y - r.chimney.h;
            if (Math.abs(cx - g.x) < 120 && g.y < cy + 10) {
              g.x += (cx - g.x) * dt * 6;
            }
          }
        }
      }

      // Check rooftop/chimney collision
      for (const r of this.rooftops) {
        if (r.chimney && !r.chimney.hit) {
          const cx = r.x + r.chimney.offsetX;
          const cy = r.y - r.chimney.h;
          if (g.x >= cx - 10 && g.x <= cx + r.chimney.w + 10 && g.y >= cy - 10 && g.y <= r.y + 8) {
            r.chimney.hit = true;
            g.alive = false;

            const centerDist = Math.abs(g.x - (cx + r.chimney.w / 2));
            const isPerfect = centerDist < 12;

            this.giftsDelivered++;
            if (isPerfect) {
              this.perfectDrops++;
              this.combo = Math.min(this.combo + 1, 10);
            } else {
              this.combo = Math.min(this.combo + 1, 10);
            }
            this.maxCombo = Math.max(this.maxCombo, this.combo);

            const basePts = isPerfect ? 150 : 100;
            const gained = basePts * this.combo * scoreMult;
            this.score += gained;
            this.snowEarned += isPerfect ? 3 : 1;

            if (this.feverTimer <= 0) {
              this.feverCharge = Math.min(100, this.feverCharge + (isPerfect ? 24 : 14));
              if (this.feverCharge >= 100) {
                this.feverTimer = 7;
                sfx.playFever();
                this.callbacks.onToast(TRANSLATIONS[this.lang].feverStart);
                this.haptic(ImpactStyle.Heavy);
              }
            }

            sfx.playDeliver(this.combo, isPerfect);
            this.spawnParticles(
              cx + r.chimney.w / 2,
              cy,
              isPerfect ? '#ffd166' : '#06d6a0',
              isPerfect ? 22 : 12
            );
            this.addFloatingText(
              cx + r.chimney.w / 2,
              cy - 18,
              `${isPerfect ? TRANSLATIONS[this.lang].perfect + ' ' : ''}+${gained}`,
              isPerfect ? '#ffd166' : '#06d6a0'
            );
            break;
          }
        }

        // Missed and hit roof
        if (g.alive && g.x >= r.x && g.x <= r.x + r.w && g.y >= r.y) {
          g.alive = false;
          this.combo = 1;
          this.spawnParticles(g.x, r.y, '#ffffff', 6);
        }
      }

      if (g.y > this.height + 40) {
        g.alive = false;
        this.combo = 1;
      }
    }
    this.gifts = this.gifts.filter((g) => g.alive);

    // Update Obstacles
    for (const o of this.obstacles) {
      if (!o.alive) continue;
      o.x -= this.speed * dt;
      const dx = o.x - this.santaX;
      const dy = o.y - this.santaY;
      if (Math.hypot(dx, dy) < o.r + 22) {
        o.alive = false;
        if (this.feverTimer > 0) {
          // Smash through in fever mode!
          this.score += 120;
          this.spawnParticles(o.x, o.y, '#ffd166', 16);
        } else if (this.hasShield) {
          this.hasShield = false;
          this.invulnTimer = 1.0;
          this.callbacks.onToast(TRANSLATIONS[this.lang].shielded);
          this.spawnParticles(this.santaX, this.santaY, '#90e0ef', 18);
          sfx.playSnowflake();
        } else if (this.invulnTimer <= 0) {
          this.hearts--;
          this.combo = 1;
          this.invulnTimer = 1.4;
          this.shakeTimer = 0.28;
          sfx.playHit();
          this.haptic(ImpactStyle.Heavy);
          this.spawnParticles(this.santaX, this.santaY, '#ef233c', 18);
          if (this.hearts <= 0) {
            this.triggerGameOver();
            return;
          }
        }
      }
      if (o.x < -80) o.alive = false;
    }
    this.obstacles = this.obstacles.filter((o) => o.alive);

    // Update Collectibles
    for (const c of this.collectibles) {
      if (!c.alive) continue;
      c.x -= this.speed * dt;
      c.bobPhase += dt * 4;
      const cy = c.y + Math.sin(c.bobPhase) * 8;

      if (this.magnetTimer > 0 && c.kind === 'snow') {
        const dx = this.santaX - c.x;
        const dy = this.santaY - cy;
        if (Math.hypot(dx, dy) < 220) {
          c.x += dx * dt * 7;
          c.y += dy * dt * 7;
        }
      }

      if (Math.hypot(c.x - this.santaX, cy - this.santaY) < c.r + 28) {
        c.alive = false;
        sfx.playSnowflake();
        if (c.kind === 'snow') {
          this.snowEarned += 5;
          this.score += 50;
          this.addFloatingText(c.x, cy, '+5 ❄️', '#90e0ef');
          this.spawnParticles(c.x, cy, '#90e0ef', 10);
        } else if (c.kind === 'shield') {
          this.hasShield = true;
          this.addFloatingText(c.x, cy, '🛡️ SHIELD', '#06d6a0');
        } else if (c.kind === 'magnet') {
          this.magnetTimer = 8;
          this.addFloatingText(c.x, cy, '🧲 MAGNET', '#ff9f1c');
        } else if (c.kind === 'star2x') {
          this.doubleTimer = 8;
          this.addFloatingText(c.x, cy, '⭐ 2X SCORE', '#ffd166');
        }
      }
      if (c.x < -60) c.alive = false;
    }
    this.collectibles = this.collectibles.filter((c) => c.alive);

    // Update particles & texts
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const txt of this.texts) {
      txt.y -= 42 * dt;
      txt.life -= dt;
    }
    this.texts = this.texts.filter((txt) => txt.life > 0);

    this.callbacks.onHudUpdate({
      score: Math.floor(this.score),
      snow: this.snowEarned,
      combo: this.combo,
      hearts: this.hearts,
      feverPct: this.feverCharge,
      feverActive: this.feverTimer > 0,
      shield: this.hasShield,
      magnetSec: Math.ceil(this.magnetTimer),
      doubleSec: Math.ceil(this.doubleTimer)
    });
  }

  private triggerGameOver(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    sfx.playGameOver();
    this.callbacks.onGameOver({
      score: Math.floor(this.score),
      giftsDelivered: this.giftsDelivered,
      perfectDrops: this.perfectDrops,
      maxCombo: this.maxCombo,
      snowEarned: this.snowEarned
    });
  }

  private draw(t: number): void {
    const ctx = this.ctx;
    ctx.save();
    if (this.shakeTimer > 0) {
      ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
    }

    this.drawSky(t);
    this.drawRooftops();
    this.drawCollectibles(t);
    this.drawObstacles();
    this.drawGifts();
    this.drawTrail();
    this.drawSanta(t);
    this.drawParticles();
    this.drawTexts();
    this.drawSnowfall(0.016);

    ctx.restore();
  }

  private drawSky(t: number): void {
    const ctx = this.ctx;
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, '#040818');
    grad.addColorStop(0.55, '#0d1b3e');
    grad.addColorStop(1, '#1a2d5a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Aurora Borealis ribbon
    ctx.save();
    ctx.globalAlpha = this.feverTimer > 0 ? 0.38 : 0.18;
    const aurGrad = ctx.createLinearGradient(0, 40, this.width, 220);
    aurGrad.addColorStop(0, '#06d6a0');
    aurGrad.addColorStop(0.5, '#00bbf9');
    aurGrad.addColorStop(1, '#9b5de5');
    ctx.fillStyle = aurGrad;
    ctx.beginPath();
    ctx.moveTo(0, 140);
    for (let x = 0; x <= this.width; x += 60) {
      const y = 110 + Math.sin(x * 0.008 + t * 1.1) * 35;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this.width, 230);
    ctx.lineTo(0, 230);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Moon
    const moonX = this.width * 0.82;
    const moonY = this.height * 0.16;
    ctx.save();
    ctx.fillStyle = '#fff3b0';
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 30;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Twinkling stars
    for (const s of this.stars) {
      const alpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + s.phase));
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawSnowfall(dt: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    for (const f of this.snowBg) {
      f.y += f.speed * dt;
      f.x += f.drift * dt;
      if (f.y > this.height) {
        f.y = -5;
        f.x = Math.random() * this.width;
      }
      if (f.x < 0) f.x = this.width;
      if (f.x > this.width) f.x = 0;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawRooftops(): void {
    const ctx = this.ctx;
    for (const r of this.rooftops) {
      // House body
      ctx.fillStyle = r.color;
      ctx.fillRect(r.x, r.y, r.w, this.height - r.y);

      // Snowy roof cap
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.roundRect(r.x - 4, r.y - 6, r.w + 8, 14, 6);
      ctx.fill();

      // Warm windows
      for (const w of r.windows) {
        ctx.fillStyle = w.lit ? '#ffd166' : 'rgba(15, 23, 42, 0.7)';
        ctx.fillRect(r.x + w.rx, r.y + w.ry, 14, 18);
      }

      // Chimney
      if (r.chimney) {
        const cx = r.x + r.chimney.offsetX;
        const cy = r.y - r.chimney.h;
        ctx.fillStyle = r.chimney.hit ? '#06d6a0' : '#9b2226';
        ctx.fillRect(cx, cy, r.chimney.w, r.chimney.h);
        // Chimney rim
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(cx - 3, cy - 4, r.chimney.w + 6, 7);

        // Target glow if not hit yet
        if (!r.chimney.hit) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 209, 102, 0.75)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx + r.chimney.w / 2, cy - 10, 10, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  private drawGifts(): void {
    const ctx = this.ctx;
    for (const g of this.gifts) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.rot);
      ctx.fillStyle = g.color;
      ctx.fillRect(-10, -10, 20, 20);
      ctx.fillStyle = g.ribbon;
      ctx.fillRect(-2, -10, 4, 20);
      ctx.fillRect(-10, -2, 20, 4);
      ctx.restore();
    }
  }

  private drawObstacles(): void {
    const ctx = this.ctx;
    for (const o of this.obstacles) {
      ctx.save();
      ctx.translate(o.x, o.y);
      if (o.kind === 'cloud') {
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.arc(-14, 4, 13, 0, Math.PI * 2);
        ctx.arc(14, 4, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚡', 0, 6);
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(0, -22);
        ctx.lineTo(14, 18);
        ctx.lineTo(-14, 18);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawCollectibles(t: number): void {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const c of this.collectibles) {
      const cy = c.y + Math.sin(c.bobPhase) * 8;
      ctx.save();
      ctx.translate(c.x, cy);
      ctx.shadowColor = c.kind === 'snow' ? '#90e0ef' : '#ffd166';
      ctx.shadowBlur = 12;
      ctx.font = `${c.r * 1.7}px sans-serif`;
      const icon =
        c.kind === 'snow'
          ? '❄️'
          : c.kind === 'shield'
          ? '🛡️'
          : c.kind === 'magnet'
          ? '🧲'
          : '⭐';
      ctx.fillText(icon, 0, 0);
      ctx.restore();
    }
    void t;
  }

  private drawTrail(): void {
    const ctx = this.ctx;
    for (const tr of this.trail) {
      const alpha = (tr.life / 0.45) * 0.7;
      ctx.fillStyle =
        this.feverTimer > 0
          ? `hsla(${(tr.x * 2) % 360}, 90%, 65%, ${alpha})`
          : this.skin.trailColor.replace(/[\d.]+\)$/, `${alpha})`);
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, 4 + (tr.life / 0.45) * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawSanta(t: number): void {
    const ctx = this.ctx;
    if (this.invulnTimer > 0 && Math.floor(t * 16) % 2 === 0) return;

    ctx.save();
    ctx.translate(this.santaX, this.santaY);
    ctx.rotate(this.tilt);

    // Shield bubble
    if (this.hasShield || this.feverTimer > 0) {
      ctx.strokeStyle = this.feverTimer > 0 ? '#ffd166' : '#90e0ef';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(4, 0, 36, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sleigh runner
    ctx.strokeStyle = this.skin.accentColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-26, 16);
    ctx.lineTo(22, 16);
    ctx.quadraticCurveTo(32, 16, 30, 6);
    ctx.stroke();

    // Sleigh body
    ctx.fillStyle = this.skin.primaryColor;
    ctx.beginPath();
    ctx.roundRect(-24, -4, 46, 18, 6);
    ctx.fill();

    // Santa head & hat
    ctx.fillStyle = '#fde2c4';
    ctx.beginPath();
    ctx.arc(-4, -12, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef233c';
    ctx.beginPath();
    ctx.moveTo(-13, -15);
    ctx.lineTo(5, -15);
    ctx.lineTo(-6, -28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-6, -28, 3, 0, Math.PI * 2);
    ctx.fill();

    // Rudolph nose glow at front!
    ctx.fillStyle = '#8d5524';
    ctx.beginPath();
    ctx.ellipse(36, 2, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef233c';
    ctx.shadowColor = '#ef233c';
    ctx.shadowBlur = this.feverTimer > 0 ? 18 : 8;
    ctx.beginPath();
    ctx.arc(45, 2, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawParticles(): void {
    const ctx = this.ctx;
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawTexts(): void {
    const ctx = this.ctx;
    ctx.font = '900 16px sans-serif';
    ctx.textAlign = 'center';
    for (const txt of this.texts) {
      ctx.globalAlpha = Math.max(0, txt.life / txt.maxLife);
      ctx.fillStyle = txt.color;
      ctx.fillText(txt.text, txt.x, txt.y);
    }
    ctx.globalAlpha = 1;
  }
}
