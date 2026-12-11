(function (global) {
  'use strict';

  var NoelApp = (global.NoelApp = global.NoelApp || {});

  function Environment(canvas) {
    this.canvas = canvas || null;
    this.width = canvas ? canvas.width : global.innerWidth || 1280;
    this.height = canvas ? canvas.height : global.innerHeight || 720;
    this.stars = [];
    this.snowflakes = [];
    this.showSnow = true;
    this.resize(this.width, this.height);
  }

  Environment.prototype.setShowSnow = function (enabled) {
    this.showSnow = Boolean(enabled);
  };

  Environment.prototype.resize = function (w, h) {
    this.width = Math.max(1, w || 1);
    this.height = Math.max(1, h || 1);
    this._initStars();
    this._initSnow();
  };

  Environment.prototype._initStars = function () {
    var count = Math.min(180, Math.max(70, Math.floor((this.width * this.height) / 9000)));
    var stars = [];
    var skyLimit = this.height * 0.85;
    for (var i = 0; i < count; i++) {
      var isCross = i % 9 === 0;
      stars.push({
        x: Math.random() * this.width,
        y: Math.random() * skyLimit,
        radius: isCross ? 1.8 + Math.random() * 1.4 : 0.7 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 2.2,
        baseAlpha: 0.35 + Math.random() * 0.55,
        isCross: isCross,
        tint: i % 5 === 0 ? '#fde68a' : i % 7 === 0 ? '#bae6fd' : '#ffffff'
      });
    }
    this.stars = stars;
  };

  Environment.prototype._initSnow = function () {
    var count = Math.min(220, Math.max(85, Math.floor((this.width * this.height) / 8500)));
    var flakes = [];
    for (var i = 0; i < count; i++) {
      // 3 parallax layers: 0 (far), 1 (mid), 2 (near)
      var layer = i % 3;
      var speedBase = layer === 0 ? 22 : layer === 1 ? 42 : 70;
      var sizeBase = layer === 0 ? 1.1 : layer === 1 ? 2.0 : 3.2;
      flakes.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        layer: layer,
        radius: sizeBase + Math.random() * (layer === 2 ? 1.8 : 0.9),
        vy: speedBase + Math.random() * (speedBase * 0.45),
        vx: (Math.random() - 0.5) * 14,
        swayAmp: 8 + layer * 10 + Math.random() * 10,
        swayFreq: 0.6 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        alpha: layer === 0 ? 0.35 : layer === 1 ? 0.6 : 0.85
      });
    }
    this.snowflakes = flakes;
  };

  Environment.prototype.update = function (dt, elapsed) {
    var safeDt = Math.min(dt || 0.016, 0.1);
    var t = elapsed || 0;

    if (!this.showSnow) {
      return;
    }

    var w = this.width;
    var h = this.height;
    var flakes = this.snowflakes;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * safeDt;
      f.x += (f.vx + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp) * safeDt;

      if (f.y > h + 8) {
        f.y = -8;
        f.x = Math.random() * w;
      }
      if (f.x > w + 10) {
        f.x = -10;
      } else if (f.x < -10) {
        f.x = w + 10;
      }
    }
  };

  Environment.prototype.draw = function (ctx, options) {
    var w = this.width;
    var h = this.height;
    var cfg = (NoelApp.Config && NoelApp.Config.colors) || {};
    var skyTop = cfg.skyTop || '#020912';
    var skyMid = cfg.skyMid || '#071826';
    var skyBottom = cfg.skyBottom || '#0f2a3a';

    // 1. Deep midnight-teal night sky gradient
    var skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, skyTop);
    skyGrad.addColorStop(0.55, skyMid);
    skyGrad.addColorStop(1, skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle atmospheric teal-gold glow behind tree center
    var auraGrad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.52,
      10,
      w * 0.5,
      h * 0.52,
      Math.max(w, h) * 0.45
    );
    auraGrad.addColorStop(0, 'rgba(20, 184, 166, 0.12)');
    auraGrad.addColorStop(0.5, 'rgba(15, 42, 58, 0.06)');
    auraGrad.addColorStop(1, 'rgba(2, 9, 18, 0)');
    ctx.fillStyle = auraGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Twinkling background stars
    var now = performance.now() * 0.001;
    var stars = this.stars;
    ctx.save();
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var twinkle = 0.5 + 0.5 * Math.sin(now * s.speed + s.phase);
      var alpha = s.baseAlpha * (0.35 + 0.65 * twinkle);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.tint;

      if (s.isCross) {
        var arm = s.radius * (1.8 + twinkle * 0.8);
        ctx.beginPath();
        ctx.moveTo(s.x - arm, s.y);
        ctx.lineTo(s.x + arm, s.y);
        ctx.moveTo(s.x, s.y - arm);
        ctx.lineTo(s.x, s.y + arm);
        ctx.strokeStyle = s.tint;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 3. Far & mid snow layers behind the snow hill crest
    var drawSnow = options && typeof options.showSnow === 'boolean' ? options.showSnow : this.showSnow;
    if (drawSnow) {
      this._drawSnowLayer(ctx, 0);
      this._drawSnowLayer(ctx, 1);
    }

    // 4. Smooth glowing white snow hill at the bottom (height * 0.88 curve)
    this._drawSnowHill(ctx, w, h);

    // 5. Near parallax snow layer in foreground
    if (drawSnow) {
      this._drawSnowLayer(ctx, 2);
    }
  };

  Environment.prototype._drawSnowLayer = function (ctx, targetLayer) {
    var flakes = this.snowflakes;
    ctx.save();
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      if (f.layer !== targetLayer) continue;
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  Environment.prototype._drawSnowHill = function (ctx, w, h) {
    var hillY = h * 0.88;
    var crestY = h * 0.835;

    ctx.save();
    // Soft outer glow along the snow hill ridge
    ctx.shadowColor = 'rgba(224, 242, 254, 0.65)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = -4;

    var hillGrad = ctx.createLinearGradient(0, crestY, 0, h);
    hillGrad.addColorStop(0, '#ffffff');
    hillGrad.addColorStop(0.45, '#f1f5f9');
    hillGrad.addColorStop(1, '#cbd5e1');

    ctx.beginPath();
    ctx.moveTo(0, hillY + h * 0.02);
    ctx.bezierCurveTo(
      w * 0.25,
      hillY - h * 0.045,
      w * 0.75,
      hillY - h * 0.045,
      w,
      hillY + h * 0.02
    );
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fillStyle = hillGrad;
    ctx.fill();

    // Crisp luminous highlight rim
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, hillY + h * 0.02);
    ctx.bezierCurveTo(
      w * 0.25,
      hillY - h * 0.045,
      w * 0.75,
      hillY - h * 0.045,
      w,
      hillY + h * 0.02
    );
    ctx.stroke();
    ctx.restore();
  };

  NoelApp.Environment = Environment;
})(window);
