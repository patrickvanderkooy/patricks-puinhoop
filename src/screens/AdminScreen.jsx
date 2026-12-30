// In addQuestion():
} else {
  const num = parseFloat(correctOpen.replace(',', '.'));
  if (!correctOpen.trim() || Number.isNaN(num)) {
    alert('Vul een geldig getal in');
    return;
  }
  qo = {
    question_text: qText.trim(),
    options: [],
    correct_index: 0,
    correct_value: num,
    tolerance_pct: 10,
    points,
    time_limit_sec: time,
    question_type: 'estimate',
  };
}

// In saveQuiz() bij toInsert.push({ ... }):
correct_value: q.question_type === 'estimate' ? q.correct_value : null,
tolerance_pct: q.question_type === 'estimate' ? (q.tolerance_pct ?? 10) : null,
