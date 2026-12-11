(function (global) {
  'use strict';

  var NoelApp = (global.NoelApp = global.NoelApp || {});

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function easeOutCubic(t) {
    var inv = 1 - clamp(t, 0, 1);
    return 1 - inv * inv * inv;
  }

  function easeOutBack(t) {
    var x = clamp(t, 0, 1);
    var c1 = 1.70158;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function createGlowSprite(color) {
    var size = 32;
    var canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext('2d');
    var half = size * 0.5;
    var grad = ctx.createRadialGradient(half, half, 0.5, half, half, half);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.24, color);
    grad.addColorStop(0.6, color + '55');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return canvas;
  }

  function ChristmasTree() {
    this.width = 1280;
    this.height = 720;
    this.cx = 640;
    this.apexY = 105;
    this.baseY = 600;
    this.treeHeight = 495;
    this.baseRadius = 215;
    this.fov = 780;

    this.animTime = 0;
    this.elapsed = 0;

    // 3D rotation & interaction state
    this.rotationY = 0;
    this.autoSpinSpeed = 0.32;
    this.spinVelocity = 0;
    this.isDragging = false;
    this.lastPointerX = 0;
    this.dragDistance = 0;

    // Subtle hover parallax tilt
    this.targetTiltX = 0;
    this.targetTiltY = 0;
    this.tiltX = 0;
    this.tiltY = 0;

    // Magic color wave triggered on click
    this.waveActive = false;
    this.waveProgress = 0;

    this.particles = [];
    this.fairyLights = [];
    this.sparkles = [];
    this.baubles = [];
    this.ribbonPoints = [];
    this.ledSpiral = [];
    this.gifts = [];
    this.burstParticles = [];
    this.ripples = [];
    this.sprites = {};

    this._initSprites();
    this._buildGeometry();
  }

  ChristmasTree.prototype._initSprites = function () {
    var cfg = (NoelApp.Config && NoelApp.Config.colors) || {};
    var allColors = []
      .concat(cfg.pineParticles || ['#059669', '#10b981', '#14b8a6', '#2dd4bf', '#5eead4'])
      .concat(cfg.fairyLights || ['#fde047', '#ff4d6d', '#38bdf8', '#c084fc', '#4ade80'])
      .concat(['#ffffff', '#bae6fd', '#fde047', '#fbbf24']);

    for (var i = 0; i < allColors.length; i++) {
      var col = allColors[i];
      if (!this.sprites[col] && col.charAt(0) === '#' && col.length === 7) {
        this.sprites[col] = createGlowSprite(col);
      }
    }
  };

  ChristmasTree.prototype._getSprite = function (color) {
    if (!this.sprites[color]) {
      this.sprites[color] = createGlowSprite(color);
    }
    return this.sprites[color];
  };

  ChristmasTree.prototype.resize = function (w, h) {
    this.width = Math.max(1, w || 1);
    this.height = Math.max(1, h || 1);
    this.cx = this.width * 0.5;
    this.apexY = this.height * 0.13;
    this.baseY = this.height * 0.81;
    this.treeHeight = Math.max(180, this.baseY - this.apexY);
    this.baseRadius = clamp(Math.min(this.width * 0.27, this.treeHeight * 0.47), 110, 280);
    this.fov = Math.max(540, this.height * 1.05);
    this._updateGiftPositions();
  };

  // Compute tiered, pointed & flared-out pine bough radius for (u, angle)
  ChristmasTree.prototype._sampleBoughShape = function (u, angle) {
    var tiers = 8;
    var tierFloat = u * tiers;
    var tierIdx = Math.min(tiers - 1, Math.floor(tierFloat));
    var tierLocal = tierFloat - tierIdx; // 0 (top of tier) -> 1 (flared bottom tip)

    // Each tier flares outward toward its bottom edge then tucks in for next tier
    var tierFlare = 0.56 + 0.68 * Math.pow(tierLocal, 0.72);
    // Pointed star-like bough tips around the circumference
    var boughCount = 6 + Math.floor(tierIdx * 0.75);
    var tierAngleOffset = tierIdx * 0.58;
    var lobe = 0.5 + 0.5 * Math.cos(angle * boughCount + tierAngleOffset);
    var pointedTip = Math.pow(lobe, 1.55);

    // Overall conical envelope + flared pointed branch multiplier
    var coneEnv = 0.08 + 0.92 * Math.pow(u, 0.9);
    var branchMultiplier = tierFlare * (0.64 + 0.56 * pointedTip);
    // Slight downward droop on outer branch tips
    var droop = pointedTip * tierLocal * 0.032;

    return {
      radiusNorm: coneEnv * branchMultiplier,
      uWithDroop: clamp(u + droop, 0, 1.03),
      pointedTip: pointedTip,
      tierLocal: tierLocal
    };
  };

  ChristmasTree.prototype._buildGeometry = function () {
    var cfg = (NoelApp.Config && NoelApp.Config.colors) || {};
    var pineColors = cfg.pineParticles || [
      '#047857',
      '#059669',
      '#10b981',
      '#0d9488',
      '#14b8a6',
      '#2dd4bf',
      '#34d399',
      '#5eead4'
    ];
    var fairyColors = cfg.fairyLights || [
      '#fde047',
      '#fbbf24',
      '#ff4d6d',
      '#f43f5e',
      '#38bdf8',
      '#22d3ee',
      '#c084fc',
      '#fb7185',
      '#4ade80'
    ];
    var baubleColors = cfg.baubles || [
      '#ef4444',
      '#f43f5e',
      '#fbbf24',
      '#38bdf8',
      '#a855f7',
      '#ec4899',
      '#22d3ee',
      '#4ade80',
      '#fb923c'
    ];

    // 1. Lush tiered & pointed pine foliage particles (~1,550)
    var foliageCount = 1550;
    var particles = [];
    for (var i = 0; i < foliageCount; i++) {
      var u = Math.pow(Math.random(), 0.76);
      var angle = Math.random() * Math.PI * 2;
      var shape = this._sampleBoughShape(u, angle);

      // Concentrate particles toward outer bough silhouette so pointed tips stand out
      var shell = 0.62 + 0.42 * Math.pow(Math.random(), 0.48);
      var radiusNorm = shape.radiusNorm * shell;

      // Frosted snow/crystal tips on outer pointed bough edges
      var isTipHighlight = shape.pointedTip > 0.72 && shell > 0.88 && Math.random() < 0.55;
      var isGoldDust = !isTipHighlight && i % 11 === 0;

      var color;
      if (isTipHighlight) {
        color = Math.random() < 0.5 ? '#ffffff' : '#bae6fd';
      } else if (isGoldDust) {
        color = '#fde047';
      } else {
        color = pineColors[Math.floor(Math.random() * pineColors.length)];
      }

      particles.push({
        u: shape.uWithDroop,
        angle: angle,
        radiusNorm: radiusNorm,
        size: isTipHighlight
          ? 3.2 + Math.random() * 2.2
          : isGoldDust
          ? 3.4 + Math.random() * 2.0
          : 2.8 + Math.random() * 2.8,
        color: color,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 1.6 + Math.random() * 2.8,
        delay: (1 - u) * 0.95 + Math.random() * 0.75,
        duration: 1.35 + Math.random() * 0.85,
        startEdgeAngle: Math.random() * Math.PI * 2,
        startDist: 0.7 + Math.random() * 0.55,
        startYOffset: 0.14 + Math.random() * 0.34
      });
    }
    this.particles = particles;

    // 2. Vibrant multi-color fairy lights nestled along branch tips (~420)
    var fairyCount = 420;
    var fairyLights = [];
    for (var f = 0; f < fairyCount; f++) {
      var uf = 0.06 + Math.pow(Math.random(), 0.8) * 0.92;
      var angF = Math.random() * Math.PI * 2;
      var shapeF = this._sampleBoughShape(uf, angF);
      var rNormF = shapeF.radiusNorm * (0.86 + Math.random() * 0.22);

      fairyLights.push({
        u: shapeF.uWithDroop,
        angle: angF,
        radiusNorm: rNormF,
        size: 4.5 + Math.random() * 3.8,
        color: fairyColors[f % fairyColors.length],
        phase: Math.random() * Math.PI * 2,
        speed: 2.4 + Math.random() * 3.8,
        delay: 1.4 + (1 - uf) * 1.1 + Math.random() * 0.6,
        duration: 1.1 + Math.random() * 0.6
      });
    }
    this.fairyLights = fairyLights;

    // 3. 4-point crystal star sparkles flashing on the tree (~160)
    var sparkleCount = 160;
    var sparkles = [];
    for (var s = 0; s < sparkleCount; s++) {
      var us = 0.04 + Math.random() * 0.94;
      var angS = Math.random() * Math.PI * 2;
      var shapeS = this._sampleBoughShape(us, angS);
      sparkles.push({
        u: shapeS.uWithDroop,
        angle: angS,
        radiusNorm: shapeS.radiusNorm * (0.9 + Math.random() * 0.18),
        size: 5 + Math.random() * 6.5,
        color: s % 3 === 0 ? '#fde047' : s % 3 === 1 ? '#ffffff' : '#bae6fd',
        phase: Math.random() * Math.PI * 2,
        speed: 2.2 + Math.random() * 3.0,
        delay: 2.2 + Math.random() * 2.5
      });
    }
    this.sparkles = sparkles;

    // 4. Golden spiral ribbon (bottom-to-top)
    var ribbonCount = 210;
    var ribbon = [];
    var turns = 5.6;
    for (var r = 0; r < ribbonCount; r++) {
      var t = r / (ribbonCount - 1);
      var uRib = 0.98 - t * 0.93;
      var theta = t * Math.PI * 2 * turns;
      var ribShape = this._sampleBoughShape(uRib, theta);
      ribbon.push({
        t: t,
        u: ribShape.uWithDroop,
        angle: theta,
        radiusNorm: Math.max(uRib * 1.02, ribShape.radiusNorm * 1.06)
      });
    }
    this.ribbonPoints = ribbon;

    // 5. Second spiral: colorful chasing LED garland
    var ledCount = 110;
    var ledSpiral = [];
    for (var l = 0; l < ledCount; l++) {
      var tl = l / (ledCount - 1);
      var uLed = 0.97 - tl * 0.91;
      var thetaLed = tl * Math.PI * 2 * 5.2 + Math.PI * 0.85;
      var ledShape = this._sampleBoughShape(uLed, thetaLed);
      ledSpiral.push({
        t: tl,
        u: ledShape.uWithDroop,
        angle: thetaLed,
        radiusNorm: Math.max(uLed * 1.04, ledShape.radiusNorm * 1.08),
        color: fairyColors[l % fairyColors.length]
      });
    }
    this.ledSpiral = ledSpiral;

    // 6. Glossy colorful baubles nestled on outer boughs (48)
    var baubleCount = 48;
    var baubles = [];
    for (var b = 0; b < baubleCount; b++) {
      var ub = 0.14 + (b / baubleCount) * 0.82;
      var angB = b * 2.39996 + Math.random() * 0.3;
      var shapeB = this._sampleBoughShape(ub, angB);
      baubles.push({
        u: shapeB.uWithDroop,
        angle: angB,
        radiusNorm: shapeB.radiusNorm * 1.03,
        radius: 5.2 + Math.random() * 3.8,
        color: baubleColors[b % baubleColors.length],
        delay: 4.5 + (1 - ub) * 1.1 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2
      });
    }
    this.baubles = baubles;

    // 7. Neon outline gift boxes at base (7 vibrant boxes)
    this.gifts = [
      { offsetX: -0.92, offsetY: 10, w: 40, h: 34, stroke: '#f43f5e', ribbon: '#fde047', delay: 5.15 },
      { offsetX: -0.58, offsetY: 14, w: 48, h: 42, stroke: '#38bdf8', ribbon: '#f472b6', delay: 5.3 },
      { offsetX: -0.26, offsetY: 16, w: 34, h: 28, stroke: '#4ade80', ribbon: '#fde047', delay: 5.45 },
      { offsetX: 0.24, offsetY: 15, w: 38, h: 32, stroke: '#fbbf24', ribbon: '#ef4444', delay: 5.55 },
      { offsetX: 0.56, offsetY: 13, w: 50, h: 44, stroke: '#a855f7', ribbon: '#5eead4', delay: 5.7 },
      { offsetX: 0.90, offsetY: 9, w: 36, h: 30, stroke: '#2dd4bf', ribbon: '#fde047', delay: 5.85 },
      { offsetX: -0.02, offsetY: 18, w: 30, h: 26, stroke: '#ec4899', ribbon: '#ffffff', delay: 5.95 }
    ];
    this._updateGiftPositions();
  };

  ChristmasTree.prototype._updateGiftPositions = function () {
    for (var i = 0; i < this.gifts.length; i++) {
      var g = this.gifts[i];
      g.x = this.cx + g.offsetX * this.baseRadius;
      g.y = this.baseY + g.offsetY;
    }
  };

  ChristmasTree.prototype.resetAnimation = function () {
    this.animTime = 0;
    this.burstParticles = [];
    this.ripples = [];
    this.waveActive = false;
    this.waveProgress = 0;
  };

  ChristmasTree.prototype.hitTest = function (x, y) {
    if (y < this.apexY - 45 || y > this.baseY + 40) return false;
    var u = clamp((y - this.apexY) / this.treeHeight, 0, 1);
    var maxR = Math.max(48, u * this.baseRadius * 1.32 + 24);
    return Math.abs(x - this.cx) <= maxR;
  };

  ChristmasTree.prototype.onPointerDown = function (x, y) {
    this.isDragging = true;
    this.lastPointerX = x;
    this.dragDistance = 0;
    return this.hitTest(x, y);
  };

  ChristmasTree.prototype.onPointerMove = function (x, y) {
    var nx = clamp((x - this.cx) / (this.width * 0.5), -1, 1);
    var ny = clamp((y - this.height * 0.5) / (this.height * 0.5), -1, 1);
    this.targetTiltY = nx * 0.14;
    this.targetTiltX = -ny * 0.08;

    if (this.isDragging) {
      var dx = x - this.lastPointerX;
      this.dragDistance += Math.abs(dx);
      this.rotationY += dx * 0.0085;
      this.spinVelocity = dx * 0.28;
      this.lastPointerX = x;
    }
  };

  ChristmasTree.prototype.onPointerUp = function () {
    this.isDragging = false;
  };

  ChristmasTree.prototype.onPointerClick = function (x, y) {
    if (this.dragDistance > 10) return false;
    if (!this.hitTest(x, y)) return false;

    this._spawnSparkleBurst(x, y);
    this.spinVelocity += 1.65;
    this.waveActive = true;
    this.waveProgress = 0;
    return true;
  };

  ChristmasTree.prototype._spawnSparkleBurst = function (x, y) {
    var burstColors = ['#fde047', '#ffffff', '#38bdf8', '#f472b6', '#4ade80', '#fb7185', '#c084fc'];
    for (var i = 0; i < 42; i++) {
      var angle = Math.random() * Math.PI * 2;
      var speed = 55 + Math.random() * 195;
      this.burstParticles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        life: 0.75 + Math.random() * 0.65,
        maxLife: 1.4,
        size: 1.8 + Math.random() * 3.0,
        color: burstColors[i % burstColors.length]
      });
    }
    this.ripples.push({
      x: x,
      y: y,
      radius: 8,
      maxRadius: 150,
      life: 1
    });
  };

  ChristmasTree.prototype._project3D = function (x3, y3, z3) {
    var cosX = Math.cos(this.tiltX);
    var sinX = Math.sin(this.tiltX);
    var ry = y3 * cosX - z3 * sinX;
    var rz = y3 * sinX + z3 * cosX;

    var rx = x3 + ry * this.tiltY * 0.25;
    var depth = this.fov + rz;
    var scale = this.fov / Math.max(120, depth);

    return {
      x: this.cx + rx * scale,
      y: this.apexY + this.treeHeight * 0.5 + ry * scale,
      scale: scale,
      z: rz
    };
  };

  ChristmasTree.prototype.update = function (dt, elapsed) {
    this.animTime += dt;
    this.elapsed = elapsed;

    this.tiltX += (this.targetTiltX - this.tiltX) * Math.min(1, dt * 6);
    this.tiltY += (this.targetTiltY - this.tiltY) * Math.min(1, dt * 6);

    if (!this.isDragging) {
      this.rotationY += (this.autoSpinSpeed + this.spinVelocity) * dt;
      this.spinVelocity *= Math.pow(0.06, dt);
    }

    if (this.waveActive) {
      this.waveProgress += dt * 0.95;
      if (this.waveProgress >= 1.25) {
        this.waveActive = false;
      }
    }

    for (var i = this.burstParticles.length - 1; i >= 0; i--) {
      var bp = this.burstParticles[i];
      bp.x += bp.vx * dt;
      bp.y += bp.vy * dt;
      bp.vy += 125 * dt;
      bp.life -= dt;
      if (bp.life <= 0) {
        this.burstParticles.splice(i, 1);
      }
    }

    for (var r = this.ripples.length - 1; r >= 0; r--) {
      var rip = this.ripples[r];
      rip.radius += (rip.maxRadius - rip.radius) * Math.min(1, dt * 5.2);
      rip.life -= dt * 1.4;
      if (rip.life <= 0) {
        this.ripples.splice(r, 1);
      }
    }
  };

  ChristmasTree.prototype._drawGroundGlow = function (ctx, t) {
    var glowProg = clamp((t - 0.6) / 2.2, 0, 1);
    if (glowProg <= 0) return;

    ctx.save();
    var grad = ctx.createRadialGradient(
      this.cx,
      this.baseY + 18,
      10,
      this.cx,
      this.baseY + 18,
      this.baseRadius * 1.45
    );
    grad.addColorStop(0, 'rgba(45, 212, 191, ' + (0.22 * glowProg) + ')');
    grad.addColorStop(0.5, 'rgba(251, 191, 36, ' + (0.10 * glowProg) + ')');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(this.cx, this.baseY + 18, this.baseRadius * 1.45, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  ChristmasTree.prototype._drawTrunk = function (ctx, t) {
    var trunkProg = clamp((t - 1.2) / 1.4, 0, 1);
    if (trunkProg <= 0) return;

    var trunkW = Math.max(16, this.baseRadius * 0.13);
    var trunkH = Math.max(24, this.treeHeight * 0.08);
    var x = this.cx - trunkW * 0.5;
    var y = this.baseY - trunkH * 0.55;

    ctx.save();
    ctx.globalAlpha = trunkProg * 0.9;
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 12;
    var grad = ctx.createLinearGradient(x, y, x + trunkW, y);
    grad.addColorStop(0, '#451a03');
    grad.addColorStop(0.5, '#92400e');
    grad.addColorStop(1, '#451a03');
    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, trunkW, trunkH, 3) : ctx.rect(x, y, trunkW, trunkH);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  ChristmasTree.prototype._drawFourPointStar = function (ctx, x, y, size, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(0, 0, size, 0);
    ctx.quadraticCurveTo(0, 0, 0, size);
    ctx.quadraticCurveTo(0, 0, -size, 0);
    ctx.quadraticCurveTo(0, 0, 0, -size);
    ctx.fill();
    ctx.restore();
  };

  ChristmasTree.prototype.draw = function (ctx) {
    var t = this.animTime;
    var halfH = this.treeHeight * 0.5;
    var rot = this.rotationY;

    // 0. Soft colored reflection on snow hill + trunk + gift boxes
    this._drawGroundGlow(ctx, t);
    this._drawTrunk(ctx, t);
    this._drawGifts(ctx, t);

    // 1. Project all tiered foliage particles + fairy lights + baubles
    var drawList = [];
    var waveY = 1 - this.waveProgress; // sweeps bottom (1) -> top (0)

    for (var i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      var prog = clamp((t - p.delay) / p.duration, 0, 1);
      if (prog <= 0) continue;

      var ease = easeOutCubic(prog);
      var swirlAngle = p.angle + rot + (1 - ease) * 2.6;
      var targetR = p.radiusNorm * this.baseRadius;
      var targetY = p.u * this.treeHeight - halfH;

      var startX = Math.cos(p.startEdgeAngle) * this.width * 0.36 * p.startDist;
      var startY = (p.u + p.startYOffset) * this.treeHeight - halfH + 85;
      var startZ = Math.sin(p.startEdgeAngle) * this.baseRadius * 1.4;

      var endX = Math.cos(swirlAngle) * targetR;
      var endZ = Math.sin(swirlAngle) * targetR;

      var x3 = startX + (endX - startX) * ease;
      var y3 = startY + (targetY - startY) * ease;
      var z3 = startZ + (endZ - startZ) * ease;

      var proj = this._project3D(x3, y3, z3);
      var twinkle = 0.65 + 0.35 * Math.sin(this.elapsed * p.twinkleSpeed + p.twinklePhase);
      var waveBoost = this.waveActive
        ? Math.max(0, 1 - Math.abs(p.u - waveY) * 6.5) * 0.65
        : 0;

      drawList.push({
        type: 'glow',
        x: proj.x,
        y: proj.y,
        z: proj.z,
        scale: proj.scale,
        size: p.size * (1 + waveBoost * 0.55),
        color: waveBoost > 0.35 ? '#fde047' : p.color,
        alpha: clamp(ease * twinkle + waveBoost, 0, 1)
      });
    }

    // Fairy lights
    for (var f = 0; f < this.fairyLights.length; f++) {
      var fl = this.fairyLights[f];
      var fProg = clamp((t - fl.delay) / fl.duration, 0, 1);
      if (fProg <= 0) continue;

      var fEase = easeOutCubic(fProg);
      var angF = fl.angle + rot;
      var rf = fl.radiusNorm * this.baseRadius;
      var pf = this._project3D(
        Math.cos(angF) * rf,
        fl.u * this.treeHeight - halfH,
        Math.sin(angF) * rf
      );

      var pulseF = 0.42 + 0.58 * Math.pow(0.5 + 0.5 * Math.sin(this.elapsed * fl.speed + fl.phase), 1.4);
      drawList.push({
        type: 'glow',
        x: pf.x,
        y: pf.y,
        z: pf.z,
        scale: pf.scale,
        size: fl.size * (0.85 + 0.35 * pulseF),
        color: fl.color,
        alpha: fEase * pulseF
      });
    }

    // Glossy baubles
    for (var b = 0; b < this.baubles.length; b++) {
      var bb = this.baubles[b];
      var bProg = clamp((t - bb.delay) / 0.75, 0, 1);
      if (bProg <= 0) continue;

      var bScale = easeOutBack(bProg);
      var angB = bb.angle + rot;
      var rb = bb.radiusNorm * this.baseRadius;
      var pb = this._project3D(
        Math.cos(angB) * rb,
        bb.u * this.treeHeight - halfH,
        Math.sin(angB) * rb
      );

      drawList.push({
        type: 'bauble',
        x: pb.x,
        y: pb.y,
        z: pb.z,
        scale: pb.scale,
        size: bb.radius * bScale,
        color: bb.color,
        alpha: clamp(bProg, 0, 1) * (0.85 + 0.15 * Math.sin(this.elapsed * 2.5 + bb.phase))
      });
    }

    // Painter's sort back-to-front
    drawList.sort(function (a, b) {
      return b.z - a.z;
    });

    // Draw glowing foliage & fairy lights with additive blending ('lighter')
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var d = 0; d < drawList.length; d++) {
      var item = drawList[d];
      if (item.type !== 'glow') continue;
      var depthAlpha = clamp(0.45 + (item.scale - 0.8) * 1.1, 0.25, 1.0);
      ctx.globalAlpha = clamp(item.alpha * depthAlpha, 0, 1);
      var sprite = this._getSprite(item.color);
      var rSize = item.size * item.scale * 2.4;
      ctx.drawImage(sprite, item.x - rSize * 0.5, item.y - rSize * 0.5, rSize, rSize);
    }
    ctx.restore();

    // Draw glossy 3D baubles on top
    ctx.save();
    for (var d2 = 0; d2 < drawList.length; d2++) {
      var bItem = drawList[d2];
      if (bItem.type !== 'bauble') continue;
      var br = Math.max(1.8, bItem.size * bItem.scale);
      var bDepth = clamp(0.5 + (bItem.scale - 0.8) * 1.1, 0.3, 1.0);
      ctx.globalAlpha = bItem.alpha * bDepth;

      // Soft outer halo
      var bSprite = this._getSprite(bItem.color);
      ctx.drawImage(bSprite, bItem.x - br * 2.2, bItem.y - br * 2.2, br * 4.4, br * 4.4);

      // Glossy sphere
      var sphereGrad = ctx.createRadialGradient(
        bItem.x - br * 0.3,
        bItem.y - br * 0.3,
        br * 0.1,
        bItem.x,
        bItem.y,
        br
      );
      sphereGrad.addColorStop(0, '#ffffff');
      sphereGrad.addColorStop(0.35, bItem.color);
      sphereGrad.addColorStop(1, '#090d16');
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(bItem.x, bItem.y, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 2. Flashing 4-point crystal star sparkles
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var s = 0; s < this.sparkles.length; s++) {
      var sp = this.sparkles[s];
      var sProg = clamp((t - sp.delay) / 0.8, 0, 1);
      if (sProg <= 0) continue;

      var flash = Math.pow(Math.max(0, Math.sin(this.elapsed * sp.speed + sp.phase)), 6);
      if (flash < 0.08) continue;

      var angS = sp.angle + rot;
      var rs = sp.radiusNorm * this.baseRadius;
      var ps = this._project3D(
        Math.cos(angS) * rs,
        sp.u * this.treeHeight - halfH,
        Math.sin(angS) * rs
      );
      var frontS = clamp(0.4 + (ps.scale - 0.85) * 1.2, 0.15, 1.0);
      this._drawFourPointStar(
        ctx,
        ps.x,
        ps.y,
        sp.size * ps.scale * (0.6 + flash * 0.65),
        sp.color,
        flash * sProg * frontS
      );
    }
    ctx.restore();

    // 3. Dual spiral garlands (Golden Ribbon + Chasing Colorful LEDs)
    this._drawRibbon(ctx, t, halfH, rot);
    this._drawLedSpiral(ctx, t, halfH, rot);

    // 4. Multi-layered Apex Starburst
    this._drawApexStar(ctx, t, halfH);

    // 5. Magic shockwave ripples & sparkle bursts
    this._drawEffects(ctx);
  };

  ChristmasTree.prototype._drawRibbon = function (ctx, t, halfH, rot) {
    var ribProg = clamp((t - 2.2) / 2.8, 0, 1);
    if (ribProg <= 0) return;

    var maxIdx = Math.floor(ribProg * (this.ribbonPoints.length - 1));
    if (maxIdx < 2) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = '#fde047';
    ctx.shadowBlur = 16;

    for (var i = 1; i <= maxIdx; i++) {
      var prev = this.ribbonPoints[i - 1];
      var curr = this.ribbonPoints[i];

      var p0 = this._project3D(
        Math.cos(prev.angle + rot) * prev.radiusNorm * this.baseRadius,
        prev.u * this.treeHeight - halfH,
        Math.sin(prev.angle + rot) * prev.radiusNorm * this.baseRadius
      );
      var p1 = this._project3D(
        Math.cos(curr.angle + rot) * curr.radiusNorm * this.baseRadius,
        curr.u * this.treeHeight - halfH,
        Math.sin(curr.angle + rot) * curr.radiusNorm * this.baseRadius
      );

      var frontness = clamp(0.62 + (p1.scale - 0.85) * 1.4, 0.2, 1.0);
      ctx.globalAlpha = frontness * 0.92;
      ctx.strokeStyle = i % 2 === 0 ? '#fde047' : '#fbbf24';
      ctx.lineWidth = (2.6 + (1 - curr.u) * 1.6) * p1.scale;

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }

    if (ribProg < 1) {
      var tip = this.ribbonPoints[maxIdx];
      var tipP = this._project3D(
        Math.cos(tip.angle + rot) * tip.radiusNorm * this.baseRadius,
        tip.u * this.treeHeight - halfH,
        Math.sin(tip.angle + rot) * tip.radiusNorm * this.baseRadius
      );
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(tipP.x, tipP.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  ChristmasTree.prototype._drawLedSpiral = function (ctx, t, halfH, rot) {
    var ledProg = clamp((t - 3.0) / 2.4, 0, 1);
    if (ledProg <= 0) return;

    var maxIdx = Math.floor(ledProg * (this.ledSpiral.length - 1));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (var i = 0; i <= maxIdx; i++) {
      var pt = this.ledSpiral[i];
      var p = this._project3D(
        Math.cos(pt.angle + rot) * pt.radiusNorm * this.baseRadius,
        pt.u * this.treeHeight - halfH,
        Math.sin(pt.angle + rot) * pt.radiusNorm * this.baseRadius
      );

      var chase = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(this.elapsed * 5.0 - i * 0.45), 1.6);
      var frontness = clamp(0.45 + (p.scale - 0.85) * 1.3, 0.18, 1.0);
      ctx.globalAlpha = chase * frontness;

      var sprite = this._getSprite(pt.color);
      var sz = (7.5 + chase * 4.5) * p.scale;
      ctx.drawImage(sprite, p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
    }
    ctx.restore();
  };

  ChristmasTree.prototype._drawApexStar = function (ctx, t, halfH) {
    var starProg = clamp((t - 4.2) / 1.1, 0, 1);
    if (starProg <= 0) return;

    var scale = Math.max(0.01, easeOutBack(starProg));
    var apexProj = this._project3D(0, -halfH - 14, 0);
    var outerR = Math.max(22, this.baseRadius * 0.145) * scale * apexProj.scale;
    var innerR = outerR * 0.42;
    var pulse = 0.88 + 0.12 * Math.sin(this.elapsed * 3.4);

    ctx.save();
    ctx.translate(apexProj.x, apexProj.y);

    // Multi-tier warm golden halo
    var halo = ctx.createRadialGradient(0, 0, 2, 0, 0, outerR * 3.2);
    halo.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    halo.addColorStop(0.25, 'rgba(253, 224, 71, 0.62)');
    halo.addColorStop(0.55, 'rgba(251, 191, 36, 0.22)');
    halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, outerR * 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Rotating 4-point starburst behind main star
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.rotate(this.elapsed * 0.5);
    this._drawFourPointStar(ctx, 0, 0, outerR * 1.65 * pulse, '#fde047', 0.55);
    ctx.restore();

    // Main 5-point star
    ctx.rotate(Math.sin(this.elapsed * 1.4) * 0.08);
    ctx.shadowColor = '#fde047';
    ctx.shadowBlur = 24 * pulse;
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;

    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var r = i % 2 === 0 ? outerR : innerR;
      var a = (Math.PI / 5) * i - Math.PI / 2;
      var sx = Math.cos(a) * r;
      var sy = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright white star core
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, outerR * 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  ChristmasTree.prototype._drawGifts = function (ctx, t) {
    ctx.save();
    for (var i = 0; i < this.gifts.length; i++) {
      var g = this.gifts[i];
      var prog = clamp((t - g.delay) / 0.75, 0, 1);
      if (prog <= 0) continue;

      var s = Math.max(0.01, easeOutBack(prog));
      var w = g.w * s;
      var h = g.h * s;
      var x = g.x - w * 0.5;
      var y = g.y - h;

      ctx.globalAlpha = clamp(prog, 0, 1);
      ctx.shadowColor = g.stroke;
      ctx.shadowBlur = 14;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
      ctx.strokeStyle = g.stroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x, y, w, h, 4) : ctx.rect(x, y, w, h);
      ctx.fill();
      ctx.stroke();

      ctx.shadowColor = g.ribbon;
      ctx.shadowBlur = 8;
      ctx.strokeStyle = g.ribbon;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(g.x, y);
      ctx.lineTo(g.x, y + h);
      ctx.moveTo(x, y + h * 0.45);
      ctx.lineTo(x + w, y + h * 0.45);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(g.x - 5 * s, y - 3 * s, 5 * s, 3 * s, -0.35, 0, Math.PI * 2);
      ctx.ellipse(g.x + 5 * s, y - 3 * s, 5 * s, 3 * s, 0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };

  ChristmasTree.prototype._drawEffects = function (ctx) {
    if (this.ripples.length > 0) {
      ctx.save();
      for (var r = 0; r < this.ripples.length; r++) {
        var rip = this.ripples[r];
        ctx.globalAlpha = rip.life * 0.55;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (this.burstParticles.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var b = 0; b < this.burstParticles.length; b++) {
        var bp = this.burstParticles[b];
        ctx.globalAlpha = clamp(bp.life / bp.maxLife, 0, 1);
        var sprite = this._getSprite(bp.color);
        var sz = bp.size * 3.2;
        ctx.drawImage(sprite, bp.x - sz * 0.5, bp.y - sz * 0.5, sz, sz);
      }
      ctx.restore();
    }
  };

  NoelApp.ChristmasTree = ChristmasTree;
})(window);
