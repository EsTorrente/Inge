import { useEffect } from 'react';
import { loadLandmarker } from '../hooks/useHandTracking';
import config from '../config/experienceConfig';

export default function IntroScreen({ onStart, onReadCard }) {
  useEffect(() => {
    fetch(config.model.url).catch(() => {});
    loadLandmarker().catch(() => {}); // si falla, se reintenta al abrir la cámara
  }, []);
  return (
    <main className="intro">
      <div className="wings" aria-hidden="true">ʚɞ</div>
      <h1>Una pequeña visitante tiene un mensaje para ti…</h1>
      <p>Cuando se abra la cámara, muestra tu palma abierta. Las imágenes se quedan en tu teléfono.</p>
      <button className="primary" onClick={onStart}>Abrir el cuento</button>
      <button onClick={onReadCard}>Solo leer la carta</button>
    </main>
  );
}
