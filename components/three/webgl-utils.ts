import * as THREE from 'three';

export const SCENE_PALETTE = {
  background: '#d9e7e1',
  fog: '#cfe0d9',
  surface: '#89b49d',
  primary: '#3e8e7e',
  dark: '#123b36',
  stoneLight: '#dce6e1',
  stoneMid: '#b9cdc4',
  stoneDark: '#5b766c',
  earthUnder: '#3d554c',
  water: '#3d8f82',
  waterDeep: '#205b52',
  brass: '#c49f54',
  brassDark: '#8f6f35',
  caution: '#be8328',
  risk: '#a64740',
  riskDark: '#73302b',
  monsoonSky: '#bfd1ce',
  monsoonFog: '#b2c6c3',
  cityStone: '#d2dfd9',
  goalGhost: '#8f6f35',
} as const;

let cachedWebGLSupport: boolean | null = null;

export function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    cachedWebGLSupport = Boolean(gl);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return cachedWebGLSupport;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}

export function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugExt) {
      const renderer = String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '').toLowerCase();
      if (/(swiftshader|llvmpipe|software|mesa offscreen|lavapipe)/.test(renderer)) {
        return true;
      }
    }
    const baseRenderer = String(gl.getParameter(gl.RENDERER) || '').toLowerCase();
    return /(swiftshader|llvmpipe|software|lavapipe)/.test(baseRenderer);
  } catch {
    return false;
  }
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createStoneTexture(seed = 42, tintHex = '#dde7e2'): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = tintHex;
  ctx.fillRect(0, 0, size, size);

  const rand = seededRand(seed);
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 2.1;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(18, 59, 54, 0.06)' : 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(18, 59, 54, 0.045)';
  ctx.lineWidth = 1;
  for (let j = 0; j < 10; j++) {
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      x += (rand() - 0.5) * 44;
      y += (rand() - 0.5) * 44;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createRoughnessTexture(seed = 99): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, size, size);

  const rand = seededRand(seed);
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3.5;
    const v = Math.floor(170 + rand() * 70);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.needsUpdate = true;
  return texture;
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}
