import { Vector3 } from 'three';
import config from '../config/experienceConfig';

// Convierte puntos del vídeo a píxeles de pantalla (object-fit: contain, cámara trasera sin espejo; Y hacia arriba)
// > 0: mano derecha (sin espejo, MediaPipe la llama "Left")
let handScore = 0;

export function handPose(lm, world, label, video, W, H) {
  handScore = Math.max(-5, Math.min(5, handScore + (label === 'Left' ? 1 : -1)));
  const s = Math.min(W / video.videoWidth, H / video.videoHeight);
  const vw = video.videoWidth * s, vh = video.videoHeight * s;
  const p = i => ({ x: lm[i].x * vw - (vw - W) / 2, y: H - (lm[i].y * vh - (vh - H) / 2) });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const w = p(0), m = p(9), tip = p(8);
  // tamaño estable aunque la mano se incline
  const v = i => new Vector3(world[i].x, -world[i].y, -world[i].z);
  const up = v(9).sub(v(0)), across = v(17).sub(v(5));
  const flat = a => Math.hypot(a.x, a.y);
  const scale = (dist(w, m) + dist(p(5), p(17))) / Math.max(flat(up) + flat(across), 1e-6);
  const size = Math.max(scale * Math.max(up.length(), across.length() * 1.3), 40);
  const normal = up.clone().cross(across).multiplyScalar(handScore >= 0 ? 1 : -1).normalize(); // sale de la palma
  up.normalize();
  const roll = Math.atan2(w.x - m.x, m.y - w.y);
  const c = [0, 5, 9, 13, 17].map(p);
  const offset = (pt, o) => ({
    x: pt.x + (o.x * Math.cos(roll) - o.y * Math.sin(roll)) * size,
    y: pt.y + (o.x * Math.sin(roll) + o.y * Math.cos(roll)) * size,
  });
  return {
    palm: offset({ x: c.reduce((a, q) => a + q.x, 0) / 5, y: c.reduce((a, q) => a + q.y, 0) / 5 }, config.palmOffset),
    tip: offset(tip, config.fingertipOffset), size, roll, up, normal,
  };
}

export function smoothPose(prev, next, dt) {
  if (!prev) return next;
  const k = 1 - Math.exp(-config.smoothing.hand * dt);
  const mix = (a, b) => a + (b - a) * k;
  const pt = (a, b) => ({ x: mix(a.x, b.x), y: mix(a.y, b.y) });
  const turn = Math.atan2(Math.sin(next.roll - prev.roll), Math.cos(next.roll - prev.roll));
  return { palm: pt(prev.palm, next.palm), tip: pt(prev.tip, next.tip), size: mix(prev.size, next.size), roll: prev.roll + turn * k,
    up: prev.up.clone().lerp(next.up, k).normalize(), normal: prev.normal.clone().lerp(next.normal, k).normalize() };
}
