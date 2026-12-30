import { useState } from 'react';
import HomeScreen from './screens/HomeScreen';
import AdminScreen from './screens/AdminScreen';
import PlayerScreen from './screens/PlayerScreen';

export default function App() {
  const [screen, setScreen] = useState('home');

  return (
    <div className="app">
      {screen === 'home' && <HomeScreen go={setScreen} />}
      {screen === 'admin' && <AdminScreen go={setScreen} />}
      {screen === 'player' && <PlayerScreen go={setScreen} />}
    </div>
  );
}
