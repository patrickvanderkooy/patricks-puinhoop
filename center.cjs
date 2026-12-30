const fs = require('fs');
const files = ['src/screens/PlayerScreen.jsx', 'src/screens/AdminScreen.jsx'];

for (const file of files) {
  if (!fs.existsSync(file)) continue;
  let text = fs.readFileSync(file, 'utf8');
  let changed = false;

  // Centreer elk blok/knop met "druk om verder" of "verder te gaan"
  const lines = text.split('\n').map((line) => {
    if (/druk\s+om\s+verder/i.test(line) && !/textAlign/i.test(line)) {
      if (line.includes('style={{')) {
        changed = true;
        return line.replace('style={{', "style={{ textAlign: 'center', margin: '0 auto', display: 'block', ");
      }
      if (/<(p|div|button|span)\b/.test(line)) {
        changed = true;
        return line.replace(
          /<(p|div|button|span)\b/,
          "<$1 style={{ textAlign: 'center', margin: '0 auto', display: 'block' }}"
        );
      }
    }
    return line;
  });

  if (changed) {
    fs.writeFileSync(file, lines.join('\n'), 'utf8');
    console.log('Gecentreerd in ' + file);
  }
}