(function (global) {
  'use strict';

  var NoelApp = (global.NoelApp = global.NoelApp || {});

  var DEFAULT_SETTINGS = {
    showPhotos: true,
    showButterflies: true,
    showSnow: true,
    photoScale: 1.0
  };

  function getKeys() {
    var cfg = NoelApp.Config && NoelApp.Config.storageKeys ? NoelApp.Config.storageKeys : {};
    return {
      photos: cfg.photos || cfg.customPhotos || 'noel_custom_photos',
      wish: cfg.wish || cfg.customWish || 'noel_custom_wish',
      settings: cfg.settings || 'noel_settings'
    };
  }

  function clampPhotoScale(val) {
    var n = Number(val);
    if (!isFinite(n) || n <= 0) return 1.0;
    return Math.max(0.6, Math.min(1.6, n));
  }

  function SettingsManager(options) {
    var opts = options || {};
    this.photos = opts.photos || null;
    this.letter = opts.letter || null;
    this.onSettingsChange = typeof opts.onSettingsChange === 'function' ? opts.onSettingsChange : function () {};
    this.onLogout = typeof opts.onLogout === 'function' ? opts.onLogout : function () {};

    this.modal = document.getElementById('settings-modal');
    this.togglePhotos = document.getElementById('toggle-photos');
    this.toggleButterflies = document.getElementById('toggle-butterflies');
    this.toggleSnow = document.getElementById('toggle-snow');
    this.photoSizeSlider = document.getElementById('photo-size-slider');
    this.photoSizeValue = document.getElementById('photo-size-value');

    this.wishInput = document.getElementById('wish-input');
    this.saveWishBtn = document.getElementById('save-wish-btn');
    this.resetWishBtn = document.getElementById('reset-wish-btn');

    this.fileInput = document.getElementById('photo-file-input');
    this.urlInput = document.getElementById('photo-url-input');
    this.addUrlBtn = document.getElementById('add-url-photo-btn');
    this.clearPhotosBtn = document.getElementById('clear-photos-btn');
    this.resetPhotosBtn = document.getElementById('reset-photos-btn');
    this.thumbnailsEl = document.getElementById('photo-thumbnails');
    this.photoCountEl = document.getElementById('photo-count');
    this.statusEl = document.getElementById('settings-status');

    this.copyShareBtn = document.getElementById('copy-share-btn');
    this.copyMakerBtn = document.getElementById('copy-maker-btn');
    this.logoutMakerBtn = document.getElementById('logout-maker-btn');
    this.shareLinkOutput = document.getElementById('share-link-output');
    this.shareStatusEl = document.getElementById('share-status');

    this.musicFileInput = document.getElementById('music-file-input');
    this.musicUrlInput = document.getElementById('music-url-input');
    this.addMusicUrlBtn = document.getElementById('add-music-url-btn');
    this.resetMusicBtn = document.getElementById('reset-music-btn');
    this.currentMusicNameEl = document.getElementById('current-music-name');
    this.musicStatusEl = document.getElementById('music-status');

    this.settings = this._loadSettings();
    this._bindEvents();
    this._syncUI();
    this.onSettingsChange(this.getSettings());
  }

  SettingsManager.prototype.getSettings = function () {
    return {
      showPhotos: this.settings.showPhotos,
      showButterflies: this.settings.showButterflies,
      showSnow: this.settings.showSnow,
      photoScale: this.settings.photoScale
    };
  };

  SettingsManager.prototype._loadSettings = function () {
    if (NoelApp.SharedState && NoelApp.SharedState.settings) {
      var s = NoelApp.SharedState.settings;
      return {
        showPhotos: s.showPhotos !== undefined ? Boolean(s.showPhotos) : true,
        showButterflies: s.showButterflies !== undefined ? Boolean(s.showButterflies) : true,
        showSnow: s.showSnow !== undefined ? Boolean(s.showSnow) : true,
        photoScale: clampPhotoScale(s.photoScale)
      };
    }

    var keys = getKeys();
    try {
      var raw = global.localStorage ? global.localStorage.getItem(keys.settings) : null;
      if (raw) {
        var parsed = JSON.parse(raw);
        return {
          showPhotos: parsed.showPhotos !== undefined ? Boolean(parsed.showPhotos) : true,
          showButterflies: parsed.showButterflies !== undefined ? Boolean(parsed.showButterflies) : true,
          showSnow: parsed.showSnow !== undefined ? Boolean(parsed.showSnow) : true,
          photoScale: clampPhotoScale(parsed.photoScale)
        };
      }
    } catch (e) {
      // ignore
    }
    return {
      showPhotos: DEFAULT_SETTINGS.showPhotos,
      showButterflies: DEFAULT_SETTINGS.showButterflies,
      showSnow: DEFAULT_SETTINGS.showSnow,
      photoScale: DEFAULT_SETTINGS.photoScale
    };
  };

  SettingsManager.prototype._saveSettings = function () {
    var keys = getKeys();
    try {
      if (global.localStorage) {
        global.localStorage.setItem(keys.settings, JSON.stringify(this.settings));
      }
    } catch (e) {
      // ignore
    }
    this.onSettingsChange(this.getSettings());
  };

  SettingsManager.prototype._getCustomPhotos = function () {
    var keys = getKeys();
    try {
      var raw = global.localStorage ? global.localStorage.getItem(keys.photos) : null;
      if (raw !== null) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      // ignore
    }
    return null;
  };

  SettingsManager.prototype._getActivePhotos = function () {
    var custom = this._getCustomPhotos();
    // Respect explicit empty array [] so user can delete all photos
    if (custom !== null) return custom;
    var defaults = NoelApp.Config && Array.isArray(NoelApp.Config.defaultPhotos)
      ? NoelApp.Config.defaultPhotos
      : [];
    return defaults.slice();
  };

  SettingsManager.prototype._saveCustomPhotos = function (list) {
    var keys = getKeys();
    try {
      if (global.localStorage) {
        global.localStorage.setItem(keys.photos, JSON.stringify(list));
      }
      if (this.photos && typeof this.photos.reloadPhotos === 'function') {
        this.photos.reloadPhotos();
      }
      this._renderThumbnails();
      return true;
    } catch (e) {
      this._setStatus('Bộ nhớ trình duyệt đã đầy — hãy xóa bớt ảnh cũ.', true);
      return false;
    }
  };

  SettingsManager.prototype._setStatus = function (msg, isError) {
    if (!this.statusEl) return;
    this.statusEl.textContent = msg || '';
    this.statusEl.style.color = isError ? '#f87171' : '#fde047';
  };

  SettingsManager.prototype._setShareStatus = function (msg, isWarning) {
    if (!this.shareStatusEl) return;
    this.shareStatusEl.textContent = msg || '';
    this.shareStatusEl.style.color = isWarning ? '#fbbf24' : '#5eead4';
  };

  SettingsManager.prototype._setMusicStatus = function (msg, isError) {
    if (!this.musicStatusEl) return;
    this.musicStatusEl.textContent = msg || '';
    this.musicStatusEl.style.color = isError ? '#f87171' : '#fde047';
  };

  SettingsManager.prototype._syncUI = function () {
    if (this.togglePhotos) this.togglePhotos.checked = this.settings.showPhotos;
    if (this.toggleButterflies) this.toggleButterflies.checked = this.settings.showButterflies;
    if (this.toggleSnow) this.toggleSnow.checked = this.settings.showSnow;
    if (this.photoSizeSlider) this.photoSizeSlider.value = String(this.settings.photoScale);
    if (this.photoSizeValue) this.photoSizeValue.textContent = Math.round(this.settings.photoScale * 100) + '%';
    if (this.wishInput && this.letter) {
      this.wishInput.value = this.letter.getWish();
    }
    if (this.currentMusicNameEl && this.letter && typeof this.letter.getMusicInfo === 'function') {
      var info = this.letter.getMusicInfo();
      this.currentMusicNameEl.textContent = info.name || 'nhac.mp3 (Nhạc gốc)';
    }
    this._renderThumbnails();
  };

  SettingsManager.prototype.open = function () {
    if (!this.modal) return;
    this._syncUI();
    this._setStatus('');
    this._setShareStatus('');
    this._setMusicStatus('');
    this.modal.classList.add('is-open');
    this.modal.setAttribute('aria-hidden', 'false');
  };

  SettingsManager.prototype.close = function () {
    if (!this.modal) return;
    this.modal.classList.remove('is-open');
    this.modal.setAttribute('aria-hidden', 'true');
  };

  SettingsManager.prototype.generateAndCopyShareLink = function () {
    if (!NoelApp.ShareManager) return null;
    var customPhotos = this._getCustomPhotos();
    var sharePhotos = null;
    if (Array.isArray(customPhotos)) {
      sharePhotos = customPhotos.map(function (p) {
        return {
          src: typeof p === 'string' ? p : (p.src || p.url || '')
        };
      });
    }

    var wish = this.letter ? this.letter.getWish() : '';
    var musicInfo = this.letter && typeof this.letter.getMusicInfo === 'function' ? this.letter.getMusicInfo() : {};
    var result = NoelApp.ShareManager.buildShareUrl({
      wish: wish,
      settings: this.getSettings(),
      photos: sharePhotos || [],
      musicUrl: musicInfo.customUrl || ''
    });

    if (this.shareLinkOutput) {
      this.shareLinkOutput.value = result.url;
    }

    var self = this;
    NoelApp.ShareManager.copyText(result.url).then(function (copied) {
      if (result.tooLong) {
        self._setShareStatus(
          (copied ? 'Đã sao chép link! ' : '') +
          'Lưu ý: link hơi dài (' + result.length + ' ký tự) do có ảnh tải từ máy; nếu gửi qua chat bị cắt, hãy dùng URL ảnh (https://...).',
          true
        );
      } else {
        self._setShareStatus(
          copied ? 'Đã tạo và sao chép link xem cây thành công!' : 'Đã tạo link xem cây — hãy sao chép ở ô bên trên.',
          false
        );
      }
    });

    return result;
  };

  SettingsManager.prototype._bindEvents = function () {
    var self = this;

    if (this.togglePhotos) {
      this.togglePhotos.addEventListener('change', function () {
        self.settings.showPhotos = self.togglePhotos.checked;
        self._saveSettings();
      });
    }

    if (this.toggleButterflies) {
      this.toggleButterflies.addEventListener('change', function () {
        self.settings.showButterflies = self.toggleButterflies.checked;
        self._saveSettings();
      });
    }

    if (this.toggleSnow) {
      this.toggleSnow.addEventListener('change', function () {
        self.settings.showSnow = self.toggleSnow.checked;
        self._saveSettings();
      });
    }

    if (this.photoSizeSlider) {
      this.photoSizeSlider.addEventListener('input', function () {
        var scale = clampPhotoScale(self.photoSizeSlider.value);
        self.settings.photoScale = scale;
        if (self.photoSizeValue) {
          self.photoSizeValue.textContent = Math.round(scale * 100) + '%';
        }
        self._saveSettings();
      });
    }

    if (this.saveWishBtn && this.wishInput && this.letter) {
      this.saveWishBtn.addEventListener('click', function () {
        self.letter.setWish(self.wishInput.value);
        self._setStatus('Đã lưu lời chúc!');
      });
    }

    if (this.resetWishBtn && this.wishInput && this.letter) {
      this.resetWishBtn.addEventListener('click', function () {
        self.letter.setWish('');
        self.wishInput.value = self.letter.getWish();
        self._setStatus('Đã khôi phục lời chúc mặc định.');
      });
    }

    if (this.fileInput) {
      this.fileInput.addEventListener('change', function (e) {
        var files = e.target.files;
        if (files && files.length > 0) {
          self._handleFileUploads(files);
        }
        self.fileInput.value = '';
      });
    }

    if (this.addUrlBtn && this.urlInput) {
      this.addUrlBtn.addEventListener('click', function () {
        var url = (self.urlInput.value || '').trim();
        if (!url) {
          self._setStatus('Vui lòng nhập URL ảnh hợp lệ.', true);
          return;
        }
        var current = self._getActivePhotos();
        current.push({ src: url });
        if (self._saveCustomPhotos(current)) {
          self.urlInput.value = '';
          self._setStatus('Đã thêm ảnh từ URL!');
        }
      });
    }

    if (this.clearPhotosBtn) {
      this.clearPhotosBtn.addEventListener('click', function () {
        if (self._saveCustomPhotos([])) {
          self._setStatus('Đã xóa toàn bộ ảnh!');
        }
      });
    }

    if (this.resetPhotosBtn) {
      this.resetPhotosBtn.addEventListener('click', function () {
        var keys = getKeys();
        try {
          if (global.localStorage) {
            global.localStorage.removeItem(keys.photos);
          }
        } catch (e) {
          // ignore
        }
        if (self.photos && typeof self.photos.reloadPhotos === 'function') {
          self.photos.reloadPhotos();
        }
        self._renderThumbnails();
        self._setStatus('Đã khôi phục bộ ảnh mẫu.');
      });
    }

    if (this.copyShareBtn) {
      this.copyShareBtn.addEventListener('click', function () {
        self.generateAndCopyShareLink();
      });
    }

    if (this.copyMakerBtn && NoelApp.ShareManager) {
      this.copyMakerBtn.addEventListener('click', function () {
        var makerUrl = NoelApp.ShareManager.getMakerUrl();
        if (self.shareLinkOutput) {
          self.shareLinkOutput.value = makerUrl;
        }
        NoelApp.ShareManager.copyText(makerUrl).then(function (copied) {
          self._setShareStatus(
            copied ? 'Đã sao chép link đăng nhập Maker!' : 'Link Maker đã hiển thị ở ô bên trên.',
            false
          );
        });
      });
    }

    if (this.logoutMakerBtn) {
      this.logoutMakerBtn.addEventListener('click', function () {
        if (NoelApp.ShareManager) {
          NoelApp.ShareManager.logoutMaker();
        }
        self.close();
        self.onLogout();
      });
    }

    if (this.musicFileInput && this.letter) {
      this.musicFileInput.addEventListener('change', function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        self._setMusicStatus('Đang tải và phát ' + file.name + '...');
        self.letter.setCustomMusicFile(file).then(function (name) {
          if (self.currentMusicNameEl) self.currentMusicNameEl.textContent = name;
          self._setMusicStatus('Đã đổi nhạc nền thành "' + name + '" (lưu trên trình duyệt này).');
        }).catch(function () {
          self._setMusicStatus('Không thể lưu hoặc phát file nhạc này.', true);
        });
        self.musicFileInput.value = '';
      });
    }

    if (this.addMusicUrlBtn && this.musicUrlInput && this.letter) {
      this.addMusicUrlBtn.addEventListener('click', function () {
        var url = (self.musicUrlInput.value || '').trim();
        if (!url) {
          self._setMusicStatus('Vui lòng nhập URL file .mp3 hợp lệ.', true);
          return;
        }
        self.letter.setCustomMusicUrl(url).then(function (savedUrl) {
          self.musicUrlInput.value = '';
          if (self.currentMusicNameEl) self.currentMusicNameEl.textContent = savedUrl;
          self._setMusicStatus('Đã đổi nhạc nền từ URL (sẽ đi kèm khi tạo link chia sẻ)!');
        }).catch(function () {
          self._setMusicStatus('Không thể đổi nhạc từ URL này.', true);
        });
      });
    }

    if (this.resetMusicBtn && this.letter) {
      this.resetMusicBtn.addEventListener('click', function () {
        self.letter.resetMusic().then(function (name) {
          if (self.currentMusicNameEl) self.currentMusicNameEl.textContent = name;
          self._setMusicStatus('Đã khôi phục nhạc gốc (nhac.mp3).');
        });
      });
    }
  };

  SettingsManager.prototype._compressImageFile = function (file) {
    return new Promise(function (resolve, reject) {
      var reader = new global.FileReader();
      reader.onerror = function () {
        reject(new Error('Không thể đọc tệp ảnh'));
      };
      reader.onload = function (ev) {
        var img = new global.Image();
        img.onerror = function () {
          reject(new Error('Tệp không phải ảnh hợp lệ'));
        };
        img.onload = function () {
          var maxSide = 1280;
          var w = img.naturalWidth || img.width;
          var h = img.naturalHeight || img.height;
          if (w > maxSide || h > maxSide) {
            var ratio = Math.min(maxSide / w, maxSide / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, w, h);
          var dataUrl = canvas.toDataURL('image/jpeg', 0.9);
          resolve({ src: dataUrl });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  SettingsManager.prototype._handleFileUploads = function (fileList) {
    var self = this;
    var files = Array.prototype.slice.call(fileList);
    this._setStatus('Đang xử lý độ nét cao cho ' + files.length + ' ảnh...');

    var tasks = files.map(function (f) {
      return self._compressImageFile(f).catch(function () {
        return null;
      });
    });

    Promise.all(tasks).then(function (results) {
      var valid = results.filter(Boolean);
      if (valid.length === 0) {
        self._setStatus('Không có ảnh hợp lệ nào được thêm.', true);
        return;
      }

      var custom = self._getCustomPhotos();
      var nextList = Array.isArray(custom) ? custom.concat(valid) : valid;
      if (self._saveCustomPhotos(nextList)) {
        self._setStatus('Đã thêm ' + valid.length + ' ảnh kỷ niệm!');
      }
    });
  };

  SettingsManager.prototype._renderThumbnails = function () {
    if (!this.thumbnailsEl) return;
    var list = this._getActivePhotos();
    if (this.photoCountEl) {
      this.photoCountEl.textContent = String(list.length);
    }

    this.thumbnailsEl.innerHTML = '';
    var self = this;

    list.forEach(function (item, idx) {
      var src = typeof item === 'string' ? item : (item.src || item.url || '');

      var card = document.createElement('div');
      card.className = 'thumb-card';

      var img = document.createElement('img');
      img.src = src;
      img.alt = 'Ảnh ' + (idx + 1);
      card.appendChild(img);

      var delBtn = document.createElement('button');
      delBtn.className = 'thumb-delete';
      delBtn.type = 'button';
      delBtn.title = 'Xóa ảnh';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', function () {
        var next = list.slice();
        next.splice(idx, 1);
        self._saveCustomPhotos(next);
        self._setStatus(next.length === 0 ? 'Đã xóa hết ảnh.' : 'Đã xóa ảnh.');
      });
      card.appendChild(delBtn);

      self.thumbnailsEl.appendChild(card);
    });
  };

  NoelApp.SettingsManager = SettingsManager;
})(window);
