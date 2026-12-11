(function (global) {
  'use strict';

  var NoelApp = (global.NoelApp = global.NoelApp || {});

  function getPhotosKey() {
    if (NoelApp.Config && NoelApp.Config.storageKeys) {
      return NoelApp.Config.storageKeys.photos || NoelApp.Config.storageKeys.customPhotos || 'noel_custom_photos';
    }
    return 'noel_custom_photos';
  }

  function getDefaultPhotos() {
    if (NoelApp.Config && Array.isArray(NoelApp.Config.defaultPhotos)) {
      return NoelApp.Config.defaultPhotos;
    }
    return [];
  }

  function normalizePhotoItem(item) {
    if (typeof item === 'string') {
      return { src: item };
    }
    if (!item || typeof item !== 'object') {
      return null;
    }
    var src = item.src || item.url || '';
    if (!src) return null;
    return { src: src };
  }

  function FallingPhotos() {
    this.width = global.innerWidth || 1280;
    this.height = global.innerHeight || 720;
    this.cards = [];
    this.hoveredIndex = -1;
    this.enabled = true;
    this.photoScale = 1.0;
    this.reloadPhotos();
  }

  FallingPhotos.prototype.resize = function (w, h) {
    this.width = Math.max(1, w || 1);
    this.height = Math.max(1, h || 1);
  };

  FallingPhotos.prototype.setEnabled = function (flag) {
    this.enabled = Boolean(flag);
    if (!this.enabled) {
      this.hoveredIndex = -1;
    }
  };

  FallingPhotos.prototype.setPhotoScale = function (scale) {
    var val = Number(scale);
    if (!isFinite(val) || val <= 0) val = 1.0;
    this.photoScale = Math.max(0.5, Math.min(1.8, val));
    for (var i = 0; i < this.cards.length; i++) {
      var card = this.cards[i];
      card.w = Math.round(86 * card.depth * this.photoScale);
      card.h = Math.round(94 * card.depth * this.photoScale);
    }
  };

  FallingPhotos.prototype.loadPhotoList = function () {
    // Shared link photos take priority in Viewer mode (even if empty [])
    if (NoelApp.SharedState && Array.isArray(NoelApp.SharedState.photos)) {
      var sharedList = [];
      for (var s = 0; s < NoelApp.SharedState.photos.length; s++) {
        var sNorm = normalizePhotoItem(NoelApp.SharedState.photos[s]);
        if (sNorm) sharedList.push(sNorm);
      }
      return sharedList;
    }

    var raw = null;
    try {
      raw = global.localStorage ? global.localStorage.getItem(getPhotosKey()) : null;
    } catch (e) {
      raw = null;
    }

    var parsed = null;
    if (raw !== null) {
      try {
        parsed = JSON.parse(raw);
      } catch (e) {
        parsed = null;
      }
    }

    // If user explicitly saved an array (even empty []), respect it instead of falling back to defaults
    var sourceList = Array.isArray(parsed) ? parsed : getDefaultPhotos();
    var normalized = [];
    for (var i = 0; i < sourceList.length; i++) {
      var norm = normalizePhotoItem(sourceList[i]);
      if (norm) normalized.push(norm);
    }
    return normalized;
  };

  FallingPhotos.prototype.reloadPhotos = function () {
    var list = this.loadPhotoList();
    if (list.length === 0) {
      this.cards = [];
      this.hoveredIndex = -1;
      return;
    }

    var targetCount = Math.min(10, Math.max(list.length, Math.min(8, list.length * 2)));
    var newCards = [];
    for (var i = 0; i < targetCount; i++) {
      var item = list[i % list.length];
      var img = new global.Image();
      img.decoding = 'async';
      img.src = item.src;

      var card = this._createCard(item, img, i, targetCount);
      newCards.push(card);
    }
    this.cards = newCards;
    this.hoveredIndex = -1;
  };

  FallingPhotos.prototype._createCard = function (item, img, index, total) {
    var depth = 0.8 + Math.random() * 0.34;
    var baseW = Math.round(86 * depth * this.photoScale);
    var baseH = Math.round(94 * depth * this.photoScale);
    var marginX = Math.max(48, baseW);
    var usableW = Math.max(80, this.width - marginX * 2);
    var laneX = marginX + ((index + 0.5) / Math.max(1, total)) * usableW;
    var jitterX = (Math.random() - 0.5) * Math.min(120, usableW / Math.max(1, total));

    return {
      src: item.src,
      img: img,
      depth: depth,
      x: Math.max(marginX, Math.min(this.width - marginX, laneX + jitterX)),
      baseX: 0,
      y: -baseH - Math.random() * this.height * 1.15,
      w: baseW,
      h: baseH,
      speedY: (24 + Math.random() * 20) * depth,
      swayAmp: 14 + Math.random() * 18,
      swayFreq: 0.45 + Math.random() * 0.45,
      swayPhase: Math.random() * Math.PI * 2,
      baseAngle: (Math.random() - 0.5) * 0.36,
      angleAmp: 0.04 + Math.random() * 0.05,
      angle: 0,
      scale: 1,
      hoverMix: 0,
      alpha: 0
    };
  };

  FallingPhotos.prototype._resetCardTop = function (card) {
    var marginX = Math.max(48, card.w);
    var usableW = Math.max(80, this.width - marginX * 2);
    card.x = marginX + Math.random() * usableW;
    card.baseX = card.x;
    card.y = -card.h - 20 - Math.random() * 140;
    card.swayPhase = Math.random() * Math.PI * 2;
    card.baseAngle = (Math.random() - 0.5) * 0.38;
  };

  FallingPhotos.prototype._pointInCard = function (card, px, py) {
    var cx = card.x;
    var cy = card.y;
    var dx = px - cx;
    var dy = py - cy;
    var cos = Math.cos(-card.angle);
    var sin = Math.sin(-card.angle);
    var lx = dx * cos - dy * sin;
    var ly = dx * sin + dy * cos;
    var halfW = (card.w * card.scale) * 0.5 + 8;
    var halfH = (card.h * card.scale) * 0.5 + 8;
    return Math.abs(lx) <= halfW && Math.abs(ly) <= halfH;
  };

  FallingPhotos.prototype.setHovered = function (x, y) {
    if (!this.enabled) {
      this.hoveredIndex = -1;
      return false;
    }
    var found = -1;
    for (var i = this.cards.length - 1; i >= 0; i--) {
      var card = this.cards[i];
      if (card.alpha > 0.15 && this._pointInCard(card, x, y)) {
        found = i;
        break;
      }
    }
    this.hoveredIndex = found;
    return found !== -1;
  };

  FallingPhotos.prototype.hitTest = function (x, y) {
    if (!this.enabled) return null;
    for (var i = this.cards.length - 1; i >= 0; i--) {
      var card = this.cards[i];
      if (card.alpha > 0.15 && this._pointInCard(card, x, y)) {
        return { src: card.src };
      }
    }
    return null;
  };

  FallingPhotos.prototype.update = function (dt, elapsed) {
    if (!this.enabled) return;
    var clampedDt = Math.min(dt || 0.016, 0.05);
    var time = elapsed || 0;

    var globalVisibility = time < 3.5 ? 0 : Math.min(1, (time - 3.5) / 2.0);

    for (var i = 0; i < this.cards.length; i++) {
      var card = this.cards[i];
      if (!card.baseX) card.baseX = card.x;

      var isHovered = i === this.hoveredIndex;
      var targetHover = isHovered ? 1 : 0;
      card.hoverMix += (targetHover - card.hoverMix) * Math.min(1, clampedDt * 10);
      card.scale = 1 + card.hoverMix * 0.24;

      var speedFactor = 1 - card.hoverMix * 0.88;
      card.y += card.speedY * speedFactor * clampedDt;

      var swayOffset = Math.sin(time * card.swayFreq + card.swayPhase) * card.swayAmp;
      card.x = card.baseX + swayOffset * (1 - card.hoverMix * 0.5);
      card.angle = card.baseAngle + Math.sin(time * card.swayFreq * 0.8 + card.swayPhase) * card.angleAmp * (1 - card.hoverMix * 0.7);

      var bottomFadeStart = this.height * 0.8;
      var bottomAlpha = card.y > bottomFadeStart
        ? Math.max(0, 1 - (card.y - bottomFadeStart) / (this.height * 0.15))
        : 1;
      card.alpha = globalVisibility * bottomAlpha * 0.95;

      if (card.y - card.h > this.height * 0.96) {
        this._resetCardTop(card);
      }
    }
  };

  FallingPhotos.prototype.draw = function (ctx) {
    if (!this.enabled || this.cards.length === 0) return;

    for (var i = 0; i < this.cards.length; i++) {
      if (i === this.hoveredIndex) continue;
      this._drawCard(ctx, this.cards[i], false);
    }

    if (this.hoveredIndex >= 0 && this.cards[this.hoveredIndex]) {
      this._drawCard(ctx, this.cards[this.hoveredIndex], true);
    }
  };

  FallingPhotos.prototype._drawCard = function (ctx, card, isHovered) {
    if (card.alpha <= 0.01) return;

    var w = card.w;
    var h = card.h;
    var pad = Math.max(3, Math.round(w * 0.045));
    var imgW = w - pad * 2;
    var imgH = h - pad * 2;

    ctx.save();
    ctx.globalAlpha = card.alpha;
    ctx.translate(card.x, card.y);
    ctx.rotate(card.angle);
    ctx.scale(card.scale, card.scale);

    ctx.shadowColor = isHovered ? 'rgba(253, 224, 71, 0.75)' : 'rgba(2, 9, 18, 0.55)';
    ctx.shadowBlur = isHovered ? 22 : 11;
    ctx.shadowOffsetY = isHovered ? 4 : 5;

    ctx.fillStyle = '#fcfcfc';
    this._roundRect(ctx, -w / 2, -h / 2, w, h, 4);
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    if (isHovered) {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.95)';
      ctx.lineWidth = 1.8;
      this._roundRect(ctx, -w / 2, -h / 2, w, h, 4);
      ctx.stroke();
    }

    var imgX = -w / 2 + pad;
    var imgY = -h / 2 + pad;
    ctx.fillStyle = '#0f2537';
    ctx.fillRect(imgX, imgY, imgW, imgH);

    if (card.img && card.img.complete && card.img.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(imgX, imgY, imgW, imgH);
      ctx.clip();

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      var ratio = Math.max(imgW / card.img.naturalWidth, imgH / card.img.naturalHeight);
      var drawW = card.img.naturalWidth * ratio;
      var drawH = card.img.naturalHeight * ratio;
      var drawX = imgX + (imgW - drawW) / 2;
      var drawY = imgY + (imgH - drawH) / 2;
      ctx.drawImage(card.img, drawX, drawY, drawW, drawH);
      ctx.restore();
    }

    ctx.restore();
  };

  FallingPhotos.prototype._roundRect = function (ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  NoelApp.FallingPhotos = FallingPhotos;
})(window);
