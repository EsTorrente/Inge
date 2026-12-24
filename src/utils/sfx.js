// Efectos de sonido generados con Web Audio (sin archivos). Cambia las notas (Hz) a tu gusto.
let ctx;
const last = {};
const sounds = {
  //        notas,                          separación, duración, volumen
  tap:     [[880], 0, .12, .08],
  arrive:  [[523, 659, 784, 1047, 1319], .09, .7, .09],
  land:    [[1319, 1760], .08, .5, .07],
  hop:     [[988, 1480], .07, .3, .07],
  letter:  [[1568, 1319, 1047, 880, 784], .18, .8, .08],
  open:    [[523, 659, 784, 1047], .05, 1.3, .08],
  close:   [[784, 523], .1, .4, .07],
};

// Debe llamarse desde un toque del usuario (requisito de los móviles)
export function unlockAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx ||= new AC();
  if (ctx.state !== 'running') ctx.resume();
}

export function play(name) {
  if (!ctx || !sounds[name]) return;
  const now = ctx.currentTime;
  if (now - (last[name] ?? -9) < .7 && name !== 'tap') return; // evita repeticiones
  last[name] = now;
  const [notes, gap, length, volume] = sounds[name];
  notes.forEach((frequency, i) => {
    const t = now + i * gap, osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = frequency;
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + .02);
    gain.gain.exponentialRampToValueAtTime(.0001, t + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + length);
  });
}
