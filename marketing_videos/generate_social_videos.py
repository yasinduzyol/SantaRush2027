import asyncio
import math
import os
import random
import subprocess
import wave
from pathlib import Path

import edge_tts
import numpy as np
from PIL import Image, ImageDraw, ImageFont

BASE_DIR = Path(__file__).resolve().parent
SESLI_DIR = BASE_DIR / "seslendirmeli"
MUZIKLI_DIR = BASE_DIR / "muzikli"
TMP_DIR = BASE_DIR / "_tmp"

for d in (SESLI_DIR, MUZIKLI_DIR, TMP_DIR):
    d.mkdir(parents=True, exist_ok=True)

W, H = 1080, 1920
FPS = 30


def get_font(size: int, bold: bool = True) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


FONT_HOOK = get_font(62, True)
FONT_SUB = get_font(42, True)
FONT_HUD = get_font(44, True)
FONT_POP = get_font(46, True)
FONT_CTA_BIG = get_font(76, True)
FONT_CTA_SM = get_font(40, True)


async def generate_tts(text: str, voice: str, out_path: Path) -> None:
    communicate = edge_tts.Communicate(text, voice, rate="+8%")
    await communicate.save(str(out_path))


def get_audio_duration(path: Path) -> float:
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return float(res.stdout.strip())


def write_wav(path: Path, samples: np.ndarray, sr: int = 44100) -> None:
    peak = np.max(np.abs(samples))
    if peak > 0:
        samples = samples / peak * 0.88
    pcm = (samples * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def synth_festive_music(out_path: Path, duration: float = 15.0, variant: int = 1) -> None:
    sr = 44100
    n = int(sr * duration)
    audio = np.zeros(n, dtype=np.float64)

    # Note frequencies
    notes = {
        "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00, "A4": 440.00, "B4": 493.88,
        "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.00, "C6": 1046.50,
    }

    if variant == 1:
        # Upbeat Jingle-inspired hyper melody (136 BPM -> eighth note ~ 0.22s)
        step = 0.21
        melody = [
            "E5", "E5", "E5", None, "E5", "E5", "E5", None,
            "E5", "G5", "C5", "D5", "E5", None, None, None,
            "F5", "F5", "F5", "F5", "F5", "E5", "E5", "E5",
            "E5", "D5", "D5", "E5", "D5", None, "G5", None,
        ]
        bass = ["C4", "C4", "G4", "G4", "F4", "F4", "G4", "G4"]
    else:
        # Midnight Countdown energetic synthwave holiday arpeggio
        step = 0.18
        melody = [
            "C5", "E5", "G5", "C6", "B4", "D5", "G5", "B4",
            "A4", "C5", "E5", "A5", "G4", "B4", "D5", "G5",
            "F5", "A5", "C6", "A5", "E5", "G5", "C6", "G5",
            "D5", "F5", "A5", "D5", "G5", "G5", "C6", None,
        ]
        bass = ["C4", "B4", "A4", "G4", "F4", "E4", "D4", "G4"]

    t_all = np.arange(n) / sr

    # Melody synth
    total_steps = int(duration / step) + 1
    for i in range(total_steps):
        note_name = melody[i % len(melody)]
        t0 = i * step
        start = int(t0 * sr)
        dur = step * 0.9
        end = min(n, start + int(dur * sr))
        if end <= start:
            continue
        lt = np.arange(end - start) / sr
        env = np.exp(-lt * 8.0) * np.minimum(lt / 0.008, 1.0)
        if note_name:
            f = notes[note_name]
            wave_sig = 0.6 * np.sin(2 * math.pi * f * lt) + 0.25 * np.sin(2 * math.pi * f * 2 * lt)
            audio[start:end] += wave_sig * env * 0.42

        # Bass every 2 steps
        if i % 2 == 0:
            bf = notes[bass[(i // 2) % len(bass)]] * 0.5
            b_end = min(n, start + int(step * 1.8 * sr))
            blt = np.arange(b_end - start) / sr
            b_env = np.exp(-blt * 4.0)
            audio[start:b_end] += np.tanh(1.5 * np.sin(2 * math.pi * bf * blt)) * b_env * 0.36

        # Kick on even beats, sleigh bell shimmer on odd beats
        if i % 2 == 0:
            k_end = min(n, start + int(0.11 * sr))
            klt = np.arange(k_end - start) / sr
            kf = 135 * np.exp(-klt * 24) + 45
            audio[start:k_end] += np.sin(2 * math.pi * kf * klt) * np.exp(-klt * 18) * 0.55
        else:
            s_end = min(n, start + int(0.08 * sr))
            slt = np.arange(s_end - start) / sr
            rng = np.random.default_rng(i + variant * 100)
            noise = rng.normal(0, 1, len(slt))
            shimmer = noise * np.sin(2 * math.pi * 6200 * slt) * np.exp(-slt * 35)
            audio[start:s_end] += shimmer * 0.22

    # Gentle fade in/out
    fade = int(0.3 * sr)
    audio[:fade] *= np.linspace(0, 1, fade)
    audio[-fade:] *= np.linspace(1, 0, fade)
    _ = t_all
    write_wav(out_path, audio, sr)


def draw_centered_pill(
    draw: ImageDraw.ImageDraw,
    y: int,
    text: str,
    font: ImageFont.FreeTypeFont | ImageFont.ImageFont,
    fill_bg: tuple[int, int, int, int],
    fill_text: tuple[int, int, int],
    border_color: tuple[int, int, int] | None = None,
) -> None:
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    pad_x, pad_y = 44, 24
    x0 = (W - tw) // 2 - pad_x
    y0 = y - pad_y
    x1 = (W + tw) // 2 + pad_x
    y1 = y + th + pad_y
    draw.rounded_rectangle([x0, y0, x1, y1], radius=34, fill=fill_bg, outline=border_color, width=4 if border_color else 0)
    draw.text(((W - tw) // 2, y - 4), text, font=font, fill=fill_text)


def render_gameplay_video(
    out_mp4: Path,
    audio_path: Path,
    duration: float,
    hook_top: str,
    hook_mid: str,
    cta_title: str,
    cta_sub: str,
    turbo_from: float = 5.5,
    sleigh_color: tuple[int, int, int] = (239, 35, 60),
    seed: int = 42,
) -> None:
    rng = random.Random(seed)
    total_frames = int(duration * FPS)

    stars = [(rng.randint(20, W - 20), rng.randint(40, int(H * 0.55)), rng.randint(2, 5), rng.random() * 6.28) for _ in range(55)]
    snow = [[rng.randint(0, W), rng.randint(0, H), rng.randint(3, 7), rng.uniform(110, 230)] for _ in range(65)]

    # Pre-build rooftops stream
    rooftops = []
    rx = 0
    for i in range(40):
        rw = rng.randint(220, 340)
        ry = rng.randint(int(H * 0.67), int(H * 0.77))
        col = rng.choice([(27, 38, 59), (43, 45, 66), (29, 53, 87)])
        chim_x = rng.randint(50, rw - 110)
        rooftops.append({"x": float(rx), "w": rw, "y": ry, "col": col, "chim_x": chim_x, "hit": False})
        rx += rw + rng.randint(35, 70)

    gifts = []
    particles = []
    popups = []
    score = 0
    combo = 1
    next_drop_t = 0.8

    cmd = [
        "ffmpeg",
        "-y",
        "-f",
        "rawvideo",
        "-vcodec",
        "rawvideo",
        "-s",
        f"{W}x{H}",
        "-pix_fmt",
        "rgb24",
        "-r",
        str(FPS),
        "-i",
        "-",
        "-i",
        str(audio_path),
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "20",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-shortest",
        str(out_mp4),
    ]

    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    assert proc.stdin is not None

    santa_x = 270
    santa_base_y = int(H * 0.42)

    for frame_idx in range(total_frames):
        t = frame_idx / FPS
        dt = 1.0 / FPS
        is_turbo = t >= turbo_from and t < duration - 2.4
        speed = 560.0 if is_turbo else 390.0

        # Sky background
        img = Image.new("RGB", (W, H), (7, 11, 30))
        draw = ImageDraw.Draw(img, "RGBA")

        # Aurora ribbon
        aur_alpha = 115 if is_turbo else 60
        aur_pts = []
        for x in range(0, W + 90, 90):
            ay = 260 + int(math.sin(x * 0.006 + t * 2.2) * 55)
            aur_pts.append((x, ay))
        aur_pts.extend([(W, 470), (0, 470)])
        draw.polygon(aur_pts, fill=(6, 214, 160, aur_alpha))

        # Moon
        draw.ellipse([W - 220, 180, W - 90, 310], fill=(255, 243, 176, 255))

        # Stars
        for sx, sy, sr_px, phase in stars:
            a = int(110 + 140 * abs(math.sin(t * 2.5 + phase)))
            draw.ellipse([sx - sr_px, sy - sr_px, sx + sr_px, sy + sr_px], fill=(255, 255, 255, a))

        # Rooftops & Chimneys
        for r in rooftops:
            r["x"] -= speed * dt
            if r["x"] + r["w"] < -50:
                max_x = max(o["x"] + o["w"] for o in rooftops)
                r["x"] = max_x + rng.randint(40, 75)
                r["hit"] = False

            x0, y0, rw = int(r["x"]), int(r["y"]), r["w"]
            if x0 > W + 50 or x0 + rw < -50:
                continue

            draw.rectangle([x0, y0, x0 + rw, H], fill=r["col"] + (255,))
            draw.rounded_rectangle([x0 - 8, y0 - 12, x0 + rw + 8, y0 + 14], radius=10, fill=(241, 245, 249, 255))

            # Windows
            for wx in range(x0 + 28, x0 + rw - 42, 54):
                draw.rectangle([wx, y0 + 44, wx + 28, y0 + 80], fill=(255, 209, 102, 230))

            # Chimney
            cx = x0 + r["chim_x"]
            cy = y0 - 64
            chim_col = (6, 214, 160, 255) if r["hit"] else (155, 34, 38, 255)
            draw.rectangle([cx, cy, cx + 68, y0], fill=chim_col)
            draw.rectangle([cx - 6, cy - 10, cx + 74, cy + 6], fill=(248, 250, 252, 255))

        # Auto-drop gift when near an unhit chimney
        if t >= next_drop_t:
            for r in rooftops:
                cx = r["x"] + r["chim_x"] + 34
                if not r["hit"] and santa_x + 20 <= cx <= santa_x + 170:
                    gifts.append({"x": float(santa_x + 25), "y": float(santa_base_y + 35), "vx": 110.0, "vy": 260.0, "alive": True})
                    next_drop_t = t + 0.35
                    break

        # Update gifts
        for g in gifts:
            if not g["alive"]:
                continue
            g["vy"] += 1100.0 * dt
            g["x"] += g["vx"] * dt
            g["y"] += g["vy"] * dt

            for r in rooftops:
                cx = r["x"] + r["chim_x"]
                cy = r["y"] - 64
                if not r["hit"] and cx - 20 <= g["x"] <= cx + 88 and g["y"] >= cy - 12:
                    r["hit"] = True
                    g["alive"] = False
                    combo = min(combo + 1, 10)
                    pts = 150 * combo * (2 if is_turbo else 1)
                    score += pts
                    popups.append({"x": int(cx + 34), "y": int(cy - 30), "txt": f"MÜKEMMEL +{pts}", "life": 0.9})
                    for _ in range(18):
                        ang = rng.uniform(0, 6.28)
                        spd = rng.uniform(90, 320)
                        particles.append([cx + 34, cy, math.cos(ang) * spd, math.sin(ang) * spd - 80, 0.7, (255, 209, 102)])
                    break
            if g["y"] > H:
                g["alive"] = False

            if g["alive"]:
                gx, gy = int(g["x"]), int(g["y"])
                draw.rectangle([gx - 18, gy - 18, gx + 18, gy + 18], fill=(239, 35, 60, 255))
                draw.rectangle([gx - 4, gy - 18, gx + 4, gy + 18], fill=(255, 209, 102, 255))
                draw.rectangle([gx - 18, gy - 4, gx + 18, gy + 4], fill=(255, 209, 102, 255))

        gifts = [g for g in gifts if g["alive"]]

        # Santa & Sleigh
        sy = santa_base_y + int(math.sin(t * 5.0) * 18)
        if is_turbo:
            draw.ellipse([santa_x - 105, sy - 70, santa_x + 125, sy + 75], outline=(255, 209, 102, 220), width=6)
            # Rainbow trail
            for ti in range(8):
                tx = santa_x - 65 - ti * 26
                hue_cols = [(239, 35, 60), (255, 159, 28), (255, 209, 102), (6, 214, 160), (0, 187, 249)]
                tc = hue_cols[(frame_idx + ti) % len(hue_cols)]
                draw.ellipse([tx - 14, sy + 4, tx + 14, sy + 32], fill=tc + (190,))

        # Sleigh runner & body
        draw.line([(santa_x - 60, sy + 42), (santa_x + 55, sy + 42)], fill=(255, 209, 102, 255), width=8)
        draw.rounded_rectangle([santa_x - 56, sy - 6, santa_x + 52, sy + 36], radius=14, fill=sleigh_color + (255,))
        # Santa
        draw.ellipse([santa_x - 24, sy - 42, santa_x + 18, sy], fill=(253, 226, 196, 255))
        draw.polygon([(santa_x - 26, sy - 30), (santa_x + 20, sy - 30), (santa_x - 6, sy - 68)], fill=(239, 35, 60, 255))
        draw.ellipse([santa_x - 14, sy - 76, santa_x + 2, sy - 60], fill=(255, 255, 255, 255))
        # Rudolph & Glowing Nose
        draw.ellipse([santa_x + 68, sy - 2, santa_x + 114, sy + 28], fill=(141, 85, 36, 255))
        draw.ellipse([santa_x + 108, sy + 4, santa_x + 128, sy + 24], fill=(239, 35, 60, 255))

        # Particles & Popups
        next_parts = []
        for p in particles:
            p[0] += p[2] * dt
            p[1] += p[3] * dt
            p[3] += 400 * dt
            p[4] -= dt
            if p[4] > 0:
                alpha = int(255 * (p[4] / 0.7))
                draw.ellipse([int(p[0]) - 6, int(p[1]) - 6, int(p[0]) + 6, int(p[1]) + 6], fill=p[5] + (alpha,))
                next_parts.append(p)
        particles = next_parts

        next_pops = []
        for pop in popups:
            pop["y"] -= int(85 * dt)
            pop["life"] -= dt
            if pop["life"] > 0:
                draw.text((pop["x"] - 140, pop["y"]), pop["txt"], font=FONT_POP, fill=(255, 209, 102, 255))
                next_pops.append(pop)
        popups = next_pops

        # Snowfall
        for f in snow:
            f[1] += f[3] * dt
            if f[1] > H:
                f[1] = -10
                f[0] = rng.randint(0, W)
            draw.ellipse([f[0] - f[2], f[1] - f[2], f[0] + f[2], f[1] + f[2]], fill=(255, 255, 255, 200))

        # Top HUD & Viral Hook Overlay
        score_txt = f"SKOR: {score:,}".replace(",", ".")
        draw.rounded_rectangle([40, 80, 420, 165], radius=30, fill=(10, 16, 40, 210), outline=(255, 209, 102, 180), width=3)
        draw.text((70, 98), score_txt, font=FONT_HUD, fill=(255, 255, 255))

        draw.rounded_rectangle([W - 350, 80, W - 40, 165], radius=30, fill=(239, 35, 60, 220))
        draw.text((W - 315, 98), f"x{combo} COMBO!", font=FONT_HUD, fill=(255, 255, 255))

        if t < 4.5:
            draw_centered_pill(draw, 220, hook_top, FONT_HOOK, (13, 21, 48, 225), (255, 209, 102), (255, 209, 102))
        elif t < duration - 2.6:
            txt = "RUDOLPH TURBO AKTİF! 2X" if is_turbo else hook_mid
            col = (239, 35, 60, 235) if is_turbo else (13, 21, 48, 225)
            draw_centered_pill(draw, 220, txt, FONT_SUB, col, (255, 255, 255), (255, 209, 102))
        else:
            # End CTA card
            draw.rectangle([0, 0, W, H], fill=(7, 11, 30, 195))
            draw_centered_pill(draw, 720, cta_title, FONT_CTA_BIG, (239, 35, 60, 255), (255, 255, 255), (255, 209, 102))
            draw_centered_pill(draw, 910, cta_sub, FONT_CTA_SM, (255, 209, 102, 255), (11, 16, 38))
            draw_centered_pill(draw, 1080, "iOS  •  ANDROID  •  WEB", FONT_SUB, (13, 21, 48, 240), (144, 224, 239), (144, 224, 239))

        # Bottom persistent watermark
        draw_centered_pill(draw, H - 170, "SANTA RUSH 2027 • HEMEN OYNA", FONT_SUB, (10, 16, 40, 210), (255, 255, 255))

        proc.stdin.write(img.tobytes())

    proc.stdin.close()
    stderr_out = proc.stderr.read().decode("utf-8", errors="ignore")
    ret = proc.wait()
    if ret != 0:
        raise RuntimeError(f"FFmpeg failed ({ret}): {stderr_out[-500:]}")


async def main() -> None:
    # 1. Generate Voiceovers
    vo1 = TMP_DIR / "vo_meydan_okuma.mp3"
    vo2 = TMP_DIR / "vo_rudolph_turbo.mp3"
    await generate_tts(
        "Yılbaşına sadece yirmi altı gün kaldı! Santa Rush iki bin yirmi yedide çatıdan çatıya hediye yağdır, Rudolph Turboyu aç! İlk elli bin puanı sen geç, arkadaşına meydan oku! Link bioda, hemen ücretsiz oyna!",
        "tr-TR-AhmetNeural",
        vo1,
    )
    await generate_tts(
        "Komboları art arda yakaladığın an Rudolph Turbo açılıyor ve ekran resmen çıldırıyor! İndirme yok, bekleme yok, tek tıkla tarayıcıdan ya da mobilden hemen oyna!",
        "tr-TR-EmelNeural",
        vo2,
    )

    d1 = max(10.0, get_audio_duration(vo1) + 0.6)
    d2 = max(10.0, get_audio_duration(vo2) + 0.6)

    # 2. Synthesize Festive Music Tracks
    mus1 = TMP_DIR / "jingle_hyper.wav"
    mus2 = TMP_DIR / "midnight_countdown.wav"
    synth_festive_music(mus1, duration=14.0, variant=1)
    synth_festive_music(mus2, duration=14.0, variant=2)

    # 3. Render Seslendirmeli Videos
    render_gameplay_video(
        SESLI_DIR / "01_meydan_okuma_sesli.mp4",
        vo1,
        d1,
        "YILBAŞINA 26 GÜN KALDI!",
        "HEDİYELERİ BACAYA BIRAK!",
        "SANTA RUSH 2027",
        "SKORUMU GEÇEBİLİR MİSİN?",
        turbo_from=5.2,
        sleigh_color=(239, 35, 60),
        seed=101,
    )
    render_gameplay_video(
        SESLI_DIR / "02_rudolph_turbo_sesli.mp4",
        vo2,
        d2,
        "BU KOMBOLARA DİKKAT!",
        "RUDOLPH TURBO'YU AÇ!",
        "HEMEN OYNA!",
        "LİNK BİODA • ÜCRETSİZ",
        turbo_from=3.8,
        sleigh_color=(0, 187, 249),
        seed=202,
    )

    # 4. Render Müzikli Videos
    render_gameplay_video(
        MUZIKLI_DIR / "01_jingle_hyper_muzikli.mp4",
        mus1,
        14.0,
        "YILBAŞININ EN HIZLI OYUNU!",
        "TEK DOKUNUŞLA HEDİYE YAĞDIR!",
        "SANTA RUSH 2027",
        "ARKADAŞINA MEYDAN OKU!",
        turbo_from=5.0,
        sleigh_color=(6, 214, 160),
        seed=303,
    )
    render_gameplay_video(
        MUZIKLI_DIR / "02_gece_yarisi_countdown_muzikli.mp4",
        mus2,
        14.0,
        "2027 GERİ SAYIMI BAŞLADI!",
        "ALTIN KIZAĞI KİM AÇACAK?",
        "MUTLU YILLAR 2027!",
        "ŞİMDİ ÜCRETSİZ OYNA!",
        turbo_from=4.5,
        sleigh_color=(255, 209, 102),
        seed=404,
    )
    print("ALL 4 SOCIAL VIDEOS GENERATED SUCCESSFULLY!")


if __name__ == "__main__":
    asyncio.run(main())
