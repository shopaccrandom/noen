(function (global) {
  'use strict';

  var NoelApp = (global.NoelApp = global.NoelApp || {});

  function svgToDataUrl(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.trim());
  }

  var defaultPhotos = [
    {
      id: 'default-1',
      caption: 'Thông Đêm & Tuyết Đầu Mùa',
      url: svgToDataUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">' +
          '<defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#020912"/><stop offset="100%" stop-color="#0f2a3a"/>' +
          '</linearGradient></defs>' +
          '<rect width="800" height="800" fill="url(#g1)"/>' +
          '<circle cx="620" cy="170" r="64" fill="#fde047" opacity="0.9"/>' +
          '<circle cx="180" cy="140" r="6" fill="#fff"/><circle cx="320" cy="100" r="4" fill="#fde047"/>' +
          '<circle cx="460" cy="190" r="5" fill="#fff"/><circle cx="130" cy="280" r="4" fill="#bae6fd"/>' +
          '<polygon points="400,190 260,470 540,470" fill="#0f766e"/>' +
          '<polygon points="400,290 220,570 580,570" fill="#14b8a6"/>' +
          '<polygon points="400,390 180,660 620,660" fill="#10b981"/>' +
          '<rect x="368" y="660" width="64" height="80" fill="#78350f"/>' +
          '<path d="M0,710 Q400,640 800,710 L800,800 L0,800 Z" fill="#f8fafc"/>' +
          '<polygon points="400,144 412,176 446,176 418,196 428,228 400,208 372,228 382,196 354,176 388,176" fill="#fde047"/>' +
        '</svg>'
      )
    },
    {
      id: 'default-2',
      caption: 'Điều Ước Dưới Ánh Sao Vàng',
      url: svgToDataUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">' +
          '<defs><radialGradient id="g2" cx="50%" cy="42%" r="55%">' +
          '<stop offset="0%" stop-color="#1e3a5f"/><stop offset="100%" stop-color="#040d1a"/>' +
          '</radialGradient></defs>' +
          '<rect width="800" height="800" fill="url(#g2)"/>' +
          '<circle cx="400" cy="340" r="170" fill="#fbbf24" opacity="0.16"/>' +
          '<circle cx="400" cy="340" r="104" fill="#fde047" opacity="0.25"/>' +
          '<polygon points="400,190 440,296 556,296 464,364 498,472 400,406 302,472 336,364 244,296 360,296" fill="#fde047"/>' +
          '<circle cx="160" cy="180" r="6" fill="#fde047"/><circle cx="660" cy="220" r="6" fill="#fff"/>' +
          '<circle cx="220" cy="540" r="5" fill="#7dd3fc"/><circle cx="600" cy="520" r="6" fill="#fde047"/>' +
          '<path d="M0,670 Q240,610 480,670 T800,660 L800,800 L0,800 Z" fill="#e2e8f0"/>' +
          '<path d="M0,710 Q400,650 800,710 L800,800 L0,800 Z" fill="#ffffff"/>' +
        '</svg>'
      )
    },
    {
      id: 'default-3',
      caption: 'Ngôi Nhà Nhỏ Ấm Áp Mùa Đông',
      url: svgToDataUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">' +
          '<rect width="800" height="800" fill="#071928"/>' +
          '<circle cx="190" cy="160" r="52" fill="#e0f2fe" opacity="0.85"/>' +
          '<rect x="230" y="390" width="340" height="270" rx="12" fill="#7c2d12"/>' +
          '<polygon points="190,410 400,240 610,410" fill="#f8fafc"/>' +
          '<rect x="490" y="250" width="48" height="96" fill="#9a3412"/>' +
          '<circle cx="514" cy="216" r="20" fill="#cbd5e1" opacity="0.5"/>' +
          '<circle cx="536" cy="176" r="26" fill="#cbd5e1" opacity="0.35"/>' +
          '<rect x="290" y="470" width="88" height="88" rx="8" fill="#fde047"/>' +
          '<rect x="430" y="490" width="84" height="170" rx="8" fill="#451a03"/>' +
          '<line x1="334" y1="470" x2="334" y2="558" stroke="#7c2d12" stroke-width="6"/>' +
          '<line x1="290" y1="514" x2="378" y2="514" stroke="#7c2d12" stroke-width="6"/>' +
          '<path d="M0,660 Q400,610 800,660 L800,800 L0,800 Z" fill="#f8fafc"/>' +
        '</svg>'
      )
    },
    {
      id: 'default-4',
      caption: 'Người Tuyết Vui Vẻ',
      url: svgToDataUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">' +
          '<rect width="800" height="800" fill="#0b2236"/>' +
          '<circle cx="140" cy="130" r="5" fill="#fff"/><circle cx="290" cy="190" r="4" fill="#fff"/>' +
          '<circle cx="560" cy="120" r="6" fill="#fde047"/><circle cx="680" cy="240" r="5" fill="#fff"/>' +
          '<path d="M0,670 Q400,600 800,670 L800,800 L0,800 Z" fill="#f1f5f9"/>' +
          '<circle cx="400" cy="550" r="116" fill="#ffffff"/>' +
          '<circle cx="400" cy="390" r="84" fill="#ffffff"/>' +
          '<circle cx="400" cy="264" r="60" fill="#ffffff"/>' +
          '<rect x="344" y="192" width="112" height="20" rx="6" fill="#1e293b"/>' +
          '<rect x="360" y="128" width="80" height="68" rx="6" fill="#1e293b"/>' +
          '<rect x="360" y="180" width="80" height="12" fill="#ef4444"/>' +
          '<circle cx="380" cy="252" r="7" fill="#0f172a"/><circle cx="420" cy="252" r="7" fill="#0f172a"/>' +
          '<polygon points="400,266 448,276 400,284" fill="#f97316"/>' +
          '<path d="M348,320 Q400,348 452,320" stroke="#ef4444" stroke-width="20" stroke-linecap="round" fill="none"/>' +
          '<circle cx="400" cy="390" r="8" fill="#0f172a"/><circle cx="400" cy="430" r="8" fill="#0f172a"/>' +
        '</svg>'
      )
    },
    {
      id: 'default-5',
      caption: 'Hộp Quà Đêm Giáng Sinh',
      url: svgToDataUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">' +
          '<rect width="800" height="800" fill="#061523"/>' +
          '<circle cx="400" cy="360" r="260" fill="#2dd4bf" opacity="0.1"/>' +
          '<rect x="180" y="420" width="220" height="220" rx="16" fill="#0f766e" stroke="#5eead4" stroke-width="6"/>' +
          '<rect x="276" y="420" width="28" height="220" fill="#fde047"/>' +
          '<rect x="180" y="516" width="220" height="28" fill="#fde047"/>' +
          '<rect x="430" y="370" width="200" height="270" rx="16" fill="#be123c" stroke="#fda4af" stroke-width="6"/>' +
          '<rect x="516" y="370" width="28" height="270" fill="#fde047"/>' +
          '<rect x="430" y="490" width="200" height="28" fill="#fde047"/>' +
          '<path d="M290,420 C240,360 280,330 290,420 C300,330 340,360 290,420" fill="none" stroke="#fde047" stroke-width="10"/>' +
          '<path d="M530,370 C480,310 520,280 530,370 C540,280 580,310 530,370" fill="none" stroke="#fde047" stroke-width="10"/>' +
          '<path d="M0,640 Q400,590 800,640 L800,800 L0,800 Z" fill="#f8fafc"/>' +
        '</svg>'
      )
    },
    {
      id: 'default-6',
      caption: 'Đàn Bướm Ánh Sáng Mùa Đông',
      url: svgToDataUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">' +
          '<rect width="800" height="800" fill="#030b16"/>' +
          '<circle cx="280" cy="310" r="140" fill="#f472b6" opacity="0.12"/>' +
          '<circle cx="530" cy="440" r="130" fill="#38bdf8" opacity="0.12"/>' +
          '<path d="M280,310 C200,210 140,290 220,350 C170,390 230,440 280,370 Z" fill="rgba(244,114,182,0.22)" stroke="#f472b6" stroke-width="6"/>' +
          '<path d="M280,310 C360,210 420,290 340,350 C390,390 330,440 280,370 Z" fill="rgba(244,114,182,0.22)" stroke="#f472b6" stroke-width="6"/>' +
          '<path d="M530,440 C460,350 410,420 480,476 C436,510 490,550 530,490 Z" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="6"/>' +
          '<path d="M530,440 C600,350 650,420 580,476 C624,510 570,550 530,490 Z" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="6"/>' +
          '<circle cx="410" cy="220" r="6" fill="#fde047"/><circle cx="190" cy="540" r="5" fill="#fde047"/>' +
          '<path d="M0,680 Q400,620 800,680 L800,800 L0,800 Z" fill="#f8fafc"/>' +
        '</svg>'
      )
    }
  ];

  NoelApp.Config = {
    auth: {
      makerKey: 'huy hay suy',
      sessionKey: 'noel_maker_auth'
    },
    storageKeys: {
      photos: 'noel_custom_photos',
      wish: 'noel_custom_wish',
      settings: 'noel_settings',
      musicUrl: 'noel_custom_music_url',
      musicName: 'noel_custom_music_name'
    },
    defaultMusic: 'nhac.mp3',
    colors: {
      skyTop: '#020912',
      skyMid: '#071826',
      skyBottom: '#0f2a3a',
      goldLight: '#fde047',
      gold: '#fbbf24',
      goldWarm: '#f59e0b',
      pineParticles: [
        '#047857',
        '#059669',
        '#10b981',
        '#0d9488',
        '#14b8a6',
        '#2dd4bf',
        '#34d399',
        '#5eead4'
      ],
      fairyLights: [
        '#fde047',
        '#fbbf24',
        '#ff4d6d',
        '#f43f5e',
        '#38bdf8',
        '#22d3ee',
        '#c084fc',
        '#fb7185',
        '#4ade80'
      ],
      baubles: [
        '#ef4444',
        '#f43f5e',
        '#fbbf24',
        '#38bdf8',
        '#a855f7',
        '#ec4899',
        '#22d3ee',
        '#4ade80',
        '#fb923c'
      ],
      butterflyColors: ['#f472b6', '#38bdf8', '#fde047'],
      snowHill: '#f8fafc'
    },
    defaultWish:
      'Chúc bạn một mùa Giáng Sinh an lành, ấm áp và tràn ngập yêu thương!\n\n' +
      'Mong rằng ánh sáng lấp lánh của cây thông đêm nay sẽ mang đến cho bạn thật nhiều niềm vui, ' +
      'những khoảnh khắc bình yên và kỷ niệm đáng nhớ bên gia đình cùng những người thân yêu.\n\n' +
      'Giáng Sinh vui vẻ & Năm mới thật nhiều hạnh phúc! ✨🎄',
    defaultSettings: {
      showPhotos: true,
      showButterflies: true,
      showSnow: true,
      photoScale: 1.0,
      musicEnabled: true
    },
    defaultPhotos: defaultPhotos
  };
})(window);
