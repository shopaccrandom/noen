(function (global) {
  'use strict';

  var NoelApp = (global.NoelApp = global.NoelApp || {});

  // Compact URI-safe LZ compression (handles full Unicode / Vietnamese)
  var KEY_STR_URI_SAFE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-$';
  var baseReverseDic = {};

  function getBaseValue(alphabet, character) {
    if (!baseReverseDic[alphabet]) {
      baseReverseDic[alphabet] = {};
      for (var i = 0; i < alphabet.length; i++) {
        baseReverseDic[alphabet][alphabet.charAt(i)] = i;
      }
    }
    return baseReverseDic[alphabet][character];
  }

  function lzCompress(uncompressed, bitsPerChar, getCharFromInt) {
    if (uncompressed == null) return '';
    var i, value;
    var contextDictionary = {};
    var contextDictionaryToCreate = {};
    var contextC = '';
    var contextWC = '';
    var contextW = '';
    var contextEnlargeIn = 2;
    var contextDictSize = 3;
    var contextNumBits = 2;
    var contextData = [];
    var contextDataVal = 0;
    var contextDataPosition = 0;
    var ii;

    for (ii = 0; ii < uncompressed.length; ii += 1) {
      contextC = uncompressed.charAt(ii);
      if (!Object.prototype.hasOwnProperty.call(contextDictionary, contextC)) {
        contextDictionary[contextC] = contextDictSize++;
        contextDictionaryToCreate[contextC] = true;
      }

      contextWC = contextW + contextC;
      if (Object.prototype.hasOwnProperty.call(contextDictionary, contextWC)) {
        contextW = contextWC;
      } else {
        if (Object.prototype.hasOwnProperty.call(contextDictionaryToCreate, contextW)) {
          if (contextW.charCodeAt(0) < 256) {
            for (i = 0; i < contextNumBits; i++) {
              contextDataVal = contextDataVal << 1;
              if (contextDataPosition === bitsPerChar - 1) {
                contextDataPosition = 0;
                contextData.push(getCharFromInt(contextDataVal));
                contextDataVal = 0;
              } else {
                contextDataPosition++;
              }
            }
            value = contextW.charCodeAt(0);
            for (i = 0; i < 8; i++) {
              contextDataVal = (contextDataVal << 1) | (value & 1);
              if (contextDataPosition === bitsPerChar - 1) {
                contextDataPosition = 0;
                contextData.push(getCharFromInt(contextDataVal));
                contextDataVal = 0;
              } else {
                contextDataPosition++;
              }
              value = value >> 1;
            }
          } else {
            value = 1;
            for (i = 0; i < contextNumBits; i++) {
              contextDataVal = (contextDataVal << 1) | value;
              if (contextDataPosition === bitsPerChar - 1) {
                contextDataPosition = 0;
                contextData.push(getCharFromInt(contextDataVal));
                contextDataVal = 0;
              } else {
                contextDataPosition++;
              }
              value = 0;
            }
            value = contextW.charCodeAt(0);
            for (i = 0; i < 16; i++) {
              contextDataVal = (contextDataVal << 1) | (value & 1);
              if (contextDataPosition === bitsPerChar - 1) {
                contextDataPosition = 0;
                contextData.push(getCharFromInt(contextDataVal));
                contextDataVal = 0;
              } else {
                contextDataPosition++;
              }
              value = value >> 1;
            }
          }
          contextEnlargeIn--;
          if (contextEnlargeIn === 0) {
            contextEnlargeIn = Math.pow(2, contextNumBits);
            contextNumBits++;
          }
          delete contextDictionaryToCreate[contextW];
        } else {
          value = contextDictionary[contextW];
          for (i = 0; i < contextNumBits; i++) {
            contextDataVal = (contextDataVal << 1) | (value & 1);
            if (contextDataPosition === bitsPerChar - 1) {
              contextDataPosition = 0;
              contextData.push(getCharFromInt(contextDataVal));
              contextDataVal = 0;
            } else {
              contextDataPosition++;
            }
            value = value >> 1;
          }
        }
        contextEnlargeIn--;
        if (contextEnlargeIn === 0) {
          contextEnlargeIn = Math.pow(2, contextNumBits);
          contextNumBits++;
        }
        contextDictionary[contextWC] = contextDictSize++;
        contextW = String(contextC);
      }
    }

    if (contextW !== '') {
      if (Object.prototype.hasOwnProperty.call(contextDictionaryToCreate, contextW)) {
        if (contextW.charCodeAt(0) < 256) {
          for (i = 0; i < contextNumBits; i++) {
            contextDataVal = contextDataVal << 1;
            if (contextDataPosition === bitsPerChar - 1) {
              contextDataPosition = 0;
              contextData.push(getCharFromInt(contextDataVal));
              contextDataVal = 0;
            } else {
              contextDataPosition++;
            }
          }
          value = contextW.charCodeAt(0);
          for (i = 0; i < 8; i++) {
            contextDataVal = (contextDataVal << 1) | (value & 1);
            if (contextDataPosition === bitsPerChar - 1) {
              contextDataPosition = 0;
              contextData.push(getCharFromInt(contextDataVal));
              contextDataVal = 0;
            } else {
              contextDataPosition++;
            }
            value = value >> 1;
          }
        } else {
          value = 1;
          for (i = 0; i < contextNumBits; i++) {
            contextDataVal = (contextDataVal << 1) | value;
            if (contextDataPosition === bitsPerChar - 1) {
              contextDataPosition = 0;
              contextData.push(getCharFromInt(contextDataVal));
              contextDataVal = 0;
            } else {
              contextDataPosition++;
            }
            value = 0;
          }
          value = contextW.charCodeAt(0);
          for (i = 0; i < 16; i++) {
            contextDataVal = (contextDataVal << 1) | (value & 1);
            if (contextDataPosition === bitsPerChar - 1) {
              contextDataPosition = 0;
              contextData.push(getCharFromInt(contextDataVal));
              contextDataVal = 0;
            } else {
              contextDataPosition++;
            }
            value = value >> 1;
          }
        }
        contextEnlargeIn--;
        if (contextEnlargeIn === 0) {
          contextEnlargeIn = Math.pow(2, contextNumBits);
          contextNumBits++;
        }
        delete contextDictionaryToCreate[contextW];
      } else {
        value = contextDictionary[contextW];
        for (i = 0; i < contextNumBits; i++) {
          contextDataVal = (contextDataVal << 1) | (value & 1);
          if (contextDataPosition === bitsPerChar - 1) {
            contextDataPosition = 0;
            contextData.push(getCharFromInt(contextDataVal));
            contextDataVal = 0;
          } else {
            contextDataPosition++;
          }
          value = value >> 1;
        }
      }
      contextEnlargeIn--;
      if (contextEnlargeIn === 0) {
        contextEnlargeIn = Math.pow(2, contextNumBits);
        contextNumBits++;
      }
    }

    value = 2;
    for (i = 0; i < contextNumBits; i++) {
      contextDataVal = (contextDataVal << 1) | (value & 1);
      if (contextDataPosition === bitsPerChar - 1) {
        contextDataPosition = 0;
        contextData.push(getCharFromInt(contextDataVal));
        contextDataVal = 0;
      } else {
        contextDataPosition++;
      }
      value = value >> 1;
    }

    while (true) {
      contextDataVal = contextDataVal << 1;
      if (contextDataPosition === bitsPerChar - 1) {
        contextData.push(getCharFromInt(contextDataVal));
        break;
      }
      contextDataPosition++;
    }
    return contextData.join('');
  }

  function lzDecompress(length, resetValue, getNextValue) {
    var dictionary = [];
    var enlargeIn = 4;
    var dictSize = 4;
    var numBits = 3;
    var entry = '';
    var result = [];
    var i, w, bits, resb, maxpower, power, c;
    var data = { val: getNextValue(0), position: resetValue, index: 1 };

    for (i = 0; i < 3; i += 1) {
      dictionary[i] = i;
    }

    bits = 0;
    maxpower = Math.pow(2, 2);
    power = 1;
    while (power !== maxpower) {
      resb = data.val & data.position;
      data.position >>= 1;
      if (data.position === 0) {
        data.position = resetValue;
        data.val = getNextValue(data.index++);
      }
      bits |= (resb > 0 ? 1 : 0) * power;
      power <<= 1;
    }

    switch (bits) {
      case 0:
        bits = 0;
        maxpower = Math.pow(2, 8);
        power = 1;
        while (power !== maxpower) {
          resb = data.val & data.position;
          data.position >>= 1;
          if (data.position === 0) {
            data.position = resetValue;
            data.val = getNextValue(data.index++);
          }
          bits |= (resb > 0 ? 1 : 0) * power;
          power <<= 1;
        }
        c = String.fromCharCode(bits);
        break;
      case 1:
        bits = 0;
        maxpower = Math.pow(2, 16);
        power = 1;
        while (power !== maxpower) {
          resb = data.val & data.position;
          data.position >>= 1;
          if (data.position === 0) {
            data.position = resetValue;
            data.val = getNextValue(data.index++);
          }
          bits |= (resb > 0 ? 1 : 0) * power;
          power <<= 1;
        }
        c = String.fromCharCode(bits);
        break;
      case 2:
        return '';
    }

    dictionary[3] = c;
    w = c;
    result.push(c);

    while (true) {
      if (data.index > length) {
        return '';
      }

      bits = 0;
      maxpower = Math.pow(2, numBits);
      power = 1;
      while (power !== maxpower) {
        resb = data.val & data.position;
        data.position >>= 1;
        if (data.position === 0) {
          data.position = resetValue;
          data.val = getNextValue(data.index++);
        }
        bits |= (resb > 0 ? 1 : 0) * power;
        power <<= 1;
      }

      switch ((c = bits)) {
        case 0:
          bits = 0;
          maxpower = Math.pow(2, 8);
          power = 1;
          while (power !== maxpower) {
            resb = data.val & data.position;
            data.position >>= 1;
            if (data.position === 0) {
              data.position = resetValue;
              data.val = getNextValue(data.index++);
            }
            bits |= (resb > 0 ? 1 : 0) * power;
            power <<= 1;
          }
          dictionary[dictSize++] = String.fromCharCode(bits);
          c = dictSize - 1;
          enlargeIn--;
          break;
        case 1:
          bits = 0;
          maxpower = Math.pow(2, 16);
          power = 1;
          while (power !== maxpower) {
            resb = data.val & data.position;
            data.position >>= 1;
            if (data.position === 0) {
              data.position = resetValue;
              data.val = getNextValue(data.index++);
            }
            bits |= (resb > 0 ? 1 : 0) * power;
            power <<= 1;
          }
          dictionary[dictSize++] = String.fromCharCode(bits);
          c = dictSize - 1;
          enlargeIn--;
          break;
        case 2:
          return result.join('');
      }

      if (enlargeIn === 0) {
        enlargeIn = Math.pow(2, numBits);
        numBits++;
      }

      if (dictionary[c]) {
        entry = dictionary[c];
      } else if (c === dictSize) {
        entry = w + w.charAt(0);
      } else {
        return null;
      }
      result.push(entry);

      dictionary[dictSize++] = w + entry.charAt(0);
      enlargeIn--;

      w = entry;

      if (enlargeIn === 0) {
        enlargeIn = Math.pow(2, numBits);
        numBits++;
      }
    }
  }

  function compressUri(input) {
    if (input == null) return '';
    return lzCompress(input, 6, function (a) {
      return KEY_STR_URI_SAFE.charAt(a);
    });
  }

  function decompressUri(input) {
    if (input == null || input === '') return null;
    var clean = input.replace(/ /g, '+');
    return lzDecompress(clean.length, 32, function (index) {
      return getBaseValue(KEY_STR_URI_SAFE, clean.charAt(index));
    });
  }

  function getAuthCfg() {
    var cfg = NoelApp.Config && NoelApp.Config.auth ? NoelApp.Config.auth : {};
    return {
      makerKey: cfg.makerKey || 'huy',
      sessionKey: cfg.sessionKey || 'noel_maker_auth'
    };
  }

  function getBasePageUrl() {
    var loc = global.location;
    return loc.origin + loc.pathname;
  }

  var ShareManager = {
    getUrlKey: function () {
      try {
        var searchParams = new global.URLSearchParams(global.location.search || '');
        var key = searchParams.get('key');
        if (key) return key.trim();

        var hash = global.location.hash || '';
        if (hash.indexOf('key=') !== -1) {
          var hashParams = new global.URLSearchParams(hash.replace(/^#/, ''));
          var hKey = hashParams.get('key');
          if (hKey) return hKey.trim();
        }
      } catch (e) {
        // ignore
      }
      return '';
    },

    isMaker: function () {
      var auth = getAuthCfg();
      var urlKey = this.getUrlKey();
      if (urlKey && urlKey === auth.makerKey) {
        try {
          if (global.sessionStorage) {
            global.sessionStorage.setItem(auth.sessionKey, '1');
          }
        } catch (e) {
          // ignore
        }
        return true;
      }
      try {
        if (global.sessionStorage && global.sessionStorage.getItem(auth.sessionKey) === '1') {
          return true;
        }
      } catch (e) {
        // ignore
      }
      return false;
    },

    loginWithKey: function (inputKey) {
      var auth = getAuthCfg();
      var clean = typeof inputKey === 'string' ? inputKey.trim() : '';
      if (clean === auth.makerKey) {
        try {
          if (global.sessionStorage) {
            global.sessionStorage.setItem(auth.sessionKey, '1');
          }
        } catch (e) {
          // ignore
        }
        return true;
      }
      return false;
    },

    logoutMaker: function () {
      var auth = getAuthCfg();
      try {
        if (global.sessionStorage) {
          global.sessionStorage.removeItem(auth.sessionKey);
        }
      } catch (e) {
        // ignore
      }
      if (global.history && global.history.replaceState && global.location.search.indexOf('key=') !== -1) {
        try {
          var cleanUrl = getBasePageUrl() + (global.location.hash || '');
          global.history.replaceState(null, '', cleanUrl);
        } catch (e) {
          // ignore
        }
      }
    },

    getMakerUrl: function () {
      var auth = getAuthCfg();
      return getBasePageUrl() + '?key=' + encodeURIComponent(auth.makerKey);
    },

    getSharedPayloadFromUrl: function () {
      try {
        var hash = global.location.hash || '';
        var idx = hash.indexOf('tree=');
        if (idx === -1) return null;

        var encoded = hash.slice(idx + 5);
        var ampIdx = encoded.indexOf('&');
        if (ampIdx !== -1) encoded = encoded.slice(0, ampIdx);
        if (!encoded) return null;

        var jsonStr = decompressUri(encoded);
        if (!jsonStr) return null;

        var parsed = JSON.parse(jsonStr);
        if (!parsed || typeof parsed !== 'object') return null;

        return {
          wish: typeof parsed.w === 'string' ? parsed.w : null,
          settings: parsed.s && typeof parsed.s === 'object' ? parsed.s : null,
          photos: Array.isArray(parsed.p) ? parsed.p : null,
          musicUrl: typeof parsed.m === 'string' ? parsed.m : null
        };
      } catch (e) {
        return null;
      }
    },

    buildShareUrl: function (state) {
      var payload = {
        v: 1,
        w: typeof state.wish === 'string' ? state.wish : '',
        s: state.settings || {},
        p: Array.isArray(state.photos) ? state.photos : []
      };
      if (state.musicUrl) {
        payload.m = state.musicUrl;
      }
      var encoded = compressUri(JSON.stringify(payload));
      var url = getBasePageUrl() + '#tree=' + encoded;
      return {
        url: url,
        length: url.length,
        tooLong: url.length > 28000
      };
    },

    copyText: function (text) {
      if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
        return global.navigator.clipboard.writeText(text).then(
          function () { return true; },
          function () { return fallbackCopy(text); }
        );
      }
      return Promise.resolve(fallbackCopy(text));
    }
  };

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (e) {
      return false;
    }
  }

  NoelApp.ShareManager = ShareManager;
})(window);
