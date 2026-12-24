import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import useHandTracking from '../hooks/useHandTracking';
import { createGestureDetector } from '../utils/gestureDetection';
import { handPose, smoothPose } from '../utils/handPosition';
import config from '../config/experienceConfig';
import { play } from '../utils/sfx';
import Butterfly from './Butterfly';
import Particles from './ParticleEffects';
import Instructions from './Instructions';
import GreetingCard from './GreetingCard';

const errors = {
  denied: 'No tenemos permiso para usar la cámara. Actívalo en los ajustes del navegador y vuelve a intentarlo.',
  unavailable: 'No pudimos abrir la cámara. Cierra otras apps que la usen y prueba en Safari o Chrome.',
  failed: 'La magia no pudo cargar. Revisa tu conexión y vuelve a intentarlo.',
};

export default function CameraView({ onReadCard }) {
  const video = useRef(), canvas = useRef(), letter = useRef(), fly = useRef(), backdrop = useRef();
  const { status, detail, detector, lens, switchCamera } = useHandTracking(video);
  const [hint, setHint] = useState('Despertando a la mariposa…');
  const [card, setCard] = useState(false);
  const [delivered, setDelivered] = useState(false);
  const [broken, setBroken] = useState('');

  useEffect(() => {
    if (status !== 'ready') return;
    const renderer = new THREE.WebGLRenderer({ canvas: canvas.current, alpha: true, antialias: true });
    const dpr = Math.min(window.devicePixelRatio, 1.25);
    renderer.setPixelRatio(dpr);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(0, 1, 1, 0, -3000, 3000);
    camera.position.z = 1000;
    scene.add(new THREE.HemisphereLight('#fff8ee', '#b9a0c8', 2.4));
    const sun = new THREE.DirectionalLight('#ffe9cc', 1.6); sun.position.set(-1, 2, 3); scene.add(sun);
    let W, H;
    const resize = () => {
      W = canvas.current.clientWidth; H = canvas.current.clientHeight;
      renderer.setSize(W, H, false);
      camera.right = W; camera.top = H; camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize); observer.observe(canvas.current); resize();

    const particles = new Particles(scene, dpr);
    const butterfly = new Butterfly(scene, particles, {
      sound: play,
      letter: s => {
        const el = letter.current;
        el.style.opacity = s ? 1 : 0;
        if (s) el.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-50%) rotate(${s.r}deg) scale(${s.size / 120})`;
      },
      delivered: () => { butterfly.hooks.letter(null); setCard(true); setDelivered(true); },
    });
    fly.current = butterfly;
    butterfly.load().catch(e => { console.error(e); setBroken(`Mariposa: ${e.message}`); });

    const detectGesture = createGestureDetector();
    let raw = null, pose = null, gesture = 'other', seen = 0, side = 0, prev = performance.now(), frame;
    const start = prev;
    const soft = backdrop.current.getContext('2d');
    let painted = 0, band = -1;
    const loop = now => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min((now - prev) / 1000, .2); // a tiempo real aunque bajen los fps
      prev = now;
      const el = video.current;
      if (el.videoWidth && now - painted > 150) {
        painted = now;
        // fondo difuminado: una copia diminuta del vídeo, ampliada
        const { width: bw, height: bh } = backdrop.current;
        const sw = Math.min(el.videoWidth, el.videoHeight * bw / bh), sh = sw * bh / bw;
        soft.drawImage(el, (el.videoWidth - sw) / 2, (el.videoHeight - sh) / 2, sw, sh, 0, 0, bw, bh);
        const gap = Math.round(Math.max(0, H - el.videoHeight * Math.min(W / el.videoWidth, H / el.videoHeight)) / 2);
        if (gap !== band) { band = gap; el.style.setProperty('--band', `${gap}px`); el.classList.toggle('faded', gap > 0); }
      }
      const result = detector.current?.(now);
      if (result?.landmarks?.length) {
        if (now - seen > config.tracking.lostAfterMs) side = 0;
        seen = now;
        gesture = detectGesture(result.worldLandmarks[0], now);
        raw = handPose(result.landmarks[0], result.worldLandmarks[0], result.handedness[0][0].categoryName, video.current, W, H);
        // al aparecer la mano, la cara visible es la palma
        side ||= raw.normal.z >= 0 ? 1 : -1;
        raw.normal.multiplyScalar(side);
      }
      const visible = seen > 0 && now - seen < config.tracking.lostAfterMs;
      if (raw) pose = smoothPose(pose, raw, dt);
      if (pose) butterfly.update(dt, now / 1000, pose, gesture, visible, W, H);
      particles.update(dt);
      renderer.render(scene, camera);

      setHint( // React ignora el valor si no cambia
        !butterfly.mixer ? 'Despertando a la mariposa…'
        : !visible ? (now - (seen || start) > 6000
          ? 'No veo tu mano. Busca un lugar con más luz y muéstrala completa, a unos 40 cm.'
          : 'Pon tu palma abierta frente a la cámara')
        : butterfly.mode === 'wait' ? 'Abre bien la mano, con los dedos separados'
        : butterfly.mode === 'lift' ? 'Te trae algo…'
        : butterfly.mode !== 'rest' ? 'Mantén tu mano quieta un momento'
        : gesture === 'point' ? 'Baja el dedo para que vuelva a tu palma'
        : 'Mueve la mano o levanta el dedo índice');
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect();
      butterfly.dispose(); particles.dispose(); renderer.dispose();
    };
  }, [status, detector]);

  const failed = errors[status] || (broken && errors.failed);
  const waking = !failed && hint === 'Despertando a la mariposa…';

  return (
    <main className="stage">
      <canvas ref={backdrop} className="backdrop" width="18" height="32" aria-hidden="true" />
      <video ref={video} playsInline muted autoPlay />
      <canvas ref={canvas} className="scene" />
      <div ref={letter} className="letter" aria-hidden="true"><span>♥</span></div>
      {waking && (
        <div className="loader" role="status">
          <div className="ring" aria-hidden="true"><span>ʚɞ</span></div>
          <p>Despertando a la mariposa…</p>
        </div>
      )}
      <nav>
        {!failed && lens.total > 1 && <button className="lilac" onClick={switchCamera}>Cámara {lens.index + 1}/{lens.total}</button>}
        {!failed && <button className="blush" onClick={() => { fly.current?.reset(); setCard(false); setDelivered(false); }}>Reiniciar</button>}
      </nav>
      {failed ? (
        <div className="panel"><p>{failed}</p><small>{broken || detail}</small>
          <button className="primary" onClick={onReadCard}>Leer la carta sin cámara</button></div>
      ) : !card && (
        <footer>
          {!waking && <Instructions text={hint} />}
          {delivered
            ? <button className="sage" onClick={() => fly.current.deliver()}>Ver la entrega otra vez</button>
            : <button onClick={onReadCard}>Leer la carta sin cámara</button>}
        </footer>
      )}
      {card && <GreetingCard onClose={() => setCard(false)} />}
    </main>
  );
}
