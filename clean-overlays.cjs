const fs = require('fs');

const file = 'src/screens/AdminScreen.jsx';
let text = fs.readFileSync(file, 'utf8');

// Back-up maken
fs.writeFileSync(file + '.bak2', text, 'utf8');

// 1. Vervang het hele "if (showPause) { ... }" blok (vanaf regel ~1017 tot vlak voor "if (showRoundStatus)")
const pauseStart = text.indexOf('if (showPause)');
const statusStart = text.indexOf('if (showRoundStatus)');

if (pauseStart !== -1 && statusStart !== -1) {
  const newPauseBlock = `if (showPause) {
    return (
      <div className="center" style={{ maxWidth: 680, margin: '48px auto', textAlign: 'center' }}>
        <div className="title" style={{ fontSize: '2.2rem', color: '#ffffff', marginBottom: 12 }}>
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
              await supabase
                .from('sessions')
                .update({ status: 'playing', current_question_index: currentIndex + 1 })
                .eq('id', sessionId);
              setCurrentIndex(currentIndex + 1);
              setQuestion(allQuestions[currentIndex + 1]);
            }}
          >
            ⚡ Start ronde 4 — Muziek!
          </button>
        </div>
      </div>
    );
  }

  `;
  text = text.slice(0, pauseStart) + newPauseBlock + text.slice(statusStart);
}

// 2. Vervang het "if (showRoundStatus) { ... }" blok tot aan de volgende "if (" of "return ("
const newStatusStart = text.indexOf('if (showRoundStatus)');
if (newStatusStart !== -1) {
  const afterStatus = text.slice(newStatusStart);
  const matchEnd = afterStatus.match(/\n  (?:if \(|return \()/);
  if (matchEnd) {
    const endIdx = newStatusStart + matchEnd.index;
    const newStatusBlock = `if (showRoundStatus) {
    return (
      <div className="center" style={{ maxWidth: 680, margin: '48px auto', textAlign: 'center' }}>
        <div className="title" style={{ fontSize: '2.2rem', color: '#ffffff', marginBottom: 12 }}>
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
              await supabase
                .from('sessions')
                .update({ status: 'playing', current_question_index: next })
                .eq('id', sessionId);
              setCurrentIndex(next);
              setQuestion(allQuestions[next]);
            }}
          >
            ⚡ Start ronde {nextRound}!
          </button>
        </div>
      </div>
    );
  }

`;
    text = text.slice(0, newStatusStart) + newStatusBlock + text.slice(endIdx);
  }
}

// 3. Schone UTF-8 zonder BOM wegschrijven
fs.writeFileSync(file, text, 'utf8');
console.log('KLAAR: overlays opgeschoond');