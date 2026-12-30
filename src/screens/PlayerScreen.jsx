import { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabase';
import { playCorrect, playWrong, playStreak, playJoker } from '../sounds';

const STORAGE_KEY = 'puinhoop_player_session';

const ROUND_LABELS = {
  1: 'Familieronde',
  2: 'Natuur NL',
  3: 'Puinhoop-Schattingen',
  4: 'Muziek',
  5: "BN'ers",
};

const EMOJIS = ['🦊', '🦁', '🐼', '🐸', '🐙', '🦄', '🦖', '🍕', '🍻', '⚡', '🎯', '👑'];

export default function PlayerScreen({ go }) {
  const [step, setStep] = useState('join'); // join | lobby | playing | finished
  const [code, setCode] = useState('');
  const [teamName, setTeamName] = useState('');
  const [emoji, setEmoji] = useState('🦊');
  const [session, setSession] = useState(null);
  const [team, setTeam] = useState(null);
<<<<<<< HEAD
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [selectedOption, setSelectedOption] = useState(null);
  const [openAnswer, setOpenAnswer] = useState('');
  const [submittedAnswer, setSubmittedAnswer] = useState(null);
  const [useJoker, setUseJoker] = useState(false);
  const [error, setError] = useState('');
  const [syncError, setSyncError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const questionStartRef = useRef(Date.now());
  const lastQuestionIdRef = useRef(null);
=======
  const [members, setMembers] = useState(['', '']);
  const [suggestions, setSuggestions] = useState([]);
  const [chosenName, setChosenName] = useState('');
  const [error, setError] = useState('');

  const joinSession = async () => {
    setError('');
    const { data, error: dbError } = await supabase
      .from('sessions')
      .select('*')
      .eq('code', code.trim())
      .single();
    if (dbError || !data) {
      setError('Code niet gevonden.');
      return;
    }
    setSession(data);
    setStep('members');
  };

  const goToNames = () => {
    const clean = members.map(m => m.trim()).filter(Boolean);
    if (clean.length === 0) {
      setError('Vul minstens 1 naam in');
      return;
    }
    setError('');
    setSuggestions(generateNames(clean));
    setStep('names');
  };

  const registerTeam = async () => {
    if (!chosenName.trim()) return;
    setError('');
    const clean = members.map(m => m.trim()).filter(Boolean);
    const chosen = suggestions.find(s => s.name === chosenName);
    const { data, error: dbError } = await supabase
      .from('teams')
      .insert({
        session_id: session.id,
        name: chosenName.trim(),
        emoji: chosen?.emoji || '🎲',
        members: clean,
        score: 0,
        streak: 0,
        jokers: 1,
      })
      .select()
      .single();
    if (dbError) {
      setError(dbError.message);
      return;
    }
    setTeam(data);
    setStep('lobby');
  };

  if (step === 'code') {
    return (
      <div>
        <button type="button" className="btn btn-ghost" onClick={() => go('home')}>← Terug</button>
        <div className="title" style={{ fontSize: '1.8rem' }}>Speel mee</div>
        <div className="card">
          <p style={{ color: '#94a3b8', marginBottom: 12 }}>Voer de 6-cijferige code in:</p>
          <input
            className="code-input"
            placeholder="000000"
            value={code}
            onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            maxLength={6}
          />
          {error && <div className="alert">{error}</div>}
          <button type="button" className="btn btn-success" onClick={joinSession} disabled={code.length !== 6}>
            Doe mee
          </button>
        </div>
      </div>
    );
  }

  if (step === 'members') {
    return (
      <div>
        <div className="title" style={{ fontSize: '1.8rem' }}>Wie zitten in je team?</div>
        <div className="card">
          {members.map((m, i) => (
            <div key={i} className="row" style={{ marginBottom: 8 }}>
              <input
                className="grow"
                placeholder={`Naam ${i + 1}`}
                value={m}
                onChange={e => {
                  const c = [...members];
                  c[i] = e.target.value;
                  setMembers(c);
                }}
                style={{ marginBottom: 0 }}
              />
              {members.length > 1 && (
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ width: 'auto', padding: '12px 16px', marginBottom: 0 }}
                  onClick={() => setMembers(members.filter((_, idx) => idx !== i))}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          <button type="button" className="btn btn-ghost" onClick={() => setMembers([...members, ''])}>
            + Teamlid toevoegen
          </button>
          {error && <div className="alert">{error}</div>}
          <button type="button" className="btn btn-success" onClick={goToNames}>Volgende →</button>
        </div>
      </div>
    );
  }

  if (step === 'names') {
    const refresh = () => {
      const clean = members.map(m => m.trim()).filter(Boolean);
      setSuggestions(generateNames(clean));
      setChosenName('');
    };
    return (
      <div>
        <div className="title" style={{ fontSize: '1.8rem' }}>Kies je teamnaam</div>
        <div className="card">
          <p style={{ color: '#94a3b8', marginBottom: 12 }}>Suggesties:</p>
          {suggestions.map((s, i) => (
            <button
              key={i}
              type="button"
              className={`suggestion ${chosenName === s.name ? 'selected' : ''}`}
              onClick={() => setChosenName(s.name)}
            >
              {s.emoji} {s.name}
            </button>
          ))}
          <button type="button" className="btn btn-warning" onClick={refresh}>🔄 Nieuwe suggesties</button>
          <input
            placeholder="Of typ zelf een naam..."
            value={chosenName}
            onChange={e => setChosenName(e.target.value)}
          />
          {error && <div className="alert">{error}</div>}
          <button type="button" className="btn btn-success" onClick={registerTeam} disabled={!chosenName.trim()}>
            Dit is onze naam! →
          </button>
        </div>
      </div>
    );
  }

  if (step === 'lobby') {
    return (
      <div>
        <div className="title" style={{ fontSize: '1.8rem' }}>Lobby</div>
        <div className="card center">
          <div style={{ fontSize: '3rem' }}>{team.emoji}</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{team.name}</div>
          <div style={{ color: '#94a3b8', marginTop: 8 }}>{members.filter(Boolean).join(', ')}</div>
        </div>
        <div className="card center">
          <p style={{ color: '#94a3b8' }}>Wachten tot de beheerder start...</p>
        </div>
        <WaitingForStart sessionId={session.id} onStart={() => setStep('playing')} />
      </div>
    );
  }

  if (step === 'playing') {
    return <PlayerGame session={session} team={team} onFinish={() => setStep('finished')} />;
  }

  return (
    <div>
      <div className="title" style={{ fontSize: '1.8rem' }}>Klaar!</div>
      <div className="card center">
        <p>De quiz is afgelopen. Bedankt!</p>
        <button type="button" className="btn btn-primary" onClick={() => go('home')}>Terug naar home</button>
      </div>
    </div>
  );
}

function WaitingForStart({ sessionId, onStart }) {
  useEffect(() => {
    let active = true;
    const interval = setInterval(async () => {
      const { data } = await supabase
        .from('sessions')
        .select('status, current_question_index')
        .eq('id', sessionId)
        .single();
      if (active && data && data.status === 'playing' && data.current_question_index >= 0) {
        clearInterval(interval);
        onStart();
      }
    }, 800);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [sessionId, onStart]);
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
  const [showMilestone, setShowMilestone] = useState(false);
  const [teams, setTeams] = useState([]);
  const [lastPoints, setLastPoints] = useState(0);
  const [lastSpeedBonus, setLastSpeedBonus] = useState(0);
  const [isCorrectLast, setIsCorrectLast] = useState(false);
  const [lastUsedJoker, setLastUsedJoker] = useState(false);
  const [syncError, setSyncError] = useState('');

  const question = questionIndex >= 0 && questionIndex < questions.length ? questions[questionIndex] : null;
  const timerRef = useRef(null);
  const questionStartRef = useRef(Date.now());
  const submittedRef = useRef(false);
>>>>>>> origin/main

  // Reconnect bij refresh
  useEffect(() => {
    let active = true;
    (async () => {
<<<<<<< HEAD
      try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const saved = JSON.parse(raw);
        if (!saved?.sessionId || !saved?.teamId) return;

        const { data: sess } = await supabase
          .from('sessions')
          .select('*')
          .eq('id', saved.sessionId)
          .single();
        const { data: tm } = await supabase
          .from('teams')
          .select('*')
          .eq('id', saved.teamId)
          .single();

        if (!active || !sess || !tm) return;

        const { data: qs } = await supabase
          .from('questions')
          .select('*')
          .eq('quiz_id', sess.quiz_id)
          .order('position');

        setSession(sess);
        setTeam(tm);
        setCode(sess.code || '');
        setTeamName(tm.name || '');
        setEmoji(tm.emoji || '🦊');
        setQuestions(qs || []);
        setCurrentIndex(sess.current_question_index ?? -1);

        if (sess.status === 'finished') setStep('finished');
        else if (sess.status === 'playing') setStep('playing');
        else setStep('lobby');
      } catch {
        // Negeer corrupte sessionStorage
      }
=======
      const { data: sess } = await supabase.from('sessions').select('quiz_id').eq('id', session.id).single();
      if (!sess) return;
      const { data: qs } = await supabase
        .from('questions')
        .select('*')
        .eq('quiz_id', sess.quiz_id)
        .order('position', { ascending: true });
      setQuestions(qs || []);
>>>>>>> origin/main
    })();
    return () => { active = false; };
  }, []);

  // Poll sessie & teamstatus tijdens lobby/spel
  useEffect(() => {
<<<<<<< HEAD
    if (!session?.id || !team?.id || step === 'join') return;
    let cancelled = false;

    const poll = async () => {
      const { data: sess } = await supabase
        .from('sessions')
        .select('*')
        .eq('id', session.id)
        .single();
      const { data: tm } = await supabase
        .from('teams')
        .select('*')
        .eq('id', team.id)
        .single();

      if (cancelled) return;
      if (tm) setTeam(tm);

      if (sess) {
        setSession(sess);
        if (sess.status === 'finished') {
          setStep('finished');
          return;
        }
        if (sess.status === 'playing') {
          setStep('playing');
        }
        if (sess.current_question_index !== currentIndex) {
          setCurrentIndex(sess.current_question_index);
          setSelectedOption(null);
          setOpenAnswer('');
          setSubmittedAnswer(null);
          setUseJoker(false);
          setSyncError('');
          questionStartRef.current = Date.now();
        }
=======
    const interval = setInterval(async () => {
      const { data: sess } = await supabase
        .from('sessions')
        .select('status, current_question_index')
        .eq('id', session.id)
        .single();
      if (!sess) return;
      if (sess.status === 'finished') {
        clearInterval(interval);
        onFinish();
        return;
      }

      const idx = sess.current_question_index;
      if (idx > 0 && idx % 3 === 0 && idx > questionIndex) {
        const { data: ts } = await supabase
          .from('teams')
          .select('*')
          .eq('session_id', session.id)
          .order('score', { ascending: false });
        setTeams(ts || []);
        setShowMilestone(true);
        setTimeout(() => setShowMilestone(false), 4000);
>>>>>>> origin/main
      }
    };

<<<<<<< HEAD
    poll();
    const interval = setInterval(poll, 1500);
    return () => { cancelled = true; clearInterval(interval); };
  }, [session?.id, team?.id, step, currentIndex]);

  const currentQuestion =
    currentIndex >= 0 && currentIndex < questions.length ? questions[currentIndex] : null;

  useEffect(() => {
    if (currentQuestion?.id && currentQuestion.id !== lastQuestionIdRef.current) {
      lastQuestionIdRef.current = currentQuestion.id;
      questionStartRef.current = Date.now();
    }
  }, [currentQuestion?.id]);
=======
      if (idx >= 0 && idx !== questionIndex) {
        setQuestionIndex(idx);
        setSelected(null);
        setEstimateValue('');
        setAnswered(false);
        submittedRef.current = false;
        setSyncError('');
        setUsedJoker(false);
        setLastPoints(0);
        setLastSpeedBonus(0);
        setIsCorrectLast(false);
        setLastUsedJoker(false);
        questionStartRef.current = Date.now();
        playQuestion();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [session.id, questionIndex, onFinish]);

  useEffect(() => {
    if (!question || answered) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    setTimeLeft(question.time_limit_sec || 20);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          return 0;
        }
        if (prev <= 6) playTick();
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [question?.id, answered]);
>>>>>>> origin/main

  // Haal bestaand antwoord op voor huidige vraag (bijv. na reconnect)
  useEffect(() => {
<<<<<<< HEAD
    if (!session?.id || !team?.id || !currentQuestion?.id) return;
    let active = true;
    (async () => {
      const { data } = await supabase
        .from('answers')
        .select('*')
        .eq('session_id', session.id)
        .eq('team_id', team.id)
        .eq('question_id', currentQuestion.id)
        .maybeSingle();
      if (active && data) setSubmittedAnswer(data);
    })();
    return () => { active = false; };
  }, [session?.id, team?.id, currentQuestion?.id]);

  const joinGame = async (e) => {
    e.preventDefault();
    setError('');
    const cleanCode = code.trim();
    const cleanName = teamName.trim();
    if (cleanCode.length !== 6) {
      setError('Vul de 6-cijferige code in.');
      return;
    }
    if (!cleanName) {
      setError('Kies een teamnaam.');
      return;
    }
=======
    if (timeLeft === 0 && question && !answered && !submittedRef.current) {
      playTimeout();
      submitAnswer(true);
    }
  }, [timeLeft, question, answered]);

  const submitAnswer = async (auto = false) => {
    if (answered || submittedRef.current || !question) return;
    submittedRef.current = true;
    setAnswered(true);
    setSyncError('');
    if (timerRef.current) clearInterval(timerRef.current);
>>>>>>> origin/main

    const { data: sess, error: sessErr } = await supabase
      .from('sessions')
      .select('*')
      .eq('code', cleanCode)
      .neq('status', 'finished')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (sessErr || !sess) {
      setError('Geen actieve sessie gevonden met deze code.');
      return;
    }

    const { data: qs } = await supabase
      .from('questions')
      .select('*')
      .eq('quiz_id', sess.quiz_id)
      .order('position');

    const { data: newTeam, error: teamErr } = await supabase
      .from('teams')
      .insert({
        session_id: sess.id,
        name: cleanName,
        emoji,
        score: 0,
        streak: 0,
        jokers: 1,
      })
      .select()
      .single();

    if (teamErr || !newTeam) {
      setError(teamErr?.message || 'Kon team niet aanmaken.');
      return;
    }

    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ sessionId: sess.id, teamId: newTeam.id }));
    setSession(sess);
    setTeam(newTeam);
    setQuestions(qs || []);
    setCurrentIndex(sess.current_question_index ?? -1);
    setStep(sess.status === 'playing' ? 'playing' : 'lobby');
  };

  const submitAnswer = async (choiceIndex = null) => {
    if (!currentQuestion || !team || !session || submittedAnswer || submitting) return;
    setSubmitting(true);
    setSyncError('');

    const responseMs = Math.max(200, Date.now() - questionStartRef.current);
    const limitMs = Math.max(1000, (currentQuestion.time_limit_sec || 20) * 1000);
    const basePoints = currentQuestion.points || 100;

    let isCorrect = false;
    let answerIndex = 0;
    let answerValue = null;

<<<<<<< HEAD
    if (currentQuestion.question_type === 'estimate') {
      const parsed = parseFloat(String(openAnswer).replace(',', '.'));
      if (Number.isNaN(parsed)) {
        setSyncError('Vul een geldig getal in.');
        setSubmitting(false);
        return;
      }
      answerValue = parsed;
      const target = Number(currentQuestion.correct_value ?? 0);
      const tolPct = Number(currentQuestion.tolerance_pct ?? 10);
      const margin = Math.abs(target) * (tolPct / 100);
      isCorrect = Math.abs(parsed - target) <= margin;
    } else if (currentQuestion.question_type === 'open') {
      const given = openAnswer.trim().toLowerCase();
      const expected = String(currentQuestion.correct_answer || '').trim().toLowerCase();
      answerValue = openAnswer.trim();
      isCorrect = Boolean(given && expected && given === expected);
=======
    if (question.question_type === 'estimate') {
      const guess = parseFloat(String(estimateValue).replace(',', '.'));
      const correct = parseFloat(question.correct_value);
      const tolerance = (question.tolerance_pct ?? 10) / 100;
      const lower = correct * (1 - tolerance);
      const upper = correct * (1 + tolerance);
      isCorrect = !Number.isNaN(guess) && !Number.isNaN(correct) && guess >= lower && guess <= upper;
      answerData = Number.isNaN(guess) ? 0 : Math.round(guess);
      basePoints = isCorrect ? question.points : 0;
>>>>>>> origin/main
    } else {
      answerIndex = choiceIndex ?? selectedOption ?? 0;
      isCorrect = answerIndex === (currentQuestion.correct_index ?? 0);
    }

<<<<<<< HEAD
    const speedBonusPct =
      isCorrect && session.speed_bonus
        ? Math.max(0, Math.min(50, Math.round(((limitMs - responseMs) / limitMs) * 50)))
        : 0;
=======
    let points = basePoints;
    let speedBonusPct = 0;
    let newJokers = jokers;
    let usedJokerNow = false;
>>>>>>> origin/main

    const nextStreak = isCorrect ? (team.streak || 0) + 1 : 0;
    const streakBonus = isCorrect && nextStreak > 0 && nextStreak % 3 === 0 ? Math.round(basePoints * 0.5) : 0;

    let pointsEarned = isCorrect
      ? Math.round(basePoints * (1 + speedBonusPct / 100)) + streakBonus
      : 0;

    const jokerActive = useJoker && (team.jokers || 0) > 0;
    if (jokerActive && !isCorrect) {
      pointsEarned = Math.round(basePoints * 0.5);
    } else if (jokerActive && isCorrect) {
      pointsEarned = Math.round(pointsEarned * 1.5);
    }

<<<<<<< HEAD
    const answerPayload = {
      session_id: session.id,
      team_id: team.id,
      question_id: currentQuestion.id,
      answer_index: answerIndex,
      answer_value: answerValue,
      is_correct: isCorrect,
      points_earned: pointsEarned,
      speed_bonus_pct: speedBonusPct,
      response_ms: responseMs,
    };

    const { data: savedAns, error: ansErr } = await supabase
      .from('answers')
      .insert(answerPayload)
      .select()
      .single();

    if (ansErr) {
      setSyncError('Antwoord kon niet worden opgeslagen: ' + ansErr.message);
      setSubmitting(false);
      return;
=======
    const newStreak = isCorrect ? streak + 1 : 0;
    if (isCorrect && newStreak >= 3) {
      points = Math.round(points * 1.5);
    }

    const { error: ansError } = await supabase.from('answers').insert({
      session_id: session.id,
      team_id: team.id,
      question_id: question.id,
      answer_index: answerData,
      is_correct: isCorrect,
      points_earned: points,
      response_ms: timeElapsedMs,
      time_ms: timeElapsedMs,
      speed_bonus_pct: speedBonusPct,
    });

    if (ansError) {
      setSyncError('Antwoord kon niet worden opgeslagen: ' + ansError.message);
    }

    if (isCorrect) {
      playCorrect();
      if (newStreak >= 3) setTimeout(() => playStreak(), 300);
      const newScore = score + points;
      setScore(newScore);
      setStreak(newStreak);
      setJokers(newJokers);

      const { error: teamError } = await supabase
        .from('teams')
        .update({ score: newScore, streak: newStreak, jokers: newJokers })
        .eq('id', team.id);
      if (teamError) {
        setSyncError('Score kon niet worden bijgewerkt: ' + teamError.message);
      }

      setLastPoints(points);
      setLastSpeedBonus(speedBonusPct);
      setIsCorrectLast(true);
      setLastUsedJoker(usedJokerNow);
    } else {
      playWrong();
      setStreak(0);
      const { error: teamError } = await supabase
        .from('teams')
        .update({ streak: 0 })
        .eq('id', team.id);
      if (teamError) {
        setSyncError('Streak kon niet worden gereset: ' + teamError.message);
      }

      setLastPoints(0);
      setLastSpeedBonus(0);
      setIsCorrectLast(false);
      setLastUsedJoker(false);
>>>>>>> origin/main
    }

    const updatedScore = (team.score || 0) + pointsEarned;
    const updatedJokers = jokerActive ? Math.max(0, (team.jokers || 0) - 1) : (team.jokers || 0);

    const { data: updatedTeam, error: teamErr } = await supabase
      .from('teams')
      .update({
        score: updatedScore,
        streak: nextStreak,
        jokers: updatedJokers,
      })
      .eq('id', team.id)
      .select()
      .single();

    if (teamErr) {
      setSyncError('Score kon niet worden bijgewerkt: ' + teamErr.message);
    } else if (updatedTeam) {
      setTeam(updatedTeam);
    }

    if (jokerActive) playJoker();
    else if (isCorrect && nextStreak >= 3) playStreak();
    else if (isCorrect) playCorrect();
    else playWrong();

    setSubmittedAnswer(savedAns || answerPayload);
    setSubmitting(false);
  };

  if (step === 'join') {
    return (
<<<<<<< HEAD
      <div>
        <button type="button" className="btn btn-ghost" onClick={() => go('home')}>← Terug</button>
        <div className="title" style={{ fontSize: '1.8rem' }}>Speel mee</div>
        <form className="card" onSubmit={joinGame}>
          <label style={{ display: 'block', marginBottom: 6, color: '#94a3b8' }}>Quizcode (6 cijfers)</label>
          <input
            value={code}
            onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="123456"
            inputMode="numeric"
          />
          <label style={{ display: 'block', marginBottom: 6, color: '#94a3b8' }}>Teamnaam</label>
          <input
            value={teamName}
            onChange={e => setTeamName(e.target.value)}
            placeholder="De Puinruimers"
          />
          <label style={{ display: 'block', marginBottom: 8, color: '#94a3b8' }}>Kies een emoji</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {EMOJIS.map(em => (
              <button
                key={em}
                type="button"
                className={emoji === em ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ width: 'auto', padding: '8px 12px', marginBottom: 0 }}
                onClick={() => setEmoji(em)}
              >
                {em}
              </button>
            ))}
          </div>
          {error && <p style={{ color: '#f87171', marginBottom: 12 }}>{error}</p>}
          <button type="submit" className="btn btn-success">Doe mee</button>
        </form>
=======
      <div className="podium-overlay" key={`ms-${questionIndex}`}>
        <div className="confetti">🎉✨🎊</div>
        <div className="title" style={{ fontSize: '1.8rem' }}>🏆 Tussenstand</div>
        <div className="card">
          {sorted.map((t, i) => (
            <div
              key={t.id}
              className="team-row"
              style={{
                background:
                  t.id === team.id
                    ? 'linear-gradient(135deg, #a855f7, #6d28d9)'
                    : i === 0
                      ? 'linear-gradient(135deg, #fbbf24, #f59e0b)'
                      : undefined,
                animation: `podiumSlide 0.5s ease ${i * 0.1}s both`,
                padding: '10px 14px',
                color: i === 0 ? '#0f172a' : undefined,
              }}
            >
              <span className="team-name">
                {i === 0 ? '👑' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`} {t.emoji} {t.name}
                {t.id === team.id && ' (jij!)'}
              </span>
              <span className="team-score" style={{ color: i === 0 ? '#0f172a' : undefined }}>
                {t.score}
              </span>
            </div>
          ))}
        </div>
        <p style={{ textAlign: 'center', color: '#94a3b8' }}>Volgende ronde start zo...</p>
>>>>>>> origin/main
      </div>
    );
  }

<<<<<<< HEAD
  if (step === 'lobby') {
    return (
      <div className="center">
        <div className="title" style={{ fontSize: '1.8rem' }}>Lobby</div>
        <div className="card">
          <p style={{ fontSize: '1.3rem', fontWeight: 700 }}>{team?.emoji} {team?.name}</p>
          <p style={{ color: '#94a3b8', marginTop: 8 }}>Wachten tot de host de quiz start...</p>
=======
  if (!question) {
    return (
      <div>
        <div className="title" style={{ fontSize: '1.8rem' }}>Klaar voor de start?</div>
        <div className="card center">
          <p>Wachten tot de beheerder de eerste vraag start...</p>
>>>>>>> origin/main
        </div>
      </div>
    );
  }

  if (step === 'finished') {
    return (
      <div className="center">
        <div className="title" style={{ fontSize: '1.8rem' }}>Einde quiz!</div>
        <div className="card">
          <p style={{ fontSize: '1.4rem', fontWeight: 800 }}>{team?.emoji} {team?.name}</p>
          <p style={{ fontSize: '2rem', color: '#fbbf24', fontWeight: 900, marginTop: 8 }}>{team?.score ?? 0} punten</p>
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: 16 }}
            onClick={() => {
              sessionStorage.removeItem(STORAGE_KEY);
              go('home');
            }}
          >
            Terug naar start
          </button>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="card center">
        <p>Wachten op de volgende vraag...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12 }}>
        <strong>{team?.emoji} {team?.name}</strong>
        <span style={{ color: '#fbbf24', fontWeight: 800 }}>{team?.score ?? 0} pt</span>
      </div>
<<<<<<< HEAD

      <div className="card">
        <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: 6 }}>
          Vraag {currentIndex + 1} · {currentQuestion.round_name || ROUND_LABELS[currentQuestion.round_number] || ''}
        </p>

        {currentQuestion.image_url && (
          <div style={{ overflow: 'hidden', borderRadius: 10, marginBottom: 12 }}>
            <img
              src={currentQuestion.image_url}
              alt="vraag"
              style={{
                width: '100%',
                maxHeight: 220,
                objectFit: 'contain',
                transform: `scale(${1 + (currentQuestion.image_zoom || 0) / 100})`,
                transformOrigin: `${50 + (currentQuestion.image_offset_x || 0)}% ${50 + (currentQuestion.image_offset_y || 0)}%`,
              }}
            />
          </div>
        )}

        {currentQuestion.audio_url && (
          <audio controls src={currentQuestion.audio_url} style={{ width: '100%', marginBottom: 12 }} />
        )}

        {currentQuestion.spotify_track_id && (
          <iframe
            src={`https://open.spotify.com/embed/track/${currentQuestion.spotify_track_id}?utm_source=generator&theme=0`}
            width="100%"
            height="110"
            frameBorder="0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            style={{ borderRadius: 12, marginBottom: 12 }}
          />
        )}

        <div className="question">{currentQuestion.question_text}</div>

        {!submittedAnswer && (team?.jokers || 0) > 0 && (
          <button
            type="button"
            className={useJoker ? 'btn btn-warning' : 'btn btn-ghost'}
            onClick={() => setUseJoker(prev => !prev)}
            style={{ marginBottom: 12 }}
          >
            {useJoker ? '🃏 Joker staat AAN (+50% vangnet)' : `🃏 Gebruik Joker (${team.jokers} over)`}
          </button>
        )}

        {submittedAnswer ? (
          <div className="center" style={{ padding: 14 }}>
            <p style={{ fontSize: '1.2rem', fontWeight: 800, color: submittedAnswer.is_correct ? '#34d399' : '#f87171' }}>
              {submittedAnswer.is_correct ? '✅ Goed!' : '❌ Helaas!'}
=======
      <div className={`timer ${timeLeft <= 5 ? 'low' : ''}`} style={{ fontSize: '2.4rem', margin: '6px 0' }}>
        {timeLeft}s
      </div>
      <div className="card" style={{ padding: 16 }}>
        {question.image_url && (
          <div style={{ overflow: 'hidden', borderRadius: 10, marginBottom: 12 }}>
            <img
              src={question.image_url}
              alt="vraag"
              style={{
                width: '100%',
                maxHeight: 200,
                objectFit: 'contain',
                transform: `scale(${1 + (question.image_zoom || 0) / 100})`,
                transformOrigin: `${50 + (question.image_offset_x || 0)}% ${50 + (question.image_offset_y || 0)}%`,
              }}
            />
          </div>
        )}
        {question.spotify_track_id && (
          <div
            style={{
              padding: 12,
              marginBottom: 12,
              background: 'rgba(168, 85, 247, 0.15)',
              border: '1px solid rgba(168, 85, 247, 0.4)',
              borderRadius: 10,
              textAlign: 'center',
            }}
          >
            <p style={{ fontSize: '1.2rem', marginBottom: 4 }}>🎵</p>
            <p style={{ fontSize: '0.85rem', color: '#cbd5e1', fontWeight: 700 }}>Luister naar de host</p>
          </div>
        )}
        <div className="question" style={{ fontSize: '1.15rem', marginBottom: 14 }}>
          {question.question_text}
        </div>

        {question.question_type === 'estimate' ? (
          <div>
            <input
              type="number"
              placeholder="Typ je schatting..."
              value={estimateValue}
              onChange={e => setEstimateValue(e.target.value)}
              disabled={answered}
              style={{ fontSize: '1.2rem', textAlign: 'center', fontWeight: 700 }}
            />
            <p style={{ color: '#94a3b8', fontSize: '0.8rem', textAlign: 'center' }}>
              ±{question.tolerance_pct || 10}% tolerantie
>>>>>>> origin/main
            </p>
            <p style={{ color: '#fbbf24', marginTop: 6 }}>+{submittedAnswer.points_earned} punten</p>
            <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginTop: 8 }}>Wachten op de rest...</p>
          </div>
        ) : currentQuestion.question_type === 'estimate' || currentQuestion.question_type === 'open' ? (
          <div>
            <input
              type={currentQuestion.question_type === 'estimate' ? 'number' : 'text'}
              value={openAnswer}
              onChange={e => setOpenAnswer(e.target.value)}
              placeholder={currentQuestion.question_type === 'estimate' ? 'Vul een getal in' : 'Typ je antwoord'}
            />
            <button type="button" className="btn btn-success" disabled={submitting} onClick={() => submitAnswer(null)}>
              {submitting ? 'Versturen...' : 'Verstuur antwoord'}
            </button>
          </div>
        ) : (
<<<<<<< HEAD
          <div>
            {(currentQuestion.options || []).map((opt, i) => (
              <button
                key={i}
                type="button"
                className={selectedOption === i ? 'btn btn-primary option' : 'btn btn-ghost option'}
                disabled={submitting}
                onClick={() => {
                  setSelectedOption(i);
                  submitAnswer(i);
                }}
=======
          question.options &&
          question.options.map((opt, i) => {
            let cls = 'option';
            if (answered) {
              if (i === question.correct_index) cls += ' correct';
              else if (i === selected) cls += ' wrong';
            } else if (i === selected) {
              cls += ' selected';
            }
            return (
              <button
                key={i}
                type="button"
                className={cls}
                disabled={answered}
                onClick={() => {
                  if (!answered) {
                    setSelected(i);
                    playClick();
                  }
                }}
                style={{ padding: '12px 14px', fontSize: '0.95rem' }}
>>>>>>> origin/main
              >
                <strong>{String.fromCharCode(65 + i)}.</strong> {opt}
              </button>
            ))}
          </div>
        )}

<<<<<<< HEAD
        {syncError && <p style={{ color: '#f87171', marginTop: 10 }}>{syncError}</p>}
      </div>
=======
      {!answered && (
        <>
          {jokers > 0 && !usedJoker && (
            <button
              type="button"
              className="btn btn-warning"
              onClick={() => {
                setUsedJoker(true);
                playClick();
              }}
              style={{ marginBottom: 8, padding: '10px 16px', fontSize: '0.9rem' }}
            >
              🃏 Joker (+50% bij fout)
            </button>
          )}
          {usedJoker && jokers > 0 && (
            <div
              className="card center"
              style={{
                background: 'rgba(251, 191, 36, 0.2)',
                border: '1px solid #fbbf24',
                padding: 10,
                marginBottom: 8,
              }}
            >
              <p style={{ color: '#fbbf24', fontWeight: 700, fontSize: '0.9rem' }}>🃏 Joker actief!</p>
            </div>
          )}
          <button
            type="button"
            className="btn btn-success"
            onClick={() => submitAnswer(false)}
            disabled={question.question_type === 'estimate' ? !estimateValue : selected === null}
            style={{ padding: '14px 24px' }}
          >
            Antwoord bevestigen
          </button>
        </>
      )}

      {answered && (
        <div className="card center" style={{ padding: 16 }}>
          {syncError && <div className="alert">{syncError}</div>}
          <p style={{ fontSize: '1.1rem', fontWeight: 800 }}>
            {isCorrectLast ? '🎉 Goed!' : '❌ Helaas!'}
          </p>
          {lastUsedJoker && (
            <p style={{ color: '#fbbf24', fontWeight: 700, marginTop: 6, fontSize: '0.9rem' }}>
              🃏 Joker ingezet — +50% punten!
            </p>
          )}
          {isCorrectLast && lastPoints > 0 && (
            <p style={{ color: '#fbbf24', fontWeight: 700, marginTop: 6 }}>
              +{lastPoints} punten
              {lastSpeedBonus > 0 && (
                <span style={{ color: '#34d399', marginLeft: 6 }}>⚡ +{lastSpeedBonus}% snelheid</span>
              )}
            </p>
          )}
          {question.question_type === 'estimate' && (
            <p style={{ color: '#34d399', marginTop: 8, fontSize: '0.9rem' }}>
              Juiste antwoord: <strong>{question.correct_value}</strong>
            </p>
          )}
          {question.question_type !== 'estimate' && correctOption && (
            <p style={{ color: '#34d399', marginTop: 8, fontSize: '0.9rem' }}>
              Juiste: <strong>{correctLetter}. {correctOption}</strong>
            </p>
          )}
          {question.explanation && (
            <div
              style={{
                marginTop: 12,
                padding: 12,
                background: 'rgba(168,85,247,0.15)',
                border: '1px solid rgba(168,85,247,0.35)',
                borderRadius: 10,
                textAlign: 'left',
              }}
            >
              <strong style={{ fontSize: '0.9rem' }}>💡 Wist je dit?</strong>
              <p style={{ marginTop: 6, color: '#e9d5ff', fontSize: '0.85rem' }}>{question.explanation}</p>
            </div>
          )}
          <p style={{ color: '#94a3b8', marginTop: 12, fontSize: '0.9rem' }}>
            Score: {score} · Jokers: {jokers}
          </p>
          <p style={{ color: '#fbbf24', marginTop: 10, fontSize: '0.85rem', fontWeight: 700 }}>
            ⏳ Wachten tot de host doordrukt...
          </p>
        </div>
      )}
>>>>>>> origin/main
    </div>
  );
}
