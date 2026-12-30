export default function HomeScreen({ go }) {
  return (
<<<<<<< HEAD
    <div>
      <div className="title">Patrick&apos;s Puinhoop</div>
      <div className="subtitle">Waar niemand het weet, maar iedereen lacht</div>
=======
    <div style={{ paddingBottom: 96 }}>
      <h1 className="title">Patrick&apos;s Puinhoop</h1>
      <p className="subtitle">Waar niemand het weet, maar iedereen lacht</p>
>>>>>>> origin/main

      <div className="card">
        <h2>👑 Ik ben beheerder</h2>
        <p style={{ color: '#94a3b8', marginBottom: 16 }}>
          Maak een quiz, host het spel, zie het scorebord
        </p>
<<<<<<< HEAD
        <button type="button" className="btn btn-primary" onClick={() => go('admin')}>
=======
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => go('admin')}
        >
>>>>>>> origin/main
          Start als beheerder
        </button>
      </div>

      <div className="card">
        <h2>🎮 Ik ben speler</h2>
        <p style={{ color: '#94a3b8', marginBottom: 16 }}>
          Voer de code in, kies je teamnaam, speel mee
        </p>
<<<<<<< HEAD
        <button type="button" className="btn btn-success" onClick={() => go('player')}>
=======
        <button
          type="button"
          className="btn btn-success"
          onClick={() => go('player')}
        >
>>>>>>> origin/main
          Speel mee
        </button>
      </div>
    </div>
  );
}
