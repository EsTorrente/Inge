import * as THREE from 'three';
import config from '../config/experienceConfig';

function sprite(char) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.font = '46px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = '#fff'; g.shadowBlur = 10; g.fillStyle = '#fff';
  g.fillText(char, 32, 34);
  return new THREE.CanvasTexture(c);
}

export default class Particles {
  constructor(scene, dpr) {
    const n = config.particles.max;
    this.systems = ['✦', '♥'].map((char, s) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
      const mat = new THREE.PointsMaterial({ map: sprite(char), size: (s ? 14 : 18) * dpr,
        sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false });
      const points = new THREE.Points(geo, mat); points.frustumCulled = false; scene.add(points);
      return { geo, mat, items: Array.from({ length: n }, () => ({ life: 0 })), next: 0 };
    });
    this.colors = [new THREE.Color('#ffe7a3'), new THREE.Color('#f4a8bd')];
    this.acc = 0;
  }
  emit(pos, spread, rate, dt) {
    this.acc += rate * dt * config.particles.intensity;
    for (; this.acc >= 1; this.acc--) {
      const heart = Math.random() < 0.18 ? 1 : 0, sys = this.systems[heart];
      Object.assign(sys.items[sys.next++ % sys.items.length], {
        life: 1, x: pos.x + (Math.random() - .5) * spread, y: pos.y + (Math.random() - .5) * spread,
        vx: (Math.random() - .5) * 60, vy: (Math.random() - .5) * 60 + (heart ? 45 : -30),
      });
    }
  }
  update(dt) {
    this.systems.forEach(({ geo, items }, s) => {
      const { position, color } = geo.attributes, c = this.colors[s];
      items.forEach((q, i) => {
        if (q.life > 0) { q.life -= dt * 1.2; q.x += q.vx * dt; q.y += q.vy * dt; }
        position.setXYZ(i, q.x || 0, q.y || 0, 200);
        color.setXYZW(i, c.r, c.g, c.b, Math.max(0, q.life));
      });
      position.needsUpdate = color.needsUpdate = true;
    });
  }
  dispose() { this.systems.forEach(s => { s.geo.dispose(); s.mat.map.dispose(); s.mat.dispose(); }); }
}
