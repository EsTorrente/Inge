import config from '../config/experienceConfig';
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

// Devuelve un detector estable: 'open' | 'point' | 'fist' | 'other'
export function createGestureDetector() {
  const up = [false, false, false, false];
  let stable = 'other', candidate = 'other', since = 0;
  return (lm, now) => {
    const { extendedRatio, foldedRatio, gestureHoldMs } = config.tracking;
    [8, 12, 16, 20].forEach((tip, i) => {
      const r = d(lm[tip], lm[0]) / d(lm[tip - 2], lm[0]);
      if (r > extendedRatio) up[i] = true; else if (r < foldedRatio) up[i] = false;
    });
    const n = up.filter(Boolean).length;
    const g = n >= 4 ? 'open' : up[0] && n === 1 ? 'point' : n === 0 ? 'fist' : 'other';
    if (g !== candidate) { candidate = g; since = now; }
    else if (now - since >= gestureHoldMs) stable = g;
    return stable;
  };
}
