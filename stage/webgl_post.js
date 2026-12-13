/**
 * Dual-Layer WebGL2 Optical, 15-Tap Motion Blur & Opus 5.6 Editorial Color Unifier (1920x1080 @ 60fps).
 * v7 upgrades:
 *   - Separate premultiplied foreground typography texture (uTypo) composited AFTER background blur/LUT
 *     so directional & radial camera motion blur never smears legible typography unnecessarily.
 *   - Unified 15-tap shutter blur supporting linear directional whip blur (uMotionBlur) +
 *     radial zoom / circular spin blur (uRadialBlur) with deterministic jitter (zero banding).
 *   - Viewport-masked Bloom extract so #ECECE8 paper matte borders never bleed glow into artwork.
 */

(function (global) {
  "use strict";

  const VERT_SRC = `#version 300 es
    precision highp float;
    const vec2 POS[4] = vec2[](
      vec2(-1.0, -1.0),
      vec2( 1.0, -1.0),
      vec2(-1.0,  1.0),
      vec2( 1.0,  1.0)
    );
    out vec2 vUv;
    void main() {
      vec2 p = POS[gl_VertexID];
      vUv = p * 0.5 + 0.5;
      gl_Position = vec4(p, 0.0, 1.0);
    }
  `;

  const EXTRACT_FRAG = `#version 300 es
    precision mediump float;
    uniform sampler2D uTex;
    uniform sampler2D uTypo;
    uniform float uThresh;
    uniform float uHasTypo;
    uniform float uTypoBloom;
    uniform vec4 uViewportRect;
    in vec2 vUv;
    out vec4 fragColor;
    void main() {
      bool inVp = (
        vUv.x >= uViewportRect.x && vUv.x <= uViewportRect.z &&
        vUv.y >= uViewportRect.y && vUv.y <= uViewportRect.w
      );
      if (!inVp) {
        fragColor = vec4(0.0, 0.0, 0.0, 1.0);
        return;
      }
      vec2 suv = vec2(vUv.x, 1.0 - vUv.y);
      vec3 c = texture(uTex, suv).rgb;
      if (uHasTypo > 0.5 && uTypoBloom > 0.01) {
        vec4 ty = texture(uTypo, suv);
        c = c * (1.0 - ty.a * uTypoBloom) + ty.rgb * uTypoBloom;
      }
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float knee = smoothstep(uThresh - 0.10, uThresh + 0.16, lum);
      fragColor = vec4(c * knee, 1.0);
    }
  `;

  const BLUR_FRAG = `#version 300 es
    precision mediump float;
    uniform sampler2D uTex;
    uniform vec2 uDir;
    in vec2 vUv;
    out vec4 fragColor;
    void main() {
      vec3 sum = texture(uTex, vUv).rgb * 0.227027;
      sum += texture(uTex, vUv + uDir * 1.384615).rgb * 0.316216;
      sum += texture(uTex, vUv - uDir * 1.384615).rgb * 0.316216;
      sum += texture(uTex, vUv + uDir * 3.230769).rgb * 0.070270;
      sum += texture(uTex, vUv - uDir * 3.230769).rgb * 0.070270;
      fragColor = vec4(sum, 1.0);
    }
  `;

  const COMPOSE_FRAG = `#version 300 es
    precision highp float;
    uniform sampler2D uScene;
    uniform sampler2D uBloom;
    uniform sampler2D uTypo;
    uniform float uHasTypo;
    uniform float uTime;
    uniform float uBloomAmp;
    uniform float uChroma;
    uniform float uInvertFlash;
    uniform vec2 uMotionBlur;
    uniform vec4 uRadialBlur;     // xy = center GL UV, z = radial zoom strength, w = spin strength
    uniform vec2 uTypoBlur;       // subtle linear whip blur on typo layer when whip-panning
    uniform vec3 uGradeTint;
    uniform vec4 uLens;
    uniform float uGradeStrength; // 0.0 = raw graphic colors (opus_geo_burst / paper_grid), 1.0 = Opus matte LUT
    uniform float uWarmth;        // 0.0 = deep Prussian slate, 0.35 = porcelain-ice dawn
    uniform vec4 uViewportRect;   // vec4(x0, y0, x1, y1) in bottom-left GL UV
    in vec2 vUv;
    out vec4 fragColor;

    vec2 toSceneUv(vec2 u) {
      return vec2(u.x, 1.0 - u.y);
    }

    vec3 sampleSceneCA(vec2 uv, float ca, vec2 clampMin, vec2 clampMax) {
      vec2 cu = clamp(uv, clampMin, clampMax);
      if (ca <= 0.0005) {
        return texture(uScene, toSceneUv(cu)).rgb;
      }
      vec2 off = (cu - vec2(0.5)) * ca;
      float r = texture(uScene, toSceneUv(clamp(cu + off, clampMin, clampMax))).r;
      float g = texture(uScene, toSceneUv(cu)).g;
      float b = texture(uScene, toSceneUv(clamp(cu - off, clampMin, clampMax))).b;
      return vec3(r, g, b);
    }

    vec3 sampleUnifiedBlur(vec2 uv, float ca, vec2 vel, vec2 clampMin, vec2 clampMax) {
      float vel2 = dot(vel, vel);
      if (vel2 <= 1e-7) {
        return sampleSceneCA(uv, ca, clampMin, clampMax);
      }
      float vLen = sqrt(vel2);
      vec2 cVel = vel * min(1.0, 0.14 / max(vLen, 1e-6));
      float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
      vec3 accum = vec3(0.0);
      float wSum = 0.0;
      if (vLen < 0.032) {
        for (int i = -2; i <= 2; i++) {
          float w = (float(i) + j * 0.75) / 2.0;
          float wt = 1.0 - 0.22 * abs(w);
          vec2 su = clamp(uv + cVel * w, clampMin, clampMax);
          accum += texture(uScene, toSceneUv(su)).rgb * wt;
          wSum += wt;
        }
      } else {
        for (int i = -3; i <= 3; i++) {
          float w = (float(i) + j * 0.72) / 3.0;
          float wt = 1.0 - 0.22 * abs(w);
          vec2 su = clamp(uv + cVel * w, clampMin, clampMax);
          accum += texture(uScene, toSceneUv(su)).rgb * wt;
          wSum += wt;
        }
      }
      vec3 res = accum / max(wSum, 1e-5);
      if (vLen > 0.015) {
        vec2 caOff = cVel * 0.10;
        float rEdge = texture(uScene, toSceneUv(clamp(uv + caOff, clampMin, clampMax))).r;
        float bEdge = texture(uScene, toSceneUv(clamp(uv - caOff, clampMin, clampMax))).b;
        res.r = mix(res.r, rEdge, 0.25);
        res.b = mix(res.b, bEdge, 0.25);
      }
      return res;
    }

    vec4 sampleTypoLayer(vec2 uv, vec2 tBlur) {
      if (uHasTypo < 0.5) return vec4(0.0);
      if (dot(tBlur, tBlur) <= 1e-7) {
        return texture(uTypo, toSceneUv(uv));
      }
      vec4 acc = vec4(0.0);
      for (int i = -2; i <= 2; i++) {
        float w = float(i) / 2.0;
        vec2 su = clamp(uv + tBlur * w, vec2(0.0), vec2(1.0));
        acc += texture(uTypo, toSceneUv(su));
      }
      return acc * 0.2;
    }

    void main() {
      vec2 uv = vUv;
      bool inVp = (
        uv.x >= uViewportRect.x && uv.x <= uViewportRect.z &&
        uv.y >= uViewportRect.y && uv.y <= uViewportRect.w
      );

      if (!inVp) {
        vec3 col = texture(uScene, toSceneUv(uv)).rgb;
        if (uHasTypo > 0.5) {
          vec4 typo = sampleTypoLayer(uv, vec2(0.0));
          col = col * (1.0 - typo.a) + typo.rgb;
        }
        fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        return;
      }

      vec2 clampMin = uViewportRect.xy + vec2(0.0005);
      vec2 clampMax = uViewportRect.zw - vec2(0.0005);
      vec2 aspect = vec2(1920.0 / 1080.0, 1.0);

      float lensMask = 0.0;
      float lensRim = 0.0;
      float lensDisp = 0.0;
      vec2 sampleUv = uv;

      if (uLens.w > 0.01 && uLens.z > 0.01) {
        vec2 d = (uv - uLens.xy) * aspect;
        float dist = length(d);
        float rad = uLens.z;
        if (dist < rad) {
          float q = dist / rad;
          lensMask = smoothstep(1.0, 0.94, q) * uLens.w;
          float mag = mix(0.14, 0.24, q * q) * uLens.w;
          sampleUv = clamp(uv - (d / aspect) * mag, clampMin, clampMax);
          lensDisp = (q * q) * 0.0045 * uLens.w;
          lensRim = pow(q, 5.5) * (1.0 - smoothstep(0.96, 1.0, q)) * uLens.w;
        }
      }

      // Unified per-pixel shutter velocity: linear whip + radial zoom + circular spin
      vec2 rd = sampleUv - uRadialBlur.xy;
      vec2 rPerp = vec2(-rd.y * (1080.0 / 1920.0), rd.x * (1920.0 / 1080.0));
      vec2 pixVel = uMotionBlur + (-rd * uRadialBlur.z) + (rPerp * uRadialBlur.w);

      float totalCA = min(0.005, uChroma + lensDisp);
      vec3 base = sampleUnifiedBlur(sampleUv, totalCA, pixVel, clampMin, clampMax);
      vec3 bloom = texture(uBloom, clamp(sampleUv, 0.0, 1.0)).rgb;

      vec3 col = base + bloom * uBloomAmp;

      if (lensMask > 0.001) {
        col = mix(col, col * vec3(0.94, 1.02, 1.06) + vec3(0.008, 0.018, 0.032), lensMask * 0.32);
      }
      if (lensRim > 0.001) {
        col += vec3(0.76, 0.92, 1.00) * lensRim * 0.26;
      }

      col = mix(col, vec3(0.94, 0.96, 0.99), clamp(uInvertFlash, 0.0, 0.72));

      if (uGradeStrength > 0.01) {
        float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
        float sat = mix(0.42, 0.54, clamp(uWarmth, 0.0, 1.0));
        vec3 desat = mix(vec3(lum), col, sat);

        // Opus 3-Tone Matte Editorial Palette (Prussian charcoal -> cobalt slate -> cool paper white)
        vec3 cShadow = vec3(0.055, 0.082, 0.138);
        vec3 cMid = mix(vec3(0.18, 0.34, 0.55), vec3(0.26, 0.48, 0.62), clamp(uWarmth, 0.0, 1.0));
        vec3 cHigh = mix(vec3(0.92, 0.95, 0.98), vec3(0.96, 0.96, 0.93), clamp(uWarmth, 0.0, 1.0));

        float tLow = smoothstep(0.02, 0.48, lum);
        float tHigh = smoothstep(0.42, 0.94, lum);
        vec3 pal = mix(cShadow, cMid, tLow);
        pal = mix(pal, cHigh, tHigh);

        vec3 graded = mix(desat, pal, 0.44);

        // Subtle gouache/editorial flatness
        vec3 flatC = floor(graded * 8.0 + 0.5) / 8.0;
        graded = mix(graded, flatC, 0.12);

        // Subtle 45-degree editorial print halftone dots in mid-shadows (deterministic, zero shimmer)
        vec2 hp = gl_FragCoord.xy;
        vec2 hRot = vec2(hp.x + hp.y, hp.y - hp.x) * 0.70710678;
        vec2 cell = fract(hRot / 5.5) - 0.5;
        float dotPattern = smoothstep(0.1296, 0.0256, dot(cell, cell));
        float htMask = smoothstep(0.08, 0.30, lum) * smoothstep(0.62, 0.28, lum);
        graded *= 1.0 - (0.028 * dotPattern * htMask);

        graded = clamp(graded * uGradeTint, 0.0, 1.0);
        col = mix(col, graded, clamp(uGradeStrength, 0.0, 1.0));
      }

      // Gentle vignette relative to inner viewport
      vec2 vpSpan = max(uViewportRect.zw - uViewportRect.xy, vec2(0.1));
      vec2 vpUv = (uv - uViewportRect.xy) / vpSpan;
      vec2 vig = (vpUv - 0.5) * vec2(1.12, 1.0);
      float vigAmp = mix(0.04, 0.14, clamp(uGradeStrength, 0.0, 1.0));
      float vigMask = 1.0 - dot(vig, vig) * vigAmp;
      col *= clamp(vigMask, 0.80, 1.0);

      // Composite crisp premultiplied typography layer AFTER background motion blur & LUT
      if (uHasTypo > 0.5) {
        vec4 typo = sampleTypoLayer(uv, uTypoBlur);
        typo.rgb = mix(typo.rgb, vec3(0.95, 0.97, 1.0) * typo.a, clamp(uInvertFlash * 0.25, 0.0, 0.25));
        col = col * (1.0 - typo.a) + typo.rgb;
      }

      fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  function compileShader(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error("Shader compile error: " + gl.getShaderInfoLog(s));
    }
    return s;
  }

  function createProgram(gl, fragSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error("Program link error: " + gl.getProgramInfoLog(p));
    }
    return p;
  }

  function createTarget(gl, w, h) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h };
  }

  class WebGLPostProcessor {
    constructor(glCanvas) {
      const gl = glCanvas.getContext("webgl2", {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
      if (!gl) throw new Error("WebGL2 unavailable");
      this.gl = gl;
      this.w = glCanvas.width;
      this.h = glCanvas.height;

      this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao);

      this.sceneTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.w, this.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

      this.typoTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.typoTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.w, this.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

      this.fboExtract = createTarget(gl, 320, 180);
      this.fboBlurA = createTarget(gl, 160, 90);
      this.fboBlurB = createTarget(gl, 160, 90);

      this.progExtract = createProgram(gl, EXTRACT_FRAG);
      this.progBlur = createProgram(gl, BLUR_FRAG);
      this.progCompose = createProgram(gl, COMPOSE_FRAG);

      this.locExtTex = gl.getUniformLocation(this.progExtract, "uTex");
      this.locExtTypo = gl.getUniformLocation(this.progExtract, "uTypo");
      this.locExtThresh = gl.getUniformLocation(this.progExtract, "uThresh");
      this.locExtHasTypo = gl.getUniformLocation(this.progExtract, "uHasTypo");
      this.locExtTypoBloom = gl.getUniformLocation(this.progExtract, "uTypoBloom");
      this.locExtVp = gl.getUniformLocation(this.progExtract, "uViewportRect");

      this.locBlurTex = gl.getUniformLocation(this.progBlur, "uTex");
      this.locBlurDir = gl.getUniformLocation(this.progBlur, "uDir");

      this.locScene = gl.getUniformLocation(this.progCompose, "uScene");
      this.locBloom = gl.getUniformLocation(this.progCompose, "uBloom");
      this.locTypo = gl.getUniformLocation(this.progCompose, "uTypo");
      this.locHasTypo = gl.getUniformLocation(this.progCompose, "uHasTypo");
      this.locTime = gl.getUniformLocation(this.progCompose, "uTime");
      this.locBloomAmp = gl.getUniformLocation(this.progCompose, "uBloomAmp");
      this.locChroma = gl.getUniformLocation(this.progCompose, "uChroma");
      this.locFlash = gl.getUniformLocation(this.progCompose, "uInvertFlash");
      this.locMotionBlur = gl.getUniformLocation(this.progCompose, "uMotionBlur");
      this.locRadialBlur = gl.getUniformLocation(this.progCompose, "uRadialBlur");
      this.locTypoBlur = gl.getUniformLocation(this.progCompose, "uTypoBlur");
      this.locGradeTint = gl.getUniformLocation(this.progCompose, "uGradeTint");
      this.locLens = gl.getUniformLocation(this.progCompose, "uLens");
      this.locGradeStrength = gl.getUniformLocation(this.progCompose, "uGradeStrength");
      this.locWarmth = gl.getUniformLocation(this.progCompose, "uWarmth");
      this.locViewportRect = gl.getUniformLocation(this.progCompose, "uViewportRect");
    }

    render(srcCanvas, typoCanvasOrParams, maybeParams) {
      let typoCanvas = null;
      let params = maybeParams;
      if (maybeParams === undefined) {
        params = typoCanvasOrParams || {};
      } else {
        typoCanvas = typoCanvasOrParams;
        params = maybeParams || {};
      }
      const hasTypo = Boolean(typoCanvas);

      const gl = this.gl;
      gl.bindVertexArray(this.vao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, srcCanvas);

      if (hasTypo) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, this.typoTex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, typoCanvas);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      }

      const vp = params.viewportRect || [0.0, 0.0, 1.0, 1.0];

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboExtract.fbo);
      gl.viewport(0, 0, this.fboExtract.w, this.fboExtract.h);
      gl.useProgram(this.progExtract);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
      gl.uniform1i(this.locExtTex, 0);
      if (hasTypo) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, this.typoTex);
      }
      gl.uniform1i(this.locExtTypo, 2);
      gl.uniform1f(this.locExtThresh, params.bloomThresh ?? 0.87);
      gl.uniform1f(this.locExtHasTypo, hasTypo ? 1.0 : 0.0);
      gl.uniform1f(this.locExtTypoBloom, params.typoBloom ?? 1.0);
      gl.uniform4f(this.locExtVp, vp[0], vp[1], vp[2], vp[3]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboBlurA.fbo);
      gl.viewport(0, 0, this.fboBlurA.w, this.fboBlurA.h);
      gl.useProgram(this.progBlur);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.fboExtract.tex);
      gl.uniform1i(this.locBlurTex, 0);
      gl.uniform2f(this.locBlurDir, 1.4 / this.fboBlurA.w, 0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboBlurB.fbo);
      gl.viewport(0, 0, this.fboBlurB.w, this.fboBlurB.h);
      gl.bindTexture(gl.TEXTURE_2D, this.fboBlurA.tex);
      gl.uniform2f(this.locBlurDir, 0.0, 1.4 / this.fboBlurB.h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.w, this.h);
      gl.useProgram(this.progCompose);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
      gl.uniform1i(this.locScene, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.fboBlurB.tex);
      gl.uniform1i(this.locBloom, 1);
      if (hasTypo) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, this.typoTex);
      }
      gl.uniform1i(this.locTypo, 2);
      gl.uniform1f(this.locHasTypo, hasTypo ? 1.0 : 0.0);

      gl.uniform1f(this.locTime, params.t || 0.0);
      gl.uniform1f(this.locBloomAmp, params.bloomAmp ?? 0.09);
      gl.uniform1f(this.locChroma, params.chroma ?? 0.0003);
      gl.uniform1f(this.locFlash, params.flash ?? 0.0);
      const mb = params.motionBlur || [0.0, 0.0];
      gl.uniform2f(this.locMotionBlur, mb[0], mb[1]);
      const rb = params.radialBlur || [0.5, 0.5, 0.0, 0.0];
      gl.uniform4f(this.locRadialBlur, rb[0], rb[1], rb[2], rb[3]);
      const tb = params.typoBlur || [0.0, 0.0];
      gl.uniform2f(this.locTypoBlur, tb[0], tb[1]);
      const gt = params.gradeTint || [1.0, 1.0, 1.0];
      gl.uniform3f(this.locGradeTint, gt[0], gt[1], gt[2]);
      const lens = params.lens || [0.5, 0.5, 0.125, 0.0];
      gl.uniform4f(this.locLens, lens[0], lens[1], lens[2], lens[3]);
      gl.uniform1f(this.locGradeStrength, params.gradeStrength ?? 1.0);
      gl.uniform1f(this.locWarmth, params.warmth ?? 0.0);
      gl.uniform4f(this.locViewportRect, vp[0], vp[1], vp[2], vp[3]);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.flush();
    }
  }

  global.WebGLPostProcessor = WebGLPostProcessor;
})(window);
