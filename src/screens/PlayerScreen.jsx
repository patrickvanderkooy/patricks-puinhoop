import { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabase';
import { generateNames } from '../teamNameGenerator';
import { playCorrect, playWrong, playTick, playTimeout, playQuestion } from '../sounds';

export default function PlayerScreen({ go }) {
  const [step, setStep] = useState('code');
  const [code, setCode] = useState('');
  const [session, setSession] = useState(null);
  const [team, setTeam] = useState(null);
  const [members, setMembers] = useState(['', '']);
  const [suggestions, setSuggestions] = useState([]);
  const [chosenName, setChosenName] = useState('');
  const [error, setError] = useState('');

  const joinSession = async () => {
    setError('');
    const { data, error } = await supabase.from('sessions').select('*').eq('code', code.trim()).single();
    if (error || !data) { setError('Code niet gevonden.'); return; }
    setSession(data); setStep('members');
  };

  const goToNames = () => {
    const clean = members.map(m => m.trim()).filter(Boolean);
    if (clean.length === 0) { setError('Vul minstens 1 naam in'); return; }
    setSuggestions(generateNames(clean)); setStep('names');
  };

  const registerTeam = async () => {
    if (!chosenName.trim()) return;
    const clean = members.map(m => m.trim()).filter(Boolean);
    const chosen = suggestions.find(s => s.name === chosenName);
    const { data, error } = await supabase.from('teams').insert({
      session_id: session.id, name: chosenName.trim(),
      emoji: chosen?.emoji || '🎲', members: clean, score: 0, streak: 0, jokers: 1,
    }).select().single();
    if (error) { setError(error.message); return; }
    setTeam(data); setStep('lobby');
  };

  if (step === 'code') return (
    <div>
      <button className="btn btn-ghost" onClick={() => go('home')}>← Terug</button>
      <div className="title" style={{ fontSize: '1.8rem' }}>Speel mee</div>
      <div className="card">
        <p style={{ color: '#94a3b8', marginBottom: 12 }}>Voer de 6-cijferige code in:</p>
        <input className="code-input" placeholder="000000" value={code}
          onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} maxLength={6} />
        {error && <div className="alert">{error}</div>}
        <button className="btn btn-success" onClick={joinSession} disabled={code.length !== 6}>Doe mee</button>
      </div>
    </div>
  );

  if (step === 'members') return (
    <div>
      <div className="title" style={{ fontSize: '1.8rem' }}>Wie zitten in je team?</div>
      <div className="card">
        {members.map((m, i) => (
          <div key={i} className="row" style={{ marginBottom: 8 }}>
            <input className="grow" placeholder={`Naam ${i + 1}`} value={m}
              onChange={e => { const c = [...members]; c[i] = e.target.value; setMembers(c); }}
              style={{ marginBottom: 0 }} />
            {members.length > 1 && (
              <button className="btn btn-danger" style={{ width: 'auto', padding: '12px 16px', marginBottom: 0 }}
                onClick={() => setMembers(members.filter((_, idx) => idx !== i))}>✕</button>
            )}
          </div>
        ))}
        <button className="btn btn-ghost" onClick={() => setMembers([...members, ''])}>+ Teamlid toevoegen</button>
        {error && <div className="alert">{error}</div>}
        <button className="btn btn-success" onClick={goToNames}>Volgende →</button>
      </div>
    </div>
  );

  if (step === 'names') {
    const refresh = () => {
      const clean = members.map(m => m.trim()).filter(Boolean);
      setSuggestions(generateNames(clean)); setChosenName('');
    };
    return (
      <div>
        <div className="title" style={{ fontSize: '1.8rem' }}>Kies je teamnaam</div>
        <div className="card">
          <p style={{ color: '#94a3b8', marginBottom: 12 }}>Suggesties:</p>
          {suggestions.map((s, i) => (
            <button key={i} className={`suggestion ${chosenName === s.name ? 'selected' : ''}`}
              onClick={() => setChosenName(s.name)}>{s.emoji} {s.name}</button>
          ))}
          <button className="btn btn-warning" onClick={refresh}>🔄 Nieuwe suggesties</button>
          <input placeholder="Of typ zelf een naam..." value={chosenName} onChange={e => setChosenName(e.target.value)} />
          {error && <div className="alert">{error}</div>}
          <button className="btn btn-success" onClick={registerTeam} disabled={!chosenName.trim()}>Dit is onze naam! →</button>
        </div>
      </div>
    );
  }

  if (step === 'lobby') return (
    <div>
      <div className="title" style={{ fontSize: '1.8rem' }}>Lobby</div>
      <div className="card center">
        <div style={{ fontSize: '3rem' }}>{team.emoji}</div>
        <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{team.name}</div>
        <div style={{ color: '#94a3b8', marginTop: 8 }}>{members.filter(Boolean).join(', ')}</div>
      </div>
      <div className="card center"><p style={{ color: '#94a3b8' }}>Wachten tot de beheerder start...</p></div>
      <WaitingForStart sessionId={session.id} onStart={() => setStep('playing')} />
    </div>
  );

  if (step === 'playing') return <PlayerGame session={session} team={team} onFinish={() => setStep('finished')} />;

  return (
    <div>
      <div className="title" style={{ fontSize: '1.8rem' }}>Klaar!</div>
      <div className="card center">
        <p>De quiz is afgelopen. Bedankt!</p>
        <button className="btn btn-primary" onClick={() => go('home')}>Terug naar home</button>
      </div>
    </div>
  );
}

function WaitingForStart({ sessionId, onStart }) {
  useEffect(() => {
    const interval = setInterval(async () => {
      const { data } = await supabase.from('sessions').select('status').eq('id', sessionId).single();
      if (data && data.status === 'playing') { clearInterval(interval); onStart(); }
    }, 1000);
    return () => clearInterval(interval);
  }, [sessionId]);
  return null;
}

function PlayerGame({ session, team, onFinish }) {
  const [questions, setQuestions] = useState([]);
  const [questionIndex, setQuestionIndex] = useState(-1);
  const [selected, setSelected] = useState(null);
  const [estimateValue, setEstimateValue] = useState('');
  const [answered, setAnswered] = useState(false);
  const [timeLeft, setTimeLeft] = useState(20);
  const [score, setScore] = useState(team.score || 0);
  const [streak, setStreak] = useState(team.streak || 0);
  const [jokers, setJokers] = useState(team.jokers ?? 1);
  const [usedJoker, setUsedJoker] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [showMilestone, setShowMilestone] = useState(false);
  const [teams, setTeams] = useState([]);

  const question = questionIndex >= 0 && questionIndex < questions.length ? questions[questionIndex] : null;
  const timerRef = useRef(null);

  useEffect(() => {
    (async () => {
      const { data: sess } = await supabase.from('sessions').select('quiz_id').eq('id', session.id).single();
      if (!sess) return;
      const { data: qs } = await supabase.from('questions').select('*').eq('quiz_id', sess.quiz_id).order('position', { ascending: true });
      setQuestions(qs || []);
    })();
  }, [session.id]);

  useEffect(() => {
    const interval = setInterval(async () => {
      const { data: sess } = await supabase.from('sessions').select('status, current_question_index').eq('id', session.id).single();
      if (!sess) return;
      if (sess.status === 'finished') { clearInterval(interval); onFinish(); return; }

      const idx = sess.current_question_index;
      if (idx > 0 && idx % 3 === 0 && idx !== questionIndex && idx > questionIndex) {
        const { data: ts } = await supabase.from('teams').select('*').eq('session_id', session.id).order('score', { ascending: false });
        setTeams(ts || []);
        setShowMilestone(true);
        setTimeout(() => setShowMilestone(false), 4000);
      }

      if (idx >= 0 && idx !== questionIndex) {
        setQuestionIndex(idx); setSelected(null); setEstimateValue(''); setAnswered(false); setUsedJoker(false); playQuestion();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [session.id, questionIndex]);

  useEffect(() => {
    if (!question || answered) { if (timerRef.current) clearInterval(timerRef.current); return; }
    setTimeLeft(question.time_limit_sec || 20);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { clearInterval(timerRef.current); return 0; }
        if (prev <= 6) playTick();
        return prev - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [question?.id, answered]);

  useEffect(() => {
    if (timeLeft === 0 && question && !answered) { playTimeout(); submitAnswer(true); }
  }, [timeLeft]);

  const submitAnswer = async (auto = false) => {
    if (answered || !question) return;
    setAnswered(true);
    if (timerRef.current) clearInterval(timerRef.current);

    let isCorrect = false;
    let points = 0;
    let answerData = 0;

    if (question.question_type === 'estimate') {
      const guess = parseFloat(estimateValue);
      const correct = parseFloat(question.correct_value);
      const tolerance = (question.tolerance_pct || 10) / 100;
      const lower = correct * (1 - tolerance);
      const upper = correct * (1 + tolerance);
      isCorrect = !isNaN(guess) && guess >= lower && guess <= upper;
      answerData = isNaN(guess) ? 0 : Math.round(guess);
      points = isCorrect ? question.points : 0;
    } else {
      const finalAnswer = auto || selected === null ? -1 : selected;
      isCorrect = finalAnswer === question.correct_index;
      answerData = finalAnswer === -1 ? 0 : finalAnswer;
      points = isCorrect ? question.points : 0;
    }

    let newStreak = isCorrect ? streak + 1 : 0;
    let newJokers = jokers;

    if (!isCorrect && usedJoker && jokers > 0) {
      // Joker: fout antwoord wordt behandeld als goed met +50% punten
      points = Math.round(question.points * 1.5);
      isCorrect = true;
      newJokers = jokers - 1;
    } else if (isCorrect && newStreak >= 3) {
      points += Math.round(points * 0.5);
    }

    await supabase.from('answers').insert({
      session_id: session.id, team_id: team.id, question_id: question.id,
      answer_index: answerData, is_correct: isCorrect,
      points_earned: points, response_ms: 0,
    });

    if (isCorrect) {
      playCorrect();
      const newScore = score + points;
      setScore(newScore); setStreak(newStreak); setJokers(newJokers);
      await supabase.from('teams').update({ score: newScore, streak: newStreak, jokers: newJokers }).eq('id', team.id);
    } else {
      playWrong(); setStreak(0);
      await supabase.from('teams').update({ streak: 0 }).eq('id', team.id);
    }
  };

  if (showIntro) {
    return (
      <div className="podium-overlay">
        <div className="confetti">🎉✨🎊</div>
        <div className="title" style={{ fontSize: '2rem' }}>De Regels</div>
        <div className="card">
          <h3>📋 Zo werkt het</h3>
          <ul style={{ listStyle: 'none', padding: 0, lineHeight: 1.8, color: '#cbd5e1' }}>
            <li>✅ <strong>Goed antwoord</strong> = volle punten</li>
            <li>🔥 <strong>3 op rij goed</strong> = +50% bonus</li>
            <li>🃏 <strong>1 Joker</strong> = fout antwoord wordt beloond met +50% (eenmalig per team)</li>
            <li>⏱️ <strong>Timer</strong> tikt af — te laat = 0 punten</li>
            <li>🎯 <strong>Schattingsvragen</strong> = binnen tolerantie = punten</li>
            <li>🏆 <strong>Tussenstand</strong> na elke 3 vragen</li>
          </ul>
        </div>
        <div className="card center">
          <p style={{ fontSize: '1.1rem', color: '#fbbf24' }}>Klaar? Druk op "Ik ben er klaar voor"!</p>
          <button className="btn btn-success" onClick={() => setShowIntro(false)}>
            🚀 Ik ben er klaar voor!
          </button>
        </div>
      </div>
    );
  }

  if (showMilestone && teams.length > 0 && questionIndex > 0) {
    const sorted = [...teams].sort((a, b) => b.score - a.score);
    return (
      <div className="podium-overlay" key={`ms-${questionIndex}`}>
        <div className="confetti">🎉✨🎊</div>
        <div className="title" style={{ fontSize: '2rem' }}>🏆 Tussenstand</div>
        <div className="card">
          {sorted.map((t, i) => (
            <div key={t.id} className="team-row"
              style={{
                background: t.id === team.id ? 'linear-gradient(135deg, #a855f7, #6d28d9)' : undefined,
                animation: `podiumSlide 0.5s ease ${i * 0.1}s both`,
              }}>
              <span className="team-name">
                {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`} {t.emoji} {t.name}
                {t.id === team.id && ' (jij!)'}
              </span>
              <span className="team-score">{t.score}</span>
            </div>
          ))}
        </div>
        <p style={{ textAlign: 'center', color: '#94a3b8' }}>Volgende ronde start zo...</p>
      </div>
    );
  }

  if (!question) return (
    <div>
      <div className="title" style={{ fontSize: '1.8rem' }}>Klaar voor de start?</div>
      <div className="card center"><p>Wachten tot de beheerder de eerste vraag start...</p></div>
    </div>
  );

  const correctLetter = String.fromCharCode(65 + question.correct_index);
  const correctOption = question.options && question.options[question.correct_index];

  return (
    <div>
      <div className="title" style={{ fontSize: '1.4rem' }}>Vraag {questionIndex + 1}</div>
      {streak >= 2 && <div className="streak-badge">🔥 {streak} op rij goed!</div>}
      <div className={`timer ${timeLeft <= 5 ? 'low' : ''}`}>{timeLeft}s</div>
      <div className="card">
        {question.image_url && (
          <div style={{ overflow: 'hidden', borderRadius: 10, marginBottom: 16 }}>
            <img src={question.image_url} alt="vraag"
              style={{
                width: '100%', maxHeight: 250, objectFit: 'contain',
                transform: `scale(${1 + (question.image_zoom || 0) / 100})`,
                transformOrigin: `${50 + (question.image_offset_x || 0)}% ${50 + (question.image_offset_y || 0)}%`,
              }} />
          </div>
        )}
        {question.spotify_track_id && (
          <iframe
            src={`https://open.spotify.com/embed/track/${question.spotify_track_id}?utm_source=generator&theme=0`}
            width="100%" height="152" frameBorder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy" style={{ borderRadius: 12, marginBottom: 16 }} />
        )}
        <div className="question">{question.question_text}</div>

        {question.question_type === 'estimate' ? (
          <div>
            <input type="number" placeholder="Typ je schatting..." value={estimateValue}
              onChange={e => setEstimateValue(e.target.value)}
              disabled={answered}
              style={{ fontSize: '1.3rem', textAlign: 'center', fontWeight: 700 }} />
            <p style={{ color: '#94a3b8', fontSize: '0.85rem', textAlign: 'center' }}>
              Binnen {question.tolerance_pct || 10}% van het juiste antwoord = punten!
            </p>
          </div>
        ) : (
          question.options && question.options.map((opt, i) => {
            let cls = 'option';
            if (answered) { if (i === question.correct_index) cls += ' correct'; else if (i === selected) cls += ' wrong'; }
            else if (i === selected) cls += ' selected';
            return (
              <button key={i} type="button" className={cls} disabled={answered}
                onClick={() => { if (!answered) setSelected(i); }}>
                <strong>{String.fromCharCode(65 + i)}.</strong> {opt}
              </button>
            );
          })
        )}
      </div>

      {!answered && (
        <>
          {jokers > 0 && !usedJoker && (
            <button className="btn btn-warning" onClick={() => setUsedJoker(true)}
              style={{ marginBottom: 8 }}>
              🃏 Joker inzetten (fout antwoord = +50% punten)
            </button>
          )}
          {usedJoker && jokers > 0 && (
            <div className="card center" style={{ background: 'rgba(251, 191, 36, 0.2)', border: '1px solid #fbbf24' }}>
              <p style={{ color: '#fbbf24', fontWeight: 700 }}>🃏 Joker actief — jouw antwoord wordt beloond!</p>
            </div>
          )}
          <button className="btn btn-success" onClick={() => submitAnswer(false)}
            disabled={question.question_type === 'estimate' ? !estimateValue : selected === null}>
            Antwoord bevestigen
          </button>
        </>
      )}
      {answered && (
        <div className="card center">
          <p style={{ fontSize: '1.2rem', fontWeight: 700 }}>
            {question.question_type === 'estimate'
              ? (parseFloat(estimateValue) >= question.correct_value * (1 - (question.tolerance_pct || 10)/100) && parseFloat(estimateValue) <= question.correct_value * (1 + (question.tolerance_pct || 10)/100)
                ? '🎉 Goed!' : '❌ Helaas!')
              : (selected === question.correct_index ? '🎉 Goed!' : '❌ Helaas!')}
          </p>
          {question.question_type === 'estimate' && (
            <p style={{ color: '#34d399', marginTop: 8 }}>
              Het juiste antwoord was <strong>{question.correct_value}</strong>
            </p>
          )}
          {question.question_type !== 'estimate' && correctOption && (
            <p style={{ color: '#34d399', marginTop: 8 }}>
              Het juiste antwoord is <strong>{correctLetter}. {correctOption}</strong>
            </p>
          )}
          {question.explanation && (
            <div style={{
              marginTop: 14, padding: 14,
              background: 'rgba(168,85,247,0.15)',
              border: '1px solid rgba(168,85,247,0.35)',
              borderRadius: 10, textAlign: 'left'
            }}>
              <strong>💡 Wist je dit?</strong>
              <p style={{ marginTop: 6, color: '#e9d5ff' }}>{question.explanation}</p>
            </div>
          )}
          <p style={{ color: '#94a3b8', marginTop: 14 }}>Score: {score} · Jokers: {jokers}</p>
        </div>
      )}
    </div>
  );
}