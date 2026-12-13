/**
 * BV1Pk1Ez4Ez3 / Opus 5.6 Architectural Kinetic Typography Engine (Shinkai Shoujo v6)
 * - Strictly AE Cubic-Bezier easing via window.AEEase (ZERO breathing / ZERO sinusoidal motion).
 * - Wide 1.64x / 0.85y architectural Mincho glyphs (CustomTypo) + seated English micro-labels
 *   + ref_64s orthogonal CAD Katakana + ref_18s bottom graduation rulers.
 * - Supports themeOpts.paperMode (#101B2E deep ink on #ECECE8 paper-white, #ffffff on dark slate).
 * - Safe viewport padding avoids overlapping matte gallery borders & avoids Miku faces.
 */

(function (global) {
  "use strict";

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  const ZONES = {
    left:        { cx: 545,  cy: 465, x0: 165, x1: 960,  y0: 170, y1: 820 },
    left_wide:   { cx: 625,  cy: 475, x0: 165, x1: 1120, y0: 170, y1: 830 },
    left_hero:   { cx: 520,  cy: 465, x0: 160, x1: 905,  y0: 165, y1: 825 },
    center_wide: { cx: 960,  cy: 465, x0: 170, x1: 1750, y0: 170, y1: 830 },
    right:       { cx: 1355, cy: 465, x0: 950, x1: 1755, y0: 170, y1: 820 },
    upper_right: { cx: 1350, cy: 505, x0: 950, x1: 1755, y0: 345, y1: 710 },
    mid_right:   { cx: 1350, cy: 485, x0: 950, x1: 1755, y0: 210, y1: 810 },
    lower_right: { cx: 1355, cy: 610, x0: 950, x1: 1755, y0: 360, y1: 835 },
    upper_left:  { cx: 545,  cy: 345, x0: 165, x1: 960,  y0: 170, y1: 530 },
  };

  // Curated Opus 5.6 editorial phrase choreography + seated English micro-captions
  const PHRASE_DESIGN = {
    0:  { zone: "left",        mode: "bridge_editorial",   microEn: "ABYSS",      anchors: { "悲": { s: 2.02, extTop: 0.34, extLeft: 0.95, dottedLeft: true }, "海": { s: 2.08, extRight: 1.42, rulerTicks: true, microEn: "ABYSS" }, "沈": { s: 1.66, extTop: 0.32 }, "私": { s: 1.50, extBot: 0.30 }, "開": { s: 1.54, extBot: 0.30 } } },
    1:  { zone: "left",        mode: "diagonal_cascade",   microEn: "DESCENT",    anchors: { "堕": { s: 1.88, extLeft: 0.85, dottedLeft: true, extRight: 0.90 }, "行": { s: 1.62, extRight: 1.05 }, "誰": { s: 1.86, extRight: 1.28, rulerTicks: true, microEn: "DESCENT" } } },
    2:  { zone: "right",       mode: "monument_single",    microEn: "FIRST RAY",  anchors: { "向": { s: 1.46 }, "一": { s: 1.35 }, "光": { s: 2.58, extTop: 0.42, extLeft: 0.90, extRight: 1.48, rulerTicks: true, microEn: "RAY" } } },
    3:  { zone: "right",       mode: "diagonal_cascade",   microEn: "DRIFT",      anchors: { "手": { s: 2.10, extLeft: 0.95, dottedLeft: true, extRight: 0.85 }, "届": { s: 1.58, extBot: 0.30 }, "波": { s: 2.00, extRight: 1.15 }, "失": { s: 1.82, extTop: 0.34, extRight: 1.25, rulerTicks: true, microEn: "DRIFT" } } },
    4:  { zone: "left",        mode: "diagonal_cascade",   microEn: "DAZZLE",     anchors: { "体": { s: 1.70, extBot: 0.32, extRight: 0.90 }, "眩": { s: 1.98, extRight: 1.32, rulerTicks: true, microEn: "WARMTH" } } },
    5:  { zone: "left_wide",   mode: "arch_katakana_hero", microEn: "COUNTER",    geoKata: true, anchors: { "無": { s: 1.82, extLeft: 0.95, dottedLeft: true, extRight: 1.15, rulerTicks: true, microEn: "COUNTER" }, "嘘": { s: 1.85, extRight: 1.10 }, "誰": { s: 1.95, extRight: 1.25, rulerTicks: true } } },
    6:  { zone: "left_hero",   mode: "interlock_hero",     microEn: "SHINKAI",    anchors: { "沈": { s: 1.80, extTop: 0.32, extRight: 1.00 }, "暗": { s: 1.60, extRight: 0.90 }, "闇": { s: 1.70, extBot: 0.34 } } },
    7:  { zone: "left_hero",   mode: "bridge_editorial",   microEn: "AWAKENING",  anchors: { "知": { s: 1.70, extRight: 1.15, rulerTicks: true, microEn: "SEEK" }, "心": { s: 1.46 }, "見": { s: 1.46 } } },
    8:  { zone: "right",       mode: "split_callout",      microEn: "INSOMNIA",   anchors: { "昼": { s: 1.72, extLeft: 0.85, dottedLeft: true }, "夜": { s: 1.90, extTop: 0.36, extRight: 1.00 }, "無": { s: 1.66, extRight: 0.90 }, "続": { s: 1.74, extTop: 0.30, extRight: 1.25, rulerTicks: true, microEn: "INSOMNIA" } } },
    9:  { zone: "mid_right",   mode: "diagonal_cascade",   microEn: "FREEDOM",    anchors: { "自": { s: 1.48 }, "由": { s: 1.48 }, "羽": { s: 1.92, extRight: 1.20, rulerTicks: true, microEn: "WINGS" }, "泳": { s: 1.62 }, "麗": { s: 1.78 } } },
    10: { zone: "left",        mode: "quiet_horizon",      microEn: "REFRACTION", anchors: { "光": { s: 2.24, extTop: 0.38, extLeft: 0.90, extRight: 1.42, rulerTicks: true, microEn: "REFRACTION" }, "合": { s: 1.58 } } },
    11: { zone: "left",        mode: "monument_single",    microEn: "FALSEHOOD",  anchors: { "気": { s: 1.50 }, "返": { s: 1.48 }, "嘘": { s: 2.42, extRight: 1.42, rulerTicks: true, microEn: "FALSEHOOD" }, "私": { s: 1.60, extBot: 0.30 } } },
    12: { zone: "left_hero",   mode: "interlock_hero",     microEn: "SUBMERGE",   anchors: { "沈": { s: 1.80, extTop: 0.32, extRight: 1.00 }, "暗": { s: 1.60, extRight: 0.90 }, "闇": { s: 1.68, extBot: 0.32 } } },
    13: { zone: "left_hero",   mode: "bridge_editorial",   microEn: "COURAGE",    geoKata: true, anchors: { "心": { s: 1.55 }, "勇": { s: 1.60 }, "黒": { s: 1.56 }, "海": { s: 1.82, extRight: 1.00 }, "許": { s: 1.74, extBot: 0.32, extRight: 1.25, rulerTicks: true, microEn: "COURAGE" } } },
    14: { zone: "left",        mode: "diagonal_cascade",   microEn: "STAINED",    anchors: { "服": { s: 1.60 }, "汚": { s: 1.80, extRight: 1.00 }, "笑": { s: 1.86, extLeft: 0.85, dottedLeft: true, extRight: 0.90 }, "醜": { s: 1.74, extRight: 1.22, rulerTicks: true, microEn: "DISTORT" } } },
    15: { zone: "right",       mode: "split_callout",      microEn: "SOLITUDE",   anchors: { "誰": { s: 1.80, extRight: 1.05 }, "無": { s: 1.78, extRight: 1.05 }, "放": { s: 2.08, extTop: 0.38, extLeft: 0.85, dottedLeft: true, extRight: 1.18, rulerTicks: true, microEn: "LEAVE ME" } } },
    16: { zone: "upper_right", mode: "monument_single",    microEn: "SILENCE",    anchors: { "声": { s: 2.48, extTop: 0.40, extLeft: 0.90, dottedLeft: true, extRight: 1.42, rulerTicks: true, microEn: "SILENCE" }, "溢": { s: 1.76, extRight: 1.15 } } },
    17: { zone: "left",        mode: "split_callout",      microEn: "VANISHED",   anchors: { "瞬": { s: 1.88, extRight: 1.05 }, "姿": { s: 1.50 }, "消": { s: 2.08, extTop: 0.40, extRight: 1.32, rulerTicks: true, microEn: "VANISHED" } } },
    18: { zone: "lower_right", mode: "monument_single",    microEn: "ECLIPSE",    anchors: { "焦": { s: 1.76, extTop: 0.34 }, "闇": { s: 2.42, extBot: 0.42 }, "隠": { s: 1.60, extRight: 1.25, rulerTicks: true, microEn: "ECLIPSE" } } },
    19: { zone: "right",       mode: "interlock_hero",     microEn: "LIMIT",      anchors: { "限": { s: 1.0, extBot: 0.42 }, "界": { s: 1.0, extBot: 0.40 }, "少": { s: 1.0, extTop: 0.42 }, "女": { s: 1.0, extRight: 1.45, rulerTicks: true, microEn: "LIMIT" }, "手": { s: 1.82, extLeft: 0.90, extRight: 1.10 } } },
    20: { zone: "upper_left",  mode: "split_callout",      microEn: "TRUE COLOR", anchors: { "君": { s: 1.48 }, "素": { s: 1.44 }, "色": { s: 2.02, extRight: 1.42, rulerTicks: true, microEn: "TRUE COLOR" }, "隠": { s: 1.56 } } },
    21: { zone: "lower_right", mode: "interlock_hero",     microEn: "BLESSING",   geoKata: true, anchors: { "腕": { s: 1.72, extRight: 1.00 }, "引": { s: 1.68, extTop: 0.32, extBot: 0.32 }, "祝": { s: 1.46 }, "福": { s: 1.46 } } },
    22: { zone: "left_hero",   mode: "bridge_editorial",   microEn: "RESONANCE",  anchors: { "知": { s: 1.70, extRight: 1.20, rulerTicks: true, microEn: "FOUND YOU" }, "心": { s: 1.46 }, "見": { s: 1.46 } } },
    23: { zone: "left_hero",   mode: "monument_single",    microEn: "ASCEND",     anchors: { "海": { s: 1.94, extRight: 1.10 }, "出": { s: 2.10, extTop: 0.42 }, "飛": { s: 2.04 }, "立": { s: 2.10, extTop: 0.40, extLeft: 0.90, extRight: 1.42, rulerTicks: true, microEn: "ASCEND" } } },
  };

  function groupCharsByLine(phrase) {
    const groups = [[], [], []];
    for (let i = 0; i < phrase.chars.length; i++) {
      const ch = phrase.chars[i];
      const li = clamp(ch.line || 0, 0, 2);
      groups[li].push({ ch, idx: i });
    }
    return groups.filter((g) => g.length > 0);
  }

  function layoutRowItems(line, basePx, des, isHeroRow) {
    const anchors = des.anchors || {};
    const CT = global.CustomTypo;
    const useGeo = Boolean(des.geoKata);
    const items = [];

    for (let k = 0; k < line.length; k++) {
      const it = line[k];
      const ch = it.ch;
      const isK = ch.script === "kanji";
      const isKata = ch.script === "katakana";
      const a = (isK && anchors[ch.c]) ? anchors[ch.c] : null;

      const atLineHead = k === 0 || (k === 1 && line[0].ch.c === "「");
      const atLineTail =
        k === line.length - 1 ||
        (k === line.length - 2 && /[！？。…、\s]/.test(line[k + 1].ch.c));

      if (isK) {
        const sMult = isHeroRow ? (a && a.s ? a.s : 1.0) : (a && a.s ? a.s : 1.36);
        const charPx = basePx * sMult;
        const wideScale = isHeroRow ? 1.64 : (sMult >= 1.75 ? 1.68 : 1.56);

        const allowLeft = Boolean(a && a.extLeft && atLineHead);
        const allowRightEnd = Boolean(a && a.extRight && atLineTail);
        const allowRightMid = Boolean(a && a.extRight && !atLineTail && sMult >= 1.65 && k < line.length - 1);
        const beamRunway = allowRightMid ? a.extRight * charPx * 0.85 : 0;

        const baseAdv = charPx * (wideScale + 0.04);
        items.push({
          kind: "kanji",
          it,
          px: charPx,
          baseAdv,
          adv: baseAdv + beamRunway,
          wideScale,
          extCfg: a || {},
          allowLeft,
          allowRight: allowRightEnd || allowRightMid,
          isTailRight: allowRightEnd,
        });
      } else if (isKata && useGeo && CT) {
        const charPx = basePx * 1.12;
        const adv = charPx * 1.98;
        items.push({ kind: "geokata", it, px: charPx, baseAdv: adv, adv });
      } else {
        const charPx = basePx * (ch.script === "punct" ? 0.88 : 0.94);
        const wideScale = isKata ? 1.48 : 1.36;
        const adv = ch.c === " " ? charPx * 0.44 : charPx * (wideScale + 0.04);
        items.push({ kind: "kana", it, px: charPx, wideScale, baseAdv: adv, adv });
      }
    }
    const rawW = items.reduce((s, r) => s + r.adv, 0);
    return { items, rawW };
  }

  function drawRow(ctx, row, xLeft, yCenter, fit, t, exitEase, presetDefault, inkColor, exitMode) {
    const CT = global.CustomTypo;
    const AE = global.AEEase;
    if (!CT) return;
    let cursorX = xLeft;
    const rowCenterX = xLeft + (row.rawW * fit) * 0.5;

    for (let k = 0; k < row.items.length; k++) {
      const node = row.items[k];
      const adv = node.adv * fit;
      const baseAdv = node.baseAdv * fit;
      const px = node.px * fit;
      let cx = cursorX + baseAdv * 0.5;
      const dt = t - node.it.ch.start;

      if (presetDefault === "tracking_resolve" && AE) {
        const trackU = dt < 0 ? 0 : AE.expoOut(clamp(dt / 0.36, 0, 1));
        cx += (cx - rowCenterX) * 0.24 * (1.0 - trackU);
      }

      if (node.kind === "kanji") {
        const cfg = node.extCfg || {};
        const preset = cfg.s >= 1.75 ? "slam_scale" : presetDefault;
        const midExtLen = (!node.isTailRight && node.allowRight && cfg.extRight)
          ? cfg.extRight * 0.72
          : cfg.extRight;

        CT.drawExtendedKanji(ctx, node.it.ch.c, cx, yCenter, px, dt, exitEase, {
          preset,
          charIndex: k,
          exitMode,
          wideScale: node.wideScale,
          scaleY: 0.85,
          inkColor,
          extLeft: node.allowLeft ? cfg.extLeft : undefined,
          dottedLeft: node.allowLeft ? cfg.dottedLeft : false,
          extRight: node.allowRight ? midExtLen : undefined,
          microEn: node.allowRight ? cfg.microEn : undefined,
          extTop: cfg.extTop,
          extBot: cfg.extBot,
          wireEcho: Boolean(cfg.s >= 2.25),
        });
      } else if (node.kind === "geokata") {
        CT.drawGeometricKatakana(ctx, node.it.ch.c, cx, yCenter, px, dt, exitEase, {
          preset: "skew_slide",
          charIndex: k,
          exitMode,
          aspect: 1.76,
          inkColor,
        });
      } else {
        const kanaPreset =
          (presetDefault === "tracking_resolve" || presetDefault === "mask_wipe_up")
            ? presetDefault
            : "kana_drop_spin";
        CT.drawWideKana(ctx, node.it.ch.c, cx, yCenter, px, dt, exitEase, {
          preset: kanaPreset,
          charIndex: k,
          exitMode,
          wideScale: node.wideScale || 1.36,
          scaleY: 0.88,
          inkColor,
        });
      }
      cursorX += adv;
    }
  }

  function renderInterlockingHeroGroup(ctx, chars, cx, cy, px, phraseStart, t, exitEase, inkColor, microEn, exitMode) {
    const CT = global.CustomTypo;
    if (!CT || chars.length === 0) return;
    const wideScale = 1.64;
    const scaleY = 0.85;
    const step = px * 1.60;
    const totalW = (chars.length - 1) * step;
    const x0 = cx - totalW * 0.5;
    const str = chars.map((x) => x.ch.c).join("");

    const perCfg =
      str === "深海少女"
        ? [{ extBot: 0.40 }, {}, { extTop: 0.42 }, { extRight: 1.45, microEn: microEn || "SHINKAI" }]
        : str === "限界少女"
        ? [{ extBot: 0.42 }, { extBot: 0.38 }, { extTop: 0.42 }, { extRight: 1.42, microEn: microEn || "LIMIT" }]
        : [{ extRight: 0.6 }, { extRight: 1.1, microEn }];

    for (let i = 0; i < chars.length; i++) {
      const item = chars[i];
      const cfg = perCfg[i] || {};
      const dt = t - item.ch.start;
      CT.drawExtendedKanji(ctx, item.ch.c, x0 + i * step, cy, px, dt, exitEase, {
        preset: i === 0 ? "slam_scale" : "back_pop",
        charIndex: i,
        exitMode,
        wideScale,
        scaleY,
        inkColor,
        extTop: cfg.extTop,
        extBot: cfg.extBot,
        extRight: cfg.extRight,
        microEn: cfg.microEn,
        wireEcho: i === chars.length - 1,
      });
    }
  }

  function renderPhrase(ctx, phrase, t, themeOpts) {
    if (t < phrase.vis_start || t > phrase.vis_end) return;

    const AE = global.AEEase;
    const CT = global.CustomTypo;
    const isPaper = Boolean(themeOpts && themeOpts.paperMode);
    const inkColor = isPaper ? "#101B2E" : "#ffffff";

    const des = PHRASE_DESIGN[phrase.id] || { zone: "left", mode: "diagonal_cascade", anchors: {} };
    const bounds = ZONES[des.zone] || ZONES.left;
    const availW = bounds.x1 - bounds.x0;
    const exitMode =
      (des.mode === "quiet_horizon" || des.mode === "monument_single") ? "blur_dissolve" :
      (des.mode === "arch_katakana_hero" || des.mode === "interlock_hero") ? "slide_left" :
      des.mode === "split_callout" ? "mask_drop" :
      "lift_blur";

    const exitDur = Math.min(0.24, Math.max(0.14, (phrase.vis_end - phrase.start) * 0.22));
    const exitStart = phrase.vis_end - exitDur;
    const exitU = t > exitStart ? clamp((t - exitStart) / Math.max(0.05, exitDur), 0, 1) : 0;
    const exitEase = AE.expoIn(exitU);

    const groups = groupCharsByLine(phrase);
    ctx.save();

    let rulerY = bounds.cy + 195;
    let rulerX0 = bounds.x0 + 18;
    let rulerX1 = bounds.x1 - 18;

    if (des.mode === "interlock_hero") {
      const heroPx = groups.length === 2 ? 90 : 96;
      renderInterlockingHeroGroup(
        ctx,
        groups[0],
        bounds.cx - 24,
        bounds.cy + (groups.length === 2 ? -95 : -132),
        heroPx,
        phrase.vis_start,
        t,
        exitEase,
        inkColor,
        des.microEn,
        exitMode
      );

      for (let g = 1; g < groups.length; g++) {
        const subPx = g === 1 ? 48 : 42;
        const row = layoutRowItems(groups[g], subPx, des, false);
        const fit = row.rawW > availW * 0.92 ? (availW * 0.92) / row.rawW : 1.0;
        const rowW = row.rawW * fit;
        const xOff = g === 1 ? 14 : -10;
        const xStart = clamp(bounds.cx + xOff - rowW * 0.5, bounds.x0 + 14, bounds.x1 - rowW - 14);
        const yRow = bounds.cy + (groups.length === 2 ? 72 : g === 1 ? 24 : 138);
        drawRow(ctx, row, xStart, yRow, fit, t, exitEase, g === 1 ? "back_pop" : "mask_wipe_up", inkColor, exitMode);
        rulerY = yRow + 68;
      }
    } else if (des.mode === "bridge_editorial") {
      const row0Text = groups[0].map((x) => x.ch.c).join("");
      if (row0Text === "深海少女") {
        renderInterlockingHeroGroup(ctx, groups[0], bounds.cx - 22, bounds.cy - 134, 94, phrase.vis_start, t, exitEase, inkColor, des.microEn, exitMode);
      } else {
        const row0 = layoutRowItems(groups[0], 50, des, false);
        const fit0 = row0.rawW > availW * 0.92 ? (availW * 0.92) / row0.rawW : 1.0;
        const w0 = row0.rawW * fit0;
        const x0 = clamp(bounds.cx - w0 * 0.5, bounds.x0 + 12, bounds.x1 - w0 - 12);
        drawRow(ctx, row0, x0, bounds.cy - 128, fit0, t, exitEase, "slam_scale", inkColor, exitMode);
      }

      const lineRev = AE.expoOut(clamp((t - phrase.vis_start) / 0.36, 0, 1)) * (1.0 - exitEase);
      if (lineRev > 0.01) {
        const yRule = bounds.cy - 40;
        const x0R = bounds.x0 + 20;
        const x1R = x0R + (availW * 0.86) * lineRev;
        ctx.save();
        ctx.globalAlpha = lineRev * 0.55;
        ctx.strokeStyle = inkColor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x0R, yRule);
        ctx.lineTo(x1R, yRule);
        ctx.stroke();
        ctx.restore();
      }

      for (let g = 1; g < groups.length; g++) {
        const basePx = g === 1 ? 46 : 42;
        const row = layoutRowItems(groups[g], basePx, des, false);
        const fit = row.rawW > availW * 0.92 ? (availW * 0.92) / row.rawW : 1.0;
        const rowW = row.rawW * fit;
        const xStart = clamp(bounds.cx + (g === 1 ? 10 : -8) - rowW * 0.5, bounds.x0 + 12, bounds.x1 - rowW - 12);
        const yRow = bounds.cy + (g === 1 ? 38 : 138);
        drawRow(ctx, row, xStart, yRow, fit, t, exitEase, g === 1 ? "back_pop" : "tracking_resolve", inkColor, exitMode);
        rulerY = yRow + 68;
      }
    } else if (des.mode === "arch_katakana_hero") {
      // P05 locked cleanly inside left_wide (away from Miku on the right!)
      if (groups.length >= 1) {
        const r0 = layoutRowItems(groups[0], 50, des, false);
        const f0 = r0.rawW > availW * 0.85 ? (availW * 0.85) / r0.rawW : 1.0;
        drawRow(ctx, r0, bounds.x0 + 20, bounds.cy - 175, f0, t, exitEase, "mask_wipe_up", inkColor, exitMode);
      }
      if (groups.length >= 2) {
        const g1 = groups[1];
        const kataA = g1.slice(0, 5);
        const kataB = g1.slice(5);
        const rA = layoutRowItems(kataA, 78, des, false);
        const fA = rA.rawW > availW * 0.88 ? (availW * 0.88) / rA.rawW : 1.0;
        drawRow(ctx, rA, bounds.x0 + 16, bounds.cy - 45, fA, t, exitEase, "skew_slide", inkColor, exitMode);

        if (kataB.length > 0) {
          const rB = layoutRowItems(kataB, 64, des, false);
          const fB = rB.rawW > availW * 0.94 ? (availW * 0.94) / rB.rawW : 1.0;
          drawRow(ctx, rB, bounds.x0 + 42, bounds.cy + 74, fB, t, exitEase, "skew_slide", inkColor, exitMode);
        }
      }
      if (groups.length >= 3) {
        const r2 = layoutRowItems(groups[2], 50, des, false);
        const f2 = r2.rawW > availW * 0.86 ? (availW * 0.86) / r2.rawW : 1.0;
        drawRow(ctx, r2, bounds.x0 + 24, bounds.cy + 195, f2, t, exitEase, "back_pop", inkColor, exitMode);
      }
      rulerY = bounds.cy + 258;
    } else if (des.mode === "monument_single") {
      for (let g = 0; g < groups.length; g++) {
        const basePx = groups.length === 1 ? 54 : (g === 1 ? 52 : 46);
        const row = layoutRowItems(groups[g], basePx, des, false);
        const fit = row.rawW > availW * 0.90 ? (availW * 0.90) / row.rawW : 1.0;
        const rowW = row.rawW * fit;
        const xStart = clamp(bounds.cx + (g === 0 ? -14 : 14) - rowW * 0.5, bounds.x0 + 12, bounds.x1 - rowW - 12);
        const yRow = bounds.cy + (groups.length === 1 ? 0 : g === 0 ? -78 : 78);
        drawRow(ctx, row, xStart, yRow, fit, t, exitEase, g === 0 ? "mask_wipe_up" : "slam_scale", inkColor, exitMode);
        rulerY = yRow + 76;
      }
    } else if (des.mode === "split_callout") {
      const lineRev = AE.expoOut(clamp((t - phrase.vis_start) / 0.34, 0, 1)) * (1.0 - exitEase);
      if (groups.length > 1 && lineRev > 0.01) {
        ctx.save();
        ctx.globalAlpha = lineRev * 0.45;
        ctx.strokeStyle = inkColor;
        ctx.lineWidth = 1.2;
        const hw = (availW * 0.42) * lineRev;
        ctx.beginPath();
        ctx.moveTo(bounds.cx - hw, bounds.cy + 4);
        ctx.lineTo(bounds.cx + hw, bounds.cy + 4);
        ctx.stroke();
        ctx.restore();
      }
      for (let g = 0; g < groups.length; g++) {
        const basePx = groups.length === 1 ? 52 : 46;
        const row = layoutRowItems(groups[g], basePx, des, false);
        const fit = row.rawW > availW * 0.92 ? (availW * 0.92) / row.rawW : 1.0;
        const rowW = row.rawW * fit;
        const xTarget = g === 0 ? bounds.x0 + 14 : Math.max(bounds.x0 + 14, bounds.x1 - 14 - rowW);
        const yRow = bounds.cy + (groups.length === 1 ? 0 : g === 0 ? -72 : 82);
        drawRow(ctx, row, xTarget, yRow, fit, t, exitEase, g === 0 ? "back_pop" : "slam_scale", inkColor, exitMode);
        rulerY = yRow + 72;
      }
    } else if (des.mode === "quiet_horizon") {
      for (let g = 0; g < groups.length; g++) {
        const basePx = g === 0 ? 48 : 44;
        const row = layoutRowItems(groups[g], basePx, des, false);
        const fit = row.rawW > availW * 0.92 ? (availW * 0.92) / row.rawW : 1.0;
        const rowW = row.rawW * fit;
        const xStart = clamp(bounds.cx - rowW * 0.5, bounds.x0 + 14, bounds.x1 - rowW - 14);
        const yRow = bounds.cy + (groups.length === 1 ? 0 : g === 0 ? -64 : 70);
        drawRow(ctx, row, xStart, yRow, fit, t, exitEase, "tracking_resolve", inkColor, exitMode);
        rulerY = yRow + 68;
      }
    } else {
      for (let g = 0; g < groups.length; g++) {
        const basePx = 46;
        const row = layoutRowItems(groups[g], basePx, des, false);
        const fit = row.rawW > availW * 0.92 ? (availW * 0.92) / row.rawW : 1.0;
        const rowW = row.rawW * fit;
        const xOff = g === 0 ? -20 : g === 1 ? 22 : -6;
        const xStart = clamp(bounds.cx + xOff - rowW * 0.5, bounds.x0 + 12, bounds.x1 - rowW - 12);
        const stepY = groups.length === 3 ? 110 : 82;
        const yRow = bounds.cy + (groups.length === 1 ? 0 : (g - (groups.length - 1) * 0.5) * stepY);
        drawRow(ctx, row, xStart, yRow, fit, t, exitEase, g === 0 ? "mask_wipe_up" : "back_pop", inkColor, exitMode);
        rulerY = yRow + 68;
      }
    }

    // Clean borderless Noto Serif CJK SC subtitle below viewport matte border with soft focus fade
    if (phrase.zh) {
      const subPaper = Boolean(isPaper || (themeOpts && themeOpts.paperBorder));
      const subColor = subPaper ? "#101B2E" : inkColor;
      const zhIn = AE.quartOut(clamp((t - phrase.vis_start) / 0.30, 0, 1));
      const zhAlpha = zhIn * (1.0 - exitEase) * 0.94;
      if (zhAlpha > 0.01) {
        const zhDy = 10.0 * (1.0 - zhIn) - 8.0 * exitEase;
        const zhBlur = (1.0 - zhIn) * 4.0 + exitEase * 4.5;
        ctx.save();
        ctx.globalAlpha = zhAlpha;
        if (zhBlur >= 0.45) {
          ctx.filter = `blur(${zhBlur.toFixed(1)}px)`;
        }
        ctx.font = `500 24px "Noto Serif CJK SC", "Noto Sans CJK SC", serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (!subPaper) {
          ctx.shadowColor = "rgba(4, 10, 20, 0.78)";
          ctx.shadowBlur = 6;
          ctx.shadowOffsetY = 1;
        }
        ctx.fillStyle = subColor;
        ctx.fillText(phrase.zh, 960, 1022 + zhDy);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  global.TextAliveTypo = {
    getPhraseDesign(id) {
      return PHRASE_DESIGN[id] || null;
    },
    render(ctx, data, t, themeOpts) {
      const phrases = data.phrases || [];
      for (let i = 0; i < phrases.length; i++) {
        renderPhrase(ctx, phrases[i], t, themeOpts);
      }
    },
  };
})(window);
