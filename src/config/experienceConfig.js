export default {
  card: {
    title: '¡Que te mejores pronto 💜!',
    paragraphs: [
      'Te envío muchísimo cariño, un abracito, y una mariposita como compañía.',
      'Que cada año nuevo te traiga más fuerza, felicidad y motivos para sonreír.',
    ],
    signature: 'Con mucho amor, Mar 🐱',
  },
  model: {
    url: `${import.meta.env.BASE_URL}models/butterfly.glb`,
    animations: { idle: 'Idle', flying: 'Flying' }, // nombres dentro del GLB
    sizeVsPalm: 1.4,   // envergadura respecto a la palma
    restTurn: 0.9,     // cuánto se ladea para enseñar las alas (radianes)
    restTilt: 0.3,      // inclinación al posarse (radianes)
  },
  tracking: {
    detectionConfidence: 0.55,
    trackingConfidence: 0.5,
    fps: 20,
    gestureHoldMs: 280,  // cuánto debe mantenerse un gesto
    extendedRatio: 1.15, // dedo estirado por encima de este valor
    foldedRatio: 1.0,    // dedo doblado por debajo de este valor
    lostAfterMs: 1200,
  },
  smoothing: { hand: 14, rest: 16, flight: 5, rotation: 11 }, // mayor = más rápido
  palmOffset: { x: 0, y: 0.05 },      // en tamaños de palma, siguiendo la mano
  fingertipOffset: { x: 0, y: 0.18 },
  particles: { intensity: 1, max: 70 },
};
