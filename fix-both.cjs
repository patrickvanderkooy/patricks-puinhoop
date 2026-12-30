const fs = require('fs');

// 1. Startscherm helder en leesbaar maken
const homePath = 'src/screens/HomeScreen.jsx';
if (fs.existsSync(homePath)) {
  const homeCode = `export default function HomeScreen({ go }) {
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
`;
  fs.writeFileSync(homePath, homeCode, 'utf8');
  console.log('HomeScreen.jsx bijgewerkt');
}

// 2. AdminScreen.jsx: tussenstanden-schermen vervangen door schone, gecentreerde ronde-pauzes
const adminPath = 'src/screens/AdminScreen.jsx';
let admin = fs.readFileSync(adminPath, 'utf8');
fs.writeFileSync(adminPath + '.bak3', admin, 'utf8');

const pauseStart = admin.indexOf('if (showPause)');
const statusStart = admin.indexOf('if (showRoundStatus)');

if (pauseStart !== -1 && statusStart !== -1) {
  const cleanPause = `if (showPause) {
    return (
      <div style={{ maxWidth: 680, margin: '48px auto', textAlign: 'center', color: '#f8fafc' }}>
        <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#ffffff', marginBottom: 12 }}>
          ☕ Pauze — Einde ronde 3
        </div>
        <p style={{ color: '#e2e8f0', fontSize: '1.1rem', marginBottom: 28 }}>
          Even drinken bijschenken. De spelers wachten tot jij op start drukt.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-success"
            style={{ minWidth: 280 }}
            onClick={async () => {
              setShowPause(false);
              const nextIdx = currentIndex + 1;
              await supabase
                .from('sessions')
                .update({ status: 'playing', current_question_index: nextIdx })
                .eq('id', sessionId);
              setCurrentIndex(nextIdx);
              setQuestion(allQuestions[nextIdx]);
            }}
          >
            ⚡ Start ronde 4 — Muziek!
          </button>
        </div>
      </div>
    );
  }

  `;
  admin = admin.slice(0, pauseStart) + cleanPause + admin.slice(statusStart);
}

const newStatusStart = admin.indexOf('if (showRoundStatus)');
if (newStatusStart !== -1) {
  const after = admin.slice(newStatusStart);
  const endMatch = after.match(/\n  (?:if \(|return \()/);
  if (endMatch) {
    const endIdx = newStatusStart + endMatch.index;
    const cleanStatus = `if (showRoundStatus) {
    return (
      <div style={{ maxWidth: 680, margin: '48px auto', textAlign: 'center', color: '#f8fafc' }}>
        <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#ffffff', marginBottom: 12 }}>
          🏁 Einde ronde {roundJustFinished}
        </div>
        <p style={{ color: '#e2e8f0', fontSize: '1.1rem', marginBottom: 28 }}>
          Volgende: ronde {nextRound}. De spelers wachten op jouw startknop.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-success"
            style={{ minWidth: 280 }}
            onClick={async () => {
              setShowRoundStatus(false);
              const nextIdx = currentIndex + 1;
              await supabase
                .from('sessions')
                .update({ status: 'playing', current_question_index: nextIdx })
                .eq('id', sessionId);
              setCurrentIndex(nextIdx);
              setQuestion(allQuestions[nextIdx]);
            }}
          >
            ⚡ Start ronde {nextRound}!
          </button>
        </div>
      </div>
    );
  }

`;
    admin = admin.slice(0, newStatusStart) + cleanStatus + admin.slice(endIdx);
  }
}

fs.writeFileSync(adminPath, admin, 'utf8');
console.log('AdminScreen.jsx bijgewerkt');