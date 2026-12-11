(function (global) {
  'use strict';

  var NoelApp = (global.NoelApp = global.NoelApp || {});

  function init() {
    var canvas = document.getElementById('scene-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Parse shared tree payload from URL hash (#tree=...) if present
    var sharedPayload = NoelApp.ShareManager ? NoelApp.ShareManager.getSharedPayloadFromUrl() : null;
    if (sharedPayload) {
      NoelApp.SharedState = sharedPayload;
    }

    var environment = new NoelApp.Environment(canvas);
    var tree = new NoelApp.ChristmasTree();
    var butterflies = new NoelApp.Butterflies();
    var photos = new NoelApp.FallingPhotos();
    var letter = new NoelApp.LetterManager();

    var isMaker = NoelApp.ShareManager ? NoelApp.ShareManager.isMaker() : false;

    var shareBtn = document.getElementById('share-btn');
    var settingsBtn = document.getElementById('settings-btn');
    var loginBtn = document.getElementById('login-btn');
    var toastEl = document.getElementById('toast-msg');
    var toastTimer = null;

    function showToast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg || '';
      toastEl.classList.add('is-visible');
      if (toastTimer) global.clearTimeout(toastTimer);
      toastTimer = global.setTimeout(function () {
        toastEl.classList.remove('is-visible');
      }, 3200);
    }

    function syncMakerUI() {
      if (shareBtn) shareBtn.classList.toggle('is-hidden', !isMaker);
      if (settingsBtn) settingsBtn.classList.toggle('is-hidden', !isMaker);
      if (loginBtn) loginBtn.classList.toggle('is-hidden', isMaker);
    }

    var settings = new NoelApp.SettingsManager({
      photos: photos,
      letter: letter,
      onSettingsChange: function (cfg) {
        if (typeof photos.setEnabled === 'function') {
          photos.setEnabled(cfg.showPhotos);
        }
        if (typeof photos.setPhotoScale === 'function') {
          photos.setPhotoScale(cfg.photoScale);
        }
        if (typeof butterflies.setEnabled === 'function') {
          butterflies.setEnabled(cfg.showButterflies);
        }
        if (typeof environment.setShowSnow === 'function') {
          environment.setShowSnow(cfg.showSnow);
        }
      },
      onLogout: function () {
        isMaker = false;
        syncMakerUI();
        showToast('Đã thoát chế độ Maker.');
      }
    });

    syncMakerUI();

    // Resize handling
    var viewW = global.innerWidth || 1280;
    var viewH = global.innerHeight || 720;

    function handleResize() {
      var dpr = Math.min(global.devicePixelRatio || 1, 2);
      viewW = Math.max(1, global.innerWidth || 1280);
      viewH = Math.max(1, global.innerHeight || 720);

      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
      canvas.style.width = viewW + 'px';
      canvas.style.height = viewH + 'px';

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      environment.resize(viewW, viewH);
      tree.resize(viewW, viewH);
      butterflies.resize(viewW, viewH);
      photos.resize(viewW, viewH);
    }

    handleResize();
    global.addEventListener('resize', handleResize);

    // Photo Lightbox Modal
    var photoModal = document.getElementById('photo-modal');
    var photoModalImg = document.getElementById('photo-modal-img');

    function openPhotoModal(photo) {
      if (!photoModal || !photo) return;
      if (photoModalImg) photoModalImg.src = photo.src || '';
      photoModal.classList.add('is-open');
      photoModal.setAttribute('aria-hidden', 'false');
    }

    function closePhotoModal() {
      if (!photoModal) return;
      photoModal.classList.remove('is-open');
      photoModal.setAttribute('aria-hidden', 'true');
    }

    // Maker Login Modal
    var loginModal = document.getElementById('login-modal');
    var loginForm = document.getElementById('login-form');
    var loginKeyInput = document.getElementById('login-key-input');
    var loginStatus = document.getElementById('login-status');
    var loginClose = document.getElementById('login-close');

    function openLoginModal() {
      if (!loginModal) return;
      if (loginStatus) loginStatus.textContent = '';
      if (loginKeyInput) loginKeyInput.value = '';
      loginModal.classList.add('is-open');
      loginModal.setAttribute('aria-hidden', 'false');
      if (loginKeyInput) {
        global.setTimeout(function () { loginKeyInput.focus(); }, 120);
      }
    }

    function closeLoginModal() {
      if (!loginModal) return;
      loginModal.classList.remove('is-open');
      loginModal.setAttribute('aria-hidden', 'true');
    }

    if (loginForm) {
      loginForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var keyVal = loginKeyInput ? loginKeyInput.value : '';
        if (NoelApp.ShareManager && NoelApp.ShareManager.loginWithKey(keyVal)) {
          isMaker = true;
          NoelApp.SharedState = null;
          photos.reloadPhotos();
          syncMakerUI();
          closeLoginModal();
          showToast('Đã mở khóa chế độ Maker!');
          settings.open();
        } else if (loginStatus) {
          loginStatus.textContent = 'Key không đúng — vui lòng kiểm tra lại.';
          loginStatus.style.color = '#f87171';
        }
      });
    }

    // Top-right & Mail controls
    var mailBtn = document.getElementById('mail-btn');
    var musicBtn = document.getElementById('music-btn');
    var replayBtn = document.getElementById('replay-btn');

    if (mailBtn) {
      mailBtn.addEventListener('click', function () {
        letter.open();
      });
    }

    if (musicBtn) {
      musicBtn.addEventListener('click', function () {
        letter.startMusic(false);
        showToast('Nhạc Giáng Sinh đang bật — không thể tắt 🎵');
      });
    }

    var elapsed = 0;
    if (replayBtn) {
      replayBtn.addEventListener('click', function () {
        elapsed = 0;
        if (typeof tree.resetAnimation === 'function') {
          tree.resetAnimation();
        }
      });
    }

    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        var res = settings.generateAndCopyShareLink();
        if (res && res.tooLong) {
          showToast('Đã sao chép link! Lưu ý: link hơi dài do có ảnh tải từ máy.');
        } else {
          showToast('Đã sao chép link xem cây thông!');
        }
      });
    }

    if (settingsBtn) {
      settingsBtn.addEventListener('click', function () {
        if (!isMaker) {
          openLoginModal();
          return;
        }
        settings.open();
      });
    }

    if (loginBtn) {
      loginBtn.addEventListener('click', openLoginModal);
    }

    // Modal close buttons & backdrops
    var letterClose = document.getElementById('letter-close');
    var photoClose = document.getElementById('photo-close');
    var settingsClose = document.getElementById('settings-close');

    if (letterClose) letterClose.addEventListener('click', function () { letter.close(); });
    if (photoClose) photoClose.addEventListener('click', closePhotoModal);
    if (settingsClose) settingsClose.addEventListener('click', function () { settings.close(); });
    if (loginClose) loginClose.addEventListener('click', closeLoginModal);

    var backdrops = document.querySelectorAll('.modal-backdrop');
    for (var i = 0; i < backdrops.length; i++) {
      backdrops[i].addEventListener('click', function (e) {
        var target = e.currentTarget.getAttribute('data-close');
        if (target === 'letter') letter.close();
        else if (target === 'photo') closePhotoModal();
        else if (target === 'settings') settings.close();
        else if (target === 'login') closeLoginModal();
      });
    }

    global.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        letter.close();
        closePhotoModal();
        settings.close();
        closeLoginModal();
      }
    });

    // Canvas pointer interactions (tree drag/click vs photo hover/click)
    var isPointerDown = false;
    var downX = 0;
    var downY = 0;
    var movedDist = 0;

    function getCanvasCoords(e) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }

    canvas.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      var pos = getCanvasCoords(e);
      isPointerDown = true;
      downX = pos.x;
      downY = pos.y;
      movedDist = 0;

      if (canvas.setPointerCapture && e.pointerId !== undefined) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch (err) {
          // ignore
        }
      }

      if (!photos.hitTest(pos.x, pos.y)) {
        tree.onPointerDown(pos.x, pos.y);
        canvas.classList.add('is-dragging');
      }
    });

    canvas.addEventListener('pointermove', function (e) {
      var pos = getCanvasCoords(e);
      if (isPointerDown) {
        var dx = pos.x - downX;
        var dy = pos.y - downY;
        movedDist = Math.max(movedDist, Math.hypot(dx, dy));
      }

      var hoveringPhoto = photos.setHovered(pos.x, pos.y);
      canvas.classList.toggle('is-hover-photo', hoveringPhoto && !isPointerDown);
      tree.onPointerMove(pos.x, pos.y);
    });

    function handlePointerEnd(e) {
      if (!isPointerDown) return;
      isPointerDown = false;
      canvas.classList.remove('is-dragging');
      tree.onPointerUp();

      var pos = getCanvasCoords(e);
      if (movedDist < 7) {
        var clickedPhoto = photos.hitTest(pos.x, pos.y);
        if (clickedPhoto) {
          openPhotoModal(clickedPhoto);
        } else {
          tree.onPointerClick(pos.x, pos.y);
        }
      }
    }

    canvas.addEventListener('pointerup', handlePointerEnd);
    canvas.addEventListener('pointercancel', function () {
      isPointerDown = false;
      canvas.classList.remove('is-dragging');
      tree.onPointerUp();
    });

    // 60 FPS Animation Loop
    var lastTime = global.performance ? global.performance.now() : Date.now();

    function frame(now) {
      var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      environment.update(dt, elapsed);
      tree.update(dt, elapsed);
      butterflies.update(dt, elapsed);
      photos.update(dt, elapsed);

      ctx.clearRect(0, 0, viewW, viewH);
      environment.draw(ctx);
      tree.draw(ctx);
      butterflies.draw(ctx);
      photos.draw(ctx);

      global.requestAnimationFrame(frame);
    }

    global.requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
