'use client';
import { useEffect, useRef, useState } from 'react';

/**
 * TITANIUM CORE — an interactive 3D rendition of the EWD badge.
 * Glossy stealth-black glass tile, brushed titanium bars, a glowing Venom core and a titanium orbit ring,
 * lit with a studio environment for real reflections. Follows the pointer, can be dragged to spin,
 * idles with a slow float. Lazy-loads three.js, caps DPR, pauses off-screen, and renders a single
 * still frame for reduced motion. Falls back to the flat logo when WebGL isn't available.
 */
export function TitaniumCore({ className, fallback }: { className?: string; fallback?: React.ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current; if (!el) return;
    let disposed = false;
    let cleanup = () => {};
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    Promise.all([import('three'), import('three/examples/jsm/geometries/RoundedBoxGeometry.js'), import('three/examples/jsm/environments/RoomEnvironment.js')]).then(([THREE, { RoundedBoxGeometry }, { RoomEnvironment }]) => {
      if (disposed) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      } catch { setFailed(true); return; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 640 ? 1.5 : 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      el.appendChild(renderer.domElement);
      renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y';

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      camera.position.set(0, 0, 9.5);

      const rig = new THREE.Group(); scene.add(rig);
      const badge = new THREE.Group(); rig.add(badge);

      // Glass tile
      const tile = new THREE.Mesh(
        new RoundedBoxGeometry(3.2, 3.2, 0.7, 8, 0.55),
        new THREE.MeshPhysicalMaterial({ color: 0x050706, metalness: 0.2, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, reflectivity: 0.6, envMapIntensity: 0.55 }),
      );
      badge.add(tile);
      // Venom rim (thin emissive edge behind the tile)
      const rim = new THREE.Mesh(new RoundedBoxGeometry(3.32, 3.32, 0.5, 8, 0.6), new THREE.MeshBasicMaterial({ color: 0x39ff7a, transparent: true, opacity: 0.35 }));
      rim.position.z = -0.12; badge.add(rim);

      // Titanium bars
      const barMat = new THREE.MeshPhysicalMaterial({ color: 0xdfe5e2, metalness: 1, roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.2 });
      const bar = (len: number, y: number) => {
        const g = new THREE.CapsuleGeometry(0.17, len, 8, 20); g.rotateZ(Math.PI / 2);
        const m = new THREE.Mesh(g, barMat); m.position.set(-0.32 + (len - 1.35) / 2, y, 0.4); badge.add(m); return m;
      };
      bar(1.35, 0.62); bar(1.0, 0); bar(1.42, -0.62);

      // Venom core
      const coreMat = new THREE.MeshStandardMaterial({ color: 0x39ff7a, emissive: 0x39ff7a, emissiveIntensity: 1.6, roughness: 0.25, metalness: 0.1 });
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.34, 48, 48), coreMat);
      core.position.set(0.92, 0, 0.42); badge.add(core);
      const glow = new THREE.PointLight(0x39ff7a, 6, 6, 1.6); glow.position.set(0.92, 0, 1.1); badge.add(glow);

      // Orbit ring
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.045, 24, 220), new THREE.MeshPhysicalMaterial({ color: 0xb8c0bc, metalness: 1, roughness: 0.15, clearcoat: 1 }));
      ring.rotation.x = Math.PI / 2.35; rig.add(ring);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.012, 12, 220), new THREE.MeshBasicMaterial({ color: 0x39ff7a, transparent: true, opacity: 0.55 }));
      ring2.rotation.x = Math.PI / 2.1; ring2.rotation.y = 0.35; rig.add(ring2);
      // Orbiting satellite
      const sat = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 24), new THREE.MeshBasicMaterial({ color: 0x39ff7a }));
      rig.add(sat);

      // Key/rim lights for cinematic edges
      const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(3, 4, 6); scene.add(key);
      const rimL = new THREE.DirectionalLight(0x39ff7a, 1.2); rimL.position.set(-5, -2, -3); scene.add(rimL);
      scene.add(new THREE.AmbientLight(0xffffff, 0.15));

      // Interaction
      let tx = 0, ty = 0, px = 0, py = 0, dragVel = 0, spin = 0, dragging = false, lastX = 0;
      const onMove = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2)); ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
        if (dragging) { dragVel = (e.clientX - lastX) * 0.012; spin += dragVel; lastX = e.clientX; }
      };
      const onDown = (e: PointerEvent) => { dragging = true; lastX = e.clientX; el.setPointerCapture?.(e.pointerId); el.style.cursor = 'grabbing'; };
      const onUp = () => { dragging = false; el.style.cursor = 'grab'; };
      if (!reduced) {
        if (fine) window.addEventListener('pointermove', onMove, { passive: true });
        else el.addEventListener('pointermove', onMove, { passive: true });
        el.addEventListener('pointerdown', onDown); window.addEventListener('pointerup', onUp);
        el.style.cursor = 'grab';
      }

      const resize = () => { const w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
      resize();
      const ro = new ResizeObserver(resize); ro.observe(el);

      let raf = 0, visible = true, t0 = performance.now();
      const render = (now: number) => {
        const t = (now - t0) / 1000;
        px += (tx - px) * 0.06; py += (ty - py) * 0.06;
        if (!dragging) { dragVel *= 0.94; spin += dragVel; }
        rig.rotation.y = px * 0.38 + spin + Math.sin(t * 0.35) * 0.12;
        rig.rotation.x = py * 0.22 + Math.sin(t * 0.5) * 0.05;
        rig.position.y = Math.sin(t * 0.9) * 0.08;
        ring.rotation.z = t * 0.25; ring2.rotation.z = -t * 0.18;
        sat.position.set(Math.cos(t * 0.8) * 3.05, Math.sin(t * 0.8) * 0.9, Math.sin(t * 0.8) * 1.6);
        coreMat.emissiveIntensity = 1.35 + Math.sin(t * 2.2) * 0.35;
        glow.intensity = 5 + Math.sin(t * 2.2) * 1.5;
        renderer.render(scene, camera);
      };
      const loop = (now: number) => { render(now); if (visible) raf = requestAnimationFrame(loop); };
      if (reduced) render(performance.now());
      else raf = requestAnimationFrame(loop);
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting && !reduced; cancelAnimationFrame(raf); if (visible) raf = requestAnimationFrame(loop); });
      io.observe(el);

      cleanup = () => {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        window.removeEventListener('pointermove', onMove); el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerdown', onDown); window.removeEventListener('pointerup', onUp);
        scene.traverse((o: any) => { o.geometry?.dispose?.(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => m?.dispose?.()); });
        envTex.dispose(); pmrem.dispose(); renderer.dispose(); renderer.domElement.remove();
      };
    }).catch(() => setFailed(true));
    return () => { disposed = true; cleanup(); };
  }, []);

  return <div ref={host} className={className} aria-label="Interactive 3D EWD logo — drag to spin" role="img">{failed && fallback}</div>;
}
