import React, { useEffect, useRef } from 'react';
import { SHADERS } from '../lib/shaders';
import { isLite } from '../lib/utils';

const VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error('Shader failed:', gl.getShaderInfoLog(shader));
  return shader;
}

/** Draws one cinematic shader. `levels` is a ref holding the latest beat and bass */
export default function ShaderScene({ name, isPlaying, levels }) {
  const hostRef = useRef(null);
  const playing = useRef(isPlaying);

  useEffect(() => {
    playing.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = document.createElement('canvas');
    canvas.className = 'scene-enter absolute inset-0 h-full w-full';
    const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'high-performance' });
    if (!gl) return; // the theme's colour gradient stays behind
    host.appendChild(canvas);

    const program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, SHADERS[name]));
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // one triangle covers the screen
    const position = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const uniform = Object.fromEntries(['R', 't', 'beat', 'bass', 'm'].map((key) => [key, gl.getUniformLocation(program, key)]));

    // Every pixel is computed, so phones draw fewer of them
    const lite = isLite();
    const scale = lite ? 0.7 : Math.min(window.devicePixelRatio || 1, 1.25);
    const resize = () => {
      canvas.width = Math.max(1, Math.round(host.clientWidth * scale));
      canvas.height = Math.max(1, Math.round(host.clientHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const pointer = { x: 0, y: 0 };
    const onPointer = (e) => {
      pointer.x = e.clientX / window.innerWidth - 0.5;
      pointer.y = 0.5 - e.clientY / window.innerHeight;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let time = 20;
    let beat = 0;
    let bass = 0;
    let mx = 0;
    let my = 0;
    let last = performance.now();
    let frame;
    const draw = (now) => {
      frame = requestAnimationFrame(draw);
      if (lite && now - last < 30) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const on = playing.current && !calm;
      time += dt * (calm ? 0.15 : on ? 1 : 0.35); // drifts slowly while paused
      beat += ((on ? Math.min(1, levels.current.pulse) : 0) - beat) * 0.2;
      bass += ((on ? levels.current.bass : 0) - bass) * 0.12;
      mx += (pointer.x - mx) * 0.05;
      my += (pointer.y - my) * 0.05;
      gl.uniform2f(uniform.R, canvas.width, canvas.height);
      gl.uniform1f(uniform.t, time);
      gl.uniform1f(uniform.beat, beat);
      gl.uniform1f(uniform.bass, bass);
      gl.uniform2f(uniform.m, mx, my);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('pointermove', onPointer);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    };
  }, [name, levels]);

  return <div ref={hostRef} aria-hidden="true" className="absolute inset-0" />;
}
