import * as THREE from './vendor/three.module.min.js';

/**
 * Procedural 16-bit Octopath Traveler HD-2D pixel-art textures & shaders.
 * Every surface uses crisp nearest-neighbor pixel art paired with Three.js PBR lighting.
 */

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function finalizePixelTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/** Aged stone flagstone floor with warm mortar seams (Octopath tavern/manor floor). */
export function createStoneFloorTextures(repeatX = 9, repeatY = 9) {
  const size = 64;
  const colCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colCanvas.width = colCanvas.height = bumpCanvas.width = bumpCanvas.height = size;
  const ctx = colCanvas.getContext('2d');
  const bctx = bumpCanvas.getContext('2d');
  const rand = makeRng(104729);

  // Dark slate mortar base
  ctx.fillStyle = '#1b1d24';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#181818';
  bctx.fillRect(0, 0, size, size);

  const tiles = [
    [1, 1, 30, 14], [33, 1, 30, 14],
    [1, 17, 14, 14], [17, 17, 30, 14], [49, 17, 14, 14],
    [1, 33, 30, 14], [33, 33, 30, 14],
    [1, 49, 14, 14], [17, 49, 30, 14], [49, 49, 14, 14],
  ];

  const palettes = [
    ['#3c3b42', '#4c4950', '#2c2c33'],
    ['#444046', '#565055', '#322f35'],
    ['#363840', '#464852', '#262830'],
    ['#4a4344', '#5c5352', '#353032'],
  ];

  for (const [tx, ty, tw, th] of tiles) {
    const [mid, hi, sh] = palettes[Math.floor(rand() * palettes.length)];
    ctx.fillStyle = mid;
    ctx.fillRect(tx, ty, tw, th);
    bctx.fillStyle = '#c8c8c8';
    bctx.fillRect(tx, ty, tw, th);

    // Top-left bevel highlight, bottom-right shadow
    ctx.fillStyle = hi;
    ctx.fillRect(tx, ty, tw, 1);
    ctx.fillRect(tx, ty, 1, th);
    ctx.fillStyle = sh;
    ctx.fillRect(tx, ty + th - 1, tw, 1);
    ctx.fillRect(tx + tw - 1, ty, 1, th);

    bctx.fillStyle = '#f0f0f0';
    bctx.fillRect(tx, ty, tw, 1);
    bctx.fillStyle = '#707070';
    bctx.fillRect(tx, ty + th - 1, tw, 1);

    // Subtle pixel stone speckles
    for (let i = 0; i < 16; i++) {
      const sx = tx + 1 + Math.floor(rand() * Math.max(1, tw - 2));
      const sy = ty + 1 + Math.floor(rand() * Math.max(1, th - 2));
      ctx.fillStyle = rand() > 0.5 ? hi : sh;
      ctx.fillRect(sx, sy, 1, 1);
      bctx.fillStyle = rand() > 0.5 ? '#dadada' : '#9c9c9c';
      bctx.fillRect(sx, sy, 1, 1);
    }
  }

  return {
    map: finalizePixelTexture(colCanvas, repeatX, repeatY, true),
    bumpMap: finalizePixelTexture(bumpCanvas, repeatX, repeatY, false),
  };
}

/** Warm pixel-art timber floorboards for bedrooms. */
export function createWoodFloorTextures(repeatX = 5, repeatY = 5) {
  const size = 64;
  const colCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colCanvas.width = colCanvas.height = bumpCanvas.width = bumpCanvas.height = size;
  const ctx = colCanvas.getContext('2d');
  const bctx = bumpCanvas.getContext('2d');
  const rand = makeRng(22307);

  ctx.fillStyle = '#241812';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#202020';
  bctx.fillRect(0, 0, size, size);

  const woodTones = [
    ['#5d402c', '#725138', '#442c1d'],
    ['#684831', '#7d5a3e', '#4d3321'],
    ['#543927', '#694933', '#3d271a'],
  ];

  for (let row = 0; row < 8; row++) {
    const py = row * 8;
    const seamX = (row % 2 === 0 ? 18 : 44) + Math.floor(rand() * 8);
    const segments = [[0, seamX - 1], [seamX + 1, size - seamX - 1]];
    for (const [sx, sw] of segments) {
      const [mid, hi, sh] = woodTones[Math.floor(rand() * woodTones.length)];
      ctx.fillStyle = mid;
      ctx.fillRect(sx, py + 1, sw, 6);
      ctx.fillStyle = hi;
      ctx.fillRect(sx, py + 1, sw, 1);
      ctx.fillStyle = sh;
      ctx.fillRect(sx, py + 6, sw, 1);

      bctx.fillStyle = '#c4c4c4';
      bctx.fillRect(sx, py + 1, sw, 6);

      // Horizontal wood grain pixels
      for (let g = 0; g < 6; g++) {
        const gx = sx + Math.floor(rand() * Math.max(1, sw - 4));
        const gy = py + 2 + Math.floor(rand() * 4);
        ctx.fillStyle = rand() > 0.45 ? sh : hi;
        ctx.fillRect(gx, gy, 3 + Math.floor(rand() * 4), 1);
      }
    }
  }

  return {
    map: finalizePixelTexture(colCanvas, repeatX, repeatY, true),
    bumpMap: finalizePixelTexture(bumpCanvas, repeatX, repeatY, false),
  };
}

/** Octopath Traveler manor wall: warm stone masonry upper + carved dark-oak wainscoting lower. */
export function createManorWallTextures(repeatX = 2, repeatY = 1) {
  const w = 64, h = 64;
  const colCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colCanvas.width = bumpCanvas.width = w;
  colCanvas.height = bumpCanvas.height = h;
  const ctx = colCanvas.getContext('2d');
  const bctx = bumpCanvas.getContext('2d');
  const rand = makeRng(8191);

  // Upper weathered plaster & cut-stone ashlar (y = 0..41)
  ctx.fillStyle = '#312c2a';
  ctx.fillRect(0, 0, w, 42);
  bctx.fillStyle = '#383838';
  bctx.fillRect(0, 0, w, 42);

  for (let row = 0; row < 5; row++) {
    const by = row * 8;
    const offset = (row % 2) * 16;
    for (let col = -1; col < 3; col++) {
      const bx = col * 32 + offset;
      const tone = rand();
      const mid = tone > 0.65 ? '#75685d' : (tone > 0.3 ? '#685c53' : '#5c524b');
      const hi = tone > 0.5 ? '#887a6d' : '#7a6d62';
      const sh = '#49403b';
      ctx.fillStyle = mid;
      ctx.fillRect(bx + 1, by + 1, 30, 6);
      ctx.fillStyle = hi;
      ctx.fillRect(bx + 1, by + 1, 30, 1);
      ctx.fillStyle = sh;
      ctx.fillRect(bx + 1, by + 6, 30, 1);

      bctx.fillStyle = '#b8b8b8';
      bctx.fillRect(bx + 1, by + 1, 30, 6);

      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = rand() > 0.5 ? hi : sh;
        ctx.fillRect(bx + 2 + Math.floor(rand() * 26), by + 2 + Math.floor(rand() * 4), 1, 1);
      }
    }
  }

  // Brass chair rail molding (y = 42..44)
  ctx.fillStyle = '#b48f4d';
  ctx.fillRect(0, 42, w, 1);
  ctx.fillStyle = '#7e5e2e';
  ctx.fillRect(0, 43, w, 2);
  bctx.fillStyle = '#ffffff';
  bctx.fillRect(0, 42, w, 3);

  // Lower dark walnut wainscoting panels (y = 45..63)
  ctx.fillStyle = '#35251c';
  ctx.fillRect(0, 45, w, 19);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 45, w, 19);
  for (let p = 0; p < 4; p++) {
    const px = p * 16 + 2;
    ctx.fillStyle = '#473225';
    ctx.fillRect(px, 47, 12, 12);
    ctx.fillStyle = '#5a4030';
    ctx.fillRect(px, 47, 12, 1);
    ctx.fillRect(px, 47, 1, 12);
    ctx.fillStyle = '#241812';
    ctx.fillRect(px, 58, 12, 1);
    ctx.fillRect(px + 11, 47, 1, 12);
    bctx.fillStyle = '#d8d8d8';
    bctx.fillRect(px + 1, 48, 10, 10);
  }
  // Baseboard
  ctx.fillStyle = '#211712';
  ctx.fillRect(0, 61, w, 3);

  return {
    map: finalizePixelTexture(colCanvas, repeatX, repeatY, true),
    bumpMap: finalizePixelTexture(bumpCanvas, repeatX, repeatY, false),
  };
}

/** Ornate radial pixel-art tabletop with inlaid antique brass compass ring. */
export function createRoundTableTexture() {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2, cy = size / 2;
  const rand = makeRng(31337);

  ctx.fillStyle = '#4c3222';
  ctx.fillRect(0, 0, size, size);

  // Pixel oak planks
  for (let y = 0; y < size; y++) {
    const band = Math.floor(y / 8);
    const base = band % 2 === 0 ? '#553826' : '#4a3121';
    ctx.fillStyle = base;
    ctx.fillRect(0, y, size, 1);
    if (y % 8 === 0) {
      ctx.fillStyle = '#332015';
      ctx.fillRect(0, y, size, 1);
    }
    for (let x = 0; x < size; x += 3) {
      if (rand() > 0.72) {
        ctx.fillStyle = rand() > 0.5 ? '#664530' : '#3d271a';
        ctx.fillRect(x, y, 2, 1);
      }
    }
  }

  // Pixelated brass inlaid rings & 6 radial spokes pointing to the 6 seats
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx + 0.5;
      const dy = y - cy + 0.5;
      const r = Math.hypot(dx, dy);
      if ((r >= 41 && r <= 44) || (r >= 14 && r <= 16)) {
        ctx.fillStyle = (x + y) % 3 === 0 ? '#e3c072' : '#b28b45';
        ctx.fillRect(x, y, 1, 1);
      } else if (r < 14) {
        ctx.fillStyle = '#3b2419';
        ctx.fillRect(x, y, 1, 1);
        if (Math.abs(dx) < 1.2 || Math.abs(dy) < 1.2) {
          ctx.fillStyle = '#cfa95e';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  return finalizePixelTexture(canvas, 1, 1, true);
}

/** Studded oak & colored-crest chamber door pixel texture. */
export function createDoorTexture(accentHex) {
  const w = 32, h = 56;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Dark frame
  ctx.fillStyle = '#251a14';
  ctx.fillRect(0, 0, w, h);

  // Main oak plank panels
  ctx.fillStyle = '#4c3527';
  ctx.fillRect(2, 2, w - 4, h - 4);

  // Vertical plank grooves
  for (const x of [8, 15, 22]) {
    ctx.fillStyle = '#312117';
    ctx.fillRect(x, 3, 1, h - 6);
    ctx.fillStyle = '#604533';
    ctx.fillRect(x + 1, 3, 1, h - 6);
  }

  // Colored room heraldic inset panel
  const col = new THREE.Color(accentHex);
  const darkCol = col.clone().multiplyScalar(0.62);
  const lightCol = col.clone().lerp(new THREE.Color(0xffffff), 0.2);

  ctx.fillStyle = '#' + darkCol.getHexString();
  ctx.fillRect(5, 6, 22, 18);
  ctx.fillStyle = '#' + col.getHexString();
  ctx.fillRect(6, 7, 20, 16);
  ctx.fillStyle = '#' + lightCol.getHexString();
  ctx.fillRect(6, 7, 20, 1);
  ctx.fillRect(6, 7, 1, 16);

  // Brass iron bands + studs
  for (const y of [26, 46]) {
    ctx.fillStyle = '#2d292a';
    ctx.fillRect(2, y, w - 4, 4);
    ctx.fillStyle = '#8b7345';
    ctx.fillRect(2, y, w - 4, 1);
    for (const sx of [5, 11, 19, 25]) {
      ctx.fillStyle = '#e0be70';
      ctx.fillRect(sx, y + 1, 2, 2);
    }
  }

  // Brass ring handle on right
  ctx.fillStyle = '#e7c676';
  ctx.fillRect(24, 33, 3, 4);
  ctx.fillStyle = '#7e5d28';
  ctx.fillRect(25, 34, 1, 2);

  return finalizePixelTexture(canvas, 1, 1, true);
}

/** Crisp pixel-art room nameplate sign above each door. */
export function createPixelPlaqueTexture(name, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');
  const accent = '#' + new THREE.Color(accentHex).getHexString();

  ctx.fillStyle = '#14151d';
  ctx.fillRect(0, 0, 192, 48);
  ctx.strokeStyle = '#d4b064';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 188, 44);
  ctx.fillStyle = accent;
  ctx.fillRect(8, 8, 8, 32);
  ctx.fillRect(176, 8, 8, 32);

  ctx.fillStyle = '#f8efd9';
  ctx.font = '700 22px "Songti SC", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 96, 25);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

/** Soft glowing circular floor rug / mosaic ring under the round table. */
export function createHallRugTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2, cy = size / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = Math.hypot(x - cx + 0.5, y - cy + 0.5);
      if (r > 62) continue;
      let col = '#4f2027';
      if (r > 59) col = '#c9a359';
      else if (r > 55) col = '#2a161c';
      else if (r > 51) col = ((x + y) % 2 === 0 ? '#a88442' : '#6c2930');
      else if (r > 47) col = '#682730';
      else if (r < 34) col = '#3c1820';
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return finalizePixelTexture(canvas, 1, 1, true);
}

/** Octopath Traveler quilted bedding texture. */
export function createBeddingTexture(accentHex) {
  const w = 32, h = 48;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const c = new THREE.Color(accentHex);
  const dark = c.clone().multiplyScalar(0.68);
  const light = c.clone().lerp(new THREE.Color(0xffffff), 0.18);

  // Cream sheet top
  ctx.fillStyle = '#dfd5c0';
  ctx.fillRect(0, 0, w, 12);
  ctx.fillStyle = '#c4b79f';
  ctx.fillRect(0, 11, w, 1);

  // Colored duvet blanket
  ctx.fillStyle = '#' + c.getHexString();
  ctx.fillRect(0, 12, w, h - 12);
  // Subtle quilted diamond pixel pattern
  for (let y = 14; y < h - 2; y += 6) {
    for (let x = 2; x < w - 2; x += 6) {
      ctx.fillStyle = '#' + light.getHexString();
      ctx.fillRect(x, y, 2, 1);
      ctx.fillStyle = '#' + dark.getHexString();
      ctx.fillRect(x + 2, y + 2, 2, 1);
    }
  }
  // Gold embroidered border strip near foot
  ctx.fillStyle = '#caa65c';
  ctx.fillRect(0, h - 6, w, 2);
  return finalizePixelTexture(canvas, 1, 1, true);
}

/** Clean, bright warm cream-parchment texture for the unrolling roundtable chat scroll. */
export function createParchmentScrollTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rng = makeRng(13709);

  // Bright, refined warm ivory-vellum radial base for crisp text contrast
  const bg = ctx.createRadialGradient(size * 0.5, size * 0.48, size * 0.14, size * 0.5, size * 0.5, size * 0.72);
  bg.addColorStop(0, '#f3e8d2');
  bg.addColorStop(0.68, '#eadbc0');
  bg.addColorStop(1, '#dbc59e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  const img = ctx.getImageData(0, 0, size, size);
  const data = img.data;
  for (let y = 0; y < size; y++) {
    const wy = Math.cos(y * 0.17) * 1.0;
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const d = (rng() - 0.5) * 4.8 + Math.sin(x * 0.11 + y * 0.025) * 1.1 + wy;
      data[idx] = Math.min(255, Math.max(0, data[idx] + d));
      data[idx + 1] = Math.min(255, Math.max(0, data[idx + 1] + d * 0.96));
      data[idx + 2] = Math.min(255, Math.max(0, data[idx + 2] + d * 0.90));
    }
  }
  ctx.putImageData(img, 0, 0);

  // Soft roller-edge shading on left & right borders
  const leftShade = ctx.createLinearGradient(0, 0, 56, 0);
  leftShade.addColorStop(0, 'rgba(92, 64, 34, 0.22)');
  leftShade.addColorStop(1, 'rgba(92, 64, 34, 0)');
  ctx.fillStyle = leftShade;
  ctx.fillRect(0, 0, 56, size);
  const rightShade = ctx.createLinearGradient(size - 56, 0, size, 0);
  rightShade.addColorStop(0, 'rgba(92, 64, 34, 0)');
  rightShade.addColorStop(1, 'rgba(92, 64, 34, 0.22)');
  ctx.fillStyle = rightShade;
  ctx.fillRect(size - 56, 0, 56, size);

  // Crisp double antique frame with retro pixel-diamond corners
  ctx.strokeStyle = 'rgba(132, 98, 56, 0.34)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, size - 48, size - 48);
  ctx.strokeStyle = 'rgba(132, 98, 56, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 36, size - 72, size - 72);

  const drawPixelDiamond = (cx, cy) => {
    ctx.fillStyle = 'rgba(146, 108, 58, 0.38)';
    ctx.fillRect(cx - 2, cy - 6, 4, 12);
    ctx.fillRect(cx - 6, cy - 2, 12, 4);
    ctx.fillRect(cx - 4, cy - 4, 8, 8);
  };
  drawPixelDiamond(36, 36);
  drawPixelDiamond(size - 36, 36);
  drawPixelDiamond(36, size - 36);
  drawPixelDiamond(size - 36, size - 36);

  // Ultra-faint roundtable crest watermark in the center
  ctx.save();
  ctx.translate(size * 0.5, size * 0.5);
  ctx.strokeStyle = 'rgba(132, 98, 56, 0.055)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 190, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 168, 0, Math.PI * 2);
  ctx.stroke();
  const crestLabel = String.fromCodePoint(...[113, 114, 104, 116, 110, 138, 117, 112, 29, 138, 29, 123, 111, 120, 120].map(v => v ^ 61));
  ctx.fillStyle = 'rgba(132, 98, 56, 0.085)';
  ctx.font = '600 20px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(crestLabel, 0, 138);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  // Keep NoColorSpace so renderTarget -> postPass preserves exact bright sRGB parchment tones!
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/**
 * Custom Octopath Traveler HD-2D Post-Processing Shader:
 * - Tilt-shift vertical Depth-of-Field (sharp center band, dreamy miniature bokeh top/bottom)
 * - Soft warm highlights bloom (lanterns, chandelier, red collar LEDs, golden floor crests)
 * - Cinematic HD-2D warm-cool color grading + subtle vignette
 */
export function createHD2DPostPass() {
  const postScene = new THREE.Scene();
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const material = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null },
      uResolution: { value: new THREE.Vector2(1280, 720) },
      uDofStrength: { value: 0.52 },
      uFocusCenter: { value: 0.48 },
      uFocusBand: { value: 0.25 },
      uBloomStrength: { value: 0.16 },
      uVignette: { value: 0.18 },
      uColorGrade: { value: 1.0 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform vec2 uResolution;
      uniform float uDofStrength;
      uniform float uFocusCenter;
      uniform float uFocusBand;
      uniform float uBloomStrength;
      uniform float uVignette;
      uniform float uColorGrade;
      uniform float uTime;
      varying vec2 vUv;

      vec3 sampleColor(vec2 uv) {
        return texture2D(tDiffuse, clamp(uv, vec2(0.001), vec2(0.999))).rgb;
      }

      void main() {
        vec2 texel = 1.0 / max(uResolution, vec2(1.0));
        vec3 base = sampleColor(vUv);

        // 1. Crisp Octopath-style Tilt-Shift Depth of Field (wide crisp center, subtle top/bottom softness)
        float dist = abs(vUv.y - uFocusCenter);
        float blurFactor = smoothstep(uFocusBand, 0.54, dist) * uDofStrength;
        vec3 color = base;

        if (blurFactor > 0.01) {
          float rad = blurFactor * 2.6;
          vec3 acc = base * 0.22;
          acc += sampleColor(vUv + vec2( rad,  0.0) * texel) * 0.10;
          acc += sampleColor(vUv + vec2(-rad,  0.0) * texel) * 0.10;
          acc += sampleColor(vUv + vec2( 0.0,  rad) * texel) * 0.10;
          acc += sampleColor(vUv + vec2( 0.0, -rad) * texel) * 0.10;
          float d = rad * 0.72;
          acc += sampleColor(vUv + vec2( d,  d) * texel) * 0.095;
          acc += sampleColor(vUv + vec2(-d,  d) * texel) * 0.095;
          acc += sampleColor(vUv + vec2( d, -d) * texel) * 0.095;
          acc += sampleColor(vUv + vec2(-d, -d) * texel) * 0.095;
          color = mix(base, acc, blurFactor * 0.72);
        }

        // 2. Subtle Warm HD-2D Glow / Bloom only on true bright lamp highlights
        vec3 bloom = vec3(0.0);
        float br = 4.2;
        vec2 offsets[8];
        offsets[0] = vec2( br,  0.0);
        offsets[1] = vec2(-br,  0.0);
        offsets[2] = vec2( 0.0,  br);
        offsets[3] = vec2( 0.0, -br);
        offsets[4] = vec2( br * 0.7,  br * 0.7);
        offsets[5] = vec2(-br * 0.7,  br * 0.7);
        offsets[6] = vec2( br * 0.7, -br * 0.7);
        offsets[7] = vec2(-br * 0.7, -br * 0.7);
        for (int i = 0; i < 8; i++) {
          vec3 s = sampleColor(vUv + offsets[i] * texel);
          float luma = dot(s, vec3(0.299, 0.587, 0.114));
          bloom += s * smoothstep(0.76, 1.25, luma);
        }
        bloom /= 8.0;
        color += bloom * vec3(1.08, 0.96, 0.78) * uBloomStrength;

        // 3. Subtle Octopath warm-highlight / cool-shadow split toning + S-curve (disabled on tabletop parchment)
        if (uColorGrade > 0.001) {
          float lum = dot(color, vec3(0.299, 0.587, 0.114));
          vec3 coolShadow = vec3(0.92, 0.96, 1.07);
          vec3 warmHighlight = vec3(1.05, 1.00, 0.91);
          vec3 graded = color * mix(coolShadow, warmHighlight, smoothstep(0.12, 0.78, lum));
          graded = mix(graded, graded * graded * (3.0 - 2.0 * graded), 0.14);
          color = mix(color, graded, uColorGrade);
        }

        // 4. Soft diorama vignette
        vec2 centered = (vUv - 0.5) * vec2(1.15, 1.05);
        float vig = 1.0 - smoothstep(0.38, 0.92, dot(centered, centered)) * uVignette;
        color *= vig;

        gl_FragColor = vec4(color, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  postScene.add(quad);

  return { scene: postScene, camera: postCamera, material };
}
