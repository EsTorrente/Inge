import { useEffect, useState } from 'react';
import { play, unlockAudio } from './utils/sfx';
import IntroScreen from './components/IntroScreen';
import CameraView from './components/CameraView';
import GreetingCard from './components/GreetingCard';

export default function App() {
  const [screen, setScreen] = useState('intro');
  useEffect(() => {
    // los móviles solo permiten sonido después de un toque
    const tap = e => { if (e.target.closest('button')) { unlockAudio(); play('tap'); } };
    document.addEventListener('click', tap, true);
    return () => document.removeEventListener('click', tap, true);
  }, []);
  if (screen === 'ar') return <CameraView onReadCard={() => setScreen('card')} />;
  return (<>
    <IntroScreen onStart={() => setScreen('ar')} onReadCard={() => setScreen('card')} />
    {screen === 'card' && <GreetingCard onClose={() => setScreen('intro')} />}
  </>);
}
