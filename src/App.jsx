import { useState } from 'react';
import IntroScreen from './components/IntroScreen';
import CameraView from './components/CameraView';
import GreetingCard from './components/GreetingCard';

export default function App() {
  const [screen, setScreen] = useState('intro');
  if (screen === 'ar') return <CameraView onExit={() => setScreen('intro')} onReadCard={() => setScreen('card')} />;
  return (<>
    <IntroScreen onStart={() => setScreen('ar')} onReadCard={() => setScreen('card')} />
    {screen === 'card' && <GreetingCard onClose={() => setScreen('intro')} />}
  </>);
}
