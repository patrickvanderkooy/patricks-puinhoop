const ADJ = ['Knettergekke','Verwarde','Dolende','Chagrijnige','Dappere','Verstrooide','Luie','Slimme','Gekke','Vrolijke','Stoute','Zoete','Snelle','Trage','Lachende','Stille','Lawaaierige','Vergetende','Denkende','Vliegende','Dansende','Zingende','Huppelende','Kruipende','Dromerige','Slome','Razende','Briljante','Piepende','Krakende','Sissende','Brommende','Hikkende','Kwijlende','Snurkende','Fluitende','Hollende'];
const ANIMALS = ['Aap','Ezel','Pinguïn','Panda','Jaguar','Tijger','Leeuw','Krokodil','Nijlpaard','Olifant','Giraf','Zebra','Kameel','Struisvogel','Eend','Kip','Varken','Schaap','Geit','Koe','Paard','Hond','Kat','Konijn','Hamster','Muis','Rat','Mol','Egel','Das','Wasbeer','Vos','Beer','Wolf','Uil','Arend','Valk','Specht','Ekster','Kraai','Merel','Kikker','Pad','Slak','Bij','Wesp','Mier','Vlinder','Libelle','Sprinkhaan','Krab','Octopus','Zeehond','Dolfijn','Walvis','Haai','Zalm','Kalkoen','Lama','Alpaca','Flamingo','Papegaai','Toekan','Luiaard'];
const JOBS = ['Verloskundige','Bakker','Slager','Visser','Boer','Tuinman','Postbode','Leraar','Dokter','Tandarts','Kapper','Kok','Ober','Chauffeur','Piloot','Treinmachinist','Brandweerman','Politieagent','Boekhouder','Advocaat','Rechter','Burgemeester','Dominee','Schilder','Loodgieter','Elektricien','Metselaar','Timmerman','Monteur','Fietsenmaker','Bloemist','Visboer','Kaasboer','Aannemer','Programmeur','Designer','Journalist','Acteur','Zanger','Danser','Fotograaf','Regisseur'];
const OBJECTS = ['Pindakaas','Vlaai','Stofzuiger','Wasmachine','Fietspomp','Lepel','Vork','Bord','Beker','Theepot','Toetsenbord','Muis','Lamp','Kaars','Kussen','Deken','Bank','Stoel','Tafel','Kast','Deur','Raam','Trap','Schommel','Trampoline','Kruiwagen','Bezem','Dweil','Emmer','Gieter','Paraplu','Zonnebril','Sleutel','Portemonnee','Tas','Koffer','Fietsbel','Claxon','Tosti-ijzer','Wafelijzer'];
const VIBES = ['Show','Club','Bende','Squad','Crew','Gang','Horde','Meute','Kliek','Clan','Posse','Team','Gilde','Brigade','Garde','Compagnie','Regiment','Divisie'];
const EMOJIS = ['🦁','🐸','🦊','🐯','🐼','🦉','🐙','🦄','🐝','🦋','🐢','🐬','🦈','🐺','🦝','🐹','🐰','🐨','🐷','🐮','🐵','🦒','🦓','🦔','🦦','🦥','🦩','🦜','🐧','🐳','🐊','🦖','🐉','🦅','🍕','🍔','🍟','🌮','🍩','🍪','🍰','🍫','🍿','🎪','🎭','🎨','🎬','🎤','🎸','🥁','🎯','🎲','🎰','🚀','🛸','🚁','🚂','🚜','👑','🎩','🧙','🦸','🤡','👻','🤖','👽','🐲','🧚'];

const pick = a => a[Math.floor(Math.random() * a.length)];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
function portmanteau(a, b) {
  const A = a.trim(), B = b.trim();
  if (A.length < 2 || B.length < 2) return cap(A + B);
  return cap(A.slice(0, Math.ceil(A.length/2)) + B.slice(Math.floor(B.length/2)));
}

function styleFusion(m) {
  const c = m.map(cap), first = c[0], last = c[c.length - 1];
  const fused = c.length === 1 ? first : portmanteau(first, last);
  const adj = pick(ADJ), animal = pick(ANIMALS);
  return { name: pick([`${fused} de ${adj} ${animal}`, `De ${adj} ${fused}-${animal}`, `${fused} en de ${adj} ${animal}`, `Het ${fused}-${animal}-comité`]), emoji: pick(EMOJIS) };
}
function styleAbsurd() {
  const adj = pick(ADJ), animal = pick(ANIMALS), job = pick(JOBS);
  return { name: pick([`De ${adj} ${animal}`, `De ${adj} ${job}`, `Het ${adj} ${animal}-${job}`, `De ${animal} met het ${job}-diploma`]), emoji: pick(EMOJIS) };
}
function styleVersus(m) {
  const first = cap(m[0]), obj = pick(OBJECTS), animal = pick(ANIMALS);
  return { name: pick([`${first} versus de ${animal}`, `${first} en de ${obj}`, `${first} vs. de ${obj}`, `De Grote ${first}-${obj} Show`, `${first} contra de ${animal}s`, `De ${obj} van ${first}`]), emoji: pick(EMOJIS) };
}
function styleTV(m) {
  const c = m.map(cap), first = c[0], last = c[c.length - 1], vibe = pick(VIBES);
  return { name: pick([`De ${first} & ${last} ${vibe}`, `The Real ${vibe} van ${first}`, `Kampioenen van de ${vibe}`, `${first} Presenteert: De ${vibe}`, `Late Night met ${first}`, `${first} en ${last} Draaien Door`, `De ${vibe} van ${first}`]), emoji: pick(EMOJIS) };
}

export function generateNames(members) {
  const clean = members.map(x => x.trim()).filter(Boolean);
  if (clean.length === 0) return [];
  const results = [], used = new Set();
  const styles = [styleFusion, styleAbsurd, styleVersus, styleTV];
  let attempts = 0;
  while (results.length < 8 && attempts < 200) {
    attempts++;
    const r = styles[Math.floor(Math.random() * styles.length)](clean);
    if (!used.has(r.name)) { used.add(r.name); results.push(r); }
  }
  return results;
}