// Port vanilla JS de <WarpText /> (React Bits) — usa ogl
import { Renderer, Program, Mesh, Triangle, Texture } from './vendor/ogl/index.js';

const LENS_MODES = { bulge: 0, pinch: 1, swirl: 2 };
const INTRO_MS = 1600, RIPPLE_LIFE = 1.6, MAX_CLICKS = 4;

const vertex = `#version 300 es
in vec2 position;
in vec2 uv;
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragment = `#version 300 es
precision highp float;

uniform sampler2D uTextTexture;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uPointerActive;
uniform float uTime;
uniform float uWarpStrength;
uniform float uWarpScale;
uniform float uSpeed;
uniform float uPointerInfluence;
uniform float uPointerStrength;
uniform float uRefraction;
uniform float uChromatic;
uniform float uRipple;
uniform float uMotion;
uniform float uLens;
uniform float uIntro;
uniform float uReveal;
uniform float uBackdrop;
uniform vec4 uClicks[4];

in vec2 vUv;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amplitude * noise(p);
    p *= 2.02;
    amplitude *= 0.5;
  }
  return value;
}

vec4 sampleText(vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    return vec4(0.0);
  }
  return texture(uTextTexture, uv);
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float time = uTime * uSpeed;
  float scale = max(uWarpScale, 0.001);

  vec2 drift = vec2(time * 0.055, -time * 0.045);
  float n1 = fbm(uv * scale * 3.1 + drift);
  float n2 = fbm((uv + 19.17) * scale * 3.4 - drift.yx);
  vec2 ambient = (vec2(n1, n2) - 0.5) * (uWarpStrength * 0.045 * uMotion + uIntro * 0.18);

  vec2 pointerDelta = uv - uPointer;
  vec2 aspectDelta = vec2(pointerDelta.x * aspect, pointerDelta.y);
  float dist = length(aspectDelta);
  float radius = max(uPointerInfluence, 0.001);
  float t = clamp(dist / radius, 0.0, 1.0);
  float lens = smoothstep(radius, 0.0, dist) * uPointerActive;
  float bulge = t * (1.0 - t) * (1.0 - t) * 6.75 * uPointerActive;
  vec2 dir = dist > 0.0001 ? vec2(aspectDelta.x / aspect, aspectDelta.y) / dist : vec2(0.0);

  float rippleWave = sin(dist * 28.0 - time * 4.2) * 0.5 + 0.5;
  float rippleRing = (rippleWave - 0.5) * uRipple;
  vec2 pointerWarp = dir * rippleRing * bulge * uPointerStrength * 0.016;

  if (uLens > 1.5) {
    float twist = (1.0 - t) * (1.0 - t) * uPointerActive * uPointerStrength * 2.4;
    float s = sin(twist);
    float c = cos(twist);
    vec2 turned = vec2(aspectDelta.x * c - aspectDelta.y * s, aspectDelta.x * s + aspectDelta.y * c);
    pointerWarp += vec2(turned.x / aspect, turned.y) - pointerDelta;
  } else {
    float side = uLens > 0.5 ? -1.0 : 1.0;
    pointerWarp -= dir * side * bulge * uPointerStrength * 0.045;
  }

  vec2 shock = vec2(0.0);
  float shockLight = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 click = uClicks[i];
    if (click.w <= 0.0) continue;
    vec2 clickDelta = uv - click.xy;
    vec2 clickAspect = vec2(clickDelta.x * aspect, clickDelta.y);
    float clickDist = length(clickAspect);
    float age = click.z;
    float offset = (clickDist - age * 0.9) / (0.06 + age * 0.06);
    float fade = 1.0 - smoothstep(0.0, 1.6, age);
    float energy = exp(-offset * offset) * fade * smoothstep(0.0, 0.08, age) * click.w;
    vec2 clickDir = clickDist > 0.0001 ? vec2(clickAspect.x / aspect, clickAspect.y) / clickDist : vec2(0.0);
    shock -= clickDir * offset * energy * 0.09;
    shockLight += energy;
  }

  vec2 bend = pointerWarp + shock;
  vec2 rest = uv + ambient;
  vec2 splitDir = ambient + bend;
  float splitLen = length(splitDir);
  splitDir = splitLen > 0.00001 ? splitDir / splitLen : vec2(0.7071, 0.7071);
  vec2 split = splitDir * uRefraction * 0.16 * (0.35 + lens * 1.65 + uIntro * 3.0);
  float dispersion = uChromatic * 0.5;

  vec3 ink = vec3(0.0);
  vec3 cover = vec3(0.0);
  vec3 weight = vec3(0.0);
  for (int i = 0; i < 7; i++) {
    float k = 1.0 - float(i) / 3.0;
    vec4 tap = sampleText(rest + bend * (1.0 + dispersion * k) + split * k);
    vec3 band = vec3(max(k, 0.0), 1.0 - abs(k), max(-k, 0.0));
    ink += tap.rgb * band;
    cover += tap.a * band;
    weight += band;
  }
  ink /= weight;
  cover /= weight;
  float a = max(max(cover.r, cover.g), cover.b);
  vec3 color = ink + (a - cover) * uBackdrop;
  color = min(color + (lens + shockLight * 0.5) * cover.g * 0.055, vec3(a));
  fragColor = vec4(color, a) * uReveal;
}
`;

const px = v => (typeof v === 'number' ? v + 'px' : v);
const smooth = v => v * v * (3 - 2 * v);

function luminance(color) {
  const c = document.createElement('canvas'); c.width = c.height = 1;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = color; x.fillRect(0, 0, 1, 1);
  const [r, g, b] = x.getImageData(0, 0, 1, 1).data;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}
const measureLine = (ctx, line, ls) => {
  const ch = Array.from(line);
  return ch.reduce((w, c) => w + ctx.measureText(c).width, 0) + Math.max(0, ch.length - 1) * ls;
};
const drawLine = (ctx, line, x, y, ls) => {
  const ch = Array.from(line);
  let cur = x - measureLine(ctx, line, ls) / 2;
  ch.forEach((c, i) => { ctx.fillText(c, cur, y); cur += ctx.measureText(c).width + (i === ch.length - 1 ? 0 : ls); });
};

function buildTextCanvas(container, width, height, dpr, p) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(width * dpr));
  canvas.height = Math.max(1, Math.floor(height * dpr));
  const ctx = canvas.getContext('2d');
  const probe = document.createElement('span');
  probe.textContent = p.text;
  Object.assign(probe.style, {
    position: 'absolute', visibility: 'hidden', pointerEvents: 'none', whiteSpace: 'pre', inset: '0 auto auto 0',
    color: p.color, fontFamily: p.fontFamily, fontSize: px(p.fontSize), fontWeight: String(p.fontWeight),
    letterSpacing: px(p.letterSpacing), lineHeight: typeof p.lineHeight === 'number' ? String(p.lineHeight) : p.lineHeight
  });
  container.appendChild(probe);
  const cs = getComputedStyle(probe);
  let fontSizePx = parseFloat(cs.fontSize) || 96;
  const ink = cs.color || p.color;
  const fontFamily = cs.fontFamily || 'sans-serif';
  const fontWeight = cs.fontWeight || String(p.fontWeight);
  let ls = cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing) || 0;
  let lh = parseFloat(cs.lineHeight);
  if (!Number.isFinite(lh)) lh = fontSizePx * (typeof p.lineHeight === 'number' ? p.lineHeight : 0.92);
  probe.remove();

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = ink;
  const lines = String(p.text || '').split('\n');
  const font = () => { ctx.font = `${fontWeight} ${fontSizePx}px ${fontFamily}`; };
  font();
  const widest = Math.max(...lines.map(l => measureLine(ctx, l, ls)), 1);
  const fit = Math.min(1, (width * 0.86) / widest, (height * 0.78) / Math.max(lh * lines.length, 1));
  if (fit < 1) { fontSizePx *= fit; ls *= fit; lh *= fit; font(); }
  const startY = height / 2 - (lh * (lines.length - 1)) / 2;
  lines.forEach((l, i) => drawLine(ctx, l, width / 2, startY + i * lh, ls));
  return { canvas, ink };
}

export function WarpText(container, opts = {}) {
  const p = {
    text: 'Bend the moment', color: 'currentColor', warpStrength: 0.08, warpScale: 1.7, speed: 0.55,
    pointerInfluence: 0.42, pointerStrength: 0.38, refraction: 0.018, chromatic: 0, ripple: true, clickRipple: true,
    idleDrift: 0.2, lens: 'bulge', intro: true, fontSize: 'clamp(3rem, 10vw, 9rem)', fontWeight: 800,
    fontFamily: 'inherit', letterSpacing: '-0.06em', lineHeight: 0.9, ...opts
  };
  container.classList.add('warp-text');
  container.setAttribute('role', 'img'); container.setAttribute('aria-label', p.text);

  let renderer, gl;
  const fallback = () => {
    const s = document.createElement('span');
    s.className = 'warp-text__fallback'; s.textContent = p.text;
    Object.assign(s.style, { color: p.color, fontWeight: p.fontWeight, fontSize: px(p.fontSize), letterSpacing: px(p.letterSpacing) });
    container.appendChild(s);
  };
  try {
    renderer = new Renderer({ webgl: 2, alpha: true, premultipliedAlpha: true, antialias: true, dpr: Math.min(devicePixelRatio || 1, 2) });
    gl = renderer.gl;
  } catch (e) { fallback(); return; }

  gl.clearColor(0, 0, 0, 0);
  const canvas = gl.canvas;
  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' });
  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);

  const texture = new Texture(gl, { generateMipmaps: false, premultiplyAlpha: true, minFilter: gl.LINEAR, magFilter: gl.LINEAR, wrapS: gl.CLAMP_TO_EDGE, wrapT: gl.CLAMP_TO_EDGE });
  const geometry = new Triangle(gl);
  let reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clicks = Array.from({ length: MAX_CLICKS }, () => [0.5, 0.5, 0, 0]);
  let clickSlot = 0;
  const program = new Program(gl, {
    vertex, fragment, transparent: true, depthTest: false, depthWrite: false,
    uniforms: {
      uTextTexture: { value: texture }, uResolution: { value: new Float32Array([1, 1]) }, uPointer: { value: new Float32Array([0.5, 0.5]) },
      uPointerActive: { value: 0 }, uTime: { value: 0 }, uWarpStrength: { value: p.warpStrength }, uWarpScale: { value: p.warpScale },
      uSpeed: { value: p.speed }, uPointerInfluence: { value: p.pointerInfluence }, uPointerStrength: { value: p.pointerStrength },
      uRefraction: { value: p.refraction }, uChromatic: { value: p.chromatic }, uRipple: { value: p.ripple ? 1 : 0 },
      uMotion: { value: reduceMotion ? 0 : 1 }, uLens: { value: LENS_MODES[p.lens] ?? 0 }, uIntro: { value: 0 },
      uReveal: { value: 0 }, uBackdrop: { value: 0 }, uClicks: { value: clicks }
    }
  });
  const mesh = new Mesh(gl, { geometry, program });

  let textReady = false, introProgress = p.intro && !reduceMotion ? 0 : 1, lastFrame = 0, raf = 0, visible = true, ver = 0;
  const pointer = { x: .5, y: .5, tx: .5, ty: .5, active: 0, target: 0 };
  const start = performance.now();
  const renderOnce = () => renderer.render({ scene: mesh });

  const rasterize = async () => {
    const v = ++ver;
    try {
      await document.fonts.load(`${p.fontWeight} 100px ${p.fontFamily === 'inherit' ? getComputedStyle(container).fontFamily : p.fontFamily}`);
      await document.fonts.ready;
    } catch (e) { }
    if (v !== ver) return;
    const r = container.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const out = buildTextCanvas(container, r.width, r.height, Math.min(devicePixelRatio || 1, 2), p);
    texture.image = out.canvas; texture.needsUpdate = true;
    program.uniforms.uBackdrop.value = luminance(out.ink) < 0.5 ? 1 : 0;
    textReady = true; renderOnce();
  };
  const resize = () => {
    const r = container.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    renderer.dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setSize(r.width, r.height);
    program.uniforms.uResolution.value[0] = gl.drawingBufferWidth;
    program.uniforms.uResolution.value[1] = gl.drawingBufferHeight;
    renderOnce(); rasterize();
  };

  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const r = canvas.getBoundingClientRect();
    pointer.tx = (e.clientX - r.left) / r.width; pointer.ty = 1 - (e.clientY - r.top) / r.height; pointer.target = 1;
  });
  canvas.addEventListener('pointerleave', () => { pointer.target = 0; });
  canvas.addEventListener('pointerdown', e => {
    if (!p.clickRipple) return;
    const r = canvas.getBoundingClientRect(), c = clicks[clickSlot];
    clickSlot = (clickSlot + 1) % clicks.length;
    c[0] = (e.clientX - r.left) / r.width; c[1] = 1 - (e.clientY - r.top) / r.height; c[2] = 0; c[3] = reduceMotion ? .35 : 1;
  });

  const loop = now => {
    const elapsed = (now - start) * 0.001;
    const delta = lastFrame ? Math.min(now - lastFrame, 50) : 16;
    lastFrame = now;
    if (textReady && introProgress < 1) introProgress = Math.min(1, introProgress + delta / INTRO_MS);
    const settle = 1 - introProgress;
    const drift = Math.min(Math.max(p.idleDrift, 0), 1), engaged = pointer.target > 0;
    const idleX = .5 + Math.sin(elapsed * .33) * (.08 + drift * .2), idleY = .5 + Math.cos(elapsed * .27) * (.06 + drift * .2);
    const follow = 1 - Math.exp(-delta / (engaged ? 130 : 470));
    pointer.x += ((engaged ? pointer.tx : idleX) - pointer.x) * follow;
    pointer.y += ((engaged ? pointer.ty : idleY) - pointer.y) * follow;
    pointer.active += ((engaged ? 1 : drift) - pointer.active) * (1 - Math.exp(-delta / 270));
    clicks.forEach(c => { if (c[3] > 0) { c[2] += delta / 1000; if (c[2] > RIPPLE_LIFE) c[3] = 0; } });
    const u = program.uniforms;
    u.uPointer.value[0] = pointer.x; u.uPointer.value[1] = pointer.y;
    u.uPointerActive.value = reduceMotion ? pointer.active * .35 : pointer.active;
    u.uTime.value = reduceMotion ? 0 : elapsed;
    u.uIntro.value = settle ** 3;
    u.uReveal.value = textReady ? smooth(Math.min(1, introProgress / .45)) : 0;
    renderOnce();
    raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
  };

  new ResizeObserver(resize).observe(container);
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }).observe(container);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible && !raf) raf = requestAnimationFrame(loop); });
  resize();
  raf = requestAnimationFrame(loop);
}
