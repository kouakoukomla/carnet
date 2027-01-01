// Règles communes à la page et au serveur : dates, périodes, coches, modifications.
// Un jour s'écrit « 2026-12-30 », un mois « 2026-12 », une année « 2026 ».

export const RYTHMES = {
  jour: "Chaque jour",
  semaine: "Chaque semaine",
  mois: "Chaque mois",
  an: "Chaque année",
  unique: "À atteindre une fois",
};
export const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

const p2 = (n) => String(n).padStart(2, "0");

// ---------- dates ----------
export const cleDuJour = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const aujourdhui = () => cleDuJour(new Date());
// À midi : un changement d'heure ne fait jamais glisser le jour.
export function versDate(jour) {
  const [a, m, j] = jour.split("-").map(Number);
  return new Date(a, m - 1, j || 1, 12);
}
export function decaler(jour, n) {
  const d = versDate(jour);
  d.setDate(d.getDate() + n);
  return cleDuJour(d);
}
export function decalerMois(mois, n) {
  const [a, m] = mois.split("-").map(Number);
  const d = new Date(a, m - 1 + n, 1, 12);
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`;
}
export const lundiDe = (jour) => decaler(jour, -((versDate(jour).getDay() + 6) % 7));
export const joursDuMois = (annee, mois) => new Date(annee, mois, 0).getDate();
export const joursDeLAnnee = (annee) => (new Date(annee, 1, 29).getMonth() === 1 ? 366 : 365);
export function numeroDuJour(jour) {
  const [a, m, j] = jour.split("-").map(Number);
  let n = j;
  for (let i = 1; i < m; i++) n += joursDuMois(a, i);
  return n;
}

// ---------- écriture des dates ----------
export const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const quantieme = (j) => (j === 1 ? "1er" : String(j));
export function direJour(jour, { semaine = true, annee = true } = {}) {
  const d = versDate(jour);
  return [semaine && JOURS[d.getDay()], quantieme(d.getDate()), MOIS[d.getMonth()], annee && d.getFullYear()].filter(Boolean).join(" ");
}
export function direMois(mois) {
  const [a, m] = mois.split("-").map(Number);
  return `${MOIS[m - 1]} ${a}`;
}
export function direSemaine(jour) {
  const lundi = lundiDe(jour), dimanche = decaler(lundi, 6);
  const memeAnnee = lundi.slice(0, 4) === dimanche.slice(0, 4), memeMois = lundi.slice(0, 7) === dimanche.slice(0, 7);
  const debut = memeMois ? quantieme(+lundi.slice(8)) : direJour(lundi, { semaine: false, annee: !memeAnnee });
  return `du ${debut} au ${direJour(dimanche, { semaine: false })}`;
}
export const direHeure = (d) => `${d.getHours()} h ${p2(d.getMinutes())}`;

// ---------- périodes ----------
// Clé sous laquelle une coche est rangée. La semaine porte la date de son lundi.
export function periode(rythme, jour) {
  if (rythme === "jour") return jour;
  if (rythme === "semaine") return `S${lundiDe(jour)}`;
  if (rythme === "mois") return jour.slice(0, 7);
  if (rythme === "an") return jour.slice(0, 4);
  return "total";
}
export function bornes(rythme, jour) {
  if (rythme === "semaine") return [lundiDe(jour), decaler(lundiDe(jour), 6)];
  if (rythme === "mois") return [`${jour.slice(0, 7)}-01`, `${jour.slice(0, 7)}-${p2(joursDuMois(+jour.slice(0, 4), +jour.slice(5, 7)))}`];
  if (rythme === "an") return [`${jour.slice(0, 4)}-01-01`, `${jour.slice(0, 4)}-12-31`];
  return [jour, jour];
}
// Un jour de la période voisine : n = -1 pour la précédente, 1 pour la suivante.
export function deplacer(rythme, jour, n) {
  if (rythme === "semaine") return decaler(jour, 7 * n);
  if (rythme === "mois") return `${decalerMois(jour.slice(0, 7), n)}-01`;
  if (rythme === "an") return `${+jour.slice(0, 4) + n}-01-01`;
  return decaler(jour, n);
}

// ---------- objectifs ----------
export const valide = (o) => Boolean(o && typeof o.texte === "string" && o.texte.trim() && RYTHMES[o.rythme]);
export function objectifs(donnees, filtre = () => true) {
  return Object.entries(donnees.objectifs ?? {})
    .filter(([, o]) => valide(o))
    .map(([id, o]) => ({ id, ...o }))
    .filter(filtre)
    .sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0));
}
// Un engagement répété compte dès son début et jusqu'à ce qu'il soit retiré.
export function enCours(o, jour) {
  if (o.rythme === "unique") return false;
  const [debut, fin] = bornes(o.rythme, jour);
  return (!o.depuis || o.depuis <= fin) && (!o.fini || o.fini > debut);
}
export const nombre = (donnees, o, jour) => Number(donnees.coches?.[o.id]?.[periode(o.rythme, jour)]) || 0;
export const estFait = (donnees, o, jour) =>
  o.rythme === "unique" ? Boolean(o.atteint) : nombre(donnees, o, jour) >= (o.cible || 1);
export const aTenir = (donnees, rythme, jour) => objectifs(donnees, (o) => o.rythme === rythme && enCours(o, jour));
export function compte(donnees, rythme, jour) {
  const liste = rythme === "unique" ? objectifs(donnees, (o) => o.rythme === "unique") : aTenir(donnees, rythme, jour);
  return { faits: liste.filter((o) => estFait(donnees, o, jour)).length, total: liste.length };
}
export const datePassee = (o, jour) => o.rythme === "unique" && !o.atteint && Boolean(o.echeance) && o.echeance < jour.slice(0, 7);

// Périodes tenues d'affilée. La période en cours ne casse rien tant qu'elle n'est pas finie.
export function serie(donnees, o, jour) {
  if (o.rythme === "unique") return 0;
  let n = 0;
  let j = bornes(o.rythme, jour)[0];
  if (!estFait(donnees, o, j)) j = deplacer(o.rythme, j, -1);
  while (estFait(donnees, o, j)) {
    n++;
    j = deplacer(o.rythme, j, -1);
  }
  return n;
}

// ---------- bilans chiffrés ----------
// Premier jour suivi pour un rythme : avant lui, rien n'est compté comme manqué.
export function debutDuSuivi(donnees, rythme) {
  let premier = null;
  for (const o of objectifs(donnees, (x) => x.rythme === rythme)) {
    for (const [cle, n] of Object.entries(donnees.coches?.[o.id] ?? {})) {
      if (!n) continue;
      const jour = rythme === "semaine" ? cle.slice(1) : rythme === "mois" ? `${cle}-01` : cle;
      if (/^\d{4}-\d\d-\d\d$/.test(jour) && (!premier || jour < premier)) premier = jour;
    }
  }
  return premier;
}
// Ce qui a été tenu dans un mois. Une semaine compte dans le mois de son lundi.
export function bilanDuMois(donnees, mois, jourPresent) {
  const [debut, fin] = bornes("mois", `${mois}-01`);
  const total = {};
  for (const rythme of ["jour", "semaine", "mois"]) {
    const depart = debutDuSuivi(donnees, rythme);
    const somme = { faits: 0, total: 0 };
    let j = rythme === "semaine" && lundiDe(debut) < debut ? decaler(lundiDe(debut), 7) : debut;
    for (; depart && j <= fin && j <= jourPresent; j = deplacer(rythme, j, 1)) {
      if (j < depart) continue;
      const c = compte(donnees, rythme, j);
      somme.faits += c.faits;
      somme.total += c.total;
    }
    total[rythme] = somme;
  }
  return total;
}
// Part des engagements quotidiens tenus, jour par jour, pour une année.
export function joursTenus(donnees, annee) {
  const faits = new Map();
  for (const o of objectifs(donnees, (x) => x.rythme === "jour")) {
    for (const [cle, n] of Object.entries(donnees.coches?.[o.id] ?? {})) {
      if (n >= (o.cible || 1) && cle.startsWith(`${annee}-`)) faits.set(cle, (faits.get(cle) ?? 0) + 1);
    }
  }
  for (const [jour, n] of faits) faits.set(jour, { faits: n, total: Math.max(n, aTenir(donnees, "jour", jour).length) });
  return faits;
}

// ---------- objectifs d'une année ----------
// Trois mesures : « nombre » (quantité ajoutée mois par mois), « etapes » (liste à cocher), « oui » (fait ou pas).
export const MESURES = { nombre: "Un nombre à atteindre", etapes: "Des étapes à cocher", oui: "C’est fait ou pas" };
export const STATUTS = { atteint: "Atteint", rythme: "Dans le rythme", retard: "En retard", cours: "En cours", avenir: "À venir", rate: "Non atteint" };
export const annuels = (donnees, annee) =>
  Object.entries(donnees.annuels?.[annee] ?? {})
    .filter(([, o]) => typeof o?.texte === "string" && o.texte.trim() && MESURES[o.mesure])
    .map(([id, o]) => ({ id, annee: String(annee), ...o }))
    .sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0));
export const etapes = (o) => Object.entries(o.etapes ?? {}).map(([id, e]) => ({ id, ...e })).sort((a, b) => a.ordre - b.ordre);
// Repris du plan, un objectif « fait ou pas » n'a qu'une seule coche, partagée avec « À atteindre une fois ».
export const partage = (donnees, o) => (o.mesure === "oui" && donnees.objectifs?.[o.source]?.rythme === "unique" ? donnees.objectifs[o.source] : null);
export const atteintLe = (donnees, o) => (partage(donnees, o) ?? o).atteint;
// Quantité faite jusqu'à un mois compris.
export const quantite = (o, mois = "12") =>
  Math.round(Object.entries(o.suivi ?? {}).reduce((s, [m, n]) => s + (m <= mois ? Number(n) || 0 : 0), 0) * 100) / 100;
// Part du chemin faite, de 0 à 1, à une date donnée.
export function avance(donnees, o, date = `${o.annee}-12-31`) {
  if (o.mesure === "nombre") {
    const a = date.slice(0, 4);
    return a < o.annee ? 0 : Math.min(1, quantite(o, a > o.annee ? "12" : date.slice(5, 7)) / o.cible);
  }
  if (o.mesure === "etapes") {
    const l = etapes(o);
    return l.length ? l.filter((e) => e.fait && e.fait <= date).length / l.length : 0;
  }
  const quand = atteintLe(donnees, o);
  return quand && quand <= date ? 1 : 0;
}
// Mois de l'année entièrement écoulés : le mois en cours n'est jamais compté comme un retard.
export const moisFinis = (annee, jour) => (jour.slice(0, 4) > annee ? 12 : jour.slice(0, 4) < annee ? 0 : +jour.slice(5, 7) - 1);
// Part du chemin prévue après n mois, à vitesse régulière du mois de départ au mois prévu.
export function prevu(o, n) {
  const debut = +(o.debut ?? 1), fin = +(o.fin ?? 12);
  if (o.mesure === "oui") return n >= fin ? 1 : 0;
  return Math.min(1, Math.max(0, (n - debut + 1) / (fin - debut + 1)));
}
export const total = (o) => (o.mesure === "nombre" ? o.cible : o.mesure === "etapes" ? etapes(o).length : 1);
export function statut(donnees, o, jour) {
  const part = avance(donnees, o);
  if (part >= 1) return "atteint";
  if (jour < `${o.annee}-01-01`) return "avenir";
  if (jour > `${o.annee}-12-31`) return "rate";
  const attendu = prevu(o, moisFinis(o.annee, jour));
  if (attendu >= 1) return "retard";
  if (o.mesure === "oui") return "cours";
  return part * total(o) + 1e-9 >= Math.floor(attendu * total(o) + 1e-9) ? "rythme" : "retard";
}
// Ce que donnerait décembre (ou le mois prévu) en gardant la même vitesse. Il faut deux mois de recul.
export function projection(o, jour) {
  const n = moisFinis(o.annee, jour), debut = +(o.debut ?? 1), fin = +(o.fin ?? 12), passes = n - debut + 1;
  if (o.mesure !== "nombre" || passes < 2 || n >= fin) return null;
  return Math.max(quantite(o), Math.round((quantite(o, p2(n)) / passes) * (fin - debut + 1) * 10) / 10);
}
export function bilanDeLAnnee(donnees, annee, jour) {
  const liste = annuels(donnees, annee), statuts = {};
  for (const o of liste) statuts[statut(donnees, o, jour)] = (statuts[statut(donnees, o, jour)] ?? 0) + 1;
  const moyenne = (f) => (liste.length ? liste.reduce((s, o) => s + f(o), 0) / liste.length : 0);
  const n = moisFinis(annee, jour), enCoursDAnnee = jour.slice(0, 4) === String(annee);
  return {
    total: liste.length, atteints: statuts.atteint ?? 0, statuts, finis: n,
    fait: moyenne((o) => avance(donnees, o)), attendu: moyenne((o) => prevu(o, n)),
    // Une valeur par mois : prévue, et faite (null pour les mois à venir).
    mois: MOIS.map((_, i) => ({
      prevu: moyenne((o) => prevu(o, i + 1)),
      fait: i < n || (enCoursDAnnee && i === n) ? moyenne((o) => avance(donnees, o, bornes("mois", `${annee}-${p2(i + 1)}-01`)[1])) : null,
    })),
  };
}

// Bilan d'une année : chaque objectif, atteint ou pas, et la part faite compte par compte.
// Dès décembre, on ne parle plus de rythme : c'est atteint, ou ce ne l'est pas.
export function bilanFinal(donnees, annee, jour) {
  const lignes = annuels(donnees, annee).map((o) => ({ ...o, part: avance(donnees, o), etat: statut(donnees, o, jour) }));
  const moyenne = (l) => (l.length ? l.reduce((s, o) => s + o.part, 0) / l.length : 0);
  const chiffres = (l) => ({ total: l.length, atteints: l.filter((o) => o.part >= 1).length, part: moyenne(l) });
  return {
    ...chiffres(lignes), lignes,
    moment: jour > `${annee}-12-31` ? "fini" : jour >= `${annee}-12-01` ? "decembre" : jour >= `${annee}-01-01` ? "encours" : "avenir",
    comptes: [...new Set(lignes.map((o) => o.compte))].map((cle) => ({ cle, ...chiffres(lignes.filter((o) => o.compte === cle)) })),
  };
}

// ---------- enfants ----------
// Ce qu'il y a à revoir pour un enfant, proposé dans le menu déroulant du Plan familial.
export const POINTS_ENFANT = [
  ["Santé", [
    ["pediatre", "Suivi chez le pédiatre", "Dates des visites, poids, taille, questions à poser."],
    ["vaccins", "Vaccins", "Le carnet est-il à jour ? Quand est le prochain rendez-vous ?"],
    ["dents", "Dents", "Premières dents, brossage, première visite chez le dentiste."],
    ["sens", "Vue et audition", "Les contrôles sont-ils faits ? Avons-nous remarqué quelque chose ?"],
    ["urgences", "Urgences", "Numéros utiles, trousse de soins, personne à prévenir."],
  ]],
  ["Vie de bébé", [
    ["alimentation", "Alimentation", "Lait, nouveaux aliments, allergies : à voir avec le pédiatre."],
    ["sommeil", "Sommeil", "Siestes, nuits, rituel du coucher, sécurité du lit."],
    ["eveil", "Éveil et motricité", "S’asseoir, ramper, se tenir debout, jeux et livres."],
    ["langage", "Langage", "Lui parler, lui lire des histoires, les langues de la maison."],
    ["hygiene", "Hygiène et soins", "Bain, change, soins de la peau, ongles."],
    ["securite", "Sécurité", "Prises, escaliers, produits dangereux, siège auto."],
    ["materiel", "Vêtements et matériel", "Ce qui devient trop petit, ce qu’il faut acheter."],
  ]],
  ["Éducation et études", [
    ["education", "Éducation", "Les valeurs et les règles que nous voulons transmettre, à deux."],
    ["foi", "Vie spirituelle", "Prière, chants, histoires de la Bible, vie d’église."],
    ["garde", "Mode de garde", "Qui garde l’enfant, à quels horaires, à quel coût, et qui remplace ?"],
    ["etudes", "Études", "École souhaitée, date d’inscription, coût de la scolarité."],
    ["epargne", "Épargne pour les études", "Combien mettre de côté chaque mois, et où ?"],
    ["temps", "Temps passé ensemble", "Moments avec papa, avec maman, et tous ensemble."],
  ]],
  ["Assurances, papiers et budget", [
    ["assurance", "Assurance santé", "L’enfant est-il bien inscrit ? Qu’est-ce qui est remboursé ?"],
    ["complementaire", "Assurance complémentaire", "Mutuelle : comparer les garanties, le prix et les délais."],
    ["prevoyance", "Prévoyance", "Que se passe-t-il pour l’enfant si l’un de nous ne peut plus travailler ?"],
    ["papiers", "Papiers", "Acte de naissance, pièce d’identité, passeport, dates d’expiration."],
    ["aides", "Aides et allocations", "À quoi avons-nous droit ? Les demandes sont-elles faites ?"],
    ["budget", "Budget du mois", "Couches, lait, garde, santé, vêtements."],
    ["confiance", "Personnes de confiance", "Qui s’occupe de l’enfant si nous sommes absents ?"],
  ]],
  ["Avec un autre enfant", [
    ["grossesse", "Suivi de la grossesse", "Médecin, examens, préparation, lieu de l’accouchement."],
    ["arrivee", "Préparer l’arrivée", "Démarches, valise, vêtements et matériel à réutiliser."],
    ["aine", "Préparer l’aîné", "Lui en parler, garder du temps pour chacun."],
    ["logement", "Logement", "Chambres, lits, rangements, voiture."],
    ["budget2", "Budget à plusieurs enfants", "Ce qui double, ce qui se partage, ce qu’il faut épargner."],
    ["organisation", "Congés et organisation", "Congés des parents, garde des deux enfants, aide de la famille."],
  ]],
];
export const enfants = (donnees) =>
  Object.entries(donnees.famille?.enfants ?? {})
    .filter(([, e]) => typeof e?.nom === "string" && e.nom.trim())
    .map(([id, e]) => ({ id, ...e }))
    .sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0));
// Un texte tapé à la main, une idée par ligne : on y reconnaît les tirets, les
// sous-titres (« Bonnes : », ou une ligne courte juste avant un tiret) et les
// mots clés (« Spirituel : … »). Rien n'est changé dans les données.
export function structurer(lignes) {
  const tiret = /^[-–—•*]+\s*/, net = lignes.map((x) => x.trim()).filter((x) => x.replace(tiret, ""));
  return net.map((x, i) => {
    const point = tiret.test(x), texte = x.replace(tiret, "");
    if (!point && texte.length <= 60 && (/:$/.test(texte) || (net[i + 1] && tiret.test(net[i + 1])))) return { genre: "titre", texte: texte.replace(/\s*:$/, "") };
    const cle = texte.match(/^([^:()\d]{2,40}?)\s*:\s*(?!\/\/)(\S.*)$/);
    return { genre: point ? "point" : "texte", ...(cle ? { cle: cle[1], texte: cle[2] } : { texte }) };
  });
}
// Points choisis pour un enfant, dans l'ordre du menu, puis ceux écrits à la main.
export function pointsDe(enfant) {
  const connus = POINTS_ENFANT.flatMap(([, l]) => l), rang = (c) => { const i = connus.findIndex(([x]) => x === c); return i < 0 ? 999 : i; };
  return Object.keys(enfant).filter((c) => c.startsWith("p_") && enfant[c])
    .map((c) => { const k = connus.find(([x]) => x === c.slice(2)); return { cle: c, titre: k?.[1] ?? "", aide: k?.[2], ...enfant[c], groupe: POINTS_ENFANT.find(([, l]) => l.includes(k))?.[0] ?? "Autres points" }; })
    .sort((a, b) => rang(a.cle.slice(2)) - rang(b.cle.slice(2)) || (a.ordre ?? 0) - (b.ordre ?? 0));
}

// ---------- finances ----------
// Le modèle de budget : des lignes de revenus, puis des dépenses rangées par famille.
// Les données ne gardent que les montants, et les lignes renommées, ajoutées ou retirées.
export const BUDGET = [
  ["revenus", "Revenus", ["Salaire net 1", "Salaire net 2", "Allocations familiales", "Revenus locatifs", "Autres revenus 1", "Autres revenus 2", "Autres revenus 3"]],
  ["dons", "Dons, offrandes, cadeaux", ["Dîme", "Offrande", "Aide familiale", "Don associations ou autre"]],
  ["epargne", "Épargne", ["Somme à mettre de côté", "Épargne enfant"]],
  ["dettes", "Taxes et dettes", ["Impôts sur le revenu", "Remboursement mensuel crédit"]],
  ["maison", "Dépenses courantes maison", ["Frais gestion comptes", "Loyer", "Électricité et gaz", "Téléphone fixe", "Téléphone mobile", "Courses alimentaires", "Transport", "Essence", "Assurance voiture", "Assurance maison"]],
  ["besoins", "Besoins personnels", ["Abonnement salle de sport", "Argent de poche", "Restauration professionnelle", "Développement personnel"]],
  ["loisirs", "Loisirs et divers", ["Sorties (cinéma, piscine, musée)", "Voyages et vacances"]],
  ["enfants", "Dépenses liées aux enfants", ["Frais scolaires", "Cantine", "Sorties", "Vêtements"]],
];
// Lignes d'une famille pour un mois. Une ligne retirée reste dans les mois d'avant.
export function lignesDuBudget(donnees, groupe, mois) {
  const ecrites = donnees.finances?.lignes ?? {};
  const modele = BUDGET.find(([g]) => g === groupe)[2].map((nom, i) => ({ id: `${groupe}${i + 1}`, nom, ordre: i + 1, ...ecrites[`${groupe}${i + 1}`] }));
  const ajoutees = Object.entries(ecrites).filter(([id, x]) => x.groupe === groupe && !modele.some((m) => m.id === id)).map(([id, x]) => ({ id, ...x }));
  return [...modele, ...ajoutees.sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0))].filter((x) => x.nom && (!x.retire || mois < x.retire));
}
const centimes = (n) => Math.round(n * 100) / 100;
export const montant = (donnees, mois, id) => Number(donnees.finances?.montants?.[mois.slice(0, 4)]?.[mois.slice(5)]?.[id]) || 0;
export const sousTotal = (donnees, groupe, mois) => centimes(lignesDuBudget(donnees, groupe, mois).reduce((s, x) => s + montant(donnees, mois, x.id), 0));
const soldeEcrit = (donnees, mois) => donnees.finances?.soldes?.[mois.slice(0, 4)]?.[mois.slice(5)];
// Le solde de départ est celui écrit, sinon ce qui restait à la fin du mois d'avant.
export function budgetDuMois(donnees, mois) {
  const f = donnees.finances ?? {};
  const remplis = [f.montants, f.soldes].flatMap((x) => Object.entries(x ?? {}).flatMap(([a, m]) => Object.keys(m).map((k) => `${a}-${k}`))).sort();
  let fin = 0, r;
  for (let m = remplis[0] < mois ? remplis[0] : mois; ; m = decalerMois(m, 1)) {
    const ecrit = soldeEcrit(donnees, m), revenus = sousTotal(donnees, "revenus", m);
    const depenses = centimes(BUDGET.slice(1).reduce((s, [g]) => s + sousTotal(donnees, g, m), 0));
    const debut = Number.isFinite(ecrit) ? ecrit : fin;
    fin = centimes(debut + revenus - depenses);
    r = { mois: m, ecrit: Number.isFinite(ecrit), debut, revenus, depenses, reste: centimes(revenus - depenses), fin };
    if (m >= mois) return r;
  }
}
// « 1 250,50 € » devient 1250.5 ; null si ce n'est pas un montant.
export function lireMontant(texte) {
  const t = String(texte).replace(/[\s\u00a0\u202f€]/g, "").replace(",", ".");
  return t === "" ? 0 : /^-?\d{1,9}(\.\d{1,2})?$/.test(t) ? Number(t) : null;
}

// ---------- méditation de la Bible ----------
// Une page par jour depuis le 1er janvier 2026 : passage, notes, case « j'ai médité ».
export const DEBUT_MEDITATION = "2026-01-01";
export const pageDuJour = (donnees, jour) => donnees.meditation?.[jour.slice(0, 4)]?.[jour.slice(5)] ?? {};
// Un jour compte quand la case est cochée ou qu'une note est écrite.
export const aMedite = (donnees, jour) => { const p = pageDuJour(donnees, jour); return Boolean(p.fait || p.note?.trim()); };
export function bilanMeditation(donnees, annee, jour) {
  const total = joursDeLAnnee(+annee), present = jour.slice(0, 4);
  const ecoules = present > annee ? total : present < annee ? 0 : numeroDuJour(jour);
  const mois = MOIS.map((_, i) => ({ faits: 0, total: joursDuMois(+annee, i + 1) })), livres = new Map();
  let faits = 0, notes = 0, suite = 0, meilleure = 0;
  for (let n = 0, j = `${annee}-01-01`; n < ecoules; n++, j = decaler(j, 1)) {
    if (!aMedite(donnees, j)) { suite = 0; continue; }
    const p = pageDuJour(donnees, j);
    faits++;
    mois[+j.slice(5, 7) - 1].faits++;
    if (p.note?.trim()) notes++;
    meilleure = Math.max(meilleure, ++suite);
    // « 1 Jean 3.16 ; Psaume 23 » : on garde le nom des livres.
    const noms = new Set(String(p.passage ?? "").split(/[;\n]/).map((x) => x.match(/^\s*((?:[1-3]\s*)?\p{L}[\p{L}\s.'’-]*?)\s*\d/u)?.[1]?.trim()).filter(Boolean));
    for (const nom of noms) { const cle = nom.toLocaleLowerCase("fr"), l = livres.get(cle) ?? { nom: majuscule(nom), jours: 0 }; l.jours++; livres.set(cle, l); }
  }
  // La série en cours tient encore si la page d'aujourd'hui n'est pas faite.
  let serieActuelle = 0;
  for (let j = aMedite(donnees, jour) ? jour : decaler(jour, -1); j >= DEBUT_MEDITATION && aMedite(donnees, j); j = decaler(j, -1)) serieActuelle++;
  return { total, ecoules, faits, notes, meilleure, serie: serieActuelle, mois, livres: [...livres.values()].sort((a, b) => b.jours - a.jours || a.nom.localeCompare(b.nom, "fr")) };
}

// ---------- modifications ----------
// Une modification = un chemin dans les données et une valeur (null efface).
// Deux pages ouvertes ne s'écrasent donc pas : chacune n'envoie que ce qu'elle change.
const RUBRIQUES = new Set(["objectifs", "coches", "comptes", "priorites", "eloge", "bilans", "visions", "personnelle", "smart", "taches", "freins", "suivi", "annuels", "famille", "entreprise", "finances", "meditation"]);
const INTERDITS = new Set(["__proto__", "prototype", "constructor"]);
const CLE = /^[\p{L}\p{N}_-]{1,60}$/u;

function valeurSaine(v, profondeur = 0) {
  if (v === null || typeof v === "string" || typeof v === "boolean" || Number.isFinite(v)) return true;
  if (profondeur > 3 || typeof v !== "object") return false;
  if (Array.isArray(v)) return v.every((x) => valeurSaine(x, profondeur + 1));
  return Object.entries(v).every(([c, x]) => CLE.test(c) && !INTERDITS.has(c) && valeurSaine(x, profondeur + 1));
}
export function verifier(operations) {
  if (!Array.isArray(operations) || !operations.length || operations.length > 200) return "liste de modifications illisible";
  for (const op of operations) {
    const c = op?.chemin;
    if (!Array.isArray(c) || c.length < 2 || c.length > 5) return "chemin illisible";
    if (!c.every((x) => typeof x === "string" && CLE.test(x) && !INTERDITS.has(x))) return "nom interdit dans le chemin";
    if (!RUBRIQUES.has(c[0])) return `rubrique inconnue : ${c[0]}`;
    if (!("valeur" in op) || !valeurSaine(op.valeur)) return "valeur illisible";
    if (JSON.stringify(op.valeur).length > 40000) return "texte trop long";
  }
  return null;
}
// Une page restée ouverte peut viser un objectif supprimé ailleurs : on ne le recrée pas à moitié.
export function perimee(donnees, { chemin: c, valeur }) {
  const visee = (c[0] === "objectifs" && c.length > 2) || (c[0] === "coches" && valeur !== null);
  if (c[0] === "annuels" && c.length > 3) return !donnees.annuels?.[c[1]]?.[c[2]];
  if (c[0] === "famille" && c[1] === "enfants" && c.length > 3) return !donnees.famille?.enfants?.[c[2]];
  return visee && !donnees.objectifs?.[c[1]];
}
export function appliquer(donnees, operations) {
  for (const operation of operations) {
    if (perimee(donnees, operation)) continue;
    const { chemin, valeur } = operation;
    let ici = donnees;
    for (const cle of chemin.slice(0, -1)) {
      if (typeof ici[cle] !== "object" || ici[cle] === null || Array.isArray(ici[cle])) {
        if (valeur === null) { ici = null; break; }
        ici[cle] = {};
      }
      ici = ici[cle];
    }
    if (!ici) continue;
    if (valeur === null) delete ici[chemin.at(-1)];
    else ici[chemin.at(-1)] = valeur;
  }
  return donnees;
}

// Réunit deux versions parties de la même base : chacune garde ce qu'elle a changé.
// Si les deux ont changé la même chose, « ici » l'emporte.
const simple = (v) => typeof v !== "object" || v === null || Array.isArray(v);
export function fusionner(base, ici, la) {
  const egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (egal(ici, base)) return la;
  if (egal(la, base) || egal(ici, la) || simple(ici) || simple(la)) return ici;
  const b = simple(base) ? {} : base, resultat = {};
  for (const cle of new Set([...Object.keys(ici), ...Object.keys(la)])) {
    const v = fusionner(b[cle], ici[cle], la[cle]);
    if (v !== undefined) resultat[cle] = v;
  }
  return resultat;
}
