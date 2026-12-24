import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import config from '../config/experienceConfig';

const V = THREE.Vector3, X = new V(1, 0, 0);

export default class Butterfly {
  constructor(scene, particles, hooks) {
    this.particles = particles; this.hooks = hooks;
    this.root = new THREE.Group(); this.root.visible = false; scene.add(this.root);
    this.pos = new V(); this.goal = new V(); this.quat = new THREE.Quaternion();
    this.delivered = false; this.set('wait');
  }
  async load() {
    const gltf = await new GLTFLoader().loadAsync(config.model.url);
    const model = gltf.scene;
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const span = box.getSize(new V()).x || 1;
    model.position.sub(box.getCenter(new V()));
    const unit = new THREE.Group(); unit.add(model); unit.scale.setScalar(1 / span); this.root.add(unit);
    model.traverse(o => { o.frustumCulled = false; });
    this.mixer = new THREE.AnimationMixer(model);
    this.actions = {};
    for (const [key, name] of Object.entries(config.model.animations)) {
      const clip = THREE.AnimationClip.findByName(gltf.animations, name);
      if (!clip) throw new Error(`Falta la animación "${name}"`);
      this.actions[key] = this.mixer.clipAction(clip);
    }
    this.play('idle');
  }
  play(key) {
    const next = this.actions?.[key];
    if (!next || next === this.current) return;
    next.reset().play();
    if (this.current) next.crossFadeFrom(this.current, .35, false);
    this.current = next;
  }
  set(mode) {
    if (mode !== this.mode) {
      const sound = { enter: 'arrive', rest: 'land', lift: 'letter' }[mode];
      if (sound) this.hooks.sound?.(sound);
    }
    this.mode = mode; this.t = 0;
  }
  reset() { this.delivered = false; this.root.visible = false; this.hooks.letter(null); this.set('wait'); }
  deliver() {
    if (this.mode === 'wait') return;
    this.set('lift');
  }
  update(dt, time, pose, gesture, visible, W, H) {
    if (!this.mixer) return;
    this.t += dt;
    if (this.mode === 'wait') {
      if (!(visible && gesture === 'open')) return;
      this.pos.set(-W * .2, H * .85, 0); this.root.visible = true; this.set('enter');
    }
    const { palm, tip, size, up, normal } = pose;
    const busy = ['enter', 'circle', 'land', 'lift'].includes(this.mode);
    if (!busy) {
      const spot = gesture === 'point' ? 'tip' : 'palm';
      if (spot !== this.spot) { this.hooks.sound?.('hop'); this.spot = spot; this.set('move'); }
    } else this.spot = 'palm';
    const a = this.spot === 'tip' ? tip : palm;
    let rate = config.smoothing.flight, flying = true;

    if (this.mode === 'enter') {
      this.goal.set(palm.x - size, palm.y + size * .6, 0);
      rate = 3.5;
      if (this.pos.distanceTo(this.goal) < size * .4) this.set('circle');
    } else if (this.mode === 'circle') {
      const k = Math.PI + this.t * 3.8;
      this.goal.set(palm.x + Math.cos(k) * size, palm.y + size * .5 + Math.sin(k) * size * .5, Math.sin(k) * 80);
      rate = 5;
      if (this.t > 1.7) this.set('land');
    } else if (this.mode === 'lift') {
      this.goal.set(palm.x, palm.y + size * 1.7, 0);
      const start = .9, fall = 2.2, k = Math.min(1, Math.max(0, (this.t - start) / fall));
      if (this.t > start) {
        const y0 = palm.y + size * 1.3, e = k * k * (3 - 2 * k);
        this.hooks.letter({ x: palm.x + Math.sin(k * 9) * size * .25 * (1 - k), y: H - (y0 + (palm.y - y0) * e), r: Math.sin(k * 7) * 18 * (1 - k), size });
      }
      if (this.t > start + fall + .6) { this.delivered = true; this.set('move'); this.hooks.delivered(); }
    } else {
      this.goal.set(a.x, a.y + size * .08, 0);
      if (this.mode === 'rest') { rate = config.smoothing.rest; flying = false; }
      else {
        if (this.mode === 'move') rate = config.smoothing.flight * 1.5;
        if (this.pos.distanceTo(this.goal) < size * .12 && this.t > .5) {
          this.set('rest');
          if (!this.delivered) this.timer = 1.5;
        }
      }
    }
    if (this.mode === 'rest' && !this.delivered && visible && (this.timer -= dt) <= 0) this.set('lift');
    // sin mano o con el puño cerrado: revolotea cerca
    if (!busy && (!visible || gesture === 'fist')) {
      this.goal.y += size * (gesture === 'fist' ? .9 : .4);
      this.goal.x += Math.sin(time * 1.7) * size * .3;
      flying = true; rate = config.smoothing.flight;
      this.set('move');
    }
    if (!flying) this.goal.y += Math.sin(time * 2.5) * size * .02;

    const prev = this.pos.clone();
    this.pos.lerp(this.goal, 1 - Math.exp(-rate * dt));
    const dir = this.pos.clone().sub(prev);
    const speed = dir.length() / Math.max(dt, .001);
    if (flying && speed > size * .25) {
      const fwd = dir.normalize().add(new V(0, 0, .35)).normalize();
      const right = new V(0, .5, 1).cross(fwd).normalize();
      this.quat.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, fwd.clone().cross(right), fwd));
    } else {
      // posada: lomo según la palma, cabeza hacia los dedos
      const head = up.clone().addScaledVector(normal, -up.dot(normal)).normalize();
      this.quat.setFromRotationMatrix(new THREE.Matrix4().makeBasis(normal.clone().cross(head), normal, head))
        .multiply(new THREE.Quaternion().setFromAxisAngle(X, -config.model.restTilt))
        .multiply(new THREE.Quaternion().setFromAxisAngle(new V(0, 0, 1), config.model.restTurn));
    }
    this.root.quaternion.slerp(this.quat, 1 - Math.exp(-config.smoothing.rotation * dt));
    this.root.position.copy(this.pos);
    this.root.scale.setScalar(size * config.model.sizeVsPalm);
    this.play(flying ? 'flying' : 'idle');
    this.mixer.update(dt);
    this.particles.emit(this.pos, size * .7, flying ? 18 : 2, dt);
  }
  dispose() {
    this.mixer?.stopAllAction();
    this.root.traverse(o => {
      o.geometry?.dispose();
      [].concat(o.material || []).forEach(m => { Object.values(m).forEach(v => v?.isTexture && v.dispose()); m.dispose(); });
    });
  }
}
