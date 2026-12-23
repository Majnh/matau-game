import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { GameVisualTheme } from "../../contracts";
import { applyThemeCssVariables, hexToRgbNormalized } from "../../themes/master-theme";
import { deterministicUnit } from "../../utils/crypto-id";

interface DynamicStage3DProps {
  theme: GameVisualTheme;
  lowMotion?: boolean;
}

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uRes;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform vec3 uGlow;
  uniform float uStyle;

  void main() {
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / max(uRes.y, 1.0), 1.0);
    float r = length(uv);
    float angle = atan(uv.y, uv.x);

    // Balatro-inspired organic paint vortex swirl
    float twist = (1.6 - smoothstep(0.0, 1.35, r)) * (2.6 + uStyle * 0.35);
    float t = uTime * 0.32;
    vec2 p = vec2(cos(angle + twist - t * 0.55), sin(angle + twist + t * 0.42)) * r;

    for (int i = 1; i < 4; i++) {
      float fi = float(i);
      p.x += 0.32 / fi * sin(fi * 2.4 * p.y + t + fi);
      p.y += 0.32 / fi * cos(fi * 2.2 * p.x - t * 0.85);
    }

    float field = p.x * 5.2 + p.y * 4.6 + sin(13.0*r-t) * 0.26;
    float band = 0.5 + 0.5 * sin(field);
    float ribbon = pow(0.5 + 0.5*cos(field*2.6+sin(8.*p.x)), 6.0);
    float highlight = pow(max(0.0, sin(p.x * 4.2 - p.y * 3.6 + t)), 4.0);

    vec3 deepBase = mix(vec3(0.035, 0.05, 0.11), uPrimary * 0.34, 0.6);
    vec3 swirl = mix(uPrimary * 0.78, uSecondary * 0.76, smoothstep(0.18, 0.85, band));
    vec3 col = mix(deepBase, swirl, 0.64);
    col += uGlow * highlight * 0.13 + (0.08 + 0.24*ribbon) * uPrimary;
    col += vec3(0.055,0.065,0.21) * (0.6+band+0.35*ribbon);
    col += vec3(0.1,0.25,0.42)*pow(ribbon,3.)*0.38;
    col *= 0.983 + 0.017*cos(gl_FragCoord.y*3.14);

    // Tactile vignette so foreground cards & table pop cleanly
    float vig = 1.0-smoothstep(0.22,1.28,r);
    col *= mix(0.45, 1.04, vig);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const SURFACE_INDEX: Record<GameVisualTheme["surfaceStyle"], number> = {
  "cyber-vortex": 0,
  "royal-velvet": 1,
  "arcane-felt": 2,
  "feast-wood": 3,
  "stone-mine": 4,
};

const PARTICLE_SPEED: Record<GameVisualTheme["ambientParticle"], number> = {
  "neon-orbs": 0.18,
  "gold-dust": 0.14,
  "sparks": 0.32,
  "lantern-embers": 0.24,
  "confetti": 0.28,
};

export function DynamicStage3D({ theme, lowMotion = false }: DynamicStage3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef({
    primary: new THREE.Color(...hexToRgbNormalized(theme.tablePrimaryHex)),
    secondary: new THREE.Color(...hexToRgbNormalized(theme.tableSecondaryHex)),
    glow: new THREE.Color(...hexToRgbNormalized(theme.accentGlowHex)),
    particle: new THREE.Color(...hexToRgbNormalized(theme.cardBackAccentHex)),
    styleIdx: SURFACE_INDEX[theme.surfaceStyle] ?? 0,
    speed: PARTICLE_SPEED[theme.ambientParticle] ?? 0.2,
  });

  useEffect(() => {
    applyThemeCssVariables(theme);
    targetRef.current = {
      primary: new THREE.Color(...hexToRgbNormalized(theme.tablePrimaryHex)),
      secondary: new THREE.Color(...hexToRgbNormalized(theme.tableSecondaryHex)),
      glow: new THREE.Color(...hexToRgbNormalized(theme.accentGlowHex)),
      particle: new THREE.Color(...hexToRgbNormalized(theme.cardBackAccentHex)),
      styleIdx: SURFACE_INDEX[theme.surfaceStyle] ?? 0,
      speed: PARTICLE_SPEED[theme.ambientParticle] ?? 0.2,
    };
  }, [theme]);

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (lowMotion || prefersReduced) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "low-power" });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth<800?1:1.25));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.domElement.className = "w-full h-full block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
    camera.position.z = 2;

    const uniforms = {
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2(host.clientWidth, host.clientHeight) },
      uPrimary: { value: targetRef.current.primary.clone() },
      uSecondary: { value: targetRef.current.secondary.clone() },
      uGlow: { value: targetRef.current.glow.clone() },
      uStyle: { value: targetRef.current.styleIdx },
    };

    const bgGeo = new THREE.PlaneGeometry(2, 2);
    const bgMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(bgGeo, bgMat));

    // Ambient floating particles (deterministic trigonometric layout)
    const count = 68;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = deterministicUnit(i, 1) * 2 - 1;
      positions[i * 3 + 1] = deterministicUnit(i, 2) * 2 - 1;
      positions[i * 3 + 2] = 0.5;
      phases[i] = deterministicUnit(i, 3) * Math.PI * 2;
    }
    const ptGeo = new THREE.BufferGeometry();
    ptGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const ptMat = new THREE.PointsMaterial({
      color: targetRef.current.particle.clone(),
      size: 3.1,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(ptGeo, ptMat);
    scene.add(points);

    let rafId = 0;
    let prev = performance.now();

    const animate = (now: number) => {
      if(document.hidden || now-prev<15){rafId=requestAnimationFrame(animate);return;}
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;
      // 450ms smooth exponential cross-fade toward active GameVisualTheme
      const alpha = 1 - Math.exp(-dt / 0.16);
      const tgt = targetRef.current;

      uniforms.uTime.value += dt;
      uniforms.uPrimary.value.lerp(tgt.primary, alpha);
      uniforms.uSecondary.value.lerp(tgt.secondary, alpha);
      uniforms.uGlow.value.lerp(tgt.glow, alpha);
      uniforms.uStyle.value += (tgt.styleIdx - uniforms.uStyle.value) * alpha;
      ptMat.color.lerp(tgt.particle, alpha);

      const posAttr = ptGeo.getAttribute("position") as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < count; i++) {
        const yIdx = i * 3 + 1;
        const xIdx = i * 3;
        let nextY = (arr[yIdx] ?? 0) + dt * tgt.speed * (0.65 + (i % 5) * 0.14);
        if (nextY > 1.08) nextY = -1.08;
        arr[yIdx] = nextY;
        arr[xIdx] = (arr[xIdx] ?? 0) + Math.sin(uniforms.uTime.value * 1.3 + (phases[i] ?? 0)) * dt * 0.045;
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    const onResize = () => {
      if (!host) return;
      renderer.setSize(host.clientWidth, host.clientHeight);
      uniforms.uRes.value.set(host.clientWidth, host.clientHeight);
    };
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      bgGeo.dispose();
      bgMat.dispose();
      ptGeo.dispose();
      ptMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [lowMotion]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden theme-morph"
      style={{
        background: `radial-gradient(circle at 55% 42%, ${theme.tableSecondaryHex}95 0%, ${theme.tablePrimaryHex}ab 46%, #080C1A 100%)`,
      }}
    />
  );
}
