const fs = require('fs');
const file = 'src/screens/AdminScreen.jsx';
let text = fs.readFileSync(file, 'utf8');

fs.writeFileSync(file + '.bak', text, 'utf8');

text = text.replace(
  /if\s*\(currentRound\s*&&\s*nextRound\s*&&\s*nextRound\s*!==\s*currentRound\)\s*\{[\s\S]*?return;\s*\}/,
  `if (currentRound && nextRound && nextRound !== currentRound) {
      if (currentRound === 3) {
        setRoundJustFinished(currentRound);
        setShowPause(true);
      } else {
        setRoundJustFinished(currentRound);
        setShowRoundStatus(true);
      }
      await supabase.from('sessions').update({ status: 'round_end' }).eq('id', sessionId);
      return;
    }`
);

text = text.replace(
  "onClick={() => setShowPause(false)}>",
  "onClick={async () => { setShowPause(false); await supabase.from('sessions').update({ status: 'playing', current_question_index: currentIndex + 1 }).eq('id', sessionId); setCurrentIndex(currentIndex + 1); setQuestion(allQuestions[currentIndex + 1]); }}>"
);

text = text.replace(
  "onClick={() => setShowRoundStatus(false)}>",
  "onClick={async () => { setShowRoundStatus(false); await supabase.from('sessions').update({ status: 'playing', current_question_index: currentIndex + 1 }).eq('id', sessionId); setCurrentIndex(currentIndex + 1); setQuestion(allQuestions[currentIndex + 1]); }}>"
);

fs.writeFileSync(file, text, 'utf8');
console.log('KLAAR');