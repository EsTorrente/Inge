import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import useHandTracking from '../hooks/useHandTracking';
import { createGestureDetector } from '../utils/gestureDetection';
import { handPose, smoothPose } from '../utils/handPosition';
import config from '../config/experienceConfig';
import Butterfly from './Butterfly';
import Particles from './ParticleEffects';
import Instructions from './Instructions';
import GreetingCard from './GreetingCard';

const errors = {
  denied: 'No tenemos permiso para usar la cámara. Actívalo en los ajustes del navegador y vuelve a intentarlo.',
  unavailable: 'No pudimos abrir la cámara. Cierra otras apps que la usen y prueba en Safari o Chrome.',
  failed: 'La magia no pudo cargar. Revisa tu conexión y vuelve a intentarlo.',
};

export default function CameraView({ onExit, onReadCard }) {
  const video = useRef(), canvas = useRef(), letter = useRef(), fly = useRef();
  const { status, detector } = useHandTracking(video);
  const [hint, setHint] = useState('Despertando a la mariposa…');
  const [card, setCard] = useState(false);
  const [delivered, setDelivered] = useState(false);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    if (status !== 'ready') return;
    const renderer = new THREE.WebGLRenderer({ canvas: canvas.current, alpha: true, antialias: true });
    const dpr = Math.min(window.devicePixelRatio, 1.75);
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
      letter: s => {
        const el = letter.current;
        el.style.opacity = s ? 1 : 0;
        if (s) el.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-50%) rotate(${s.r}deg) scale(${s.size / 120})`;
      },
      delivered: () => { butterfly.hooks.letter(null); setCard(true); setDelivered(true); },
    });
    fly.current = butterfly;
    butterfly.load().catch(e => { console.error(e); setBroken(true); });

    const detectGesture = createGestureDetector();
    let raw = null, pose = null, gesture = 'other', seen = 0, prev = performance.now(), frame;
    const start = prev;
    const loop = now => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min((now - prev) / 1000, .05); prev = now;
      const result = detector.current?.(now);
      if (result?.landmarks?.length) {
        seen = now;
        gesture = detectGesture(result.worldLandmarks[0], now);
        raw = handPose(result.landmarks[0], video.current, W, H);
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
  return (
    <main className="stage">
      <video ref={video} playsInline muted autoPlay />
      <canvas ref={canvas} />
      <div ref={letter} className="letter" aria-hidden="true"><span>♥</span></div>
      <nav>
        <button onClick={onExit}>Salir</button>
        {!failed && <button onClick={() => { fly.current?.reset(); setCard(false); setDelivered(false); }}>Reiniciar</button>}
      </nav>
      {failed ? (
        <div className="panel"><p>{failed}</p>
          <button className="primary" onClick={onReadCard}>Leer la carta sin cámara</button></div>
      ) : !card && (
        <footer>
          <Instructions text={hint} />
          {delivered
            ? <button onClick={() => fly.current.deliver()}>Ver la entrega otra vez</button>
            : <button onClick={onReadCard}>Leer la carta sin cámara</button>}
        </footer>
      )}
      {card && <GreetingCard onClose={() => setCard(false)} />}
    </main>
  );
}
