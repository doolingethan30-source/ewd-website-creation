'use client';
import { useEffect, useRef } from 'react';

/**
 * VENOM RIBBON — a glossy, twisting band of Venom Green and black chrome that loops around the hero laptop.
 * A parametric strip (twisting tilted loop) with a physical clearcoat material and studio reflections.
 * Drifts slowly, leans toward the pointer, pauses off-screen, renders one still frame for reduced motion.
 */
export function VenomRibbon({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current; if (!el) return;
    let disposed = false, cleanup = () => {};
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    Promise.all([import('three'), import('three/examples/jsm/environments/RoomEnvironment.js')]).then(([THREE, { RoomEnvironment }]) => {
      if (disposed) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 640 ? 1.25 : 1.75));
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      el.appendChild(renderer.domElement);
      renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;pointer-events:none';

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = env;
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100); camera.position.set(0, 0, 13.5);

      // Parametric ribbon: a tilted, gently wobbling ellipse; the band twists a full turn around the loop.
      const SEG = 420, ACROSS = 2;
      const width = 1.15;
      const pos: number[] = [], col: number[] = [], idx: number[] = [], uv: number[] = [];
      const green = new THREE.Color('#1FE064'), deep = new THREE.Color('#086A30'), chrome = new THREE.Color('#0A0D0C');
      const center = (u: number) => new THREE.Vector3(Math.cos(u) * 4.3, Math.sin(u) * 2.35 + Math.cos(u * 2) * 0.25, Math.sin(u * 2) * 0.9 + Math.cos(u) * 0.6);
      for (let i = 0; i <= SEG; i++) {
        const u = (i / SEG) * Math.PI * 2;
        const c = center(u), next = center(u + 0.002);
        const T = next.clone().sub(c).normalize();
        const up = new THREE.Vector3(0, 1, 0);
        const N = up.clone().sub(T.clone().multiplyScalar(up.dot(T))).normalize();
        const B = T.clone().cross(N).normalize();
        const twist = u * 2 + 1.2; // a full turn, so the band flips and catches light like a real ribbon // one half-turn-and-a-bit for a figure-like sweep
        const dir = N.clone().multiplyScalar(Math.cos(twist)).add(B.clone().multiplyScalar(Math.sin(twist)));
        const w = width * (0.75 + 0.25 * Math.sin(u * 2 + 1));
        // colour bands: venom → deep green → black chrome → venom
        const k = (Math.sin(u - 0.9) + 1) / 2; // 1 = venom, 0 = black chrome
        const cc = k > 0.55 ? green.clone().lerp(deep, (1 - k) * 0.8) : k > 0.35 ? deep.clone().lerp(chrome, (0.55 - k) / 0.2) : chrome.clone();
        for (let j = 0; j <= ACROSS; j++) {
          const s = j / ACROSS - 0.5;
          const p = c.clone().add(dir.clone().multiplyScalar(s * w));
          pos.push(p.x, p.y, p.z); col.push(cc.r, cc.g, cc.b); uv.push(i / SEG, j / ACROSS);
        }
      }
      const row = ACROSS + 1;
      for (let i = 0; i < SEG; i++) for (let j = 0; j < ACROSS; j++) {
        const a = i * row + j, b = a + row;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx); geo.computeVertexNormals();
      const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.25, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.32, side: THREE.DoubleSide, emissive: new THREE.Color('#0B8A3E'), emissiveIntensity: 0.22 });
      const ribbon = new THREE.Mesh(geo, mat);
      const rig = new THREE.Group(); rig.add(ribbon); rig.position.x = 0.7; rig.scale.setScalar(0.8); rig.rotation.set(0.22, -0.42, -0.22); scene.add(rig);

      const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 6, 8); scene.add(key);
      const greenL = new THREE.PointLight(0x39ff7a, 30, 20, 1.8); greenL.position.set(-3, -1.5, 4); scene.add(greenL);
      scene.add(new THREE.AmbientLight(0xffffff, 0.12));

      let tx = 0, ty = 0, px = 0, py = 0;
      const onMove = (e: PointerEvent) => { tx = (e.clientX / window.innerWidth - 0.5) * 2; ty = (e.clientY / window.innerHeight - 0.5) * 2; };
      if (fine && !reduced) window.addEventListener('pointermove', onMove, { passive: true });

      const resize = () => { const w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
      resize(); const ro = new ResizeObserver(resize); ro.observe(el);

      let raf = 0, visible = true; const t0 = performance.now();
      const render = (now: number) => {
        const t = (now - t0) / 1000;
        px += (tx - px) * 0.04; py += (ty - py) * 0.04;
        rig.rotation.y = -0.42 + Math.sin(t * 0.18) * 0.14 + px * 0.14;
        rig.rotation.x = 0.22 + Math.sin(t * 0.23) * 0.06 + py * 0.08;
        rig.rotation.z = -0.22 + Math.sin(t * 0.15) * 0.04;
        greenL.position.x = Math.cos(t * 0.4) * 4; greenL.position.z = 3 + Math.sin(t * 0.4) * 2;
        renderer.render(scene, camera);
      };
      const loop = (now: number) => { render(now); if (visible) raf = requestAnimationFrame(loop); };
      if (reduced) render(performance.now()); else raf = requestAnimationFrame(loop);
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting && !reduced; cancelAnimationFrame(raf); if (visible) raf = requestAnimationFrame(loop); }); io.observe(el);
      const vis = () => { visible = document.visibilityState === 'visible' && !reduced; cancelAnimationFrame(raf); if (visible) raf = requestAnimationFrame(loop); };
      document.addEventListener('visibilitychange', vis);

      cleanup = () => {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', vis);
        window.removeEventListener('pointermove', onMove);
        geo.dispose(); mat.dispose(); env.dispose(); pmrem.dispose(); renderer.dispose(); renderer.domElement.remove();
      };
    }).catch(() => {});
    return () => { disposed = true; cleanup(); };
  }, []);
  return <div ref={host} aria-hidden className={className} />;
}
