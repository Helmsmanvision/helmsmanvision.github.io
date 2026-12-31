/* ============================================================================
 * Helmsman Vision — vr-scene.js
 * Zero-dependency Interactive 3D Executive Boardroom (Canvas 3D Projection)
 * + Real WebXR (navigator.xr) Immersive-VR Stereoscopic WebGL Session Helper
 * ============================================================================ */
(function (global) {
  "use strict";

  var MOOD_PALETTES = {
    cyan: { hex: "#00b8c8", bright: "#40c8e0", rgb: [0, 184, 200], label: "Calm Cyan" },
    amber: { hex: "#f59e0b", bright: "#fbbf24", rgb: [245, 158, 11], label: "Tense Amber" },
    red: { hex: "#ef4444", bright: "#f87171", rgb: [239, 68, 68], label: "Skeptical Red" },
    green: { hex: "#10b981", bright: "#34d399", rgb: [16, 185, 129], label: "Aligned Green" }
  };

  var EASI_HEX = {
    red: "#ef4444",
    yellow: "#f59e0b",
    green: "#10b981",
    blue: "#3b82f6"
  };

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function computeMoodKey(trust, tension) {
    if (tension >= 72 || trust <= 30) return "red";
    if (trust >= 70 && tension <= 45) return "green";
    if (tension >= 52 || trust <= 46) return "amber";
    return "cyan";
  }

  /* --------------------------------------------------------------------------
   * HelmsmanVRScene Constructor
   * -------------------------------------------------------------------------- */
  function HelmsmanVRScene(canvas, options) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext("2d") : null;
    this.options = options || {};

    this.state = {
      theme: "dark",
      trust: 54,
      tension: 42,
      moodKey: "cyan",
      buyerEasi: "blue",
      buyerArchetype: "Blocker",
      dealBand: "£1.5M–£2.0M",
      stage: "Solution Proposed",
      distribution: "weibull",
      stressIndex: 62,
      speaking: false,
      listening: false,
      shockTimer: 0,
      shockLabel: ""
    };

    // Camera orbit parameters (radians)
    this.cam = {
      yaw: 0,
      pitch: 0.08,
      targetYaw: 0,
      targetPitch: 0.08,
      zoom: 1.0,
      targetZoom: 1.0,
      autoOrbit: true,
      dragging: false,
      lastX: 0,
      lastY: 0
    };

    // Smoothly interpolated RGB aura
    this.currentRgb = [0, 184, 200];
    this.time = 0;
    this.rafId = null;
    this.lastFrameTs = 0;

    // Ambient floating data motes in 3D space
    this.motes = [];
    for (var i = 0; i < 28; i++) {
      this.motes.push({
        x: (Math.random() - 0.5) * 9.5,
        y: -1.4 + Math.random() * 3.8,
        z: 1.5 + Math.random() * 7.5,
        speed: 0.15 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
        size: 1.2 + Math.random() * 2.2
      });
    }

    // WebXR runtime state
    this.xr = {
      supported: false,
      checked: false,
      active: false,
      session: null,
      glCanvas: null,
      gl: null,
      program: null,
      refSpace: null
    };

    if (this.canvas) {
      this._bindPointerEvents();
      this._resizeCanvas();
      if (typeof global.addEventListener === "function") {
        this._boundResize = this._resizeCanvas.bind(this);
        global.addEventListener("resize", this._boundResize);
      }
    }
  }

  /* --------------------------------------------------------------------------
   * Public State & Control API
   * -------------------------------------------------------------------------- */
  HelmsmanVRScene.prototype.start = function () {
    if (this.rafId || !this.ctx) return;
    var self = this;
    this.lastFrameTs = typeof performance !== "undefined" ? performance.now() : Date.now();
    function tick(ts) {
      var dt = Math.min(0.05, Math.max(0.001, (ts - self.lastFrameTs) / 1000));
      self.lastFrameTs = ts;
      self._update(dt);
      self._render2D3D();
      self.rafId = global.requestAnimationFrame(tick);
    }
    this.rafId = global.requestAnimationFrame(tick);
  };

  HelmsmanVRScene.prototype.stop = function () {
    if (this.rafId && typeof global.cancelAnimationFrame === "function") {
      global.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  };

  HelmsmanVRScene.prototype.updateState = function (patch) {
    if (!patch) return;
    for (var k in patch) {
      if (Object.prototype.hasOwnProperty.call(patch, k)) {
        this.state[k] = patch[k];
      }
    }
    this.state.moodKey = computeMoodKey(this.state.trust, this.state.tension);
  };

  HelmsmanVRScene.prototype.getMoodInfo = function () {
    return MOOD_PALETTES[this.state.moodKey] || MOOD_PALETTES.cyan;
  };

  HelmsmanVRScene.prototype.triggerCurveballShock = function (label) {
    this.state.shockTimer = 2.6;
    this.state.shockLabel = label || "BLACK SWAN SHOCK";
    this.state.moodKey = computeMoodKey(this.state.trust, Math.max(this.state.tension, 76));
  };

  HelmsmanVRScene.prototype.setAutoOrbit = function (enabled) {
    this.cam.autoOrbit = !!enabled;
  };

  HelmsmanVRScene.prototype.resetView = function () {
    this.cam.targetYaw = 0;
    this.cam.targetPitch = 0.08;
    this.cam.targetZoom = 1.0;
  };

  HelmsmanVRScene.prototype.setTheme = function (theme) {
    this.state.theme = theme === "light" ? "light" : "dark";
  };

  /* --------------------------------------------------------------------------
   * Pointer / Touch 360° Drag Orbit
   * -------------------------------------------------------------------------- */
  HelmsmanVRScene.prototype._bindPointerEvents = function () {
    var self = this;
    var el = this.canvas;

    function getPos(e) {
      if (e.touches && e.touches.length) {
        return { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
      return { x: e.clientX, y: e.clientY };
    }

    el.addEventListener("pointerdown", function (e) {
      self.cam.dragging = true;
      self.cam.lastX = e.clientX;
      self.cam.lastY = e.clientY;
      if (el.setPointerCapture) {
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    el.addEventListener("pointermove", function (e) {
      if (!self.cam.dragging) return;
      var dx = e.clientX - self.cam.lastX;
      var dy = e.clientY - self.cam.lastY;
      self.cam.lastX = e.clientX;
      self.cam.lastY = e.clientY;
      self.cam.targetYaw = clamp(self.cam.targetYaw + dx * 0.0065, -1.15, 1.15);
      self.cam.targetPitch = clamp(self.cam.targetPitch + dy * 0.0045, -0.32, 0.42);
    });

    function endDrag() {
      self.cam.dragging = false;
    }
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);

    el.addEventListener("wheel", function (e) {
      e.preventDefault();
      var delta = e.deltaY > 0 ? -0.06 : 0.06;
      self.cam.targetZoom = clamp(self.cam.targetZoom + delta, 0.78, 1.38);
    }, { passive: false });

    // Touch fallback for older mobile browsers without PointerEvents
    el.addEventListener("touchstart", function (e) {
      var p = getPos(e);
      self.cam.dragging = true;
      self.cam.lastX = p.x;
      self.cam.lastY = p.y;
    }, { passive: true });
  };

  HelmsmanVRScene.prototype._resizeCanvas = function () {
    if (!this.canvas || !this.canvas.parentElement) return;
    var rect = this.canvas.parentElement.getBoundingClientRect();
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    var w = Math.max(320, Math.floor(rect.width || 960));
    var h = Math.max(240, Math.floor(rect.height || 410));
    if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
    }
    this.viewW = w;
    this.viewH = h;
    this.dpr = dpr;
  };

  /* --------------------------------------------------------------------------
   * Animation Update & 3D Projection Math
   * -------------------------------------------------------------------------- */
  HelmsmanVRScene.prototype._update = function (dt) {
    this.time += dt;

    if (this.state.shockTimer > 0) {
      this.state.shockTimer = Math.max(0, this.state.shockTimer - dt);
    }

    if (this.cam.autoOrbit && !this.cam.dragging) {
      this.cam.targetYaw = Math.sin(this.time * 0.28) * 0.26;
      this.cam.targetPitch = 0.08 + Math.sin(this.time * 0.19) * 0.03;
    }

    var smooth = Math.min(1, dt * 6.5);
    this.cam.yaw = lerp(this.cam.yaw, this.cam.targetYaw, smooth);
    this.cam.pitch = lerp(this.cam.pitch, this.cam.targetPitch, smooth);
    this.cam.zoom = lerp(this.cam.zoom, this.cam.targetZoom, smooth);

    var targetPalette = this.state.shockTimer > 0
      ? MOOD_PALETTES.red
      : (MOOD_PALETTES[this.state.moodKey] || MOOD_PALETTES.cyan);

    for (var i = 0; i < 3; i++) {
      this.currentRgb[i] = lerp(this.currentRgb[i], targetPalette.rgb[i], Math.min(1, dt * 4.5));
    }

    for (var m = 0; m < this.motes.length; m++) {
      var mote = this.motes[m];
      mote.y += Math.sin(this.time * mote.speed + mote.phase) * dt * 0.16;
    }
  };

  HelmsmanVRScene.prototype._project = function (x, y, z) {
    // Rotate around pivot at (0, 0, 4.2) for natural 360-degree boardroom orbit
    var pivotZ = 4.2;
    var rx = x;
    var rz = z - pivotZ;

    var cosY = Math.cos(this.cam.yaw);
    var sinY = Math.sin(this.cam.yaw);
    var x1 = rx * cosY - rz * sinY;
    var z1 = rx * sinY + rz * cosY;

    var cosP = Math.cos(this.cam.pitch);
    var sinP = Math.sin(this.cam.pitch);
    var y2 = y * cosP - z1 * sinP;
    var z2 = y * sinP + z1 * cosP + pivotZ;

    // Camera micro-shake during curveball shock
    var shakeX = 0;
    var shakeY = 0;
    if (this.state.shockTimer > 1.7) {
      var intensity = (this.state.shockTimer - 1.7) * 9;
      shakeX = Math.sin(this.time * 58) * intensity;
      shakeY = Math.cos(this.time * 63) * intensity * 0.6;
    }

    if (z2 < 0.35) z2 = 0.35;
    var focal = Math.min(this.viewW, this.viewH) * 1.15 * this.cam.zoom;
    var scale = focal / z2;
    return {
      x: this.viewW * 0.5 + x1 * scale + shakeX,
      y: this.viewH * 0.52 - y2 * scale + shakeY,
      scale: scale,
      z: z2
    };
  };

  HelmsmanVRScene.prototype._rgba = function (alpha) {
    return "rgba(" + Math.round(this.currentRgb[0]) + "," + Math.round(this.currentRgb[1]) + "," + Math.round(this.currentRgb[2]) + "," + alpha + ")";
  };

  /* --------------------------------------------------------------------------
   * 60fps 3D Executive Boardroom Canvas Renderer
   * -------------------------------------------------------------------------- */
  HelmsmanVRScene.prototype._render2D3D = function () {
    if (!this.ctx) return;
    this._resizeCanvas();

    var ctx = this.ctx;
    var w = this.viewW;
    var h = this.viewH;
    var isLight = this.state.theme === "light";

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Background Sky / Architectural Shell
    var bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (isLight) {
      bgGrad.addColorStop(0, "#dbe7f5");
      bgGrad.addColorStop(0.54, "#eef4fa");
      bgGrad.addColorStop(1, "#cfdceb");
    } else {
      bgGrad.addColorStop(0, "#020b18");
      bgGrad.addColorStop(0.52, "#06192e");
      bgGrad.addColorStop(1, "#010913");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Radial mood ambiance behind panoramic glass
    var centerProj = this._project(0, 0.5, 5.2);
    var glowR = Math.max(w, h) * 0.52;
    var radGrad = ctx.createRadialGradient(centerProj.x, centerProj.y, 12, centerProj.x, centerProj.y, glowR);
    radGrad.addColorStop(0, this._rgba(isLight ? 0.22 : 0.28));
    radGrad.addColorStop(0.55, this._rgba(isLight ? 0.06 : 0.09));
    radGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. 3D Panoramic Executive Window + Harbor Horizon Skyline
    this._drawBoardroomArchitecture(ctx, isLight);

    // 3. Ambient 3D Spatial Data Motes
    this._drawAmbientMotes(ctx, isLight);

    // 4. Spatial Aura Halo & Animated 3D Buyer Avatar (behind conference table)
    this._drawBuyerAvatar(ctx, isLight);

    // 5. 3D Executive Glass Conference Table + Holographic Deal Ring & Outlier Curve
    this._drawExecutiveTable(ctx, isLight);

    // 6. Active Shock Alert Banner in 3D Space
    if (this.state.shockTimer > 0) {
      this._drawShockBanner(ctx);
    }

    ctx.restore();
  };

  HelmsmanVRScene.prototype._drawBoardroomArchitecture = function (ctx, isLight) {
    var lineAlpha = isLight ? 0.16 : 0.18;
    var accentLine = this._rgba(isLight ? 0.32 : 0.34);

    // Floor Grid (y = -1.35)
    ctx.lineWidth = 1;
    for (var gx = -5; gx <= 5; gx += 1) {
      var p1 = this._project(gx, -1.35, 1.2);
      var p2 = this._project(gx, -1.35, 8.2);
      ctx.strokeStyle = gx === 0 ? accentLine : (isLight ? "rgba(30,80,150," + lineAlpha + ")" : "rgba(148,163,184," + lineAlpha + ")");
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
    for (var gz = 1.6; gz <= 8.2; gz += 0.85) {
      var q1 = this._project(-5, -1.35, gz);
      var q2 = this._project(5, -1.35, gz);
      ctx.strokeStyle = isLight ? "rgba(30,80,150," + (lineAlpha * 0.8) + ")" : "rgba(148,163,184," + (lineAlpha * 0.75) + ")";
      ctx.beginPath();
      ctx.moveTo(q1.x, q1.y);
      ctx.lineTo(q2.x, q2.y);
      ctx.stroke();
    }

    // Back Panoramic Window Frame (z = 8.0)
    var wTL = this._project(-5.0, 2.35, 8.0);
    var wTR = this._project(5.0, 2.35, 8.0);
    var wBR = this._project(5.0, -1.35, 8.0);
    var wBL = this._project(-5.0, -1.35, 8.0);

    ctx.fillStyle = isLight ? "rgba(255,255,255,0.34)" : "rgba(6,25,46,0.55)";
    ctx.beginPath();
    ctx.moveTo(wTL.x, wTL.y);
    ctx.lineTo(wTR.x, wTR.y);
    ctx.lineTo(wBR.x, wBR.y);
    ctx.lineTo(wBL.x, wBL.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = accentLine;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Window Mullions & Distant Nordic Harbor Skyline Silhouettes
    var skylineHeights = [0.4, 0.75, 0.55, 1.05, 0.85, 0.48, 0.92, 0.66, 0.42];
    for (var s = 0; s < skylineHeights.length; s++) {
      var sx = -4.2 + s * 1.0;
      var b1 = this._project(sx, -1.2, 8.15);
      var b2 = this._project(sx + 0.75, -1.2, 8.15);
      var b3 = this._project(sx + 0.75, -1.2 + skylineHeights[s], 8.15);
      var b4 = this._project(sx, -1.2 + skylineHeights[s], 8.15);
      ctx.fillStyle = isLight ? "rgba(30,80,150,0.09)" : "rgba(0,184,200,0.08)";
      ctx.beginPath();
      ctx.moveTo(b1.x, b1.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.lineTo(b3.x, b3.y);
      ctx.lineTo(b4.x, b4.y);
      ctx.closePath();
      ctx.fill();
    }

    // Side Glass Columns (left & right)
    var cols = [-4.6, -2.5, 2.5, 4.6];
    for (var c = 0; c < cols.length; c++) {
      var cx = cols[c];
      var topP = this._project(cx, 2.35, 7.95);
      var botP = this._project(cx, -1.35, 7.95);
      ctx.strokeStyle = isLight ? "rgba(30,80,150,0.16)" : "rgba(148,163,184,0.18)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(topP.x, topP.y);
      ctx.lineTo(botP.x, botP.y);
      ctx.stroke();
    }

    // Architectural Ceiling Halo Ring (mood-reactive lighting)
    ctx.strokeStyle = this._rgba(0.65);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    var ringSteps = 32;
    for (var r = 0; r <= ringSteps; r++) {
      var ang = (r / ringSteps) * Math.PI * 2;
      var rp = this._project(Math.cos(ang) * 2.4, 2.05, 4.2 + Math.sin(ang) * 1.45);
      if (r === 0) ctx.moveTo(rp.x, rp.y);
      else ctx.lineTo(rp.x, rp.y);
    }
    ctx.stroke();
  };

  HelmsmanVRScene.prototype._drawAmbientMotes = function (ctx, isLight) {
    for (var i = 0; i < this.motes.length; i++) {
      var m = this.motes[i];
      var p = this._project(m.x, m.y, m.z);
      ctx.fillStyle = this._rgba(isLight ? 0.28 : 0.35);
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, m.size * (p.scale / 140)), 0, Math.PI * 2);
      ctx.fill();
    }
  };

  HelmsmanVRScene.prototype._drawBuyerAvatar = function (ctx, isLight) {
    var trust = this.state.trust;
    var tension = this.state.tension;
    var mood = this.state.moodKey;

    // Posture shifts dynamically with trust & tension
    // High tension -> leans forward slightly & shoulders tighten; Skeptical -> leans back guarded
    var breath = Math.sin(this.time * 2.3) * 0.025;
    var leanZ = tension >= 65 ? -0.22 : (trust <= 38 ? 0.24 : 0);
    var headTilt = mood === "red" ? 0.06 : (mood === "green" ? -0.02 : Math.sin(this.time * 0.9) * 0.025);
    var baseZ = 4.95 + leanZ;

    var chestP = this._project(0, 0.02 + breath, baseZ);
    var headP = this._project(headTilt, 0.86 + breath * 1.2, baseZ - 0.05);
    var s = headP.scale;

    // Spatial Aura Halo behind buyer
    var pulse = 1 + Math.sin(this.time * (tension >= 60 ? 5.2 : 2.1)) * 0.06;
    var auraRadius = s * 0.82 * pulse;
    var auraGrad = ctx.createRadialGradient(headP.x, headP.y + s * 0.15, s * 0.1, headP.x, headP.y + s * 0.15, auraRadius);
    auraGrad.addColorStop(0, this._rgba(0.46));
    auraGrad.addColorStop(0.55, this._rgba(0.16));
    auraGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(headP.x, headP.y + s * 0.15, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    // Spatial Concentric Ring around Avatar
    ctx.strokeStyle = this._rgba(0.52);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(headP.x, headP.y + s * 0.08, s * 0.56 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Executive Chair Backrest Silhouette
    var chL = this._project(-0.62, 1.05, baseZ + 0.35);
    var chR = this._project(0.62, 1.05, baseZ + 0.35);
    var chBL = this._project(-0.56, -0.65, baseZ + 0.35);
    var chBR = this._project(0.56, -0.65, baseZ + 0.35);
    ctx.fillStyle = isLight ? "rgba(15,23,42,0.18)" : "rgba(15,23,42,0.72)";
    ctx.strokeStyle = this._rgba(0.32);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(chL.x, chL.y);
    ctx.lineTo(chR.x, chR.y);
    ctx.lineTo(chBR.x, chBR.y);
    ctx.lineTo(chBL.x, chBL.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tailored Executive Torso & Shoulders
    var shW = s * (tension >= 65 ? 0.54 : 0.60);
    var torsoH = s * 0.85;
    ctx.fillStyle = isLight ? "#1e293b" : "#0e2238";
    ctx.strokeStyle = this._rgba(0.55);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(chestP.x - shW, chestP.y + torsoH * 0.55);
    ctx.quadraticCurveTo(chestP.x - shW * 0.96, chestP.y - torsoH * 0.38, chestP.x - s * 0.16, chestP.y - torsoH * 0.45);
    ctx.lineTo(chestP.x + s * 0.16, chestP.y - torsoH * 0.45);
    ctx.quadraticCurveTo(chestP.x + shW * 0.96, chestP.y - torsoH * 0.38, chestP.x + shW, chestP.y + torsoH * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp Shirt V-Collar & Tie/Lapel Accent
    ctx.fillStyle = isLight ? "#f8fafc" : "#dbeafe";
    ctx.beginPath();
    ctx.moveTo(chestP.x - s * 0.12, chestP.y - torsoH * 0.44);
    ctx.lineTo(chestP.x + s * 0.12, chestP.y - torsoH * 0.44);
    ctx.lineTo(chestP.x, chestP.y - torsoH * 0.04);
    ctx.closePath();
    ctx.fill();

    // EASI Color Lapel Pin Badge on Buyer Jacket
    var easiColor = EASI_HEX[this.state.buyerEasi] || EASI_HEX.blue;
    ctx.fillStyle = easiColor;
    ctx.beginPath();
    ctx.arc(chestP.x + s * 0.21, chestP.y - torsoH * 0.16, Math.max(4, s * 0.045), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Guarded Crossed-Arms Indicator when Skeptical/Tense
    if (mood === "red" || tension >= 65) {
      ctx.strokeStyle = this._rgba(0.6);
      ctx.lineWidth = Math.max(2, s * 0.035);
      ctx.beginPath();
      ctx.moveTo(chestP.x - shW * 0.65, chestP.y + torsoH * 0.18);
      ctx.lineTo(chestP.x + shW * 0.45, chestP.y + torsoH * 0.28);
      ctx.moveTo(chestP.x + shW * 0.65, chestP.y + torsoH * 0.18);
      ctx.lineTo(chestP.x - shW * 0.45, chestP.y + torsoH * 0.28);
      ctx.stroke();
    }

    // Neck & Head
    var headR = s * 0.245;
    ctx.fillStyle = isLight ? "#334155" : "#153252";
    ctx.fillRect(headP.x - headR * 0.34, headP.y + headR * 0.72, headR * 0.68, headR * 0.55);

    var faceGrad = ctx.createRadialGradient(headP.x - headR * 0.2, headP.y - headR * 0.2, headR * 0.1, headP.x, headP.y, headR * 1.15);
    faceGrad.addColorStop(0, isLight ? "#475569" : "#1e446b");
    faceGrad.addColorStop(1, isLight ? "#1e293b" : "#0b1e34");
    ctx.fillStyle = faceGrad;
    ctx.strokeStyle = this._rgba(0.85);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(headP.x, headP.y, headR * 0.88, headR * 1.04, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eyes (with natural periodic blink)
    var blinkPhase = this.time % 4.3;
    var eyeH = blinkPhase > 4.18 ? 1.2 : Math.max(2.5, headR * 0.14);
    var eyeY = headP.y - headR * 0.08;
    var eyeOff = headR * 0.33;
    ctx.fillStyle = this._rgba(0.95);
    ctx.beginPath();
    ctx.ellipse(headP.x - eyeOff, eyeY, headR * 0.12, eyeH, 0, 0, Math.PI * 2);
    ctx.ellipse(headP.x + eyeOff, eyeY, headR * 0.12, eyeH, 0, 0, Math.PI * 2);
    ctx.fill();

    // Expressive Eyebrows (furrowed when Red/Amber, relaxed when Cyan/Green)
    var browTilt = mood === "red" ? 0.16 : (mood === "amber" ? 0.08 : (mood === "green" ? -0.07 : 0));
    var browY = eyeY - headR * 0.24;
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = Math.max(1.8, headR * 0.08);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(headP.x - eyeOff - headR * 0.16, browY - headR * browTilt);
    ctx.lineTo(headP.x - eyeOff + headR * 0.16, browY + headR * browTilt);
    ctx.moveTo(headP.x + eyeOff - headR * 0.16, browY + headR * browTilt);
    ctx.lineTo(headP.x + eyeOff + headR * 0.16, browY - headR * browTilt);
    ctx.stroke();

    // Expressive Mouth / Lip-sync Speech Wave
    var mouthY = headP.y + headR * 0.42;
    ctx.strokeStyle = this._rgba(0.95);
    ctx.lineWidth = Math.max(2, headR * 0.075);
    ctx.beginPath();
    if (this.state.speaking) {
      var amp = (0.06 + Math.abs(Math.sin(this.time * 16)) * 0.12) * headR;
      ctx.ellipse(headP.x, mouthY, headR * 0.22, Math.max(2, amp), 0, 0, Math.PI * 2);
    } else {
      var curve = mood === "green" ? headR * 0.16 : (mood === "red" ? -headR * 0.14 : (mood === "amber" ? -headR * 0.05 : headR * 0.05));
      ctx.moveTo(headP.x - headR * 0.24, mouthY);
      ctx.quadraticCurveTo(headP.x, mouthY + curve, headP.x + headR * 0.24, mouthY);
    }
    ctx.stroke();

    // Floating Speech / Mic Waveform Ring
    if (this.state.speaking || this.state.listening) {
      var bars = 18;
      ctx.strokeStyle = this.state.listening ? "#10b981" : this._rgba(0.9);
      ctx.lineWidth = 2;
      for (var b = 0; b < bars; b++) {
        var a = (b / bars) * Math.PI * 2 + this.time * 1.4;
        var rInner = s * 0.48;
        var rOuter = rInner + (5 + Math.abs(Math.sin(this.time * 11 + b * 0.9)) * 13);
        ctx.beginPath();
        ctx.moveTo(headP.x + Math.cos(a) * rInner, headP.y + Math.sin(a) * rInner);
        ctx.lineTo(headP.x + Math.cos(a) * rOuter, headP.y + Math.sin(a) * rOuter);
        ctx.stroke();
      }
    }

    // Floating Buyer Role Tag above Avatar
    var tagY = headP.y - headR * 1.55;
    var tagText = "BUYER · " + String(this.state.buyerEasi || "blue").toUpperCase() + " · " + String(this.state.buyerArchetype || "Blocker").toUpperCase();
    ctx.font = "700 10.5px ui-monospace, SFMono-Regular, Menlo, monospace";
    var tw = ctx.measureText(tagText).width + 18;
    ctx.fillStyle = isLight ? "rgba(255,255,255,0.88)" : "rgba(2,16,32,0.78)";
    ctx.strokeStyle = this._rgba(0.65);
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(headP.x - tw / 2, tagY - 11, tw, 22, 11);
    } else {
      ctx.rect(headP.x - tw / 2, tagY - 11, tw, 22);
    }
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isLight ? "#0f172a" : "#f8fafc";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(tagText, headP.x, tagY);
  };

  HelmsmanVRScene.prototype._drawExecutiveTable = function (ctx, isLight) {
    // 3D Elliptical Conference Table Surface (y = -0.62, center z = 3.15)
    var steps = 40;
    ctx.beginPath();
    for (var i = 0; i <= steps; i++) {
      var a = (i / steps) * Math.PI * 2;
      var p = this._project(Math.cos(a) * 2.55, -0.62, 3.15 + Math.sin(a) * 1.25);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();

    var centerP = this._project(0, -0.62, 3.15);
    var tableGrad = ctx.createRadialGradient(centerP.x, centerP.y, 12, centerP.x, centerP.y, centerP.scale * 2.6);
    if (isLight) {
      tableGrad.addColorStop(0, "rgba(226, 238, 249, 0.94)");
      tableGrad.addColorStop(1, "rgba(186, 206, 226, 0.92)");
    } else {
      tableGrad.addColorStop(0, "rgba(13, 39, 68, 0.94)");
      tableGrad.addColorStop(1, "rgba(4, 17, 32, 0.95)");
    }
    ctx.fillStyle = tableGrad;
    ctx.fill();
    ctx.strokeStyle = this._rgba(0.65);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Holographic Deal Ring projected onto the conference table
    ctx.strokeStyle = this._rgba(0.5);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (var j = 0; j <= steps; j++) {
      var a2 = (j / steps) * Math.PI * 2 + this.time * 0.25;
      var hp = this._project(Math.cos(a2) * 1.15, -0.56, 3.15 + Math.sin(a2) * 0.56);
      if (j === 0) ctx.moveTo(hp.x, hp.y);
      else ctx.lineTo(hp.x, hp.y);
    }
    ctx.stroke();

    // Holographic Statistical Outlier Sparkline floating over table center
    var dist = String(this.state.distribution || "weibull").toLowerCase();
    ctx.strokeStyle = this._rgba(0.95);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    var pts = 24;
    for (var k = 0; k <= pts; k++) {
      var t = k / pts;
      var hx = -0.85 + t * 1.7;
      var hyVal = 0;
      if (dist === "normal") {
        hyVal = Math.exp(-Math.pow((t - 0.5) * 4.2, 2));
      } else if (dist === "lognormal") {
        hyVal = t < 0.05 ? 0 : Math.exp(-Math.pow((Math.log(t * 3.5) + 0.2) * 1.35, 2));
      } else if (dist === "kappa") {
        hyVal = 0.22 + 0.78 / (1 + Math.pow((t - 0.65) * 4.5, 2));
      } else {
        // Weibull late-stage hazard curve
        hyVal = Math.pow(t, 1.8) * Math.exp(-Math.pow(t * 1.25, 2.2)) * 2.4;
      }
      var wave = Math.sin(this.time * 2.4 + t * 5) * 0.025;
      var sp = this._project(hx, -0.45 + hyVal * 0.42 + wave, 3.15);
      if (k === 0) ctx.moveTo(sp.x, sp.y);
      else ctx.lineTo(sp.x, sp.y);
    }
    ctx.stroke();

    // Floating Deal Band & Distribution Hologram Text
    var lblP = this._project(0, -0.58, 2.65);
    ctx.font = "700 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = isLight ? "#1e5096" : "#40c8e0";
    ctx.fillText(this.state.dealBand + " · " + dist.toUpperCase() + " MODEL", lblP.x, lblP.y);
  };

  HelmsmanVRScene.prototype._drawShockBanner = function (ctx) {
    var alpha = Math.min(1, this.state.shockTimer * 0.8);
    var p = this._project(0, 1.55, 4.1);
    var txt = "⚡ CURVEBALL SHOCK: " + this.state.shockLabel.toUpperCase();
    ctx.font = "800 12.5px ui-monospace, SFMono-Regular, Menlo, monospace";
    var bw = Math.min(this.viewW - 40, ctx.measureText(txt).width + 30);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(220, 38, 38, 0.9)";
    ctx.strokeStyle = "#fecaca";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(p.x - bw / 2, p.y - 16, bw, 32, 8);
    } else {
      ctx.rect(p.x - bw / 2, p.y - 16, bw, 32);
    }
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(txt, p.x, p.y);
    ctx.restore();
  };

  /* --------------------------------------------------------------------------
   * REAL WEBXR (navigator.xr) IMMERSIVE-VR WEBGL SESSION ENGINE
   * Supports Meta Quest 3, Apple Vision Pro, and WebXR-enabled headsets
   * -------------------------------------------------------------------------- */
  HelmsmanVRScene.prototype.checkXRSupport = function () {
    var self = this;
    if (!global.navigator || !global.navigator.xr || typeof global.navigator.xr.isSessionSupported !== "function") {
      this.xr.supported = false;
      this.xr.checked = true;
      return Promise.resolve(false);
    }
    return global.navigator.xr.isSessionSupported("immersive-vr").then(function (ok) {
      self.xr.supported = !!ok;
      self.xr.checked = true;
      return self.xr.supported;
    }).catch(function () {
      self.xr.supported = false;
      self.xr.checked = true;
      return false;
    });
  };

  HelmsmanVRScene.prototype._initWebGLBoardroom = function () {
    var glCanvas = global.document.createElement("canvas");
    var gl = glCanvas.getContext("webgl", { xrCompatible: true, antialias: true });
    if (!gl) return null;

    var vsSrc = [
      "attribute vec3 aPos;",
      "attribute vec3 aColor;",
      "uniform mat4 uProj;",
      "uniform mat4 uView;",
      "varying vec3 vColor;",
      "void main() {",
      "  vColor = aColor;",
      "  gl_Position = uProj * uView * vec4(aPos, 1.0);",
      "}"
    ].join("\n");

    var fsSrc = [
      "precision mediump float;",
      "varying vec3 vColor;",
      "uniform vec3 uMoodTint;",
      "void main() {",
      "  gl_FragColor = vec4(mix(vColor, uMoodTint, 0.35), 1.0);",
      "}"
    ].join("\n");

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    }

    var prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(prog);

    // Build 3D Boardroom line + cube geometry (floor grid, conference table, buyer avatar monolith)
    var verts = [];
    function pushLine(x1, y1, z1, x2, y2, z2, r, g, b) {
      verts.push(x1, y1, z1, r, g, b, x2, y2, z2, r, g, b);
    }

    // Floor grid (y = 0)
    for (var i = -4; i <= 4; i++) {
      pushLine(i, 0, -5, i, 0, 1, 0.1, 0.5, 0.65);
      pushLine(-4, 0, -i - 1, 4, 0, -i - 1, 0.1, 0.5, 0.65);
    }
    // Conference table wireframe (y = 0.78, z = -1.7)
    var segs = 24;
    for (var s = 0; s < segs; s++) {
      var a1 = (s / segs) * Math.PI * 2;
      var a2 = ((s + 1) / segs) * Math.PI * 2;
      pushLine(Math.cos(a1) * 1.4, 0.78, -1.7 + Math.sin(a1) * 0.7, Math.cos(a2) * 1.4, 0.78, -1.7 + Math.sin(a2) * 0.7, 0.0, 0.78, 0.88);
    }
    // Buyer avatar spatial silhouette across table (z = -2.65)
    pushLine(-0.32, 0.8, -2.65, 0.32, 0.8, -2.65, 0.25, 0.85, 0.95);
    pushLine(-0.32, 0.8, -2.65, -0.26, 1.38, -2.65, 0.25, 0.85, 0.95);
    pushLine(0.32, 0.8, -2.65, 0.26, 1.38, -2.65, 0.25, 0.85, 0.95);
    pushLine(-0.26, 1.38, -2.65, 0.26, 1.38, -2.65, 0.25, 0.85, 0.95);
    // Head octagon
    for (var h = 0; h < 12; h++) {
      var ha1 = (h / 12) * Math.PI * 2;
      var ha2 = ((h + 1) / 12) * Math.PI * 2;
      pushLine(Math.cos(ha1) * 0.16, 1.62 + Math.sin(ha1) * 0.19, -2.65, Math.cos(ha2) * 0.16, 1.62 + Math.sin(ha2) * 0.19, -2.65, 0.3, 0.9, 1.0);
    }

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);

    return {
      canvas: glCanvas,
      gl: gl,
      program: prog,
      buffer: buf,
      vertexCount: verts.length / 6
    };
  };

  HelmsmanVRScene.prototype.enterWebXR = function (onStateChange, onSelect) {
    var self = this;
    if (!global.navigator || !global.navigator.xr) {
      return Promise.reject(new Error("WebXR API (navigator.xr) is not exposed in this browser."));
    }
    if (this.xr.active && this.xr.session) {
      return this.xr.session.end().then(function () { return false; });
    }

    var rig = this._initWebGLBoardroom();
    if (!rig) {
      return Promise.reject(new Error("WebGL context could not be initialized for WebXR."));
    }

    return global.navigator.xr.requestSession("immersive-vr", {
      optionalFeatures: ["local-floor", "bounded-floor"]
    }).then(function (session) {
      self.xr.session = session;
      self.xr.active = true;
      self.xr.gl = rig.gl;

      return rig.gl.makeXRCompatible().then(function () {
        session.updateRenderState({
          baseLayer: new global.XRWebGLLayer(session, rig.gl)
        });
        return session.requestReferenceSpace("local-floor").catch(function () {
          return session.requestReferenceSpace("local");
        });
      }).then(function (refSpace) {
        self.xr.refSpace = refSpace;

        session.addEventListener("end", function () {
          self.xr.active = false;
          self.xr.session = null;
          if (typeof onStateChange === "function") onStateChange(false);
        });

        session.addEventListener("select", function () {
          if (typeof onSelect === "function") onSelect();
        });

        if (typeof onStateChange === "function") onStateChange(true);

        var gl = rig.gl;
        var aPos = gl.getAttribLocation(rig.program, "aPos");
        var aColor = gl.getAttribLocation(rig.program, "aColor");
        var uProj = gl.getUniformLocation(rig.program, "uProj");
        var uView = gl.getUniformLocation(rig.program, "uView");
        var uMood = gl.getUniformLocation(rig.program, "uMoodTint");

        function onXRFrame(time, frame) {
          if (!self.xr.active) return;
          session.requestAnimationFrame(onXRFrame);

          var pose = frame.getViewerPose(refSpace);
          if (!pose) return;

          var layer = session.renderState.baseLayer;
          gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer);
          gl.clearColor(0.01, 0.05, 0.11, 1.0);
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          gl.enable(gl.DEPTH_TEST);

          gl.useProgram(rig.program);
          gl.bindBuffer(gl.ARRAY_BUFFER, rig.buffer);
          gl.enableVertexAttribArray(aPos);
          gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 24, 0);
          gl.enableVertexAttribArray(aColor);
          gl.vertexAttribPointer(aColor, 3, gl.FLOAT, false, 24, 12);
          gl.uniform3f(uMood, self.currentRgb[0] / 255, self.currentRgb[1] / 255, self.currentRgb[2] / 255);

          for (var i = 0; i < pose.views.length; i++) {
            var view = pose.views[i];
            var vp = layer.getViewport(view);
            gl.viewport(vp.x, vp.y, vp.width, vp.height);
            gl.uniformMatrix4fv(uProj, false, view.projectionMatrix);
            gl.uniformMatrix4fv(uView, false, view.transform.inverse.matrix);
            gl.drawArrays(gl.LINES, 0, rig.vertexCount);
          }
        }

        session.requestAnimationFrame(onXRFrame);
        return true;
      });
    });
  };

  global.HelmsmanVRScene = HelmsmanVRScene;
})(typeof window !== "undefined" ? window : globalThis);
