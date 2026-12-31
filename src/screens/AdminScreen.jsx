import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../supabase';
import { playStart, playWin, playJoin, playAllDone, playPerfect, playApplause, playDrumroll } from '../sounds';

const ROUND_LABELS = {
  1: 'Opening',
  2: 'Gevarieerd',
  3: 'Schattingen & Durf',
  4: 'Audio & Specials',
  5: 'Eindsprint',
};

function createClientId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function getSpotifyTrackId(value = '') {
  const s = String(value || '').trim();
  if (!s) return '';
  const uri = s.match(/spotify:track:([A-Za-z0-9]+)/);
  if (uri) return uri[1];
  const url = s.match(/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?track\/([A-Za-z0-9]+)/);
  if (url) return url[1];
  return s;
}

function SpotifyBlindBox({ trackId, value, onChange, editable = false, revealTitle = false }) {
  const cleanId = getSpotifyTrackId(editable ? value : trackId);

  return (
    <div
      style={{
        marginTop: 12,
        padding: 12,
        borderRadius: 10,
        background: 'rgba(30, 215, 96, 0.08)',
        border: '1px solid rgba(30, 215, 96, 0.35)',
      }}
    >
      <div style={{ fontSize: '0.85rem', color: '#86efac', fontWeight: 700, marginBottom: 6 }}>
        🎧 Spotify-audio (blind — titel verborgen)
      </div>

      {editable && (
        <input
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder="Plak Spotify-link, URI of Track ID"
          style={{ marginBottom: cleanId ? 10 : 0 }}
        />
      )}

      {cleanId ? (
        <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', background: '#0f172a' }}>
          <iframe
            title="Spotify speler"
            src={`https://open.spotify.com/embed/track/${cleanId}`}
            width="100%"
            height="80"
            frameBorder="0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            style={{ borderRadius: 10, display: 'block' }}
          />
          {!revealTitle && (
            <>
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 50,
                  background: 'rgba(15, 23, 42, 0.97)',
                  backdropFilter: 'blur(8px)',
                  display: 'flex',
                  alignItems: 'center',
                  paddingLeft: 14,
                  color: '#cbd5e1',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  pointerEvents: 'auto',
                  userSelect: 'none',
                }}
              >
                🔒 Nummer verborgen voor spelers — druk rechts op Play
              </div>
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: 50,
                  left: 0,
                  right: 76,
                  bottom: 0,
                  background: 'rgba(15, 23, 42, 0.97)',
                  pointerEvents: 'auto',
                }}
              />
            </>
          )}
        </div>
      ) : (
        !editable && <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Geen Spotify-track gekoppeld</div>
      )}
    </div>
  );
}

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

function extractStoragePath(publicUrl, bucket) {
  if (!publicUrl || !bucket) return null;
  const marker = `/object/public/${bucket}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length).split('?')[0]);
}

function RoundStandings({ teams = [], roundPointsByTeam = {}, roundNumber }) {
  const sorted = [...teams].sort((a, b) => (b.score || 0) - (a.score || 0));
  const leaderScore = sorted[0]?.score || 0;

  return (
    <div
      className="card"
      style={{
        textAlign: 'left',
        padding: 18,
        marginBottom: 24,
        background: 'rgba(15, 23, 42, 0.92)',
        border: '1px solid rgba(251, 191, 36, 0.45)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ margin: 0, color: '#fbbf24', fontSize: '1.05rem' }}>
          📊 Tussenstand na ronde {roundNumber}
        </h3>
        <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Totaalscore</span>
      </div>

      {sorted.length === 0 ? (
        <p style={{ color: '#94a3b8', margin: 0 }}>Nog geen teams.</p>
      ) : (
        sorted.map((t, idx) => {
          const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
          const roundPts = roundPointsByTeam[t.id] || 0;
          const diff = leaderScore - (t.score || 0);
          return (
            <div
              key={t.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '10px 12px',
                borderRadius: 10,
                marginBottom: idx === sorted.length - 1 ? 0 : 8,
                background: idx === 0 ? 'rgba(251, 191, 36, 0.16)' : 'rgba(30, 41, 59, 0.72)',
                border: idx === 0 ? '1px solid rgba(251, 191, 36, 0.5)' : '1px solid rgba(148, 163, 184, 0.15)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <span style={{ fontSize: '1.15rem', minWidth: 32, textAlign: 'center' }}>{medal}</span>
                <span style={{ fontWeight: 700, fontSize: '1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t.emoji} {t.name}
                </span>
                {t.streak >= 3 && (
                  <span style={{ fontSize: '0.75rem', color: '#fb923c', fontWeight: 700 }}>🔥 {t.streak}</span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
                <span style={{ fontSize: '0.8rem', color: '#34d399', fontWeight: 600 }}>
                  +{roundPts} ronde
                </span>
                {idx > 0 && (
                  <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>-{diff}</span>
                )}
                <span style={{ fontWeight: 900, fontSize: '1.15rem', color: '#ffffff', minWidth: 56, textAlign: 'right' }}>
                  {t.score || 0}
                </span>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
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
          <p style={{ color: '#94a3b8', marginBottom: 16 }}>Vragen aanpassen, volgorde slepen, foto&apos;s, audio &amp; Spotify</p>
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
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [orderDirty, setOrderDirty] = useState(false);
  const [syncRoundsOnSave, setSyncRoundsOnSave] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const questionRefs = useRef({});
  const highlightTimeoutRef = useRef(null);
  const highlightedElRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('questions').select('*').eq('quiz_id', quiz.id).order('position');
    setQuestions(data || []);
    setOrderDirty(false);
    setLoading(false);
  }, [quiz.id]);

  useEffect(() => {
    load();
    return () => {
      if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
    };
  }, [load]);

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

  const moveQuestion = (fromIdx, toIdx) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || toIdx >= questions.length) return;
    setQuestions(prev => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
    setOrderDirty(true);
  };

  const saveOrder = async () => {
    setSavingOrder(true);
    try {
      const results = await Promise.all(
        questions.map((q, idx) => {
          const payload = { position: idx };
          if (syncRoundsOnSave && q.round_number) {
            payload.round_number = q.round_number;
            payload.round_name = ROUND_LABELS[q.round_number] || q.round_name || null;
          }
          return supabase.from('questions').update(payload).eq('id', q.id);
        })
      );
      const failed = results.find(r => r.error);
      if (failed?.error) throw failed.error;
      setOrderDirty(false);
      await load();
    } catch (err) {
      alert('Fout bij opslaan van volgorde: ' + err.message);
    } finally {
      setSavingOrder(false);
    }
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
      if (highlightedElRef.current && highlightedElRef.current !== el) {
        highlightedElRef.current.style.boxShadow = '';
      }
      if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.style.transition = 'box-shadow 0.3s ease';
      el.style.boxShadow = '0 0 0 3px #fbbf24, 0 10px 30px rgba(251, 191, 36, 0.5)';
      highlightedElRef.current = el;
      highlightTimeoutRef.current = setTimeout(() => {
        if (highlightedElRef.current) highlightedElRef.current.style.boxShadow = '';
        highlightedElRef.current = null;
      }, 2000);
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
            💡 Typ een nummer en druk Enter — of sleep vragen aan ⠿ om de volgorde te wijzigen
          </p>
        </div>
      )}

      {orderDirty && (
        <div className="card" style={{ border: '1px solid #fbbf24', marginBottom: 14 }}>
          <p style={{ marginBottom: 8, color: '#fbbf24', fontWeight: 700 }}>
            Volgorde gewijzigd — nog niet opgeslagen
          </p>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#cbd5e1', marginBottom: 10 }}>
            <input
              type="checkbox"
              checked={syncRoundsOnSave}
              onChange={e => setSyncRoundsOnSave(e.target.checked)}
              style={{ width: 'auto', marginBottom: 0 }}
            />
            Rondelabel bij opslaan synchroniseren met huidig rondenummer
          </label>
          <button
            type="button"
            className="btn btn-success"
            disabled={savingOrder}
            onClick={saveOrder}
            style={{ marginBottom: 0 }}
          >
            {savingOrder ? 'Volgorde opslaan...' : '💾 Volgorde opslaan'}
          </button>
        </div>
      )}

      {loading ? (
        <div className="card center">Laden...</div>
      ) : questions.length === 0 ? (
        <div className="card center">Geen vragen.</div>
      ) : (
        questions.map((q, i) => (
          <div
            key={q.id}
            ref={el => { questionRefs.current[q.id] = el; }}
            className="card"
            draggable
            onDragStart={e => {
              setDraggedIndex(i);
              e.dataTransfer?.setData('text/plain', String(i));
            }}
            onDragOver={e => {
              e.preventDefault();
              if (dragOverIndex !== i) setDragOverIndex(i);
            }}
            onDragLeave={() => {
              if (dragOverIndex === i) setDragOverIndex(null);
            }}
            onDrop={e => {
              e.preventDefault();
              const rawFrom = e.dataTransfer?.getData('text/plain');
              const parsedFrom = rawFrom !== '' && rawFrom !== undefined ? Number(rawFrom) : draggedIndex;
              if (Number.isInteger(parsedFrom) && parsedFrom >= 0) moveQuestion(parsedFrom, i);
              setDraggedIndex(null);
              setDragOverIndex(null);
            }}
            onDragEnd={() => {
              setDraggedIndex(null);
              setDragOverIndex(null);
            }}
            style={{
              transition: 'box-shadow 0.2s ease, opacity 0.2s ease',
              opacity: draggedIndex === i ? 0.55 : 1,
              border: dragOverIndex === i ? '2px dashed #fbbf24' : undefined,
              cursor: 'grab',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: 1 }}>
                <span
                  title="Sleep om te verplaatsen"
                  style={{ color: '#94a3b8', fontSize: '1.25rem', userSelect: 'none', paddingTop: 2 }}
                >
                  ⠿
                </span>
                <div style={{ flex: 1 }}>
                  <h3 style={{ marginBottom: 4 }}>
                    {q.round_name ? `[${q.round_name}] ` : q.round_number ? `[R${q.round_number}] ` : ''}#{i + 1}
                  </h3>
                  <p style={{ fontSize: '0.9rem', marginBottom: 6 }}>{q.question_text}</p>
                  <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                    {q.points} pts · {q.time_limit_sec}s · {q.question_type}
                    {q.question_type === 'estimate' && ` (±${q.tolerance_pct ?? 10}%)`}
                    {q.image_url && ' · 📸'}
                    {q.explanation_image_url && ' · 🖼️💡'}
                    {q.audio_url && ' · 🎵'}
                    {q.spotify_track_id && ' · 🎧 Spotify'}
                    {q.explanation && ' · 💡'}
                    {q.image_zoom > 0 && ` · 🔍${q.image_zoom}%`}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ width: 'auto', padding: '6px 10px', marginBottom: 0 }}
                  disabled={i === 0}
                  onClick={() => moveQuestion(i, i - 1)}
                  title="Omhoog"
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ width: 'auto', padding: '6px 10px', marginBottom: 0 }}
                  disabled={i === questions.length - 1}
                  onClick={() => moveQuestion(i, i + 1)}
                  title="Omlaag"
                >
                  ↓
                </button>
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
  const initialOpts = Array.isArray(question.options) && question.options.length > 0
    ? [...question.options, '', '', '', ''].slice(0, 4)
    : ['', '', '', ''];
  const safeInitialCorrect = Math.max(0, Math.min(3, Number(question.correct_index) || 0));

  const [qText, setQText] = useState(question.question_text || '');
  const [qType, setQType] = useState(question.question_type || 'multiple_choice');
  const [roundNumber, setRoundNumber] = useState(question.round_number || 1);
  const [opts, setOpts] = useState(initialOpts);
  const [correct, setCorrect] = useState(safeInitialCorrect);
  const [correctOpen, setCorrectOpen] = useState(question.correct_answer || '');
  const [correctValue, setCorrectValue] = useState(question.correct_value ?? '');
  const [tolerancePct, setTolerancePct] = useState(question.tolerance_pct ?? 10);
  const [points, setPoints] = useState(question.points || 100);
  const [time, setTime] = useState(question.time_limit_sec || 20);
  const [explanation, setExplanation] = useState(question.explanation || '');
  const [explanationImageUrl, setExplanationImageUrl] = useState(question.explanation_image_url || '');
  const [explanationImageFile, setExplanationImageFile] = useState(null);
  const [removedExplanationImageUrl, setRemovedExplanationImageUrl] = useState(null);
  const [imageUrl, setImageUrl] = useState(question.image_url || '');
  const [removedImageUrl, setRemovedImageUrl] = useState(null);
  const [imageZoom, setImageZoom] = useState(question.image_zoom || 0);
  const [imageOffsetX, setImageOffsetX] = useState(question.image_offset_x || 0);
  const [imageOffsetY, setImageOffsetY] = useState(question.image_offset_y || 0);
  const [audioUrl, setAudioUrl] = useState(question.audio_url || '');
  const [removedAudioUrl, setRemovedAudioUrl] = useState(null);
  const [spotifyTrackId, setSpotifyTrackId] = useState(question.spotify_track_id || '');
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

  const cleanupStorageUrl = async (url, bucket) => {
    const path = extractStoragePath(url, bucket);
    if (!path) return;
    await supabase.storage.from(bucket).remove([path]).catch(() => {});
  };

  const save = async () => {
    if (!qText.trim()) { alert('Vul een vraag in'); return; }
    const parsedEstimate = parseFloat(String(correctValue).replace(',', '.'));
    if (qType === 'estimate' && (String(correctValue).trim() === '' || Number.isNaN(parsedEstimate))) {
      alert('Vul een geldig getal in voor de schattingsvraag');
      return;
    }

    setSaving(true);
    try {
      let newImageUrl = imageUrl;
      let newAudioUrl = audioUrl;
      let newExplanationImageUrl = explanationImageUrl;

      if (imageFile) newImageUrl = await uploadFile(imageFile, 'quiz-images');
      if (explanationImageFile) newExplanationImageUrl = await uploadFile(explanationImageFile, 'quiz-images');
      if (audioFile) newAudioUrl = await uploadFile(audioFile, 'quiz-audio');

      const trimmedOpts = opts.map(o => o.trim());
      const boundedCorrect = Math.max(0, Math.min(3, correct));
      const normalizedSpotifyId = getSpotifyTrackId(spotifyTrackId) || null;

      const updates = {
        question_text: qText.trim(),
        question_type: qType,
        round_number: roundNumber,
        round_name: ROUND_LABELS[roundNumber] || null,
        points,
        time_limit_sec: time,
        explanation: explanation.trim() || null,
        explanation_image_url: newExplanationImageUrl || null,
        image_url: newImageUrl || null,
        audio_url: newAudioUrl || null,
        spotify_track_id: normalizedSpotifyId,
        correct_value: qType === 'estimate' ? parsedEstimate : null,
        tolerance_pct: qType === 'estimate' ? tolerancePct : null,
        image_zoom: imageZoom,
        image_offset_x: imageOffsetX,
        image_offset_y: imageOffsetY,
      };

      if (qType === 'multiple_choice') {
        updates.options = trimmedOpts;
        updates.correct_index = boundedCorrect;
        updates.correct_answer = null;
      } else if (qType === 'true_false') {
        updates.options = ['Waar', 'Niet waar'];
        updates.correct_index = correct === 1 ? 1 : 0;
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

      if (removedImageUrl && removedImageUrl !== newImageUrl) {
        await cleanupStorageUrl(removedImageUrl, 'quiz-images');
      }
      if (removedExplanationImageUrl && removedExplanationImageUrl !== newExplanationImageUrl) {
        await cleanupStorageUrl(removedExplanationImageUrl, 'quiz-images');
      }
      if (removedAudioUrl && removedAudioUrl !== newAudioUrl) {
        await cleanupStorageUrl(removedAudioUrl, 'quiz-audio');
      }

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
          <SpotifyBlindBox trackId={spotifyTrackId} revealTitle={false} />
          <div className="question" style={{ fontSize: '1.15rem', marginBottom: 14, marginTop: 12 }}>{qText || '(Vraagtekst)'}</div>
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
          <input type="file" accept="image/*" onChange={e => { setImageFile(e.target.files?.[0] || null); setRemovedImageUrl(null); }} />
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
            <button
              type="button"
              className="btn btn-ghost"
              style={{ marginTop: 8 }}
              onClick={() => { setRemovedImageUrl(imageUrl); setImageUrl(''); setImageFile(null); }}
            >
              Verwijder huidige foto
            </button>
          )}
          {!imageUrl && removedImageUrl && (
            <button
              type="button"
              className="btn btn-ghost"
              style={{ marginTop: 8 }}
              onClick={() => { setImageUrl(removedImageUrl); setRemovedImageUrl(null); }}
            >
              ↩️ Herstel foto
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
          <input type="file" accept="audio/*" onChange={e => { setAudioFile(e.target.files?.[0] || null); setRemovedAudioUrl(null); }} />
          {previewAud && <audio controls src={previewAud} style={{ width: '100%', marginTop: 10 }} />}
          {audioUrl && (
            <button
              type="button"
              className="btn btn-ghost"
              style={{ marginTop: 8 }}
              onClick={() => { setRemovedAudioUrl(audioUrl); setAudioUrl(''); setAudioFile(null); }}
            >
              Verwijder huidig geluid
            </button>
          )}
          {!audioUrl && removedAudioUrl && (
            <button
              type="button"
              className="btn btn-ghost"
              style={{ marginTop: 8 }}
              onClick={() => { setAudioUrl(removedAudioUrl); setRemovedAudioUrl(null); }}
            >
              ↩️ Herstel geluid
            </button>
          )}
        </div>

        <SpotifyBlindBox
          editable
          value={spotifyTrackId}
          onChange={setSpotifyTrackId}
          revealTitle={true}
        />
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
          <input type="file" accept="image/*" onChange={e => { setExplanationImageFile(e.target.files?.[0] || null); setRemovedExplanationImageUrl(null); }} />
          {previewExplanationImg && (
            <img src={previewExplanationImg} alt="uitleg preview" style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 8, marginTop: 10 }} />
          )}
          {(explanationImageUrl || explanationImageFile) && (
            <button
              type="button"
              className="btn btn-ghost"
              style={{ marginTop: 8 }}
              onClick={() => {
                if (explanationImageUrl) setRemovedExplanationImageUrl(explanationImageUrl);
                setExplanationImageUrl('');
                setExplanationImageFile(null);
              }}
            >
              Verwijder huidige uitlegfoto
            </button>
          )}
          {!explanationImageUrl && !explanationImageFile && removedExplanationImageUrl && (
            <button
              type="button"
              className="btn btn-ghost"
              style={{ marginTop: 8 }}
              onClick={() => { setExplanationImageUrl(removedExplanationImageUrl); setRemovedExplanationImageUrl(null); }}
            >
              ↩️ Herstel uitlegfoto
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
  const [options, setOptions] = useState({ speedBonus: true, shuffleQuestions: false, shuffleOptions: false });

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
    setQuizzes(prev => prev.filter(q => q.id !== quiz.id));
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
  const [roundStandingsTeams, setRoundStandingsTeams] = useState([]);
  const [roundPointsByTeam, setRoundPointsByTeam] = useState({});
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [sessionFlags, setSessionFlags] = useState({ speedBonus: true, shuffleQuestions: false, shuffleOptions: false });
  const [showRoundStatus, setShowRoundStatus] = useState(false);
  const [roundJustFinished, setRoundJustFinished] = useState(null);
  const [nextRoundNumber, setNextRoundNumber] = useState(null);
  const [showPause, setShowPause] = useState(false);
  const [showRules, setShowRules] = useState(true);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timeExpired, setTimeExpired] = useState(false);
  const [explanationZoomed, setExplanationZoomed] = useState(false);
  const [allQuestions, setAllQuestions] = useState([]);
  const [dethronedTeam, setDethronedTeam] = useState(null);

  const previousLeaderRef = useRef(null);
  const reviewingIdsRef = useRef(new Set());
  const reviewQueueRef = useRef(Promise.resolve());
  const reviewedAwardRef = useRef(new Map());
  const advancingRef = useRef(false);
  const allDoneSoundPlayedRef = useRef(false);
  const perfectSoundPlayedRef = useRef(false);
  const dethronedTimeoutRef = useRef(null);
  const perfectTimeoutRef = useRef(null);
  const reviewClearTimeoutsRef = useRef(new Set());

  useEffect(() => {
    return () => {
      if (dethronedTimeoutRef.current) clearTimeout(dethronedTimeoutRef.current);
      if (perfectTimeoutRef.current) clearTimeout(perfectTimeoutRef.current);
      reviewClearTimeoutsRef.current.forEach(id => clearTimeout(id));
      reviewClearTimeoutsRef.current.clear();
    };
  }, []);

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
      }

      const { data: ts } = await supabase.from('teams').select('*').eq('session_id', sessionId).order('score', { ascending: false });
      if (cancelled) return;
      setTeams(ts || []);
      if (ts && ts.length > 0) previousLeaderRef.current = ts[0].id;
    })();
    return () => { cancelled = true; };
  }, [sessionId]);

  useEffect(() => {
    if (!showPause && !showRoundStatus) return;
    let cancelled = false;
    (async () => {
      const [{ data: ts }, { data: sessAnswers }] = await Promise.all([
        supabase.from('teams').select('*').eq('session_id', sessionId).order('score', { ascending: false }),
        supabase.from('answers').select('team_id, question_id, points_earned').eq('session_id', sessionId),
      ]);
      if (cancelled) return;

      const roundQuestionIds = new Set(
        allQuestions
          .filter(q => q.round_number === roundJustFinished)
          .map(q => q.id)
      );
      const ptsMap = {};
      (sessAnswers || []).forEach(a => {
        if (roundQuestionIds.has(a.question_id)) {
          ptsMap[a.team_id] = (ptsMap[a.team_id] || 0) + (a.points_earned || 0);
        }
      });

      setRoundStandingsTeams(ts || teams);
      setRoundPointsByTeam(ptsMap);
    })();
    return () => { cancelled = true; };
  }, [showPause, showRoundStatus, sessionId, roundJustFinished, allQuestions, teams]);

  useEffect(() => {
    if (!question) return;
    setTimeLeft(question.time_limit_sec || 20);
    setTimerRunning(true);
    setTimeExpired(false);
    allDoneSoundPlayedRef.current = false;
    perfectSoundPlayedRef.current = false;
    if (perfectTimeoutRef.current) {
      clearTimeout(perfectTimeoutRef.current);
      perfectTimeoutRef.current = null;
    }
    setAnswers([]);
    setExplanationZoomed(false);
    advancingRef.current = false;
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

      setTeams(prev => {
        if (reviewingIdsRef.current.size === 0) return ts || [];
        return (ts || []).map(row => {
          const local = prev.find(p => p.id === row.id);
          return local && reviewingIdsRef.current.has(row.id) ? local : row;
        });
      });

      setAnswers(prev => {
        if (reviewingIdsRef.current.size === 0) return ans || [];
        return (ans || []).map(row => {
          const local = prev.find(p => p.id === row.id);
          return local && reviewingIdsRef.current.has(row.id) ? local : row;
        });
      });

      if (ts && ts.length > 0 && previousLeaderRef.current && ts[0].id !== previousLeaderRef.current) {
        const oldLeader = ts.find(t => t.id === previousLeaderRef.current);
        if (oldLeader) {
          setDethronedTeam(oldLeader.name);
          if (dethronedTimeoutRef.current) clearTimeout(dethronedTimeoutRef.current);
          dethronedTimeoutRef.current = setTimeout(() => setDethronedTeam(null), 5000);
        }
        previousLeaderRef.current = ts[0].id;
      }

      const total = ts?.length || 0;
      const answered = ans?.length || 0;

      if (total > 0 && answered >= total) {
        setTimerRunning(false);
        if (!allDoneSoundPlayedRef.current) {
          playAllDone();
          allDoneSoundPlayedRef.current = true;
        }
        if (!perfectSoundPlayedRef.current) {
          const allCorrect = (ans || []).every(a => a.is_correct);
          if (allCorrect && (ans || []).length > 0) {
            perfectSoundPlayedRef.current = true;
            perfectTimeoutRef.current = setTimeout(() => {
              if (!cancelled) {
                playPerfect();
                playApplause();
              }
            }, 400);
          }
        }
      }
    }, 1000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [sessionId, question?.id]);

  const reviewOpenAnswer = (ans, approve) => {
    if (!ans || !question) return;

    reviewQueueRef.current = reviewQueueRef.current.then(async () => {
      const { data: freshTeam } = await supabase
        .from('teams')
        .select('*')
        .eq('id', ans.team_id)
        .single();
      const teamRow = freshTeam || teams.find(t => t.id === ans.team_id);
      if (!teamRow) return;

      reviewingIdsRef.current.add(ans.id);
      reviewingIdsRef.current.add(teamRow.id);

      const basePoints = question.points || 100;
      const limitMs = Math.max(1000, (question.time_limit_sec || 20) * 1000);
      const responseMs = ans.response_ms || limitMs;

      const prevTracked = reviewedAwardRef.current.get(ans.id);
      const prevAwardedPoints = prevTracked ? prevTracked.points : (ans.points_earned || 0);
      const prevStreakBeforeReview = prevTracked ? prevTracked.streakBefore : (teamRow.streak || 0);

      let newPoints = 0;
      let speedPct = 0;
      let nextStreak = teamRow.streak || 0;

      if (approve) {
        speedPct = sessionFlags.speedBonus
          ? Math.max(0, Math.min(50, Math.round(((limitMs - responseMs) / limitMs) * 50)))
          : 0;
        nextStreak = (teamRow.streak || 0) + 1;
        const streakBonus = nextStreak > 0 && nextStreak % 3 === 0 ? Math.round(basePoints * 0.5) : 0;
        newPoints = Math.round(basePoints * (1 + speedPct / 100)) + streakBonus;
      } else {
        nextStreak = prevTracked && ans.is_correct ? prevStreakBeforeReview : 0;
      }

      const deltaPoints = newPoints - prevAwardedPoints;
      const nextScore = Math.max(0, (teamRow.score || 0) + deltaPoints);

      const patch = {
        is_correct: approve,
        review_status: approve ? 'approved' : 'rejected',
        points_earned: newPoints,
        speed_bonus_pct: speedPct,
      };

      try {
        let { error } = await supabase.from('answers').update(patch).eq('id', ans.id);
        if (error && /review_status/i.test(error.message || '')) {
          const fallback = { ...patch };
          delete fallback.review_status;
          ({ error } = await supabase.from('answers').update(fallback).eq('id', ans.id));
        }
        if (error) { alert('Fout bij beoordelen: ' + error.message); return; }

        await supabase.from('teams').update({ score: nextScore, streak: nextStreak }).eq('id', teamRow.id);
        reviewedAwardRef.current.set(ans.id, {
          points: newPoints,
          streakBefore: approve ? (teamRow.streak || 0) : nextStreak,
        });

        setAnswers(prev => prev.map(item => (item.id === ans.id ? { ...item, ...patch } : item)));
        setTeams(prev => prev.map(item => (item.id === teamRow.id ? { ...item, score: nextScore, streak: nextStreak } : item)));
      } finally {
        const timeoutId = setTimeout(() => {
          reviewingIdsRef.current.delete(ans.id);
          reviewingIdsRef.current.delete(teamRow.id);
          reviewClearTimeoutsRef.current.delete(timeoutId);
        }, 1500);
        reviewClearTimeoutsRef.current.add(timeoutId);
      }
    });
  };

  const nextQuestion = useCallback(async () => {
    if (advancingRef.current || !question) return;
    advancingRef.current = true;
    setTimerRunning(false);
    setExplanationZoomed(false);

    try {
      const next = currentIndex + 1;
      if (!allQuestions || next >= allQuestions.length) {
        await supabase.from('sessions').update({ status: 'finished', finished_at: new Date().toISOString() }).eq('id', sessionId);
        onFinish();
        return;
      }

      const currentRound = question.round_number;
      const nextRound = allQuestions[next].round_number;

      if (currentRound && nextRound && nextRound !== currentRound) {
        setRoundJustFinished(currentRound);
        setNextRoundNumber(nextRound);
        if (currentRound === 3) {
          setShowPause(true);
        } else {
          setShowRoundStatus(true);
        }
        await supabase.from('sessions').update({ status: 'round_end' }).eq('id', sessionId);
        return;
      }

      await supabase.from('sessions').update({ current_question_index: next }).eq('id', sessionId);
      setCurrentIndex(next);
      setQuestion(allQuestions[next]);
      const { data: ts } = await supabase.from('teams').select('*').eq('session_id', sessionId).order('score', { ascending: false });
      setTeams(ts || []);
    } finally {
      advancingRef.current = false;
    }
  }, [allQuestions, currentIndex, onFinish, question, sessionId]);

  if (!question) return <div className="card">Laden...</div>;

  if (showRules) {
    return (
      <div className="podium-overlay" style={{ padding: '24px 16px' }}>
        <div className="confetti">🎉✨🎊</div>
        <div className="title" style={{ fontSize: '2.2rem', marginBottom: 6 }}>Spelregels &amp; Hulplijnen</div>
        <p style={{ color: '#cbd5e1', textAlign: 'center', marginBottom: 20, fontSize: '1rem' }}>
          Lees dit even samen door voordat we beginnen!
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 12,
            maxWidth: 920,
            margin: '0 auto 20px auto',
          }}
        >
          <div className="card" style={{ marginBottom: 0, border: '1px solid rgba(52, 211, 153, 0.4)' }}>
            <h3 style={{ marginBottom: 6, color: '#34d399' }}>✅ Punten &amp; Streak</h3>
            <p style={{ color: '#e2e8f0', fontSize: '0.9rem', lineHeight: 1.5, margin: 0 }}>
              Elk goed antwoord levert punten op. <strong>3 vragen op rij goed?</strong> Dan pak je <strong>+50% streak-bonus</strong>!
            </p>
          </div>

          <div className="card" style={{ marginBottom: 0, border: '1px solid rgba(251, 191, 36, 0.4)' }}>
            <h3 style={{ marginBottom: 6, color: '#fbbf24' }}>⚡ Snelheidsbonus</h3>
            <p style={{ color: '#e2e8f0', fontSize: '0.9rem', lineHeight: 1.5, margin: 0 }}>
              Status: <strong>{sessionFlags.speedBonus ? 'AAN' : 'UIT'}</strong>. Hoe sneller je drukt bij een goed antwoord, hoe hoger je bonus (tot +50%).
            </p>
          </div>

          <div className="card" style={{ marginBottom: 0, border: '1px solid rgba(168, 85, 247, 0.4)' }}>
            <h3 style={{ marginBottom: 6, color: '#c084fc' }}>🃏 Joker (1× per team)</h3>
            <p style={{ color: '#e2e8f0', fontSize: '0.9rem', lineHeight: 1.5, margin: 0 }}>
              Zet je in vóór je antwoord geeft. Goed = <strong>1,5× punten</strong>. Fout = toch <strong>50% vangnet</strong>!
            </p>
          </div>

          <div className="card" style={{ marginBottom: 0, border: '1px solid rgba(59, 130, 246, 0.45)' }}>
            <h3 style={{ marginBottom: 6, color: '#60a5fa' }}>✂️ 50/50 (1× per team)</h3>
            <p style={{ color: '#e2e8f0', fontSize: '0.9rem', lineHeight: 1.5, margin: 0 }}>
              Alleen bij <strong>meerkeuzevragen</strong>. Streept direct <strong>2 foute antwoorden</strong> weg op je scherm.
            </p>
          </div>

          <div className="card" style={{ marginBottom: 0, border: '1px solid rgba(249, 115, 22, 0.4)' }}>
            <h3 style={{ marginBottom: 6, color: '#fb923c' }}>🎯 Schattingsvragen</h3>
            <p style={{ color: '#e2e8f0', fontSize: '0.9rem', lineHeight: 1.5, margin: 0 }}>
              Vul een getal in. Zit je binnen de toegestane afwijking? Dan is hij gewoon goed!
            </p>
          </div>

          <div className="card" style={{ marginBottom: 0, border: '1px solid rgba(236, 72, 153, 0.4)' }}>
            <h3 style={{ marginBottom: 6, color: '#f472b6' }}>🎧 Open / Audio-vragen</h3>
            <p style={{ color: '#e2e8f0', fontSize: '0.9rem', lineHeight: 1.5, margin: 0 }}>
              Typ het antwoord in. De host keurt daarna handmatig goed of af — kleine typfoutjes worden dus niet afgestraft.
            </p>
          </div>
        </div>

        <div className="card center" style={{ maxWidth: 420, margin: '0 auto' }}>
          <button
            type="button"
            className="btn btn-success"
            style={{ fontSize: '1.1rem', padding: '14px 20px', marginBottom: 0 }}
            onClick={async () => {
              setShowRules(false);
              playStart();
              await supabase.from('sessions').update({ current_question_index: 0 }).eq('id', sessionId);
            }}
          >
            🚀 Start de quiz!
          </button>
        </div>
      </div>
    );
  }

  if (showPause) {
    const finishedLabel = ROUND_LABELS[roundJustFinished] ? ` — ${ROUND_LABELS[roundJustFinished]}` : '';
    const nextLabel = ROUND_LABELS[nextRoundNumber] ? ` — ${ROUND_LABELS[nextRoundNumber]}` : '';
    return (
      <div style={{ maxWidth: 740, margin: '40px auto', textAlign: 'center', color: '#f8fafc' }}>
        <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#ffffff', marginBottom: 10 }}>
          ☕ Pauze — Ronde {roundJustFinished}{finishedLabel} afgerond
        </div>
        <p style={{ color: '#e2e8f0', fontSize: '1.05rem', marginBottom: 22 }}>
          Hierna volgt ronde {nextRoundNumber}{nextLabel}. De spelers wachten tot jij op start drukt.
        </p>
        <RoundStandings
          teams={roundStandingsTeams.length > 0 ? roundStandingsTeams : teams}
          roundPointsByTeam={roundPointsByTeam}
          roundNumber={roundJustFinished}
        />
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
            ⚡ Start ronde {nextRoundNumber}{nextLabel}!
          </button>
        </div>
      </div>
    );
  }

  if (showRoundStatus) {
    const finishedLabel = ROUND_LABELS[roundJustFinished] ? ` — ${ROUND_LABELS[roundJustFinished]}` : '';
    const nextLabel = ROUND_LABELS[nextRoundNumber] ? ` — ${ROUND_LABELS[nextRoundNumber]}` : '';
    return (
      <div style={{ maxWidth: 740, margin: '40px auto', textAlign: 'center', color: '#f8fafc' }}>
        <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#ffffff', marginBottom: 10 }}>
          🏁 Ronde {roundJustFinished}{finishedLabel} afgerond
        </div>
        <p style={{ color: '#e2e8f0', fontSize: '1.05rem', marginBottom: 22 }}>
          Volgende ronde: ronde {nextRoundNumber}{nextLabel}. De spelers wachten op jouw startknop.
        </p>
        <RoundStandings
          teams={roundStandingsTeams.length > 0 ? roundStandingsTeams : teams}
          roundPointsByTeam={roundPointsByTeam}
          roundNumber={roundJustFinished}
        />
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
            ⚡ Start ronde {nextRoundNumber}{nextLabel}!
          </button>
        </div>
      </div>
    );
  }

  const answeredTeamIds = answers.map(a => a.team_id);
  const totalTeams = teams.length;
  const answeredCount = answeredTeamIds.length;
  const allTeamsAnswered = totalTeams > 0 && answeredCount >= totalTeams;
  const canAdvance = totalTeams === 0 || allTeamsAnswered || timeExpired;
  const correctLetter = String.fromCharCode(65 + (question.correct_index || 0));

  const missingTeams = teams.filter(t => !answeredTeamIds.includes(t.id));
  const fastestAnswer = answers.length > 0
    ? answers.reduce((prev, curr) => (curr.response_ms < prev.response_ms ? curr : prev))
    : null;

  const roundColors = {
    1: { bg: 'rgba(16, 185, 129, 0.15)', border: 'rgba(16, 185, 129, 0.5)', emoji: '1️⃣' },
    2: { bg: 'rgba(59, 130, 246, 0.15)', border: 'rgba(59, 130, 246, 0.5)', emoji: '2️⃣' },
    3: { bg: 'rgba(249, 115, 22, 0.15)', border: 'rgba(249, 115, 22, 0.5)', emoji: '3️⃣' },
    4: { bg: 'rgba(168, 85, 247, 0.15)', border: 'rgba(168, 85, 247, 0.5)', emoji: '4️⃣' },
    5: { bg: 'rgba(236, 72, 153, 0.15)', border: 'rgba(236, 72, 153, 0.5)', emoji: '5️⃣' },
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
              </div>
            )}
            {question.audio_url && (
              <div style={{ marginBottom: 10 }}>
                <audio controls src={question.audio_url} style={{ width: '100%' }} />
              </div>
            )}
            {question.spotify_track_id && (
              <SpotifyBlindBox
                trackId={question.spotify_track_id}
                revealTitle={allTeamsAnswered || timeExpired}
              />
            )}
            <div className="question" style={{ fontSize: '1.1rem', marginBottom: 10, marginTop: 10 }}>{question.question_text}</div>
            {question.question_type === 'estimate' ? (
              <div className="center">
                <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Spelers voeren een getal in (±{question.tolerance_pct ?? 10}%)</p>
              </div>
            ) : question.question_type === 'open' ? (
              <div className="center">
                <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Open vraag — keur antwoorden rechts goed of af</p>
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
                    background: (allTeamsAnswered || timeExpired) && i === question.correct_index ? 'linear-gradient(180deg, #22c55e, #15803d)' : undefined,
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
                ) : question.question_type === 'open' ? (
                  <p style={{ fontWeight: 700, color: '#34d399', fontSize: '0.9rem' }}>
                    ✅ Verwacht antwoord: <strong>{question.correct_answer || '(handmatig beoordelen)'}</strong>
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
                  <div style={{ marginTop: 10 }}>
                    <div
                      style={{
                        overflow: 'hidden',
                        borderRadius: 8,
                        maxHeight: explanationZoomed ? 460 : 280,
                        cursor: explanationZoomed ? 'zoom-out' : 'zoom-in',
                        background: 'rgba(15, 23, 42, 0.6)',
                      }}
                      onClick={() => setExplanationZoomed(prev => !prev)}
                      title="Klik om te zoomen"
                    >
                      <img
                        src={question.explanation_image_url}
                        alt="uitleg"
                        style={{
                          width: '100%',
                          maxHeight: explanationZoomed ? 460 : 280,
                          objectFit: 'contain',
                          transform: explanationZoomed ? 'scale(1.8)' : 'scale(1)',
                          transformOrigin: 'center center',
                          transition: 'transform 0.25s ease, max-height 0.25s ease',
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ width: 'auto', padding: '4px 10px', fontSize: '0.75rem', marginTop: 6, marginBottom: 0 }}
                      onClick={() => setExplanationZoomed(prev => !prev)}
                    >
                      {explanationZoomed ? '🔎 Verkleinen' : '🔍 Vergroot antwoordfoto'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <button type="button" className="btn btn-success" onClick={nextQuestion} disabled={!canAdvance} style={{ padding: '10px 14px', fontSize: '0.9rem', marginBottom: 0 }}>
            {allTeamsAnswered
              ? '➡️ Volgende vraag (iedereen is klaar)'
              : timeExpired
                ? '➡️ Volgende vraag (tijd verstreken)'
                : `⏳ Wachten op teams (${answeredCount}/${totalTeams})`}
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
                const isPending = a?.review_status === 'pending';
                const status = a ? (isPending ? '🎧' : a.is_correct ? '✅' : '❌') : '⏳';
                const bg = a
                  ? (isPending ? 'rgba(251,191,36,0.22)' : a.is_correct ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)')
                  : 'rgba(148,163,184,0.15)';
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
                            : question.question_type === 'open'
                              ? `🎧 ${a.answer_value || ''}`
                              : `Keuze: ${String.fromCharCode(65 + a.answer_index)}`}
                          {' · '}
                          <span style={{ color: '#fbbf24' }}>+{a.points_earned} pt</span>
                          {sessionFlags.speedBonus && a.speed_bonus_pct > 0 && <span style={{ color: '#34d399' }}> ⚡{a.speed_bonus_pct}%</span>}
                        </span>
                        <span style={{ color: '#94a3b8' }}>{Math.round(a.response_ms / 100) / 10}s</span>
                      </div>
                    )}
                    {question.question_type === 'open' && a && (
                      <div style={{ marginTop: 6 }}>
                        {question.correct_answer && (
                          <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginBottom: 4 }}>
                            Verwacht: {question.correct_answer}
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-success"
                            style={{ padding: '4px 10px', fontSize: '0.75rem', marginBottom: 0 }}
                            onClick={() => reviewOpenAnswer(a, true)}
                          >
                            ✅ Goedkeuren
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger"
                            style={{ padding: '4px 10px', fontSize: '0.75rem', marginBottom: 0 }}
                            onClick={() => reviewOpenAnswer(a, false)}
                          >
                            ❌ Afkeuren
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Podium({ sessionId }) {
  const [teams, setTeams] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [revealIndex, setRevealIndex] = useState(-1);
  const [showWinner, setShowWinner] = useState(false);
  const startedSessionRef = useRef(null);
  const applauseTimeoutRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const loadTeams = async () => {
      const { data, error } = await supabase
        .from('teams')
        .select('*')
        .eq('session_id', sessionId)
        .order('score', { ascending: false });
      if (cancelled) return;
      if (error) {
        setLoadError(error.message || 'Kon eindstand niet laden');
        setLoaded(true);
        return;
      }
      setLoadError('');
      setTeams(data || []);
      setLoaded(true);
    };
    loadTeams();
    const interval = setInterval(loadTeams, 2500);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [sessionId]);

  useEffect(() => {
    if (!loaded) return;
    if (teams.length === 0) {
      setShowWinner(true);
      return;
    }
    if (startedSessionRef.current === sessionId) return;
    startedSessionRef.current = sessionId;

    if (teams.length === 1) {
      setRevealIndex(0);
      setShowWinner(true);
      playWin();
      applauseTimeoutRef.current = setTimeout(() => playApplause(), 400);
      return;
    }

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
        applauseTimeoutRef.current = setTimeout(() => playApplause(), 500);
      }
    }, 1000);

    const safetyTimeout = setTimeout(() => {
      clearInterval(interval);
      setRevealIndex(0);
      setShowWinner(true);
    }, Math.max(2500, teams.length * 1000 + 1200));

    return () => {
      clearInterval(interval);
      clearTimeout(safetyTimeout);
      if (applauseTimeoutRef.current) clearTimeout(applauseTimeoutRef.current);
    };
  }, [loaded, teams, sessionId]);

  if (!loaded) {
    return (
      <div className="card center" style={{ padding: 30 }}>
        <p style={{ fontSize: '2rem', marginBottom: 10 }}>🥁</p>
        <p style={{ fontSize: '1.2rem', color: '#fbbf24', fontWeight: 700 }}>De uitslag komt eraan...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="card center" style={{ padding: 24 }}>
        <p style={{ color: '#f87171', fontWeight: 700 }}>Kon uitslag niet laden: {loadError}</p>
      </div>
    );
  }

  if (teams.length === 0) {
    return (
      <div className="card center" style={{ padding: 24 }}>
        <p style={{ color: '#94a3b8' }}>Geen teams gevonden voor deze sessie.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="confetti">🎉✨🎊</div>
      <h2 style={{ textAlign: 'center', marginBottom: 20 }}>🏆 Einduitslag</h2>

      {!showWinner && (
        <div className="card center" style={{ padding: 24, marginBottom: 16 }}>
          <p style={{ fontSize: '1.6rem', marginBottom: 6 }}>🥁</p>
          <p style={{ fontSize: '1.1rem', color: '#fbbf24', fontWeight: 700 }}>Tromgeroffel...</p>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 12, minHeight: 220, flexWrap: 'wrap' }}>
        {teams.map((t, i) => {
          if (i > revealIndex && !showWinner) return null;
          const isFirst = i === 0;
          const isSecond = i === 1;
          const isThird = i === 2;
          const height = isFirst ? 240 : isSecond ? 180 : isThird ? 140 : 100;
          const bg = isFirst ? '#fbbf24' : isSecond ? '#94a3b8' : isThird ? '#d97706' : '#475569';
          const medal = isFirst ? '🥇' : isSecond ? '🥈' : isThird ? '🥉' : `#${i + 1}`;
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
              <div style={{ fontSize: isFirst ? '1.8rem' : '1.4rem', fontWeight: 900, color: '#0f172a' }}>{t.score || 0}</div>
              <div style={{ fontSize: isFirst ? '2rem' : '1.2rem' }}>{medal}</div>
            </div>
          );
        })}
      </div>

      {showWinner && teams[0] && (
        <div className="card center" style={{ marginTop: 20, background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.3), rgba(245, 158, 11, 0.2))', border: '1px solid #fbbf24' }}>
          <p style={{ fontSize: '1.5rem', marginBottom: 8 }}>🎉 GEFELICITEERD! 🎉</p>
          <p style={{ fontSize: '1.3rem', fontWeight: 800 }}>👑 {teams[0].emoji} {teams[0].name} wint!</p>
          <p style={{ fontSize: '1.1rem', color: '#fbbf24', marginTop: 8 }}>Score: {teams[0].score || 0} punten</p>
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
  const [spotifyTrackId, setSpotifyTrackId] = useState('');
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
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
    setImageFile(e.target.files?.[0] || null);
  };

  const handleExplanationImage = (e) => {
    setExplanationImageFile(e.target.files?.[0] || null);
  };

  const moveDraftQuestion = (fromIdx, toIdx) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || toIdx >= questions.length) return;
    setQuestions(prev => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
  };

  const removeDraftQuestion = (idx) => {
    setQuestions(prev => prev.filter((_, i) => i !== idx));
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
      qo = { question_text: qText.trim(), options: [], correct_index: 0, correct_value: num, tolerance_pct: tolerancePct, points, time_limit_sec: time, question_type: 'estimate' };
    }

    setQuestions(prev => [
      ...prev,
      {
        id: createClientId(),
        ...qo,
        imageFile,
        explanation: explanation.trim(),
        explanationImageFile,
        spotify_track_id: getSpotifyTrackId(spotifyTrackId) || null,
        category,
        round_number: roundNumber,
        round_name: ROUND_LABELS[roundNumber] || null,
      },
    ]);
    setQText('');
    setOpts(['', '', '', '']);
    setCorrect(0);
    setCorrectOpen('');
    setExplanation('');
    setSpotifyTrackId('');
    setImageFile(null);
    setExplanationImageFile(null);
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
          spotify_track_id: q.spotify_track_id || null,
          explanation: q.explanation || null,
          explanation_image_url: explanationImageUrl,
          category: q.category || category,
          round_number: q.round_number || 1,
          round_name: q.round_name || ROUND_LABELS[q.round_number || 1],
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
        <SpotifyBlindBox
          editable
          value={spotifyTrackId}
          onChange={setSpotifyTrackId}
          revealTitle={true}
        />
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
          <>
            <input placeholder={qType === 'open' ? 'Juiste antwoord' : 'Juiste getal'} value={correctOpen} onChange={e => setCorrectOpen(e.target.value)} />
            {qType === 'estimate' && (
              <div style={{ marginTop: 8 }}>
                <label style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Tolerantie (%)</label>
                <input type="number" value={tolerancePct} onChange={e => setTolerancePct(+e.target.value)} />
              </div>
            )}
          </>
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
          <p style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: 10 }}>
            Sleep aan ⠿ of gebruik ↑/↓ om de volgorde te bepalen
          </p>
          {questions.map((q, i) => (
            <div
              key={q.id}
              className="team-row"
              draggable
              onDragStart={e => {
                setDraggedIndex(i);
                e.dataTransfer?.setData('text/plain', String(i));
              }}
              onDragOver={e => {
                e.preventDefault();
                if (dragOverIndex !== i) setDragOverIndex(i);
              }}
              onDragLeave={() => {
                if (dragOverIndex === i) setDragOverIndex(null);
              }}
              onDrop={e => {
                e.preventDefault();
                const rawFrom = e.dataTransfer?.getData('text/plain');
                const parsedFrom = rawFrom !== '' && rawFrom !== undefined ? Number(rawFrom) : draggedIndex;
                if (Number.isInteger(parsedFrom) && parsedFrom >= 0) moveDraftQuestion(parsedFrom, i);
                setDraggedIndex(null);
                setDragOverIndex(null);
              }}
              onDragEnd={() => {
                setDraggedIndex(null);
                setDragOverIndex(null);
              }}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
                opacity: draggedIndex === i ? 0.55 : 1,
                border: dragOverIndex === i ? '1px dashed #fbbf24' : undefined,
                cursor: 'grab',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
                <span style={{ color: '#94a3b8', userSelect: 'none' }}>⠿</span>
                <span><strong>{i + 1}.</strong> [R{q.round_number}] {q.question_text}</span>
              </span>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ width: 'auto', padding: '4px 8px', marginBottom: 0 }}
                  disabled={i === 0}
                  onClick={() => moveDraftQuestion(i, i - 1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ width: 'auto', padding: '4px 8px', marginBottom: 0 }}
                  disabled={i === questions.length - 1}
                  onClick={() => moveDraftQuestion(i, i + 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ width: 'auto', padding: '4px 8px', marginBottom: 0 }}
                  onClick={() => removeDraftQuestion(i)}
                >
                  🗑️
                </button>
              </div>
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