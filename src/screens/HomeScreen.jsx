export default function HomeScreen({ go }) {
  return (
    <div
      style={{
        minHeight: '80vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 16px',
        textAlign: 'center',
        color: '#f8fafc',
      }}
    >
      <h1
        style={{
          fontSize: '2.6rem',
          fontWeight: 900,
          margin: '0 0 10px 0',
          color: '#ffffff',
        }}
      >
        Patrick&apos;s Puinhoop
      </h1>
      <p
        style={{
          color: '#e2e8f0',
          fontSize: '1.15rem',
          margin: '0 0 28px 0',
        }}
      >
        Waar niemand het weet, maar iedereen lacht.
      </p>

      <div
        style={{
          width: '100%',
          maxWidth: 640,
          display: 'grid',
          gap: 16,
        }}
      >
        <button
          type="button"
          onClick={() => go('admin')}
          style={{
            width: '100%',
            textAlign: 'left',
            padding: '22px 24px',
            borderRadius: 16,
            background: '#1e293b',
            border: '2px solid #fbbf24',
            color: '#f8fafc',
            cursor: 'pointer',
          }}
        >
          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#ffffff', marginBottom: 6 }}>
            👑 Ik ben beheerder
          </div>
          <div style={{ color: '#e2e8f0', fontSize: '1rem', marginBottom: 10 }}>
            Maak een quiz, host het spel, zie het scorebord.
          </div>
          <div style={{ color: '#fde047', fontWeight: 800 }}>
            Start als beheerder →
          </div>
        </button>

        <button
          type="button"
          onClick={() => go('player')}
          style={{
            width: '100%',
            textAlign: 'left',
            padding: '22px 24px',
            borderRadius: 16,
            background: '#1e293b',
            border: '2px solid #38bdf8',
            color: '#f8fafc',
            cursor: 'pointer',
          }}
        >
          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#ffffff', marginBottom: 6 }}>
            🎮 Ik ben speler
          </div>
          <div style={{ color: '#e2e8f0', fontSize: '1rem', marginBottom: 10 }}>
            Voer de code in, kies je teamnaam, speel mee.
          </div>
          <div style={{ color: '#7dd3fc', fontWeight: 800 }}>
            Speel mee →
          </div>
        </button>
      </div>
    </div>
  );
}
