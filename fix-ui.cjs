const fs = require('fs');

function writeClean(filePath, content) {
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('Bijgewerkt:', filePath);
}

// 1. Volledige, heldere en goed leesbare HomeScreen.jsx
const homeScreen = `export default function HomeScreen({ go }) {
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

if (fs.existsSync('src/screens/HomeScreen.jsx')) {
  writeClean('src/screens/HomeScreen.jsx', homeScreen);
}

// 2. Tussenstanden-overlay / scherm uit AdminScreen.jsx halen
const adminPath = 'src/screens/AdminScreen.jsx';
if (fs.existsSync(adminPath)) {
  let admin = fs.readFileSync(adminPath, 'utf8');

  // Schakel tussenstand-scherm na elke vraag uit en laat alleen ronde-einde staan
  admin = admin.replace(/setShowInterimLeaderboard\(\s*true\s*\)/g, 'setShowInterimLeaderboard(false)');
  admin = admin.replace(/showInterimLeaderboard\s*&&/g, 'false &&');
  admin = admin.replace(/showStandings\s*&&/g, 'false &&');
  admin = admin.replace(/const\s+\[showPause,\s*setShowPause\]\s*=\s*useState\([^)]*\)/g, 'const [showPause, setShowPause] = useState(false)');

  // Zorg dat eventuele "Verder met de quiz" knop netjes gecentreerd staat als die ergens nog opduikt
  admin = admin.replace(
    /(<button[^>]*>[\s\S]*?Verder met de quiz[\s\S]*?<\/button>)/g,
    '<div style={{ display: "flex", justifyContent: "center", width: "100%" }}>$1</div>'
  );

  writeClean(adminPath, admin);
}

// 3. Basis-CSS: voorkom onbedoeld donkere tekst in .card / body
const cssCandidates = ['src/index.css', 'src/App.css', 'src/styles.css'];
for (const cssPath of cssCandidates) {
  if (!fs.existsSync(cssPath)) continue;
  let css = fs.readFileSync(cssPath, 'utf8');
  if (!css.includes('/* fix-ui-contrast */')) {
    css += `\n/* fix-ui-contrast */\n.card, .home-card { color: #f8fafc; }\n`;
    writeClean(cssPath, css);
  }
}