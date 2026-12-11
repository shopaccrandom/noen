(function (global) {
  'use strict';

  var NoelApp = (global.NoelApp = global.NoelApp || {});

  var DEFAULT_SETTINGS = {
    showPhotos: true,
    showButterflies: true,
    showSnow: true
  };

  function getKeys() {
    var cfg = NoelApp.Config && NoelApp.Config.storageKeys ? NoelApp.Config.storageKeys : {};
    return {
      photos: cfg.photos || cfg.customPhotos || 'noel_custom_photos',
      wish: cfg.wish || cfg.customWish || 'noel_custom_wish',
      settings: cfg.settings || 'noel_settings'
    };
  }

  function SettingsManager(options) {
    var opts = options || {};
    this.photos = opts.photos || null;
    this.letter = opts.letter || null;
    this.onSettingsChange = typeof opts.onSettingsChange === 'function' ? opts.onSettingsChange : function () {};

    this.modal = document.getElementById('settings-modal');
    this.togglePhotos = document.getElementById('toggle-photos');
    this.toggleButterflies = document.getElementById('toggle-butterflies');
    this.toggleSnow = document.getElementById('toggle-snow');

    this.wishInput = document.getElementById('wish-input');
    this.saveWishBtn = document.getElementById('save-wish-btn');
    this.resetWishBtn = document.getElementById('reset-wish-btn');

    this.fileInput = document.getElementById('photo-file-input');
    this.urlInput = document.getElementById('photo-url-input');
    this.captionInput = document.getElementById('photo-caption-input');
    this.addUrlBtn = document.getElementById('add-url-photo-btn');
    this.resetPhotosBtn = document.getElementById('reset-photos-btn');
    this.thumbnailsEl = document.getElementById('photo-thumbnails');
    this.photoCountEl = document.getElementById('photo-count');
    this.statusEl = document.getElementById('settings-status');

    this.settings = this._loadSettings();
    this._bindEvents();
    this._syncUI();
    this.onSettingsChange(this.getSettings());
  }

  SettingsManager.prototype.getSettings = function () {
    return {
      showPhotos: this.settings.showPhotos,
      showButterflies: this.settings.showButterflies,
      showSnow: this.settings.showSnow
    };
  };

  SettingsManager.prototype._loadSettings = function () {
    var keys = getKeys();
    try {
      var raw = global.localStorage ? global.localStorage.getItem(keys.settings) : null;
      if (raw) {
        var parsed = JSON.parse(raw);
        return {
          showPhotos: parsed.showPhotos !== undefined ? Boolean(parsed.showPhotos) : true,
          showButterflies: parsed.showButterflies !== undefined ? Boolean(parsed.showButterflies) : true,
          showSnow: parsed.showSnow !== undefined ? Boolean(parsed.showSnow) : true
        };
      }
    } catch (e) {
      // ignore
    }
    return {
      showPhotos: DEFAULT_SETTINGS.showPhotos,
      showButterflies: DEFAULT_SETTINGS.showButterflies,
      showSnow: DEFAULT_SETTINGS.showSnow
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
      if (raw) {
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
    if (custom && custom.length > 0) return custom;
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

  SettingsManager.prototype._syncUI = function () {
    if (this.togglePhotos) this.togglePhotos.checked = this.settings.showPhotos;
    if (this.toggleButterflies) this.toggleButterflies.checked = this.settings.showButterflies;
    if (this.toggleSnow) this.toggleSnow.checked = this.settings.showSnow;
    if (this.wishInput && this.letter) {
      this.wishInput.value = this.letter.getWish();
    }
    this._renderThumbnails();
  };

  SettingsManager.prototype.open = function () {
    if (!this.modal) return;
    this._syncUI();
    this._setStatus('');
    this.modal.classList.add('is-open');
    this.modal.setAttribute('aria-hidden', 'false');
  };

  SettingsManager.prototype.close = function () {
    if (!this.modal) return;
    this.modal.classList.remove('is-open');
    this.modal.setAttribute('aria-hidden', 'true');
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
        var caption = self.captionInput ? (self.captionInput.value || '').trim() : '';
        var current = self._getActivePhotos();
        // If user was on defaults, start custom list with defaults or just append
        current.push({
          src: url,
          caption: caption || 'Kỷ niệm Giáng Sinh'
        });
        if (self._saveCustomPhotos(current)) {
          self.urlInput.value = '';
          if (self.captionInput) self.captionInput.value = '';
          self._setStatus('Đã thêm ảnh từ URL!');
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
          var maxSide = 480;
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
          ctx.drawImage(img, 0, 0, w, h);
          var dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          resolve({
            src: dataUrl,
            caption: file.name ? file.name.replace(/\.[^/.]+$/, '') : 'Kỷ niệm'
          });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  SettingsManager.prototype._handleFileUploads = function (fileList) {
    var self = this;
    var files = Array.prototype.slice.call(fileList);
    this._setStatus('Đang nén và thêm ' + files.length + ' ảnh...');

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
      // If no custom photos yet, replace defaults with uploaded ones so user sees their own photos immediately
      var nextList = custom && custom.length > 0 ? custom.concat(valid) : valid;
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
      var caption = typeof item === 'object' && item ? (item.caption || '') : '';

      var card = document.createElement('div');
      card.className = 'thumb-card';

      var img = document.createElement('img');
      img.src = src;
      img.alt = caption || 'Photo ' + (idx + 1);
      card.appendChild(img);

      var cap = document.createElement('div');
      cap.className = 'thumb-caption';
      cap.textContent = caption || 'Ảnh #' + (idx + 1);
      card.appendChild(cap);

      var delBtn = document.createElement('button');
      delBtn.className = 'thumb-delete';
      delBtn.type = 'button';
      delBtn.title = 'Xóa ảnh';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', function () {
        var next = list.slice();
        next.splice(idx, 1);
        if (next.length === 0) {
          // Removing last photo restores defaults cleanly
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
          self._setStatus('Đã xóa hết ảnh tùy chỉnh — hiển thị ảnh mẫu.');
        } else {
          self._saveCustomPhotos(next);
          self._setStatus('Đã xóa ảnh.');
        }
      });
      card.appendChild(delBtn);

      self.thumbnailsEl.appendChild(card);
    });
  };

  NoelApp.SettingsManager = SettingsManager;
})(window);
