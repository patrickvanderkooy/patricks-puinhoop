import { useState, useEffect, useRef } from 'react';
import HomeScreen from './screens/HomeScreen';
import AdminScreen from './screens/AdminScreen';
import PlayerScreen from './screens/PlayerScreen';
import { playClick, setMuted } from './sounds';

const APP_VERSION = '1.2';

export default function App() {
  const [screen, setScreen] = useState('home');
  const [params, setParams] = useState({});
  const [muted, setMutedState] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const audioCtxRef = useRef(null);

  const unlockAudio = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
      setAudioUnlocked(true);
    } catch (e) {
      // Negeer als browser audio blokkeert
    }
  };

  useEffect(() => {
    const handler = () => unlockAudio();
    document.addEventListener('pointerdown', handler, { once: true });
    return () => document.removeEventListener('pointerdown', handler);
  }, []);

  const go = (nextScreen, nextParams = {}) => {
    unlockAudio();
    if (!muted) playClick();
    setScreen(nextScreen);
    setParams(nextParams);
  };

  const toggleMute = () => {
    unlockAudio();
    const next = !muted;
    setMutedState(next);
    setMuted(next);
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
          onClick={unlockAudio}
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
    </div>
  );
}
