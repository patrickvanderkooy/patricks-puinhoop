import { useState } from 'react';
import HomeScreen from './screens/HomeScreen';
import AdminScreen from './screens/AdminScreen';
import PlayerScreen from './screens/PlayerScreen';
<<<<<<< HEAD

export default function App() {
  const [screen, setScreen] = useState('home');

  return (
    <div className="app">
      {screen === 'home' && <HomeScreen go={setScreen} />}
      {screen === 'admin' && <AdminScreen go={setScreen} />}
      {screen === 'player' && <PlayerScreen go={setScreen} />}
=======
import { playClick, setMuted, unlockAudio } from './sounds';

const APP_VERSION = '1.4';

export default function App() {
  const [screen, setScreen] = useState('home');
  const [params, setParams] = useState({});
  const [muted, setMutedState] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  const handleUnlockAudio = () => {
    const ctx = unlockAudio();
    if (ctx) {
      setAudioUnlocked(true);
    }
    return ctx;
  };

  useEffect(() => {
    const handler = () => {
      handleUnlockAudio();
    };
    document.addEventListener('pointerdown', handler, { once: true });
    document.addEventListener('click', handler, { once: true });
    return () => {
      document.removeEventListener('pointerdown', handler);
      document.removeEventListener('click', handler);
    };
  }, []);

  const go = (nextScreen, nextParams = {}) => {
    handleUnlockAudio();
    if (!muted) playClick();
    setScreen(nextScreen);
    setParams(nextParams);
  };

  const toggleMute = () => {
    const ctx = handleUnlockAudio();
    const next = !muted;
    setMutedState(next);
    setMuted(next);

    if (!next) {
      const playTest = () => playClick();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().then(playTest).catch(playTest);
      } else {
        setTimeout(playTest, 40);
      }
    }
  };

  return (
    <div className="app">
      <div
        style={{
          position: 'fixed',
          bottom: 14,
          right: 14,
          zIndex: 1000,
          background: 'rgba(30, 41, 59, 0.85)',
          border: '1px solid rgba(148, 163, 184, 0.3)',
          borderRadius: 8,
          padding: '4px 10px',
          fontSize: '0.75rem',
          fontWeight: 700,
          color: '#94a3b8',
          letterSpacing: '0.5px',
          pointerEvents: 'none',
        }}
      >
        v{APP_VERSION}
      </div>

      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? 'Geluid aan' : 'Geluid uit'}
        title={muted ? 'Geluid aan' : 'Geluid uit'}
        style={{
          position: 'fixed',
          top: 14,
          right: 14,
          zIndex: 1000,
          width: 46,
          height: 46,
          borderRadius: '50%',
          background: 'rgba(30, 41, 59, 0.9)',
          border: '1px solid rgba(148, 163, 184, 0.35)',
          color: '#f1f5f9',
          fontSize: '1.2rem',
          cursor: 'pointer',
          boxShadow: '0 4px 0 rgba(0,0,0,0.4), 0 6px 14px rgba(0,0,0,0.4)',
        }}
      >
        {muted ? '🔇' : '🔊'}
      </button>

      {!audioUnlocked && screen === 'home' && (
        <button
          type="button"
          onClick={() => {
            const ctx = handleUnlockAudio();
            const playTest = () => {
              if (!muted) playClick();
            };
            if (ctx && ctx.state === 'suspended') {
              ctx.resume().then(playTest).catch(playTest);
            } else {
              setTimeout(playTest, 40);
            }
          }}
          style={{
            position: 'fixed',
            bottom: 60,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(168, 85, 247, 0.95)',
            color: 'white',
            border: 'none',
            padding: '10px 20px',
            borderRadius: 20,
            fontWeight: 700,
            fontSize: '0.9rem',
            cursor: 'pointer',
            zIndex: 1000,
            boxShadow: '0 4px 20px rgba(168,85,247,0.5)',
            animation: 'pulse 1.5s infinite',
          }}
        >
          🔊 Tik voor geluid
        </button>
      )}

      {screen === 'home' && <HomeScreen go={go} />}
      {screen === 'admin' && <AdminScreen go={go} params={params} />}
      {screen === 'player' && <PlayerScreen go={go} params={params} />}
>>>>>>> origin/main
    </div>
  );
}
