(function (global) {
  'use strict';

  var NoelApp = (global.NoelApp = global.NoelApp || {});

  function svgToDataUrl(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.trim());
  }

  var defaultPhotos = [
    {
      id: 'default-1',
      caption: 'Midnight Pine & First Snow',
      url: svgToDataUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">' +
          '<defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#020912"/><stop offset="100%" stop-color="#0f2a3a"/>' +
          '</linearGradient></defs>' +
          '<rect width="400" height="400" fill="url(#g1)"/>' +
          '<circle cx="310" cy="85" r="32" fill="#fde047" opacity="0.9"/>' +
          '<circle cx="90" cy="70" r="3" fill="#fff"/><circle cx="160" cy="50" r="2" fill="#fde047"/>' +
          '<circle cx="230" cy="95" r="2.5" fill="#fff"/><circle cx="65" cy="140" r="2" fill="#bae6fd"/>' +
          '<polygon points="200,95 130,235 270,235" fill="#0f766e"/>' +
          '<polygon points="200,145 110,285 290,285" fill="#14b8a6"/>' +
          '<polygon points="200,195 90,330 310,330" fill="#10b981"/>' +
          '<rect x="184" y="330" width="32" height="40" fill="#78350f"/>' +
          '<path d="M0,355 Q200,320 400,355 L400,400 L0,400 Z" fill="#f8fafc"/>' +
          '<polygon points="200,72 206,88 223,88 209,98 214,114 200,104 186,114 191,98 177,88 194,88" fill="#fde047"/>' +
        '</svg>'
      )
    },
    {
      id: 'default-2',
      caption: 'Golden Starlight Wishes',
      url: svgToDataUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">' +
          '<defs><radialGradient id="g2" cx="50%" cy="42%" r="55%">' +
          '<stop offset="0%" stop-color="#1e3a5f"/><stop offset="100%" stop-color="#040d1a"/>' +
          '</radialGradient></defs>' +
          '<rect width="400" height="400" fill="url(#g2)"/>' +
          '<circle cx="200" cy="170" r="85" fill="#fbbf24" opacity="0.16"/>' +
          '<circle cx="200" cy="170" r="52" fill="#fde047" opacity="0.25"/>' +
          '<polygon points="200,95 220,148 278,148 232,182 249,236 200,203 151,236 168,182 122,148 180,148" fill="#fde047"/>' +
          '<circle cx="80" cy="90" r="3" fill="#fde047"/><circle cx="330" cy="110" r="3" fill="#fff"/>' +
          '<circle cx="110" cy="270" r="2.5" fill="#7dd3fc"/><circle cx="300" cy="260" r="3" fill="#fde047"/>' +
          '<path d="M0,335 Q120,305 240,335 T400,330 L400,400 L0,400 Z" fill="#e2e8f0"/>' +
          '<path d="M0,355 Q200,325 400,355 L400,400 L0,400 Z" fill="#ffffff"/>' +
        '</svg>'
      )
    },
    {
      id: 'default-3',
      caption: 'Cozy Winter Cabin Glow',
      url: svgToDataUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">' +
          '<rect width="400" height="400" fill="#071928"/>' +
          '<circle cx="95" cy="80" r="26" fill="#e0f2fe" opacity="0.85"/>' +
          '<rect x="115" y="195" width="170" height="135" rx="6" fill="#7c2d12"/>' +
          '<polygon points="95,205 200,120 305,205" fill="#f8fafc"/>' +
          '<rect x="245" y="125" width="24" height="48" fill="#9a3412"/>' +
          '<circle cx="257" cy="108" r="10" fill="#cbd5e1" opacity="0.5"/>' +
          '<circle cx="268" cy="88" r="13" fill="#cbd5e1" opacity="0.35"/>' +
          '<rect x="145" y="235" width="44" height="44" rx="4" fill="#fde047"/>' +
          '<rect x="215" y="245" width="42" height="85" rx="4" fill="#451a03"/>' +
          '<line x1="167" y1="235" x2="167" y2="279" stroke="#7c2d12" stroke-width="3"/>' +
          '<line x1="145" y1="257" x2="189" y2="257" stroke="#7c2d12" stroke-width="3"/>' +
          '<path d="M0,330 Q200,305 400,330 L400,400 L0,400 Z" fill="#f8fafc"/>' +
        '</svg>'
      )
    },
    {
      id: 'default-4',
      caption: 'Frosty Snowman & Friends',
      url: svgToDataUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">' +
          '<rect width="400" height="400" fill="#0b2236"/>' +
          '<circle cx="70" cy="65" r="2.5" fill="#fff"/><circle cx="145" cy="95" r="2" fill="#fff"/>' +
          '<circle cx="280" cy="60" r="3" fill="#fde047"/><circle cx="340" cy="120" r="2.5" fill="#fff"/>' +
          '<path d="M0,335 Q200,300 400,335 L400,400 L0,400 Z" fill="#f1f5f9"/>' +
          '<circle cx="200" cy="275" r="58" fill="#ffffff"/>' +
          '<circle cx="200" cy="195" r="42" fill="#ffffff"/>' +
          '<circle cx="200" cy="132" r="30" fill="#ffffff"/>' +
          '<rect x="172" y="96" width="56" height="10" rx="3" fill="#1e293b"/>' +
          '<rect x="180" y="64" width="40" height="34" rx="3" fill="#1e293b"/>' +
          '<rect x="180" y="90" width="40" height="6" fill="#ef4444"/>' +
          '<circle cx="190" cy="126" r="3.5" fill="#0f172a"/><circle cx="210" cy="126" r="3.5" fill="#0f172a"/>' +
          '<polygon points="200,133 224,138 200,142" fill="#f97316"/>' +
          '<path d="M174,160 Q200,174 226,160" stroke="#ef4444" stroke-width="10" stroke-linecap="round" fill="none"/>' +
          '<circle cx="200" cy="195" r="4" fill="#0f172a"/><circle cx="200" cy="215" r="4" fill="#0f172a"/>' +
        '</svg>'
      )
    },
    {
      id: 'default-5',
      caption: 'Ribbons & Midnight Gifts',
      url: svgToDataUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">' +
          '<rect width="400" height="400" fill="#061523"/>' +
          '<circle cx="200" cy="180" r="130" fill="#2dd4bf" opacity="0.1"/>' +
          '<rect x="90" y="210" width="110" height="110" rx="8" fill="#0f766e" stroke="#5eead4" stroke-width="3"/>' +
          '<rect x="138" y="210" width="14" height="110" fill="#fde047"/>' +
          '<rect x="90" y="258" width="110" height="14" fill="#fde047"/>' +
          '<rect x="215" y="185" width="100" height="135" rx="8" fill="#be123c" stroke="#fda4af" stroke-width="3"/>' +
          '<rect x="258" y="185" width="14" height="135" fill="#fde047"/>' +
          '<rect x="215" y="245" width="100" height="14" fill="#fde047"/>' +
          '<path d="M145,210 C120,180 140,165 145,210 C150,165 170,180 145,210" fill="none" stroke="#fde047" stroke-width="5"/>' +
          '<path d="M265,185 C240,155 260,140 265,185 C270,140 290,155 265,185" fill="none" stroke="#fde047" stroke-width="5"/>' +
          '<path d="M0,320 Q200,295 400,320 L400,400 L0,400 Z" fill="#f8fafc"/>' +
        '</svg>'
      )
    },
    {
      id: 'default-6',
      caption: 'Neon Butterflies in Winter',
      url: svgToDataUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">' +
          '<rect width="400" height="400" fill="#030b16"/>' +
          '<circle cx="140" cy="155" r="70" fill="#f472b6" opacity="0.12"/>' +
          '<circle cx="265" cy="220" r="65" fill="#38bdf8" opacity="0.12"/>' +
          '<path d="M140,155 C100,105 70,145 110,175 C85,195 115,220 140,185 Z" fill="rgba(244,114,182,0.22)" stroke="#f472b6" stroke-width="3"/>' +
          '<path d="M140,155 C180,105 210,145 170,175 C195,195 165,220 140,185 Z" fill="rgba(244,114,182,0.22)" stroke="#f472b6" stroke-width="3"/>' +
          '<path d="M265,220 C230,175 205,210 240,238 C218,255 245,275 265,245 Z" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="3"/>' +
          '<path d="M265,220 C300,175 325,210 290,238 C312,255 285,275 265,245 Z" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="3"/>' +
          '<circle cx="205" cy="110" r="3" fill="#fde047"/><circle cx="95" cy="270" r="2.5" fill="#fde047"/>' +
          '<path d="M0,340 Q200,310 400,340 L400,400 L0,400 Z" fill="#f8fafc"/>' +
        '</svg>'
      )
    }
  ];

  NoelApp.Config = {
    storageKeys: {
      photos: 'noel_custom_photos',
      wish: 'noel_custom_wish',
      settings: 'noel_settings'
    },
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
      'Merry Christmas & Happy New Year!\n\n' +
      'May your winter nights sparkle with warm memories, ' +
      'gentle snowfall, and bright golden moments shared with the people you love.\n\n' +
      'Wishing you peace, joy, and magic all season long.',
    defaultSettings: {
      showPhotos: true,
      showButterflies: true,
      showSnow: true,
      musicEnabled: false
    },
    defaultPhotos: defaultPhotos
  };
})(window);
