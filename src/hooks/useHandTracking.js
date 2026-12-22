import { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import config from '../config/experienceConfig';

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const TASK = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export default function useHandTracking(videoRef) {
  const [status, setStatus] = useState('loading'); // loading | ready | denied | unavailable | failed
  const detector = useRef(null);
  useEffect(() => {
    let dead = false, stream, landmarker, last = 0, lastTime = -1;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false,
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } });
      } catch (e) {
        if (!dead) setStatus(e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'denied' : 'unavailable');
        return;
      }
      if (dead) return stream.getTracks().forEach(t => t.stop());
      try {
        const video = videoRef.current;
        video.srcObject = stream;
        await video.play();
        const files = await FilesetResolver.forVisionTasks(WASM);
        const make = delegate => HandLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: TASK, delegate }, runningMode: 'VIDEO', numHands: 1,
          minHandDetectionConfidence: config.tracking.detectionConfidence,
          minHandPresenceConfidence: config.tracking.trackingConfidence,
          minTrackingConfidence: config.tracking.trackingConfidence,
        });
        landmarker = await make('GPU').catch(() => make('CPU'));
        if (dead) return landmarker.close();
        // null = no toca analizar; si no, el resultado de MediaPipe
        detector.current = now => {
          if (now - last < 1000 / config.tracking.fps || video.currentTime === lastTime || video.readyState < 2) return null;
          last = now; lastTime = video.currentTime;
          return landmarker.detectForVideo(video, now);
        };
        setStatus('ready');
      } catch (e) { console.error(e); if (!dead) setStatus('failed'); }
    })();
    return () => {
      dead = true; detector.current = null;
      stream?.getTracks().forEach(t => t.stop());
      landmarker?.close();
    };
  }, [videoRef]);
  return { status, detector };
}
