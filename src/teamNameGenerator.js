// ============================================
// TEAMNAAM-GENERATOR — Droge humor & woordgrappen
// ============================================

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

function portmanteau(a, b) {
  const A = cap(a.trim()), B = cap(b.trim());
  if (A.length < 2 || B.length < 2) return A + B;
  return A.slice(0, Math.ceil(A.length / 2)) + B.slice(Math.floor(B.length / 2)).toLowerCase();
}

function generate(members) {
  const clean = members.map(cap).filter(Boolean);
  if (clean.length === 0) return [];

  const results = [];
  const used = new Set();
  const add = (name) => {
    if (name && !used.has(name) && results.length < 8) {
      used.add(name);
      results.push({ name, emoji: pick(['🍻','🎲','🧠','😎','🤡','👑','🍿','🧩','🎯','🏆']) });
    }
  };

  const a = clean[0];
  const b = clean[1];
  const last = clean[clean.length - 1];

  // 1. Droge constatering
  if (a && b) {
    add(`De ${a}-${b} Dynamiek`);
    add(`${a} & ${b} (en de rest)`);
    add(`Het ${a}-${b} Comité`);
    add(`${a} en ${b} tegen de wereld`);
  }
  if (a) {
    add(`Team ${a} (met tegenzin)`);
    add(`De ${a}-Coalitie`);
    add(`${a} & Co.`);
    add(`Huis ${a}`);
    add(`De Fam. ${a}`);
  }

  // 2. Portmanteau (met echte humor)
  if (a && b) {
    add(`${portmanteau(a, b)} Inc.`);
    add(`De ${portmanteau(a, b)}-show`);
  }

  // 3. Droge/absurdistische namen (universeel)
  add('De Slapeloze Namiddag');
  add('Comité van Twijfel');
  add('Team "We deden maar mee"');
  add('De Verwarde Vergadering');
  add('Het Grote Niets');
  add('De Late Beslissers');
  add('Stichting Chaos');
  add('De Onderonsjes');
  add('De Stille Genieters');
  add('Het Onbekende Genie');
  add('De Halve Antwoorden');
  add('De Gokkers');
  add('De Bier-en-Quiz Brigade');
  add('De Pubquiz-Veteranen');

  // 4. Persoonlijke combo's
  if (a && b && last && clean.length > 2) {
    add(`${a}, ${b} & ${last}`);
    add(`De ${clean.length} Musketiers (maar dan anders)`);
  }

  // 5. "Wie is de baas"
  if (a && b) {
    add(`${a} (met ${b} op de achtergrond)`);
    add(`${b} aan de macht, ${a} doet het werk`);
  }

  // 6. Inside-joke stijl
  add('De Onnodige Commissie');
  add('De Weifelaars');
  add('De Laatkomers');
  add('De Eeuwige Tweede');

  return results;
}

export function generateNames(members) {
  return generate(members);
}