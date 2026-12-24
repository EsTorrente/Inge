import { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import config from '../config/experienceConfig';

const BASE = new URL(`${import.meta.env.BASE_URL}mediapipe/`, window.location.href).href;

const SIZE = { width: { ideal: 960 }, height: { ideal: 720 } };
const KEY = 'mariposa-camara';

// Lentes traseras, con la que probablemente es la principal en primer lugar
async function backCameras() {
  const all = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
  const score = ({ label }) => {
    if (/ultra|tele|macro|zoom|dual|triple|doble|angular/i.test(label)) return 1000;
    const android = label.match(/camera2? (\d+)/i); // "camera2 0, facing back" suele ser la principal
    return android ? Number(android[1]) : label.length / 100;
  };
  return all.filter(d => /back|rear|trasera|environment/i.test(d.label)).sort((a, b) => score(a) - score(b));
}

// Se descarga una sola vez, ya desde la pantalla de inicio
let loading;
export function loadLandmarker() {
  loading ||= (async () => {
    const files = await FilesetResolver.forVisionTasks(BASE.slice(0, -1));
    const make = delegate => HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: `${BASE}hand_landmarker.task`, delegate }, runningMode: 'VIDEO', numHands: 1,
      minHandDetectionConfidence: config.tracking.detectionConfidence,
      minHandPresenceConfidence: config.tracking.trackingConfidence,
      minTrackingConfidence: config.tracking.trackingConfidence,
    });
    return make('GPU').catch(() => make('CPU'));
  })().catch(e => { loading = null; throw e; });
  return loading;
}

export default function useHandTracking(videoRef) {
  const [status, setStatus] = useState('loading'); // loading | ready | denied | unavailable | failed
  const [detail, setDetail] = useState('');
  const detector = useRef(null);
  const next = useRef(null);
  const [lens, setLens] = useState({ index: 0, total: 0 });
  useEffect(() => {
    let dead = false, stream, landmarker, last = 0, lastTime = -1;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false,
          video: { ...SIZE, facingMode: { ideal: 'environment' } } });
      } catch (e) {
        if (!dead) setStatus(e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'denied' : 'unavailable');
        return;
      }
      if (dead) return stream.getTracks().forEach(t => t.stop());
      try {
        const video = videoRef.current;
        video.srcObject = stream;
        await video.play();

        const cameras = await backCameras().catch(() => []);
        const currentId = () => stream.getVideoTracks()[0]?.getSettings().deviceId;
        let busy = false;
        const open = async id => {
          const old = currentId();
          stream.getTracks().forEach(t => t.stop()); // muchos móviles no abren dos a la vez
          const get = deviceId => navigator.mediaDevices.getUserMedia({ audio: false, video: { ...SIZE, deviceId: { exact: deviceId } } });
          const fresh = await get(id).catch(() => get(old));
          if (dead) return fresh.getTracks().forEach(t => t.stop());
          stream = fresh; video.srcObject = fresh;
          await video.play();
        };
        const show = () => setLens({ index: Math.max(0, cameras.findIndex(c => c.deviceId === currentId())), total: cameras.length });
        let saved; try { saved = localStorage.getItem(KEY); } catch {}
        const wanted = cameras.find(c => c.deviceId === saved) || cameras[0];
        if (wanted && wanted.deviceId !== currentId()) await open(wanted.deviceId);
        if (dead) return;
        show();
        next.current = async () => {
          if (busy || cameras.length < 2) return;
          busy = true;
          try {
            const i = cameras.findIndex(c => c.deviceId === currentId());
            await open(cameras[(i + 1) % cameras.length].deviceId);
            try { localStorage.setItem(KEY, currentId()); } catch {}
            show();
          } catch (e) { console.error(e); } finally { busy = false; }
        };
        landmarker = await loadLandmarker();
        if (dead) return;
        // null = no toca analizar; si no, el resultado de MediaPipe
        // se analiza una copia pequeña y, si el móvil es lento, con menos frecuencia
        const small = document.createElement('canvas');
        const ctx = small.getContext('2d');
        let wait = 0;
        detector.current = now => {
          if (now - last < wait || video.currentTime === lastTime || video.readyState < 2) return null;
          last = now; lastTime = video.currentTime;
          const w = 384, h = Math.round(w * video.videoHeight / video.videoWidth);
          if (small.width !== w || small.height !== h) { small.width = w; small.height = h; }
          ctx.drawImage(video, 0, 0, w, h);
          const t0 = performance.now();
          const result = landmarker.detectForVideo(small, now);
          wait = Math.max(1000 / config.tracking.fps, (performance.now() - t0) * 2.5);
          return result;
        };
        setStatus('ready');
      } catch (e) { console.error(e); if (!dead) { setDetail(String(e?.message || e?.type || e)); setStatus('failed'); } }
    })();
    return () => {
      dead = true; detector.current = null; next.current = null;
      stream?.getTracks().forEach(t => t.stop());
    };
  }, [videoRef]);
  return { status, detail, detector, lens, switchCamera: () => next.current?.() };
}
