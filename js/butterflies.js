(function (global) {
  'use strict';

  var NoelApp = (global.NoelApp = global.NoelApp || {});

  function Butterflies() {
    this.width = 1280;
    this.height = 720;
    this.cx = 640;
    this.cy = 360;
    this.orbitBaseR = 210;
    this.butterflies = [];
    this.trails = [];
    this.enabled = true;

    this._initButterflies();
  }

  Butterflies.prototype.setEnabled = function (enabled) {
    this.enabled = Boolean(enabled);
  };

  Butterflies.prototype._initButterflies = function () {
    var cfgColors =
      (NoelApp.Config && NoelApp.Config.colors && NoelApp.Config.colors.butterflyColors) || [
        '#f472b6',
        '#38bdf8',
        '#fde047'
      ];

    var count = 7;
    var list = [];
    for (var i = 0; i < count; i++) {
      var color = cfgColors[i % cfgColors.length];
      list.push({
        color: color,
        orbitFactor: 0.72 + (i % 4) * 0.24 + Math.random() * 0.14,
        heightFactor: -0.32 + (i / (count - 1)) * 0.62,
        speed: (0.42 + Math.random() * 0.32) * (i % 2 === 0 ? 1 : -1),
        phase: (Math.PI * 2 * i) / count + Math.random() * 0.5,
        bobAmp: 16 + Math.random() * 18,
        bobFreq: 1.4 + Math.random() * 1.1,
        flapSpeed: 9 + Math.random() * 4,
        flapPhase: Math.random() * Math.PI * 2,
        size: 11 + Math.random() * 4.5,
        x: 0,
        y: 0,
        z: 0,
        heading: 0,
        flap: 1,
        trailTimer: 0
      });
    }
    this.butterflies = list;
  };

  Butterflies.prototype.resize = function (w, h) {
    this.width = Math.max(1, w || 1);
    this.height = Math.max(1, h || 1);
    this.cx = this.width * 0.5;
    this.cy = this.height * 0.48;
    this.orbitBaseR = Math.max(110, Math.min(this.width * 0.28, this.height * 0.34));
  };

  Butterflies.prototype.update = function (dt, elapsed) {
    var safeDt = Math.min(dt || 0.016, 0.1);
    var t = elapsed || 0;

    if (!this.enabled) {
      return;
    }

    for (var i = 0; i < this.butterflies.length; i++) {
      var b = this.butterflies[i];
      var angle = t * b.speed + b.phase;
      var rx = this.orbitBaseR * b.orbitFactor;
      var rz = rx * 0.65;

      // Figure-8 / organic wobble in orbit
      var nextX = this.cx + Math.cos(angle) * rx + Math.sin(angle * 2) * 18;
      var nextY =
        this.cy +
        b.heightFactor * this.height * 0.48 +
        Math.sin(t * b.bobFreq + b.phase) * b.bobAmp +
        Math.cos(angle * 2) * 10;
      var nextZ = Math.sin(angle) * rz;

      var dx = nextX - b.x;
      var dy = nextY - b.y;
      if (dx !== 0 || dy !== 0) {
        b.heading = Math.atan2(dy, dx);
      }

      b.x = nextX;
      b.y = nextY;
      b.z = nextZ;
      b.flap = Math.sin(t * b.flapSpeed + b.flapPhase);

      // Subtle glowing stardust trail
      b.trailTimer += safeDt;
      if (b.trailTimer >= 0.09) {
        b.trailTimer = 0;
        this.trails.push({
          x: b.x,
          y: b.y,
          color: b.color,
          size: 1.4 + Math.random() * 1.4,
          life: 0.55,
          maxLife: 0.55
        });
      }
    }

    for (var tr = this.trails.length - 1; tr >= 0; tr--) {
      var mote = this.trails[tr];
      mote.life -= safeDt;
      mote.y += 8 * safeDt;
      if (mote.life <= 0) {
        this.trails.splice(tr, 1);
      }
    }
  };

  Butterflies.prototype.draw = function (ctx) {
    if (!this.enabled) {
      return;
    }

    // 1. Draw stardust trails
    if (this.trails.length > 0) {
      ctx.save();
      for (var t = 0; t < this.trails.length; t++) {
        var m = this.trails[t];
        ctx.globalAlpha = Math.max(0, (m.life / m.maxLife) * 0.65);
        ctx.fillStyle = m.color;
        ctx.shadowColor = m.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Sort butterflies back-to-front by Z
    var sorted = this.butterflies.slice().sort(function (a, b) {
      return b.z - a.z;
    });

    for (var i = 0; i < sorted.length; i++) {
      this._drawButterfly(ctx, sorted[i]);
    }
  };

  Butterflies.prototype._drawButterfly = function (ctx, b) {
    var depthScale = 0.78 + (1 - (b.z + this.orbitBaseR) / (this.orbitBaseR * 2)) * 0.42;
    var wingSpan = b.size * Math.max(0.65, depthScale);
    // Smooth wing-flapping scale across X
    var flapWidth = 0.22 + 0.78 * Math.abs(b.flap);

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.heading * 0.25);

    ctx.shadowColor = b.color;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = b.color;
    ctx.fillStyle = this._withAlpha(b.color, 0.2);
    ctx.lineWidth = 1.6;

    // Left & right wings
    for (var side = -1; side <= 1; side += 2) {
      ctx.save();
      ctx.scale(side * flapWidth, 1);

      // Upper wing
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(
        wingSpan * 0.4,
        -wingSpan * 1.15,
        wingSpan * 1.35,
        -wingSpan * 0.75,
        wingSpan * 0.9,
        wingSpan * 0.1
      );
      ctx.quadraticCurveTo(wingSpan * 0.4, wingSpan * 0.2, 0, 0);
      ctx.fill();
      ctx.stroke();

      // Lower wing
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.bezierCurveTo(
        wingSpan * 0.85,
        wingSpan * 0.15,
        wingSpan * 0.95,
        wingSpan * 0.95,
        wingSpan * 0.22,
        wingSpan * 0.72
      );
      ctx.quadraticCurveTo(wingSpan * 0.05, wingSpan * 0.4, 0, 1);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    // Glowing body core
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 1, 1.5, wingSpan * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  Butterflies.prototype._withAlpha = function (hex, alpha) {
    if (!hex || hex.charAt(0) !== '#' || hex.length !== 7) {
      return 'rgba(255,255,255,' + alpha + ')';
    }
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  };

  NoelApp.Butterflies = Butterflies;
})(window);
