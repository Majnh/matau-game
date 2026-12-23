import { useEffect, useRef } from "react";

export type SwirlMood = "gate" | "felt" | "shop" | "boss" | "arcana" | "spectral" | "celestial" | "gameover";

interface BalatroCrtBackdropProps {
  mood: SwirlMood;
  bossColor?: string;
  crtEnabled: boolean;
}

type RGB = [number, number, number];

// 1:1 Palettes measured from Ref 01, 03, 07, 10, 11, 12, 13
const MOOD_COLORS: Record<SwirlMood, [RGB, RGB, RGB]> = {
  // Ref 01 & 07: Crimson Red + Cobalt Blue iconic Balatro title vortex
  gate: [
    [0.86, 0.19, 0.17],
    [0.06, 0.36, 0.72],
    [0.05, 0.09, 0.15],
  ],
  // Ref 03, 08, 10: Emerald felt green (#2c5545)
  felt: [
    [0.21, 0.42, 0.33],
    [0.14, 0.31, 0.25],
    [0.08, 0.18, 0.15],
  ],
  // Ref 09, 10: Slightly deeper emerald shop felt
  shop: [
    [0.18, 0.38, 0.30],
    [0.11, 0.26, 0.21],
    [0.06, 0.14, 0.12],
  ],
  // Fallback boss vortex when bossColor is absent
  boss: [
    [0.62, 0.18, 0.22],
    [0.26, 0.11, 0.28],
    [0.08, 0.06, 0.11],
  ],
  // Ref 11 & 12: Deep Purple Nebula when opening Arcana Pack
  arcana: [
    [0.44, 0.22, 0.62],
    [0.22, 0.11, 0.36],
    [0.08, 0.04, 0.15],
  ],
  // Ref 13: Electric Cobalt / Cyan Blue vortex when opening Spectral Pack
  spectral: [
    [0.14, 0.46, 0.96],
    [0.06, 0.22, 0.66],
    [0.02, 0.08, 0.26],
  ],
  // Deep starry indigo for Celestial / Standard / Buffoon pack
  celestial: [
    [0.15, 0.36, 0.56],
    [0.08, 0.19, 0.34],
    [0.03, 0.08, 0.16],
  ],
  // Ref 12: Deep Crimson Red Game Over vortex
  gameover: [
    [0.82, 0.20, 0.18],
    [0.52, 0.11, 0.11],
    [0.24, 0.05, 0.06],
  ],
};

function hexToBossPalette(hex: string): [RGB, RGB, RGB] {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  if ([r, g, b].some((n) => Number.isNaN(n))) return MOOD_COLORS.boss;
  // Soften overly bright Boss colors (e.g. The Club, The Water) so white playing cards pop clearly
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  const gain = lum > 0.56 ? 0.56 / lum : 0.86;
  return [
    [Math.min(1, r * gain), Math.min(1, g * gain), Math.min(1, b * gain)],
    [r * gain * 0.56, g * gain * 0.56, b * gain * 0.56],
    [r * gain * 0.24, g * gain * 0.24, b * gain * 0.26],
  ];
}

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_res;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;
uniform float u_crt;

void main() {
  vec2 uv = (v_uv - 0.5) * vec2(u_res.x / max(1.0, u_res.y), 1.0);
  float len = length(uv);
  float angle = atan(uv.y, uv.x) + u_time * 0.14 - len * 2.55;
  vec2 p = vec2(cos(angle), sin(angle)) * len * 3.15;

  for (int i = 1; i < 6; i++) {
    float fi = float(i);
    p.x += 0.41 / fi * sin(fi * 2.2 * p.y + u_time * 0.35);
    p.y += 0.41 / fi * cos(fi * 2.0 * p.x + u_time * 0.28);
  }

  // Pixel-quantized paint bands like Balatro's Love2D background shader
  float w1 = floor(clamp(0.5 + 0.5 * sin(p.x * 1.45 + p.y), 0.0, 1.0) * 10.0) / 10.0;
  float w2 = floor(clamp(0.5 + 0.5 * cos(p.y * 1.65 - p.x * 0.9), 0.0, 1.0) * 10.0) / 10.0;
  float ridge = smoothstep(0.78, 0.96, 1.0 - abs(sin(p.x * 1.2 - p.y * 1.1)));

  vec3 col = mix(u_c3, u_c2, w2);
  col = mix(col, u_c1, smoothstep(0.22, 0.82, w1 * 0.82 + w2 * 0.28));
  col = mix(col, u_c1 * 1.2 + vec3(0.06, 0.08, 0.1), ridge * 0.24);

  float scan = sin(v_uv.y * u_res.y * 1.1) * 0.018 * u_crt;
  float vig = 1.0 - smoothstep(0.45, 1.0, length(v_uv - 0.5) * 1.24);
  col = (col - scan) * mix(1.0, mix(0.72, 1.02, vig), u_crt);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

export function BalatroCrtBackdrop({ mood, bossColor, crtEnabled }: BalatroCrtBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paletteRef = useRef<[RGB, RGB, RGB]>(MOOD_COLORS[mood]);
  const crtRef = useRef(crtEnabled);

  paletteRef.current =
    mood === "boss" && bossColor ? hexToBossPalette(bossColor) : MOOD_COLORS[mood];
  crtRef.current = crtEnabled;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(prog, "a_pos");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uRes = gl.getUniformLocation(prog, "u_res");
    const uC1 = gl.getUniformLocation(prog, "u_c1");
    const uC2 = gl.getUniformLocation(prog, "u_c2");
    const uC3 = gl.getUniformLocation(prog, "u_c3");
    const uCrt = gl.getUniformLocation(prog, "u_crt");

    let targetW = 640;
    let targetH = 360;
    const syncViewportSize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.5;
      targetW = Math.max(320, Math.floor(window.innerWidth * scale));
      targetH = Math.max(200, Math.floor(window.innerHeight * scale));
    };
    syncViewportSize();
    window.addEventListener("resize", syncViewportSize, { passive: true });

    let raf = 0;
    const start = performance.now();
    const cur = paletteRef.current.map((c) => [...c]) as [number[], number[], number[]];

    const render = (now: number) => {
      if (!document.hidden) {
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
          gl.viewport(0, 0, targetW, targetH);
        }
        const target = paletteRef.current;
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            cur[i]![j] = cur[i]![j]! + (target[i]![j]! - cur[i]![j]!) * 0.075;
          }
        }
        const wrappedSeconds = ((now - start) * 0.001) % 3600.0;
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
        gl.uniform1f(uTime, wrappedSeconds);
        gl.uniform2f(uRes, targetW, targetH);
        gl.uniform3fv(uC1, cur[0]!);
        gl.uniform3fv(uC2, cur[1]!);
        gl.uniform3fv(uC3, cur[2]!);
        gl.uniform1f(uCrt, crtRef.current ? 1.0 : 0.0);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", syncViewportSize);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 -z-20 h-full w-full object-cover pointer-events-none solo-pixel"
        style={{ background: "#142820" }}
      />
      {crtEnabled && <div aria-hidden="true" className="solo-crt-overlay pointer-events-none" />}
    </>
  );
}
