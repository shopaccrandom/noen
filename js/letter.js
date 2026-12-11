(function (global) {
  'use strict';

  var NoelApp = (global.NoelApp = global.NoelApp || {});

  var FALLBACK_WISH =
    'Chúc bạn một mùa Giáng Sinh an lành, ấm áp và tràn ngập yêu thương!\n\n' +
    'Mong rằng ánh sáng lấp lánh của cây thông đêm nay sẽ mang đến cho bạn thật nhiều niềm vui, bình yên và những kỷ niệm đẹp bên người thân yêu. Merry Christmas! ✨🎄';

  var AUDIO_DB_NAME = 'noel_audio_db';
  var AUDIO_STORE_NAME = 'tracks';
  var AUDIO_RECORD_KEY = 'custom_mp3';

  function getWishStorageKey() {
    if (NoelApp.Config && NoelApp.Config.storageKeys) {
      return NoelApp.Config.storageKeys.wish || NoelApp.Config.storageKeys.customWish || 'noel_custom_wish';
    }
    return 'noel_custom_wish';
  }

  function getMusicUrlKey() {
    if (NoelApp.Config && NoelApp.Config.storageKeys) {
      return NoelApp.Config.storageKeys.musicUrl || 'noel_custom_music_url';
    }
    return 'noel_custom_music_url';
  }

  function getMusicNameKey() {
    if (NoelApp.Config && NoelApp.Config.storageKeys) {
      return NoelApp.Config.storageKeys.musicName || 'noel_custom_music_name';
    }
    return 'noel_custom_music_name';
  }

  function getDefaultMusicSrc() {
    if (NoelApp.Config && NoelApp.Config.defaultMusic) {
      return NoelApp.Config.defaultMusic;
    }
    return 'nhac.mp3';
  }

  function getDefaultWish() {
    if (NoelApp.Config) {
      return NoelApp.Config.defaultWish || NoelApp.Config.defaultMessage || FALLBACK_WISH;
    }
    return FALLBACK_WISH;
  }

  // IndexedDB helpers for storing uploaded MP3 files without hitting localStorage 5MB limit
  function openAudioDB() {
    return new Promise(function (resolve, reject) {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB không khả dụng'));
        return;
      }
      var req = global.indexedDB.open(AUDIO_DB_NAME, 1);
      req.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains(AUDIO_STORE_NAME)) {
          db.createObjectStore(AUDIO_STORE_NAME);
        }
      };
      req.onsuccess = function (e) {
        resolve(e.target.result);
      };
      req.onerror = function () {
        reject(req.error || new Error('Không mở được IndexedDB'));
      };
    });
  }

  function saveAudioBlobToDB(blob, name) {
    return openAudioDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(AUDIO_STORE_NAME, 'readwrite');
        var store = tx.objectStore(AUDIO_STORE_NAME);
        store.put({ blob: blob, name: name || 'Nhạc tải lên.mp3' }, AUDIO_RECORD_KEY);
        tx.oncomplete = function () {
          db.close();
          resolve(true);
        };
        tx.onerror = function () {
          db.close();
          reject(tx.error || new Error('Lỗi lưu file nhạc'));
        };
      });
    });
  }

  function loadAudioBlobFromDB() {
    return openAudioDB().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(AUDIO_STORE_NAME, 'readonly');
        var store = tx.objectStore(AUDIO_STORE_NAME);
        var req = store.get(AUDIO_RECORD_KEY);
        req.onsuccess = function () {
          db.close();
          resolve(req.result || null);
        };
        req.onerror = function () {
          db.close();
          resolve(null);
        };
      });
    }).catch(function () {
      return null;
    });
  }

  function clearAudioBlobFromDB() {
    return openAudioDB().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(AUDIO_STORE_NAME, 'readwrite');
        var store = tx.objectStore(AUDIO_STORE_NAME);
        store.delete(AUDIO_RECORD_KEY);
        tx.oncomplete = function () {
          db.close();
          resolve(true);
        };
        tx.onerror = function () {
          db.close();
          resolve(false);
        };
      });
    }).catch(function () {
      return false;
    });
  }

  function LetterManager(options) {
    var opts = options || {};
    this.modal = opts.modal || document.getElementById('letter-modal');
    this.textEl = opts.textEl || document.getElementById('letter-text');
    this.cursorEl = this.modal ? this.modal.querySelector('.typewriter-cursor') : null;
    this.musicBtn = opts.musicBtn || document.getElementById('music-btn');

    this.typeTimer = null;
    this.isOpen = false;

    // HTML5 Audio state (default: nhac.mp3, auto-play & locked ON)
    this.audio = new global.Audio();
    this.audio.loop = true;
    this.audio.preload = 'auto';
    this.audio.volume = 0.85;
    this.isPlaying = false;
    this.currentObjectUrl = null;
    this.currentMusicName = getDefaultMusicSrc() + ' (Nhạc gốc)';
    this.currentCustomUrl = '';
    this._gestureBound = false;
    this._readyPromise = null;

    var self = this;
    this.audio.addEventListener('play', function () {
      self.isPlaying = true;
      self._updateMusicButton();
    });
    this.audio.addEventListener('ended', function () {
      // Safety loop fallback
      self.audio.currentTime = 0;
      self.audio.play().catch(function () {});
    });

    this._updateMusicButton();
    this._readyPromise = this.initMusicSource();
  }

  LetterManager.prototype.initMusicSource = function () {
    var self = this;

    // 1. Shared link music URL takes priority in Viewer mode
    if (NoelApp.SharedState && NoelApp.SharedState.musicUrl) {
      this._applySrc(NoelApp.SharedState.musicUrl, 'Nhạc từ link chia sẻ');
      this.startMusic();
      return Promise.resolve();
    }

    // 2. Uploaded MP3 file in IndexedDB
    return loadAudioBlobFromDB().then(function (record) {
      if (record && record.blob) {
        self._revokeObjectUrl();
        self.currentObjectUrl = global.URL.createObjectURL(record.blob);
        self._applySrc(self.currentObjectUrl, record.name || 'Nhạc MP3 đã tải lên');
        self.startMusic();
        return;
      }

      // 3. Saved custom MP3 URL in localStorage
      var savedUrl = '';
      var savedName = '';
      try {
        savedUrl = global.localStorage ? (global.localStorage.getItem(getMusicUrlKey()) || '') : '';
        savedName = global.localStorage ? (global.localStorage.getItem(getMusicNameKey()) || '') : '';
      } catch (e) {
        savedUrl = '';
      }

      if (savedUrl) {
        self.currentCustomUrl = savedUrl;
        self._applySrc(savedUrl, savedName || savedUrl);
      } else {
        self._applySrc(getDefaultMusicSrc(), getDefaultMusicSrc() + ' (Nhạc gốc)');
      }
      self.startMusic();
    });
  };

  LetterManager.prototype._revokeObjectUrl = function () {
    if (this.currentObjectUrl && global.URL && global.URL.revokeObjectURL) {
      try {
        global.URL.revokeObjectURL(this.currentObjectUrl);
      } catch (e) {
        // ignore
      }
      this.currentObjectUrl = null;
    }
  };

  LetterManager.prototype._applySrc = function (src, label) {
    this.currentMusicName = label || getDefaultMusicSrc();
    if (this.audio.src !== src) {
      this.audio.src = src;
      this.audio.load();
    }
  };

  LetterManager.prototype.getMusicInfo = function () {
    return {
      name: this.currentMusicName,
      customUrl: this.currentCustomUrl
    };
  };

  LetterManager.prototype.setCustomMusicFile = function (file) {
    if (!file) return Promise.reject(new Error('Không có tệp nhạc'));
    var self = this;
    return saveAudioBlobToDB(file, file.name).then(function () {
      try {
        if (global.localStorage) {
          global.localStorage.removeItem(getMusicUrlKey());
          global.localStorage.removeItem(getMusicNameKey());
        }
      } catch (e) {
        // ignore
      }
      self.currentCustomUrl = '';
      self._revokeObjectUrl();
      self.currentObjectUrl = global.URL.createObjectURL(file);
      self._applySrc(self.currentObjectUrl, file.name);
      self.startMusic(true);
      return file.name;
    });
  };

  LetterManager.prototype.setCustomMusicUrl = function (url) {
    var clean = typeof url === 'string' ? url.trim() : '';
    if (!clean) return Promise.reject(new Error('URL nhạc không hợp lệ'));
    var self = this;
    return clearAudioBlobFromDB().then(function () {
      self._revokeObjectUrl();
      self.currentCustomUrl = clean;
      try {
        if (global.localStorage) {
          global.localStorage.setItem(getMusicUrlKey(), clean);
          global.localStorage.setItem(getMusicNameKey(), clean);
        }
      } catch (e) {
        // ignore
      }
      self._applySrc(clean, clean);
      self.startMusic(true);
      return clean;
    });
  };

  LetterManager.prototype.resetMusic = function () {
    var self = this;
    return clearAudioBlobFromDB().then(function () {
      self._revokeObjectUrl();
      self.currentCustomUrl = '';
      try {
        if (global.localStorage) {
          global.localStorage.removeItem(getMusicUrlKey());
          global.localStorage.removeItem(getMusicNameKey());
        }
      } catch (e) {
        // ignore
      }
      self._applySrc(getDefaultMusicSrc(), getDefaultMusicSrc() + ' (Nhạc gốc)');
      self.startMusic(true);
      return self.currentMusicName;
    });
  };

  LetterManager.prototype._bindAutoplayUnlock = function () {
    if (this._gestureBound) return;
    this._gestureBound = true;
    var self = this;

    function unlock() {
      if (!self.audio) return;
      var p = self.audio.play();
      if (p && typeof p.then === 'function') {
        p.then(function () {
          self.isPlaying = true;
          self._updateMusicButton();
          cleanup();
        }).catch(function () {
          // keep waiting for next user gesture
        });
      } else {
        self.isPlaying = true;
        self._updateMusicButton();
        cleanup();
      }
    }

    function cleanup() {
      global.removeEventListener('pointerdown', unlock, true);
      global.removeEventListener('touchstart', unlock, true);
      global.removeEventListener('keydown', unlock, true);
      global.removeEventListener('click', unlock, true);
      self._gestureBound = false;
    }

    global.addEventListener('pointerdown', unlock, true);
    global.addEventListener('touchstart', unlock, true);
    global.addEventListener('keydown', unlock, true);
    global.addEventListener('click', unlock, true);
  };

  LetterManager.prototype.startMusic = function (forceRestart) {
    if (!this.audio) return false;
    if (forceRestart) {
      try {
        this.audio.currentTime = 0;
      } catch (e) {
        // ignore
      }
    }
    this.audio.muted = false;
    var self = this;
    try {
      var playPromise = this.audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise.then(function () {
          self.isPlaying = true;
          self._updateMusicButton();
        }).catch(function () {
          // Browser blocked unmuted autoplay before first gesture — auto-resume on first interaction
          self._bindAutoplayUnlock();
        });
      } else {
        this.isPlaying = true;
        this._updateMusicButton();
      }
    } catch (e) {
      this._bindAutoplayUnlock();
    }
    return true;
  };

  // Locked ON: music cannot be turned off
  LetterManager.prototype.stopMusic = function () {
    return this.startMusic(false);
  };

  LetterManager.prototype.toggleMusic = function () {
    this.startMusic(false);
    return true;
  };

  LetterManager.prototype._updateMusicButton = function () {
    if (!this.musicBtn) return;
    // Always show speaker ON state
    this.musicBtn.classList.add('is-playing');
  };

  LetterManager.prototype.getWish = function () {
    if (NoelApp.SharedState && typeof NoelApp.SharedState.wish === 'string' && NoelApp.SharedState.wish.trim().length > 0) {
      return NoelApp.SharedState.wish;
    }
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
    this.startMusic(false);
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

    this.typeTimer = global.setTimeout(tick, 320);
  };

  NoelApp.LetterManager = LetterManager;
})(window);
