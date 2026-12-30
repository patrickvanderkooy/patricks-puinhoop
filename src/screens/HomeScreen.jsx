export default function HomeScreen({ go }) {
  return (
    <div className="center" style={{ maxWidth: 680, margin: '0 auto', padding: '32px 16px' }}>
      <div className="title" style={{ fontSize: '2.4rem', marginBottom: 10 }}>
        Patrick&apos;s Puinhoop
      </div>
      <p style={{ color: '#94a3b8', fontSize: '1.05rem', marginBottom: 28 }}>
        Waar niemand het weet, maar iedereen lacht.
      </p>

      <div style={{ display: 'grid', gap: 16 }}>
        <button
          type="button"
          className="card"
          style={{
            textAlign: 'left',
            cursor: 'pointer',
            border: '1px solid rgba(251, 191, 36, 0.35)',
          }}
          onClick={() => go('admin')}
        >
          <div style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: 6 }}>
            👑 Ik ben beheerder
          </div>
          <div style={{ color: '#cbd5e1', fontSize: '0.95rem' }}>
            Maak een quiz, host het spel, zie het scorebord.
          </div>
          <div style={{ color: '#fbbf24', fontWeight: 700, marginTop: 12 }}>
            Start als beheerder →
          </div>
        </button>

        <button
          type="button"
          className="card"
          style={{
            textAlign: 'left',
            cursor: 'pointer',
            border: '1px solid rgba(56, 189, 248, 0.35)',
          }}
          onClick={() => go('player')}
        >
          <div style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: 6 }}>
            🎮 Ik ben speler
          </div>
          <div style={{ color: '#cbd5e1', fontSize: '0.95rem' }}>
            Voer de code in, kies je teamnaam, speel mee.
          </div>
          <div style={{ color: '#38bdf8', fontWeight: 700, marginTop: 12 }}>
            Speel mee →
          </div>
        </button>
      </div>
    </div>
  );
}