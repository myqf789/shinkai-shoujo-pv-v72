/**
 * 60fps Opus 5.6 Graphic-Editorial & Blender 3D Scene Director (Shinkai Shoujo v6).
 * First-principles redesign:
 *   - Purges ALL template clutter (hex/circle portals, acoustic equalizer bars, rainbow splits,
 *     glowing bubble/snow bokeh sprites, screen-blend double-exposure muddiness, finale cards).
 *   - Strictly ZERO Math.sin/Math.cos inside render() or _draw*() (static constructor precompute only).
 *   - 6 unified Swiss-Japanese editorial modes:
 *       1. editorial_full   : Cold-graded AI canvas + subtle compass/text-side scrim + optional lens
 *       2. editorial_frame  : 1640x860 matte gallery viewport (#1A2230 slate or #ECECE8 paper-white)
 *       3. editorial_diptych: Clean vertical/slanted matte-vs-portrait editorial split
 *       4. opus_geo_burst   : Pure-code high-speed 3D perspective architectural blades + orbital rings + beat impact
 *       5. blender_clean    : Pure uncluttered Blender 3D underwater/dawn render unified by cold LUT
 *       6. opus_paper_grid  : Paper-white (#ECECE8) 2x2 editorial photo spread with #101B2E navy typography
 */

(function (global) {
  "use strict";

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  const GRADE_TINTS = {
    abyss:        [0.95, 0.99, 1.05],
    emerald:      [0.93, 1.00, 1.04],
    prism_violet: [0.97, 0.98, 1.05],
    noir_ice:     [0.92, 0.96, 1.04],
    moon_silver:  [0.97, 1.00, 1.04],
    dawn_gold:    [1.01, 1.02, 1.03],
  };

  const OPUS_BURST_PALETTE = [
    "#F2F4F8",
    "#2C63B8",
    "#0E1626",
    "#78B2E4",
    "#1A396B",
  ];

  const SWATCH_COLORS = ["#0D1524", "#265392", "#5D8AC4", "#B8C8DC", "#ECECE8"];

  const FRAME_X = 140;
  const FRAME_Y = 110;
  const FRAME_W = 1640;
  const FRAME_H = 860;
  const FRAME_GL_RECT = [
    FRAME_X / 1920,
    1.0 - (FRAME_Y + FRAME_H) / 1080,
    (FRAME_X + FRAME_W) / 1920,
    1.0 - FRAME_Y / 1080,
  ];

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  class BlenderClipCache {
    constructor(manifest) {
      this.clips = (manifest && manifest.clips) || {};
      this.lru = new Map();
      this.inflight = new Map();
      this.maxEntries = 12;
    }

    _resolveFrameUrl(clipId, clipTimeSec) {
      const meta = this.clips[clipId];
      if (!meta || !meta.frames) return null;
      const idx = clamp(Math.floor(Math.max(0, clipTimeSec) * (meta.fps || 30)) + 1, 1, meta.frames);
      const key = `${clipId}:${idx}`;
      const pad = String(idx).padStart(5, "0");
      const url = `/assets/blender/${meta.dir || clipId}/f_${pad}.jpg`;
      return { key, idx, url, maxFrames: meta.frames };
    }

    _putLru(key, bmp) {
      if (this.lru.has(key)) {
        const old = this.lru.get(key);
        this.lru.delete(key);
        if (old && old !== bmp && typeof old.close === "function") old.close();
      }
      this.lru.set(key, bmp);
      while (this.lru.size > this.maxEntries) {
        const oldestKey = this.lru.keys().next().value;
        const oldestBmp = this.lru.get(oldestKey);
        this.lru.delete(oldestKey);
        if (oldestBmp && typeof oldestBmp.close === "function") {
          oldestBmp.close();
        }
      }
    }

    _fetchBitmap(key, url) {
      if (this.lru.has(key)) {
        const bmp = this.lru.get(key);
        this.lru.delete(key);
        this.lru.set(key, bmp);
        return Promise.resolve(bmp);
      }
      if (this.inflight.has(key)) {
        return this.inflight.get(key);
      }
      const p = fetch(url)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status} loading ${url}`);
          return res.blob();
        })
        .then((blob) => createImageBitmap(blob))
        .then((bmp) => {
          this.inflight.delete(key);
          this._putLru(key, bmp);
          return bmp;
        })
        .catch((err) => {
          this.inflight.delete(key);
          throw err;
        });
      this.inflight.set(key, p);
      return p;
    }

    async getFrame(clipId, clipTimeSec) {
      const info = this._resolveFrameUrl(clipId, clipTimeSec);
      if (!info) return null;
      const bmp = await this._fetchBitmap(info.key, info.url);
      const meta = this.clips[clipId];
      for (let d = 1; d <= 2; d++) {
        const nextIdx = info.idx + d;
        if (nextIdx <= info.maxFrames) {
          const nextKey = `${clipId}:${nextIdx}`;
          if (!this.lru.has(nextKey) && !this.inflight.has(nextKey)) {
            const nextUrl = `/assets/blender/${meta.dir || clipId}/f_${String(nextIdx).padStart(5, "0")}.jpg`;
            this._fetchBitmap(nextKey, nextUrl).catch(() => {});
          }
        }
      }
      return bmp;
    }
  }

  class SceneDirector {
    constructor(assets) {
      this.arts = assets.arts;
      this.sections = assets.sections;
      this.textalive = assets.textalive;
      this.features = assets.features;
      this.duration = assets.textalive.track.duration_s || 217.9889;
      this.blenderCache = new BlenderClipCache(assets.blenderManifest);
      this.burstArtCache = {};

      this._initBeatWarp();
      this._initOpusGeo();
    }

    _getBurstArt(artId, tintHex, filterStr) {
      const id = artId || 6;
      const key = `${id}_${tintHex}_${filterStr}`;
      if (this.burstArtCache[key]) return this.burstArtCache[key];
      const img = this.arts[id];
      if (!img) return null;
      const w = Math.min(1280, img.width || 1280);
      const h = Math.round(w * ((img.height || 720) / Math.max(1, img.width || 1280)));
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const octx = off.getContext("2d", { alpha: false });
      octx.save();
      if (filterStr) octx.filter = filterStr;
      octx.drawImage(img, 0, 0, w, h);
      octx.restore();
      octx.save();
      octx.globalCompositeOperation = "multiply";
      octx.fillStyle = tintHex;
      octx.fillRect(0, 0, w, h);
      octx.restore();
      this.burstArtCache[key] = off;
      return off;
    }

    _initBeatWarp() {
      const f = this.features || {};
      const fps = f.fps || 60;
      const n = f.n_frames || 0;
      this.beatWarpFps = fps;
      this.beatWarp = new Float32Array(Math.max(1, n));
      let acc = 0;
      for (let i = 0; i < n; i++) {
        this.beatWarp[i] = acc;
        const bp = (f.beat_pulse && f.beat_pulse[i]) || 0;
        acc += (1.0 + 2.2 * bp * bp) / fps;
      }
    }

    _sampleBeatWarp(t) {
      const bw = this.beatWarp;
      if (!bw || bw.length < 2) return t;
      const fps = this.beatWarpFps || 60;
      const pos = clamp(t * fps, 0, bw.length - 1.0001);
      const i0 = Math.floor(pos);
      const frac = pos - i0;
      return lerp(bw[i0], bw[Math.min(bw.length - 1, i0 + 1)], frac);
    }

    _initOpusGeo() {
      const rand = mulberry32(20260901);

      // 42 precomputed 3D architectural burst blades (slender Opus shards, strictly zero sin/cos during render)
      this.burstBlades = [];
      for (let i = 0; i < 42; i++) {
        const baseA = (i / 42) * Math.PI * 2 + (rand() - 0.5) * 0.08;
        const spread = 0.014 + rand() * 0.028;
        this.burstBlades.push({
          cosA: Math.cos(baseA - spread * 0.5),
          sinA: Math.sin(baseA - spread * 0.5),
          cosB: Math.cos(baseA + spread * 0.5),
          sinB: Math.sin(baseA + spread * 0.5),
          zOff: rand(),
          speed: 0.72 + rand() * 0.65,
          innerR: 0.62 + rand() * 0.45,
          outerR: 0.86 + rand() * 0.36,
          colorIdx: i % OPUS_BURST_PALETTE.length,
        });
      }

      // 72 precomputed compass ticks for minimalist Swiss-Japanese astrolabe accents
      this.compassTicks = [];
      for (let i = 0; i < 72; i++) {
        const ang = (i / 72) * Math.PI * 2;
        this.compassTicks.push({
          cx: Math.cos(ang),
          sy: Math.sin(ang),
          major: i % 6 === 0,
        });
      }

      // 24 tiny crisp 2px architectural specks (replaces bubbly bokeh & glow snow)
      this.dust = [];
      for (let i = 0; i < 24; i++) {
        this.dust.push({
          x0: rand() * 1920,
          y0: rand() * 1080,
          vx: (rand() - 0.5) * 8,
          vy: -12 - rand() * 18,
          size: rand() > 0.65 ? 3 : 2,
          alpha: 0.16 + rand() * 0.18,
        });
      }
    }

    _sampleFeature(t) {
      const f = this.features;
      const idx = clamp(Math.floor(t * (f.fps || 60)), 0, f.n_frames - 1);
      return {
        idx,
        rms: f.rms[idx] || 0,
        bass: f.bass[idx] || 0,
        mid: f.mid[idx] || 0,
        high: f.high[idx] || 0,
        flux: f.flux[idx] || 0,
        beat: f.beat_pulse[idx] || 0,
        isChorus: Boolean(f.is_chorus[idx]),
      };
    }

    _getSectionPair(t) {
      let curIdx = 0;
      for (let i = 0; i < this.sections.length; i++) {
        if (t >= this.sections[i].start) curIdx = i;
      }
      const cur = this.sections[curIdx];
      const prev = curIdx > 0 ? this.sections[curIdx - 1] : null;
      return { curIdx, cur, prev };
    }

    _clipTimeForSection(sec, t) {
      const dur = Math.max(0.05, sec.end - sec.start);
      const u = clamp((t - sec.start) / dur, 0, 1);
      const c0 = sec.clip_start || 0;
      const c1 = sec.clip_end || dur;
      return lerp(c0, c1, u);
    }

    _drawCoverArt(ctx, img, cx, cy, w, h, zoom, focalX = 0.5, focalY = 0.5) {
      if (!img) return;
      const imgAspect = img.width / img.height;
      const boxAspect = w / h;
      let sw, sh;
      if (imgAspect > boxAspect) {
        sh = img.height / zoom;
        sw = sh * boxAspect;
      } else {
        sw = img.width / zoom;
        sh = sw / boxAspect;
      }
      const sx = clamp(img.width * focalX - sw * 0.5, 0, Math.max(0, img.width - sw));
      const sy = clamp(img.height * focalY - sh * 0.5, 0, Math.max(0, img.height - sh));
      ctx.drawImage(img, sx, sy, sw, sh, cx - w * 0.5, cy - h * 0.5, w, h);
    }

    _drawArtInBox(ctx, img, sec, t, x, y, w, h, fx = 0.5, fy = 0.45) {
      if (!img) return;
      const AE = global.AEEase;
      const u = clamp((t - sec.start) / Math.max(0.05, sec.end - sec.start), 0, 1);
      const sr = AE.speedRamp(u, 0.22, 0.42);
      let zoom = 1.06;
      let shiftFx = 0;
      let shiftFy = 0;
      switch (sec.cam) {
        case "snap_dolly_in": zoom = lerp(1.03, 1.15, sr); break;
        case "dolly_out_settle": zoom = lerp(1.16, 1.03, sr); break;
        case "pan_left_track": zoom = 1.10; shiftFx = lerp(0.025, -0.025, sr); break;
        case "pan_right_track": zoom = 1.10; shiftFx = lerp(-0.025, 0.025, sr); break;
        case "tilt_ascend": zoom = 1.10; shiftFy = lerp(-0.022, 0.022, sr); break;
        case "tilt_descend": zoom = 1.10; shiftFy = lerp(0.022, -0.022, sr); break;
        default: zoom = lerp(1.03, 1.10, sr); break;
      }
      const roll =
        (sec.cam === "pan_left_track" || sec.cam === "dolly_out_settle")
          ? lerp(0.011, -0.011, sr)
          : lerp(-0.011, 0.011, sr);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.translate(x + w * 0.5, y + h * 0.5);
      ctx.rotate(roll);
      this._drawCoverArt(ctx, img, 0, 0, w, h, zoom, clamp(fx + shiftFx, 0.2, 0.8), clamp(fy + shiftFy, 0.2, 0.8));
      ctx.restore();
    }

    _drawTextLegibilityScrim(ctx, textSide, alphaMax = 0.52) {
      if (!textSide || textSide === "none") return;
      const x0 = textSide === "right" ? 1920 : 0;
      const x1 = textSide === "right" ? 780 : 1140;
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0.0, `rgba(10, 16, 28, ${alphaMax})`);
      g.addColorStop(0.65, `rgba(10, 16, 28, ${alphaMax * 0.42})`);
      g.addColorStop(1.0, "rgba(10, 16, 28, 0.0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1920, 1080);
    }

    _drawMinimalCompass(ctx, cx, cy, r, rotRad, alpha, strokeColor) {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotRad);
      ctx.strokeStyle = strokeColor || "rgba(255, 255, 255, 0.42)";

      ctx.globalAlpha = alpha * 0.45;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.28;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.36;
      ctx.setLineDash([18, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.restore();
    }

    _drawMinimalDust(ctx, t, sec) {
      if (sec.type === "opus_geo_burst" || sec.type === "opus_paper_grid") return;
      ctx.save();
      ctx.fillStyle = "#E6F0FA";
      for (let i = 0; i < this.dust.length; i++) {
        const d = this.dust[i];
        const px = ((d.x0 + d.vx * t) % 1920 + 1920) % 1920;
        const py = ((d.y0 + d.vy * t) % 1080 + 1080) % 1080;
        ctx.globalAlpha = d.alpha;
        ctx.fillRect(px, py, d.size, d.size);
      }
      ctx.restore();
    }

    // Mode 1: editorial_full
    _drawEditorialFull(ctx, sec, t, bmp, offsetX, offsetY) {
      const dt = Math.max(0, t - sec.start);
      const img = this.arts[sec.art];
      ctx.save();
      ctx.translate(offsetX || 0, offsetY || 0);
      ctx.fillStyle = "#0E1522";
      ctx.fillRect(0, 0, 1920, 1080);

      if (img) {
        this._drawArtInBox(ctx, img, sec, t, 0, 0, 1920, 1080, sec.fx ?? 0.5, sec.fy ?? 0.45);
      } else if (bmp) {
        ctx.drawImage(bmp, 0, 0, 1920, 1080);
      }

      this._drawTextLegibilityScrim(ctx, sec.textSide || "left", 0.56);

      if (sec.compassSide) {
        const cx = sec.compassSide === "left" ? 260 : 1650;
        const cy = 240;
        this._drawMinimalCompass(ctx, cx, cy, 96, dt * 0.18, 0.72, "rgba(232, 242, 255, 0.85)");
      }
      ctx.restore();
    }

    // Mode 2: editorial_frame (1640x860 matte gallery print mount with zero micro-text HUD)
    _drawEditorialFrame(ctx, sec, t, bmp, offsetX, offsetY) {
      const dt = Math.max(0, t - sec.start);
      const img = sec.art ? this.arts[sec.art] : null;
      const isPaperBorder = Boolean(sec.paperFrame);
      const borderBg = isPaperBorder ? "#ECECE8" : "#1A2230";
      const regColor = isPaperBorder ? "#101B2E" : "rgba(236, 242, 250, 0.72)";

      ctx.save();
      ctx.translate(offsetX || 0, offsetY || 0);

      // Draw inner clipped art/Blender inside 1640x860 viewport
      ctx.save();
      ctx.beginPath();
      ctx.rect(FRAME_X, FRAME_Y, FRAME_W, FRAME_H);
      ctx.clip();

      ctx.fillStyle = "#0E1522";
      ctx.fillRect(FRAME_X, FRAME_Y, FRAME_W, FRAME_H);
      if (bmp && !img) {
        ctx.drawImage(bmp, FRAME_X, FRAME_Y, FRAME_W, FRAME_H);
      } else if (img) {
        this._drawArtInBox(ctx, img, sec, t, FRAME_X, FRAME_Y, FRAME_W, FRAME_H, sec.fx ?? 0.5, sec.fy ?? 0.42);
      }

      if (sec.textSide && sec.textSide !== "none") {
        const gx0 = sec.textSide === "right" ? FRAME_X + FRAME_W : FRAME_X;
        const gx1 = sec.textSide === "right" ? FRAME_X + 680 : FRAME_X + 960;
        const g = ctx.createLinearGradient(gx0, 0, gx1, 0);
        g.addColorStop(0.0, "rgba(10, 16, 28, 0.58)");
        g.addColorStop(1.0, "rgba(10, 16, 28, 0.0)");
        ctx.fillStyle = g;
        ctx.fillRect(FRAME_X, FRAME_Y, FRAME_W, FRAME_H);
      }

      if (sec.compassSide) {
        const cx = sec.compassSide === "left" ? 310 : 1590;
        this._drawMinimalCompass(ctx, cx, 275, 84, dt * 0.20, 0.65, "rgba(232, 242, 255, 0.85)");
      }
      ctx.restore();

      // Matte gallery border framing viewport cleanly (exact colors outside uViewportRect)
      ctx.fillStyle = borderBg;
      ctx.fillRect(0, 0, 1920, FRAME_Y);
      ctx.fillRect(0, FRAME_Y + FRAME_H, 1920, 1080 - (FRAME_Y + FRAME_H));
      ctx.fillRect(0, FRAME_Y, FRAME_X, FRAME_H);
      ctx.fillRect(FRAME_X + FRAME_W, FRAME_Y, 1920 - (FRAME_X + FRAME_W), FRAME_H);

      // Subtle inner hairline + 4 minimal L-crop ticks + top-center crosshair (ZERO text)
      ctx.save();
      ctx.strokeStyle = regColor;
      ctx.globalAlpha = isPaperBorder ? 0.35 : 0.25;
      ctx.lineWidth = 1.0;
      ctx.strokeRect(FRAME_X + 0.5, FRAME_Y + 0.5, FRAME_W - 1, FRAME_H - 1);

      ctx.globalAlpha = isPaperBorder ? 0.72 : 0.55;
      const tk = 14;
      const ox0 = FRAME_X - 8, oy0 = FRAME_Y - 8;
      const ox1 = FRAME_X + FRAME_W + 8, oy1 = FRAME_Y + FRAME_H + 8;
      ctx.beginPath();
      ctx.moveTo(ox0, oy0 + tk); ctx.lineTo(ox0, oy0); ctx.lineTo(ox0 + tk, oy0);
      ctx.moveTo(ox1 - tk, oy0); ctx.lineTo(ox1, oy0); ctx.lineTo(ox1, oy0 + tk);
      ctx.moveTo(ox0, oy1 - tk); ctx.lineTo(ox0, oy1); ctx.lineTo(ox0 + tk, oy1);
      ctx.moveTo(ox1 - tk, oy1); ctx.lineTo(ox1, oy1); ctx.lineTo(ox1, oy1 - tk);

      // Top-center tiny crosshair ⊕
      ctx.moveTo(950, 56); ctx.lineTo(970, 56);
      ctx.moveTo(960, 46); ctx.lineTo(960, 66);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(960, 56, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Bottom-left 5 small editorial swatch squares (ref_44s / ref_64s signature, zero labels)
      for (let i = 0; i < SWATCH_COLORS.length; i++) {
        ctx.fillStyle = SWATCH_COLORS[i];
        ctx.fillRect(FRAME_X + i * 18, 1016, 11, 11);
        ctx.strokeStyle = isPaperBorder ? "rgba(16, 27, 46, 0.35)" : "rgba(255, 255, 255, 0.25)";
        ctx.lineWidth = 0.8;
        ctx.strokeRect(FRAME_X + i * 18, 1016, 11, 11);
      }

      ctx.restore();
    }

    // Mode 4: opus_geo_burst (grid4 rows 3-5 & grid5 rows 1-4 high-energy 3D geometric burst)
    _drawOpusGeoBurst(ctx, sec, t, feat, offsetX, offsetY) {
      const AE = global.AEEase;
      const dt = Math.max(0, t - sec.start);
      const dur = Math.max(0.08, sec.end - sec.start);
      const u = clamp(dt / dur, 0, 1);
      const subMode = sec.subMode || "tunnel";
      const img = this.arts[sec.art || 6];

      ctx.save();
      ctx.translate(offsetX || 0, offsetY || 0);

      if (subMode === "impact") {
        // 2-frame graphic paper-white flash -> uncut high-contrast cobalt punch-zoom snap (zero horizontal lines)
        if (dt < 0.065) {
          ctx.fillStyle = "#ECECE8";
          ctx.fillRect(0, 0, 1920, 1080);
          ctx.strokeStyle = "#1E4B94";
          ctx.lineWidth = 2.5;
          ctx.strokeRect(780, 360, 360, 360);
          ctx.fillStyle = "#2C63B8";
          ctx.fillRect(928, 508, 64, 64);
          ctx.restore();
          return;
        }
        ctx.fillStyle = "#0E1626";
        ctx.fillRect(0, 0, 1920, 1080);
        const snap = AE.expoOut(clamp((dt - 0.065) / Math.max(0.05, dur - 0.065) * 1.4, 0, 1));
        if (img) {
          const bImg = this._getBurstArt(sec.art, "#5B95E0", "grayscale(1) contrast(1.38)") || img;
          const tilt = (1.0 - snap) * 0.018 * (sec.textSide === "right" ? -1 : 1);
          ctx.save();
          ctx.translate(960, 540);
          ctx.rotate(tilt);
          ctx.translate(-960, -540);
          this._drawCoverArt(
            ctx,
            bImg,
            960,
            540,
            1920,
            1080,
            lerp(1.26, 1.04, snap),
            sec.fx ?? 0.5,
            sec.fy ?? 0.44
          );
          ctx.restore();
        }
        this._drawTextLegibilityScrim(ctx, sec.textSide || "left", 0.58);
        ctx.restore();
        return;
      }

      if (subMode === "orbital") {
        // Cobalt sweep + giant concentric orbital calipers + brief graphic portrait flash
        ctx.fillStyle = "#08101E";
        ctx.fillRect(0, 0, 1920, 1080);

        if (img) {
          const bImg = this._getBurstArt(sec.art || 6, "#3E79CA", "grayscale(0.75) contrast(1.22)") || img;
          ctx.save();
          ctx.globalAlpha = 0.72;
          this._drawCoverArt(
            ctx,
            bImg,
            lerp(900, 1040, u),
            540,
            1920,
            1080,
            lerp(1.12, 1.24, u),
            sec.fx ?? 0.54,
            sec.fy ?? 0.42
          );
          ctx.restore();
        }

        // Fast horizontal graphic motion stripes (grid5 row 2 col 1)
        const stripeSlide = AE.expoOut(clamp((dt % 0.65) / 0.35, 0, 1));
        ctx.fillStyle = "rgba(242, 244, 248, 0.16)";
        for (let i = 0; i < 6; i++) {
          const sy = 140 + i * 165;
          const sw = 620 + (i % 3) * 260;
          const sx = lerp(-900, 2000, stripeSlide);
          ctx.fillRect(sx - i * 140, sy, sw, 18);
        }

        // Crisp concentric graduated CAD orbital rings slicing across frame (Opus 5.6 telemetry style)
        const warpT = this._sampleBeatWarp(t);
        const cx = sec.textSide === "right" ? 560 : 1280;
        const cy = 540;
        const rot = (warpT - this._sampleBeatWarp(sec.start)) * 0.62;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.strokeStyle = "#F2F4F8";

        ctx.globalAlpha = 0.88;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.arc(0, 0, 290, 0.15, Math.PI * 1.18);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 290, Math.PI * 1.34, Math.PI * 1.88);
        ctx.stroke();

        ctx.globalAlpha = 0.56;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 388, -0.35, Math.PI * 1.15);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 224, 0.50, Math.PI * 1.92);
        ctx.stroke();

        // Sleek segmented orbital arc (zero ruler ticks)
        ctx.globalAlpha = 0.52;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([28, 14]);
        ctx.beginPath();
        ctx.arc(0, 0, 342, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Orthogonal radial calibration hairlines
        ctx.globalAlpha = 0.36;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(-430, 0); ctx.lineTo(-190, 0);
        ctx.moveTo(190, 0);  ctx.lineTo(430, 0);
        ctx.moveTo(0, -430); ctx.lineTo(0, -190);
        ctx.moveTo(0, 190);  ctx.lineTo(0, 430);
        ctx.stroke();
        ctx.restore();

        this._drawTextLegibilityScrim(ctx, sec.textSide || "left", 0.62);
        ctx.restore();
        return;
      }

      // subMode === "tunnel": High-speed 3D perspective architectural blade burst (grid4 & grid5 signature)
      const warpT = this._sampleBeatWarp(t);
      ctx.fillStyle = "#0B1322";
      ctx.fillRect(0, 0, 1920, 1080);

      // Subtle high-contrast cobalt portrait echo inside the deep tunnel core (cached zero per-frame filter)
      if (img) {
        const bImg = this._getBurstArt(sec.art || 6, "#2A60B0", "grayscale(1) contrast(1.42)") || img;
        ctx.save();
        ctx.globalAlpha = 0.34 + feat.beat * 0.16;
        this._drawCoverArt(ctx, bImg, 960, 540, 1920, 1080, lerp(1.04, 1.24, u), sec.fx ?? 0.55, sec.fy ?? 0.38);
        ctx.restore();
      }

      // Monotonic vanishing point drift away from text zone
      const vxBase = sec.textSide === "right" ? 560 : 1220;
      const vx = lerp(vxBase - 110, vxBase + 90, AE.quartOut(u));
      const vy = lerp(490, 440, u);

      // Project 42 slender architectural blades outward from vanishing point with beat surge
      for (let i = 0; i < this.burstBlades.length; i++) {
        const b = this.burstBlades[i];
        const z = (b.zOff + warpT * b.speed) % 1.0;
        const p = z * z * z;
        const rIn = lerp(38, 1280, p) * b.innerR;
        const rOut = lerp(95, 1950, p) * b.outerR;

        ctx.save();
        ctx.fillStyle = OPUS_BURST_PALETTE[b.colorIdx];
        ctx.globalAlpha = clamp(3.8 * z * (1.0 - z * 0.45), 0.24, 0.92);
        ctx.beginPath();
        ctx.moveTo(vx + b.cosA * rIn, vy + b.sinA * rIn);
        ctx.lineTo(vx + b.cosB * rIn, vy + b.sinB * rIn);
        ctx.lineTo(vx + b.cosB * rOut, vy + b.sinB * rOut);
        ctx.lineTo(vx + b.cosA * rOut, vy + b.sinA * rOut);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Concentric perspective diamond/square CAD tunnel wireframes
      ctx.save();
      ctx.strokeStyle = "#F2F4F8";
      ctx.lineWidth = 1.4;
      for (let k = 0; k < 4; k++) {
        const kz = (k * 0.25 + warpT * 0.65) % 1.0;
        const s = lerp(65, 920, kz * kz);
        ctx.save();
        ctx.translate(vx, vy);
        ctx.rotate(0.28 + kz * 0.55);
        ctx.globalAlpha = clamp(3.4 * kz * (1.0 - kz), 0.12, 0.78);
        ctx.strokeRect(-s, -s, s * 2, s * 2);
        ctx.restore();
      }
      ctx.restore();

      this._drawTextLegibilityScrim(ctx, sec.textSide || "left", 0.66);
      ctx.restore();
    }

    // Mode 5: blender_clean (pure uncluttered 3D frame unified by WebGL2 cold LUT)
    _drawBlenderClean(ctx, sec, t, bmp, offsetX, offsetY) {
      ctx.save();
      ctx.translate(offsetX || 0, offsetY || 0);
      if (bmp) {
        ctx.drawImage(bmp, 0, 0, 1920, 1080);
      } else {
        ctx.fillStyle = "#0D1524";
        ctx.fillRect(0, 0, 1920, 1080);
      }
      this._drawTextLegibilityScrim(ctx, sec.textSide || "left", 0.50);
      ctx.restore();
    }

    // Mode 6: opus_paper_grid (#ECECE8 spread with 4 slanted parallelograms & paired opposing slide-out motion)
    _drawOpusPaperGrid(ctx, sec, t, offsetX, offsetY) {
      const AE = global.AEEase;
      const dt = Math.max(0, t - sec.start);
      const dur = Math.max(0.5, sec.end - sec.start);
      ctx.save();
      ctx.translate(offsetX || 0, offsetY || 0);

      // True clean art-book paper white
      ctx.fillStyle = "#ECECE8";
      ctx.fillRect(0, 0, 1920, 1080);

      // Subtle cobalt horizontal base track & color swatches (matching #ECECE8 folio spread)
      ctx.fillStyle = "#265392";
      ctx.fillRect(140, 956, 1640, 5);
      for (let i = 0; i < SWATCH_COLORS.length; i++) {
        ctx.fillStyle = SWATCH_COLORS[i];
        ctx.fillRect(140 + i * 18, 976, 11, 11);
      }

      // Top-left & top-right tiny navy '+' architectural registration marks
      ctx.save();
      ctx.strokeStyle = "rgba(16, 27, 46, 0.50)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(140, 58); ctx.lineTo(164, 58);
      ctx.moveTo(152, 46); ctx.lineTo(152, 70);
      ctx.moveTo(1756, 58); ctx.lineTo(1780, 58);
      ctx.moveTo(1768, 46); ctx.lineTo(1768, 70);
      ctx.stroke();
      ctx.restore();

      // Right-half 4 sleek slanted parallelograms (x = 932..1864) with paired opposing slide-out motion
      const artIds = sec.arts || [29, 30, 31, 32];
      const w = 192;
      const h = 620;
      const skewDx = 104;
      const sLen = Math.hypot(skewDx, h);
      const ux = skewDx / sLen;
      const uy = -h / sLen;
      const exitWindowStart = dur - 0.62;

      const panels = [
        { botX: 932,  topY: 126, dir: -1, delayIn: 0.00, delayOut: 0.00, fx: 0.50, fy: 0.45 },
        { botX: 1144, topY: 202, dir:  1, delayIn: 0.08, delayOut: 0.06, fx: 0.48, fy: 0.42 },
        { botX: 1356, topY: 126, dir: -1, delayIn: 0.16, delayOut: 0.12, fx: 0.50, fy: 0.46 },
        { botX: 1568, topY: 202, dir:  1, delayIn: 0.24, delayOut: 0.18, fx: 0.50, fy: 0.44 },
      ];

      ctx.save();
      ctx.beginPath();
      ctx.rect(890, 82, 1020, 826);
      ctx.clip();

      for (let i = 0; i < panels.length; i++) {
        const p = panels[i];
        const img = this.arts[artIds[i % artIds.length]];
        if (!img) continue;

        const enter = AE.expoOut(clamp((dt - p.delayIn) / 0.56, 0, 1));
        const slideIn = -p.dir * (1.0 - enter) * 420;
        const holdSlide = p.dir * lerp(-10, 14, clamp(dt / dur, 0, 1));
        const exitStart = exitWindowStart + p.delayOut * 0.40;
        const exitU = dt > exitStart ? clamp((dt - exitStart) / 0.44, 0, 1) : 0;
        const exitEase = AE.expoIn(exitU);
        const slideOut = p.dir * exitEase * 760;

        const totalSlide = slideIn + holdSlide + slideOut;
        const offX = ux * totalSlide;
        const offY = uy * totalSlide;
        const alpha = clamp(enter * 1.25, 0, 1) * (1.0 - exitEase * 0.78);
        if (alpha <= 0.01) continue;

        const bx = p.botX + offX;
        const ty = p.topY + offY;
        const by = ty + h;
        const tx = bx + skewDx;
        const cx = bx + (w + skewDx) * 0.5;
        const cy = ty + h * 0.5;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + w, ty);
        ctx.lineTo(bx + w, by);
        ctx.lineTo(bx, by);
        ctx.closePath();
        ctx.clip();

        ctx.filter = "saturate(0.84) contrast(1.04)";
        this._drawCoverArt(ctx, img, cx, cy, w + skewDx + 28, h + 28, 1.05 + dt * 0.015, p.fx, p.fy);
        ctx.restore();

        // Crisp 1.2px navy hairline border + subtle offset folio echo
        ctx.save();
        ctx.globalAlpha = alpha * 0.24;
        ctx.strokeStyle = "#101B2E";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + w, ty);
        ctx.lineTo(bx + w, by);
        ctx.lineTo(bx, by);
        ctx.closePath();
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.14;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(tx + w + 7, ty + 8);
        ctx.lineTo(bx + w + 7, by + 8);
        ctx.lineTo(bx + 7, by + 8);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
      ctx.restore();
    }

    _drawSectionContent(ctx, sec, t, bmp, feat, offsetX, offsetY) {
      switch (sec.type) {
        case "editorial_frame":
          this._drawEditorialFrame(ctx, sec, t, bmp, offsetX, offsetY);
          break;
        case "opus_geo_burst":
          this._drawOpusGeoBurst(ctx, sec, t, feat, offsetX, offsetY);
          break;
        case "blender_clean":
          this._drawBlenderClean(ctx, sec, t, bmp, offsetX, offsetY);
          break;
        case "opus_paper_grid":
          this._drawOpusPaperGrid(ctx, sec, t, offsetX, offsetY);
          break;
        default:
          this._drawEditorialFull(ctx, sec, t, bmp, offsetX, offsetY);
          break;
      }
    }

    _drawOpeningTitleHook(ctx, t) {
      if (t > 1.32) return;
      const AE = global.AEEase;
      const enter = t < 0.34 ? AE.expoOut(clamp(t / 0.34, 0, 1)) : 1.0;
      const exit = t > 0.95 ? AE.expoIn(clamp((t - 0.95) / 0.35, 0, 1)) : 0.0;

      if (global.CustomTypo) {
        global.CustomTypo.drawHeroTitle(
          ctx,
          "深海少女",
          "S H I N K A I   S H O U J O",
          535,
          475,
          86,
          enter,
          exit,
          { microEn: "SHINKAI SHOUJO" }
        );
      }
    }

    _drawFinaleMemoryStrip(ctx, t) {
      // Calm clean architectural pure-white title lockup only (zero mosaic cards)
      if (t < 206.10) return;
      const AE = global.AEEase;

      const tIn = AE.expoOut(clamp((t - 207.0) / 0.85, 0, 1));
      const tOut = 1.0 - AE.expoIn(clamp((t - (this.duration - 1.55)) / 1.2, 0, 1));
      const titleAmp = tIn * tOut;
      if (titleAmp > 0.01 && global.CustomTypo) {
        global.CustomTypo.drawHeroTitle(
          ctx,
          "深海少女",
          "Music: ゆうゆ / Vocal: 初音ミク",
          535,
          465,
          84,
          tIn,
          1.0 - tOut,
          { microEn: "SHINKAI SHOUJO" }
        );
      }
    }

    async render(bgCtx, typoCtx, t) {
      if (typeof t !== "number") {
        t = typoCtx;
        typoCtx = bgCtx;
      }
      const AE = global.AEEase;
      const feat = this._sampleFeature(t);
      const { curIdx, cur, prev } = this._getSectionPair(t);

      const transDur =
        (cur.trans === "iris_open") ? 0.28 :
        (cur.trans === "shutter_wipe" || String(cur.trans || "").startsWith("whip_")) ? 0.26 :
        0.24;
      const inTrans = prev && t < cur.start + transDur;
      const pTrans = inTrans ? clamp((t - cur.start) / transDur, 0, 1) : 1.0;

      const curNeedsBlender = Boolean(cur.clip);
      const prevNeedsBlender = Boolean(inTrans && prev && prev.clip);

      const [curBmp, prevBmp] = await Promise.all([
        curNeedsBlender ? this.blenderCache.getFrame(cur.clip, this._clipTimeForSection(cur, t)) : Promise.resolve(null),
        prevNeedsBlender ? this.blenderCache.getFrame(prev.clip, this._clipTimeForSection(prev, t)) : Promise.resolve(null),
      ]);

      bgCtx.clearRect(0, 0, 1920, 1080);
      bgCtx.fillStyle = "#0E1522";
      bgCtx.fillRect(0, 0, 1920, 1080);
      if (typoCtx !== bgCtx) {
        typoCtx.clearRect(0, 0, 1920, 1080);
      }

      let flashPeak = 0;
      let motionBlur = [0.0, 0.0];
      let radialBlur = [0.5, 0.5, 0.0, 0.0];
      let typoBlur = [0.0, 0.0];

      if (inTrans && (cur.trans === "whip_left" || cur.trans === "whip_right" || cur.trans === "whip_up" || cur.trans === "whip_down")) {
        const ease = AE.expoInOut(pTrans);
        const vel = AE.cubicBezierDeriv(AE.expoInOut, pTrans);
        const dir =
          cur.trans === "whip_left" ? [-1, 0] :
          cur.trans === "whip_right" ? [1, 0] :
          cur.trans === "whip_up" ? [0, -1] : [0, 1];
        const prevOffX = dir[0] * 1920 * ease;
        const prevOffY = dir[1] * 1080 * ease;
        const curOffX = -dir[0] * 1920 * (1.0 - ease);
        const curOffY = -dir[1] * 1080 * (1.0 - ease);

        this._drawSectionContent(bgCtx, prev, t, prevBmp, feat, prevOffX, prevOffY);
        this._drawSectionContent(bgCtx, cur, t, curBmp, feat, curOffX, curOffY);
        motionBlur = [dir[0] * vel * 0.018, dir[1] * vel * 0.018];
        typoBlur = [dir[0] * vel * 0.005, dir[1] * vel * 0.005];
      } else if (inTrans && cur.trans === "shutter_wipe") {
        const ease = AE.expoInOut(pTrans);
        const vel = AE.cubicBezierDeriv(AE.expoInOut, pTrans);
        const xLead = lerp(-240, 2180, ease);
        const slant = 240;

        this._drawSectionContent(bgCtx, prev, t, prevBmp, feat, 0, 0);

        bgCtx.save();
        bgCtx.beginPath();
        bgCtx.moveTo(0, 0);
        bgCtx.lineTo(xLead, 0);
        bgCtx.lineTo(xLead - slant, 1080);
        bgCtx.lineTo(0, 1080);
        bgCtx.closePath();
        bgCtx.clip();
        this._drawSectionContent(bgCtx, cur, t, curBmp, feat, 0, 0);
        bgCtx.restore();

        bgCtx.save();
        bgCtx.strokeStyle = "#ffffff";
        bgCtx.lineWidth = 2.0;
        bgCtx.beginPath();
        bgCtx.moveTo(xLead, 0);
        bgCtx.lineTo(xLead - slant, 1080);
        bgCtx.stroke();
        bgCtx.restore();

        motionBlur = [vel * 0.009, 0.0];
      } else if (inTrans && cur.trans === "iris_open") {
        const ease = AE.expoOut(pTrans);
        const vel = AE.cubicBezierDeriv(AE.expoOut, pTrans);
        const radius = lerp(16, 1240, ease);

        this._drawSectionContent(bgCtx, prev, t, prevBmp, feat, 0, 0);

        bgCtx.save();
        bgCtx.beginPath();
        bgCtx.arc(960, 540, radius, 0, Math.PI * 2);
        bgCtx.clip();
        this._drawSectionContent(bgCtx, cur, t, curBmp, feat, 0, 0);
        bgCtx.restore();

        bgCtx.save();
        bgCtx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        bgCtx.lineWidth = 1.5;
        bgCtx.beginPath();
        bgCtx.arc(960, 540, radius, 0, Math.PI * 2);
        bgCtx.stroke();
        bgCtx.restore();

        radialBlur = [0.5, 0.5, vel * 0.014, 0.0];
      } else {
        this._drawSectionContent(bgCtx, cur, t, curBmp, feat, 0, 0);
        if (cur.trans === "flash_cut" && curIdx > 0 && t - cur.start < 0.26) {
          const dt = clamp((t - cur.start) / 0.26, 0, 1);
          const e = AE.expoOut(dt);
          flashPeak = (1.0 - e) * 0.34;
          radialBlur = [0.5, 0.5, (1.0 - e) * 0.032, 0.0];
        }
      }

      if (cur.type === "opus_paper_grid") {
        const dt = Math.max(0, t - cur.start);
        const rem = Math.max(0, cur.end - t);
        const inPulse = dt < 0.58 ? (1.0 - AE.expoOut(clamp(dt / 0.58, 0, 1))) : 0.0;
        const outPulse = rem < 0.58 ? AE.expoIn(clamp(1.0 - rem / 0.58, 0, 1)) : 0.0;
        const pBlur = Math.max(inPulse, outPulse);
        if (pBlur > 0.01) {
          motionBlur[0] += 0.004 * pBlur;
          motionBlur[1] += 0.014 * pBlur;
        }
      }

      if (cur.cam === "snap_dolly_in" || cur.cam === "dolly_out_settle") {
        const rampPulse = 1.0 - AE.expoOut(clamp((t - cur.start) / 0.36, 0, 1));
        radialBlur[2] = Math.max(radialBlur[2], rampPulse * 0.022);
      }

      if (cur.type === "opus_geo_burst") {
        const dt = Math.max(0, t - cur.start);
        const dur = Math.max(0.08, cur.end - cur.start);
        const u = clamp(dt / dur, 0, 1);
        const subMode = cur.subMode || "tunnel";
        if (subMode === "impact") {
          const snap = AE.expoOut(clamp((dt - 0.065) / Math.max(0.05, dur - 0.065) * 1.4, 0, 1));
          motionBlur = [0.0, 0.0];
          radialBlur = [0.5, 0.5, (1.0 - snap) * 0.052, (1.0 - snap) * 0.012];
        } else if (subMode === "orbital") {
          const cx = cur.textSide === "right" ? 560 : 1280;
          const beatPow = Math.pow(feat.beat, 1.4);
          radialBlur = [cx / 1920, 0.5, 0.008 + beatPow * 0.022, 0.012 + beatPow * 0.034];
        } else {
          const vxBase = cur.textSide === "right" ? 560 : 1220;
          const vx = lerp(vxBase - 110, vxBase + 90, AE.quartOut(u));
          const vy = lerp(490, 440, u);
          const entrySnap = 1.0 - AE.expoOut(clamp(dt / 0.26, 0, 1));
          const beatPow = Math.pow(feat.beat, 1.5);
          radialBlur = [vx / 1920, 1.0 - vy / 1080, 0.016 + beatPow * 0.052 + entrySnap * 0.042, 0.006 + beatPow * 0.020];
        }
      }

      this._drawMinimalDust(bgCtx, t, cur);
      this._drawOpeningTitleHook(typoCtx, t);

      const isImpactPaperFlash =
        cur.type === "opus_geo_burst" &&
        (cur.subMode || "tunnel") === "impact" &&
        (t - cur.start) < 0.065;

      const themeOpts = {
        paperMode: cur.type === "opus_paper_grid" || isImpactPaperFlash,
        paperBorder: Boolean(cur.type === "editorial_frame" && cur.paperFrame),
      };
      global.TextAliveTypo.render(typoCtx, this.textalive, t, themeOpts);

      this._drawFinaleMemoryStrip(typoCtx, t);

      if (t > this.duration - 1.25) {
        const fOut = AE.expoIn(clamp((t - (this.duration - 1.25)) / 1.20, 0, 1));
        bgCtx.save();
        bgCtx.globalAlpha = fOut;
        bgCtx.fillStyle = "#0E1522";
        bgCtx.fillRect(0, 0, 1920, 1080);
        bgCtx.restore();
        if (typoCtx !== bgCtx) {
          typoCtx.save();
          typoCtx.globalAlpha = fOut;
          typoCtx.fillStyle = "#0E1522";
          typoCtx.fillRect(0, 0, 1920, 1080);
          typoCtx.restore();
        }
      }

      let lens = [0.5, 0.5, 0.125, 0.0];
      if (cur.lens) {
        const dur = Math.max(0.5, cur.end - cur.start);
        const u = clamp((t - cur.start) / dur, 0, 1);
        const g = AE.quartOut(u);
        const mikuLeft = [2, 3, 7, 14, 18].includes(cur.art);
        const lx = mikuLeft ? lerp(0.58, 0.70, g) : lerp(0.36, 0.48, g);
        const ly = lerp(0.76, 0.68, g);
        const envIn = AE.expoOut(clamp((t - cur.start) / 0.45, 0, 1));
        const envOut = 1.0 - AE.expoIn(clamp((t - (cur.end - 0.45)) / 0.45, 0, 1));
        lens = [lx, ly, 0.125, clamp(envIn * envOut * 0.75, 0, 0.75)];
      }

      const isGraphic = cur.type === "opus_geo_burst" || cur.type === "opus_paper_grid";
      const isPaper = cur.type === "opus_paper_grid";
      const warmth = cur.warmth ?? (cur.grade === "dawn_gold" ? 0.32 : 0.0);
      const viewportRect = cur.type === "editorial_frame" ? FRAME_GL_RECT : [0.0, 0.0, 1.0, 1.0];

      return {
        t,
        bloomThresh: isGraphic ? 0.90 : 0.87,
        bloomAmp: isPaper ? 0.02 : (isGraphic ? 0.06 : 0.09),
        chroma: isGraphic ? 0.0 : 0.0003,
        flash: flashPeak,
        motionBlur,
        radialBlur,
        typoBlur,
        typoBloom: (isPaper || isImpactPaperFlash) ? 0.0 : 1.0,
        gradeTint: GRADE_TINTS[cur.grade] || GRADE_TINTS.abyss,
        lens,
        gradeStrength: isGraphic ? 0.0 : 1.0,
        warmth,
        viewportRect,
      };
    }
  }

  global.SceneDirector = SceneDirector;
})(window);
