export default function IntroScreen({ onStart, onReadCard }) {
  return (
    <main className="intro">
      <div className="wings" aria-hidden="true">ʚɞ</div>
      <h1>Una pequeña visitante tiene un mensaje para ti…</h1>
      <p>Cuando se abra la cámara, muestra tu palma abierta. Las imágenes se quedan en tu teléfono.</p>
      <button className="primary" onClick={onStart}>Abrir el cuento</button>
      <button onClick={onReadCard}>Solo leer la carta</button>
      <small>Modelo “<a href="https://sketchfab.com/3d-models/animated-butterfly-d4fbcbaab845402999f30c5aa75851e6">Animated Butterfly</a>” de Artistic_side, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></small>
    </main>
  );
}
