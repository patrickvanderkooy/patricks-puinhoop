import { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabase';
import { playStart, playWin, playJoin, playAllDone, playPerfect, playApplause, playDrumroll } from '../sounds';

const ROUND_LABELS = {
  1: 'Familieronde',
  2: 'Natuur NL',
  3: 'Puinhoop-Schattingen',
  4: 'Muziek',
  5: "BN'ers",
};

function shuffleWithCorrectIndex(options = [], correctIndex = 0) {
  const indexed = options.map((opt, idx) => ({ opt, idx }));
  for (let i = indexed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
  }
  const newCorrectIndex = indexed.findIndex(item => item.idx === correctIndex);
  return {
    options: indexed.map(item => item.opt),
    correct_index: newCorrectIndex >= 0 ? newCorrectIndex : 0,
  };
}

function shuffleArray(arr = []) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function AdminScreen({ go }) {
  const [mode, setMode] = useState('menu');

  if (mode === 'menu') {
    return (
      <div>
        <button type="button" className="btn btn-ghost" onClick={() => go('home')}>← Terug</button>
        <div className="title" style={{ fontSize: '1.8rem' }}>Beheerder</div>
        <div className="card">
          <h2>🎬 Host een quiz</h2>
          <p style={{ color: '#94a3b8', marginBottom: 16 }}>Kies een quiz en start een sessie</p>
          <button type="button" className="btn btn-primary" onClick={() => setMode('host')}>Host een quiz</button>
        </div>
        <div className="card">
          <h2>✏️ Quizzen beheren</h2>
          <p style={{ color: '#94a3b8', marginBottom: 16 }}>Vragen aanpassen, antwoorden, foto&apos;s, muziek</p>
          <button type="button" className="btn btn-warning" onClick={() => setMode('manage')}>Quizzen beheren</button>
        </div>
        <div className="card">
          <h2>➕ Nieuwe quiz maken</h2>
          <p style={{ color: '#94a3b8', marginBottom: 16 }}>Nieuwe quiz bouwen</p>
          <button type="button" className="btn btn-success" onClick={() => setMode('create')}>Quiz maken</button>
        </div>
      </div>
    );
  }

  if (mode === 'host') return <HostChooseQuiz onBack={() => setMode('menu')} />;
  if (mode === 'create') return <CreateQuizScreen onBack={() => setMode('menu')} />;
  if (mode === 'manage') return <ManageQuizList onBack={() => setMode('menu')} />;
}

function ManageQuizList({ onBack }) {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedQuiz, setSelectedQuiz] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase.from('quizzes').select('*').order('created_at', { ascending: false });
      if (active) {
        setQuizzes(data || []);
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  if (selectedQuiz) return <EditQuizScreen quiz={selectedQuiz} onBack={() => setSelectedQuiz(null)} />;

  return (
    <div>
      <button type="button" className="btn btn-ghost" onClick={onBack}>← Terug</button>
      <div className="title" style={{ fontSize: '1.8rem' }}>Quizzen beheren</div>
      {loading ? (
        <div className="card center">Laden...</div>
      ) : quizzes.length === 0 ? (
        <div className="card center">Nog geen quizzen.</div>
      ) : (
        quizzes.map(q => (
          <div key={q.id} className="card" onClick={() => setSelectedQuiz(q)}>
            <h3>{q.title}</h3>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>{q.description || 'Geen beschrijving'}</p>
            <button
              type="button"
              className="btn btn-primary"
              style={{ marginTop: 12 }}
              onClick={(e) => { e.stopPropagation(); setSelectedQuiz(q); }}
            >
              ✏️ Vragen aanpassen
            </button>
          </div>
        ))
      )}
    </div>
  );
}

function EditQuizScreen({ quiz, onBack }) {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [jumpTo, setJumpTo] = useState('');
  const questionRefs = useRef({});

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from('questions').select('*').eq('quiz_id', quiz.id).order('position');
    setQuestions(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [quiz.id]);

  if (editing) {
    return (
      <EditQuestionScreen
        question={editing}
        quizId={quiz.id}
        onDone={() => { setEditing(null); load(); }}
        onCancel={() => setEditing(null)}
      />
    );
  }

  const deleteQuestion = async (q) => {
    if (!confirm('Vraag verwijderen?')) return;
    const { error } = await supabase.from('questions').delete().eq('id', q.id);
    if (error) { alert('Fout bij verwijderen: ' + error.message); return; }
    load();
  };

  const jumpToQuestion = () => {
    const num = parseInt(jumpTo, 10);
    if (Number.isNaN(num) || num < 1 || num > questions.length) {
      alert(`Vul een nummer tussen 1 en ${questions.length} in`);
      return;
    }
    const q = questions[num - 1];
    const el = questionRefs.current[q.id];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.style.transition = 'box-shadow 0.3s ease';
      el.style.boxShadow = '0 0 0 3px #fbbf24, 0 10px 30px rgba(251, 191, 36, 0.5)';
      setTimeout(() => { el.style.boxShadow = ''; }, 2000);
    }
  };

  return (
    <div>
      <button type="button" className="btn btn-ghost" onClick={onBack}>← Terug</button>
      <div className="title" style={{ fontSize: '1.8rem' }}>{quiz.title}</div>

      {questions.length > 0 && (
        <div
          className="card"
          style={{
            background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.25), rgba(59, 130, 246, 0.2))',
            border: '1px solid rgba(168, 85, 247, 0.5)',
            padding: 14,
            marginBottom: 14,
          }}
        >
          <h3 style={{ fontSize: '0.95rem', marginBottom: 10 }}>🔍 Snel naar vraag</h3>
          <div className="row" style={{ marginBottom: 0 }}>
            <input
              type="number"
              min="1"
              max={questions.length}
              placeholder={`1 - ${questions.length}`}
              value={jumpTo}
              onChange={e => setJumpTo(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') jumpToQuestion(); }}
              style={{ flex: 1, marginBottom: 0, fontSize: '1.1rem', fontWeight: 700, textAlign: 'center' }}
            />
            <button
              type="button"
              className="btn btn-primary"
              onClick={jumpToQuestion}
              style={{ width: 'auto', padding: '12px 20px', marginBottom: 0, fontSize: '0.95rem' }}
            >
              ➡️ Ga
            </button>
          </div>
          <p style={{ fontSize: '0.75rem', color: '#cbd5e1', marginTop: 8, marginBottom: 0 }}>
            💡 Typ een nummer en druk Enter
          </p>
        </div>
      )}

      {loading ? (
        <div className="card center">Laden...</div>
      ) : questions.length === 0 ? (
        <div className="card center">Geen vragen.</div>
      ) : (
        questions.map((q, i) => (
          <div key={q.id} ref={el => { questionRefs.current[q.id] = el; }} className="card" style={{ transition: 'box-shadow 0.3s ease' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div style={{ flex: 1 }}>
                <h3 style={{ marginBottom: 4 }}>
                  {q.round_name ? `[${q.round_name}] ` : q.round_number ? `[R${q.round_number}] ` : ''}#{i + 1}
                </h3>
                <p style={{ fontSize: '0.9rem', marginBottom: 6 }}>{q.question_text}</p>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                  {q.points} pts · {q.time_limit_sec}s · {q.question_type}
<<<<<<< HEAD
                  {q.question_type === 'estimate' && ` (±${q.tolerance_pct ?? 10}%)`}
=======
>>>>>>> origin/main
                  {q.image_url && ' · 📸'}
                  {q.explanation_image_url && ' · 🖼️💡'}
                  {q.audio_url && ' · 🎵'}
                  {q.explanation && ' · 💡'}
                  {q.spotify_track_id && ' · 🎧'}
                  {q.image_zoom > 0 && ` · 🔍${q.image_zoom}%`}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: 'auto', padding: '8px 12px', marginBottom: 0 }}
                  onClick={() => setEditing(q)}
                >
                  ✏️
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ width: 'auto', padding: '8px 12px', marginBottom: 0 }}
                  onClick={() => deleteQuestion(q)}
                >
                  🗑️
                </button>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function EditQuestionScreen({ question, onDone, onCancel }) {
  const [qText, setQText] = useState(question.question_text || '');
  const [qType, setQType] = useState(question.question_type || 'multiple_choice');
  const [roundNumber, setRoundNumber] = useState(question.round_number || 1);
  const [opts, setOpts] = useState(question.options && question.options.length === 4 ? question.options : ['', '', '', '']);
  const [correct, setCorrect] = useState(question.correct_index || 0);
  const [correctOpen, setCorrectOpen] = useState(question.correct_answer || '');
  const [correctValue, setCorrectValue] = useState(question.correct_value ?? '');
  const [tolerancePct, setTolerancePct] = useState(question.tolerance_pct ?? 10);
  const [points, setPoints] = useState(question.points || 100);
  const [time, setTime] = useState(question.time_limit_sec || 20);
  const [explanation, setExplanation] = useState(question.explanation || '');
  const [explanationImageUrl, setExplanationImageUrl] = useState(question.explanation_image_url || '');
  const [explanationImageFile, setExplanationImageFile] = useState(null);
  const [imageUrl, setImageUrl] = useState(question.image_url || '');
  const [imageZoom, setImageZoom] = useState(question.image_zoom || 0);
  const [imageOffsetX, setImageOffsetX] = useState(question.image_offset_x || 0);
  const [imageOffsetY, setImageOffsetY] = useState(question.image_offset_y || 0);
  const [audioUrl, setAudioUrl] = useState(question.audio_url || '');
  const [spotifyUrl, setSpotifyUrl] = useState(
    question.spotify_track_id ? `https://open.spotify.com/track/${question.spotify_track_id}` : ''
  );
  const [imageFile, setImageFile] = useState(null);
  const [audioFile, setAudioFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showTest, setShowTest] = useState(false);

  const [previewImg, setPreviewImg] = useState(imageUrl);
  const [previewExplanationImg, setPreviewExplanationImg] = useState(explanationImageUrl);
  const [previewAud, setPreviewAud] = useState(audioUrl);

  useEffect(() => {
    if (!imageFile) { setPreviewImg(imageUrl); return; }
    const url = URL.createObjectURL(imageFile);
    setPreviewImg(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile, imageUrl]);

  useEffect(() => {
    if (!explanationImageFile) { setPreviewExplanationImg(explanationImageUrl); return; }
    const url = URL.createObjectURL(explanationImageFile);
    setPreviewExplanationImg(url);
    return () => URL.revokeObjectURL(url);
  }, [explanationImageFile, explanationImageUrl]);

  useEffect(() => {
    if (!audioFile) { setPreviewAud(audioUrl); return; }
    const url = URL.createObjectURL(audioFile);
    setPreviewAud(url);
    return () => URL.revokeObjectURL(url);
  }, [audioFile, audioUrl]);

  const uploadFile = async (file, bucket) => {
    const ext = file.name.split('.').pop() || 'bin';
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 11)}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(fileName, file);
    if (error) throw error;
    return supabase.storage.from(bucket).getPublicUrl(fileName).data.publicUrl;
  };

  const extractSpotifyId = (url) => {
    if (!url) return null;
    const m = url.match(/track\/([a-zA-Z0-9]+)/);
    return m ? m[1] : url.trim();
  };

  const save = async () => {
    if (!qText.trim()) { alert('Vul een vraag in'); return; }
    setSaving(true);
    try {
      let newImageUrl = imageUrl;
      let newAudioUrl = audioUrl;
      let newExplanationImageUrl = explanationImageUrl;

      if (imageFile) newImageUrl = await uploadFile(imageFile, 'quiz-images');
      if (explanationImageFile) newExplanationImageUrl = await uploadFile(explanationImageFile, 'quiz-images');
      if (audioFile) newAudioUrl = await uploadFile(audioFile, 'quiz-audio');

      const parsedEstimate = parseFloat(String(correctValue).replace(',', '.'));

      const updates = {
        question_text: qText.trim(),
        question_type: qType,
<<<<<<< HEAD
        round_number: roundNumber,
        round_name: ROUND_LABELS[roundNumber] || null,
=======
>>>>>>> origin/main
        points,
        time_limit_sec: time,
        explanation: explanation.trim() || null,
        explanation_image_url: newExplanationImageUrl || null,
        image_url: newImageUrl || null,
        audio_url: newAudioUrl || null,
        spotify_track_id: extractSpotifyId(spotifyUrl),
        correct_value: qType === 'estimate' && !Number.isNaN(parsedEstimate) ? parsedEstimate : null,
        tolerance_pct: qType === 'estimate' ? tolerancePct : null,
        image_zoom: imageZoom,
        image_offset_x: imageOffsetX,
        image_offset_y: imageOffsetY,
      };

      if (qType === 'multiple_choice') {
        updates.options = opts.map(o => o.trim());
        updates.correct_index = correct;
        updates.correct_answer = null;
      } else if (qType === 'true_false') {
        updates.options = ['Waar', 'Niet waar'];
        updates.correct_index = correct;
        updates.correct_answer = null;
      } else if (qType === 'estimate') {
        updates.options = [];
        updates.correct_index = 0;
        updates.correct_answer = null;
      } else {
        updates.options = [];
        updates.correct_index = 0;
        updates.correct_answer = correctOpen.trim();
      }

      const { error } = await supabase.from('questions').update(updates).eq('id', question.id);
      if (error) throw error;
      onDone();
    } catch (err) {
      alert('Fout bij opslaan: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (showTest) {
    return (
      <div>
        <button type="button" className="btn btn-ghost" onClick={() => setShowTest(false)}>← Terug naar editor</button>
        <div className="title" style={{ fontSize: '1.6rem' }}>🧪 Test-modus</div>
        <div className="card" style={{ background: 'rgba(251, 191, 36, 0.15)', border: '1px solid rgba(251, 191, 36, 0.4)', padding: 12, marginBottom: 14 }}>
          <p style={{ fontSize: '0.85rem', color: '#fbbf24', fontWeight: 700, marginBottom: 4 }}>🧪 TEST-MODUS</p>
          <p style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>Zo ziet de vraag eruit. Test het geluid, de foto en de antwoorden.</p>
        </div>
        <div className="card" style={{ padding: 16 }}>
          {previewImg && (
            <div style={{ overflow: 'hidden', borderRadius: 10, marginBottom: 12 }}>
              <img
                src={previewImg}
                alt="vraag"
                style={{
                  width: '100%',
                  maxHeight: 250,
                  objectFit: 'contain',
                  transform: `scale(${1 + imageZoom / 100})`,
                  transformOrigin: `${50 + imageOffsetX}% ${50 + imageOffsetY}%`,
                }}
              />
            </div>
          )}
          {previewAud && (
            <div style={{ marginBottom: 12 }}>
              <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: 6 }}>🎵 Audio</p>
              <audio controls src={previewAud} style={{ width: '100%' }} />
            </div>
          )}
          {spotifyUrl && (
            <div style={{ marginBottom: 12 }}>
              <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: 6 }}>🎧 Spotify (test)</p>
              <iframe
                src={`https://open.spotify.com/embed/track/${extractSpotifyId(spotifyUrl)}?utm_source=generator&theme=0`}
                width="100%"
                height="152"
                frameBorder="0"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                style={{ borderRadius: 12 }}
              />
            </div>
          )}
          <div className="question" style={{ fontSize: '1.15rem', marginBottom: 14 }}>{qText || '(Vraagtekst)'}</div>
          {qType === 'multiple_choice' && opts.map((opt, i) => (
            <div
              key={i}
              className="option"
              style={{
                cursor: 'default',
                padding: '12px 14px',
                fontSize: '0.95rem',
                background: i === correct ? 'linear-gradient(180deg, #22c55e, #15803d)' : undefined,
              }}
            >
              <strong>{String.fromCharCode(65 + i)}.</strong> {opt || '(optie)'}{i === correct && ' ✅'}
            </div>
          ))}
          {qType === 'true_false' && (
            <>
              <div className="option" style={{ cursor: 'default', background: correct === 0 ? 'linear-gradient(180deg, #22c55e, #15803d)' : undefined }}>
                <strong>A.</strong> Waar {correct === 0 && '✅'}
              </div>
              <div className="option" style={{ cursor: 'default', background: correct === 1 ? 'linear-gradient(180deg, #22c55e, #15803d)' : undefined }}>
                <strong>B.</strong> Niet waar {correct === 1 && '✅'}
              </div>
            </>
          )}
          {qType === 'estimate' && (
            <div className="center" style={{ padding: 10 }}>
              <p style={{ color: '#94a3b8' }}>Schattingsvraag — juiste antwoord: <strong style={{ color: '#34d399' }}>{correctValue}</strong></p>
              <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Tolerantie: ±{tolerancePct}%</p>
            </div>
          )}
          {qType === 'open' && (
            <div className="center" style={{ padding: 10 }}>
              <p style={{ color: '#94a3b8' }}>Open vraag — juiste antwoord: <strong style={{ color: '#34d399' }}>{correctOpen}</strong></p>
            </div>
          )}
          {(explanation || previewExplanationImg) && (
            <div style={{ marginTop: 12, padding: 12, background: 'rgba(168,85,247,0.15)', border: '1px solid rgba(168,85,247,0.35)', borderRadius: 10 }}>
              <strong style={{ fontSize: '0.9rem' }}>💡 Uitleg</strong>
              {explanation && <p style={{ marginTop: 6, color: '#e9d5ff', fontSize: '0.85rem' }}>{explanation}</p>}
              {previewExplanationImg && (
                <img src={previewExplanationImg} alt="uitleg" style={{ width: '100%', maxHeight: 220, objectFit: 'contain', borderRadius: 8, marginTop: 10 }} />
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <button type="button" className="btn btn-ghost" onClick={onCancel}>← Terug</button>
      <div className="title" style={{ fontSize: '1.6rem' }}>Vraag aanpassen</div>
      <button type="button" className="btn btn-warning" onClick={() => setShowTest(true)} style={{ marginBottom: 14 }}>
        🧪 Test deze vraag
      </button>

      <div className="card">
        <div className="row">
          <div className="grow">
            <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: 6 }}>Vraagtype</label>
            <select value={qType} onChange={e => { setQType(e.target.value); setCorrect(0); }}>
              <option value="multiple_choice">🔘 Meerkeuze</option>
              <option value="true_false">✅ Waar / Niet waar</option>
              <option value="open">📝 Open vraag</option>
              <option value="estimate">🎯 Schatting (getal)</option>
            </select>
          </div>
          <div className="grow">
            <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: 6 }}>Ronde</label>
            <select value={roundNumber} onChange={e => setRoundNumber(+e.target.value)}>
              {Object.entries(ROUND_LABELS).map(([num, label]) => (
                <option key={num} value={num}>Ronde {num} — {label}</option>
              ))}
            </select>
          </div>
        </div>
        <textarea value={qText} onChange={e => setQText(e.target.value)} rows={3} placeholder="Vraagtekst" />

        <div style={{ marginTop: 12 }}>
          <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: 6 }}>📸 Foto (optioneel)</label>
          <input type="file" accept="image/*" onChange={e => setImageFile(e.target.files?.[0] || null)} />
          {previewImg && (
            <div style={{ overflow: 'hidden', borderRadius: 10, marginTop: 10, height: 200 }}>
              <img
                src={previewImg}
                alt="preview"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  transform: `scale(${1 + imageZoom / 100})`,
                  transformOrigin: `${50 + imageOffsetX}% ${50 + imageOffsetY}%`,
                }}
              />
            </div>
          )}
          {imageUrl && (
            <button type="button" className="btn btn-ghost" style={{ marginTop: 8 }} onClick={() => { setImageUrl(''); setImageFile(null); }}>
              Verwijder huidige foto
            </button>
          )}
        </div>

        <div style={{ marginTop: 12 }}>
          <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: 6 }}>🔍 Foto-effect (verknippen)</label>
          <div className="row" style={{ marginBottom: 8 }}>
            <div className="grow">
              <label style={{ fontSize: '0.7rem', color: '#64748b' }}>Zoom %</label>
              <input type="number" value={imageZoom} onChange={e => setImageZoom(+e.target.value)} />
            </div>
            <div className="grow">
              <label style={{ fontSize: '0.7rem', color: '#64748b' }}>Offset X %</label>
              <input type="number" value={imageOffsetX} onChange={e => setImageOffsetX(+e.target.value)} />
            </div>
            <div className="grow">
              <label style={{ fontSize: '0.7rem', color: '#64748b' }}>Offset Y %</label>
              <input type="number" value={imageOffsetY} onChange={e => setImageOffsetY(+e.target.value)} />
            </div>
          </div>
        </div>

        <div style={{ marginTop: 12 }}>
          <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: 6 }}>🎵 Audio (optioneel)</label>
          <input type="file" accept="audio/*" onChange={e => setAudioFile(e.target.files?.[0] || null)} />
          {previewAud && <audio controls src={previewAud} style={{ width: '100%', marginTop: 10 }} />}
          {audioUrl && (
            <button type="button" className="btn btn-ghost" style={{ marginTop: 8 }} onClick={() => { setAudioUrl(''); setAudioFile(null); }}>
              Verwijder huidig geluid
            </button>
          )}
        </div>

        <div style={{ marginTop: 12 }}>
          <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: 6 }}>🎧 Spotify-link (optioneel)</label>
          <input placeholder="https://open.spotify.com/track/..." value={spotifyUrl} onChange={e => setSpotifyUrl(e.target.value)} />
        </div>
      </div>

      <div className="card">
        {qType === 'multiple_choice' && (
          <>
            <h3>Opties</h3>
            {opts.map((o, i) => (
              <div key={i} className="row" style={{ marginBottom: 8 }}>
                <span style={{ fontWeight: 700, minWidth: 24, color: '#fbbf24' }}>{String.fromCharCode(65 + i)}.</span>
                <input className="grow" value={o} onChange={e => { const c = [...opts]; c[i] = e.target.value; setOpts(c); }} />
                <button
                  type="button"
                  className={correct === i ? 'btn btn-success' : 'btn btn-ghost'}
                  style={{ width: 'auto', padding: '12px 16px', marginBottom: 0 }}
                  onClick={() => setCorrect(i)}
                >
                  {correct === i ? '✓' : String.fromCharCode(65 + i)}
                </button>
              </div>
            ))}
          </>
        )}
        {qType === 'true_false' && (
          <div className="row">
            <button type="button" className={correct === 0 ? 'btn btn-success grow' : 'btn btn-ghost grow'} onClick={() => setCorrect(0)}>Waar</button>
            <button type="button" className={correct === 1 ? 'btn btn-success grow' : 'btn btn-ghost grow'} onClick={() => setCorrect(1)}>Niet waar</button>
          </div>
        )}
        {qType === 'open' && (
          <>
            <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: 6 }}>Juiste antwoord</label>
            <input value={correctOpen} onChange={e => setCorrectOpen(e.target.value)} placeholder="Typ het juiste antwoord" />
          </>
        )}
        {qType === 'estimate' && (
          <>
            <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: 6 }}>Juiste getal</label>
            <input type="number" value={correctValue} onChange={e => setCorrectValue(e.target.value)} placeholder="bv. 25000" />
            <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: 6, marginTop: 10 }}>Tolerantie (%)</label>
            <input type="number" value={tolerancePct} onChange={e => setTolerancePct(+e.target.value)} />
          </>
        )}
      </div>

      <div className="card">
        <h3>💡 Uitleg (optioneel)</h3>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: 10 }}>Dit zien spelers na het antwoord</p>
        <textarea value={explanation} onChange={e => setExplanation(e.target.value)} rows={3} placeholder="Waarom is dit het juiste antwoord?" />
        <div style={{ marginTop: 12 }}>
          <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: 6 }}>🖼️ Foto na antwoord (optioneel)</label>
          <input type="file" accept="image/*" onChange={e => setExplanationImageFile(e.target.files?.[0] || null)} />
          {previewExplanationImg && (
            <img src={previewExplanationImg} alt="uitleg preview" style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 8, marginTop: 10 }} />
          )}
          {(explanationImageUrl || explanationImageFile) && (
            <button
              type="button"
              className="btn btn-ghost"
              style={{ marginTop: 8 }}
              onClick={() => { setExplanationImageUrl(''); setExplanationImageFile(null); }}
            >
              Verwijder huidige uitlegfoto
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <div className="row">
          <div className="grow">
            <label style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Punten</label>
            <input type="number" value={points} onChange={e => setPoints(+e.target.value)} />
          </div>
          <div className="grow">
            <label style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Tijd (s)</label>
            <input type="number" value={time} onChange={e => setTime(+e.target.value)} />
          </div>
        </div>
      </div>

      <button type="button" className="btn btn-success" onClick={save} disabled={saving}>
        {saving ? 'Opslaan...' : '💾 Wijzigingen opslaan'}
      </button>
    </div>
  );
}

function HostChooseQuiz({ onBack }) {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [code, setCode] = useState('');
  const [status, setStatus] = useState('choose');
<<<<<<< HEAD
  const [options, setOptions] = useState({ speedBonus: true, shuffleQuestions: false, shuffleOptions: false });
=======
  const [options, setOptions] = useState({ speedBonus: true, shuffleQuestions: false, shuffleOptions: true });
>>>>>>> origin/main

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase.from('quizzes').select('*').order('created_at', { ascending: false });
      if (active) {
        setQuizzes(data || []);
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const startSession = async (quiz) => {
    const newCode = String(Math.floor(100000 + Math.random() * 900000));
    const { data, error } = await supabase.from('sessions').insert({
      quiz_id: quiz.id,
      code: newCode,
      status: 'lobby',
      current_question_index: -1,
      speed_bonus: options.speedBonus,
      shuffle_questions: options.shuffleQuestions,
      shuffle_options: options.shuffleOptions,
    }).select().single();
    if (error) { alert('Fout: ' + error.message); return; }
    setSession(data);
    setCode(newCode);
    setStatus('lobby');
  };

  const deleteQuiz = async (quiz, e) => {
    e.stopPropagation();
    if (!confirm(`Weet je zeker dat je "${quiz.title}" wilt verwijderen?`)) return;
    const { error } = await supabase.from('quizzes').delete().eq('id', quiz.id);
    if (error) { alert('Fout bij verwijderen: ' + error.message); return; }
    setQuizzes(quizzes.filter(q => q.id !== quiz.id));
  };

  const stopSession = async () => {
    if (!session) return;
    if (!confirm('Weet je zeker dat je de quiz wilt afsluiten?')) return;
    await supabase.from('sessions').update({ status: 'finished', finished_at: new Date().toISOString() }).eq('id', session.id);
    setStatus('finished');
  };

  if (status === 'choose') {
    return (
      <div>
        <button type="button" className="btn btn-ghost" onClick={onBack}>← Terug</button>
        <div className="title" style={{ fontSize: '1.8rem' }}>Kies een quiz</div>
        <div className="card">
          <h3>⚙️ Spelregels</h3>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <input type="checkbox" checked={options.speedBonus} onChange={e => setOptions({ ...options, speedBonus: e.target.checked })} style={{ width: 'auto', marginBottom: 0 }} />
            ⚡ Snelheidsbonus (Kahoot-stijl)
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <input type="checkbox" checked={options.shuffleQuestions} onChange={e => setOptions({ ...options, shuffleQuestions: e.target.checked })} style={{ width: 'auto', marginBottom: 0 }} />
            🔀 Vragen door elkaar
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input type="checkbox" checked={options.shuffleOptions} onChange={e => setOptions({ ...options, shuffleOptions: e.target.checked })} style={{ width: 'auto', marginBottom: 0 }} />
            🔀 Antwoordopties door elkaar
          </label>
        </div>
        {loading ? (
          <div className="card center">Laden...</div>
        ) : quizzes.length === 0 ? (
          <div className="card center"><p style={{ color: '#94a3b8' }}>Nog geen quizzen.</p></div>
        ) : (
          quizzes.map(q => (
            <div key={q.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ flex: 1 }}>
                  <h3 style={{ marginBottom: 4 }}>{q.title}</h3>
                  <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>{q.description || 'Geen beschrijving'}</p>
                </div>
                <button type="button" className="btn btn-danger" style={{ width: 'auto', padding: '8px 14px', marginBottom: 0 }} onClick={(e) => deleteQuiz(q, e)}>🗑️</button>
              </div>
              <button type="button" className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => startSession(q)}>▶️ Start deze quiz</button>
            </div>
          ))
        )}
      </div>
    );
  }

  if (status === 'lobby') {
    return (
      <div>
        <button type="button" className="btn btn-danger" onClick={stopSession} style={{ marginBottom: 16 }}>🛑 Quiz afsluiten</button>
        <div className="title" style={{ fontSize: '1.8rem' }}>Lobby</div>
        <div className="card center">
          <p style={{ color: '#94a3b8' }}>Deel deze code:</p>
          <div className="big-code">{code}</div>
        </div>
        <LobbyTeams sessionId={session.id} />
        <button
          type="button"
          className="btn btn-success"
          onClick={async () => {
            playStart();
            await supabase.from('sessions').update({ status: 'playing', current_question_index: -1 }).eq('id', session.id);
            setStatus('playing');
          }}
        >
          🚀 Start de quiz
        </button>
      </div>
    );
  }

  if (status === 'playing') {
    return <HostGame sessionId={session.id} code={code} onFinish={() => setStatus('finished')} onStop={stopSession} />;
  }

  return (
    <div>
      <div className="title" style={{ fontSize: '1.8rem' }}>Klaar!</div>
      <div className="card center">
        <Podium sessionId={session.id} />
        <button type="button" className="btn btn-primary" style={{ marginTop: 20 }} onClick={onBack}>Terug naar menu</button>
      </div>
    </div>
  );
}

function LobbyTeams({ sessionId }) {
  const [teams, setTeams] = useState([]);
  useEffect(() => {
    let prevCount = 0;
    let cancelled = false;
    const load = async () => {
      const { data } = await supabase.from('teams').select('*').eq('session_id', sessionId);
      if (cancelled) return;
      const newTeams = data || [];
      if (newTeams.length > prevCount && prevCount > 0) playJoin();
      prevCount = newTeams.length;
      setTeams(newTeams);
    };
    load();
    const interval = setInterval(load, 2000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [sessionId]);

  return (
    <div className="card">
      <h3>Teams in de lobby ({teams.length})</h3>
      {teams.length === 0 ? (
        <p style={{ color: '#94a3b8' }}>Nog geen teams...</p>
      ) : (
        teams.map(t => <div key={t.id} className="team-row"><span className="team-name">{t.emoji} {t.name}</span></div>)
      )}
    </div>
  );
}

function HostGame({ sessionId, onFinish, onStop }) {
  const [question, setQuestion] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [teams, setTeams] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [sessionFlags, setSessionFlags] = useState({ speedBonus: true, shuffleQuestions: false, shuffleOptions: false });
  const [showMilestone, setShowMilestone] = useState(false);
  const [showRoundStatus, setShowRoundStatus] = useState(false);
  const [roundJustFinished, setRoundJustFinished] = useState(null);
  const [showPause, setShowPause] = useState(false);
  const [showRules, setShowRules] = useState(true);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timeExpired, setTimeExpired] = useState(false);
  const [allDoneSoundPlayed, setAllDoneSoundPlayed] = useState(false);
  const [perfectSoundPlayed, setPerfectSoundPlayed] = useState(false);
  const [showSpotifyPlayer, setShowSpotifyPlayer] = useState(false);
  const [allQuestions, setAllQuestions] = useState([]);
  const [dethronedTeam, setDethronedTeam] = useState(null);
  const previousLeaderRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: sess } = await supabase
        .from('sessions')
        .select('quiz_id, speed_bonus, shuffle_questions, shuffle_options')
        .eq('id', sessionId)
        .single();
      if (!sess || cancelled) return;

      const flags = {
        speedBonus: sess.speed_bonus ?? true,
        shuffleQuestions: sess.shuffle_questions ?? false,
        shuffleOptions: sess.shuffle_options ?? false,
      };
      setSessionFlags(flags);

      const { data: qs } = await supabase.from('questions').select('*').eq('quiz_id', sess.quiz_id).order('position');
      if (cancelled) return;

      if (qs && qs.length > 0) {
<<<<<<< HEAD
        let prepared = flags.shuffleQuestions ? shuffleArray(qs) : [...qs];
        if (flags.shuffleOptions) {
          prepared = prepared.map(q => {
            if (q.question_type === 'multiple_choice' && Array.isArray(q.options) && q.options.length > 1) {
              const shuffled = shuffleWithCorrectIndex(q.options, q.correct_index || 0);
              return { ...q, options: shuffled.options, correct_index: shuffled.correct_index };
            }
            return q;
          });
        }
        setQuestion(prepared[0]);
        setTotalQuestions(prepared.length);
        setAllQuestions(prepared);
=======
        setQuestion(qs[0]);
        setTotalQuestions(qs.length);
        setAllQuestions(qs);
>>>>>>> origin/main
      }

      const { data: ts } = await supabase.from('teams').select('*').eq('session_id', sessionId).order('score', { ascending: false });
      if (cancelled) return;
      setTeams(ts || []);
      if (ts && ts.length > 0) previousLeaderRef.current = ts[0].id;
    })();
    return () => { cancelled = true; };
  }, [sessionId]);

  useEffect(() => {
    if (!question) return;
    setTimeLeft(question.time_limit_sec || 20);
    setTimerRunning(true);
    setTimeExpired(false);
    setAllDoneSoundPlayed(false);
    setPerfectSoundPlayed(false);
    setAnswers([]);
    setShowSpotifyPlayer(false);
  }, [question?.id]);

  useEffect(() => {
    if (!timerRunning) return;
    if (timeLeft <= 0) {
      setTimerRunning(false);
      setTimeExpired(true);
      return;
    }
    const t = setTimeout(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearTimeout(t);
  }, [timerRunning, timeLeft]);

  useEffect(() => {
    if (!question) return;
    let cancelled = false;
    const interval = setInterval(async () => {
      const { data: ts } = await supabase.from('teams').select('*').eq('session_id', sessionId).order('score', { ascending: false });
      const { data: ans } = await supabase.from('answers').select('*').eq('session_id', sessionId).eq('question_id', question.id);
      if (cancelled) return;

<<<<<<< HEAD
      setTeams(ts || []);
      setAnswers(ans || []);

=======
>>>>>>> origin/main
      if (ts && ts.length > 0 && previousLeaderRef.current && ts[0].id !== previousLeaderRef.current) {
        const oldLeader = ts.find(t => t.id === previousLeaderRef.current);
        if (oldLeader) {
          setDethronedTeam(oldLeader.name);
          setTimeout(() => setDethronedTeam(null), 5000);
        }
        previousLeaderRef.current = ts[0].id;
      }

      const total = ts?.length || 0;
      const answered = ans?.length || 0;

      if (total > 0 && answered >= total) {
        setTimerRunning(false);
        if (!allDoneSoundPlayed) { playAllDone(); setAllDoneSoundPlayed(true); }
        if (!perfectSoundPlayed) {
          const allCorrect = (ans || []).every(a => a.is_correct);
          if (allCorrect && (ans || []).length > 0) {
            setTimeout(() => { playPerfect(); playApplause(); }, 400);
            setPerfectSoundPlayed(true);
          }
        }
      }
    }, 1000);
<<<<<<< HEAD
    return () => { cancelled = true; clearInterval(interval); };
=======
    return () => clearInterval(interval);
>>>>>>> origin/main
  }, [sessionId, question?.id, allDoneSoundPlayed, perfectSoundPlayed]);

  const nextQuestion = async () => {
    setTimerRunning(false);
    setAllDoneSoundPlayed(false);
    setPerfectSoundPlayed(false);
    setShowSpotifyPlayer(false);
    setShowMilestone(false);

    const next = currentIndex + 1;
    if (!allQuestions || next >= allQuestions.length) {
      await supabase.from('sessions').update({ status: 'finished', finished_at: new Date().toISOString() }).eq('id', sessionId);
      onFinish();
      return;
    }

    const currentRound = question.round_number;
    const nextRound = allQuestions[next].round_number;

    if (currentRound && nextRound && nextRound !== currentRound) {
      if (currentRound === 3) {
        setRoundJustFinished(currentRound);
        setShowPause(true);
      } else {
        setRoundJustFinished(currentRound);
        setShowRoundStatus(true);
      }
      await supabase.from('sessions').update({ current_question_index: next }).eq('id', sessionId);
      setCurrentIndex(next);
      setQuestion(allQuestions[next]);
      return;
    }

    const isMilestone = next > 0 && next % 3 === 0 && (!currentRound || nextRound === currentRound);
    await supabase.from('sessions').update({ current_question_index: next }).eq('id', sessionId);
    setCurrentIndex(next);
    setQuestion(allQuestions[next]);
    const { data: ts } = await supabase.from('teams').select('*').eq('session_id', sessionId).order('score', { ascending: false });
    setTeams(ts || []);
    if (isMilestone) setShowMilestone(true);
  };

  if (!question) return <div className="card">Laden...</div>;

  if (showRules) {
    return (
      <div className="podium-overlay">
        <div className="confetti">🎉✨🎊</div>
        <div className="title" style={{ fontSize: '2rem' }}>De Regels</div>
        <div className="card">
          <h3>📋 Zo werkt het</h3>
          <ul style={{ listStyle: 'none', padding: 0, lineHeight: 1.8, color: '#cbd5e1' }}>
            <li>✅ <strong>Goed antwoord</strong> = punten</li>
            <li>⚡ <strong>Snelheidsbonus</strong>: {sessionFlags.speedBonus ? 'AAN' : 'UIT'}</li>
            <li>🔀 <strong>Vragen door elkaar</strong>: {sessionFlags.shuffleQuestions ? 'AAN' : 'UIT'}</li>
            <li>🔀 <strong>Opties door elkaar</strong>: {sessionFlags.shuffleOptions ? 'AAN (let op: volgorde volgt database)' : 'UIT'}</li>
            <li>🔥 <strong>3 op rij goed</strong> = +50% bonus</li>
            <li>🃏 <strong>1 Joker</strong> per team</li>
            <li>🎯 <strong>Schattingsvragen</strong> = binnen tolerantie</li>
          </ul>
        </div>
        <div className="card center">
          <button
            type="button"
            className="btn btn-success"
            onClick={async () => {
              setShowRules(false);
              playStart();
              await supabase.from('sessions').update({ current_question_index: 0 }).eq('id', sessionId);
            }}
          >
            🚀 Start de quiz
          </button>
        </div>
      </div>
    );
  }

  if (showPause) {
    const sorted = [...teams].sort((a, b) => b.score - a.score);
    return (
      <div className="podium-overlay" style={{ background: 'rgba(5, 8, 22, 0.97)' }}>
        <div className="confetti">☕✨🎉</div>
        <div className="title" style={{ fontSize: '2.5rem' }}>☕ PAUZE</div>
        <div className="card center" style={{ padding: 20 }}>
          <p style={{ fontSize: '1.2rem', color: '#fbbf24', fontWeight: 700, marginBottom: 8 }}>Even ademhalen!</p>
          <p style={{ fontSize: '0.95rem', color: '#cbd5e1' }}>
            Ronde 3 is klaar. Pak een drankje, strek je benen.
            <br />
            De quiz gaat verder met <strong>ronde 4 — Muziek</strong>.
          </p>
        </div>
        <div className="card">
          <h3 style={{ fontSize: '1rem', marginBottom: 10 }}>🏆 Tussenstand</h3>
          {sorted.map((t, i) => (
            <div
              key={t.id}
              className="team-row"
              style={{
                background: i === 0 ? 'linear-gradient(135deg, #fbbf24, #f59e0b)' : i === 1 ? 'linear-gradient(135deg, #cbd5e1, #94a3b8)' : i === 2 ? 'linear-gradient(135deg, #d97706, #b45309)' : undefined,
                color: i < 3 ? '#0f172a' : undefined,
                padding: '12px 14px',
              }}
            >
              <span className="team-name">
                {i === 0 ? '👑' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`} {t.emoji} {t.name}
              </span>
              <span className="team-score" style={{ color: i < 3 ? '#0f172a' : '#fbbf24' }}>{t.score}</span>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-success" onClick={() => setShowPause(false)}>➡️ Start ronde 4 — Muziek!</button>
      </div>
    );
  }

  if (showRoundStatus) {
    const sorted = [...teams].sort((a, b) => b.score - a.score);
<<<<<<< HEAD
=======
    const roundNames = { 1: 'Familieronde', 2: 'Natuur NL', 3: 'Puinhoop-Schattingen', 4: 'Muziek', 5: "BN'ers" };
>>>>>>> origin/main
    const nextRound = (roundJustFinished || 0) + 1;
    return (
      <div className="podium-overlay">
        <div className="confetti">🎉✨🎊</div>
        <div className="title" style={{ fontSize: '2.2rem' }}>🏆 Einde ronde {roundJustFinished}</div>
        <div className="card center" style={{ padding: 12 }}>
          <p style={{ fontSize: '0.9rem', color: '#94a3b8' }}>Volgende: ronde {nextRound} — {ROUND_LABELS[nextRound] || ''}</p>
        </div>
        <div className="card">
          {sorted.map((t, i) => (
            <div
              key={t.id}
              className="team-row"
              style={{
                background: i === 0 ? 'linear-gradient(135deg, #fbbf24, #f59e0b)' : i === 1 ? 'linear-gradient(135deg, #cbd5e1, #94a3b8)' : i === 2 ? 'linear-gradient(135deg, #d97706, #b45309)' : undefined,
                animation: `podiumSlide 0.5s ease ${i * 0.1}s both`,
                color: i < 3 ? '#0f172a' : undefined,
                fontSize: '1.05rem',
                padding: '14px 16px',
              }}
            >
              <span className="team-name" style={{ fontSize: '1.05rem' }}>
                {i === 0 ? '👑' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`} {t.emoji} {t.name}
              </span>
              <span className="team-score" style={{ color: i < 3 ? '#0f172a' : '#fbbf24', fontSize: '1.5rem' }}>{t.score}</span>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-success" onClick={() => setShowRoundStatus(false)}>➡️ Start ronde {nextRound}!</button>
      </div>
    );
  }

  if (showMilestone) {
    return (
      <div className="podium-overlay">
        <div className="confetti">🎉✨🎊</div>
        <div className="title" style={{ fontSize: '2.2rem' }}>🏆 Tussenstand na vraag {currentIndex}</div>
        <div className="card">
          {teams.map((t, i) => (
            <div
              key={t.id}
              className="team-row"
              style={{
                background: i === 0 ? 'linear-gradient(135deg, #fbbf24, #f59e0b)' : i === teams.length - 1 && teams.length > 1 ? 'linear-gradient(135deg, #7f1d1d, #991b1b)' : undefined,
                animation: `podiumSlide 0.5s ease ${i * 0.1}s both`,
                color: i === 0 || i === teams.length - 1 ? '#f1f5f9' : undefined,
              }}
            >
              <span className="team-name">
                {i === 0 ? '👑' : i === teams.length - 1 && teams.length > 1 ? '💀' : `${i + 1}.`} {t.emoji} {t.name}
              </span>
              <span className="team-score" style={{ color: i === 0 || i === teams.length - 1 ? '#f1f5f9' : '#fbbf24' }}>{t.score}</span>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-success" onClick={() => setShowMilestone(false)}>➡️ Verder met de quiz</button>
      </div>
    );
  }

  const answeredTeamIds = answers.map(a => a.team_id);
  const totalTeams = teams.length;
  const answeredCount = answeredTeamIds.length;
  const allTeamsAnswered = totalTeams > 0 && answeredCount >= totalTeams;
<<<<<<< HEAD
  const canAdvance = totalTeams === 0 || allTeamsAnswered || timeExpired;
=======
>>>>>>> origin/main
  const correctLetter = String.fromCharCode(65 + (question.correct_index || 0));

  const missingTeams = teams.filter(t => !answeredTeamIds.includes(t.id));
  const fastestAnswer = answers.length > 0
    ? answers.reduce((prev, curr) => (curr.response_ms < prev.response_ms ? curr : prev))
    : null;

  const roundColors = {
    1: { bg: 'rgba(16, 185, 129, 0.15)', border: 'rgba(16, 185, 129, 0.5)', emoji: '👨‍👩‍👧' },
    2: { bg: 'rgba(34, 197, 94, 0.15)', border: 'rgba(34, 197, 94, 0.5)', emoji: '🌿' },
    3: { bg: 'rgba(249, 115, 22, 0.15)', border: 'rgba(249, 115, 22, 0.5)', emoji: '🤪' },
    4: { bg: 'rgba(168, 85, 247, 0.15)', border: 'rgba(168, 85, 247, 0.5)', emoji: '🎵' },
    5: { bg: 'rgba(236, 72, 153, 0.15)', border: 'rgba(236, 72, 153, 0.5)', emoji: '📸' },
  };
  const roundColor = roundColors[question.round_number] || roundColors[1];

  return (
    <div className="host-game">
      <div className="host-game-header" style={{ background: `linear-gradient(145deg, ${roundColor.bg}, rgba(15, 23, 42, 0.95))`, borderColor: roundColor.border }}>
        <div className="host-header-left">
          <span className="host-qnum">Vraag {currentIndex + 1} / {totalQuestions}</span>
          {(question.round_name || question.round_number) && (
            <span className="host-round" style={{ background: roundColor.border }}>
              {roundColor.emoji} {question.round_name || ROUND_LABELS[question.round_number]}
            </span>
          )}
        </div>
        <div className="host-header-center" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className={`timer ${timeLeft <= 5 ? 'low' : ''}`} style={{ fontSize: '1.8rem', margin: 0 }}>
            {timeExpired ? 'TIJD OP' : `${timeLeft}s`}
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ width: 'auto', padding: '4px 10px', fontSize: '0.75rem', marginBottom: 0 }}
            onClick={() => { setTimeLeft(prev => prev + 15); setTimeExpired(false); setTimerRunning(true); }}
          >
            +15s
          </button>
        </div>
        <div className="host-header-right">
          <button type="button" className="btn btn-danger" onClick={onStop} style={{ width: 'auto', padding: '6px 12px', fontSize: '0.8rem', marginBottom: 0 }}>
            🛑 Stop
          </button>
        </div>
      </div>

      {dethronedTeam && (
        <div
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            background: 'linear-gradient(135deg, #dc2626, #ef4444)',
            padding: '20px 40px',
            borderRadius: 20,
            fontSize: '1.5rem',
            fontWeight: 900,
            color: 'white',
            zIndex: 1000,
            boxShadow: '0 0 60px rgba(220, 38, 38, 0.9)',
            animation: 'bigPulse 0.8s ease',
          }}
        >
          ⚡ NIEUWE LEIDER! ⚡
          <div style={{ fontSize: '0.9rem', marginTop: 8, fontWeight: 400 }}>{dethronedTeam} is onttroond!</div>
        </div>
      )}

      <div className="host-game-body">
        <div className="host-question-panel">
          <div className="card" style={{ marginBottom: 8, borderColor: roundColor.border }}>
            {question.image_url && (
              <div style={{ overflow: 'hidden', borderRadius: 10, marginBottom: 8 }}>
                <img
                  src={question.image_url}
                  alt="vraag"
                  style={{
                    width: '100%',
                    maxHeight: 180,
                    objectFit: 'contain',
                    transform: `scale(${1 + (question.image_zoom || 0) / 100})`,
                    transformOrigin: `${50 + (question.image_offset_x || 0)}% ${50 + (question.image_offset_y || 0)}%`,
                  }}
                />
<<<<<<< HEAD
              </div>
            )}
            {question.audio_url && (
              <div style={{ marginBottom: 10 }}>
                <audio controls src={question.audio_url} style={{ width: '100%' }} />
=======
>>>>>>> origin/main
              </div>
            )}
            {question.spotify_track_id && (
              <div
                style={{
                  borderRadius: 12,
                  marginBottom: 10,
                  background: 'linear-gradient(135deg, rgba(30, 215, 96, 0.15), rgba(30, 185, 84, 0.08))',
                  border: '1px solid rgba(30, 215, 96, 0.4)',
                  padding: 16,
                  textAlign: 'center',
                }}
              >
                {!showSpotifyPlayer ? (
                  <>
                    <p style={{ fontSize: '1.6rem', marginBottom: 6 }}>🎵</p>
                    <p style={{ fontSize: '0.9rem', color: '#cbd5e1', marginBottom: 10 }}>Muziekvraag — druk op &quot;Speel af&quot;</p>
                    <button type="button" className="btn btn-success" onClick={() => setShowSpotifyPlayer(true)} style={{ width: 'auto', padding: '12px 24px', fontSize: '1rem', marginBottom: 0 }}>
                      ▶️ Speel af
                    </button>
                  </>
                ) : (
                  <>
                    <p style={{ fontSize: '1.4rem', marginBottom: 4 }}>🎵</p>
                    <p style={{ fontSize: '0.95rem', color: '#34d399', fontWeight: 700 }}>Muziek wordt afgespeeld...</p>
                    <iframe
                      src={`https://open.spotify.com/embed/track/${question.spotify_track_id}?utm_source=generator&theme=0`}
                      width="100%"
                      height="110"
                      frameBorder="0"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                      style={{ borderRadius: 12, marginTop: 10 }}
                    />
                  </>
                )}
              </div>
            )}
            <div className="question" style={{ fontSize: '1.1rem', marginBottom: 10 }}>{question.question_text}</div>
            {question.question_type === 'estimate' ? (
              <div className="center">
                <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Spelers voeren een getal in (±{question.tolerance_pct ?? 10}%)</p>
              </div>
            ) : (
              question.options && question.options.map((opt, i) => (
                <div
                  key={i}
                  className="option"
                  style={{
                    cursor: 'default',
                    padding: '10px 12px',
                    fontSize: '0.9rem',
                    marginBottom: 6,
<<<<<<< HEAD
                    background: (allTeamsAnswered || timeExpired) && i === question.correct_index ? 'linear-gradient(180deg, #22c55e, #15803d)' : undefined,
=======
                    background: allTeamsAnswered && i === question.correct_index ? 'linear-gradient(180deg, #22c55e, #15803d)' : undefined,
>>>>>>> origin/main
                  }}
                >
                  <strong>{String.fromCharCode(65 + i)}.</strong> {opt}
                </div>
              ))
            )}
            {(allTeamsAnswered || timeExpired) && (
              <div style={{ marginTop: 10, padding: 10, background: 'rgba(52,211,153,0.15)', border: '1px solid rgba(52,211,153,0.4)', borderRadius: 8 }}>
                {question.question_type === 'estimate' ? (
                  <p style={{ fontWeight: 700, color: '#34d399', fontSize: '0.9rem' }}>
                    ✅ Juiste antwoord: <strong>{question.correct_value}</strong> (±{question.tolerance_pct ?? 10}%)
                  </p>
                ) : (
                  <p style={{ fontWeight: 700, color: '#34d399', fontSize: '0.9rem' }}>
                    ✅ Juiste antwoord: <strong>{correctLetter}. {question.options?.[question.correct_index]}</strong>
                  </p>
                )}
                {question.explanation && (
                  <p style={{ fontSize: '0.85rem', marginTop: 6, color: '#e9d5ff' }}>💡 {question.explanation}</p>
                )}
                {question.explanation_image_url && (
                  <img
                    src={question.explanation_image_url}
                    alt="uitleg"
                    style={{ width: '100%', maxHeight: 220, objectFit: 'contain', borderRadius: 8, marginTop: 10 }}
                  />
                )}
              </div>
            )}
          </div>

<<<<<<< HEAD
          <button type="button" className="btn btn-success" onClick={nextQuestion} disabled={!canAdvance} style={{ padding: '10px 14px', fontSize: '0.9rem', marginBottom: 0 }}>
            {allTeamsAnswered
              ? '➡️ Volgende vraag (iedereen is klaar)'
              : timeExpired
                ? '➡️ Volgende vraag (tijd verstreken)'
                : `⏳ Wachten op teams (${answeredCount}/${totalTeams})`}
=======
          <button type="button" className="btn btn-success" onClick={nextQuestion} style={{ padding: '10px 14px', fontSize: '0.9rem', marginBottom: 0 }}>
            ➡️ Volgende vraag {allTeamsAnswered && '(iedereen is klaar)'}
>>>>>>> origin/main
          </button>
          {!canAdvance && (
            <>
              {missingTeams.length > 0 && (
                <p style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: 6 }}>
                  Nog bezig: {missingTeams.map(t => `${t.emoji} ${t.name}`).join(', ')}
                </p>
              )}
              <button type="button" className="btn btn-ghost" style={{ marginTop: 6 }} onClick={() => { if (confirm('Forceer volgende vraag?')) nextQuestion(); }}>
                ⚡ Forceer volgende vraag
              </button>
            </>
          )}
        </div>

        <div className="host-right-panel">
          {fastestAnswer && allTeamsAnswered && (
            <div
              className="card"
              style={{
                marginBottom: 8,
                padding: 12,
                background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.3), rgba(245, 158, 11, 0.2))',
                border: '1px solid rgba(251, 191, 36, 0.5)',
              }}
            >
              <p style={{ fontSize: '0.85rem', fontWeight: 700, color: '#fbbf24', marginBottom: 4 }}>🏆 SNELSTE ANTWOORD</p>
              <p style={{ fontSize: '0.95rem', fontWeight: 700 }}>
                {teams.find(t => t.id === fastestAnswer.team_id)?.emoji}{' '}
                {teams.find(t => t.id === fastestAnswer.team_id)?.name}
                <span style={{ color: '#34d399', marginLeft: 8 }}>{Math.round(fastestAnswer.response_ms / 100) / 10}s</span>
              </p>
            </div>
          )}

          <div className="card" style={{ marginBottom: 8, padding: 14 }}>
            <h3 style={{ fontSize: '0.85rem', marginBottom: 8 }}>
              📊 Wie heeft gedrukt? ({answeredCount}/{totalTeams})
              {allTeamsAnswered && <span style={{ color: '#fbbf24', marginLeft: 6 }}>🎉</span>}
            </h3>
            {totalTeams === 0 ? (
              <p style={{ color: '#94a3b8', fontSize: '0.8rem' }}>Nog geen teams</p>
            ) : (
              teams.map(t => {
                const a = answers.find(ans => ans.team_id === t.id);
                const status = a ? (a.is_correct ? '✅' : '❌') : '⏳';
                const bg = a ? (a.is_correct ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)') : 'rgba(148,163,184,0.15)';
                const isFastest = fastestAnswer && a && fastestAnswer.team_id === t.id && allTeamsAnswered;
                return (
                  <div
                    key={t.id}
                    style={{
                      background: bg,
                      borderRadius: 8,
                      padding: '8px 10px',
                      marginBottom: 6,
                      border: isFastest ? '1px solid #fbbf24' : '1px solid transparent',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                        {isFastest && '🏆 '}{t.emoji} {t.name}
                      </span>
                      <span style={{ fontSize: '1.1rem' }}>{status}</span>
                    </div>
                    {a && (
                      <div style={{ fontSize: '0.75rem', color: '#cbd5e1', display: 'flex', justifyContent: 'space-between' }}>
                        <span>
                          {question.question_type === 'estimate'
                            ? `📝 ${a.answer_value ?? a.answer_index}`
                            : `Keuze: ${String.fromCharCode(65 + a.answer_index)}`}
                          {' · '}
                          <span style={{ color: '#fbbf24' }}>+{a.points_earned} pt</span>
<<<<<<< HEAD
                          {sessionFlags.speedBonus && a.speed_bonus_pct > 0 && <span style={{ color: '#34d399' }}> ⚡{a.speed_bonus_pct}%</span>}
=======
                          {a.speed_bonus_pct > 0 && <span style={{ color: '#34d399' }}> ⚡{a.speed_bonus_pct}%</span>}
>>>>>>> origin/main
                        </span>
                        <span style={{ color: '#94a3b8' }}>{Math.round(a.response_ms / 100) / 10}s</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="card" style={{ padding: 14 }}>
            <h3 style={{ fontSize: '0.85rem', marginBottom: 8 }}>🏆 Scorebord</h3>
            {teams.map((t, i) => {
              const isLeader = i === 0;
              const isLast = i === teams.length - 1 && teams.length > 1;
              return (
                <div
                  key={t.id}
                  className="team-row"
                  style={{
                    padding: '8px 10px',
                    marginBottom: 4,
                    background: isLeader ? 'linear-gradient(135deg, rgba(251, 191, 36, 0.3), rgba(245, 158, 11, 0.15))' : isLast ? 'linear-gradient(135deg, rgba(127, 29, 29, 0.4), rgba(153, 27, 27, 0.2))' : undefined,
                    border: isLeader ? '1px solid #fbbf24' : isLast ? '1px solid #7f1d1d' : undefined,
                  }}
                >
                  <span className="team-name" style={{ fontSize: '0.85rem' }}>
                    {isLeader ? '👑' : isLast ? '💀' : `${i + 1}.`} {t.emoji} {t.name}
                    {t.streak >= 2 && <span style={{ color: '#f97316', marginLeft: 4 }}>🔥{t.streak}</span>}
                    {t.jokers > 0 && <span style={{ color: '#fbbf24', marginLeft: 4 }}>🃏</span>}
                  </span>
                  <span className="team-score" style={{ fontSize: '1.1rem' }}>{t.score}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function Podium({ sessionId }) {
  const [teams, setTeams] = useState([]);
  const [revealIndex, setRevealIndex] = useState(-1);
  const [showWinner, setShowWinner] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase.from('teams').select('*').eq('session_id', sessionId).order('score', { ascending: false });
      if (!cancelled) setTeams(data || []);
    })();
    return () => { cancelled = true; };
  }, [sessionId]);

  useEffect(() => {
    if (teams.length === 0) return;
    playDrumroll();
    let current = teams.length - 1;
    const interval = setInterval(() => {
      if (current >= 0) {
        setRevealIndex(current);
        current--;
      } else {
        clearInterval(interval);
        setShowWinner(true);
        playWin();
        setTimeout(() => playApplause(), 500);
      }
    }, 1200);
    return () => clearInterval(interval);
  }, [teams]);

  if (teams.length === 0) return <p>Geen teams...</p>;

  return (
    <div>
      <div className="confetti">🎉✨🎊</div>
      <h2 style={{ textAlign: 'center', marginBottom: 20 }}>🏆 Einduitslag</h2>

      {!showWinner && (
        <div className="card center" style={{ padding: 30 }}>
          <p style={{ fontSize: '2rem', marginBottom: 10 }}>🥁</p>
          <p style={{ fontSize: '1.2rem', color: '#fbbf24', fontWeight: 700 }}>
            {revealIndex >= 0 ? 'Tromgeroffel...' : 'De uitslag komt eraan...'}
          </p>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 12, height: 280 }}>
        {teams.map((t, i) => {
          if (i > revealIndex && !showWinner) return null;
          const isFirst = i === 0;
          const isSecond = i === 1;
          const isThird = i === 2;
          const height = isFirst ? 240 : isSecond ? 180 : isThird ? 140 : 100;
          const bg = isFirst ? '#fbbf24' : isSecond ? '#94a3b8' : isThird ? '#d97706' : '#475569';
          const medal = isFirst ? '🥇' : isSecond ? '🥈' : isThird ? '🥉' : '';
          return (
            <div
              key={t.id}
              style={{
                textAlign: 'center',
                background: bg,
                padding: 12,
                borderRadius: '12px 12px 0 0',
                height,
                minWidth: 100,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                animation: 'podiumSlide 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)',
                boxShadow: isFirst ? '0 0 40px rgba(251, 191, 36, 0.8)' : undefined,
              }}
            >
              <div style={{ fontSize: isFirst ? '3rem' : '2rem' }}>{t.emoji}</div>
              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.95rem' }}>{t.name}</div>
              <div style={{ fontSize: isFirst ? '1.8rem' : '1.4rem', fontWeight: 900, color: '#0f172a' }}>{t.score}</div>
              <div style={{ fontSize: isFirst ? '2rem' : '1.2rem' }}>{medal}</div>
            </div>
          );
        })}
      </div>

      {showWinner && teams[0] && (
        <div className="card center" style={{ marginTop: 20, background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.3), rgba(245, 158, 11, 0.2))', border: '1px solid #fbbf24' }}>
          <p style={{ fontSize: '1.5rem', marginBottom: 8 }}>🎉 GEFELICITEERD! 🎉</p>
          <p style={{ fontSize: '1.3rem', fontWeight: 800 }}>👑 {teams[0].emoji} {teams[0].name} wint!</p>
          <p style={{ fontSize: '1.1rem', color: '#fbbf24', marginTop: 8 }}>Score: {teams[0].score} punten</p>
        </div>
      )}
    </div>
  );
}

function CreateQuizScreen({ onBack }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category] = useState('algemeen');
  const [questions, setQuestions] = useState([]);
  const [qText, setQText] = useState('');
  const [qType, setQType] = useState('multiple_choice');
  const [roundNumber, setRoundNumber] = useState(1);
  const [opts, setOpts] = useState(['', '', '', '']);
  const [correct, setCorrect] = useState(0);
  const [correctOpen, setCorrectOpen] = useState('');
  const [tolerancePct, setTolerancePct] = useState(10);
  const [points, setPoints] = useState(100);
  const [time, setTime] = useState(20);
  const [explanation, setExplanation] = useState('');
  const [explanationImageFile, setExplanationImageFile] = useState(null);
  const [explanationImagePreview, setExplanationImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!imageFile) { setImagePreview(null); return; }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  useEffect(() => {
    if (!explanationImageFile) { setExplanationImagePreview(null); return; }
    const url = URL.createObjectURL(explanationImageFile);
    setExplanationImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [explanationImageFile]);

  const handleImage = (e) => {
<<<<<<< HEAD
    setImageFile(e.target.files?.[0] || null);
  };

  const handleExplanationImage = (e) => {
    setExplanationImageFile(e.target.files?.[0] || null);
=======
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleExplanationImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExplanationImageFile(file);
    setExplanationImagePreview(URL.createObjectURL(file));
>>>>>>> origin/main
  };

  const addQuestion = () => {
    if (!qText.trim()) { alert('Vul een vraag in'); return; }
    let qo;
    if (qType === 'multiple_choice') {
      if (opts.some(o => !o.trim())) { alert('Vul alle 4 opties in'); return; }
      qo = { question_text: qText.trim(), options: opts.map(o => o.trim()), correct_index: correct, points, time_limit_sec: time, question_type: 'multiple_choice' };
    } else if (qType === 'true_false') {
      qo = { question_text: qText.trim(), options: ['Waar', 'Niet waar'], correct_index: correct, points, time_limit_sec: time, question_type: 'true_false' };
    } else if (qType === 'open') {
      if (!correctOpen.trim()) { alert('Vul juiste antwoord in'); return; }
      qo = { question_text: qText.trim(), options: [], correct_index: 0, correct_answer: correctOpen.trim(), points, time_limit_sec: time, question_type: 'open' };
    } else {
      const num = parseFloat(correctOpen.replace(',', '.'));
      if (!correctOpen.trim() || Number.isNaN(num)) { alert('Vul een geldig getal in'); return; }
<<<<<<< HEAD
      qo = { question_text: qText.trim(), options: [], correct_index: 0, correct_value: num, tolerance_pct: tolerancePct, points, time_limit_sec: time, question_type: 'estimate' };
=======
      qo = { question_text: qText.trim(), options: [], correct_index: 0, correct_value: num, tolerance_pct: 10, points, time_limit_sec: time, question_type: 'estimate' };
>>>>>>> origin/main
    }

    setQuestions([
      ...questions,
<<<<<<< HEAD
      {
        ...qo,
        imageFile,
        explanation: explanation.trim(),
        explanationImageFile,
        category,
        round_number: roundNumber,
        round_name: ROUND_LABELS[roundNumber] || null,
      },
=======
      { ...qo, imageFile, imagePreview, explanation: explanation.trim(), explanationImageFile, explanationImagePreview, category },
>>>>>>> origin/main
    ]);
    setQText('');
    setOpts(['', '', '', '']);
    setCorrect(0);
    setCorrectOpen('');
    setExplanation('');
    setImageFile(null);
<<<<<<< HEAD
    setExplanationImageFile(null);
=======
    setImagePreview(null);
    setExplanationImageFile(null);
    setExplanationImagePreview(null);
>>>>>>> origin/main
    const fi = document.getElementById('q-image-input');
    if (fi) fi.value = '';
    const efi = document.getElementById('q-explanation-image-input');
    if (efi) efi.value = '';
  };

  const uploadImage = async (file) => {
    const ext = file.name.split('.').pop() || 'jpg';
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 11)}.${ext}`;
    const { error } = await supabase.storage.from('quiz-images').upload(fileName, file);
    if (error) throw error;
    return supabase.storage.from('quiz-images').getPublicUrl(fileName).data.publicUrl;
  };

  const saveQuiz = async () => {
    if (!title.trim()) { alert('Vul een quiz-naam in'); return; }
    if (questions.length === 0) { alert('Voeg minstens 1 vraag toe'); return; }
    setSaving(true);
    try {
      const { data: quiz, error } = await supabase.from('quizzes').insert({ title: title.trim(), description: description.trim(), category }).select().single();
      if (error) throw error;
      const toInsert = [];
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        let imageUrl = null;
        let explanationImageUrl = null;
        if (q.imageFile) imageUrl = await uploadImage(q.imageFile);
        if (q.explanationImageFile) explanationImageUrl = await uploadImage(q.explanationImageFile);
        toInsert.push({
          quiz_id: quiz.id,
          position: i,
          question_text: q.question_text,
          options: q.options,
          correct_index: q.correct_index,
          correct_answer: q.question_type === 'open' ? q.correct_answer : null,
          correct_value: q.question_type === 'estimate' ? q.correct_value : null,
          tolerance_pct: q.question_type === 'estimate' ? (q.tolerance_pct ?? 10) : null,
          points: q.points,
          time_limit_sec: q.time_limit_sec,
          question_type: q.question_type,
          image_url: imageUrl,
          explanation: q.explanation || null,
          explanation_image_url: explanationImageUrl,
          category: q.category || category,
<<<<<<< HEAD
          round_number: q.round_number || 1,
          round_name: q.round_name || ROUND_LABELS[q.round_number || 1],
=======
          round_number: 1,
>>>>>>> origin/main
        });
      }
      const { error: e2 } = await supabase.from('questions').insert(toInsert);
      if (e2) throw e2;
      setSaved(true);
    } catch (err) {
      alert('Fout: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (saved) {
    return (
      <div>
        <div className="title" style={{ fontSize: '1.8rem' }}>🎉 Opgeslagen!</div>
        <div className="card center">
          <p>&quot;{title}&quot; is opgeslagen met {questions.length} vragen.</p>
          <button type="button" className="btn btn-primary" style={{ marginTop: 20 }} onClick={onBack}>Terug</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <button type="button" className="btn btn-ghost" onClick={onBack}>← Terug</button>
      <div className="title" style={{ fontSize: '1.8rem' }}>Nieuwe quiz</div>
      <div className="card">
        <h3>Quiz-info</h3>
        <input placeholder="Naam" value={title} onChange={e => setTitle(e.target.value)} />
        <input placeholder="Beschrijving" value={description} onChange={e => setDescription(e.target.value)} />
      </div>
      <div className="card">
        <h3>Vraag toevoegen ({questions.length})</h3>
        <div className="row">
          <div className="grow">
            <select value={qType} onChange={e => { setQType(e.target.value); setCorrect(0); }}>
              <option value="multiple_choice">🔘 Meerkeuze</option>
              <option value="true_false">✅ Waar / Niet waar</option>
              <option value="open">📝 Open vraag</option>
              <option value="estimate">🎯 Schatting</option>
            </select>
          </div>
          <div className="grow">
            <select value={roundNumber} onChange={e => setRoundNumber(+e.target.value)}>
              {Object.entries(ROUND_LABELS).map(([num, label]) => (
                <option key={num} value={num}>Ronde {num} — {label}</option>
              ))}
            </select>
          </div>
        </div>
        <textarea placeholder="Vraagtekst" value={qText} onChange={e => setQText(e.target.value)} rows={3} />
        <input id="q-image-input" type="file" accept="image/*" onChange={handleImage} />
        {imagePreview && <img src={imagePreview} alt="preview" style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 8, marginTop: 10 }} />}
        {qType === 'multiple_choice' && opts.map((o, i) => (
          <div key={i} className="row" style={{ marginBottom: 8 }}>
            <span style={{ fontWeight: 700, minWidth: 24, color: '#fbbf24' }}>{String.fromCharCode(65 + i)}.</span>
            <input className="grow" placeholder={`Optie ${String.fromCharCode(65 + i)}`} value={o} onChange={e => { const c = [...opts]; c[i] = e.target.value; setOpts(c); }} />
            <button type="button" className={correct === i ? 'btn btn-success' : 'btn btn-ghost'} style={{ width: 'auto', padding: '12px 16px', marginBottom: 0 }} onClick={() => setCorrect(i)}>
              {correct === i ? '✓' : String.fromCharCode(65 + i)}
            </button>
          </div>
        ))}
        {qType === 'true_false' && (
          <div className="row">
            <button type="button" className={correct === 0 ? 'btn btn-success grow' : 'btn btn-ghost grow'} onClick={() => setCorrect(0)}>Waar</button>
            <button type="button" className={correct === 1 ? 'btn btn-success grow' : 'btn btn-ghost grow'} onClick={() => setCorrect(1)}>Niet waar</button>
          </div>
        )}
        {(qType === 'open' || qType === 'estimate') && (
<<<<<<< HEAD
          <>
            <input placeholder={qType === 'open' ? 'Juiste antwoord' : 'Juiste getal'} value={correctOpen} onChange={e => setCorrectOpen(e.target.value)} />
            {qType === 'estimate' && (
              <div style={{ marginTop: 8 }}>
                <label style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Tolerantie (%)</label>
                <input type="number" value={tolerancePct} onChange={e => setTolerancePct(+e.target.value)} />
              </div>
            )}
          </>
=======
          <input placeholder={qType === 'open' ? 'Juiste antwoord' : 'Juiste getal'} value={correctOpen} onChange={e => setCorrectOpen(e.target.value)} />
>>>>>>> origin/main
        )}
        <textarea placeholder="💡 Uitleg (optioneel)" value={explanation} onChange={e => setExplanation(e.target.value)} rows={2} style={{ marginTop: 10 }} />
        <div style={{ marginTop: 10 }}>
          <label style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: 6 }}>🖼️ Foto na antwoord (optioneel)</label>
          <input id="q-explanation-image-input" type="file" accept="image/*" onChange={handleExplanationImage} />
          {explanationImagePreview && <img src={explanationImagePreview} alt="uitleg preview" style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 8, marginTop: 10 }} />}
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <div className="grow">
            <label style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Punten</label>
            <input type="number" value={points} onChange={e => setPoints(+e.target.value)} />
          </div>
          <div className="grow">
            <label style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Tijd (s)</label>
            <input type="number" value={time} onChange={e => setTime(+e.target.value)} />
          </div>
        </div>
        <button type="button" className="btn btn-primary" onClick={addQuestion}>+ Vraag toevoegen</button>
      </div>
      {questions.length > 0 && (
        <div className="card">
          <h3>Toegevoegde vragen ({questions.length})</h3>
          {questions.map((q, i) => (
            <div key={i} className="team-row">
              <span><strong>{i + 1}.</strong> [R{q.round_number}] {q.question_text}</span>
            </div>
          ))}
        </div>
      )}
      <button type="button" className="btn btn-success" onClick={saveQuiz} disabled={saving || questions.length === 0}>
        {saving ? 'Bezig...' : `💾 Quiz opslaan (${questions.length})`}
      </button>
    </div>
  );
}
