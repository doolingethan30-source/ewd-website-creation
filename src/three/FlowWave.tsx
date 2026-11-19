'use client';
import { useEffect, useRef, useState } from 'react';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  FLOW WAVE — Three.js hero scene
 * ─────────────────────────────────────────────────────────────────────────────
 *  The supplied "Flow Wave Three.js scene" was not included with the build brief,
 *  so this file ships an original flow-wave scene with the same integration
 *  contract. To drop in your own scene, replace FLOW_WAVE_SETTINGS,
 *  VERTEX_SHADER and FRAGMENT_SHADER below with your supplied values — the
 *  responsive sizing, DPR cap, visibility pausing and reduced-motion fallback
 *  around them stay the same.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export const FLOW_WAVE_SETTINGS = {
  lines: 46,
  segments: 220,
  spread: 7.5,      // vertical spacing of the line field
  width: 22,        // horizontal extent
  amplitude: 0.85,
  frequency: 0.42,
  speed: 0.32,
  colorA: '#1E3A5F', // Denim Navy
  colorB: '#F7882F', // Kumquat Orange
  colorC: '#F5F2EC', // Sea Salt
  opacity: 0.85,
  cameraZ: 9,
  maxDpr: 1.75,
};

export const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAmp;
  uniform float uFreq;
  uniform vec2 uPointer;
  attribute float aLine;
  varying float vLine;
  varying float vHeight;
  varying float vEdge;

  // 2D simplex-ish noise
  vec3 permute(vec3 x){ return mod(((x*34.0)+1.0)*x, 289.0); }
  float snoise(vec2 v){
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
    m = m*m; m = m*m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  void main() {
    vec3 p = position;
    float t = uTime;
    float n = snoise(vec2(p.x * uFreq * 0.35 + t * 0.15, aLine * 0.08 - t * 0.05));
    float w = sin(p.x * uFreq + t + aLine * 0.22) * 0.6 + sin(p.x * uFreq * 0.5 - t * 0.7 + aLine * 0.11) * 0.4;
    float pull = exp(-pow(p.x - uPointer.x * 8.0, 2.0) * 0.08) * uPointer.y * 0.6;
    p.y += (w + n * 0.9) * uAmp + pull;
    p.z += n * 0.8;
    vLine = aLine;
    vHeight = (w + n) * 0.5;
    vEdge = 1.0 - smoothstep(0.55, 1.0, abs(p.x) / 11.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

export const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uLines;
  uniform float uOpacity;
  varying float vLine;
  varying float vHeight;
  varying float vEdge;
  void main() {
    float k = vLine / uLines;
    vec3 col = mix(uColorA, uColorB, smoothstep(0.25, 0.95, k + vHeight * 0.35));
    col = mix(col, uColorC, smoothstep(0.75, 1.2, vHeight + k * 0.4) * 0.35);
    float a = uOpacity * vEdge * (0.25 + 0.75 * smoothstep(0.0, 0.6, k));
    gl_FragColor = vec4(col, a);
  }
`;

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function FlowWave({ className, interactive = true, colors }: { className?: string; interactive?: boolean; colors?: { a?: string; b?: string; c?: string } }) {
  const host = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const reduced = prefersReducedMotion();
    let disposed = false;
    let cleanup = () => {};

    import('three').then((THREE) => {
      if (disposed) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
      } catch {
        setFallback(true);
        return;
      }
      const S = FLOW_WAVE_SETTINGS;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, S.maxDpr));
      renderer.setClearColor(0x000000, 0);
      el.appendChild(renderer.domElement);
      renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
      camera.position.set(0, 0.6, S.cameraZ);
      camera.lookAt(0, 0, 0);

      const positions: number[] = [];
      const lineAttr: number[] = [];
      const indices: number[] = [];
      for (let l = 0; l < S.lines; l++) {
        const y = (l / (S.lines - 1) - 0.5) * S.spread * 0.35 - 0.6;
        const z = -l * 0.06;
        for (let s = 0; s < S.segments; s++) {
          const x = (s / (S.segments - 1) - 0.5) * S.width;
          positions.push(x, y, z);
          lineAttr.push(l);
          if (s > 0) { const i = l * S.segments + s; indices.push(i - 1, i); }
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('aLine', new THREE.Float32BufferAttribute(lineAttr, 1));
      geo.setIndex(indices);

      const uniforms = {
        uTime: { value: 0 }, uAmp: { value: S.amplitude }, uFreq: { value: S.frequency }, uPointer: { value: new THREE.Vector2(0, 0) },
        uColorA: { value: new THREE.Color(colors?.a ?? S.colorA) }, uColorB: { value: new THREE.Color(colors?.b ?? S.colorB) }, uColorC: { value: new THREE.Color(colors?.c ?? S.colorC) },
        uLines: { value: S.lines }, uOpacity: { value: S.opacity },
      };
      const mat = new THREE.ShaderMaterial({ vertexShader: VERTEX_SHADER, fragmentShader: FRAGMENT_SHADER, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const lines = new THREE.LineSegments(geo, mat);
      lines.rotation.x = -0.18;
      scene.add(lines);

      const resize = () => {
        const w = el.clientWidth || 1, h = el.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // Keep the wave filling narrow (mobile) viewports.
        camera.position.z = w < 640 ? S.cameraZ * 0.72 : S.cameraZ;
        camera.updateProjectionMatrix();
        if (reduced) renderer.render(scene, camera);
      };
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      const target = new THREE.Vector2();
      const onPointer = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        target.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - Math.min(1, Math.abs((e.clientY - r.top) / r.height - 0.6) * 2));
      };
      if (interactive && !reduced) window.addEventListener('pointermove', onPointer, { passive: true });

      let raf = 0, visible = true, last = performance.now();
      const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !reduced) { last = performance.now(); loop(); } });
      io.observe(el);
      const loop = () => {
        if (!visible || disposed) return;
        const now = performance.now();
        uniforms.uTime.value += Math.min(0.05, (now - last) / 1000) * S.speed * 3;
        last = now;
        uniforms.uPointer.value.lerp(target, 0.04);
        renderer.render(scene, camera);
        raf = requestAnimationFrame(loop);
      };
      if (reduced) {
        // Reduced-motion fallback: a single, still frame of the same scene.
        uniforms.uTime.value = 2.4;
        renderer.render(scene, camera);
      } else {
        loop();
      }

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect(); io.disconnect();
        window.removeEventListener('pointermove', onPointer);
        geo.dispose(); mat.dispose(); renderer.dispose();
        renderer.domElement.remove();
      };
    }).catch(() => setFallback(true));

    return () => { disposed = true; cleanup(); };
  }, [interactive, colors?.a, colors?.b, colors?.c]);

  return (
    <div ref={host} className={className} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} aria-hidden>
      {fallback && <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(120% 80% at 70% 80%, rgba(247,136,47,.35), transparent 60%), radial-gradient(90% 70% at 20% 90%, rgba(30,58,95,.6), transparent 70%)' }} />}
    </div>
  );
}
