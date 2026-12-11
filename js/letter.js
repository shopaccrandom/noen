(function (global) {
  'use strict';

  var NoelApp = (global.NoelApp = global.NoelApp || {});

  var FALLBACK_WISH =
    'Chúc bạn một mùa Giáng Sinh an lành, ấm áp và tràn ngập yêu thương!\n\n' +
    'Mong rằng ánh sáng lấp lánh của cây thông đêm nay sẽ mang đến cho bạn thật nhiều niềm vui, bình yên và những kỷ niệm đẹp bên người thân yêu. Merry Christmas! ✨🎄';

  // Note frequencies in Hz
  var NOTES = {
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00,
    REST: 0
  };

  // [note, durationInBeats] — Jingle Bells + We Wish You a Merry Christmas
  var MELODY = [
    // Jingle Bells chorus
    ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
    ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
    ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
    ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],
    ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
    ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
    ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
    ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 3], ['REST', 1],
    // We Wish You a Merry Christmas
    ['G4', 1], ['C5', 1], ['C5', 0.5], ['D5', 0.5], ['C5', 0.5], ['B4', 0.5],
    ['A4', 1], ['A4', 1], ['A4', 1],
    ['D5', 1], ['D5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5],
    ['B4', 1], ['G4', 1], ['G4', 1],
    ['E5', 1], ['E5', 0.5], ['F5', 0.5], ['E5', 0.5], ['D5', 0.5],
    ['C5', 1], ['A4', 1], ['G4', 0.5], ['G4', 0.5],
    ['A4', 1], ['D5', 1], ['B4', 1], ['C5', 3], ['REST', 2]
  ];

  function getWishStorageKey() {
    if (NoelApp.Config && NoelApp.Config.storageKeys) {
      return NoelApp.Config.storageKeys.wish || NoelApp.Config.storageKeys.customWish || 'noel_custom_wish';
    }
    return 'noel_custom_wish';
  }

  function getDefaultWish() {
    if (NoelApp.Config) {
      return NoelApp.Config.defaultWish || NoelApp.Config.defaultMessage || FALLBACK_WISH;
    }
    return FALLBACK_WISH;
  }

  function LetterManager(options) {
    var opts = options || {};
    this.modal = opts.modal || document.getElementById('letter-modal');
    this.textEl = opts.textEl || document.getElementById('letter-text');
    this.cursorEl = this.modal ? this.modal.querySelector('.typewriter-cursor') : null;
    this.musicBtn = opts.musicBtn || document.getElementById('music-btn');

    this.typeTimer = null;
    this.isOpen = false;

    // Web Audio API state
    this.audioCtx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.noteTimer = null;
    this.melodyIndex = 0;
    this.beatMs = 340;
  }

  LetterManager.prototype.getWish = function () {
    try {
      var saved = global.localStorage ? global.localStorage.getItem(getWishStorageKey()) : null;
      if (saved && saved.trim().length > 0) {
        return saved;
      }
    } catch (e) {
      // ignore storage errors
    }
    return getDefaultWish();
  };

  LetterManager.prototype.setWish = function (text) {
    var clean = typeof text === 'string' ? text.trim() : '';
    try {
      if (global.localStorage) {
        if (clean) {
          global.localStorage.setItem(getWishStorageKey(), clean);
        } else {
          global.localStorage.removeItem(getWishStorageKey());
        }
      }
    } catch (e) {
      // ignore storage errors
    }
    if (this.isOpen && this.textEl) {
      this._startTypewriter(this.getWish());
    }
  };

  LetterManager.prototype.open = function () {
    if (!this.modal) return;
    this.isOpen = true;
    this.modal.classList.add('is-open');
    this.modal.setAttribute('aria-hidden', 'false');
    this._startTypewriter(this.getWish());

    // Auto-start gentle music on user interaction if not already playing
    if (!this.isPlaying) {
      this.startMusic();
    }
  };

  LetterManager.prototype.close = function () {
    if (!this.modal) return;
    this.isOpen = false;
    this.modal.classList.remove('is-open');
    this.modal.setAttribute('aria-hidden', 'true');
    this._stopTypewriter();
  };

  LetterManager.prototype._stopTypewriter = function () {
    if (this.typeTimer) {
      global.clearTimeout(this.typeTimer);
      this.typeTimer = null;
    }
  };

  LetterManager.prototype._startTypewriter = function (fullText) {
    this._stopTypewriter();
    if (!this.textEl) return;

    this.textEl.textContent = '';
    if (this.cursorEl) {
      this.cursorEl.classList.remove('is-done');
    }

    var self = this;
    var idx = 0;

    function tick() {
      if (!self.isOpen) return;
      if (idx <= fullText.length) {
        self.textEl.textContent = fullText.slice(0, idx);
        var ch = fullText.charAt(idx - 1);
        idx += 1;
        var delay = 26;
        if (ch === '\n') delay = 140;
        else if (ch === '.' || ch === '!' || ch === '?') delay = 110;
        else if (ch === ',') delay = 65;
        self.typeTimer = global.setTimeout(tick, delay);
      } else if (self.cursorEl) {
        self.cursorEl.classList.add('is-done');
      }
    }

    // Slight delay so envelope flap opens first
    this.typeTimer = global.setTimeout(tick, 320);
  };

  LetterManager.prototype._ensureAudio = function () {
    if (this.audioCtx) {
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      return true;
    }
    var AudioContext = global.AudioContext || global.webkitAudioContext;
    if (!AudioContext) return false;

    this.audioCtx = new AudioContext();
    this.masterGain = this.audioCtx.createGain();
    this.masterGain.gain.value = 0.22;
    this.masterGain.connect(this.audioCtx.destination);
    return true;
  };

  LetterManager.prototype._playChime = function (freq, durationSec) {
    if (!this.audioCtx || !this.masterGain || !freq) return;

    var now = this.audioCtx.currentTime;
    var osc1 = this.audioCtx.createOscillator();
    var osc2 = this.audioCtx.createOscillator();
    var noteGain = this.audioCtx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    // Soft celesta overtone
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    var overtoneGain = this.audioCtx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, now);

    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.exponentialRampToValueAtTime(0.55, now + 0.02);
    noteGain.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(0.25, durationSec * 1.15));

    osc1.connect(noteGain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(noteGain);
    noteGain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    var stopAt = now + Math.max(0.3, durationSec * 1.25);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
  };

  LetterManager.prototype._scheduleNextNote = function () {
    if (!this.isPlaying) return;

    var entry = MELODY[this.melodyIndex];
    var noteName = entry[0];
    var beats = entry[1];
    var durationMs = beats * this.beatMs;

    if (noteName !== 'REST' && NOTES[noteName]) {
      this._playChime(NOTES[noteName], durationMs / 1000);
    }

    this.melodyIndex = (this.melodyIndex + 1) % MELODY.length;
    var self = this;
    this.noteTimer = global.setTimeout(function () {
      self._scheduleNextNote();
    }, durationMs);
  };

  LetterManager.prototype.startMusic = function () {
    if (!this._ensureAudio()) return false;
    if (this.isPlaying) return true;

    this.isPlaying = true;
    this._updateMusicButton();
    this._scheduleNextNote();
    return true;
  };

  LetterManager.prototype.stopMusic = function () {
    this.isPlaying = false;
    if (this.noteTimer) {
      global.clearTimeout(this.noteTimer);
      this.noteTimer = null;
    }
    this._updateMusicButton();
  };

  LetterManager.prototype.toggleMusic = function () {
    if (this.isPlaying) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
    return this.isPlaying;
  };

  LetterManager.prototype._updateMusicButton = function () {
    if (!this.musicBtn) return;
    if (this.isPlaying) {
      this.musicBtn.classList.add('is-playing');
    } else {
      this.musicBtn.classList.remove('is-playing');
    }
  };

  NoelApp.LetterManager = LetterManager;
})(window);
