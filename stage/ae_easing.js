/**
 * After Effects Graph-Editor Cubic-Bezier Easing Library (Zero-Breathing, Monotonic + Single Overshoot).
 * Used across camera rigs, directional whip-pans, Track Matte wipes, and TextAlive character choreography.
 */
(function (global) {
  "use strict";

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  function cubicBezier(x1, y1, x2, y2) {
    const cx = 3.0 * x1;
    const bx = 3.0 * (x2 - x1) - cx;
    const ax = 1.0 - cx - bx;

    const cy = 3.0 * y1;
    const by = 3.0 * (y2 - y1) - cy;
    const ay = 1.0 - cy - by;

    function sampleX(t) {
      return ((ax * t + bx) * t + cx) * t;
    }

    function sampleY(t) {
      return ((ay * t + by) * t + cy) * t;
    }

    function sampleDX(t) {
      return (3.0 * ax * t + 2.0 * bx) * t + cx;
    }

    function solveCurveX(x) {
      let t = x;
      for (let i = 0; i < 8; i++) {
        const err = sampleX(t) - x;
        if (Math.abs(err) < 1e-6) return t;
        const d = sampleDX(t);
        if (Math.abs(d) < 1e-6) break;
        t -= err / d;
      }
      let lo = 0.0;
      let hi = 1.0;
      t = clamp(x, 0.0, 1.0);
      for (let i = 0; i < 24 && lo < hi; i++) {
        const xEst = sampleX(t);
        if (Math.abs(xEst - x) < 1e-6) return t;
        if (x > xEst) lo = t;
        else hi = t;
        t = 0.5 * (lo + hi);
      }
      return t;
    }

    return function ease(u) {
      if (u <= 0.0) return 0.0;
      if (u >= 1.0) return 1.0;
      return sampleY(solveCurveX(u));
    };
  }

  function cubicBezierDeriv(fn, u) {
    const u0 = Math.max(0.0, u - 1e-3);
    const u1 = Math.min(1.0, u + 1e-3);
    const du = Math.max(1e-4, u1 - u0);
    return (fn(u1) - fn(u0)) / du;
  }

  const expoOut = cubicBezier(0.16, 1.0, 0.30, 1.0);
  const expoIn = cubicBezier(0.70, 0.0, 0.84, 0.0);
  const expoInOut = cubicBezier(0.87, 0.0, 0.13, 1.0);
  const quartOut = cubicBezier(0.25, 1.0, 0.50, 1.0);
  const quartInOut = cubicBezier(0.76, 0.0, 0.24, 1.0);
  const backOutPop = cubicBezier(0.22, 1.28, 0.36, 1.0);

  function speedRamp(u, fastFrac = 0.22, fastShare = 0.42) {
    const x = clamp(u, 0.0, 1.0);
    if (x <= fastFrac) {
      return expoOut(x / Math.max(1e-4, fastFrac)) * fastShare;
    }
    const tail = (x - fastFrac) / Math.max(1e-4, 1.0 - fastFrac);
    // Gentle C1/smooth cruise through remainder without any reversal
    return fastShare + quartOut(tail) * 0.15 * (1.0 - fastShare) + tail * 0.85 * (1.0 - fastShare);
  }

  global.AEEase = {
    clamp,
    cubicBezier,
    cubicBezierDeriv,
    expoOut,
    expoIn,
    expoInOut,
    quartOut,
    quartInOut,
    backOutPop,
    speedRamp,
  };
})(window);
