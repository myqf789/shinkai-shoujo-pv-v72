/**
 * Custom Vector Architectural Typography & Orthogonal Katakana Engine (BV1Pk1Ez4Ez3 / Opus 5.6)
 * - ZERO breathing / sinusoidal motion (strictly monotonic AE Cubic-Bezier easing via window.AEEase).
 * - True wide-aspect (1.64x horizontal / 0.85x vertical) surgical Mincho glyphs from
 *   ZenOldMincho-Black.ttf outlines (data/glyph_extensions.json) with zero joint seams.
 * - Supports both pure white (#ffffff on dark slate) and deep ink (#101B2E on paper-white).
 * - Supports seated English micro-labels (FATE / ETERNITY style) above extended strokes
 *   plus bottom architectural graduation rulers.
 */

(function (global) {
  "use strict";

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  let GLYPHS = {};

  // True ref_64s.png (ココロ) orthogonal Didone-contrast Katakana in normalized [-0.5..+0.5] cell:
  // Horizontal bars: ~0.028h razor hairlines; vertical pillars: ~0.155w chunky flat-capped blocks
  const KATAKANA_ARCH = {
    "カ": [
      ["r", -0.45, -0.26, 0.78, 0.030],
      ["r",  0.22, -0.26, 0.145, 0.71],
      ["p", [[0.08, 0.36], [0.365, 0.36], [0.22, 0.45], [-0.02, 0.45]]],
      ["p", [[-0.08, -0.44], [0.07, -0.44], [-0.28, 0.45], [-0.36, 0.45]]],
    ],
    "ウ": [
      ["r", -0.07, -0.46, 0.145, 0.20],
      ["r", -0.44, -0.26, 0.88, 0.030],
      ["r", -0.44, -0.26, 0.135, 0.28],
      ["r",  0.28, -0.26, 0.155, 0.42],
      ["p", [[0.28, 0.16], [0.435, 0.16], [-0.04, 0.46], [-0.14, 0.46]]],
    ],
    "ン": [
      ["p", [[-0.38, -0.34], [-0.24, -0.36], [-0.06, -0.14], [-0.16, -0.08]]],
      ["p", [[-0.36, 0.36], [0.40, -0.28], [0.46, -0.24], [-0.24, 0.45]]],
    ],
    "タ": [
      ["p", [[-0.06, -0.45], [0.09, -0.45], [-0.28, 0.04], [-0.36, 0.02]]],
      ["r", -0.06, -0.31, 0.48, 0.030],
      ["r",  0.26, -0.31, 0.155, 0.42],
      ["p", [[0.26, 0.11], [0.415, 0.11], [-0.08, 0.46], [-0.19, 0.46]]],
      ["p", [[-0.18, -0.12], [-0.04, -0.10], [0.10, 0.08], [-0.02, 0.13]]],
    ],
    "ー": [
      ["r", -0.48, -0.022, 0.96, 0.044],
    ],
    "イ": [
      ["p", [[0.28, -0.44], [0.44, -0.40], [-0.36, 0.14], [-0.42, 0.09]]],
      ["r",  0.00, -0.11, 0.155, 0.59],
    ],
    "ル": [
      ["r", -0.22, -0.38, 0.145, 0.48],
      ["p", [[-0.22, 0.10], [-0.075, 0.10], [-0.34, 0.45], [-0.43, 0.41]]],
      ["r",  0.08, -0.40, 0.155, 0.88],
      ["p", [[0.08, 0.40], [0.45, 0.02], [0.46, 0.09], [0.18, 0.48]]],
    ],
    "ミ": [
      ["p", [[-0.36, -0.34], [0.36, -0.22], [0.34, -0.17], [-0.38, -0.29]]],
      ["p", [[-0.32, -0.05], [0.32,  0.07], [0.30,  0.12], [-0.34,  0.00]]],
      ["p", [[-0.40,  0.22], [0.42,  0.34], [0.40,  0.40], [-0.42,  0.28]]],
    ],
    "ネ": [
      ["r", -0.08, -0.46, 0.145, 0.20],
      ["r", -0.44, -0.26, 0.84, 0.030],
      ["p", [[0.26, -0.26], [0.40, -0.23], [-0.36, 0.22], [-0.42, 0.17]]],
      ["r", -0.08, -0.04, 0.155, 0.52],
      ["p", [[0.04, 0.03], [0.16, 0.04], [0.44, 0.28], [0.36, 0.34]]],
    ],
    "シ": [
      ["p", [[-0.36, -0.36], [-0.22, -0.38], [-0.06, -0.22], [-0.16, -0.16]]],
      ["p", [[-0.42, -0.08], [-0.28, -0.10], [-0.12,  0.06], [-0.22,  0.12]]],
      ["p", [[-0.36,  0.34], [ 0.42, -0.24], [ 0.46, -0.18], [-0.24,  0.44]]],
    ],
    "ョ": [
      ["r", -0.36, -0.30, 0.74, 0.030],
      ["r", -0.32, -0.02, 0.70, 0.030],
      ["r", -0.40,  0.28, 0.78, 0.032],
      ["r",  0.24, -0.30, 0.155, 0.76],
    ],
    "ハ": [
      ["p", [[-0.22, -0.36], [-0.08, -0.36], [-0.36, 0.40], [-0.44, 0.36]]],
      ["p", [[ 0.06, -0.36], [ 0.20, -0.36], [ 0.44, 0.36], [ 0.32, 0.40]]],
    ],
    "ダ": [
      ["p", [[-0.14, -0.44], [0.00, -0.44], [-0.32, 0.05], [-0.40, 0.02]]],
      ["r", -0.14, -0.30, 0.44, 0.030],
      ["r",  0.16, -0.30, 0.145, 0.40],
      ["p", [[0.16, 0.10], [0.305, 0.10], [-0.12, 0.46], [-0.22, 0.46]]],
      ["p", [[-0.22, -0.11], [-0.09, -0.09], [0.04, 0.07], [-0.07, 0.12]]],
      ["r",  0.30, -0.45, 0.065, 0.18],
      ["r",  0.41, -0.45, 0.065, 0.18],
    ],
    "マ": [
      ["r", -0.45, -0.30, 0.88, 0.030],
      ["r",  0.28, -0.30, 0.155, 0.24],
      ["p", [[0.28, -0.06], [0.435, -0.06], [0.04, 0.24], [-0.08, 0.21]]],
      ["p", [[-0.24, 0.06], [-0.12, 0.06], [0.24, 0.40], [0.14, 0.46]]],
    ],
    "リ": [
      ["r", -0.30, -0.38, 0.145, 0.45],
      ["r",  0.16, -0.40, 0.155, 0.62],
      ["p", [[0.16, 0.22], [0.315, 0.22], [-0.06, 0.47], [-0.18, 0.44]]],
    ],
    "ス": [
      ["r", -0.42, -0.30, 0.80, 0.030],
      ["r",  0.24, -0.30, 0.145, 0.26],
      ["p", [[0.24, -0.04], [0.385, -0.04], [-0.34, 0.43], [-0.42, 0.38]]],
      ["p", [[0.02, 0.04], [0.14, 0.05], [0.44, 0.38], [0.34, 0.44]]],
    ],
    "ノ": [
      ["p", [[0.24, -0.42], [0.40, -0.38], [-0.24, 0.44], [-0.34, 0.41]]],
    ],
  };

  function tracePrimitives(ctx, prims, w, h, mode) {
    for (let i = 0; i < prims.length; i++) {
      const pr = prims[i];
      if (pr[0] === "r") {
        const x = pr[1] * w;
        const y = pr[2] * h;
        const rw = pr[3] * w;
        const rh = pr[4] * h;
        if (mode === "fill") ctx.fillRect(x, y, rw, rh);
        else ctx.strokeRect(x, y, rw, rh);
      } else {
        const pts = pr[1];
        ctx.beginPath();
        ctx.moveTo(pts[0][0] * w, pts[0][1] * h);
        for (let k = 1; k < pts.length; k++) {
          ctx.lineTo(pts[k][0] * w, pts[k][1] * h);
        }
        ctx.closePath();
        if (mode === "fill") ctx.fill();
        else ctx.stroke();
      }
    }
  }

  function applyAeEntry(dt, preset, px, charIndex = 0) {
    if (dt < 0) {
      return {
        active: false, scale: 0, dx: 0, dy: 0, rot: 0, skewX: 0,
        alpha: 0, blurPx: 0, flash: 0, ghostDx: 0, ghostDy: 0, clipMask: false,
      };
    }
    const AE = global.AEEase;
    if (preset === "slam_scale") {
      const u = clamp(dt / 0.26, 0, 1);
      const e = AE.expoOut(u);
      return {
        active: true,
        scale: u >= 1 ? 1.0 : lerp(1.42, 1.0, e),
        dx: 0,
        dy: 0,
        rot: 0,
        skewX: 0,
        alpha: AE.quartOut(clamp(dt / 0.12, 0, 1)),
        blurPx: u >= 1 ? 0 : (1.0 - e) * 11.0,
        flash: dt < 0.16 ? Math.pow(1.0 - dt / 0.16, 1.8) * 0.85 : 0,
        ghostDx: 0,
        ghostDy: 0,
        clipMask: false,
      };
    }
    if (preset === "mask_wipe_up") {
      const u = clamp(dt / 0.28, 0, 1);
      const e = AE.expoOut(u);
      return {
        active: true,
        scale: 1.0,
        dx: 0,
        dy: u >= 1 ? 0 : px * 0.72 * (1.0 - e),
        rot: 0,
        skewX: 0,
        alpha: AE.quartOut(clamp(dt / 0.14, 0, 1)),
        blurPx: u >= 1 ? 0 : (1.0 - e) * 5.5,
        flash: 0,
        ghostDx: 0,
        ghostDy: u >= 1 ? 0 : 16.0 * (1.0 - e),
        clipMask: u < 0.99,
      };
    }
    if (preset === "skew_slide") {
      const u = clamp(dt / 0.24, 0, 1);
      const e = AE.expoOut(u);
      return {
        active: true,
        scale: 1.0,
        dx: u >= 1 ? 0 : 88.0 * (1.0 - e),
        dy: 0,
        rot: 0,
        skewX: u >= 1 ? 0 : -0.18 * (1.0 - e),
        alpha: AE.quartOut(clamp(dt / 0.10, 0, 1)),
        blurPx: u >= 1 ? 0 : (1.0 - e) * 8.5,
        flash: dt < 0.12 ? (1.0 - dt / 0.12) * 0.55 : 0,
        ghostDx: u >= 1 ? 0 : 24.0 * (1.0 - e),
        ghostDy: 0,
        clipMask: false,
      };
    }
    if (preset === "tracking_resolve") {
      const u = clamp(dt / 0.36, 0, 1);
      const e = AE.quartOut(u);
      return {
        active: true,
        scale: 1.0,
        dx: 0,
        dy: u >= 1 ? 0 : 14.0 * (1.0 - e),
        rot: 0,
        skewX: 0,
        alpha: AE.quartOut(clamp(dt / 0.24, 0, 1)),
        blurPx: u >= 1 ? 0 : (1.0 - e) * 9.5,
        flash: dt < 0.14 ? (1.0 - dt / 0.14) * 0.35 : 0,
        ghostDx: 0,
        ghostDy: 0,
        clipMask: false,
      };
    }
    if (preset === "kana_drop_spin") {
      const u = clamp(dt / 0.24, 0, 1);
      const e = AE.expoOut(u);
      const ePop = AE.backOutPop(u);
      const sign = charIndex % 2 === 0 ? 1 : -1;
      return {
        active: true,
        scale: u >= 1 ? 1.0 : lerp(0.76, 1.0, ePop),
        dx: u >= 1 ? 0 : sign * 14.0 * (1.0 - e),
        dy: u >= 1 ? 0 : -px * 0.34 * (1.0 - e),
        rot: u >= 1 ? 0 : sign * 0.24 * (1.0 - e),
        skewX: 0,
        alpha: AE.quartOut(clamp(dt / 0.11, 0, 1)),
        blurPx: u >= 1 ? 0 : (1.0 - e) * 6.5,
        flash: dt < 0.10 ? (1.0 - dt / 0.10) * 0.45 : 0,
        ghostDx: 0,
        ghostDy: u >= 1 ? 0 : -12.0 * (1.0 - e),
        clipMask: false,
      };
    }
    // back_pop
    const u = clamp(dt / 0.24, 0, 1);
    const ePop = AE.backOutPop(u);
    const eSlide = AE.expoOut(u);
    return {
      active: true,
      scale: u >= 1 ? 1.0 : lerp(0.78, 1.0, ePop),
      dx: 0,
      dy: u >= 1 ? 0 : 16.0 * (1.0 - eSlide),
      rot: 0,
      skewX: 0,
      alpha: AE.quartOut(clamp(dt / 0.11, 0, 1)),
      blurPx: u >= 1 ? 0 : (1.0 - eSlide) * 7.5,
      flash: dt < 0.13 ? Math.pow(1.0 - dt / 0.13, 1.8) * 0.65 : 0,
      ghostDx: 0,
      ghostDy: 0,
      clipMask: false,
    };
  }

  function computeExitTransform(exitEase, exitMode) {
    const e = clamp(exitEase || 0, 0, 1);
    if (e <= 0.001) {
      return { dx: 0, dy: 0, scale: 1.0, skewX: 0, blurPx: 0, clipMask: false };
    }
    if (exitMode === "blur_dissolve") {
      return { dx: 0, dy: 0, scale: 1.0 + 0.05 * e, skewX: 0, blurPx: 10.0 * e, clipMask: false };
    }
    if (exitMode === "slide_left") {
      return { dx: -44.0 * e, dy: 0, scale: 1.0, skewX: 0.08 * e, blurPx: 6.5 * e, clipMask: false };
    }
    if (exitMode === "mask_drop") {
      return { dx: 0, dy: 26.0 * e, scale: 1.0, skewX: 0, blurPx: 4.5 * e, clipMask: e > 0.02 };
    }
    // default "lift_blur"
    return { dx: 0, dy: -20.0 * e, scale: 1.0, skewX: 0, blurPx: 7.5 * e, clipMask: false };
  }

  function drawRulerTicks(ctx, xStart, xEnd, yBase, alpha, inkColor) {
    const span = xEnd - xStart;
    if (span < 42) return;
    ctx.save();
    ctx.strokeStyle = inkColor || "#ffffff";
    ctx.globalAlpha = alpha * 0.78;
    ctx.lineWidth = 1.05;

    const count = Math.min(12, Math.max(4, Math.floor(span / 18)));
    ctx.beginPath();
    for (let i = 1; i <= count; i++) {
      const tx = xStart + (i / (count + 0.5)) * span;
      const tickH = i % 3 === 0 ? 7.0 : 3.5;
      ctx.moveTo(tx, yBase);
      ctx.lineTo(tx, yBase + tickH);
    }
    const tipX = xStart + span * 0.90;
    ctx.moveTo(tipX, yBase - 14);
    ctx.lineTo(tipX, yBase + 14);
    ctx.stroke();
    ctx.restore();
  }

  function drawDottedLead(ctx, xOuter, yCenter, extProg, alpha, inkColor) {
    if (extProg < 0.25) return;
    const dotAmp = clamp((extProg - 0.25) / 0.55, 0, 1);
    ctx.save();
    ctx.fillStyle = inkColor || "#ffffff";
    ctx.globalAlpha = alpha * dotAmp * 0.88;
    for (let i = 0; i < 5; i++) {
      const dx = xOuter - (11 + i * 11);
      ctx.fillRect(dx - 1.4, yCenter - 1.4, 2.8, 2.8);
    }
    ctx.restore();
  }

  function drawSpacedMicroEn(ctx, label, x0, yBaseline, alpha, inkColor) {
    if (!label || alpha <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = inkColor || "#ffffff";
    ctx.font = '600 12px "ShipporiMinchoB1EB", Georgia, serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    let cx = x0;
    for (let i = 0; i < label.length; i++) {
      const ch = label[i];
      ctx.fillText(ch, cx, yBaseline);
      cx += ctx.measureText(ch).width + 2.6;
    }
    ctx.restore();
  }

  const CustomTypo = {
    init(extData) {
      GLYPHS = {};
      const src = (extData && extData.glyphs) || {};
      const hasPath2D = typeof Path2D !== "undefined";
      for (const ch of Object.keys(src)) {
        const rec = src[ch];
        GLYPHS[ch] = {
          adv: rec.adv || 1000,
          origD: rec.orig_d || "",
          extD: rec.ext_d || "",
          origPath: hasPath2D && rec.orig_d ? new Path2D(rec.orig_d) : null,
          extPath: hasPath2D && rec.ext_d ? new Path2D(rec.ext_d) : null,
          anchors: rec.anchors || {},
        };
      }
    },

    getGlyph(ch) {
      return GLYPHS[ch] || null;
    },

    getAnchor(ch) {
      return GLYPHS[ch] ? GLYPHS[ch].anchors : null;
    },

    /**
     * Draw crisp Opus bottom graduation ruler (ref_18s.png style horizontal rule + fine ticks).
     */
    drawBottomRuler(ctx, x0, x1, y, prog, alpha, inkColor) {
      return;
    },

    /**
     * Wide-architectural ZenOldMincho-Black Kanji with surgical Path2D extensions + microEn label.
     */
    drawExtendedKanji(ctx, chStr, cx, cy, px, dt, exitEase, opts) {
      const o = opts || {};
      const m = o.skipEntry
        ? {
            active: true,
            scale: o.scale ?? 1.0,
            dx: o.dx ?? 0,
            dy: o.dy ?? 0,
            rot: o.rot ?? 0,
            skewX: o.skewX ?? 0,
            alpha: o.alpha ?? 1.0,
            blurPx: o.blurPx ?? 0,
            flash: o.flash ?? 0,
            ghostDx: 0,
            ghostDy: 0,
            clipMask: false,
          }
        : applyAeEntry(dt, o.preset || "back_pop", px, o.charIndex || 0);
      if (!m.active) return;

      const alpha = m.alpha * (1.0 - (exitEase || 0)) * (o.alphaMult ?? 1.0);
      if (alpha <= 0.01) return;

      const inkColor = o.inkColor || "#ffffff";
      const isPaper = inkColor !== "#ffffff";
      const AE = global.AEEase;
      const wideScale = o.wideScale ?? 1.64;
      const scaleY = o.scaleY ?? 0.85;
      const rec = GLYPHS[chStr] || null;
      const anc = (rec && rec.anchors) || {};
      const ex = computeExitTransform(exitEase || 0, o.exitMode);

      const hasExtReq = Boolean(o.extRight || o.extLeft || o.extTop || o.extBot);
      const useSurgical = Boolean(hasExtReq && rec && rec.extPath);

      const rawExtDt = o.skipEntry ? (o.extT ?? 0.42) : dt - 0.025;
      const extEase = rawExtDt <= 0 ? 0 : AE.expoOut(clamp(rawExtDt / 0.32, 0, 1));
      const extMul = extEase * (1.0 - (exitEase || 0));

      const sxScale = (px * wideScale) / 1000.0;
      const syScale = (px * scaleY) / 1000.0;

      const totalDx = m.dx + ex.dx;
      const totalDy = m.dy + ex.dy;
      const totalScale = m.scale * ex.scale;
      const totalSkewX = m.skewX + ex.skewX;
      const totalBlur = m.blurPx + ex.blurPx;

      ctx.save();
      ctx.translate(cx, cy);
      if (m.clipMask || ex.clipMask) {
        ctx.beginPath();
        ctx.rect(-px * wideScale * 0.98, -px * 0.78, px * wideScale * 1.96, px * 1.56);
        ctx.clip();
      }
      ctx.translate(totalDx, totalDy);
      if (m.rot !== 0) ctx.rotate(m.rot);
      if (totalSkewX !== 0) ctx.transform(1, 0, totalSkewX, 1, 0, 0);
      if (totalScale !== 1.0) ctx.scale(totalScale, totalScale);

      const rects = [];
      let rightScreenX0 = null;
      let rightScreenX1 = null;
      let rightScreenYMid = null;
      let leftScreenOuterX = null;
      let leftScreenYMid = null;

      if (useSurgical && extMul > 0.01) {
        if (o.extTop && anc.top_v) {
          const a = anc.top_v;
          const extU = (o.extTop * 1000.0 / scaleY) * extMul;
          rects.push([a.xL, a.y0 - extU, a.xR - a.xL, extU + (a.yIn - a.y0)]);
        }
        if (o.extBot && anc.bot_v) {
          const a = anc.bot_v;
          const extU = (o.extBot * 1000.0 / scaleY) * extMul;
          rects.push([a.xL, a.yIn, a.xR - a.xL, (a.y0 - a.yIn) + extU]);
        }
        if (o.extRight && anc.right_h) {
          const a = anc.right_h;
          const extU = (o.extRight * 1000.0 / wideScale) * extMul;
          rects.push([a.xIn, a.yT, (a.x0 - a.xIn) + extU, a.yB - a.yT]);
          rightScreenX0 = a.x0 * sxScale;
          rightScreenX1 = (a.x0 + extU) * sxScale;
          rightScreenYMid = ((a.yT + a.yB) * 0.5) * syScale;
        }
        if (o.extLeft && anc.left_h) {
          const a = anc.left_h;
          const extU = (o.extLeft * 1000.0 / wideScale) * extMul;
          rects.push([a.x0 - extU, a.yT, extU + (a.xIn - a.x0), a.yB - a.yT]);
          leftScreenOuterX = (a.x0 - extU) * sxScale;
          leftScreenYMid = ((a.yT + a.yB) * 0.5) * syScale;
        }
      }

      if (o.wireEcho && rec && (rec.extPath || rec.origPath)) {
        const ep = useSurgical ? rec.extPath : rec.origPath;
        ctx.save();
        ctx.translate(px * 0.08, px * 0.04);
        ctx.scale(sxScale, syScale);
        ctx.globalAlpha = alpha * 0.22;
        ctx.strokeStyle = inkColor;
        ctx.lineWidth = Math.max(1.0, 1.3 / sxScale);
        ctx.stroke(ep);
        ctx.restore();
      }

      const drawPath = useSurgical ? rec.extPath : (rec && rec.origPath);
      ctx.save();
      if (totalBlur >= 0.45) {
        ctx.filter = `blur(${totalBlur.toFixed(1)}px)`;
      }

      if (drawPath) {
        if (Math.abs(m.ghostDx) > 1.2 || Math.abs(m.ghostDy) > 1.2) {
          const smearAlpha = [0.24, 0.11];
          for (let gIdx = 0; gIdx < 2; gIdx++) {
            const gMult = gIdx === 0 ? -1.0 : -1.9;
            ctx.save();
            ctx.translate(m.ghostDx * gMult, m.ghostDy * gMult);
            ctx.scale(sxScale, syScale);
            ctx.globalAlpha = alpha * smearAlpha[gIdx];
            ctx.fillStyle = inkColor;
            for (let i = 0; i < rects.length; i++) {
              const r = rects[i];
              ctx.fillRect(r[0], r[1], r[2], r[3]);
            }
            ctx.fill(drawPath);
            ctx.restore();
          }
        }

        ctx.save();
        ctx.scale(sxScale, syScale);
        if (!isPaper) {
          ctx.globalAlpha = alpha * 0.28;
          ctx.strokeStyle = "rgba(6, 12, 24, 0.72)";
          ctx.lineWidth = Math.max(10, 14 / Math.max(0.05, syScale) * 0.08);
          ctx.lineJoin = "round";
          for (let i = 0; i < rects.length; i++) {
            const r = rects[i];
            ctx.strokeRect(r[0], r[1], r[2], r[3]);
          }
          ctx.stroke(drawPath);
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = inkColor;
        if (!isPaper && m.flash > 0.02) {
          ctx.shadowColor = `rgba(210, 234, 255, ${(m.flash * 0.88).toFixed(3)})`;
          ctx.shadowBlur = Math.max(4, Math.round(px * 0.32 * m.flash));
        }
        for (let i = 0; i < rects.length; i++) {
          const r = rects[i];
          ctx.fillRect(r[0], r[1], r[2], r[3]);
        }
        ctx.fill(drawPath);
        ctx.restore();
      } else {
        ctx.save();
        ctx.scale(wideScale, scaleY);
        ctx.font = `900 ${px}px "ZenOldMinchoBlack", "ShipporiMinchoB1EB", serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (Math.abs(m.ghostDx) > 1.2 || Math.abs(m.ghostDy) > 1.2) {
          ctx.fillStyle = inkColor;
          ctx.globalAlpha = alpha * 0.22;
          ctx.fillText(chStr, -m.ghostDx / wideScale, -m.ghostDy / scaleY);
        }
        if (!isPaper) {
          ctx.globalAlpha = alpha * 0.35;
          ctx.strokeStyle = "rgba(6, 12, 24, 0.72)";
          ctx.lineWidth = Math.max(1.2, px * 0.02);
          ctx.lineJoin = "round";
          ctx.strokeText(chStr, 0, 0);
        }
        ctx.globalAlpha = alpha;
        ctx.fillStyle = inkColor;
        if (!isPaper && m.flash > 0.02) {
          ctx.shadowColor = `rgba(210, 234, 255, ${(m.flash * 0.88).toFixed(3)})`;
          ctx.shadowBlur = Math.max(4, Math.round(px * 0.32 * m.flash));
        }
        ctx.fillText(chStr, 0, 0);
        ctx.restore();
      }
      ctx.restore();

      if (o.dottedLeft && leftScreenOuterX !== null && extMul > 0.2) {
        drawDottedLead(ctx, leftScreenOuterX, leftScreenYMid, extEase, alpha, inkColor);
      }
      if (o.microEn && rightScreenX0 !== null && extMul > 0.25) {
        drawSpacedMicroEn(ctx, o.microEn, rightScreenX0 + 10, rightScreenYMid - 7, alpha * extEase * 0.88, inkColor);
      }

      ctx.restore();
    },

    /**
     * Draw crisp wide display Kana / Punctuation in ZenOldMinchoBlack / ShipporiMinchoB1EB.
     */
    drawWideKana(ctx, chStr, cx, cy, px, dt, exitEase, opts) {
      if (chStr === " ") return;
      const o = opts || {};
      const m = o.skipEntry
        ? {
            active: true,
            scale: o.scale ?? 1.0,
            dx: o.dx ?? 0,
            dy: o.dy ?? 0,
            rot: o.rot ?? 0,
            skewX: o.skewX ?? 0,
            alpha: o.alpha ?? 1.0,
            blurPx: o.blurPx ?? 0,
            flash: o.flash ?? 0,
            ghostDx: 0,
            ghostDy: 0,
            clipMask: false,
          }
        : applyAeEntry(dt, o.preset || "back_pop", px, o.charIndex || 0);
      if (!m.active) return;

      const alpha = m.alpha * (1.0 - (exitEase || 0)) * (o.alphaMult ?? 1.0);
      if (alpha <= 0.01) return;

      const inkColor = o.inkColor || "#ffffff";
      const isPaper = inkColor !== "#ffffff";
      const wideScale = o.wideScale ?? 1.36;
      const scaleY = o.scaleY ?? 0.88;
      const rec = GLYPHS[chStr] || null;
      const sxScale = (px * wideScale) / 1000.0;
      const syScale = (px * scaleY) / 1000.0;
      const ex = computeExitTransform(exitEase || 0, o.exitMode);

      const totalDx = m.dx + ex.dx;
      const totalDy = m.dy + ex.dy;
      const totalScale = m.scale * ex.scale;
      const totalSkewX = m.skewX + ex.skewX;
      const totalBlur = m.blurPx + ex.blurPx;

      ctx.save();
      ctx.translate(cx, cy);
      if (m.clipMask || ex.clipMask) {
        ctx.beginPath();
        ctx.rect(-px * wideScale * 0.85, -px * 0.72, px * wideScale * 1.70, px * 1.44);
        ctx.clip();
      }
      ctx.translate(totalDx, totalDy);
      if (m.rot !== 0) ctx.rotate(m.rot);
      if (totalSkewX !== 0) ctx.transform(1, 0, totalSkewX, 1, 0, 0);
      if (totalScale !== 1.0) ctx.scale(totalScale, totalScale);

      if (totalBlur >= 0.45) {
        ctx.filter = `blur(${totalBlur.toFixed(1)}px)`;
      }

      if (rec && rec.origPath) {
        if (Math.abs(m.ghostDx) > 1.2 || Math.abs(m.ghostDy) > 1.2) {
          const smearAlpha = [0.22, 0.10];
          for (let gIdx = 0; gIdx < 2; gIdx++) {
            const gMult = gIdx === 0 ? -1.0 : -1.9;
            ctx.save();
            ctx.translate(m.ghostDx * gMult, m.ghostDy * gMult);
            ctx.scale(sxScale, syScale);
            ctx.globalAlpha = alpha * smearAlpha[gIdx];
            ctx.fillStyle = inkColor;
            ctx.fill(rec.origPath);
            ctx.restore();
          }
        }
        ctx.save();
        ctx.scale(sxScale, syScale);
        if (!isPaper) {
          ctx.globalAlpha = alpha * 0.28;
          ctx.strokeStyle = "rgba(6, 12, 24, 0.72)";
          ctx.lineWidth = 14;
          ctx.lineJoin = "round";
          ctx.stroke(rec.origPath);
        }
        ctx.globalAlpha = alpha;
        ctx.fillStyle = inkColor;
        if (!isPaper && m.flash > 0.02) {
          ctx.shadowColor = `rgba(210, 234, 255, ${(m.flash * 0.88).toFixed(3)})`;
          ctx.shadowBlur = Math.max(4, Math.round(px * 0.30 * m.flash));
        }
        ctx.fill(rec.origPath);
        ctx.restore();
      } else {
        ctx.save();
        ctx.scale(wideScale, scaleY);
        ctx.font = `900 ${px}px "ShipporiMinchoB1EB", "ZenOldMinchoBlack", serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (Math.abs(m.ghostDx) > 1.2 || Math.abs(m.ghostDy) > 1.2) {
          ctx.fillStyle = inkColor;
          ctx.globalAlpha = alpha * 0.20;
          ctx.fillText(chStr, -m.ghostDx / wideScale, -m.ghostDy / scaleY);
        }
        if (!isPaper) {
          ctx.globalAlpha = alpha * 0.35;
          ctx.strokeStyle = "rgba(6, 12, 24, 0.72)";
          ctx.lineWidth = Math.max(1.2, px * 0.022);
          ctx.lineJoin = "round";
          ctx.strokeText(chStr, 0, 0);
        }
        ctx.globalAlpha = alpha;
        ctx.fillStyle = inkColor;
        if (!isPaper && m.flash > 0.02) {
          ctx.shadowColor = `rgba(210, 234, 255, ${(m.flash * 0.88).toFixed(3)})`;
          ctx.shadowBlur = Math.max(4, Math.round(px * 0.30 * m.flash));
        }
        ctx.fillText(chStr, 0, 0);
        ctx.restore();
      }
      ctx.restore();
    },

    drawStrokeBridge(ctx, x0, x1, y, prog, exitEase, alphaMult, inkColor) {
      const span = x1 - x0;
      if (span < 12 || prog <= 0.01) return;
      const alpha = (1.0 - (exitEase || 0)) * (alphaMult ?? 1.0);
      if (alpha <= 0.01) return;
      const curX1 = x0 + span * clamp(prog, 0, 1);

      ctx.save();
      ctx.translate(0, -18.0 * (exitEase || 0));
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = inkColor || "#ffffff";
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(curX1, y);
      ctx.stroke();
      ctx.restore();
    },

    /**
     * Ultra-wide ref_64s.png (ココロ) orthogonal razor-horizontal / chunky-vertical Katakana
     * with 1 delicate CAD wireframe echo + fast directional smear & flash bloom.
     */
    drawGeometricKatakana(ctx, chStr, cx, cy, px, dt, exitEase, opts) {
      const o = opts || {};
      const m = o.skipEntry
        ? {
            active: true,
            scale: o.scale ?? 1.0,
            dx: o.dx ?? 0,
            dy: o.dy ?? 0,
            rot: o.rot ?? 0,
            skewX: o.skewX ?? 0,
            alpha: o.alpha ?? 1.0,
            blurPx: o.blurPx ?? 0,
            flash: o.flash ?? 0,
            ghostDx: 0,
            ghostDy: 0,
            clipMask: false,
          }
        : applyAeEntry(dt, o.preset || "skew_slide", px, o.charIndex || 0);
      if (!m.active) return;

      const alpha = m.alpha * (1.0 - (exitEase || 0)) * (o.alphaMult ?? 1.0);
      if (alpha <= 0.01) return;

      const inkColor = o.inkColor || "#ffffff";
      const isPaper = inkColor !== "#ffffff";
      const prims = KATAKANA_ARCH[chStr];
      const w = px * (o.aspect || 1.76);
      const h = px;
      const AE = global.AEEase;
      const echoU = o.skipEntry ? 1.0 : AE.expoOut(clamp(dt / 0.28, 0, 1));
      const baseShiftX = (px / 100.0) * lerp(22, 10.5, echoU);
      const baseShiftY = (px / 100.0) * lerp(10, 4.5, echoU);
      const ex = computeExitTransform(exitEase || 0, o.exitMode);

      const totalDx = m.dx + ex.dx;
      const totalDy = m.dy + ex.dy;
      const totalScale = m.scale * ex.scale;
      const totalSkewX = m.skewX + ex.skewX;
      const totalBlur = m.blurPx + ex.blurPx;

      ctx.save();
      ctx.translate(cx, cy);
      if (ex.clipMask) {
        ctx.beginPath();
        ctx.rect(-w * 0.72, -h * 0.78, w * 1.44, h * 1.56);
        ctx.clip();
      }
      ctx.translate(totalDx, totalDy);
      if (m.rot !== 0) ctx.rotate(m.rot);
      if (totalSkewX !== 0) ctx.transform(1, 0, totalSkewX, 1, 0, 0);
      if (totalScale !== 1.0) ctx.scale(totalScale, totalScale);

      if (totalBlur >= 0.45) {
        ctx.filter = `blur(${totalBlur.toFixed(1)}px)`;
      }

      if (!prims) {
        ctx.scale(1.64, 0.85);
        ctx.font = `900 ${px}px "Noto Sans CJK JP", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (Math.abs(m.ghostDx) > 1.2 || Math.abs(m.ghostDy) > 1.2) {
          ctx.globalAlpha = alpha * 0.22;
          ctx.fillStyle = inkColor;
          ctx.fillText(chStr, -m.ghostDx / 1.64, -m.ghostDy / 0.85);
        }
        ctx.globalAlpha = alpha * 0.36;
        ctx.lineWidth = Math.max(1.0, px * 0.014);
        ctx.strokeStyle = inkColor;
        ctx.strokeText(chStr, baseShiftX, baseShiftY);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = inkColor;
        if (!isPaper && m.flash > 0.02) {
          ctx.shadowColor = `rgba(210, 234, 255, ${(m.flash * 0.88).toFixed(3)})`;
          ctx.shadowBlur = Math.max(4, Math.round(px * 0.32 * m.flash));
        }
        ctx.fillText(chStr, 0, 0);
        ctx.restore();
        return;
      }

      // Fast directional motion-smear ghosts on entry sweep
      if (Math.abs(m.ghostDx) > 1.2 || Math.abs(m.ghostDy) > 1.2) {
        const smearAlpha = [0.22, 0.10];
        for (let gIdx = 0; gIdx < 2; gIdx++) {
          const gMult = gIdx === 0 ? -1.0 : -1.9;
          ctx.save();
          ctx.translate(m.ghostDx * gMult, m.ghostDy * gMult);
          ctx.globalAlpha = alpha * smearAlpha[gIdx];
          ctx.fillStyle = inkColor;
          tracePrimitives(ctx, prims, w, h, "fill");
          ctx.restore();
        }
      }

      // Single delicate CAD wireframe echo (clean ref_64s orthogonal legibility without double-vision noise)
      ctx.save();
      ctx.translate(baseShiftX * 0.68, baseShiftY * 0.68);
      ctx.globalAlpha = alpha * 0.28;
      ctx.lineWidth = 1.0;
      ctx.strokeStyle = inkColor;
      tracePrimitives(ctx, prims, w, h, "stroke");
      ctx.restore();

      ctx.globalAlpha = alpha;
      ctx.fillStyle = inkColor;
      if (!isPaper && m.flash > 0.02) {
        ctx.shadowColor = `rgba(210, 234, 255, ${(m.flash * 0.88).toFixed(3)})`;
        ctx.shadowBlur = Math.max(4, Math.round(px * 0.32 * m.flash));
      }
      tracePrimitives(ctx, prims, w, h, "fill");
      ctx.restore();
    },

    /**
     * Bespoke architectural Opus 5.6 "深海少女" Hero Wordmark (staggered focus-in + microEn + bottom ruler).
     */
    drawHeroTitle(ctx, title, subtitle, cx, cy, px, enter, exit, opts) {
      const o = opts || {};
      const amp = clamp(enter * (1.0 - exit), 0, 1);
      if (amp <= 0.01) return;

      const AE = global.AEEase;
      const inkColor = o.inkColor || "#ffffff";
      const isPaper = inkColor !== "#ffffff";
      const chars = Array.from(title || "深海少女");
      const wideScale = 1.64;
      const scaleY = 0.85;
      const step = px * 1.60;
      const totalW = (chars.length - 1) * step;
      const xLeft0 = cx - totalW * 0.5;
      const extT = clamp(enter * 0.42, 0.02, 0.42);
      const yPos = cy + lerp(12, 0, enter);
      const isStaticFull = enter >= 0.999 && exit <= 0.001;

      if (o.brackets) {
        const railProg = clamp(enter * 1.15, 0, 1) * (1.0 - exit);
        const hw = (totalW * 0.5 + px * 1.12) * railProg;
        const hh = px * 0.82;
        const tick = 16;
        ctx.save();
        ctx.globalAlpha = amp * 0.45;
        ctx.strokeStyle = inkColor;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cx - hw, yPos - hh + tick); ctx.lineTo(cx - hw, yPos - hh); ctx.lineTo(cx - hw + tick, yPos - hh);
        ctx.moveTo(cx + hw - tick, yPos - hh); ctx.lineTo(cx + hw, yPos - hh); ctx.lineTo(cx + hw, yPos - hh + tick);
        ctx.moveTo(cx - hw, yPos + hh - tick); ctx.lineTo(cx - hw, yPos + hh); ctx.lineTo(cx - hw + tick, yPos + hh);
        ctx.moveTo(cx + hw - tick, yPos + hh); ctx.lineTo(cx + hw, yPos + hh); ctx.lineTo(cx + hw, yPos + hh - tick);
        ctx.stroke();
        ctx.restore();
      }

      const configs = {
        0: { extBot: 0.40 },
        1: {},
        2: { extTop: 0.42 },
        3: { extRight: 1.48, microEn: o.microEn || "SHINKAI SHOUJO" },
      };

      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        const x = xLeft0 + i * step;
        const cCfg = configs[i] || {};
        const cIn = isStaticFull
          ? 1.0
          : AE.expoOut(clamp((enter - i * 0.07) / 0.65, 0, 1));
        this.drawExtendedKanji(ctx, ch, x, yPos, px, 0.5, exit, {
          skipEntry: true,
          exitMode: "blur_dissolve",
          alpha: cIn,
          dy: isStaticFull ? 0 : (1.0 - cIn) * 14.0,
          blurPx: isStaticFull ? 0 : (1.0 - cIn) * 9.5,
          flash: isStaticFull ? 0 : (1.0 - cIn) * 0.70,
          extT,
          wideScale,
          scaleY,
          inkColor,
          extLeft: cCfg.extLeft,
          dottedLeft: cCfg.dottedLeft,
          extRight: cCfg.extRight,
          rulerTicks: cCfg.rulerTicks,
          microEn: cCfg.microEn,
          extTop: cCfg.extTop,
          extBot: cCfg.extBot,
          wireEcho: i === chars.length - 1,
        });
      }

      if (subtitle) {
        const subReveal = clamp((enter - 0.16) / 0.84, 0, 1) * (1.0 - exit);
        if (subReveal > 0.01) {
          const subBlur = isStaticFull ? 0 : (1.0 - clamp((enter - 0.16) / 0.84, 0, 1)) * 5.0 + exit * 6.0;
          ctx.save();
          ctx.globalAlpha = subReveal * 0.88;
          if (!isPaper && subBlur >= 0.45) {
            ctx.filter = `blur(${subBlur.toFixed(1)}px)`;
          }
          ctx.font = `700 ${Math.round(px * 0.21)}px "ShipporiMinchoB1EB", "ZenOldMinchoBlack", serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = inkColor;
          ctx.fillText(subtitle, cx, yPos + px * 0.92 + lerp(8, 0, subReveal));
          ctx.restore();
        }
      }

    },
  };

  global.CustomTypo = CustomTypo;
})(window);
