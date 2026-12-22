import config from '../config/experienceConfig';

// Convierte puntos del vídeo a píxeles de pantalla (object-fit: cover + espejo; Y hacia arriba)
export function handPose(lm, video, W, H) {
  const s = Math.max(W / video.videoWidth, H / video.videoHeight);
  const vw = video.videoWidth * s, vh = video.videoHeight * s;
  const p = i => ({ x: (1 - lm[i].x) * vw - (vw - W) / 2, y: H - (lm[i].y * vh - (vh - H) / 2) });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const w = p(0), m = p(9), tip = p(8);
  const size = Math.max(dist(w, m), dist(p(5), p(17)) * 1.3, 40);
  const roll = Math.atan2(w.x - m.x, m.y - w.y);
  const c = [0, 5, 9, 13, 17].map(p);
  const offset = (pt, o) => ({
    x: pt.x + (o.x * Math.cos(roll) - o.y * Math.sin(roll)) * size,
    y: pt.y + (o.x * Math.sin(roll) + o.y * Math.cos(roll)) * size,
  });
  return {
    palm: offset({ x: c.reduce((a, q) => a + q.x, 0) / 5, y: c.reduce((a, q) => a + q.y, 0) / 5 }, config.palmOffset),
    tip: offset(tip, config.fingertipOffset), size, roll,
  };
}

export function smoothPose(prev, next, dt) {
  if (!prev) return next;
  const k = 1 - Math.exp(-config.smoothing.hand * dt);
  const mix = (a, b) => a + (b - a) * k;
  const pt = (a, b) => ({ x: mix(a.x, b.x), y: mix(a.y, b.y) });
  const turn = Math.atan2(Math.sin(next.roll - prev.roll), Math.cos(next.roll - prev.roll));
  return { palm: pt(prev.palm, next.palm), tip: pt(prev.tip, next.tip), size: mix(prev.size, next.size), roll: prev.roll + turn * k };
}
