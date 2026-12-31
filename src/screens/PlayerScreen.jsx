import { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabase';
import { playCorrect, playWrong, playStreak, playJoker } from '../sounds';

const STORAGE_KEY = 'puinhoop_player_session';
const MAX_MEMBERS = 4;

const ROUND_LABELS = {
  1: 'Opening',
  2: 'Gevarieerd',
  3: 'Schattingen & Durf',
  4: 'Audio & Specials',
  5: 'Eindsprint',
};

const EMOJIS = ['🦊', '🦁', '🐼', '🐸', '🐙', '🦄', '🦖', '🍕', '🍻', '⚡', '🎯', '👑'];

function normalizeMembers(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((m) => String(m || '').trim())
    .filter(Boolean)
    .slice(0, MAX_MEMBERS);
}

export default function PlayerScreen({ go }) {
  const [step, setStep] = useState('join');
  const [code, setCode] = useState('');
  const [teamName, setTeamName] = useState('');
  const [members, setMembers] = useState(['']);
  const [emoji, setEmoji] = useState('🦊');
  const [session, setSession] = useState(null);
  const [team, setTeam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [selectedOption, setSelectedOption] = useState(null);
  const [openAnswer, setOpenAnswer] = useState('');
  const [submittedAnswer, setSubmittedAnswer] = useState(null);
  const [revealResult, setRevealResult] = useState(false);
  const [progress, setProgress] = useState({ answered: 0, total: 0 });
  const [lastRevealedAnswer, setLastRevealedAnswer] = useState(null);
  const [useJoker, setUseJoker] = useState(false);
  const [removedOptions, setRemovedOptions] = useState([]);
  const [fiftyFiftyUsedThisQ, setFiftyFiftyUsedThisQ] = useState(false);
  const [error, setError] = useState('');
  const [syncError, setSyncError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const questionStartRef = useRef(Date.now());
  const lastQuestionIdRef = useRef(null);
  const playedRevealForQuestionRef = useRef(null);

  const updateMember = (index, value) => {
    setMembers((prev) => prev.map((m, i) => (i === index ? value : m)));
  };

  const addMember = () => {
    setMembers((prev) => (prev.length >= MAX_MEMBERS ? prev : [...prev, '']));
  };

  const removeMember = (index) => {
    setMembers((prev) => {
      if (prev.length <= 1) return [''];
      return prev.filter((_, i) => i !== index);
    });
  };

  const applySessionState = (sess, qsList) => {
    setSession(sess);
    const status = sess.status;
    const nextIndex = sess.current_question_index ?? -1;

    if (status === 'finished') {
      setRevealResult(true);
      setStep('finished');
      return;
    }

    if (status === 'paused' || status === 'round_end' || status === 'intermission') {
      setRevealResult(true);
      setStep('round_end');
      return;
    }

    if (status === 'playing') {
      setStep('playing');
    } else {
      setStep('lobby');
    }

    setCurrentIndex((prevIndex) => {
      if (prevIndex !== nextIndex) {
        setSubmittedAnswer((prevAns) => {
          if (prevAns) setLastRevealedAnswer(prevAns);
          return null;
        });
        setRevealResult(false);
        setProgress({ answered: 0, total: 0 });
        setSelectedOption(null);
        setOpenAnswer('');
        setUseJoker(false);
        setRemovedOptions([]);
        setFiftyFiftyUsedThisQ(false);
        setSyncError('');
        questionStartRef.current = Date.now();
      }
      return nextIndex;
    });

    if (Array.isArray(qsList)) {
      setQuestions(qsList);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const saved = JSON.parse(raw);
        if (!saved?.sessionId || !saved?.teamId) return;

        const { data: sess } = await supabase.from('sessions').select('*').eq('id', saved.sessionId).single();
        const { data: tm } = await supabase.from('teams').select('*').eq('id', saved.teamId).single();
        if (!active || !sess || !tm) return;

        const { data: qs } = await supabase.from('questions').select('*').eq('quiz_id', sess.quiz_id).order('position');

        setTeam(tm);
        setCode(sess.code || '');
        setTeamName(tm.name || '');
        setEmoji(tm.emoji || '🦊');
        const loadedMembers = normalizeMembers(tm.members);
        setMembers(loadedMembers.length > 0 ? loadedMembers : ['']);
        applySessionState(sess, qs || []);
      } catch {
        // Negeer corrupte sessionStorage
      }
    })();
    return () => { active = false; };
  }, []);

  const currentQuestion =
    currentIndex >= 0 && currentIndex < questions.length ? questions[currentIndex] : null;

  useEffect(() => {
    if (!session?.id || !team?.id || step === 'join') return;
    let cancelled = false;

    const poll = async () => {
      const { data: sess } = await supabase.from('sessions').select('*').eq('id', session.id).single();
      const { data: tm } = await supabase.from('teams').select('*').eq('id', team.id).single();
      if (cancelled) return;
      if (tm) setTeam((prev) => ({ ...prev, ...tm }));
      if (sess) applySessionState(sess);

      const activeQuestionId = currentQuestion?.id;
      if (sess?.status === 'playing' && activeQuestionId) {
        const [{ data: teamRows }, { data: ansRows }, { data: myAns }] = await Promise.all([
          supabase.from('teams').select('id').eq('session_id', session.id),
          supabase.from('answers').select('team_id').eq('session_id', session.id).eq('question_id', activeQuestionId),
          supabase
            .from('answers')
            .select('*')
            .eq('session_id', session.id)
            .eq('team_id', team.id)
            .eq('question_id', activeQuestionId)
            .maybeSingle(),
        ]);
        if (cancelled) return;
        const total = teamRows?.length || 0;
        const answered = ansRows?.length || 0;
        setProgress({ answered, total });
        if (myAns) {
          setSubmittedAnswer(myAns);
          setLastRevealedAnswer(myAns);
        }
        if (total > 0 && answered >= total) {
          setRevealResult(true);
        }
      }
    };

    poll();
    const interval = setInterval(poll, 1500);
    return () => { cancelled = true; clearInterval(interval); };
  }, [session?.id, team?.id, step, currentQuestion?.id]);

  useEffect(() => {
    if (currentQuestion?.id && currentQuestion.id !== lastQuestionIdRef.current) {
      lastQuestionIdRef.current = currentQuestion.id;
      questionStartRef.current = Date.now();
    }
  }, [currentQuestion?.id]);

  useEffect(() => {
    if (!revealResult || !submittedAnswer || !currentQuestion?.id) return;
    if (submittedAnswer.review_status === 'pending') return;
    if (playedRevealForQuestionRef.current === currentQuestion.id) return;
    playedRevealForQuestionRef.current = currentQuestion.id;

    if (submittedAnswer.is_correct && submittedAnswer.points_earned > 0) {
      if (submittedAnswer.speed_bonus_pct >= 35) playStreak();
      else playCorrect();
    } else if (submittedAnswer.points_earned > 0) {
      playJoker();
    } else {
      playWrong();
    }
  }, [revealResult, submittedAnswer, currentQuestion?.id]);

  const joinGame = async (e) => {
    e.preventDefault();
    setError('');
    const cleanCode = code.trim();
    const cleanName = teamName.trim();
    const cleanMembers = normalizeMembers(members);

    if (cleanCode.length !== 6) {
      setError('Vul de 6-cijferige code in.');
      return;
    }
    if (!cleanName) {
      setError('Kies een teamnaam.');
      return;
    }
    if (cleanMembers.length === 0) {
      setError('Vul minimaal 1 naam in (maximaal 4 per team).');
      return;
    }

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

    const { data: qs } = await supabase.from('questions').select('*').eq('quiz_id', sess.quiz_id).order('position');

    const basePayload = {
      session_id: sess.id,
      name: cleanName,
      emoji,
      score: 0,
      streak: 0,
      jokers: 1,
      fifty_fifty: 1,
    };

    let { data: newTeam, error: teamErr } = await supabase
      .from('teams')
      .insert({ ...basePayload, members: cleanMembers })
      .select()
      .single();

    if (teamErr && /(members|fifty_fifty)/i.test(teamErr.message || '')) {
      const fallback = { ...basePayload };
      if (/fifty_fifty/i.test(teamErr.message || '')) delete fallback.fifty_fifty;
      const retry = await supabase.from('teams').insert(fallback).select().single();
      newTeam = retry.data;
      teamErr = retry.error;
    }

    if (teamErr || !newTeam) {
      setError(teamErr?.message || 'Kon team niet aanmaken.');
      return;
    }

    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ sessionId: sess.id, teamId: newTeam.id }));
    setTeam({
      ...newTeam,
      members: normalizeMembers(newTeam.members).length > 0 ? normalizeMembers(newTeam.members) : cleanMembers,
      fifty_fifty: newTeam.fifty_fifty ?? 1,
    });
    applySessionState(sess, qs || []);
  };

  const activateFiftyFifty = async () => {
    if (!currentQuestion || !team || submittedAnswer || fiftyFiftyUsedThisQ) return;
    if ((team.fifty_fifty ?? 0) <= 0) return;
    if (currentQuestion.question_type !== 'multiple_choice' || !Array.isArray(currentQuestion.options) || currentQuestion.options.length < 4) return;

    const wrongIndices = currentQuestion.options
      .map((_, i) => i)
      .filter((i) => i !== (currentQuestion.correct_index ?? 0));

    // Kies 2 willekeurige foute antwoorden om weg te strepen
    const shuffled = [...wrongIndices].sort(() => Math.random() - 0.5);
    const toRemove = shuffled.slice(0, 2);

    setRemovedOptions(toRemove);
    setFiftyFiftyUsedThisQ(true);

    const nextCount = Math.max(0, (team.fifty_fifty ?? 1) - 1);
    setTeam((prev) => ({ ...prev, fifty_fifty: nextCount }));

    await supabase
      .from('teams')
      .update({ fifty_fifty: nextCount })
      .eq('id', team.id);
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
    let reviewStatus = 'auto';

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
      const trimmed = openAnswer.trim();
      if (!trimmed) {
        setSyncError('Typ een antwoord in.');
        setSubmitting(false);
        return;
      }
      answerValue = trimmed;
      reviewStatus = 'pending';
      isCorrect = false;
    } else {
      answerIndex = choiceIndex ?? selectedOption ?? 0;
      isCorrect = answerIndex === (currentQuestion.correct_index ?? 0);
    }

    const speedBonusPct =
      isCorrect && session.speed_bonus
        ? Math.max(0, Math.min(50, Math.round(((limitMs - responseMs) / limitMs) * 50)))
        : 0;

    const nextStreak = isCorrect ? (team.streak || 0) + 1 : 0;
    const streakBonus = isCorrect && nextStreak > 0 && nextStreak % 3 === 0 ? Math.round(basePoints * 0.5) : 0;

    let pointsEarned = isCorrect
      ? Math.round(basePoints * (1 + speedBonusPct / 100)) + streakBonus
      : 0;

    const jokerActive = useJoker && (team.jokers || 0) > 0;
    if (reviewStatus !== 'pending') {
      if (jokerActive && !isCorrect) {
        pointsEarned = Math.round(basePoints * 0.5);
      } else if (jokerActive && isCorrect) {
        pointsEarned = Math.round(pointsEarned * 1.5);
      }
    }

    const answerPayload = {
      session_id: session.id,
      team_id: team.id,
      question_id: currentQuestion.id,
      answer_index: answerIndex,
      answer_value: answerValue,
      is_correct: isCorrect,
      review_status: reviewStatus,
      points_earned: pointsEarned,
      speed_bonus_pct: speedBonusPct,
      response_ms: responseMs,
    };

    let { data: savedAns, error: ansErr } = await supabase
      .from('answers')
      .insert(answerPayload)
      .select()
      .single();

    if (ansErr && /review_status/i.test(ansErr.message || '')) {
      const fallbackPayload = { ...answerPayload };
      delete fallbackPayload.review_status;
      const retry = await supabase.from('answers').insert(fallbackPayload).select().single();
      savedAns = retry.data;
      ansErr = retry.error;
    }

    if (ansErr) {
      setSyncError('Antwoord kon niet worden opgeslagen: ' + ansErr.message);
      setSubmitting(false);
      return;
    }

    if (reviewStatus !== 'pending') {
      const updatedScore = (team.score || 0) + pointsEarned;
      const updatedJokers = jokerActive ? Math.max(0, (team.jokers || 0) - 1) : (team.jokers || 0);
      const { data: updatedTeam } = await supabase
        .from('teams')
        .update({ score: updatedScore, streak: nextStreak, jokers: updatedJokers })
        .eq('id', team.id)
        .select()
        .single();
      if (updatedTeam) setTeam((prev) => ({ ...prev, ...updatedTeam }));
    } else if (jokerActive) {
      const updatedJokers = Math.max(0, (team.jokers || 0) - 1);
      const { data: updatedTeam } = await supabase
        .from('teams')
        .update({ jokers: updatedJokers })
        .eq('id', team.id)
        .select()
        .single();
      if (updatedTeam) setTeam((prev) => ({ ...prev, ...updatedTeam }));
    }

    const finalAns = savedAns || answerPayload;
    setSubmittedAnswer(finalAns);
    setLastRevealedAnswer(finalAns);

    const [{ data: teamRows }, { data: ansRows }] = await Promise.all([
      supabase.from('teams').select('id').eq('session_id', session.id),
      supabase.from('answers').select('team_id').eq('session_id', session.id).eq('question_id', currentQuestion.id),
    ]);
    const total = teamRows?.length || 0;
    const answered = ansRows?.length || 0;
    setProgress({ answered, total });
    setRevealResult(total > 0 && answered >= total);
    setSubmitting(false);
  };

  const activeMembers = normalizeMembers(team?.members);

  if (step === 'join') {
    return (
      <div>
        <button type="button" className="btn btn-ghost" onClick={() => go('home')}>← Terug</button>
        <div className="title" style={{ fontSize: '1.8rem' }}>Speel mee</div>
        <form className="card" onSubmit={joinGame}>
          <label style={{ display: 'block', marginBottom: 6, color: '#94a3b8' }}>Quizcode (6 cijfers)</label>
          <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="123456" inputMode="numeric" />

          <label style={{ display: 'block', marginBottom: 6, color: '#94a3b8' }}>Teamnaam</label>
          <input value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="De Puinruimers" />

          <label style={{ display: 'block', marginBottom: 6, color: '#94a3b8' }}>
            Teamleden (max. {MAX_MEMBERS} per team)
          </label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
            {members.map((member, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input value={member} onChange={(e) => updateMember(idx, e.target.value)} placeholder={`Speler ${idx + 1}`} style={{ marginBottom: 0, flex: 1 }} />
                {members.length > 1 && (
                  <button type="button" className="btn btn-ghost" style={{ width: 'auto', padding: '8px 12px', marginBottom: 0 }} onClick={() => removeMember(idx)}>
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>

          {members.length < MAX_MEMBERS && (
            <button type="button" className="btn btn-ghost" style={{ marginBottom: 14 }} onClick={addMember}>
              + Speler toevoegen ({members.length}/{MAX_MEMBERS})
            </button>
          )}

          <label style={{ display: 'block', marginBottom: 8, color: '#94a3b8' }}>Kies een emoji</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {EMOJIS.map((em) => (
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
      </div>
    );
  }

  if (step === 'lobby') {
    return (
      <div className="center">
        <div className="title" style={{ fontSize: '1.8rem' }}>Lobby</div>
        <div className="card">
          <p style={{ fontSize: '1.3rem', fontWeight: 700 }}>{team?.emoji} {team?.name}</p>
          {activeMembers.length > 0 && (
            <p style={{ color: '#cbd5e1', marginTop: 6, fontSize: '0.95rem' }}>Teamleden: {activeMembers.join(', ')}</p>
          )}
          <p style={{ color: '#94a3b8', marginTop: 8 }}>Wachten tot de host de quiz start...</p>
        </div>
      </div>
    );
  }

  if (step === 'round_end') {
    return (
      <div style={{ minHeight: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center', color: '#f8fafc' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 900, margin: '0 0 10px 0', color: '#ffffff' }}>☕ Even pauze</h2>
        <p style={{ color: '#e2e8f0', fontSize: '1.1rem', margin: 0 }}>De ronde is voorbij. Wacht tot de host de volgende ronde start.</p>
        {lastRevealedAnswer && (
          <div className="card" style={{ marginTop: 20, maxWidth: 420, width: '100%' }}>
            <p style={{ fontSize: '0.9rem', color: '#94a3b8', marginBottom: 6 }}>Laatste ingevulde antwoord</p>
            <p style={{ fontWeight: 800, color: lastRevealedAnswer.review_status === 'pending' ? '#fbbf24' : lastRevealedAnswer.is_correct ? '#34d399' : '#f87171' }}>
              {lastRevealedAnswer.review_status === 'pending'
                ? '⏳ Nog in beoordeling'
                : lastRevealedAnswer.is_correct
                  ? `✅ Goed! (+${lastRevealedAnswer.points_earned} pt)`
                  : '❌ Helaas!'}
            </p>
          </div>
        )}
      </div>
    );
  }

  if (step === 'finished') {
    return (
      <div className="center">
        <div className="title" style={{ fontSize: '1.8rem' }}>Einde quiz!</div>
        <div className="card">
          <p style={{ fontSize: '1.4rem', fontWeight: 800 }}>{team?.emoji} {team?.name}</p>
          {activeMembers.length > 0 && (
            <p style={{ color: '#cbd5e1', marginTop: 4, fontSize: '0.95rem' }}>{activeMembers.join(', ')}</p>
          )}
          <p style={{ fontSize: '2rem', color: '#fbbf24', fontWeight: 900, marginTop: 8 }}>{team?.score ?? 0} punten</p>
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: 16 }}
            onClick={() => { sessionStorage.removeItem(STORAGE_KEY); go('home'); }}
          >
            Terug naar start
          </button>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return <div className="card center"><p>Wachten op de volgende vraag...</p></div>;
  }

  const canUseFiftyFifty =
    !submittedAnswer &&
    !fiftyFiftyUsedThisQ &&
    (team?.fifty_fifty ?? 0) > 0 &&
    currentQuestion.question_type === 'multiple_choice' &&
    Array.isArray(currentQuestion.options) &&
    currentQuestion.options.length >= 4;

  return (
    <div>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12 }}>
        <div>
          <strong>{team?.emoji} {team?.name}</strong>
          {activeMembers.length > 0 && (
            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{activeMembers.join(', ')}</div>
          )}
        </div>
        <span style={{ color: revealResult ? '#fbbf24' : '#94a3b8', fontWeight: 800, fontSize: '0.95rem' }}>
          {revealResult ? `${team?.score ?? 0} pt` : 'Score verborgen'}
        </span>
      </div>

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

        <div className="question">{currentQuestion.question_text}</div>

        {!submittedAnswer && ((team?.jokers || 0) > 0 || canUseFiftyFifty) && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            {(team?.jokers || 0) > 0 && (
              <button
                type="button"
                className={useJoker ? 'btn btn-warning' : 'btn btn-ghost'}
                onClick={() => setUseJoker((prev) => !prev)}
                style={{ flex: 1, minWidth: 160, marginBottom: 0 }}
              >
                {useJoker ? '🃏 Joker AAN (+50% vangnet)' : `🃏 Joker (${team.jokers} over)`}
              </button>
            )}
            {canUseFiftyFifty && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={activateFiftyFifty}
                style={{ flex: 1, minWidth: 160, marginBottom: 0 }}
              >
                ✂️ 50/50 (2 foute weg)
              </button>
            )}
          </div>
        )}

        {submittedAnswer ? (
          submittedAnswer.review_status === 'pending' ? (
            <div className="center" style={{ padding: 18 }}>
              <p style={{ fontSize: '1.2rem', fontWeight: 800, color: '#fbbf24' }}>
                🎧 Antwoord ontvangen — wacht op goedkeuring
              </p>
              <p style={{ color: '#cbd5e1', fontSize: '0.95rem', marginTop: 8 }}>
                Jouw antwoord: <strong>{submittedAnswer.answer_value}</strong>
              </p>
            </div>
          ) : revealResult ? (
            <div className="center" style={{ padding: 14 }}>
              <p style={{ fontSize: '1.25rem', fontWeight: 800, color: submittedAnswer.is_correct ? '#34d399' : '#f87171' }}>
                {submittedAnswer.is_correct ? '✅ Goed!' : '❌ Helaas!'}
              </p>
              <p style={{ color: '#fbbf24', marginTop: 6, fontWeight: 700 }}>
                +{submittedAnswer.points_earned} punten
              </p>
            </div>
          ) : (
            <div className="center" style={{ padding: 18 }}>
              <p style={{ fontSize: '1.2rem', fontWeight: 800, color: '#fbbf24' }}>🔒 Antwoord ontvangen!</p>
              <p style={{ color: '#cbd5e1', fontSize: '0.95rem', marginTop: 8 }}>
                Wachten tot de rest heeft gedrukt{progress.total > 0 ? ` (${progress.answered}/${progress.total})` : ''}...
              </p>
            </div>
          )
        ) : currentQuestion.question_type === 'estimate' || currentQuestion.question_type === 'open' ? (
          <div>
            <input
              type={currentQuestion.question_type === 'estimate' ? 'number' : 'text'}
              value={openAnswer}
              onChange={(e) => setOpenAnswer(e.target.value)}
              placeholder={currentQuestion.question_type === 'estimate' ? 'Vul een getal in' : 'Typ het nummer of de artiest'}
            />
            <button type="button" className="btn btn-success" disabled={submitting} onClick={() => submitAnswer(null)}>
              {submitting ? 'Versturen...' : 'Verstuur antwoord'}
            </button>
          </div>
        ) : (
          <div>
            {(currentQuestion.options || []).map((opt, i) => {
              const isRemoved = removedOptions.includes(i);
              return (
                <button
                  key={i}
                  type="button"
                  className={selectedOption === i ? 'btn btn-primary option' : 'btn btn-ghost option'}
                  disabled={submitting || isRemoved}
                  style={isRemoved ? { opacity: 0.25, textDecoration: 'line-through', cursor: 'not-allowed' } : undefined}
                  onClick={() => { setSelectedOption(i); submitAnswer(i); }}
                >
                  <strong>{String.fromCharCode(65 + i)}.</strong> {opt}
                </button>
              );
            })}
          </div>
        )}

        {syncError && <p style={{ color: '#f87171', marginTop: 10 }}>{syncError}</p>}
      </div>
    </div>
  );
}