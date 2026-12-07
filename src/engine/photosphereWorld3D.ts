import * as THREE from 'three';
import type { MoroccanRealm, PhotoStepWaypoint } from '../game/destinations';
import type { GenieTrainedKey } from '../game/explorerLogic';
import type { TimeOfDayId } from '../game/weatherLogic';

export interface PhotosphereCallbacks {
  onStepDistance?: (deltaSteps: number) => void;
  onWaypointChange?: (stepIndex: number, waypoint: PhotoStepWaypoint) => void;
}

export interface PhotosphereController {
  setActiveKeys: (keys: Set<GenieTrainedKey>) => void;
  setTimeOfDay: (tod: TimeOfDayId) => void;
  goToStep: (index: number) => void;
  triggerDiscovery: (slotIndex: 0 | 1 | 2) => void;
  steerScene: (promptText: string) => void;
  dispose: () => void;
}

interface TodGrade {
  tint: [number, number, number];
  warmth: number;
  nightMix: number;
  exposure: number;
}

function getTodGrade(tod: TimeOfDayId): TodGrade {
  switch (tod) {
    case 'dawn':
      return { tint: [1.06, 0.94, 0.92], warmth: 0.22, nightMix: 0.14, exposure: 1.02 };
    case 'morning':
      return { tint: [1.0, 1.01, 1.04], warmth: 0.04, nightMix: 0.0, exposure: 1.08 };
    case 'midday':
      return { tint: [1.02, 1.02, 1.0], warmth: 0.0, nightMix: 0.0, exposure: 1.12 };
    case 'night':
      return { tint: [0.58, 0.68, 0.98], warmth: 0.14, nightMix: 0.62, exposure: 0.86 };
    case 'golden':
    default:
      return { tint: [1.08, 0.96, 0.84], warmth: 0.28, nightMix: 0.04, exposure: 1.05 };
  }
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const VERT_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform float uZoom;
  uniform float uBob;
  uniform vec2 uPan;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Subtle 3D curved perspective visor + ground-plane tilt depth
    float nx = (uv.x - 0.5) * 2.0;
    float ny = (uv.y - 0.5) * 2.0;
    pos.z += -0.65 * (nx * nx + 0.35 * ny * ny);
    pos.z += (1.0 - uv.y) * 0.55;
    pos.x -= uPan.x * 0.65;
    pos.y -= uPan.y * 0.45 + uBob;
    pos.z += (uZoom - 1.0) * 1.15;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAG_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uTexA;
  uniform sampler2D uTexB;
  uniform float uMix;
  uniform float uZoom;
  uniform vec2 uPan;
  uniform float uBob;
  uniform vec3 uTint;
  uniform float uWarmth;
  uniform float uNightMix;

  vec2 computeDepthUv(vec2 uv, float zoomAmount, vec2 panOffset, float warpStrength) {
    vec2 center = vec2(0.5, 0.48);
    vec2 rel = uv - center;

    // Foreground ground/walls shift more than distant sky horizon (2.5D depth parallax)
    float depthFactor = mix(0.35, 1.35, smoothstep(0.25, 0.95, 1.0 - uv.y));
    float scale = 1.0 / max(1.0, zoomAmount + warpStrength * 0.24);
    vec2 shifted = center + rel * scale + panOffset * 0.08 * depthFactor;
    shifted.y += uBob * 0.015 * depthFactor;

    // Subtle radial optical flow push during Genie step cross-fades
    float dist = length(rel);
    shifted -= normalize(rel + vec2(0.0001)) * warpStrength * dist * 0.08;

    return clamp(shifted, vec2(0.002), vec2(0.998));
  }

  void main() {
    float warpA = uMix * 0.9;
    float warpB = (1.0 - uMix) * 0.9;

    vec2 uvA = computeDepthUv(vUv, uZoom, uPan, warpA);
    vec2 uvB = computeDepthUv(vUv, 1.04 + (uZoom - 1.0) * 0.35, uPan, warpB);

    vec4 colA = texture2D(uTexA, uvA);
    vec4 colB = texture2D(uTexB, uvB);
    vec3 color = mix(colA.rgb, colB.rgb, smoothstep(0.0, 1.0, uMix));

    // Dynamic Time-of-Day atmosphere grade
    color *= uTint;

    // Warm golden horizon / lantern glow in highlights
    float luma = dot(color, vec3(0.299, 0.587, 0.114));
    color += vec3(1.0, 0.62, 0.24) * uWarmth * smoothstep(0.35, 0.95, luma) * 0.22;

    // Deep sapphire night atmosphere preserving bright lantern highlights
    vec3 nightColor = color * vec3(0.32, 0.44, 0.78);
    float lanternMask = smoothstep(0.68, 0.96, luma);
    color = mix(color, mix(nightColor, color * vec3(1.18, 0.92, 0.55), lanternMask), uNightMix);

    // Subtle cinema lens vignette
    float vig = 1.0 - smoothstep(0.55, 1.12, length(vUv - vec2(0.5)) * 1.15);
    color *= mix(0.84, 1.0, vig);

    gl_FragColor = vec4(color, 1.0);
  }
`;

export function buildEffectiveWaypoints(
  realm: MoroccanRealm,
  referenceImageUrl: string | null,
): PhotoStepWaypoint[] {
  const baseSteps = realm.photoSteps;
  if (!referenceImageUrl) return baseSteps;

  return [
    {
      id: `${realm.id}-custom-seed`,
      title: `Your Photo · ${realm.name}`,
      caption: 'Walking inside your uploaded Moroccan scene reference.',
      imagePath: referenceImageUrl,
      hotspotX: 50,
      hotspotY: 54,
    },
    ...baseSteps.slice(1),
  ];
}

export function mountPhotosphereWorld(
  container: HTMLElement,
  realm: MoroccanRealm,
  initialTod: TimeOfDayId,
  referenceImageUrl: string | null,
  callbacks: PhotosphereCallbacks = {},
): PhotosphereController {
  const isSoftwareGl = detectSoftwareWebGL();
  const width = Math.max(320, container.clientWidth || window.innerWidth);
  const height = Math.max(240, container.clientHeight || window.innerHeight);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
  );
  renderer.setSize(width, height);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090d16);

  const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 60);
  camera.position.set(0, 0, 8.6);

  const waypoints = buildEffectiveWaypoints(realm, referenceImageUrl);
  const texLoader = new THREE.TextureLoader();
  texLoader.setCrossOrigin('anonymous');
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const textureCache = new Map<string, THREE.Texture>();
  const pendingLoads = new Map<string, Array<(t: THREE.Texture) => void>>();
  const fallbackData = new Uint8Array([24, 28, 38, 255]);
  const placeholderTex = new THREE.DataTexture(fallbackData, 1, 1);
  placeholderTex.needsUpdate = true;

  let disposed = false;

  const getOrLoadTexture = (url: string, onReady?: (t: THREE.Texture) => void) => {
    const existing = textureCache.get(url);
    if (existing) {
      onReady?.(existing);
      return existing;
    }

    const waiters = pendingLoads.get(url);
    if (waiters) {
      if (onReady) waiters.push(onReady);
      return placeholderTex;
    }

    pendingLoads.set(url, onReady ? [onReady] : []);
    texLoader.load(url, (tex) => {
      const callbacksList = pendingLoads.get(url) ?? [];
      pendingLoads.delete(url);
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      textureCache.set(url, tex);
      for (const cb of callbacksList) {
        cb(tex);
      }
    });
    return placeholderTex;
  };

  // Preload all step waypoint images immediately
  waypoints.forEach((wp, idx) => {
    getOrLoadTexture(wp.imagePath, (tex) => {
      if (idx === 0 && uniforms.uTexA.value === placeholderTex) {
        uniforms.uTexA.value = tex;
        if (!isTransitioning) {
          uniforms.uTexB.value = tex;
        }
      }
    });
  });

  const initialGrade = getTodGrade(initialTod);
  const uniforms = {
    uTexA: { value: placeholderTex as THREE.Texture },
    uTexB: { value: placeholderTex as THREE.Texture },
    uMix: { value: 0 },
    uZoom: { value: 1.06 },
    uPan: { value: new THREE.Vector2(0, 0) },
    uBob: { value: 0 },
    uTint: { value: new THREE.Vector3(...initialGrade.tint) },
    uWarmth: { value: initialGrade.warmth },
    uNightMix: { value: initialGrade.nightMix },
  };

  // Aspect-fitted plane covering viewport cleanly at all aspect ratios
  const planeGeo = new THREE.PlaneGeometry(18.5, 10.6, 48, 32);
  const shaderMat = new THREE.ShaderMaterial({
    vertexShader: VERT_SHADER,
    fragmentShader: FRAG_SHADER,
    uniforms,
  });
  const photoMesh = new THREE.Mesh(planeGeo, shaderMat);
  scene.add(photoMesh);

  // Floating atmospheric light motes / sea spray / twilight embers in front of photograph
  const moteCanvas = document.createElement('canvas');
  moteCanvas.width = 32;
  moteCanvas.height = 32;
  const mCtx = moteCanvas.getContext('2d');
  if (mCtx) {
    const grad = mCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,245,215,0.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    mCtx.fillStyle = grad;
    mCtx.fillRect(0, 0, 32, 32);
  }
  const moteSpriteTex = new THREE.CanvasTexture(moteCanvas);

  const moteCount = 95;
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 14;
    motePos[i * 3 + 1] = (Math.random() - 0.5) * 8;
    motePos[i * 3 + 2] = 0.8 + Math.random() * 2.5;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: realm.category === 'Ocean' ? 0xe0f2fe : 0xfde68a,
    map: moteSpriteTex,
    size: 0.085,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  // Navigation & Genie Warp State
  let currentStepIdx = 0;
  let targetStepIdx = 0;
  let isTransitioning = false;
  let mixProgress = 0;

  let strideZoom = 1.06;
  let targetPanX = 0;
  let targetPanY = 0;
  let panX = 0;
  let panY = 0;
  let bobPhase = 0;
  let activeKeys = new Set<GenieTrainedKey>();

  let targetGrade: TodGrade = initialGrade;
  const curTint = new THREE.Vector3(...initialGrade.tint);
  let curWarmth = initialGrade.warmth;
  let curNightMix = initialGrade.nightMix;

  const beginTransitionTo = (nextIdx: number, resetZoom = true) => {
    const safeIdx = ((nextIdx % waypoints.length) + waypoints.length) % waypoints.length;
    if (safeIdx === currentStepIdx && !isTransitioning) {
      strideZoom = 1.1;
      return;
    }
    targetStepIdx = safeIdx;
    const nextWp = waypoints[safeIdx];
    const nextTex = getOrLoadTexture(nextWp.imagePath, (loaded) => {
      if (targetStepIdx === safeIdx) {
        uniforms.uTexB.value = loaded;
        if (!isTransitioning && currentStepIdx === safeIdx) {
          uniforms.uTexA.value = loaded;
        }
      }
    });
    if (nextTex !== placeholderTex) {
      uniforms.uTexB.value = nextTex;
    }
    isTransitioning = true;
    mixProgress = 0;
    if (resetZoom) {
      strideZoom = 1.08;
    }
    callbacks.onWaypointChange?.(safeIdx, nextWp);
  };

  // Drag directly on photograph to pan & inspect perspective depth
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  const onPointerDown = (e: PointerEvent) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    renderer.domElement.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    targetPanX = THREE.MathUtils.clamp(targetPanX - dx * 0.004, -1.3, 1.3);
    targetPanY = THREE.MathUtils.clamp(targetPanY + dy * 0.003, -0.85, 0.85);
  };
  const onPointerUp = () => {
    dragging = false;
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointercancel', onPointerUp);

  const fitAspectScale = (w: number, h: number) => {
    const aspect = w / h;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();

    // Match CSS object-fit: cover cleanly at camera z=8.6 with pan/curvature margin
    const frustumH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const frustumW = frustumH * aspect;
    const needScaleX = (frustumW * 1.18) / 18.5;
    const needScaleY = (frustumH * 1.18) / 10.6;
    const coverScale = Math.max(needScaleX, needScaleY);
    photoMesh.scale.set(coverScale, coverScale, 1);
  };
  fitAspectScale(width, height);

  const onResize = () => {
    const w = Math.max(320, container.clientWidth || window.innerWidth);
    const h = Math.max(240, container.clientHeight || window.innerHeight);
    fitAspectScale(w, h);
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  let frameId = 0;
  const startMs = performance.now();
  let lastMs = startMs;

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (disposed) return;
      const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (st === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  const tick = () => {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.1, Math.max(0.001, (now - lastMs) / 1000));
    lastMs = now;

    // Look / Strafe Pan Controls
    const panSpeed = 1.65;
    if (activeKeys.has('arrow_left') || activeKeys.has('key_a')) {
      targetPanX = THREE.MathUtils.clamp(targetPanX - panSpeed * dt, -1.35, 1.35);
    }
    if (activeKeys.has('arrow_right') || activeKeys.has('key_d')) {
      targetPanX = THREE.MathUtils.clamp(targetPanX + panSpeed * dt, -1.35, 1.35);
    }
    if (activeKeys.has('arrow_up')) {
      targetPanY = THREE.MathUtils.clamp(targetPanY + 1.1 * dt, -0.85, 0.85);
    }
    if (activeKeys.has('arrow_down')) {
      targetPanY = THREE.MathUtils.clamp(targetPanY - 1.1 * dt, -0.85, 0.85);
    }

    // Forward / Backward Step Progression through Real Photographic Waypoints
    const walkingFwd = activeKeys.has('key_w');
    const walkingBack = activeKeys.has('key_s');
    const strafing = activeKeys.has('key_a') || activeKeys.has('key_d');

    if (walkingFwd || walkingBack || strafing) {
      bobPhase += dt * 9.5;
      callbacks.onStepDistance?.(dt * 7.5);
    }

    if (walkingFwd) {
      strideZoom += dt * 0.28;
      if (strideZoom >= 1.38 && !isTransitioning) {
        beginTransitionTo(currentStepIdx + 1, true);
      }
    } else if (walkingBack) {
      strideZoom -= dt * 0.28;
      if (strideZoom <= 1.0 && !isTransitioning) {
        strideZoom = 1.32;
        beginTransitionTo(currentStepIdx - 1, false);
      }
    }

    // Advance Genie Optical Cross-Fade Transition
    if (isTransitioning) {
      const targetReady = uniforms.uTexB.value !== placeholderTex;
      if (targetReady) {
        mixProgress = Math.min(1, mixProgress + dt * 2.4);
        uniforms.uMix.value = mixProgress;
        if (mixProgress >= 1) {
          isTransitioning = false;
          currentStepIdx = targetStepIdx;
          uniforms.uTexA.value = uniforms.uTexB.value;
          uniforms.uMix.value = 0;
          strideZoom = 1.06;
        }
      }
    }

    panX = THREE.MathUtils.damp(panX, targetPanX, 8, dt);
    panY = THREE.MathUtils.damp(panY, targetPanY, 8, dt);
    uniforms.uPan.value.set(panX, panY);
    uniforms.uZoom.value = THREE.MathUtils.damp(uniforms.uZoom.value, strideZoom, 10, dt);
    uniforms.uBob.value =
      walkingFwd || walkingBack || strafing ? Math.sin(bobPhase) * 0.045 : 0;

    // Smoothly interpolate Time-of-Day atmosphere grading
    curTint.x = THREE.MathUtils.damp(curTint.x, targetGrade.tint[0], 6, dt);
    curTint.y = THREE.MathUtils.damp(curTint.y, targetGrade.tint[1], 6, dt);
    curTint.z = THREE.MathUtils.damp(curTint.z, targetGrade.tint[2], 6, dt);
    curWarmth = THREE.MathUtils.damp(curWarmth, targetGrade.warmth, 6, dt);
    curNightMix = THREE.MathUtils.damp(curNightMix, targetGrade.nightMix, 6, dt);

    uniforms.uTint.value.copy(curTint);
    uniforms.uWarmth.value = curWarmth;
    uniforms.uNightMix.value = curNightMix;

    // Drift sunlit dust / coastal mist motes
    const mAttr = moteGeo.attributes.position;
    for (let i = 0; i < moteCount; i++) {
      let mx = mAttr.getX(i) + dt * 0.18;
      if (mx > 7) mx = -7;
      mAttr.setX(i, mx);
    }
    mAttr.needsUpdate = true;

    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  };

  if (isSoftwareGl) {
    renderer.render(scene, camera);
    afterDraw(tick);
  } else {
    frameId = requestAnimationFrame(tick);
  }

  return {
    setActiveKeys(nextKeys: Set<GenieTrainedKey>) {
      activeKeys = new Set(nextKeys);
    },
    setTimeOfDay(tod: TimeOfDayId) {
      targetGrade = getTodGrade(tod);
    },
    goToStep(index: number) {
      beginTransitionTo(index, true);
    },
    triggerDiscovery(slotIndex: 0 | 1 | 2) {
      const targetIdx = Math.min(waypoints.length - 1, slotIndex + 1);
      beginTransitionTo(targetIdx, true);
      if (slotIndex === 2 && realm.id === 'sahara-merzouga') {
        targetGrade = getTodGrade('night');
      }
    },
    steerScene(promptText: string) {
      const lower = promptText.toLowerCase();
      if (lower.includes('night') || lower.includes('star') || lower.includes('dusk')) {
        targetGrade = getTodGrade('night');
      } else if (lower.includes('dawn') || lower.includes('sunrise')) {
        targetGrade = getTodGrade('dawn');
      } else if (lower.includes('morning')) {
        targetGrade = getTodGrade('morning');
      } else if (lower.includes('golden') || lower.includes('sunset') || lower.includes('lantern')) {
        targetGrade = getTodGrade('golden');
      }
      beginTransitionTo(currentStepIdx + 1, true);
    },
    dispose() {
      disposed = true;
      window.clearTimeout(frameId);
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);

      planeGeo.dispose();
      shaderMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      moteSpriteTex.dispose();
      placeholderTex.dispose();
      textureCache.forEach((t) => t.dispose());
      textureCache.clear();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
