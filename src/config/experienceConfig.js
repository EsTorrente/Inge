export default {
  card: {
    title: '¡Que te mejores pronto!',
    paragraphs: [
      'Te envío muchísimo cariño, mis mejores deseos y un poquito de magia.',
      'Que cada nuevo día te traiga más fuerza, felicidad y motivos para sonreír.',
    ],
    signature: '¡Con amor!',
  },
  model: {
    url: `${import.meta.env.BASE_URL}models/butterfly.glb`,
    animations: { idle: 'Idle', flying: 'Flying' }, // nombres dentro del GLB
    sizeVsPalm: 1.3,   // envergadura respecto a la palma
    restTilt: 1.0,     // inclinación al posarse (radianes)
  },
  tracking: {
    detectionConfidence: 0.55,
    trackingConfidence: 0.5,
    fps: 24,
    gestureHoldMs: 280,  // cuánto debe mantenerse un gesto
    extendedRatio: 1.15, // dedo estirado por encima de este valor
    foldedRatio: 1.0,    // dedo doblado por debajo de este valor
    lostAfterMs: 700,
  },
  smoothing: { hand: 14, rest: 16, flight: 3.2, rotation: 7 }, // mayor = más rápido
  palmOffset: { x: 0, y: 0.05 },      // en tamaños de palma, siguiendo la mano
  fingertipOffset: { x: 0, y: 0.18 },
  particles: { intensity: 1, max: 70 },
};
