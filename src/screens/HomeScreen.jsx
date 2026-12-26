export default function HomeScreen({ go }) {
  return (
    <div>
      <div className="title">Patrick's Puinhoop</div>
      <div className="subtitle">Waar niemand het weet, maar iedereen lacht</div>

      <div className="card">
        <h2>👑 Ik ben beheerder</h2>
        <p style={{ color: '#94a3b8', marginBottom: 16 }}>
          Maak een quiz, host het spel, zie het scorebord
        </p>
        <button className="btn btn-primary" onClick={() => go('admin')}>
          Start als beheerder
        </button>
      </div>

      <div className="card">
        <h2>🎮 Ik ben speler</h2>
        <p style={{ color: '#94a3b8', marginBottom: 16 }}>
          Voer de code in, kies je teamnaam, speel mee
        </p>
        <button className="btn btn-success" onClick={() => go('player')}>
          Speel mee
        </button>
      </div>
    </div>
  );
}