/* Maslul RPG layer: level evolution (a tier and emblem every 10 levels), coin HUD + wallet,
   cosmetic shop with 6 rarities, daily quests, weekly boss, skill tree, treasure chests,
   passive boosters, daily login reward, stats.
   Built on the existing engine: every XP/coin grant goes through grantXPOnce / grantCoinsOnce
   (one ledger entry per event id), every spend through api().gam.spend (checked + logged).
   Nothing here can grant the same reward twice. */
(function () {
  'use strict';
  var F = window.MaslulFeatures, C = window.MaslulCore;
  if (!F || !C) return;
  function api() { return F.api(); }
  function G() { return api().gam; }
  function U() { return F.util; }
  function S() { return api().state(); }
  function save() { api().save(); }
  function esc(x) { return U().esc(x); }
  function ic(n) { return U().ic(n); }
  function tk() { return U().todayKey(); }
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function R() {
    var s = S(); var r = s.rpg = obj(s.rpg);
    ['owned', 'equipped', 'quests', 'ach', 'chests', 'boss', 'boosters', 'daily', 'flags'].forEach(function (k) { r[k] = obj(r[k]); });
    return r;
  }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  function addDays(k, n) { return C.addDays(k, n); }
  function parse(k) { return C.parseKey(k); }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = hash(String(seed)); return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function motionOff() { try { return G().reducedMotion(); } catch (e) { return false; } }
  function tone(f, d) { try { G().playTone(f, d); } catch (e) {} }
  var COIN = '<svg class="rp-coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="url(#rpcg)" stroke="#8a5a14" stroke-width="1"/><circle cx="12" cy="12" r="7.2" fill="none" stroke="#fff3c4" stroke-opacity=".55" stroke-width="1"/><path d="M12 7.2l1.4 3.1 3.3.3-2.5 2.2.8 3.3L12 14.4l-3 1.7.8-3.3-2.5-2.2 3.3-.3z" fill="#fff6d6" fill-opacity=".9"/></svg>';

  /* ================= LEVEL EVOLUTION ================= */
  // pal: [highlight, light, base, dark]
  var TIERS = [
    { id: 'bronze', name: 'Bronze', he: 'ארד', from: 1, pal: ['#f6d2a2', '#d39a5c', '#9a5f2c', '#5a3415'], gem: ['#fff1d6', '#e6b26e', '#8a5426'], shape: 'shield' },
    { id: 'silver', name: 'Silver', he: 'כסף', from: 11, pal: ['#ffffff', '#dfe4ea', '#97a1ae', '#4b5463'], gem: ['#ffffff', '#c7d6ea', '#6d7f99'], shape: 'crest' },
    { id: 'gold', name: 'Gold', he: 'זהב', from: 21, pal: ['#fff3b8', '#f4cd55', '#c38a1b', '#73500a'], gem: ['#fff6c8', '#ffb627', '#b5600b'], shape: 'wings' },
    { id: 'mythic', name: 'Mythic', he: 'מיתי', from: 31, pal: ['#fff0c2', '#e9c35a', '#a8781c', '#5e400c'], gem: ['#ecdcff', '#9b5ff0', '#4a1d93'], shape: 'gem' },
    { id: 'crystal', name: 'Crystal', he: 'קריסטל', from: 41, pal: ['#f2fbff', '#bcd9ec', '#6f8fae', '#2d3f5c'], gem: ['#e4f6ff', '#4fb4f0', '#1748a0'], shape: 'crystal' },
    { id: 'cosmic', name: 'Cosmic', he: 'קוסמי', from: 51, pal: ['#ffe2c9', '#f08a4b', '#b8331d', '#5c0f0a'], gem: ['#fff0e0', '#ff5a3c', '#8c1010'], shape: 'phoenix' },
    { id: 'celestial', name: 'Celestial', he: 'שמימי', from: 61, pal: ['#fffdf2', '#f5e6b8', '#d1ab52', '#7d5d17'], gem: ['#ffffff', '#f7e7a6', '#c79a2c'], shape: 'sun' },
    { id: 'eternal', name: 'Eternal', he: 'נצחי', from: 71, pal: ['#e2fff5', '#8fe0c4', '#2f9a7f', '#0e4a3e'], gem: ['#f0fffa', '#5fd3b0', '#13705c'], shape: 'laurel' },
    { id: 'void', name: 'Void', he: 'ריק', from: 81, pal: ['#e8e2ff', '#9d92e8', '#4a3f8f', '#15102e'], gem: ['#f3efff', '#8a7cff', '#2a1d6e'], shape: 'eclipse' },
    { id: 'ascendant', name: 'Ascendant', he: 'מתעלה', from: 91, pal: ['#ffffff', '#ffe3a1', '#f29a55', '#7a3ab8'], gem: ['#ffffff', '#ff9ecb', '#7b3fe4'], shape: 'crown' }
  ];
  function tierIdx(level) { return Math.max(0, Math.min(TIERS.length - 1, Math.floor((Math.max(1, level) - 1) / 10))); }
  function tierOf(level) { return TIERS[tierIdx(level)]; }
  function tierRange(i) { return i === TIERS.length - 1 ? TIERS[i].from + '+' : TIERS[i].from + '–' + (TIERS[i].from + 9); }

  var gid = 0;
  function mirror(s) { return s + '<g transform="translate(120 0) scale(-1 1)">' + s + '</g>'; }
  function emblem(i, opts) {
    opts = opts || {};
    var t = TIERS[i], p = t.pal, g = t.gem, n = 'rpe' + (++gid);
    var M = 'url(#' + n + 'm)', D = 'url(#' + n + 'd)', GEM = 'url(#' + n + 'g)', H = 'url(#' + n + 'h)';
    var defs = '<defs>' +
      '<linearGradient id="' + n + 'm" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="' + p[0] + '"/><stop offset=".35" stop-color="' + p[1] + '"/><stop offset=".7" stop-color="' + p[2] + '"/><stop offset="1" stop-color="' + p[3] + '"/></linearGradient>' +
      '<linearGradient id="' + n + 'd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p[2] + '"/><stop offset="1" stop-color="' + p[3] + '"/></linearGradient>' +
      '<radialGradient id="' + n + 'g" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="' + g[0] + '"/><stop offset=".45" stop-color="' + g[1] + '"/><stop offset="1" stop-color="' + g[2] + '"/></radialGradient>' +
      '<linearGradient id="' + n + 'h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<filter id="' + n + 's" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="' + p[3] + '" flood-opacity=".45"/></filter>' +
      '</defs>';
    var st = ' stroke="' + p[3] + '" stroke-width="1.6" stroke-linejoin="round"';
    var star4 = function (cx, cy, r, fill) { var q = r * 0.28; return '<path d="M' + cx + ' ' + (cy - r) + 'L' + (cx + q) + ' ' + (cy - q) + 'L' + (cx + r) + ' ' + cy + 'L' + (cx + q) + ' ' + (cy + q) + 'L' + cx + ' ' + (cy + r) + 'L' + (cx - q) + ' ' + (cy + q) + 'L' + (cx - r) + ' ' + cy + 'L' + (cx - q) + ' ' + (cy - q) + 'Z" fill="' + fill + '"/>'; };
    var hexP = function (cx, cy, r) { var pts = []; for (var k = 0; k < 6; k++) { var a = Math.PI / 6 + k * Math.PI / 3; pts.push((cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1)); } return 'M' + pts.join('L') + 'Z'; };
    var wing = '<path d="M42 56C30 42 16 36 4 38C12 44 17 48 21 53C11 53 5 57 2 64C12 62 19 62 25 64C17 68 13 74 12 81C22 75 31 71 42 70Z" fill="' + M + '"' + st + '/><path d="M40 60C30 52 20 48 12 47M38 65C29 61 20 60 12 62" fill="none" stroke="' + p[3] + '" stroke-opacity=".45" stroke-width="1.2"/>';
    var body = '';
    switch (t.shape) {
      case 'shield':
        body = '<path d="M22 18L40 25L60 14L80 25L98 18L98 58Q98 92 60 112Q22 92 22 58Z" fill="' + M + '"' + st + '/>' +
          '<path d="M30 28L44 33L60 25L76 33L90 28L90 58Q90 86 60 102Q30 86 30 58Z" fill="' + D + '" opacity=".9"/>' +
          '<circle cx="60" cy="62" r="22" fill="none" stroke="' + p[1] + '" stroke-width="4"/><circle cx="60" cy="62" r="17" fill="' + D + '" stroke="' + p[0] + '" stroke-opacity=".5"/>' +
          star4(60, 62, 15, p[0]);
        break;
      case 'crest':
        body = mirror('<path d="M44 34L26 4L50 26Z" fill="' + M + '"' + st + '/><path d="M38 46L6 28L40 38Z" fill="' + M + '"' + st + '/><path d="M38 62L8 64L40 70Z" fill="' + M + '"' + st + '/><path d="M42 80L18 98L46 86Z" fill="' + M + '"' + st + '/>') +
          '<path d="M60 6L68 28L52 28Z" fill="' + M + '"' + st + '/>' +
          '<path d="M34 30L60 20L86 30L86 64Q86 90 60 108Q34 90 34 64Z" fill="' + M + '"' + st + '/>' +
          '<path d="M42 36L60 29L78 36L78 63Q78 83 60 97Q42 83 42 63Z" fill="' + D + '"/>' +
          '<path d="M60 38L72 60L60 86L48 60Z" fill="' + GEM + '" stroke="' + p[0] + '" stroke-width="1.2"/><path d="M60 38L60 86M48 60L72 60" stroke="#fff" stroke-opacity=".5" stroke-width="1"/>';
        break;
      case 'wings':
        body = mirror(wing) +
          '<path d="' + hexP(60, 60, 32) + '" fill="' + M + '"' + st + '/><path d="' + hexP(60, 60, 24) + '" fill="' + D + '"/>' +
          '<ellipse cx="60" cy="60" rx="12" ry="16" fill="' + GEM + '" stroke="' + p[0] + '" stroke-width="1.5"/><ellipse cx="56" cy="53" rx="4" ry="6" fill="#fff" opacity=".55"/>' +
          '<path d="M60 22L64 30L56 30Z" fill="' + p[0] + '"/>';
        break;
      case 'gem':
        body = mirror('<path d="M36 40C18 34 10 50 16 64C10 60 6 70 12 78C18 74 24 76 30 82Z" fill="' + M + '"' + st + '/><path d="M28 30C24 20 30 12 38 12C34 18 36 24 42 28Z" fill="' + M + '"' + st + '/>') +
          '<path d="M60 10C80 10 94 24 94 46L94 74Q94 98 60 112Q26 98 26 74L26 46C26 24 40 10 60 10Z" fill="' + M + '"' + st + '/>' +
          '<path d="' + hexP(60, 62, 30) + '" fill="' + GEM + '" stroke="' + p[0] + '" stroke-width="2"/>' +
          '<path d="M60 32L86 47M60 32L34 47M60 32L60 92M34 77L60 92L86 77" stroke="#fff" stroke-opacity=".28" stroke-width="1.2" fill="none"/>' +
          '<path d="M60 4L66 14L60 20L54 14Z" fill="' + GEM + '" stroke="' + p[3] + '"/>';
        break;
      case 'crystal':
        body = mirror('<path d="M48 30L30 2L52 22Z" fill="' + D + '"' + st + '/><path d="M42 44L4 22L44 34Z" fill="' + M + '"' + st + '/><path d="M40 62L2 64L42 70Z" fill="' + D + '"' + st + '/><path d="M44 80L20 104L50 88Z" fill="' + M + '"' + st + '/>') +
          '<path d="M60 2L72 30L60 40L48 30Z" fill="' + GEM + '"' + st + '/>' +
          '<path d="M36 32L60 24L84 32L88 62L60 112L32 62Z" fill="' + M + '"' + st + '/>' +
          '<path d="M44 38L60 32L76 38L78 62L60 98L42 62Z" fill="' + D + '"/>' +
          '<path d="M60 40L72 62L60 92L48 62Z" fill="' + GEM + '" stroke="#e6f6ff" stroke-width="1.2"/><path d="M60 40L60 92" stroke="#fff" stroke-opacity=".6"/>';
        break;
      case 'phoenix':
        body = mirror(wing.replace(/M42 56/, 'M42 50').replace('M40 60', 'M40 56')) +
          '<path d="M60 14L84 30L84 66Q84 86 60 98Q36 86 36 66L36 30Z" fill="' + M + '"' + st + '/>' +
          '<path d="M60 22L76 34L76 64Q76 80 60 90Q44 80 44 64L44 34Z" fill="' + D + '"/>' +
          '<path d="M60 34L65 50L82 50L68 60L73 77L60 67L47 77L52 60L38 50L55 50Z" fill="' + GEM + '" stroke="' + p[0] + '" stroke-width="1"/>' +
          '<path d="M22 92L98 92L92 104L98 116L22 116L28 104Z" fill="' + D + '"' + st + '/><text x="60" y="108" text-anchor="middle" font-size="9" font-weight="800" letter-spacing="2" fill="' + p[0] + '" font-family="system-ui,sans-serif">COSMIC</text>';
        break;
      case 'sun':
        var rays = ''; for (var k = 0; k < 16; k++) { var a = k * 22.5, L = k % 2 ? 50 : 58; rays += '<path d="M60 ' + (60 - L) + 'L64 34L56 34Z" fill="' + (k % 2 ? D : M) + '" transform="rotate(' + a + ' 60 60)"/>'; }
        body = rays + '<circle cx="60" cy="60" r="28" fill="' + M + '"' + st + '/><circle cx="60" cy="60" r="21" fill="' + D + '"/>' +
          '<path d="M66 46A16 16 0 1 0 66 74A12 12 0 1 1 66 46Z" fill="' + GEM + '"/>' + star4(70, 56, 6, p[0]);
        break;
      case 'laurel':
        var leaves = ''; for (var j = 0; j < 7; j++) { var ang = 200 + j * 20; leaves += '<ellipse cx="60" cy="14" rx="5" ry="11" fill="' + (j % 2 ? M : D) + '" stroke="' + p[3] + '" stroke-width="1" transform="rotate(' + ang + ' 60 60) rotate(-28 60 14)"/>'; }
        body = mirror(leaves) + '<circle cx="60" cy="60" r="30" fill="' + M + '"' + st + '/><circle cx="60" cy="60" r="23" fill="' + D + '"/>' +
          '<path d="M44 60C44 52 52 52 60 60C68 68 76 68 76 60C76 52 68 52 60 60C52 68 44 68 44 60Z" fill="none" stroke="' + GEM + '" stroke-width="4" stroke-linecap="round"/>';
        break;
      case 'eclipse':
        var cor = ''; for (var c = 0; c < 12; c++) cor += '<path d="M60 6L65 26L55 26Z" fill="' + M + '" opacity="' + (c % 2 ? '.6' : '1') + '" transform="rotate(' + (c * 30) + ' 60 60)"/>';
        body = '<circle cx="60" cy="60" r="44" fill="none" stroke="' + GEM + '" stroke-width="3" opacity=".7"/>' + cor +
          '<circle cx="60" cy="60" r="32" fill="' + D + '"' + st + '/><circle cx="60" cy="60" r="32" fill="none" stroke="' + GEM + '" stroke-width="3"/>' +
          '<circle cx="66" cy="56" r="24" fill="' + p[3] + '"/>' + star4(48, 70, 6, g[1]);
        break;
      default: // crown
        body = '<path d="M26 40L38 22L50 36L60 14L70 36L82 22L94 40L90 50L30 50Z" fill="' + M + '"' + st + '/>' +
          '<circle cx="38" cy="22" r="4" fill="' + GEM + '"/><circle cx="60" cy="14" r="5" fill="' + GEM + '"/><circle cx="82" cy="22" r="4" fill="' + GEM + '"/>' +
          '<path d="M30 52L90 52L90 74Q90 98 60 114Q30 98 30 74Z" fill="' + M + '"' + st + '/><path d="M38 58L82 58L82 74Q82 92 60 104Q38 92 38 74Z" fill="' + D + '"/>' +
          '<path d="M60 62L70 76L60 96L50 76Z" fill="' + GEM + '" stroke="#fff" stroke-opacity=".7"/>' + star4(60, 40, 6, '#fff');
    }
    return '<svg class="rp-emblem rp-emb-' + t.id + (opts.cls ? ' ' + opts.cls : '') + '" viewBox="0 0 120 120" role="img" aria-label="סמל ' + t.he + '">' + defs + '<g filter="url(#' + n + 's)">' + body + '</g></svg>';
  }
  function pips(level) {
    var inTier = ((Math.max(1, level) - 1) % 10) + 1, h = '';
    for (var k = 1; k <= 10; k++) h += '<i class="' + (k <= inTier ? 'on' : '') + '"></i>';
    return '<div class="rp-pips" aria-label="' + inTier + ' מתוך 10 בשלב">' + h + '</div>';
  }

  /* ================= RARITY + COSMETICS CATALOG ================= */
  var RAR = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
  var RAR_HE = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary', mythic: 'Mythic' };
  var RAR_PRICE = { common: 60, uncommon: 120, rare: 250, epic: 500, legendary: 1000, mythic: 2000 };
  var SLOTS = [
    { id: 'avatar', he: 'דמויות', group: 'avatar' }, { id: 'outfit', he: 'תלבושות וסקינים', group: 'avatar' }, { id: 'aura', he: 'הילות', group: 'avatar' }, { id: 'effect', he: 'אפקטים מיוחדים', group: 'avatar' },
    { id: 'frame', he: 'מסגרות', group: 'profile' }, { id: 'bg', he: 'רקעים', group: 'profile' }, { id: 'badge', he: 'סמלי פרופיל', group: 'profile' }, { id: 'lvfx', he: 'אפקט עליית רמה', group: 'profile' },
    { id: 'theme', he: 'ערכות עיצוב', group: 'themes' },
    { id: 'title', he: 'תארים', group: 'titles' }
  ];
  var SHOP_GROUPS = [['avatar', 'Avatar & Skins'], ['profile', 'Profile'], ['themes', 'Themes'], ['titles', 'Titles']];
  var AV = {
    wanderer: '<circle cx="32" cy="32" r="15"/><path d="M32 20L36 32L32 44L28 32Z" fill="currentColor" fill-opacity=".35"/><path d="M32 13v4M32 47v4M13 32h4M47 32h4"/>',
    scholar: '<path d="M14 22Q23 18 32 23Q41 18 50 22V44Q41 40 32 45Q23 40 14 44Z"/><path d="M32 23V45"/><path d="M40 12l1.4 3 3 1.4-3 1.4L40 21l-1.4-3-3-1.4 3-1.4z" fill="currentColor"/>',
    warrior: '<path d="M18 42Q17 17 32 15Q47 17 46 42L40 42L40 30L24 30L24 42Z"/><path d="M32 30V44M24 30H40"/><path d="M32 15V9"/>',
    monk: '<path d="M32 46C24 40 22 32 32 20C42 32 40 40 32 46Z"/><path d="M32 46C22 46 14 40 12 32C22 32 28 38 32 46ZM32 46C42 46 50 40 52 32C42 32 36 38 32 46Z"/>',
    ranger: '<path d="M20 14Q44 32 20 50"/><path d="M20 14V50"/><path d="M16 32H50M44 27L50 32L44 37"/>',
    alchemist: '<path d="M27 12H37M29 12V26L18 46Q16 51 22 51H42Q48 51 46 46L35 26V12"/><path d="M21 42H43" /><circle cx="28" cy="46" r="1.6" fill="currentColor"/><circle cx="35" cy="44" r="1.2" fill="currentColor"/>',
    knight: '<path d="M32 12L48 18V32Q48 46 32 53Q16 46 16 32V18Z"/><path d="M32 20V45M23 30H41"/>',
    sage: '<path d="M32 10L54 50H10Z"/><path d="M20 38Q32 26 44 38Q32 48 20 38Z"/><circle cx="32" cy="38" r="3.5" fill="currentColor"/>',
    phoenix: '<path d="M32 52C22 48 18 38 24 28C25 34 28 36 30 36C26 26 30 16 38 12C36 20 40 24 44 28C48 34 46 46 32 52Z"/><path d="M32 52C30 44 32 38 36 34"/>',
    sovereign: '<path d="M14 40L18 20L26 30L32 14L38 30L46 20L50 40Z"/><path d="M14 46H50"/><circle cx="32" cy="14" r="2" fill="currentColor"/><circle cx="18" cy="20" r="1.6" fill="currentColor"/><circle cx="46" cy="20" r="1.6" fill="currentColor"/>'
  };
  function avatarSvg(id) { return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (AV[id] || AV.wanderer) + '</svg>'; }
  var BADGE = {
    sprout: '<path d="M12 21V11M12 11C12 6 8 4 4 4C4 9 7 11 12 11ZM12 13C12 8 16 6 20 6C20 11 17 13 12 13Z"/>',
    flame: '<path d="M12 21C7 19 6 14 9 10C9 13 11 14 12 14C10 10 12 5 15 3C15 7 18 9 18 13C18 18 15 21 12 21Z"/>',
    book: '<path d="M4 6Q8 4 12 6Q16 4 20 6V19Q16 17 12 19Q8 17 4 19Z M12 6V19"/>',
    bolt: '<path d="M13 2L5 13H11L10 22L19 10H13Z"/>',
    diamond: '<path d="M6 4H18L22 9L12 21L2 9Z M2 9H22 M9 4L12 21L15 4"/>',
    crown: '<path d="M3 17L5 7L9 11L12 5L15 11L19 7L21 17Z M3 20H21"/>'
  };
  function badgeSvg(id) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' + (BADGE[id] || '') + '</svg>'; }
  // light / dark variable sets. 'classic' = the app's original colours (no overrides)
  var THEMES = {
    sand: { l: { bg: '#f5efe4', surface: '#fffcf6', 'surface-2': '#f0e9dc', 'surface-3': '#e6dccb', border: 'rgba(74,56,28,.10)', 'border-strong': 'rgba(74,56,28,.18)', text: '#2c2418', 'text-soft': '#6e624f', 'text-faint': '#a1957f', accent: '#a26a37', 'accent-ink': '#fffaf1', 'accent-2': '#b8892f', 'accent-2-ink': '#fff', shadow: 'rgba(74,56,28,.12)', glass: 'rgba(255,252,246,.6)' },
            d: { bg: '#1a1611', surface: '#221d16', 'surface-2': '#2a241b', 'surface-3': '#352d22', border: 'rgba(255,236,200,.08)', 'border-strong': 'rgba(255,236,200,.15)', text: '#f2eadb', 'text-soft': '#b4a68d', 'text-faint': '#7d715d', accent: '#d6a266', 'accent-ink': '#2a1a08', 'accent-2': '#cfa54e', 'accent-2-ink': '#2a1a04' } },
    sage: { l: { bg: '#f1f2ea', surface: '#fcfdf8', 'surface-2': '#e9ece0', 'surface-3': '#dde2d2', border: 'rgba(40,56,30,.10)', 'border-strong': 'rgba(40,56,30,.18)', text: '#212a1c', 'text-soft': '#5c6a52', 'text-faint': '#97a28c', accent: '#5f7f4f', 'accent-ink': '#fff', 'accent-2': '#a8873a', 'accent-2-ink': '#fff' },
            d: { bg: '#141812', surface: '#1b2018', 'surface-2': '#22291e', 'surface-3': '#2c3427', border: 'rgba(220,240,200,.08)', 'border-strong': 'rgba(220,240,200,.15)', text: '#ecf0e4', 'text-soft': '#a3b096', 'text-faint': '#6f7b64', accent: '#9cc283', 'accent-ink': '#132008', 'accent-2': '#d1b061', 'accent-2-ink': '#231a04' } },
    rose: { l: { bg: '#f7efec', surface: '#fffaf8', 'surface-2': '#f2e5e0', 'surface-3': '#e9d6cf', border: 'rgba(80,36,28,.10)', 'border-strong': 'rgba(80,36,28,.18)', text: '#2e1f1b', 'text-soft': '#77584f', 'text-faint': '#ae9189', accent: '#b0604c', 'accent-ink': '#fff', 'accent-2': '#b48536', 'accent-2-ink': '#fff' },
            d: { bg: '#1c1413', surface: '#251b19', 'surface-2': '#2e221f', 'surface-3': '#3a2b27', border: 'rgba(255,220,210,.08)', 'border-strong': 'rgba(255,220,210,.15)', text: '#f6e9e5', 'text-soft': '#c19e95', 'text-faint': '#86685f', accent: '#e39079', 'accent-ink': '#2b0f08', 'accent-2': '#d6aa5c', 'accent-2-ink': '#2a1a04' } },
    ink: { l: { bg: '#f3efe6', surface: '#fbf8f1', 'surface-2': '#ece6da', 'surface-3': '#e0d8c8', border: 'rgba(30,34,50,.10)', 'border-strong': 'rgba(30,34,50,.18)', text: '#1d2233', 'text-soft': '#545b72', 'text-faint': '#9196a6', accent: '#2f4a7a', 'accent-ink': '#fff', 'accent-2': '#a67c2e', 'accent-2-ink': '#fff' },
            d: { bg: '#11131b', surface: '#181b26', 'surface-2': '#1f2331', 'surface-3': '#292e3f', border: 'rgba(230,225,210,.08)', 'border-strong': 'rgba(230,225,210,.15)', text: '#eeeadf', 'text-soft': '#a6a495', 'text-faint': '#6c6b62', accent: '#8fb0e8', 'accent-ink': '#0d1630', 'accent-2': '#d3ab5f', 'accent-2-ink': '#2a1a04' } },
    ember: { l: { bg: '#f6eee3', surface: '#fffaf2', 'surface-2': '#f1e4d2', 'surface-3': '#e8d5bc', border: 'rgba(90,40,10,.10)', 'border-strong': 'rgba(90,40,10,.18)', text: '#2d1c10', 'text-soft': '#7a5a40', 'text-faint': '#b29579', accent: '#c0542a', 'accent-ink': '#fff', 'accent-2': '#c08a20', 'accent-2-ink': '#fff' },
             d: { bg: '#1a120c', surface: '#231912', 'surface-2': '#2d2017', 'surface-3': '#3a2a1e', border: 'rgba(255,215,180,.08)', 'border-strong': 'rgba(255,215,180,.15)', text: '#f7eadc', 'text-soft': '#c4a383', 'text-faint': '#8a6d54', accent: '#f08a52', 'accent-ink': '#2b1004', 'accent-2': '#e0b04f', 'accent-2-ink': '#2a1a04' } },
    aurora: { l: { bg: '#f2efe9', surface: '#fdfbf7', 'surface-2': '#ebe6f0', 'surface-3': '#ddd6e8', border: 'rgba(50,30,80,.10)', 'border-strong': 'rgba(50,30,80,.18)', text: '#231d33', 'text-soft': '#625a78', 'text-faint': '#9d97ad', accent: '#6f4fc0', 'accent-ink': '#fff', 'accent-2': '#c0623a', 'accent-2-ink': '#fff' },
              d: { bg: '#120f1c', surface: '#1a1627', 'surface-2': '#221d33', 'surface-3': '#2c2641', border: 'rgba(230,215,255,.08)', 'border-strong': 'rgba(230,215,255,.16)', text: '#efeaf8', 'text-soft': '#aea4c6', 'text-faint': '#736a8c', accent: '#b49cff', 'accent-ink': '#1a0e3a', 'accent-2': '#ff9e7a', 'accent-2-ink': '#2b1004' } }
  };
  var THEME_SWATCH = { classic: ['#f3f5fa', '#0e9c8f', '#b3771c'], sand: ['#f5efe4', '#a26a37', '#b8892f'], sage: ['#f1f2ea', '#5f7f4f', '#a8873a'], rose: ['#f7efec', '#b0604c', '#b48536'], ink: ['#f3efe6', '#2f4a7a', '#a67c2e'], ember: ['#f6eee3', '#c0542a', '#c08a20'], aurora: ['#f2efe9', '#6f4fc0', '#c0623a'] };
  function I(id, slot, name, rarity, extra) { var o = { id: id, slot: slot, name: name, rarity: rarity, price: RAR_PRICE[rarity] }; for (var k in extra || {}) o[k] = extra[k]; return o; }
  var ITEMS = [
    I('av_wanderer', 'avatar', 'הנודד', 'common', { v: 'wanderer', free: true }), I('av_scholar', 'avatar', 'המלומד', 'common', { v: 'scholar' }), I('av_warrior', 'avatar', 'הלוחם', 'uncommon', { v: 'warrior' }),
    I('av_monk', 'avatar', 'הנזיר', 'uncommon', { v: 'monk' }), I('av_ranger', 'avatar', 'הסייר', 'rare', { v: 'ranger' }), I('av_alchemist', 'avatar', 'האלכימאי', 'rare', { v: 'alchemist' }),
    I('av_knight', 'avatar', 'האביר', 'epic', { v: 'knight' }), I('av_sage', 'avatar', 'החכם', 'epic', { v: 'sage' }), I('av_phoenix', 'avatar', 'עוף החול', 'legendary', { v: 'phoenix' }), I('av_sovereign', 'avatar', 'הריבון', 'mythic', { v: 'sovereign' }),
    I('of_linen', 'outfit', 'פשתן', 'common', { v: 'linen', free: true }), I('of_leather', 'outfit', 'עור', 'uncommon', { v: 'leather' }), I('of_steel', 'outfit', 'שריון פלדה', 'rare', { v: 'steel' }),
    I('of_robe', 'outfit', 'גלימת מלומד', 'epic', { v: 'robe' }), I('of_royal', 'outfit', 'מלכותי', 'legendary', { v: 'royal' }), I('of_shadow', 'outfit', 'גלימת צל', 'mythic', { v: 'shadow' }),
    I('au_ember', 'aura', 'גחלים', 'uncommon', { v: 'ember' }), I('au_frost', 'aura', 'כפור', 'rare', { v: 'frost' }), I('au_verdant', 'aura', 'ירוק עד', 'rare', { v: 'verdant' }),
    I('au_arcane', 'aura', 'ארקנה', 'epic', { v: 'arcane' }), I('au_solar', 'aura', 'סולארי', 'legendary', { v: 'solar' }), I('au_prism', 'aura', 'פריזמה', 'mythic', { v: 'prism' }),
    I('fx_dust', 'effect', 'אבק זהב', 'uncommon', { v: 'dust' }), I('fx_embers', 'effect', 'ניצוצות', 'rare', { v: 'embers' }), I('fx_snow', 'effect', 'פתיתים', 'epic', { v: 'snow' }), I('fx_stars', 'effect', 'אבק כוכבים', 'legendary', { v: 'stars' }),
    I('fr_simple', 'frame', 'קו דק', 'common', { v: 'simple', free: true }), I('fr_bronze', 'frame', 'פיליגרן ארד', 'uncommon', { v: 'bronze' }), I('fr_silver', 'frame', 'כסף מוברש', 'rare', { v: 'silver' }),
    I('fr_runic', 'frame', 'רוני', 'epic', { v: 'runic' }), I('fr_gilded', 'frame', 'מוזהב', 'legendary', { v: 'gilded' }), I('fr_celestial', 'frame', 'שמימי', 'mythic', { v: 'celestial' }),
    I('bg_cream', 'bg', 'קרם', 'common', { v: 'cream', free: true }), I('bg_parchment', 'bg', 'קלף', 'uncommon', { v: 'parchment' }), I('bg_dusk', 'bg', 'דמדומים', 'rare', { v: 'dusk' }),
    I('bg_forest', 'bg', 'יער', 'epic', { v: 'forest' }), I('bg_night', 'bg', 'שמי לילה', 'legendary', { v: 'night' }), I('bg_aurora', 'bg', 'זוהר צפוני', 'mythic', { v: 'aurora' }),
    I('bd_sprout', 'badge', 'נבט', 'common', { v: 'sprout' }), I('bd_flame', 'badge', 'להבה', 'uncommon', { v: 'flame' }), I('bd_book', 'badge', 'ספר', 'uncommon', { v: 'book' }),
    I('bd_bolt', 'badge', 'ברק', 'rare', { v: 'bolt' }), I('bd_diamond', 'badge', 'יהלום', 'epic', { v: 'diamond' }), I('bd_crown', 'badge', 'כתר', 'legendary', { v: 'crown' }),
    I('lv_confetti', 'lvfx', 'קונפטי', 'common', { v: 'confetti', free: true }), I('lv_gold', 'lvfx', 'גשם זהב', 'rare', { v: 'gold' }), I('lv_burst', 'lvfx', 'פיצוץ כוכבים', 'epic', { v: 'burst' }), I('lv_cosmic', 'lvfx', 'טבעות קוסמיות', 'legendary', { v: 'cosmic' }),
    I('th_classic', 'theme', 'קלאסי (המקורי)', 'common', { v: 'classic', free: true }), I('th_sand', 'theme', 'חול ושמנת', 'common', { v: 'sand', free: true }), I('th_sage', 'theme', 'מרווה ופשתן', 'uncommon', { v: 'sage' }),
    I('th_rose', 'theme', 'חימר ורד', 'rare', { v: 'rose' }), I('th_ink', 'theme', 'קלף ודיו', 'epic', { v: 'ink' }), I('th_ember', 'theme', 'גחלת', 'legendary', { v: 'ember' }), I('th_aurora', 'theme', 'זוהר', 'mythic', { v: 'aurora' }),
    I('ti_steady', 'title', 'המתמיד', 'common'), I('ti_keeper', 'title', 'שומר השגרה', 'uncommon'), I('ti_dawn', 'title', 'אמן הבוקר', 'rare'), I('ti_time', 'title', 'אדון הזמן', 'epic'),
    I('ti_legend', 'title', 'אגדה חיה', 'legendary'), I('ti_immortal', 'title', 'בן אלמוות', 'mythic'),
    I('ti_boss', 'title', 'קוטל הבוסים', 'epic', { ach: 'boss_1' }), I('ti_hunter', 'title', 'צייד אוצרות', 'rare', { ach: 'chest_10' }), I('ti_owl', 'title', 'ינשוף לילה', 'epic', { ach: 'night_owl' }),
    I('ti_collector', 'title', 'האספן', 'legendary', { ach: 'collector_20' }), I('ti_poly', 'title', 'רב־תחומי', 'legendary', { ach: 'skill_all3' }), I('ti_unstop', 'title', 'בלתי ניתן לעצירה', 'mythic', { ach: 'streak_30', classic: true }),
    I('ti_int', 'title', 'החכם', 'rare', { skill: 'int' }), I('ti_fit', 'title', 'הלוחם', 'rare', { skill: 'fit' }), I('ti_disc', 'title', 'הממושמע', 'rare', { skill: 'disc' }), I('ti_prod', 'title', 'היצרן', 'rare', { skill: 'prod' }), I('ti_cons', 'title', 'הבלתי שביר', 'rare', { skill: 'cons' })
  ];
  var ITEM = {}; ITEMS.forEach(function (it) { ITEM[it.id] = it; });
  function locked(it) { return !!(it.ach || it.skill); }
  function owns(id) {
    var it = ITEM[id]; if (!it) return false;
    if (it.free || R().owned[id]) return true;
    if (it.ach) return !!(R().ach[it.ach] || (((S().gam || {}).achievements || {})[it.ach]));
    if (it.skill) return skills()[it.skill].nodes >= 5;
    return false;
  }
  function equippedItem(slot) { var id = R().equipped[slot]; return id && owns(id) ? ITEM[id] : null; }
  function eqv(slot, def) { var it = equippedItem(slot); return it ? it.v : def; }
  function itemPreview(it) {
    var s = it.slot, v = it.v;
    if (s === 'avatar') return '<div class="rp-av rp-of-linen"><span class="rp-av-in">' + avatarSvg(v) + '</span></div>';
    if (s === 'outfit') return '<div class="rp-av rp-of-' + v + '"><span class="rp-av-in">' + avatarSvg(eqv('avatar', 'wanderer')) + '</span></div>';
    if (s === 'aura') return '<div class="rp-av-wrap rp-au-' + v + '"><div class="rp-av rp-of-linen"><span class="rp-av-in">' + avatarSvg(eqv('avatar', 'wanderer')) + '</span></div></div>';
    if (s === 'effect') return '<div class="rp-prev-box rp-bg-cream"><div class="rp-fx rp-fx-' + v + '"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>';
    if (s === 'frame') return '<div class="rp-prev-box rp-bg-cream rp-fr-' + v + '"></div>';
    if (s === 'bg') return '<div class="rp-prev-box rp-bg-' + v + '"></div>';
    if (s === 'badge') return '<div class="rp-badge-prev">' + badgeSvg(v) + '</div>';
    if (s === 'lvfx') return '<div class="rp-prev-box rp-bg-cream rp-lvp rp-lvp-' + v + '"><b>LV</b></div>';
    if (s === 'theme') { var w = THEME_SWATCH[v]; return '<div class="rp-swatch" style="background:' + w[0] + '"><i style="background:' + w[1] + '"></i><i style="background:' + w[2] + '"></i></div>'; }
    return '<div class="rp-title-prev">« ' + esc(it.name) + ' »</div>';
  }

  /* ================= DATA FROM THE EXISTING APP ================= */
  function tasksOf(k) { var l = (S().tasksByDate || {})[k]; return Array.isArray(l) ? l.slice().sort(function (a, b) { return String(a.time).localeCompare(String(b.time)); }) : []; }
  function toMin(t) { var p = String(t || '0:0').split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  function durOf(t, list) { try { return G().taskMinutes(t, list); } catch (e) { var i = list.indexOf(t), n = list[i + 1]; return n ? Math.max(5, Math.min(120, toMin(n.time) - toMin(t.time))) : 15; } }
  function dayInfo(k) {
    var list = tasksOf(k), done = list.filter(function (t) { return t.done; });
    var morning = list.filter(function (t) { return toMin(t.time) < 720; });
    var studyMin = 0; done.forEach(function (t) { if (t.category === 'learning') studyMin += durOf(t, list); });
    var habits = 0, hl = S().habitLog || {}; Object.keys(hl).forEach(function (h) { if (hl[h] && hl[h][k]) habits++; });
    var g = S().gam || {}, combo = g.combo && g.combo.dateKey === k ? g.combo.count : 0;
    return {
      total: list.length, done: done.length,
      morningTotal: morning.length, morningDone: morning.filter(function (t) { return t.done; }).length,
      fitTotal: list.filter(function (t) { return t.category === 'fitness'; }).length, fitDone: done.filter(function (t) { return t.category === 'fitness'; }).length,
      learnTotal: list.filter(function (t) { return t.category === 'learning'; }).length, studyMin: studyMin,
      healthTotal: list.filter(function (t) { return t.category === 'health'; }).length, healthDone: done.filter(function (t) { return t.category === 'health'; }).length,
      habits: habits, combo: combo
    };
  }
  function bonusesOf(k) { var b = ((S().gam || {}).dailyBonuses || {})[k]; return b || {}; }
  function streakLog() { return ((S().gam || {}).streak || {}).log || {}; }
  function successDay(k) { var v = streakLog()[k]; return v === 'success' || v === 'perfect'; }
  function weekStart(k) { return addDays(k, -parse(k).getDay()); } // Sunday
  function weekKey(k) { return G().isoWeekKey(parse(weekStart(k))); }

  /* ================= PASSIVE BOOSTERS ================= */
  // costs rise every level; caps live in the core (all bonus sources together max +60%)
  var BOOSTERS = [
    { id: 'xpBoost', grp: 'reward', name: 'XP Booster', he: 'יותר XP מכל משימה', ic: 'zap', max: 5, per: 5, unit: '% XP', costs: [150, 300, 520, 800, 1200], lvl: 1 },
    { id: 'coinMag', grp: 'reward', name: 'Coin Magnet', he: 'יותר מטבעות מכל משימה (בנוסף למגנט שבשדרוגים)', ic: 'wallet', max: 5, per: 5, unit: '% מטבעות', costs: [140, 280, 480, 750, 1100], lvl: 1 },
    { id: 'questMaster', grp: 'reward', name: 'Quest Master', he: 'יותר XP ממשימות יומיות ו-Boss', ic: 'target', max: 5, per: 8, unit: '% XP', costs: [160, 320, 540, 820, 1200], lvl: 2 },
    { id: 'milestone', grp: 'reward', name: 'Milestone Bonus', he: 'יותר מטבעות מאבני דרך של רצף ותיבות', ic: 'flag', max: 5, per: 8, unit: '% מטבעות', costs: [150, 300, 500, 780, 1150], lvl: 3 },
    { id: 'firstTask', grp: 'reward', name: 'First Task Bonus', he: 'בונוס על המשימה הראשונה בכל יום', ic: 'sun', max: 5, per: 8, unit: ' XP + מטבעות', costs: [120, 240, 400, 620, 900], lvl: 1 },
    { id: 'achBonus', grp: 'reward', name: 'Achievement Bonus', he: 'יותר XP מהישגים', ic: 'trophy', max: 5, per: 10, unit: '% XP', costs: [140, 280, 460, 700, 1000], lvl: 3 },
    { id: 'dailyBoost', grp: 'reward', name: 'Daily Reward Boost', he: 'פרס כניסה יומי גדול יותר', ic: 'calendar', max: 5, per: 10, unit: '% מטבעות', costs: [120, 240, 400, 600, 880], lvl: 2 },
    { id: 'comboBonus', grp: 'reward', name: 'Combo Bonus', he: 'יותר XP על רצף משימות ברצף', ic: 'spark', max: 5, per: 6, unit: '% XP', costs: [130, 260, 430, 660, 950], lvl: 4 },
    { id: 'streakBonus', grp: 'prog', name: 'Streak Bonus', he: 'יותר XP מבונוסים יומיים כשהרצף 3+ ימים', ic: 'flame', max: 5, per: 5, unit: '% XP', costs: [150, 300, 500, 760, 1100], lvl: 3 },
    { id: 'levelReward', grp: 'prog', name: 'Level Reward', he: 'יותר מטבעות בכל עליית רמה', ic: 'crown', max: 5, per: 10, unit: '% מטבעות', costs: [150, 300, 500, 760, 1100], lvl: 2 },
    { id: 'weekend', grp: 'prog', name: 'Weekend Boost', he: 'בונוס XP ומטבעות בשישי ושבת', ic: 'glow', max: 5, per: 5, unit: '%', costs: [130, 260, 430, 660, 950], lvl: 5 },
    { id: 'lucky', grp: 'prog', name: 'Lucky Reward', he: 'סיכוי לבונוס 5–15 מטבעות על משימה (עד פעמיים ביום)', ic: 'star', max: 5, per: 3, unit: '% סיכוי', costs: [160, 320, 520, 800, 1150], lvl: 4 },
    { id: 'bonusBoss', grp: 'prog', name: 'Bonus Challenges', he: 'פותח Boss נוסף בכל שבוע', ic: 'target', max: 1, per: 1, unit: ' Boss נוסף', costs: [600], lvl: 8 },
    { id: 'hunter', grp: 'prog', name: 'Milestone Hunter', he: 'פותח 3 אבני דרך מיוחדות עם תיבות', ic: 'flag', max: 1, per: 3, unit: ' אבני דרך', costs: [500], lvl: 6 },
    { id: 'doubleXP', grp: 'special', name: 'Double XP Event', he: 'הפעלה ידנית של XP כפול (פעם ב-3 ימים)', ic: 'zap', max: 3, per: 15, unit: ' דק׳ נוספות', costs: [400, 700, 1000], lvl: 5, base: 30 },
    { id: 'reroll', grp: 'special', name: 'Quest Reroll', he: 'החלפת משימה יומית', ic: 'reset', max: 3, per: 1, unit: ' החלפות ביום', costs: [150, 350, 600], lvl: 2 },
    { id: 'collector', grp: 'special', name: 'Reward Collector', he: 'אוסף אוטומטית משימות יומיות ופרס יומי', ic: 'check', max: 1, per: 1, unit: '', costs: [450], lvl: 4 },
    { id: 'shield', grp: 'special', name: 'Streak Shield', he: 'הגנה חד־פעמית על הרצף (נכנס למלאי, אחד בכל פעם)', ic: 'flame', max: 0, consumable: true, costs: [400], lvl: 3 },
    { id: 'slot', grp: 'special', name: 'Extra Quest Slot', he: 'מקום נוסף למשימה יומית', ic: 'plus', max: 2, per: 1, unit: ' משימות', costs: [350, 800], lvl: 6 }
  ];
  var BGRP = [['reward', 'Reward Boosters'], ['prog', 'Progression Boosters'], ['special', 'Special Upgrades']];
  var BOOST = {}; BOOSTERS.forEach(function (b) { BOOST[b.id] = b; });
  function bl(id) { return Math.max(0, Math.min((BOOST[id] || {}).max || 0, +R().boosters[id] || 0)); }
  function isWeekend() { var d = new Date().getDay(); return d === 5 || d === 6; }

  /* ================= SKILL TREE ================= */
  var DOMAINS = [
    { id: 'disc', name: 'Discipline', he: 'משמעת', color: '#a26a37', cats: ['personal', 'health'], perk: 'XP על משימות אישיות ובריאות', nodes: ['השכמה', 'סדר', 'ריסון', 'שליטה עצמית', 'ברזל'] },
    { id: 'int', name: 'Intelligence', he: 'אינטליגנציה', color: '#4f6fa8', cats: ['learning'], perk: 'XP על למידה', nodes: ['סקרנות', 'ריכוז', 'זיכרון', 'הבנה', 'חוכמה'] },
    { id: 'fit', name: 'Fitness', he: 'כושר', color: '#b25a4a', cats: ['fitness'], perk: 'XP על אימונים', nodes: ['תנועה', 'כוח', 'סיבולת', 'זריזות', 'עוצמה'] },
    { id: 'prod', name: 'Productivity', he: 'פרודוקטיביות', color: '#6f8a4f', cats: ['hobby', 'social', 'glowup'], perk: 'מטבעות מכל משימה', nodes: ['תכנון', 'ביצוע', 'זרימה', 'יעילות', 'מומחיות'] },
    { id: 'cons', name: 'Consistency', he: 'התמדה', color: '#8a5fb0', cats: [], perk: 'XP מבונוסים יומיים', nodes: ['הרגל', 'קצב', 'עקביות', 'חוסן', 'נצחיות'] }
  ];
  var NODE_AT = [2, 4, 6, 8, 10];
  function skillNeed(n) { return Math.round(60 * Math.pow(n, 1.35)); }
  function skillLevel(xp) { var lv = 1, rem = xp; while (lv < 20 && rem >= skillNeed(lv)) { rem -= skillNeed(lv); lv++; } return { lv: lv, into: rem, need: skillNeed(lv), pct: lv >= 20 ? 100 : Math.round(rem / skillNeed(lv) * 100) }; }
  var skillCache = null, skillCacheAt = 0;
  function skills() {
    if (skillCache && Date.now() - skillCacheAt < 4000) return skillCache;
    var xp = { disc: 0, int: 0, fit: 0, prod: 0, cons: 0 }, tbd = S().tasksByDate || {};
    Object.keys(tbd).forEach(function (k) {
      (tbd[k] || []).forEach(function (t) {
        if (!t.done) return;
        var d = 'prod'; DOMAINS.forEach(function (D) { if (D.cats.indexOf(t.category) >= 0) d = D.id; });
        xp[d] += 10;
        if (toMin(t.time) < 480) xp.disc += 4; // early start
        if (t.importance === 'important' || t.importance === 'challenging') xp.prod += 4;
      });
    });
    var log = streakLog(); Object.keys(log).forEach(function (k) { if (log[k] === 'success') xp.cons += 15; if (log[k] === 'perfect') xp.cons += 25; });
    var hl = S().habitLog || {}; Object.keys(hl).forEach(function (h) { xp.disc += Object.keys(hl[h] || {}).length * 3; });
    xp.cons += (((S().gam || {}).streak || {}).longest || 0) * 5;
    var out = {}; DOMAINS.forEach(function (D) { var L = skillLevel(xp[D.id]); out[D.id] = { xp: xp[D.id], lv: L.lv, into: L.into, need: L.need, pct: L.pct, nodes: NODE_AT.filter(function (n) { return L.lv >= n; }).length }; });
    skillCache = out; skillCacheAt = Date.now();
    return out;
  }

  // the core sums these bonus fractions and caps them at +60%
  function xpMod(base, kind, meta) {
    var b = 0, sk = skills();
    if (kind === 'task') {
      b += bl('xpBoost') * 0.05;
      if (meta.category === 'learning') b += sk.int.nodes * 0.015;
      if (meta.category === 'fitness') b += sk.fit.nodes * 0.015;
      if (meta.category === 'personal' || meta.category === 'health') b += sk.disc.nodes * 0.015;
    }
    if (kind === 'quest' || kind === 'boss') b += bl('questMaster') * 0.08;
    if (kind === 'achievement') b += bl('achBonus') * 0.10;
    if (kind === 'combo') b += bl('comboBonus') * 0.06;
    if (kind === 'bonus') { b += sk.cons.nodes * 0.02; if ((((S().gam || {}).streak || {}).current || 0) >= 3) b += bl('streakBonus') * 0.05; }
    if ((kind === 'task' || kind === 'bonus') && isWeekend()) b += bl('weekend') * 0.05;
    return b;
  }
  function coinMod(base, kind) {
    var b = 0;
    if (kind === 'task') { b += bl('coinMag') * 0.05 + skills().prod.nodes * 0.015; if (isWeekend()) b += bl('weekend') * 0.05; }
    if (kind === 'streak' || kind === 'chest') b += bl('milestone') * 0.08;
    if (kind === 'levelup_coins') b += bl('levelReward') * 0.10;
    if (kind === 'daily') b += bl('dailyBoost') * 0.10;
    return b;
  }

  /* ================= TREASURE CHESTS ================= */
  var CHESTS = {
    bronze: { he: 'תיבת ארד', rar: 'uncommon', coins: [15, 40], item: 0.2, pool: [['common', 0.7], ['uncommon', 0.3]] },
    silver: { he: 'תיבת כסף', rar: 'rare', coins: [40, 90], item: 0.3, pool: [['uncommon', 0.6], ['rare', 0.4]] },
    gold: { he: 'תיבת זהב', rar: 'epic', coins: [90, 180], item: 0.35, pool: [['rare', 0.6], ['epic', 0.4]] },
    legendary: { he: 'תיבה אגדית', rar: 'legendary', coins: [200, 400], item: 0.45, pool: [['epic', 0.6], ['legendary', 0.32], ['mythic', 0.08]] }
  };
  var CHEST_TINT = { bronze: ['#e7b07a', '#9a5f2c'], silver: ['#eef1f5', '#8d97a3'], gold: ['#ffe08a', '#c38a1b'], legendary: ['#ffb27a', '#7b3fe4'] };
  function chestSvg(tier, open) {
    var c = CHEST_TINT[tier] || CHEST_TINT.bronze, n = 'rpc' + (++gid);
    return '<svg class="rp-chest-svg' + (open ? ' open' : '') + '" viewBox="0 0 120 100" aria-hidden="true"><defs><linearGradient id="' + n + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient>' +
      '<linearGradient id="' + n + 'w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a32"/><stop offset="1" stop-color="#4e2f17"/></linearGradient></defs>' +
      '<ellipse class="rp-chest-glow" cx="60" cy="52" rx="40" ry="22" fill="' + c[0] + '" opacity="0"/>' +
      '<rect x="16" y="48" width="88" height="44" rx="6" fill="url(#' + n + 'w)" stroke="#3a210e" stroke-width="2"/>' +
      '<rect x="16" y="48" width="88" height="8" fill="url(#' + n + ')"/><rect x="16" y="84" width="88" height="8" rx="3" fill="url(#' + n + ')"/>' +
      '<rect x="26" y="48" width="8" height="44" fill="url(#' + n + ')"/><rect x="86" y="48" width="8" height="44" fill="url(#' + n + ')"/>' +
      '<g class="rp-chest-lid"><path d="M16 50V34Q16 14 60 14Q104 14 104 34V50Z" fill="url(#' + n + 'w)" stroke="#3a210e" stroke-width="2"/>' +
      '<path d="M26 50V30Q28 18 34 17V50Z M86 50V17Q92 18 94 30V50Z" fill="url(#' + n + ')"/><path d="M16 44H104V50H16Z" fill="url(#' + n + ')"/></g>' +
      '<rect x="52" y="42" width="16" height="20" rx="3" fill="url(#' + n + ')" stroke="#3a210e" stroke-width="1.5"/><circle cx="60" cy="51" r="2.6" fill="#3a210e"/></svg>';
  }
  function giveChest(id, tier, src) {
    var r = R(); if (r.chests[id]) return false;
    r.chests[id] = { tier: tier, src: src || '', at: Date.now(), opened: false };
    save(); toastQ('🎁 קיבלת ' + CHESTS[tier].he + (src ? ' · ' + src : ''));
    return true;
  }
  function chestRoll(id) {
    var c = R().chests[id], def = CHESTS[c.tier], rnd = rng('chest|' + id);
    var coins = Math.round(def.coins[0] + rnd() * (def.coins[1] - def.coins[0]));
    if (rnd() < def.item) {
      var x = rnd(), acc = 0, rar = def.pool[0][0];
      for (var i = 0; i < def.pool.length; i++) { acc += def.pool[i][1]; if (x <= acc) { rar = def.pool[i][0]; break; } }
      var cand = ITEMS.filter(function (it) { return it.rarity === rar && !locked(it) && !owns(it.id); });
      if (cand.length) return { type: 'item', id: cand[Math.floor(rnd() * cand.length)].id };
    }
    return { type: 'coins', amount: coins };
  }
  function openChest(id) {
    var r = R(), c = r.chests[id]; if (!c || c.opened) return null;
    var rew = chestRoll(id);
    if (rew.type === 'item') r.owned[rew.id] = true;
    else { var g = G().grantCoinsOnce('chest:' + id, rew.amount, 'chest', { tier: c.tier }); if (g) rew.amount = g.amount; }
    c.opened = true; c.reward = rew; c.openedAt = Date.now(); r.flags.chestsOpened = (r.flags.chestsOpened || 0) + 1;
    save();
    return rew;
  }

  /* ================= DAILY QUESTS ================= */
  var QUESTS = [
    { id: 't3', he: 'השלם 3 משימות', xp: 30, c: 8, tgt: function () { return 3; }, cur: function (d) { return d.done; }, ok: function (d) { return d.total >= 3; } },
    { id: 't5', he: 'השלם 5 משימות', xp: 50, c: 12, tgt: function () { return 5; }, cur: function (d) { return d.done; }, ok: function (d) { return d.total >= 5; } },
    { id: 't8', he: 'השלם 8 משימות', xp: 80, c: 18, big: true, tgt: function () { return 8; }, cur: function (d) { return d.done; }, ok: function (d) { return d.total >= 10; } },
    { id: 'morning', he: 'השלם את שגרת הבוקר', xp: 60, c: 15, tgt: function (d) { return d.morningTotal; }, cur: function (d) { return d.morningDone; }, ok: function (d) { return d.morningTotal >= 2; } },
    { id: 'workout', he: 'סיים אימון', xp: 60, c: 15, tgt: function () { return 1; }, cur: function (d) { return d.fitDone; }, ok: function (d) { return d.fitTotal >= 1; } },
    { id: 'study', he: 'למד 30 דקות', xp: 50, c: 12, unit: 'דק׳', tgt: function () { return 30; }, cur: function (d) { return d.studyMin; }, ok: function (d) { return d.learnTotal >= 1; } },
    { id: 'all', he: 'השלם את כל המשימות היום', xp: 120, c: 30, big: true, tgt: function (d) { return d.total; }, cur: function (d) { return d.done; }, ok: function (d) { return d.total >= 3; } },
    { id: 'half', he: 'השלם חצי מהיום', xp: 40, c: 10, tgt: function (d) { return Math.ceil(d.total / 2); }, cur: function (d) { return d.done; }, ok: function (d) { return d.total >= 4; } },
    { id: 'habits', he: 'סמן 3 הרגלים', xp: 40, c: 10, tgt: function () { return 3; }, cur: function (d) { return d.habits; }, ok: function () { return true; } },
    { id: 'combo', he: 'קומבו: 5 משימות ברצף', xp: 45, c: 12, tgt: function () { return 5; }, cur: function (d) { return Math.min(d.combo, d.done); }, ok: function (d) { return d.total >= 5; } },
    { id: 'health', he: 'שתי משימות בריאות', xp: 35, c: 8, tgt: function () { return 2; }, cur: function (d) { return d.healthDone; }, ok: function (d) { return d.healthTotal >= 2; } }
  ];
  var QUEST = {}; QUESTS.forEach(function (q) { QUEST[q.id] = q; });
  function questSlots() { return 3 + bl('slot'); }
  function questDay(k) {
    // today's schedule is created lazily: make sure it exists before choosing quests from it
    if (k === tk()) { try { api().schedule.todayTasks(); } catch (e) {} }
    var r = R(), d = dayInfo(k), qd = r.quests[k];
    if (!qd) {
      qd = r.quests[k] = { ids: [], claimed: {}, rerolls: 0 };
      var cand = QUESTS.filter(function (q) { return q.ok(d); }), rnd = rng('quests|' + k);
      var bigs = cand.filter(function (q) { return q.big; }), small = cand.filter(function (q) { return !q.big; });
      if (bigs.length) qd.ids.push(bigs[Math.floor(rnd() * bigs.length)].id);
      while (qd.ids.length < 3 && small.length) qd.ids.push(small.splice(Math.floor(rnd() * small.length), 1)[0].id);
      // prune old days so the save stays small
      Object.keys(r.quests).forEach(function (x) { if (x < addDays(k, -60)) delete r.quests[x]; });
      save();
    }
    // extra slots bought later are filled the same deterministic way
    var guard = 0; while (qd.ids.length < questSlots() && guard++ < 5) {
      var left = QUESTS.filter(function (q) { return q.ok(d) && qd.ids.indexOf(q.id) < 0 && !q.big; });
      if (!left.length) break; qd.ids.push(left[Math.floor(rng('slot|' + k + qd.ids.length)() * left.length)].id); save();
    }
    return { qd: qd, d: d, list: qd.ids.map(function (id) { var q = QUEST[id]; if (!q) return null; var t = Math.max(1, q.tgt(d)), cur = Math.min(t, q.cur(d)); return { q: q, tgt: t, cur: cur, done: cur >= t, claimed: !!qd.claimed[id] }; }).filter(Boolean) };
  }
  function claimQuest(id, anchor, silent) {
    var k = tk(), Q = questDay(k), row = Q.list.filter(function (x) { return x.q.id === id; })[0];
    if (!row || !row.done || row.claimed) return false;
    var eid = 'quest:' + k + ':' + id;
    api().grantXPOnce(eid, row.q.xp, 'quest', { title: row.q.he, quest: true });
    G().grantCoinsOnce(eid, row.q.c, 'quest', { title: row.q.he });
    Q.qd.claimed[id] = Date.now(); R().flags.questsDone = (R().flags.questsDone || 0) + 1; save();
    if (Q.list.every(function (x) { return x.claimed || x.q.id === id; })) giveChest('quests:' + k, 'bronze', 'כל המשימות היומיות');
    if (!silent) { api().flushXP(anchor || null); tone(740, 0.1); }
    return true;
  }
  function rerollQuest(id) {
    var k = tk(), Q = questDay(k);
    if (Q.qd.claimed[id] || Q.qd.rerolls >= bl('reroll')) return false;
    var opts = QUESTS.filter(function (q) { return q.ok(Q.d) && Q.qd.ids.indexOf(q.id) < 0 && !!q.big === !!QUEST[id].big; });
    if (!opts.length) opts = QUESTS.filter(function (q) { return q.ok(Q.d) && Q.qd.ids.indexOf(q.id) < 0; });
    if (!opts.length) return false;
    Q.qd.ids[Q.qd.ids.indexOf(id)] = opts[Math.floor(rng('reroll|' + k + Q.qd.rerolls)() * opts.length)].id;
    Q.qd.rerolls++; save(); return true;
  }

  /* ================= DAILY LOGIN REWARD + COMEBACK ================= */
  var DAILY = [10, 12, 15, 18, 22, 26, 30];
  function dailyState() {
    var r = R(), dl = r.daily, k = tk();
    dl.claimed = obj(dl.claimed);
    var claimedToday = !!dl.claimed[k];
    // missing days never resets the cycle: it only pauses it
    var step = claimedToday ? dl.step : (dl.last === addDays(k, -1) ? (dl.step % 7) + 1 : (dl.step || 1));
    if (!dl.last) step = 1;
    return { step: step, claimed: claimedToday, coins: DAILY[step - 1], xp: 10 + step * 5, chest: step === 7 };
  }
  function claimDaily(anchor, silent) {
    var k = tk(), ds = dailyState(), dl = R().daily;
    if (ds.claimed) return false;
    G().grantCoinsOnce('daily:' + k, ds.coins, 'daily', { step: ds.step });
    api().grantXPOnce('daily:' + k, ds.xp, 'daily', { step: ds.step });
    dl.claimed[k] = true; dl.last = k; dl.step = ds.step; dl.count = (dl.count || 0) + 1;
    Object.keys(dl.claimed).forEach(function (x) { if (x < addDays(k, -90)) delete dl.claimed[x]; });
    save();
    if (ds.chest) giveChest('daily7:' + k, 'silver', 'יום 7 בפרס היומי');
    if (!silent) { api().flushXP(anchor || null); tone(660, 0.1); }
    return true;
  }
  function comeback() {
    var k = tk(), y = addDays(k, -1), g = S().gam || {}, st = g.streak || {};
    if (successDay(y) || !(st.longest > 0)) return null;
    var f = R().flags; if (f.comebackAt && f.comebackAt > addDays(k, -7) && f.comebackAt !== k) return null;
    var d = dayInfo(k);
    return { cur: Math.min(3, d.done), tgt: 3, claimed: f.comebackAt === k && f.comebackClaimed, k: k };
  }
  function claimComeback(anchor) {
    var cb = comeback(); if (!cb || cb.claimed || cb.cur < cb.tgt) return false;
    var f = R().flags; f.comebackAt = cb.k; f.comebackClaimed = true; f.comebacks = (f.comebacks || 0) + 1;
    api().grantXPOnce('comeback:' + cb.k, 40, 'quest', { title: 'חזרה לשגרה' });
    G().grantCoinsOnce('comeback:' + cb.k, 15, 'quest', { title: 'חזרה לשגרה' });
    save(); api().flushXP(anchor || null); return true;
  }

  /* ================= WEEKLY BOSS ================= */
  var BOSSES = [
    { id: 'golem', he: 'גולם הדחיינות', m: 'tasks', base: 25, lore: 'כל משימה שמושלמת סודקת את שריון האבן שלו.', glyph: '<path d="M22 70L30 30L50 20L70 30L78 70Z"/><path d="M38 44h6M56 44h6M40 58Q50 52 60 58"/>' },
    { id: 'hydra', he: 'הידרת הכאוס', m: 'success', base: 4, lore: 'כל יום מוצלח כורת לה ראש.', glyph: '<path d="M50 80V50M50 50Q40 30 28 32M50 50Q50 28 50 18M50 50Q60 30 72 32"/><circle cx="28" cy="30" r="5"/><circle cx="50" cy="16" r="5"/><circle cx="72" cy="30" r="5"/>' },
    { id: 'wyrm', he: 'דרקון העצלות', m: 'workouts', base: 4, lore: 'רק אימונים מעירים את הכוח לגבור עליו.', glyph: '<path d="M20 60Q30 30 50 40Q70 50 80 26M80 26L74 22M80 26L84 32"/><path d="M30 64Q50 76 70 62"/>' },
    { id: 'wraith', he: 'רוח הערפל', m: 'learning', base: 8, lore: 'כל בלוק למידה מפזר עוד מהערפל.', glyph: '<path d="M30 76V40Q30 22 50 22Q70 22 70 40V76L62 68L56 76L50 68L44 76L38 68Z"/><circle cx="43" cy="42" r="3"/><circle cx="57" cy="42" r="3"/>' },
    { id: 'imp', he: 'שד ההסחות', m: 'quests', base: 10, lore: 'משימות יומיות שנאספות מחלישות אותו.', glyph: '<path d="M30 30L38 44M70 30L62 44"/><circle cx="50" cy="56" r="20"/><path d="M42 54h4M54 54h4M44 64Q50 68 56 64"/>' },
    { id: 'warden', he: 'שומר השחר', m: 'mornings', base: 4, lore: 'רק מי שמשלים את הבוקר עובר אותו.', glyph: '<path d="M20 66H80"/><path d="M30 66A20 20 0 0 1 70 66"/><path d="M50 30V22M34 36L29 31M66 36L71 31"/>' }
  ];
  var BOSS_M = { tasks: 'משימות', success: 'ימים מוצלחים', workouts: 'אימונים', learning: 'בלוקי למידה', quests: 'משימות יומיות', mornings: 'בקרים מושלמים' };
  var DIFF = [{ id: 'n', he: 'רגיל', mult: 1, rew: 1 }, { id: 'h', he: 'קשה', mult: 1.4, rew: 1.6 }, { id: 'l', he: 'אגדי', mult: 1.8, rew: 2.5 }];
  function weekDays(k) { var s = weekStart(k), out = []; for (var i = 0; i < 7; i++) { var x = addDays(s, i); if (x <= k) out.push(x); } return out; }
  function bossMetric(m, days) {
    var n = 0, qs = R().quests;
    days.forEach(function (k) {
      var list = tasksOf(k);
      if (m === 'tasks') n += list.filter(function (t) { return t.done; }).length;
      else if (m === 'workouts') n += list.filter(function (t) { return t.done && t.category === 'fitness'; }).length;
      else if (m === 'learning') n += list.filter(function (t) { return t.done && t.category === 'learning'; }).length;
      else if (m === 'success') n += successDay(k) ? 1 : 0;
      else if (m === 'mornings') n += bonusesOf(k).morning ? 1 : 0;
      else if (m === 'quests') n += Object.keys(((qs[k] || {}).claimed) || {}).length;
    });
    return n;
  }
  function bossesNow() {
    var k = tk(), wk = weekKey(k), wn = +String(wk).split('W')[1] || 0, days = weekDays(k), out = [];
    var slots = [0].concat(bl('bonusBoss') ? [1] : []);
    slots.forEach(function (slot) {
      var B = BOSSES[(wn + slot * 3) % BOSSES.length], key = wk + ':' + slot, st = R().boss[key] = obj(R().boss[key]);
      var D = DIFF.filter(function (x) { return x.id === (st.diff || 'n'); })[0] || DIFF[0];
      var tgt = Math.round(B.base * D.mult * (slot ? 0.8 : 1)), cur = Math.min(tgt, bossMetric(B.m, days));
      out.push({ B: B, key: key, slot: slot, st: st, D: D, tgt: tgt, cur: cur, done: cur >= tgt, claimed: !!st.claimed, xp: Math.round(150 * D.rew), coins: Math.round(40 * D.rew), chest: D.id === 'l' ? 'legendary' : 'gold', daysLeft: 6 - parse(k).getDay() });
    });
    Object.keys(R().boss).forEach(function (x) { if (x.split(':')[0] < weekKey(addDays(k, -70))) delete R().boss[x]; });
    return out;
  }
  function claimBoss(key) {
    var b = bossesNow().filter(function (x) { return x.key === key; })[0];
    if (!b || !b.done || b.claimed) return null;
    api().grantXPOnce('boss:' + key, b.xp, 'boss', { title: b.B.he, quest: true });
    G().grantCoinsOnce('boss:' + key, b.coins, 'boss', { title: b.B.he });
    b.st.claimed = Date.now(); R().flags.bossWins = (R().flags.bossWins || 0) + 1; save();
    giveChest('boss:' + key, b.chest, 'ניצחון על ' + b.B.he);
    return b;
  }

  /* ================= ACHIEVEMENTS (on top of the existing ones) ================= */
  function A(id, name, desc, rar, chk, opts) { var o = { id: id, name: name, desc: desc, rar: rar, chk: chk }; for (var k in opts || {}) o[k] = opts[k]; return o; }
  var ACH_REW = { common: [20, 10], uncommon: [35, 15], rare: [60, 25], epic: [100, 40], legendary: [180, 70], mythic: [300, 120] };
  var ACH_CHEST = { rare: 'bronze', epic: 'silver', legendary: 'gold', mythic: 'legendary' };
  var RPG_ACH = [
    A('quest_1', 'Quest Starter', 'אסוף משימה יומית ראשונה', 'common', function (c) { return [c.quests, 1]; }),
    A('quest_25', 'Quest Veteran', 'אסוף 25 משימות יומיות', 'rare', function (c) { return [c.quests, 25]; }),
    A('quest_100', 'Quest Legend', 'אסוף 100 משימות יומיות', 'epic', function (c) { return [c.quests, 100]; }),
    A('boss_1', 'Boss Slayer', 'נצח Boss שבועי', 'rare', function (c) { return [c.boss, 1]; }),
    A('boss_5', 'Boss Hunter', 'נצח 5 Boss-ים', 'epic', function (c) { return [c.boss, 5]; }),
    A('chest_1', 'Treasure Finder', 'פתח תיבה ראשונה', 'common', function (c) { return [c.chests, 1]; }),
    A('chest_10', 'Treasure Hunter', 'פתח 10 תיבות', 'rare', function (c) { return [c.chests, 10]; }),
    A('collector_5', 'Collector', 'החזק 5 פריטים קוסמטיים', 'uncommon', function (c) { return [c.owned, 5]; }),
    A('collector_20', 'Grand Collector', 'החזק 20 פריטים קוסמטיים', 'legendary', function (c) { return [c.owned, 20]; }),
    A('evo_silver', 'Silver Evolution', 'הגע לרמה 11', 'uncommon', function (c) { return [c.level, 11]; }),
    A('evo_gold', 'Gold Evolution', 'הגע לרמה 21', 'rare', function (c) { return [c.level, 21]; }),
    A('evo_mythic', 'Mythic Evolution', 'הגע לרמה 31', 'epic', function (c) { return [c.level, 31]; }),
    A('evo_cosmic', 'Cosmic Evolution', 'הגע לרמה 51', 'legendary', function (c) { return [c.level, 51]; }),
    A('daily_7', 'Loyal', 'אסוף את הפרס היומי 7 פעמים', 'uncommon', function (c) { return [c.daily, 7]; }),
    A('daily_30', 'Devoted', 'אסוף את הפרס היומי 30 פעמים', 'epic', function (c) { return [c.daily, 30]; }),
    A('comeback', 'Comeback', 'חזור לשגרה אחרי יום שלא הצליח', 'uncommon', function (c) { return [c.comebacks, 1]; }),
    A('skill_5', 'Specialist', 'תחום אחד בעץ היכולות ברמה 5', 'rare', function (c) { return [c.skillMax, 5]; }),
    A('skill_all3', 'Renaissance', 'כל 5 התחומים ברמה 3', 'legendary', function (c) { return [c.skillMin, 3]; }),
    A('perfect_week', 'Perfect Week', '7 ימים מוצלחים בשבוע אחד', 'epic', function (c) { return [c.bestWeek, 7]; }),
    A('night_owl', 'Night Owl', '???', 'epic', function (c) { return [c.nightOwl, 1]; }, { secret: 'השלם משימה אחרי 23:00' }),
    A('dawn', 'Before Sunrise', '???', 'rare', function (c) { return [c.dawn, 1]; }, { secret: 'השלם משימה לפני 05:30' }),
    A('marathon', 'Marathon', '???', 'epic', function (c) { return [c.maxDay, 15]; }, { secret: '15 משימות ביום אחד' }),
    A('fashion', 'Fashionista', '???', 'rare', function (c) { return [c.slots, 5]; }, { secret: 'צייד פריטים ב-5 משבצות שונות' }),
    A('hoard', "Dragon's Hoard", '???', 'legendary', function (c) { return [c.coins, 1000]; }, { secret: 'החזק 1,000 מטבעות בבת אחת' }),
    A('hunt_quests', 'Hunter: Questline', 'אסוף 50 משימות יומיות', 'epic', function (c) { return [c.quests, 50]; }, { hunter: true }),
    A('hunt_boss', 'Hunter: Boss Rush', 'נצח 3 Boss-ים', 'epic', function (c) { return [c.boss, 3]; }, { hunter: true }),
    A('hunt_streak', 'Hunter: Iron Streak', 'רצף של 21 ימים', 'legendary', function (c) { return [c.longest, 21]; }, { hunter: true })
  ];
  function achCtx() {
    var r = R(), f = r.flags, sk = skills(), tbd = S().tasksByDate || {}, maxDay = 0, night = 0, dawn = 0;
    Object.keys(tbd).forEach(function (k) {
      var n = 0; (tbd[k] || []).forEach(function (t) { if (!t.done) return; n++; if (t.completedAt) { var h = new Date(t.completedAt), m = h.getHours() * 60 + h.getMinutes(); if (m >= 23 * 60) night = 1; if (m < 330) dawn = 1; } });
      if (n > maxDay) maxDay = n;
    });
    var log = streakLog(), weeks = {}; Object.keys(log).forEach(function (k) { if (successDay(k)) { var w = weekStart(k); weeks[w] = (weeks[w] || 0) + 1; } });
    var bestWeek = 0; Object.keys(weeks).forEach(function (w) { if (weeks[w] > bestWeek) bestWeek = weeks[w]; });
    var lvs = DOMAINS.map(function (D) { return sk[D.id].lv; });
    return {
      quests: f.questsDone || 0, boss: f.bossWins || 0, chests: f.chestsOpened || 0,
      owned: ITEMS.filter(function (it) { return !it.free && owns(it.id); }).length,
      level: api().level(), daily: r.daily.count || 0, comebacks: f.comebacks || 0,
      skillMax: Math.max.apply(null, lvs), skillMin: Math.min.apply(null, lvs), bestWeek: bestWeek,
      nightOwl: night, dawn: dawn, maxDay: maxDay, coins: Math.max(f.peakCoins || 0, (S().shop || {}).coins || 0),
      slots: SLOTS.filter(function (s) { var it = equippedItem(s.id); return it && !it.free; }).length,
      longest: (((S().gam || {}).streak || {}).longest || 0)
    };
  }
  function achList() { return RPG_ACH.filter(function (a) { return !a.hunter || bl('hunter'); }); }
  var booted = false;
  function checkAch() {
    var r = R(), c = achCtx(), got = [];
    achList().forEach(function (a) {
      if (r.ach[a.id]) return;
      var v = a.chk(c); if (v[0] < v[1]) return;
      r.ach[a.id] = Date.now();
      var rw = ACH_REW[a.rar];
      api().grantXPOnce('rpgach:' + a.id, rw[0], 'achievement', { name: a.name });
      G().grantCoinsOnce('rpgach:' + a.id, rw[1], 'achievement', { name: a.name });
      if (ACH_CHEST[a.rar]) giveChest('ach:' + a.id, ACH_CHEST[a.rar], a.name);
      got.push(a);
    });
    if (got.length) { save(); if (got.length > 1) unlockToast(got.length + ' הישגים חדשים', got.map(function (a) { return a.name; }).slice(0, 3).join(', '), got[got.length - 1].rar);
      else unlockToast(got[0].name, got[0].secret ? 'הישג סודי נפתח!' : got[0].desc, got[0].rar);
      if (booted) api().flushXP(null);
    }
  }

  /* ================= MILESTONES → CHESTS ================= */
  function checkMilestones() {
    var r = R(), f = r.flags, lv = api().level();
    if (f.baseLevel == null) { f.baseLevel = lv; save(); }
    for (var L = f.baseLevel + 1; L <= lv; L++) {
      if ((L - 1) % 10 === 0 && L > 1) giveChest('evo:' + L, L >= 31 ? 'legendary' : L >= 21 ? 'gold' : 'silver', 'Evolution ל-' + tierOf(L).name);
      else if (L % 5 === 0) giveChest('lv:' + L, 'bronze', 'רמה ' + L);
    }
    var longest = (((S().gam || {}).streak || {}).longest || 0);
    [[7, 'silver'], [30, 'gold'], [100, 'legendary']].forEach(function (m) { if (longest >= m[0]) giveChest('streak:' + m[0], m[1], 'רצף ' + m[0] + ' ימים'); });
    var coins = (S().shop || {}).coins || 0; if (coins > (f.peakCoins || 0)) { f.peakCoins = coins; }
  }

  /* ================= THEMES ================= */
  var THEME_KEYS = Object.keys(THEMES.sand.l).concat(['shadow', 'glass']);
  function darkMode() { var t = S().theme; if (t === 'dark') return true; if (t === 'light') return false; try { return matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return false; } }
  function applyTheme() {
    var root = document.documentElement, v = eqv('theme', 'classic'), T = THEMES[v];
    THEME_KEYS.forEach(function (k) { root.style.removeProperty('--' + k); });
    root.dataset.skin = v;
    if (!T) return;
    var set = darkMode() ? T.d : T.l;
    Object.keys(set).forEach(function (k) { root.style.setProperty('--' + k, set[k]); });
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', set.bg);
  }
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) {}

  /* ================= TOASTS / FLOATS ================= */
  var tq = [];
  function toastQ(msg) {
    tq.push(msg); if (tq.length > 1) return;
    setTimeout(function () { var l = tq.splice(0); api().toast(l.length > 2 ? l[0] + ' (ועוד ' + (l.length - 1) + ')' : l.join(' · '), 'success'); }, 300);
  }
  var uq = [], uBusy = false;
  function unlockToast(name, sub, rar) { uq.push([name, sub, rar]); if (!uBusy) nextUnlock(); } // one at a time
  function nextUnlock() {
    var u = uq.shift(); if (!u) { uBusy = false; return; } uBusy = true; showUnlock(u[0], u[1], u[2]); setTimeout(nextUnlock, 4300);
  }
  function showUnlock(name, sub, rar) {
    var el = document.createElement('div');
    el.className = 'rp-unlock rar-' + rar;
    el.innerHTML = '<div class="rp-unlock-ic">' + ic('trophy') + '</div><div><div class="rp-unlock-t">' + esc(name) + '</div><div class="rp-unlock-s">' + esc(sub) + ' · <span class="rar-txt">' + RAR_HE[rar] + '</span></div></div>';
    document.body.appendChild(el); setTimeout(function () { el.remove(); }, 4200);
    tone(880, 0.12);
  }
  function floatAt(el, text, cls) {
    if (!el || motionOff()) return;
    var r = el.getBoundingClientRect(), f = document.createElement('div');
    f.className = 'rp-float ' + cls; f.textContent = text;
    f.style.left = (r.left + r.width / 2) + 'px'; f.style.top = (r.top + r.height) + 'px';
    document.body.appendChild(f); setTimeout(function () { f.remove(); }, 1300);
  }

  /* ================= HUD (every screen) ================= */
  var last = { coins: null, xp: null, level: null };
  function hudHtml() {
    var g = S().gam || {}, info = G().levelInfo(), t = tierOf(info.level), coins = (S().shop || {}).coins || 0;
    return '<button class="rp-hud-lv" id="rp-hud-lv" aria-label="רמה ' + info.level + ', פתח את מסע הגיבור">' + emblem(tierIdx(info.level), { cls: 'rp-hud-emb' }) +
      '<span class="rp-hud-col"><b>Lv ' + info.level + ' <small>' + t.name + '</small></b><span class="rp-hud-bar"><i style="width:' + info.pct + '%"></i></span></span></button>' +
      '<span class="rp-hud-streak" title="רצף ימים">🔥 <b>' + ((g.streak || {}).current || 0) + '</b></span>' +
      '<button class="rp-hud-coins" id="rp-hud-coins" aria-label="' + coins + ' מטבעות, פתח היסטוריה">' + COIN + '<b id="rp-hud-cn">' + fmt(coins) + '</b></button>';
  }
  function sharedDefs() {
    if (document.getElementById('rp-defs')) return;
    var d = document.createElement('div'); d.id = 'rp-defs'; d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    d.innerHTML = '<svg width="0" height="0"><defs><radialGradient id="rpcg" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff4c7"/><stop offset=".45" stop-color="#e9b949"/><stop offset="1" stop-color="#a8701c"/></radialGradient></defs></svg>'; document.body.appendChild(d);
  }
  function mountHud() {
    sharedDefs();
    if (R().flags.hud === false) { var old = document.getElementById('rp-hud'); if (old) old.remove(); return; }
    var main = document.querySelector('main.main'); if (!main) return;
    var h = document.getElementById('rp-hud');
    if (!h) { h = document.createElement('div'); h.id = 'rp-hud'; h.className = 'rp-hud'; main.insertBefore(h, main.firstChild); }
    h.innerHTML = hudHtml();
    h.querySelector('#rp-hud-lv').onclick = function () { openRpg('profile'); };
    h.querySelector('#rp-hud-coins').onclick = openWallet;
  }
  function animateCount(el, from, to) {
    if (!el) return; if (motionOff()) { el.textContent = fmt(to); return; }
    var t0 = performance.now(); (function step(now) { var p = Math.min(1, (now - t0) / 650), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(from + (to - from) * e); if (p < 1) requestAnimationFrame(step); })(t0);
  }
  var lastDay = null;
  function tick() {
    try {
      var day = tk();
      if (lastDay && lastDay !== day) { lastDay = day; mountHud(); refreshOpen(); } // midnight with the app open
      lastDay = day;
      var coins = (S().shop || {}).coins || 0, xp = (S().gam || {}).totalXP || 0, lv = api().level();
      if (last.coins === null) { last = { coins: coins, xp: xp, level: lv }; return; }
      if (coins !== last.coins || xp !== last.xp || lv !== last.level) {
        var from = last.coins, dc = coins - last.coins;
        last = { coins: coins, xp: xp, level: lv };
        skillCache = null; checkMilestones(); checkAch();
        mountHud();
        var cel = document.getElementById('rp-hud-cn'), btn = document.getElementById('rp-hud-coins');
        if (dc) { animateCount(cel, from, coins); floatAt(btn, (dc > 0 ? '+' : '−') + Math.abs(dc), dc > 0 ? 'gain' : 'spend'); if (btn && !motionOff()) { btn.classList.remove('pulse', 'pulse-spend'); void btn.offsetWidth; btn.classList.add(dc > 0 ? 'pulse' : 'pulse-spend'); } }
        refreshOpen();
      }
      if (bl('collector')) autoCollect();
    } catch (e) { console.error('rpg tick', e); }
  }
  var lastAuto = 0;
  function autoCollect() {
    if (Date.now() - lastAuto < 5000) return; lastAuto = Date.now();
    var n = 0;
    if (!dailyState().claimed && claimDaily(null, true)) n++;
    questDay(tk()).list.forEach(function (x) { if (x.done && !x.claimed && claimQuest(x.q.id, null, true)) n++; });
    if (n) { api().flushXP(document.getElementById('rp-hud-coins')); toastQ('🤖 Reward Collector אסף ' + n + ' פרסים'); }
  }

  /* ================= WALLET ================= */
  function walletTotals() {
    var tx = (S().shop || {}).transactions || [], ev = (S().shop || {}).coinEvents || {}, earned = 0, spent = 0;
    Object.keys(ev).forEach(function (k) { earned += ev[k].coins || 0; });
    tx.forEach(function (t) { if (t.type === 'spend') spent += t.amount || 0; });
    return { earned: earned, spent: spent };
  }
  function openWallet() {
    var sh = S().shop || {}, tot = walletTotals(), tx = (sh.transactions || []).slice(0, 60);
    var m = U().openModal('<h3 class="rp-wallet-h">' + COIN + ' הארנק שלי</h3>' +
      '<div class="rp-wallet-bal"><b>' + fmt(sh.coins || 0) + '</b><span>מטבעות זמינים</span></div>' +
      '<div class="rp-wallet-tot"><div><b class="gain">+' + fmt(tot.earned) + '</b><span>הרווחת סה״כ</span></div><div><b class="spend">−' + fmt(tot.spent) + '</b><span>הוצאת (מתועד)</span></div></div>' +
      '<div class="lbl" style="margin:12px 0 6px;">היסטוריה</div><div class="rp-tx">' + (tx.length ? tx.map(function (t) {
        var d = new Date(t.at);
        return '<div class="rp-tx-row"><span class="rp-tx-d num" dir="ltr">' + d.getDate() + '/' + (d.getMonth() + 1) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + '</span><span class="rp-tx-l">' + esc(G().txLabel(t)) + '</span><b class="num ' + (t.type === 'spend' ? 'spend' : 'gain') + '" dir="ltr">' + (t.type === 'spend' ? '−' : '+') + fmt(t.amount) + '</b></div>';
      }).join('') : '<p class="page-sub">עוד אין תנועות. השלם משימות כדי להרוויח מטבעות.</p>') + '</div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="rp-w-shop">🛍 לחנות</button><button class="btn btn-ghost" id="rp-w-x">סגור</button></div>', { noFocus: true });
    m.querySelector('#rp-w-x').onclick = api().closeModal;
    m.querySelector('#rp-w-shop').onclick = function () { api().closeModal(); openRpg('shop'); };
  }
  F.txLabel = function (t) {
    var m = t.meta || {};
    if (t.kind === 'quest') return 'משימה יומית: ' + (m.title || '');
    if (t.kind === 'boss') return 'ניצחון Boss: ' + (m.title || '');
    if (t.kind === 'chest') return 'תיבת ' + ({ bronze: 'ארד', silver: 'כסף', gold: 'זהב', legendary: 'אגדית' }[m.tier] || '');
    if (t.kind === 'daily') return 'פרס יומי · יום ' + (m.step || '');
    if (t.kind === 'cosmetic_rpg') return 'קנייה: ' + ((ITEM[m.id] || {}).name || m.id);
    if (t.kind === 'booster') return 'בוסטר: ' + ((BOOST[m.id] || {}).name || m.id) + (m.level ? ' → רמה ' + m.level : '');
    if (t.kind === 'luckyp') return '🍀 Lucky Reward';
    if (t.kind === 'firsttask') return 'בונוס משימה ראשונה';
    return null;
  };

  /* ================= TASK HOOK: first-task bonus + lucky reward ================= */
  F.onTaskDone = function (task) {
    var k = tk(), f = R().flags, lv;
    if ((lv = bl('firstTask'))) {
      if (!f.firstTask || f.firstTask !== k) {
        f.firstTask = k;
        var x = api().grantXPOnce('firsttask:' + k, lv * 8, 'firsttask', { title: task.title });
        G().grantCoinsOnce('firsttask:' + k, lv * 2, 'firsttask', {});
        if (x) toastQ('☀️ בונוס משימה ראשונה: +' + x.amount + ' XP');
      }
    }
    if ((lv = bl('lucky'))) {
      f.lucky = obj(f.lucky); var n = f.lucky[k] || 0;
      if (n < 2) {
        var r = rng('lucky|' + task.id);
        if (r() < lv * 0.03) { var amt = 5 + Math.floor(r() * 11); if (G().grantCoinsOnce('luckyp:' + task.id, amt, 'luckyp', {})) { f.lucky[k] = n + 1; toastQ('🍀 Lucky Reward! +' + amt + ' מטבעות'); } }
      }
      Object.keys(f.lucky).forEach(function (x) { if (x < addDays(k, -14)) delete f.lucky[x]; });
    }
  };

  /* ================= LEVEL UP / EVOLUTION SCREEN ================= */
  F.decorateLevelUp = function (wrap, from, to) {
    var card = wrap.querySelector('.levelup-card'); if (!card) return;
    var ti = tierIdx(to), evo = tierIdx(from) !== ti, t = TIERS[ti], fx = eqv('lvfx', 'confetti');
    card.classList.add('rp-lv-card', 'rp-tier-' + t.id, 'rp-lvfx-' + fx); if (evo) card.classList.add('rp-evo');
    var box = document.createElement('div'); box.className = 'rp-lv-emb';
    box.innerHTML = (evo ? '<div class="rp-evo-tag">EVOLUTION</div>' : '') + '<div class="rp-lv-emb-in">' + emblem(ti, { cls: 'rp-lv-svg' }) + '</div>' +
      '<div class="rp-lv-tier">' + t.name + ' · ' + t.he + '</div>' + pips(to) +
      (evo ? '<div class="rp-evo-sub">סמל חדש, צבעים חדשים ומסגרת חדשה נפתחו. מחכה לך תיבה במסע.</div>' : '');
    var tag = card.querySelector('.levelup-tag'); card.insertBefore(box, tag || card.firstChild);
    var tt = card.querySelector('.levelup-title'); if (tt) { tt.textContent = t.he + ' · ' + G().levelTitle(to).label; tt.style.color = t.pal[2]; }
    if (fx !== 'confetti' && !motionOff()) { var l = document.createElement('div'); l.className = 'rp-lvfx-layer rp-lvfx-' + fx; for (var i = 0; i < 18; i++) { var s = document.createElement('i'); s.style.setProperty('--i', i); l.appendChild(s); } card.appendChild(l); }
    if (evo) tone(392, 0.25);
  };

  /* ================= HERO CARD (home) ================= */
  function avatarHtml(size) {
    return '<div class="rp-av-wrap rp-au-' + eqv('aura', 'none') + '" style="--av:' + (size || 64) + 'px"><div class="rp-av rp-of-' + eqv('outfit', 'linen') + '"><span class="rp-av-in">' + avatarSvg(eqv('avatar', 'wanderer')) + '</span></div></div>';
  }
  function titleText() { var it = equippedItem('title'); return it ? it.name : G().levelTitle(api().level()).label; }
  function heroHtml(full) {
    var info = G().levelInfo(), ti = tierIdx(info.level), t = TIERS[ti], g = S().gam || {}, coins = (S().shop || {}).coins || 0;
    var next = TIERS[ti + 1], name = S().userName || 'הגיבור שלי', badge = equippedItem('badge');
    var list = tasksOf(tk()), done = list.filter(function (x) { return x.done; }).length;
    return '<div class="rp-hero rp-bg-' + eqv('bg', 'cream') + ' rp-fr-' + eqv('frame', 'simple') + ' rp-tier-' + t.id + '" style="--t1:' + t.pal[1] + ';--t2:' + t.pal[2] + ';--t3:' + t.pal[3] + '">' +
      '<div class="rp-fx rp-fx-' + eqv('effect', 'none') + '"><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
      '<div class="rp-hero-top">' + avatarHtml(full ? 72 : 60) +
        '<div class="rp-hero-id"><div class="rp-hero-name">' + esc(name) + (badge ? '<span class="rp-badge" title="' + esc(badge.name) + '">' + badgeSvg(badge.v) + '</span>' : '') + '</div>' +
        '<div class="rp-hero-title">' + esc(titleText()) + '</div>' +
        '<div class="rp-hero-tier">' + t.name + ' · ' + t.he + '</div></div>' +
        '<div class="rp-hero-emb">' + emblem(ti) + '<div class="rp-hero-lv"><small>LEVEL</small><b>' + info.level + '</b></div></div>' +
      '</div>' +
      pips(info.level) +
      '<div class="rp-xp-row"><span class="num" dir="ltr">' + fmt(info.xpIntoLevel) + ' / ' + fmt(info.xpForNext) + ' XP</span><span>עוד <b class="num" dir="ltr">' + fmt(info.xpForNext - info.xpIntoLevel) + ' XP</b> לרמה ' + (info.level + 1) + '</span></div>' +
      '<div class="rp-xp-bar"><i style="width:' + info.pct + '%"></i></div>' +
      '<div class="rp-hero-stats"><div><span class="rp-st-coin">' + COIN + '<b class="num">' + fmt(coins) + '</b></span><small>מטבעות</small></div><div><b class="num">' + ((g.streak || {}).current || 0) + '🔥</b><small>רצף</small></div><div><b class="num" dir="ltr">' + done + '/' + list.length + '</b><small>היום</small></div><div><b class="num">' + fmt(g.totalXP || 0) + '</b><small>סה״כ XP</small></div></div>' +
      (next ? '<div class="rp-next-evo">' + emblem(ti + 1, { cls: 'rp-next-svg' }) + '<span>Evolution הבא: <b>' + next.name + '</b> ברמה ' + next.from + ' · עוד ' + (next.from - info.level) + ' רמות</span></div>' : '') +
      (full ? '' : '<div class="rp-hero-actions"><button class="btn btn-primary btn-sm" data-rp-open="quests">🎯 משימות יומיות' + questBadge() + '</button><button class="btn btn-ghost btn-sm" data-rp-open="profile">⚔️ המסע שלי</button></div>') +
    '</div>';
  }
  function questBadge() { var Q = questDay(tk()), n = Q.list.filter(function (x) { return x.done && !x.claimed; }).length + (dailyState().claimed ? 0 : 1) + unopened().length; return n ? ' <span class="rp-dot">' + n + '</span>' : ''; }
  function unopened() { var c = R().chests; return Object.keys(c).filter(function (id) { return !c[id].opened; }); }
  var prevDash = F.hooks.dashboard;
  F.hooks.dashboard = function (el) {
    if (prevDash) prevDash(el);
    try {
      var gc = el.querySelector('.gamer-card'), box = document.createElement('div');
      box.className = 'rp-hero-slot'; box.innerHTML = heroHtml(false);
      if (gc) gc.replaceWith(box); else { var head = el.querySelector('.page-head'); if (head && head.nextSibling) head.parentNode.insertBefore(box, head.nextSibling); else el.insertBefore(box, el.firstChild); }
      box.querySelectorAll('[data-rp-open]').forEach(function (b) { b.onclick = function () { openRpg(b.dataset.rpOpen); }; });
    } catch (e) { console.error('rpg hero', e); }
  };

  /* ================= THE RPG PAGE ================= */
  var TABS = [['profile', 'פרופיל'], ['quests', 'משימות יומיות'], ['boss', 'Boss'], ['skills', 'עץ יכולות'], ['ach', 'הישגים'], ['chests', 'תיבות'], ['shop', 'חנות'], ['boost', 'בוסטרים'], ['stats', 'סטטיסטיקה'], ['streak', 'רצף ופרסים'], ['opts', 'הגדרות']];
  var ui = { tab: 'profile', grp: 'avatar', achF: 'all' };
  var pageEl = null;
  function openRpg(tab) { if (tab) ui.tab = tab; if (api().activePanel() === 'rpg' && pageEl) render(pageEl); else api().showPanel('rpg'); }
  function refreshOpen() { if (pageEl && api().activePanel() === 'rpg' && !document.querySelector('.modal-backdrop')) { var y = window.scrollY; render(pageEl); window.scrollTo(0, y); } }
  function bar(pct, cls) { return '<div class="rp-bar ' + (cls || '') + '"><i style="width:' + Math.max(0, Math.min(100, pct)) + '%"></i></div>'; }
  function rewardTag(xp, coins, kind, meta) {
    var fx = G().previewXP(xp, kind, meta || {}), fc = G().previewCoins(coins, kind, meta || {});
    return '<span class="rp-rew" dir="ltr"><b>' + (fx !== xp ? '<s>' + xp + '</s> ' : '') + fx + ' XP</b><b class="rp-rew-c">' + COIN + (fc !== coins ? '<s>' + coins + '</s> ' : '') + fc + '</b></span>';
  }

  function render(el) {
    pageEl = el;
    var body = ({ profile: tabProfile, quests: tabQuests, boss: tabBoss, skills: tabSkills, ach: tabAch, chests: tabChests, shop: tabShop, boost: tabBoost, stats: tabStats, streak: tabStreak, opts: tabOpts }[ui.tab] || tabProfile)();
    var nq = questDay(tk()).list.filter(function (x) { return x.done && !x.claimed; }).length + (dailyState().claimed ? 0 : 1), nc = unopened().length;
    el.innerHTML = '<div class="page-head"><div><h2 class="page-title">⚔️ מסע הגיבור</h2><p class="page-sub">כל משימה שמושלמת היא XP, מטבעות והתקדמות אמיתית.</p></div></div>' +
      '<div class="rp-tabs" role="tablist">' + TABS.map(function (t) {
        var dot = t[0] === 'quests' && nq ? '<span class="rp-dot">' + nq + '</span>' : t[0] === 'chests' && nc ? '<span class="rp-dot">' + nc + '</span>' : '';
        return '<button role="tab" aria-selected="' + (ui.tab === t[0]) + '" class="' + (ui.tab === t[0] ? 'on' : '') + '" data-rp-tab="' + t[0] + '">' + t[1] + dot + '</button>';
      }).join('') + '</div><div class="rp-body rp-anim">' + body + '</div>';
    el.querySelectorAll('[data-rp-tab]').forEach(function (b) { b.onclick = function () { ui.tab = b.dataset.rpTab; render(el); }; });
    var on = el.querySelector('.rp-tabs .on'); if (on && on.scrollIntoView) try { on.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) {}
    wire(el);
  }

  function tabProfile() {
    var lv = api().level(), ti = tierIdx(lv), info = G().levelInfo(), cum = info.xpForNext - info.xpIntoLevel, rows = '';
    for (var L = lv + 1; L <= lv + 5; L++) { rows += '<div class="rp-next-row' + ((L - 1) % 10 === 0 ? ' evo' : '') + '"><span class="num">Lv ' + L + '</span><span>' + ((L - 1) % 10 === 0 ? '✨ Evolution ל-' + tierOf(L).name : tierOf(L).he) + '</span><span class="num" dir="ltr">' + fmt(cum) + ' XP</span></div>'; cum += G().xpForLevel(L); }
    return '<div class="rp-hero-slot">' + heroHtml(true) + '</div>' +
      '<div class="card rp-card"><div class="lbl">הרמות הבאות</div><p class="page-sub">כמה XP חסר מהיום לכל רמה</p>' + rows + '</div>' +
      '<div class="card rp-card"><div class="lbl">מסלול ה-Evolution</div><p class="page-sub">כל 10 רמות: סמל, צבעים ומסגרת חדשים, ותיבה במתנה.</p><div class="rp-road">' + TIERS.map(function (t, i) {
        return '<div class="rp-road-i' + (i < ti ? ' past' : i === ti ? ' now' : ' lock') + '">' + emblem(i) + '<b>' + t.name + '</b><span class="num">רמות ' + tierRange(i) + '</span>' + (i === ti ? '<em>אתה כאן</em>' : i > ti ? '<em>🔒</em>' : '<em>✓</em>') + '</div>';
      }).join('') + '</div></div>' +
      '<div class="card rp-card"><div class="lbl">הציוד שלי</div><div class="rp-equip">' + SLOTS.map(function (sl) { var it = equippedItem(sl.id); return '<button class="rp-eq" data-rp-slot="' + sl.id + '"><span>' + sl.he + '</span><b>' + (it ? esc(it.name) : 'ברירת מחדל') + '</b></button>'; }).join('') + '</div></div>';
  }

  function tabQuests() {
    var Q = questDay(tk()), ds = dailyState(), cb = comeback(), rr = bl('reroll') - Q.qd.rerolls;
    var strip = DAILY.map(function (c, i) { var st = i + 1; return '<div class="rp-day' + (st < ds.step || (st === ds.step && ds.claimed) ? ' got' : st === ds.step ? ' now' : '') + '"><small>יום ' + st + '</small>' + (st === 7 ? '🎁' : COIN) + '<b class="num">' + c + '</b></div>'; }).join('');
    var all = Q.list.length && Q.list.every(function (x) { return x.claimed; });
    return '<div class="card rp-card rp-daily"><div class="rp-row-h"><div><div class="lbl">🎁 פרס יומי</div><p class="page-sub">נכנסים כל יום ומקבלים פרס שגדל. יום שפספסת לא מאפס, רק עוצר.</p></div>' +
        (ds.claimed ? '<span class="rp-chip ok">✓ נאסף היום</span>' : '<button class="btn btn-primary btn-sm" id="rp-daily">קבל ' + rewardTag(ds.xp, ds.coins, 'daily') + '</button>') + '</div><div class="rp-days">' + strip + '</div></div>' +
      (cb ? '<div class="card rp-card rp-comeback"><div class="lbl">🌱 חזרה לשגרה</div><p class="page-sub">אתמול לא הלך? זה בסדר. השלם 3 משימות היום וקבל בונוס חזרה.</p>' + bar(cb.cur / cb.tgt * 100) + '<div class="rp-row-h"><span class="num">' + cb.cur + '/3</span>' + (cb.claimed ? '<span class="rp-chip ok">✓ נאסף</span>' : '<button class="btn btn-sm ' + (cb.cur >= 3 ? 'btn-primary' : 'btn-ghost') + '" id="rp-cb"' + (cb.cur >= 3 ? '' : ' disabled') + '>' + rewardTag(40, 15, 'quest', { quest: true }) + '</button>') + '</div></div>' : '') +
      '<div class="rp-sec-h"><b>🎯 המשימות של היום</b><span class="page-sub">' + Q.list.filter(function (x) { return x.claimed; }).length + '/' + Q.list.length + ' נאספו' + (all ? ' · 🎁 תיבת ארד התקבלה' : ' · אסוף הכל ותקבל תיבת ארד') + '</span></div>' +
      (Q.list.length ? Q.list.map(function (x) {
        return '<div class="rp-quest' + (x.claimed ? ' claimed' : x.done ? ' ready' : '') + '"><div class="rp-q-top"><b>' + esc(x.q.he) + '</b>' + rewardTag(x.q.xp, x.q.c, 'quest', { quest: true }) + '</div>' + bar(x.cur / x.tgt * 100, x.done ? 'done' : '') +
          '<div class="rp-q-foot"><span class="num">' + x.cur + '/' + x.tgt + (x.q.unit ? ' ' + x.q.unit : '') + '</span><span class="rp-q-act">' +
          (!x.claimed && rr > 0 ? '<button class="btn btn-ghost btn-sm" data-rp-reroll="' + x.q.id + '" title="החלף משימה">↻ החלף</button>' : '') +
          (x.claimed ? '<span class="rp-chip ok">✓ נאסף</span>' : '<button class="btn btn-sm ' + (x.done ? 'btn-primary' : 'btn-ghost') + '" data-rp-claim="' + x.q.id + '"' + (x.done ? '' : ' disabled') + '>' + (x.done ? 'אסוף פרס' : 'בתהליך') + '</button>') + '</span></div></div>';
      }).join('') : '<p class="page-sub">אין היום מספיק פעילויות בשגרה בשביל משימות יומיות.</p>') +
      (bl('reroll') ? '<p class="page-sub">החלפות שנשארו היום: ' + Math.max(0, rr) + '</p>' : '');
  }

  function tabBoss() {
    return bossesNow().map(function (b) {
      var hp = Math.max(0, b.tgt - b.cur);
      return '<div class="rp-boss' + (b.claimed ? ' won' : b.done ? ' ready' : '') + '"><div class="rp-boss-art"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' + b.B.glyph + '</svg></div>' +
        '<div class="rp-boss-main"><div class="rp-boss-k">' + (b.slot ? 'BONUS BOSS' : 'WEEKLY BOSS') + ' · ' + b.D.he + '</div><div class="rp-boss-n">' + esc(b.B.he) + '</div><p class="page-sub">' + esc(b.B.lore) + '</p>' +
        '<div class="rp-hp"><span>HP</span>' + bar(hp / b.tgt * 100, 'hp') + '<span class="num">' + hp + '/' + b.tgt + '</span></div>' +
        '<div class="page-sub">מטרה: ' + b.tgt + ' ' + BOSS_M[b.B.m] + ' השבוע · נותרו ' + b.daysLeft + ' ימים</div>' +
        (b.claimed ? '' : '<div class="rp-diff">' + DIFF.map(function (d) { return '<button class="' + (d.id === b.D.id ? 'on' : '') + '" data-rp-diff="' + b.key + '|' + d.id + '">' + d.he + '</button>'; }).join('') + '</div>') +
        '<div class="rp-row-h">' + rewardTag(b.xp, b.coins, 'boss', { quest: true }) + '<span class="rp-chip">+ ' + CHESTS[b.chest].he + '</span></div>' +
        (b.claimed ? '<div class="rp-chip ok">🏆 ניצחת השבוע</div>' : '<button class="btn btn-block ' + (b.done ? 'btn-primary' : 'btn-ghost') + '" data-rp-boss="' + b.key + '"' + (b.done ? '' : ' disabled') + '>' + (b.done ? '⚔️ חסל את ה-Boss' : 'עוד ' + hp + ' ' + BOSS_M[b.B.m]) + '</button>') + '</div></div>';
    }).join('') + (bl('bonusBoss') ? '' : '<p class="page-sub">רוצה Boss נוסף כל שבוע? אפשר לפתוח אותו בבוסטרים (Bonus Challenges).</p>');
  }

  function tabSkills() {
    var sk = skills();
    return '<p class="page-sub">כל תחום מתקדם מהמשימות שאתה משלים בו. כל צומת שנפתח נותן בונוס אמיתי.</p>' + DOMAINS.map(function (D) {
      var s = sk[D.id];
      return '<div class="rp-skill" style="--dc:' + D.color + '"><div class="rp-skill-h"><div class="rp-ring" style="--p:' + s.pct + '"><b>' + s.lv + '</b></div><div><b>' + D.name + '</b> · ' + D.he + '<div class="page-sub num" dir="ltr">' + fmt(s.into) + ' / ' + fmt(s.need) + ' XP</div></div><span class="rp-chip"><bdi dir="ltr">+' + (s.nodes * (D.id === 'cons' ? 2 : 1.5)) + '%</bdi> ' + D.perk + '</span></div>' +
        '<div class="rp-tree">' + D.nodes.map(function (n, i) { var on = s.lv >= NODE_AT[i]; return '<div class="rp-node' + (on ? ' on' : '') + '"><i>' + (on ? (i === 4 ? '★' : '◆') : '🔒') + '</i><b>' + n + '</b><small>רמה ' + NODE_AT[i] + (i === 4 ? ' · תואר' : '') + '</small></div>'; }).join('<span class="rp-link"></span>') + '</div></div>';
    }).join('');
  }

  function achRow(a) {
    var on = a.on, pct = Math.min(100, a.v[0] / a.v[1] * 100), hidden = a.secret && !on;
    return '<div class="rp-ach rar-' + a.rar + (on ? ' on' : '') + (hidden ? ' secret' : '') + '"><div class="rp-ach-ic">' + (hidden ? '?' : on ? '🏆' : '🔒') + '</div><div class="rp-ach-b"><div class="rp-ach-n">' + (hidden ? 'הישג סודי' : esc(a.name)) + ' <span class="rar-txt">' + RAR_HE[a.rar] + '</span></div><div class="page-sub">' + esc(hidden ? 'ייחשף כשתפתח אותו' : (on && a.secret ? a.secret : a.desc)) + '</div>' +
      (on ? '<div class="page-sub">נפתח · ' + a.rew + '</div>' : (hidden ? '' : bar(pct) + '<div class="page-sub num" dir="ltr">' + fmt(Math.min(a.v[0], a.v[1])) + ' / ' + fmt(a.v[1]) + ' · ' + a.rew + '</div>')) + '</div></div>';
  }
  function tabAch() {
    var c = achCtx(), r = R(), list = achList().map(function (a) { var rw = ACH_REW[a.rar]; return { name: a.name, desc: a.desc, rar: a.rar, secret: a.secret, on: !!r.ach[a.id], v: a.chk(c), rew: rw[0] + ' XP · ' + rw[1] + ' מטבעות' + (ACH_CHEST[a.rar] ? ' · ' + CHESTS[ACH_CHEST[a.rar]].he : '') }; });
    var base = G().achievements(), mapR = { common: 'common', rare: 'rare', epic: 'epic', legendary: 'legendary' };
    var classic = base.list.map(function (a) { var p = a.progress ? a.progress(base.ctx) : { cur: 0, max: 1 }; return { name: a.name, desc: a.desc, rar: mapR[a.rarity] || 'common', on: !!base.unlocked[a.id], v: [p.cur, p.max || 1], rew: (a.xp || 0) + ' XP · ' + (5 * (base.coinMult[a.rarity] || 1)) + ' מטבעות' }; });
    var all = list.concat(classic), f = ui.achF;
    var shown = all.filter(function (a) { return f === 'all' || (f === 'on' && a.on) || (f === 'off' && !a.on) || (f === 'secret' && a.secret); });
    return '<div class="rp-ach-sum"><b class="num">' + all.filter(function (a) { return a.on; }).length + '/' + all.length + '</b> הישגים נפתחו</div>' +
      '<div class="rp-filter">' + [['all', 'הכל'], ['on', 'נפתחו'], ['off', 'נעולים'], ['secret', 'סודיים']].map(function (x) { return '<button class="' + (f === x[0] ? 'on' : '') + '" data-rp-achf="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="rp-ach-list">' + shown.sort(function (a, b) { return (b.on - a.on) || (RAR.indexOf(b.rar) - RAR.indexOf(a.rar)); }).map(achRow).join('') + '</div>';
  }

  function tabChests() {
    var c = R().chests, ids = Object.keys(c).sort(function (a, b) { return c[b].at - c[a].at; });
    var closed = ids.filter(function (id) { return !c[id].opened; }), open = ids.filter(function (id) { return c[id].opened; }).slice(0, 20);
    return '<p class="page-sub">תיבות מתקבלות מאבני דרך: Evolution, כל 5 רמות, רצפים, ניצחון על Boss, הישגים, יום 7 בפרס היומי ואיסוף כל המשימות היומיות. התוכן של כל תיבה נקבע מראש ואי אפשר לפתוח אותה פעמיים.</p>' +
      (closed.length ? '<div class="rp-chest-grid">' + closed.map(function (id) { var x = c[id]; return '<button class="rp-chest rar-' + CHESTS[x.tier].rar + '" data-rp-chest="' + esc(id) + '">' + chestSvg(x.tier) + '<b>' + CHESTS[x.tier].he + '</b><small>' + esc(x.src || '') + '</small><span class="btn btn-primary btn-sm">פתח</span></button>'; }).join('') + '</div>' : '<div class="card rp-card"><p class="page-sub">אין כרגע תיבות סגורות. הן מגיעות מאבני דרך, אז המשך להתקדם.</p></div>') +
      (open.length ? '<div class="lbl" style="margin-top:14px;">נפתחו לאחרונה</div><div class="rp-tx">' + open.map(function (id) { var x = c[id], rw = x.reward || {}; return '<div class="rp-tx-row"><span>' + CHESTS[x.tier].he + '</span><span class="rp-tx-l">' + esc(x.src || '') + '</span><b>' + (rw.type === 'item' ? esc((ITEM[rw.id] || {}).name || '') : '+' + (rw.amount || 0) + ' 🪙') + '</b></div>'; }).join('') + '</div>' : '');
  }

  function shopCard(it) {
    var o = owns(it.id), eq = R().equipped[it.slot] === it.id || (!R().equipped[it.slot] && it.free && (it.v === 'wanderer' || it.v === 'linen' || it.v === 'simple' || it.v === 'cream' || it.v === 'confetti')), coins = (S().shop || {}).coins || 0, miss = it.price - coins;
    var act;
    if (o) act = eq ? (it.free && it.slot !== 'theme' && it.slot !== 'title' ? '<span class="rp-chip ok">✓ בשימוש</span>' : '<button class="btn btn-ghost btn-sm" data-rp-uneq="' + it.slot + '">הסר</button>') : '<button class="btn btn-primary btn-sm" data-rp-eq="' + it.id + '">צייד</button>';
    else if (it.ach) act = '<span class="rp-chip">🔒 נפתח בהישג</span>';
    else if (it.skill) act = '<span class="rp-chip">🔒 עץ יכולות רמה 10</span>';
    else act = miss > 0 ? '<button class="btn btn-ghost btn-sm" disabled>' + COIN + it.price + '</button><small class="rp-miss">חסרים ' + fmt(miss) + '</small>' : '<button class="btn btn-primary btn-sm" data-rp-buy="' + it.id + '">' + COIN + it.price + '</button>';
    return '<div class="rp-item rar-' + it.rarity + (o ? ' owned' : '') + (eq ? ' eq' : '') + '"><div class="rp-item-prev">' + itemPreview(it) + '</div><div class="rp-item-n">' + esc(it.name) + '</div><div class="rar-txt">' + RAR_HE[it.rarity] + (o ? ' · Owned' : '') + '</div><div class="rp-item-act">' + act + '</div></div>';
  }
  function tabShop() {
    var coins = (S().shop || {}).coins || 0;
    return '<div class="rp-shop-head"><span class="rp-st-coin">' + COIN + '<b class="num">' + fmt(coins) + '</b></span><span class="page-sub">נשאר לך לבזבז</span><button class="btn btn-ghost btn-sm" id="rp-wallet">היסטוריה</button></div>' +
      '<div class="rp-filter">' + SHOP_GROUPS.map(function (g) { return '<button class="' + (ui.grp === g[0] ? 'on' : '') + '" data-rp-grp="' + g[0] + '">' + g[1] + '</button>'; }).join('') + '</div>' +
      '<div class="rp-rar-legend">' + RAR.map(function (r) { return '<span class="rar-' + r + '"><i></i>' + RAR_HE[r] + '</span>'; }).join('') + '</div>' +
      SLOTS.filter(function (s) { return s.group === ui.grp; }).map(function (sl) {
        return '<div class="rp-sec-h"><b>' + sl.he + '</b></div><div class="rp-item-grid">' + ITEMS.filter(function (it) { return it.slot === sl.id; }).map(shopCard).join('') + '</div>';
      }).join('');
  }

  function bval(b, lv) { var pc = b.unit.charAt(0) === '%'; return '<bdi dir="ltr">+' + (lv * b.per) + (pc ? '%' : '') + '</bdi>' + (pc ? ' ' : '') + (pc ? b.unit.slice(1).trim() : b.unit); }
  function boosterCard(b) {
    var lv = bl(b.id), coins = (S().shop || {}).coins || 0, plv = api().level(), lockd = plv < b.lvl;
    var sh = (S().shop || {}).potionsOwned || {}, held = b.consumable ? (sh.streak_shield || 0) : 0;
    var max = b.consumable ? 1 : b.max, full = b.consumable ? held >= 1 : lv >= b.max, cost = b.consumable ? b.costs[0] : b.costs[lv];
    var state = lockd ? 'locked' : full ? 'owned' : 'avail';
    var eff = b.consumable ? (held ? 'במלאי: מגן אחד' : 'אין במלאי') : b.id === 'doubleXP' ? (lv ? 'XP כפול ל-' + (b.base + (lv - 1) * b.per) + ' דק׳' : 'לא נרכש') : (lv ? bval(b, lv) : 'לא נרכש') + (!full && !b.consumable && b.max > 1 ? ' ← בדרגה הבאה ' + bval(b, lv + 1) : '');
    var act = lockd ? '<span class="rp-chip">🔒 רמה ' + b.lvl + '</span>' : full ? '<span class="rp-chip ok">' + (b.consumable ? '✓ במלאי' : '✓ MAX') + '</span>' :
      (coins < cost ? '<button class="btn btn-ghost btn-sm" disabled>' + COIN + cost + '</button><small class="rp-miss">חסרים ' + fmt(cost - coins) + '</small>' : '<button class="btn btn-primary btn-sm" data-rp-boost="' + b.id + '">' + COIN + cost + (b.consumable ? ' קנה' : lv ? ' שדרג' : ' קנה') + '</button>');
    var extra = '';
    if (b.id === 'doubleXP' && lv) { var f = R().flags, cd = f.dxpAt ? f.dxpAt + 72 * 3600e3 - Date.now() : 0; extra = cd > 0 ? '<small class="page-sub">זמין שוב בעוד ' + Math.ceil(cd / 3600e3) + ' שעות</small>' : '<button class="btn btn-primary btn-sm" id="rp-dxp">⚡ הפעל עכשיו</button>'; }
    return '<div class="rp-boost st-' + state + '"><div class="rp-boost-h"><span class="rp-boost-ic">' + ic(b.ic) + '</span><div><b>' + b.name + '</b><div class="page-sub">' + b.he + '</div></div></div>' +
      '<div class="rp-boost-eff">' + eff + '</div>' + (b.consumable ? '' : bar(lv / max * 100, 'gold') + '<div class="page-sub num">דרגה ' + lv + '/' + max + '</div>') +
      '<div class="rp-item-act">' + act + extra + '</div></div>';
  }
  function tabBoost() {
    var demo = G().previewXP(20, 'task', { category: 'learning' }), demoC = G().previewCoins(4, 'task', {});
    return '<div class="card rp-card"><div class="lbl">🧮 התגמול שלך עכשיו</div><p class="page-sub">משימת למידה רגילה: <b dir="ltr">20 → ' + demo + ' XP</b>, ומטבעות: <b dir="ltr">4 → ' + demoC + '</b>. שברים נשמרים ומשולמים עם הפרס הבא. כל הבונוסים מחושבים אוטומטית, ויש להם תקרה משותפת (‎+60%‎) כדי לשמור על איזון. הבוסטרים האלה באים בנוסף לשדרוגים ולעץ היכולות.</p></div>' +
      BGRP.map(function (g) { return '<div class="rp-sec-h"><b>' + g[1] + '</b></div><div class="rp-boost-grid">' + BOOSTERS.filter(function (b) { return b.grp === g[0]; }).map(boosterCard).join('') + '</div>'; }).join('');
  }

  function svgBars(vals, labels, color, h) {
    h = h || 120; var max = Math.max.apply(null, vals.concat([1])), w = 100 / vals.length;
    return '<svg class="rp-chart" viewBox="0 0 100 ' + (h + 16) + '" preserveAspectRatio="none" role="img">' + vals.map(function (v, i) { var bh = v / max * h; return '<rect x="' + (i * w + w * 0.18) + '" y="' + (h - bh) + '" width="' + (w * 0.64) + '" height="' + Math.max(0.5, bh) + '" rx="1.2" fill="' + color + '" opacity="' + (i === vals.length - 1 ? 1 : 0.55) + '"><title>' + labels[i] + ': ' + v + '</title></rect>'; }).join('') + '</svg>' +
      '<div class="rp-chart-l">' + labels.map(function (l) { return '<span>' + l + '</span>'; }).join('') + '</div>';
  }
  function tabStats() {
    var g = S().gam || {}, tbd = S().tasksByDate || {}, k = tk(), tot = walletTotals(), doneAll = 0, rates = [];
    Object.keys(tbd).forEach(function (d) { var l = tbd[d] || [], n = l.filter(function (t) { return t.done; }).length; doneAll += n; if (d <= k && d > addDays(k, -30) && l.length) rates.push(n / l.length); });
    var rate = rates.length ? Math.round(rates.reduce(function (a, b) { return a + b; }, 0) / rates.length * 100) : 0;
    var w7 = [], wl = [], DN = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];
    for (var i = 6; i >= 0; i--) { var d = addDays(k, -i), l = tbd[d] || []; w7.push(l.filter(function (t) { return t.done; }).length); wl.push(DN[parse(d).getDay()]); }
    var ev = g.xpEvents || {}, w8 = [0, 0, 0, 0, 0, 0, 0, 0], w8l = [], ws = weekStart(k), m6 = [0, 0, 0, 0, 0, 0], m6l = [], now = new Date();
    for (var j = 7; j >= 0; j--) w8l.push(addDays(ws, -7 * j).slice(5).split('-').reverse().join('/'));
    for (var q = 5; q >= 0; q--) { var md = new Date(now.getFullYear(), now.getMonth() - q, 1); m6l.push((md.getMonth() + 1) + '/' + String(md.getFullYear()).slice(2)); }
    Object.keys(ev).forEach(function (id) { var e = ev[id]; if (!e || !e.at) return; var dk = C.dkey(new Date(e.at)); var wi = 7 - Math.floor((C.parseKey(ws) - C.parseKey(weekStart(dk))) / (7 * 864e5)); if (wi >= 0 && wi < 8) w8[wi] += e.xp || 0; var dt = new Date(e.at), mi = 5 - ((now.getFullYear() - dt.getFullYear()) * 12 + now.getMonth() - dt.getMonth()); if (mi >= 0 && mi < 6) m6[mi] += e.xp || 0; });
    var sk = skills();
    var tile = function (v, l) { return '<div class="rp-tile"><b class="num">' + v + '</b><span>' + l + '</span></div>'; };
    return '<div class="rp-tiles">' + tile(fmt(g.totalXP || 0), 'Total XP') + tile(fmt(tot.earned), 'מטבעות שהרווחת') + tile(fmt(doneAll), 'משימות שהושלמו') + tile(rate + '%', 'השלמה יומית (30 יום)') + tile(((g.streak || {}).current || 0) + '🔥', 'רצף נוכחי') + tile((g.streak || {}).longest || 0, 'שיא רצף') + tile(fmt(R().flags.questsDone || 0), 'משימות יומיות') + tile(R().flags.bossWins || 0, 'Boss-ים שהובסו') + '</div>' +
      '<div class="card rp-card"><div class="lbl">השבוע: משימות ביום</div>' + svgBars(w7, wl, 'var(--accent)') + '</div>' +
      '<div class="card rp-card"><div class="lbl">XP לפי שבוע (8 שבועות)</div>' + svgBars(w8, w8l, 'var(--accent-2)') + '</div>' +
      '<div class="card rp-card"><div class="lbl">XP לפי חודש</div>' + svgBars(m6, m6l, 'var(--accent)') + '</div>' +
      '<div class="card rp-card"><div class="lbl">התקדמות לפי תחומים</div>' + DOMAINS.map(function (D) { var s = sk[D.id]; return '<div class="rp-dom-row"><span>' + D.he + '</span>' + bar(Math.min(100, (s.lv - 1 + s.pct / 100) / 10 * 100), '') + '<b class="num">Lv ' + s.lv + '</b></div>'; }).join('').replace(/class="rp-bar "/g, 'class="rp-bar dom"') + '</div>';
  }

  function tabStreak() {
    var g = S().gam || {}, st = g.streak || {}, shield = ((S().shop || {}).potionsOwned || {}).streak_shield || 0, y = addDays(tk(), -1), ms = [[3, '15 מטבעות'], [7, '35 מטבעות + תיבת כסף'], [14, '70 מטבעות'], [30, '150 מטבעות + תיבת זהב'], [60, '300 מטבעות'], [100, '500 מטבעות + תיבה אגדית']];
    var cal = ''; try { cal = G().streakCalendarHtml(); } catch (e) {}
    return '<div class="rp-tiles">' + '<div class="rp-tile"><b class="num">' + (st.current || 0) + '🔥</b><span>רצף נוכחי</span></div><div class="rp-tile"><b class="num">' + (st.longest || 0) + '</b><span>שיא</span></div><div class="rp-tile"><b class="num">' + shield + '</b><span>מגני רצף</span></div></div>' +
      (shield && !successDay(y) ? '<div class="card rp-card"><div class="lbl">🛡 אתמול נשבר הרצף</div><p class="page-sub">יש לך מגן רצף. להפעיל אותו על אתמול?</p><button class="btn btn-primary btn-sm" id="rp-shield">הפעל מגן</button></div>' : '') +
      '<div class="card rp-card"><div class="lbl">לוח ההתקדמות</div>' + cal + '</div>' +
      '<div class="card rp-card"><div class="lbl">פרסי אבני דרך</div>' + ms.map(function (m) { var got = (st.longest || 0) >= m[0]; return '<div class="rp-next-row' + (got ? ' evo' : '') + '"><span>' + (got ? '✓' : '🔒') + ' ' + m[0] + ' ימים</span><span>' + m[1] + '</span></div>'; }).join('') + '</div>' +
      '<p class="page-sub">יום שלא הצליח לא מוחק כלום: ה-XP, המטבעות והרמה נשארים. הרצף מתחיל מחדש, ויש בונוס "חזרה לשגרה" במשימות היומיות.</p>';
  }

  function tabOpts() {
    var gs = (S().gam || {}).settings || {}, f = R().flags;
    var row = function (id, label, on, sub) { return '<label class="rp-opt"><span><b>' + label + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '></label>'; };
    return '<div class="card rp-card">' + row('rp-o-anim', 'אנימציות', gs.animations !== false, 'כבוי = בלי תנועה, גם בעליית רמה') + row('rp-o-part', 'חלקיקים', gs.particles !== false) + row('rp-o-sound', 'צלילים', !!gs.sound, 'צליל קטן בהשלמה, עליית רמה ופתיחת הישג') + row('rp-o-hud', 'פס רמה ומטבעות למעלה', f.hud !== false, 'מוצג בכל המסכים') + '</div>';
  }

  /* ================= ACTIONS ================= */
  function buyItem(id, btn) {
    var it = ITEM[id]; if (!it || owns(id) || locked(it)) return;
    var res = G().spend(it.price, 'cosmetic_rpg', { id: id });
    if (!res.ok) { api().toast(res.reason === 'insufficient_coins' ? 'חסרים ' + res.missing + ' מטבעות' : 'הקנייה נכשלה', 'error'); return; }
    R().owned[id] = true; R().equipped[it.slot] = id; save();
    if (it.slot === 'theme') applyTheme();
    celebrate(btn, it.rarity); api().toast('נקנה וצויד: ' + it.name, 'success'); tick(); checkAch(); refreshOpen();
  }
  function equip(id) { var it = ITEM[id]; if (!it || !owns(id)) return; R().equipped[it.slot] = id; save(); if (it.slot === 'theme') applyTheme(); checkAch(); refreshOpen(); mountHud(); }
  function unequip(slot) { delete R().equipped[slot]; save(); if (slot === 'theme') applyTheme(); refreshOpen(); }
  function buyBooster(id, btn) {
    var b = BOOST[id]; if (!b || api().level() < b.lvl) return;
    if (b.consumable) {
      var po = S().shop.potionsOwned; if ((po.streak_shield || 0) >= 1) return;
      var r0 = G().spend(b.costs[0], 'booster', { id: id }); if (!r0.ok) { api().toast('חסרים ' + r0.missing + ' מטבעות', 'error'); return; }
      po.streak_shield = (po.streak_shield || 0) + 1; save();
    } else {
      var lv = bl(id); if (lv >= b.max) return;
      var res = G().spend(b.costs[lv], 'booster', { id: id, level: lv + 1 });
      if (!res.ok) { api().toast('חסרים ' + res.missing + ' מטבעות', 'error'); return; }
      R().boosters[id] = lv + 1; save(); skillCache = null;
    }
    celebrate(btn, 'epic'); api().toast(b.name + (b.consumable ? ' נוסף למלאי' : ' → דרגה ' + bl(id)), 'success'); tick(); refreshOpen();
  }
  function activateDoubleXP() {
    var lv = bl('doubleXP'), f = R().flags; if (!lv) return;
    if (f.dxpAt && Date.now() - f.dxpAt < 72 * 3600e3) return;
    var sh = S().shop, mins = 30 + (lv - 1) * 15, now = Date.now();
    // reuses the existing potion engine (x2 XP), so it never stacks with an XP potion: the strongest one wins
    sh.activePotions = sh.activePotions || [];
    sh.activePotions.push({ potionId: 'xp_potion', activatedAt: now, expiresAt: now + mins * 60000, source: 'doubleXP' });
    f.dxpAt = now; save();
    api().toast('⚡ XP כפול פעיל ל-' + mins + ' דקות', 'success'); refreshOpen();
  }
  function celebrate(el, rar) {
    if (motionOff() || !el) return;
    var host = el.closest('.rp-item, .rp-boost') || el;
    host.classList.remove('rp-bought'); void host.offsetWidth; host.classList.add('rp-bought');
    try { G().particles(host, rar === 'mythic' || rar === 'legendary' ? 22 : 12); } catch (e) {}
    tone(rar === 'mythic' ? 988 : 784, 0.14);
  }
  function openChestModal(id) {
    var c = R().chests[id]; if (!c || c.opened) return;
    var m = U().openModal('<div class="rp-chest-modal rar-' + CHESTS[c.tier].rar + '"><div class="rp-chest-stage">' + chestSvg(c.tier) + '</div><h3>' + CHESTS[c.tier].he + '</h3><p class="page-sub">' + esc(c.src || '') + '</p><div class="rp-chest-reward" id="rp-cr"></div><div class="modal-actions"><button class="btn btn-primary btn-block" id="rp-cgo">🗝 פתח</button></div></div>', { noFocus: true });
    m.querySelector('#rp-cgo').onclick = function () {
      var btn = this; btn.disabled = true;
      var stage = m.querySelector('.rp-chest-stage'); stage.classList.add('shake');
      setTimeout(function () {
        var rew = openChest(id); if (!rew) { api().closeModal(); return; }
        stage.classList.remove('shake'); stage.innerHTML = chestSvg(c.tier, true);
        var it = rew.type === 'item' ? ITEM[rew.id] : null, rar = it ? it.rarity : CHESTS[c.tier].rar;
        var out = m.querySelector('#rp-cr'); out.className = 'rp-chest-reward show rar-' + rar;
        out.innerHTML = it ? '<div class="rp-item-prev">' + itemPreview(it) + '</div><b>' + esc(it.name) + '</b><span class="rar-txt">' + RAR_HE[it.rarity] + ' · ' + (SLOTS.filter(function (s) { return s.id === it.slot; })[0] || {}).he + '</span>' : '<div class="rp-big-coin">' + COIN + '</div><b class="num">+' + rew.amount + ' מטבעות</b>';
        try { if (!motionOff()) G().particles(m, rar === 'mythic' || rar === 'legendary' ? 26 : 14); } catch (e) {}
        tone(rar === 'mythic' || rar === 'legendary' ? 988 : 784, 0.18);
        btn.disabled = false; btn.textContent = it ? 'צייד עכשיו' : 'מעולה';
        btn.onclick = function () { if (it) equip(it.id); api().closeModal(); tick(); refreshOpen(); };
        checkAch();
      }, motionOff() ? 10 : 900);
    };
  }
  function bossVictory(b) {
    var m = U().openModal('<div class="rp-victory"><div class="rp-victory-tag">VICTORY</div><div class="rp-boss-art big"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' + b.B.glyph + '</svg></div><h3>' + esc(b.B.he) + ' הובס!</h3><p class="page-sub">' + b.D.he + ' · ' + b.tgt + ' ' + BOSS_M[b.B.m] + '</p><div class="rp-row-h" style="justify-content:center;">' + rewardTag(b.xp, b.coins, 'boss', { quest: true }) + '</div><p class="page-sub">ו' + CHESTS[b.chest].he + ' מחכה לך בתיבות.</p><div class="modal-actions"><button class="btn btn-primary btn-block" id="rp-v-ok">לתיבות</button></div></div>', { noFocus: true });
    try { if (!motionOff()) G().particles(m, 24); } catch (e) {}
    tone(523, 0.2);
    m.querySelector('#rp-v-ok').onclick = function () { api().closeModal(); ui.tab = 'chests'; refreshOpen(); api().flushXP(null); };
  }

  function wire(el) {
    var on = function (sel, fn) { el.querySelectorAll(sel).forEach(function (b) { b.addEventListener('click', function (e) { fn(b, e); }); }); };
    on('[data-rp-open]', function (b) { ui.tab = b.dataset.rpOpen; render(el); });
    on('[data-rp-slot]', function (b) { var sl = SLOTS.filter(function (s) { return s.id === b.dataset.rpSlot; })[0]; ui.grp = sl ? sl.group : 'avatar'; ui.tab = 'shop'; render(el); });
    var dl = el.querySelector('#rp-daily'); if (dl) dl.onclick = function () { claimDaily(dl); render(el); };
    var cb = el.querySelector('#rp-cb'); if (cb) cb.onclick = function () { claimComeback(cb); render(el); };
    on('[data-rp-claim]', function (b) { if (claimQuest(b.dataset.rpClaim, b)) { var card = b.closest('.rp-quest'); if (card && !motionOff()) { card.classList.add('rp-claimed-anim'); try { G().particles(card, 10); } catch (e) {} } setTimeout(function () { render(el); }, motionOff() ? 0 : 450); } });
    on('[data-rp-reroll]', function (b) { if (rerollQuest(b.dataset.rpReroll)) render(el); });
    on('[data-rp-diff]', function (b) { var p = b.dataset.rpDiff.split('|'); R().boss[p[0]].diff = p[1]; save(); render(el); });
    on('[data-rp-boss]', function (b) { var w = claimBoss(b.dataset.rpBoss); if (w) { render(el); bossVictory(w); } });
    on('[data-rp-achf]', function (b) { ui.achF = b.dataset.rpAchf; render(el); });
    on('[data-rp-chest]', function (b) { openChestModal(b.dataset.rpChest); });
    on('[data-rp-grp]', function (b) { ui.grp = b.dataset.rpGrp; render(el); });
    on('[data-rp-buy]', function (b) { buyItem(b.dataset.rpBuy, b); });
    on('[data-rp-eq]', function (b) { equip(b.dataset.rpEq); });
    on('[data-rp-uneq]', function (b) { unequip(b.dataset.rpUneq); });
    on('[data-rp-boost]', function (b) { buyBooster(b.dataset.rpBoost, b); });
    var dx = el.querySelector('#rp-dxp'); if (dx) dx.onclick = activateDoubleXP;
    var wl = el.querySelector('#rp-wallet'); if (wl) wl.onclick = openWallet;
    var shd = el.querySelector('#rp-shield'); if (shd) shd.onclick = function () { var r = G().useStreakShield ? G().useStreakShield() : { ok: false }; api().toast(r.ok ? '🛡 הרצף נשמר' : 'לא ניתן להפעיל עכשיו', r.ok ? 'success' : 'error'); render(el); mountHud(); };
    var gs = (S().gam || {}).settings || {};
    var bind = function (id, fn) { var x = el.querySelector('#' + id); if (x) x.onchange = function () { fn(x.checked); save(); motionClass(); mountHud(); }; };
    bind('rp-o-anim', function (v) { gs.animations = v; }); bind('rp-o-part', function (v) { gs.particles = v; }); bind('rp-o-sound', function (v) { gs.sound = v; }); bind('rp-o-hud', function (v) { R().flags.hud = v; });
  }
  function motionClass() { document.documentElement.classList.toggle('rp-still', motionOff()); }

  /* ================= REGISTER + BOOT ================= */
  F.modules.push({ id: 'rpg', label: 'מסע הגיבור', icon: 'star', group: 'growth', nav: true, render: render });
  F.rpg = { openRpg: openRpg, emblem: emblem, tierOf: tierOf, TIERS: TIERS, ITEMS: ITEMS, BOOSTERS: BOOSTERS, questDay: questDay, bossesNow: bossesNow, skills: skills, chestRoll: chestRoll, openChest: openChest, claimQuest: claimQuest, claimDaily: claimDaily, dailyState: dailyState, xpMod: xpMod, coinMod: coinMod, checkAch: checkAch };
  F.boot = (function (prev) { return function () {
    if (prev) prev.apply(this, arguments);
    try {
      var r = R();
      if (!r.flags.heroTopV1) {
        // the level card goes right under "now" on the home screen (the user can still reorder it)
        r.flags.heroTopV1 = true; var dd = (S().prefs || {}).dashboard;
        if (dd && Array.isArray(dd.order)) { var ix = dd.order.indexOf('gamer'); if (ix >= 0) dd.order.splice(ix, 1); var nw = dd.order.indexOf('now'); if (nw >= 0) dd.order.splice(nw + 1, 0, 'gamer'); else dd.order.unshift('now', 'gamer'); }
        if (dd && dd.hidden) delete dd.hidden.gamer;
        save();
      }
      if (!r.flags.themeV1) { r.flags.themeV1 = true; if (!r.equipped.theme) r.equipped.theme = 'th_sand'; if (!r.flags.welcome) { r.flags.welcome = true; r.chests.welcome = { tier: 'silver', src: 'ברוך הבא למסע', at: Date.now(), opened: false }; } save(); }
      G().addMod('xp', xpMod); G().addMod('coin', coinMod);
      applyTheme(); motionClass();
      try { new MutationObserver(function () { applyTheme(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); } catch (e) {}
      checkMilestones(); checkAch();
      mountHud(); booted = true; setInterval(tick, 700);
      var prevSettings = F.hooks.settings;
      F.hooks.settings = function (el) { if (prevSettings) prevSettings(el); try { var c = document.createElement('div'); c.className = 'card rp-card'; c.innerHTML = '<div class="lbl">⚔️ מסע הגיבור</div><p class="page-sub">ערכת עיצוב, אנימציות, צלילים ופס הרמה והמטבעות.</p><div class="fx-btn-row"><button class="btn btn-ghost btn-sm" id="rp-s-theme">🎨 ערכות עיצוב</button><button class="btn btn-ghost btn-sm" id="rp-s-opts">הגדרות משחק</button></div>'; el.appendChild(c); c.querySelector('#rp-s-theme').onclick = function () { ui.grp = 'themes'; openRpg('shop'); }; c.querySelector('#rp-s-opts').onclick = function () { openRpg('opts'); }; } catch (e) {} };
    } catch (e) { console.error('rpg boot', e); }
  }; })(F.boot);
})();
