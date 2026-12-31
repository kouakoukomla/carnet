import * as C from "./calculs.mjs?v=d3ad1561bb";
import * as L from "./liaison.mjs?v=d3ad1561bb"; // vers le PC, ou vers GitHub sur le téléphone

// ---------- petits outils ----------
const $ = (s, ici = document) => ici.querySelector(s);
const nb = (n) => Number(n).toLocaleString("fr-FR");
// Espaces insécables du français : jamais un « : » ou un « ? » seul en début de ligne.
const fr = (t) => t.replace(/ ([:;?!»])/g, "\u00a0$1").replace(/« /g, "«\u00a0").replace(/(\d) (?=(h|min|ha|ans|Dhs|sur)\b)/g, "$1\u00a0");

function h(nom, attributs, ...enfants) {
  const [balise, ...classes] = nom.split(".");
  const e = document.createElement(balise);
  e.classList.add(...classes);
  e.append(...enfants.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false).map((x) => (typeof x === "string" ? fr(x) : x)));
  for (const [c, v] of Object.entries(attributs ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (c.startsWith("on")) e.addEventListener(c.slice(2), v);
    else if (c === "class") e.classList.add(...v.split(" "));
    else if (c === "value") e.value = v;
    else e.setAttribute(c, v === true ? "" : v);
  }
  return e;
}
const TRACES = {
  crayon: "M4 20l1.2-4.6L16.4 4.2l3.4 3.4L8.6 18.8zM13.8 6.8l3.4 3.4",
  gauche: "M15 5l-7 7 7 7",
  droite: "M9 5l7 7-7 7",
  plus: "M12 5v14M5 12h14",
  moins: "M5 12h14",
  croix: "M6 6l12 12M18 6L6 18",
  coche: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M8 12.2l2.8 2.8L16 9.6",
  cible: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8M12 12h.01",
  comptes: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  courbe: "M4 19h16M5 15l4.5-5 4 3L19 6",
  oeil: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12M12 9.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 0 0 0-5.6",
  bilan: "M6 3h9l4 4v14H6zM9.5 12h6M9.5 16h6",
  etoile: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.500 9.700l5.900-.8z",
  famille: "M8.500 5a3 3 0 1 0 0 6a3 3 0 0 0 0-6M2.800 19.500c0-3.300 2.500-5.500 5.700-5.500s5.700 2.200 5.700 5.500M16.500 8a2.400 2.400 0 1 0 0 4.800a2.400 2.400 0 0 0 0-4.800M17 15c2.500 0 4.200 1.700 4.200 4.500",
  coeur: "M12 20S3.5 15 3.5 9.2A4.7 4.7 0 0 1 12 6.5a4.7 4.7 0 0 1 8.5 2.7C20.5 15 12 20 12 20",
  livre: "M12 6.5C10 5 7 4.5 3.5 5v13.500C7 18 10 18.500 12 20c2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500v13",
  argent: "M4 7.500h14.500a1.500 1.500 0 0 1 1.500 1.500v9.500H5.500A1.500 1.500 0 0 1 4 17zM4 7.500L16 4v3.500M16 13.500h.01",
  foi: "M12 3.500v17M6.500 9h11",
  drapeau: "M6 21V4M6 5h11.500l-2.500 4 2.500 4H6",
  enfant: "M12 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8M4.500 20.500c0-4 3.300-6 7.500-6s7.500 2 7.500 6",
  plusieurs: "M5.500 12h.01M12 12h.01M18.500 12h.01",
};
function svg(nom, attributs) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", nom);
  for (const [c, v] of Object.entries(attributs)) e.setAttribute(c, v);
  return e;
}
function icone(nom) {
  const e = svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", class: "icone" });
  e.append(svg("path", { d: TRACES[nom] }));
  return e;
}

// ---------- état ----------
let donnees = null, version = 0, relie = true;
let sauvegarde = { etat: "envoi", quand: null };
let jour = C.aujourdhui();
let vus = { semaine: jour, mois: jour, an: jour }; // périodes affichées dans « À cocher »
let annees = {}; // années affichées dans les autres parties

const lire = (chemin) => chemin.reduce((ici, cle) => ici?.[cle], donnees);
const objet = (id) => ({ id, ...donnees.objectifs[id] });
const titreDuCompte = (cle) => donnees.comptes[cle]?.titre ?? "Autre";
const comptesTries = () => Object.entries(donnees.comptes).sort((a, b) => a[1].ordre - b[1].ordre);

// Ce qui change sans redessiner la page : cases, compteurs, textes d'état.
let vivants = [];
const vivant = (maj) => { maj(); vivants.push(maj); };

// ---------- enregistrement ----------
const MEMOIRE = "plan-de-vie-a-envoyer";
let aEnvoyer = [];
try { aEnvoyer = JSON.parse(localStorage.getItem(MEMOIRE)) ?? []; } catch {}
let envoiEnCours = false, prochain = null;
const saisies = new Set(); // textes en cours de frappe, pas encore transmis

function memoriser() {
  if (aEnvoyer.length) localStorage.setItem(MEMOIRE, JSON.stringify(aEnvoyer));
  else localStorage.removeItem(MEMOIRE);
}
function modifier(operations, { redessiner = false } = {}) {
  C.appliquer(donnees, structuredClone(operations));
  aEnvoyer.push(...operations);
  memoriser();
  transmettre();
  direSauvegarde();
  if (redessiner) afficher();
  else vivants.forEach((maj) => maj());
}
async function transmettre() {
  if (envoiEnCours || !aEnvoyer.length) return;
  envoiEnCours = true;
  const lot = aEnvoyer.slice(0, 100);
  try {
    const r = await L.modifier(lot);
    aEnvoyer.splice(0, lot.length);
    memoriser();
    relie = true;
    if (!r.refus) ({ version, sauvegarde } = r);
    else {
      annoncer("Cette modification n’a pas pu être enregistrée.");
      await charger();
    }
  } catch { relie = false; }
  envoiEnCours = false;
  direSauvegarde();
  if (aEnvoyer.length) setTimeout(transmettre, relie ? 0 : 4000);
  else surveiller();
}
async function charger() {
  ({ donnees, version, sauvegarde } = await L.donnees());
  C.appliquer(donnees, structuredClone(aEnvoyer));
  afficher();
}
// Suit l'envoi vers GitHub et reprend ce qui aurait changé dans un autre onglet.
async function surveiller() {
  clearTimeout(prochain);
  if (!donnees) return;
  let releve = false;
  try {
    const r = await L.sauvegarde();
    releve = r.releve;
    relie = true;
    sauvegarde = r.sauvegarde;
    if (r.version !== version && !aEnvoyer.length && !saisies.size && !$("#fiche").open) await charger();
  } catch { relie = false; }
  direSauvegarde();
  prochain = setTimeout(surveiller, !relie ? 5000 : releve || sauvegarde.etat === "envoi" ? 1500 : 60_000);
}
function direSauvegarde() {
  const quand = sauvegarde.quand && new Date(sauvegarde.quand);
  const textes = {
    ok: ["Enregistré sur GitHub", quand && `à ${C.direHeure(quand)}`],
    envoi: ["Envoi vers GitHub…"],
    attente: ["Enregistré sur ce PC.", "GitHub suivra dès que la connexion revient."],
    local: ["Enregistré sur ce PC"],
    public: ["Attention : le dépôt GitHub est public.", "Remettez-le en « Private ». D’ici là, rien n’est envoyé."],
  };
  const etat = !relie ? "coupe" : aEnvoyer.length ? "envoi" : sauvegarde.etat;
  const [gras, suite] = relie ? textes[etat] : L.coupure();
  const e = $("#sauvegarde");
  if (e.dataset.etat === etat && e.dataset.texte === `${gras}${suite}`) return;
  Object.assign(e.dataset, { etat, texte: `${gras}${suite}` });
  e.replaceChildren(h("strong", null, gras), suite ? ` ${fr(suite)}` : "");
}
function annoncer(texte, action, faire) {
  const boite = $("#message");
  clearTimeout(boite.minuteur);
  const fermer = () => boite.replaceChildren();
  boite.replaceChildren(h("p", null, texte, action && h("button.lien", { type: "button", onclick: () => { fermer(); faire(); } }, action)));
  boite.minuteur = setTimeout(fermer, action ? 12_000 : 6000);
}

// ---------- cocher ----------
function noter(o, j, n) {
  const operations = [{ chemin: ["coches", o.id, C.periode(o.rythme, j)], valeur: n > 0 ? n : null }];
  if (o.rythme === "unique") {
    const atteint = n >= (o.cible || 1);
    if (atteint !== Boolean(o.atteint)) operations.push({ chemin: ["objectifs", o.id, "atteint"], valeur: atteint ? jour : null });
  }
  modifier(operations);
}
const cocher = (o, j, oui) => noter(o, j, oui ? o.cible || 1 : o.cible ? o.cible - 1 : 0);

function caseDe(id, j, nom) {
  const e = h("input.case", { type: "checkbox", "aria-label": nom, "data-cle": `case/${id}/${j}`, onchange: () => cocher(objet(id), j, e.checked) });
  vivant(() => { e.checked = C.estFait(donnees, objet(id), j); });
  return e;
}
function compteur(id, j) {
  const { cible, unite = "", texte } = objet(id);
  const saisie = h("input", { type: "number", min: 0, step: "any", inputmode: "decimal", "aria-label": `Quantité : ${texte}`, "data-cle": `nombre/${id}`, onchange: () => noter(objet(id), j, Math.max(0, Number(saisie.value) || 0)) });
  const pas = (n) => () => noter(objet(id), j, Math.max(0, C.nombre(donnees, objet(id), j) + n));
  vivant(() => { saisie.value = C.nombre(donnees, objet(id), j); });
  return h("div.compteur", null,
    h("button", { type: "button", "aria-label": `Retirer 1 : ${texte}`, onclick: pas(-1) }, icone("moins")),
    saisie,
    h("button", { type: "button", "aria-label": `Ajouter 1 : ${texte}`, onclick: pas(1) }, icone("plus")),
    h("span", null, `sur ${nb(cible)} ${unite}`.trim()));
}
const NOMS_SERIE = { jour: "jours", semaine: "semaines", mois: "mois", an: "ans" };
function details(o, j, avecCompte) {
  const d = [];
  if (avecCompte) d.push(titreDuCompte(o.compte));
  if (o.atteint) d.push(`atteint le ${C.direJour(o.atteint, { semaine: false })}`);
  else if (o.echeance && o.rythme === "unique") d.push(C.datePassee(o, jour) ? `date prévue passée : ${C.direMois(o.echeance)}` : `prévu pour ${C.direMois(o.echeance)}`);
  const n = C.serie(donnees, o, jour);
  if (n > 1 && C.periode(o.rythme, j) === C.periode(o.rythme, jour)) d.push(`${n} ${NOMS_SERIE[o.rythme]} de suite`);
  return C.majuscule(d.join(", "));
}
const boutonModifier = (id) =>
  h("button.modifier", { type: "button", "aria-label": `Modifier : ${objet(id).texte}`, title: "Modifier", "data-cle": `modifier/${id}`, onclick: () => ouvrirFiche(id) }, icone("crayon"));

function ligne(id, j, { avecCompte = false } = {}) {
  const o = objet(id);
  const petit = h("small");
  const li = h("li.ligne", null,
    h("label", null, caseDe(id, j, o.texte), h("span.texte", null, o.texte, petit)),
    boutonModifier(id),
    o.cible && compteur(id, j));
  vivant(() => {
    const x = objet(id);
    petit.textContent = fr(details(x, j, avecCompte));
    li.classList.toggle("fait", C.estFait(donnees, x, j));
    li.classList.toggle("passe", C.datePassee(x, jour));
  });
  return li;
}

// Titre de partie : le gros trait se remplit à mesure que les cases sont cochées.
function partie(nom, titre, { compter, dire, nav, aide }, ...contenu) {
  const trait = h("div.trait");
  const chiffres = h("p.chiffres");
  if (compter) {
    vivant(() => {
      const { faits, total } = compter();
      trait.style.setProperty("--part", total ? faits / total : 0);
      chiffres.textContent = fr(dire ? dire() : `${faits} sur ${total}`);
    });
  }
  return h(`section.partie.${nom}`, { id: `partie-${nom}`, class: compter ? "suivie" : null }, trait,
    h("div.partie-tete", null, h("h2", null, titre), compter && chiffres, nav),
    aide && h("p.aide", null, aide), ...contenu);
}
// Titre d'un groupe d'objectifs, avec le nombre de cases cochées.
function teteDeGroupe(niveau, titre, compter) {
  const compte = h("span.chiffres");
  vivant(() => { const [faits, total] = compter(); compte.textContent = fr(`${faits} sur ${total}`); });
  return h(`${niveau}.tete-groupe`, null, titre, compte);
}
const faitsParmi = (l, j) => () => [l.filter((o) => C.estFait(donnees, objet(o.id), j)).length, l.length];
const NOMS_PERIODE = { semaine: ["semaine", "Revenir à cette semaine"], mois: ["mois", "Revenir à ce mois-ci"], an: ["année", "Revenir à cette année"] };
function navPeriode(rythme) {
  const [nom, retour] = NOMS_PERIODE[rythme];
  const actuelle = C.periode(rythme, vus[rythme]) === C.periode(rythme, jour);
  const aller = (j) => () => { vus[rythme] = j; afficher(); };
  const genre = rythme === "mois" ? ["précédent", "suivant"] : ["précédente", "suivante"];
  return h("div.periodes", null,
    !actuelle && h("button.lien", { type: "button", onclick: aller(jour), "data-cle": `retour/${rythme}` }, retour),
    h("button.fleche", { type: "button", "aria-label": `${C.majuscule(nom)} ${genre[0]}`, title: `${C.majuscule(nom)} ${genre[0]}`, "data-cle": `avant/${rythme}`, onclick: aller(C.deplacer(rythme, vus[rythme], -1)) }, icone("gauche")),
    h("button.fleche", { type: "button", "aria-label": `${C.majuscule(nom)} ${genre[1]}`, title: `${C.majuscule(nom)} ${genre[1]}`, "data-cle": `apres/${rythme}`, disabled: actuelle, onclick: aller(C.deplacer(rythme, vus[rythme], 1)) }, icone("droite")));
}
const boutonAjouter = (modele) =>
  h("button.ajouter", { type: "button", "data-cle": `ajouter/${modele.rythme}/${modele.compte ?? ""}`, onclick: () => ouvrirFiche(null, modele) }, icone("plus"), "Ajouter un objectif");

// ---------- À cocher ----------
function vueCocher() {
  return [accueil(), entete(), maSemaine(), monMois(), monAnnee(), uneFois()];
}
// Le grand chiffre du jour et les raccourcis.
function accueil() {
  const faits = h("strong"), total = h("span"), semaine = h("p.accueil-semaine");
  vivant(() => {
    const j = C.compte(donnees, "jour", jour), s = C.compte(donnees, "semaine", C.lundiDe(jour));
    faits.textContent = String(j.faits);
    total.textContent = ` sur ${j.total}`;
    semaine.textContent = fr(`Objectifs de la semaine : ${s.faits} sur ${s.total}`);
  });
  const rond = (nom, texte, action) => h(typeof action === "string" ? "a.raccourci" : "button.raccourci", typeof action === "string" ? { href: action } : { type: "button", "data-cle": "raccourci/ajouter", onclick: action }, h("span.rond", null, icone(nom)), texte);
  return h("section.accueil", { "aria-label": "Aujourd’hui" },
    h("p.accueil-jour", null, C.majuscule(C.direJour(jour))),
    h("p.accueil-chiffre", null, faits, total),
    h("p", null, "objectifs du jour tenus"), semaine,
    h("div.raccourcis", null,
      rond("plus", "Ajouter", () => ouvrirFiche(null, { rythme: "jour" })),
      rond("oeil", "Vision", "#vision"), rond("bilan", "Bilans", "#bilans"), rond("etoile", "Priorités", "#priorites")));
}
// Sur petit écran, « Plus » mène aux parties qui n'ont pas leur place dans la barre du bas.
const SUITE = [["suivi", "courbe", "Suivi mensuel", "Ce que vous avez tenu, mois par mois"], ["vision", "oeil", "Ma vision", "Vision personnelle, objectifs SMART, tâches, freins"], ["bilans", "bilan", "Bilans", "Réussites, défis, leçons et vision idéale"], ["priorites", "etoile", "Priorités et éloge", "Ce qui compte le plus pour moi"]];
function vuePlus() {
  return partie("plus", "Plus", {}, h("ul.rangees", null, SUITE.map(([cle, nom, titre, aide]) =>
    h("li", null, h("a", { href: `#${cle}` }, h("span.rond", null, icone(nom)), h("span.texte", null, h("strong", null, titre), h("small", null, aide)), icone("droite"))))));
}
function entete() {
  return h("section.jour", { "aria-label": "Verset" },
    h("blockquote.verset", null, h("p", null, "Enseigne-nous à bien compter nos jours, afin que nous appliquions notre cœur à la sagesse."), h("cite", null, "Psaume 90:12")));
}
const JOURS_COURTS = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];
function maSemaine() {
  const lundi = C.lundiDe(vus.semaine), jours = JOURS_COURTS.map((_, i) => C.decaler(lundi, i));
  const actuelle = lundi === C.lundiDe(jour);
  const quotidiens = C.objectifs(donnees, (o) => o.rythme === "jour" && jours.some((j) => C.enCours(o, j)));
  const hebdos = C.aTenir(donnees, "semaine", lundi);
  const compterJours = () => (actuelle ? [jour] : jours).map((j) => C.compte(donnees, "jour", j)).reduce((a, b) => ({ faits: a.faits + b.faits, total: a.total + b.total }), { faits: 0, total: 0 });
  const compterSemaine = () => C.compte(donnees, "semaine", lundi);

  const rang = (o, ...cellules) => {
    const petit = h("small");
    vivant(() => { petit.textContent = fr(details(objet(o.id), actuelle ? jour : lundi, false)); });
    return h("tr", { role: "row" }, h("th", { scope: "row", role: "rowheader" }, h("span.texte", null, o.texte, petit), boutonModifier(o.id)), ...cellules);
  };
  const entre = (l, texte) => l.length > 0 && h("tr.entre", { role: "row" }, h("th", { scope: "colgroup", role: "columnheader", colspan: 8 }, texte));
  const table = h("table.semaine", { role: "table" },
    h("thead", { role: "rowgroup" }, h("tr", { role: "row" }, h("th", { scope: "col", role: "columnheader" }, h("span.cache", null, "Objectif")),
      jours.map((j, i) => h("th", { scope: "col", role: "columnheader", class: j === jour && "auj" }, JOURS_COURTS[i], h("strong", null, String(+j.slice(8))))))),
    h("tbody", { role: "rowgroup" },
      entre(quotidiens, "Chaque jour"),
      quotidiens.map((o) => rang(o, jours.map((j, i) => h("td", { role: "cell", class: j === jour && "auj", "data-jour": `${JOURS_COURTS[i]}\n${+j.slice(8)}` },
        j > jour || !C.enCours(o, j) ? h("span.pas-encore") : caseDe(o.id, j, `${o.texte}, ${C.direJour(j)}`))))),
      entre(hebdos, "Chaque semaine"),
      hebdos.map((o) => rang(o, h("td.large", { role: "cell", colspan: 7 }, h("label", null, caseDe(o.id, lundi, `${o.texte}, ${actuelle ? "cette semaine" : `semaine ${C.direSemaine(lundi)}`}`), h("span", null, actuelle ? "Fait cette semaine" : "Fait cette semaine-là")))))));

  return partie("semaine", actuelle ? "Cette semaine" : `Semaine ${C.direSemaine(lundi)}`, {
    compter: () => { const a = compterJours(), b = compterSemaine(); return { faits: a.faits + b.faits, total: a.total + b.total }; },
    dire: () => { const a = compterJours(), b = compterSemaine(); return `${actuelle ? "Aujourd’hui" : "Jours"} : ${a.faits} sur ${a.total}. Semaine : ${b.faits} sur ${b.total}.`; },
    nav: navPeriode("semaine"),
    aide: actuelle && "Cochez la case du jour quand c’est fait. Tout s’enregistre seul.",
  }, h("div.cadre", null, table), boutonAjouter({ rythme: "jour" }));
}
function monMois() {
  const liste = C.aTenir(donnees, "mois", vus.mois);
  const groupes = comptesTries().map(([cle, c]) => [c.titre, liste.filter((o) => o.compte === cle)]).filter(([, l]) => l.length);
  const actuel = vus.mois.slice(0, 7) === jour.slice(0, 7);
  return partie("mois", actuel ? `Ce mois-ci, ${C.direMois(jour.slice(0, 7))}` : C.majuscule(C.direMois(vus.mois.slice(0, 7))), {
    compter: () => C.compte(donnees, "mois", vus.mois),
    nav: navPeriode("mois"),
    aide: "Cochez ce que vous avez tenu dans le mois.",
  }, h("div.colonnes", null, groupes.map(([titre, l]) => h("div.groupe.cadre", null, teteDeGroupe("h3", titre, faitsParmi(l, vus.mois)), h("ul.lignes", null, l.map((o) => ligne(o.id, vus.mois)))))),
  boutonAjouter({ rythme: "mois" }));
}
function monAnnee() {
  const annee = vus.an.slice(0, 4);
  return partie("annee", annee === jour.slice(0, 4) ? `Cette année, ${annee}` : `Année ${annee}`, { compter: () => C.compte(donnees, "an", vus.an), nav: navPeriode("an") },
    h("div.cadre", null, h("ul.lignes.colonnes", null, C.aTenir(donnees, "an", vus.an).map((o) => ligne(o.id, vus.an, { avecCompte: true })))),
    boutonAjouter({ rythme: "an" }));
}
function uneFois() {
  const tous = C.objectifs(donnees, (o) => o.rythme === "unique");
  const parDate = (a, b) => (a.echeance ?? "").localeCompare(b.echeance ?? "");
  const groupes = [
    ["À vérifier", tous.filter((o) => C.datePassee(o, jour)).sort(parDate), "La date prévue est passée. Cochez si c’est atteint, ou changez la date avec le crayon."],
    ["Prochaines dates", tous.filter((o) => !o.atteint && o.echeance && !C.datePassee(o, jour)).sort(parDate)],
    ["Sans date", tous.filter((o) => !o.atteint && !o.echeance)],
    ["Atteints", tous.filter((o) => o.atteint).sort((a, b) => b.atteint.localeCompare(a.atteint))],
  ].filter(([, l]) => l.length);
  return partie("unefois", "À atteindre une fois", { compter: () => C.compte(donnees, "unique", jour) },
    groupes.map(([titre, l, aide]) => h("div.bande.cadre", { class: titre === "À vérifier" ? "a-verifier" : null }, h("h3.tete-groupe", null, titre, h("span.chiffres", null, String(l.length))), aide && h("p.aide", null, aide), h("ul.lignes.colonnes", null, l.map((o) => ligne(o.id, jour, { avecCompte: true }))))),
    boutonAjouter({ rythme: "unique" }));
}

// ---------- fiche d'un objectif ----------
function ouvrirFiche(id, modele = {}) {
  const o = id ? objet(id) : { texte: "", compte: "spirituel", rythme: "unique", ...modele };
  const champ = (nom, ...e) => h("label.champ", null, h("span", null, nom), ...e);
  const choix = (nom, options, valeur) => h("select", { name: nom, value: valeur }, options.map(([v, t]) => h("option", { value: v }, t)));
  const texte = h("textarea", { name: "texte", required: true, rows: 2, maxlength: 500, value: o.texte });
  const rythme = choix("rythme", Object.entries(C.RYTHMES), o.rythme);
  const echeance = champ("Date prévue (facultatif)", h("input", { type: "month", name: "echeance", min: "2000-01", max: "2099-12", value: o.echeance ?? "" }));
  const suivreRythme = () => { echeance.hidden = rythme.value !== "unique"; };
  rythme.addEventListener("change", suivreRythme);
  suivreRythme();
  const fiche = $("#fiche");
  const valider = (e) => {
    e.preventDefault();
    const f = new FormData(formulaire), v = (nom) => String(f.get(nom) ?? "").trim();
    if (!v("texte")) return texte.focus();
    const cible = Number(v("cible").replace(",", ".")) || null;
    const neuf = { texte: v("texte").replace(/\s+/g, " "), compte: v("compte"), rythme: v("rythme"), cible, unite: cible ? v("unite") || null : null, echeance: v("rythme") === "unique" && /^\d{4}-\d\d$/.test(v("echeance")) ? v("echeance") : null };
    if (id) {
      const operations = Object.entries(neuf).filter(([c, x]) => (o[c] ?? null) !== x).map(([c, valeur]) => ({ chemin: ["objectifs", id, c], valeur }));
      if (operations.length) modifier(operations, { redessiner: true });
    } else {
      const valeur = Object.fromEntries(Object.entries(neuf).filter(([, x]) => x !== null));
      valeur.ordre = Math.max(0, ...Object.values(donnees.objectifs).map((x) => x.ordre ?? 0)) + 10;
      if (valeur.rythme !== "unique") valeur.depuis = C.bornes(valeur.rythme, jour)[0];
      modifier([{ chemin: ["objectifs", `n${Date.now().toString(36)}`], valeur }], { redessiner: true });
      annoncer("Objectif ajouté.");
    }
    fiche.close();
  };
  const formulaire = h("form", { method: "dialog", onsubmit: valider },
    h("h2", { id: "fiche-titre" }, id ? "Modifier l’objectif" : "Nouvel objectif"),
    champ("Mon objectif", texte),
    h("div.champs", null,
      champ("Compte", choix("compte", comptesTries().map(([cle, c]) => [cle, c.titre]), o.compte)),
      champ("Rythme", rythme),
      champ("Quantité à atteindre (facultatif)", h("input", { name: "cible", inputmode: "decimal", placeholder: "Exemple : 4", value: o.cible ? String(o.cible).replace(".", ",") : "" })),
      champ("De quoi ?", h("input", { name: "unite", maxlength: 30, placeholder: "Exemple : livres", value: o.unite ?? "" })),
      echeance),
    h("div.actions", null,
      h("button.bouton.plein", { type: "submit" }, "Enregistrer"),
      h("button.bouton", { type: "button", onclick: () => fiche.close() }, "Annuler"),
      id && h("button.lien.retirer", { type: "button", onclick: () => { fiche.close(); retirer(id); } }, "Retirer cet objectif")));
  fiche.replaceChildren(formulaire);
  fiche.showModal();
  if (!id) texte.focus();
}
// Un engagement déjà coché garde son passé : il s'arrête à la période en cours. Le reste s'efface.
function retirer(id) {
  const o = objet(id), coches = donnees.coches[id];
  const garder = o.rythme !== "unique" && coches && Object.keys(coches).some((c) => c !== C.periode(o.rythme, jour));
  const { id: _, ...copie } = structuredClone(o);
  const anciennes = coches && structuredClone(coches);
  modifier(garder ? [{ chemin: ["objectifs", id, "fini"], valeur: C.bornes(o.rythme, jour)[0] }]
    : [{ chemin: ["coches", id], valeur: null }, { chemin: ["objectifs", id], valeur: null }], { redessiner: true });
  annoncer("Objectif retiré.", "Annuler", () => modifier(garder ? [{ chemin: ["objectifs", id, "fini"], valeur: null }]
    : [{ chemin: ["objectifs", id], valeur: copie }, ...(anciennes ? [{ chemin: ["coches", id], valeur: anciennes }] : [])], { redessiner: true }));
}

// ---------- textes modifiables ----------
const enLignes = (v) => (Array.isArray(v) ? v : String(v ?? "").split("\n")).map((x) => x.trim()).filter(Boolean);
function zone(chemin, { nom, tableau = false, rangs = 1, indice } = {}) {
  const e = h("textarea", { rows: rangs, placeholder: indice, "aria-label": nom, "data-cle": chemin.join("/"), value: enLignes(lire(chemin)).join("\n") });
  let attente = null;
  const sauver = () => {
    clearTimeout(attente);
    attente = null;
    saisies.delete(sauver);
    const l = enLignes(e.value), valeur = !l.length ? null : tableau ? l : l.join("\n");
    if (JSON.stringify(valeur) !== JSON.stringify(lire(chemin) ?? null)) modifier([{ chemin, valeur }]);
  };
  e.addEventListener("input", () => {
    grandir(e);
    clearTimeout(attente);
    attente = setTimeout(sauver, 700);
    saisies.add(sauver);
  });
  e.addEventListener("blur", () => attente && sauver());
  requestAnimationFrame(() => grandir(e));
  return e;
}
const seul = CSS.supports("field-sizing", "content");
function grandir(e) {
  if (seul) return;
  e.style.height = "auto";
  e.style.height = `${e.scrollHeight + 4}px`;
}
const viderSaisies = () => [...saisies].forEach((sauver) => sauver());

// Sous-titres, tirets et mots clés, tels que « structurer » les reconnaît.
function miseEnForme(lignes, liste) {
  const parties = [];
  let ul = null;
  for (const { genre, cle, texte } of C.structurer(lignes)) {
    if (genre === "titre") {
      const ton = /am[ée]liorer|n[ée]gati|manqu/i.test(texte) ? "revoir" : /^bon|positi|r[ée]ussi/i.test(texte) ? "bien" : null;
      parties.push(h("p.sous-tete", { "data-ton": ton }, texte));
      ul = null;
    } else if (genre === "texte" && !liste && !parties.some((p) => p.matches(".sous-tete"))) {
      parties.push(h("p", null, cle && h("strong", null, `${cle} : `), texte));
      ul = null;
    } else {
      if (!ul) parties.push(ul = h("ul"));
      ul.append(h("li", null, cle && h("strong", null, `${cle} : `), texte));
    }
  }
  return h("div.lecture", null, parties);
}
// « 1. Notre amour » : le numéro se détache du titre.
function numerote(titre) {
  const [, n, reste] = titre.match(/^(\d+)\.\s*(.+)$/) ?? [];
  return n ? [h("span.numero-titre", null, n, h("span.cache", null, ". ")), reste] : [titre];
}

// Un texte se lit ; « Modifier » l'ouvre, « Terminer » le referme. Vide, il s'ouvre tout seul.
function bloc(chemin, { titre, niveau = "h3", nom = titre, liste = true, indice = "À compléter", crayon, classe }) {
  const boite = h("div.bloc", { class: classe }), tableau = Array.isArray(lire(chemin));
  let ouvert = false;
  const montrer = () => {
    const l = enLignes(lire(chemin)), saisie = ouvert || !l.length;
    const bouton = h("button.lien", { type: "button", hidden: !ouvert && !l.length, "data-cle": `bloc/${chemin.join("/")}`, onclick: () => {
      viderSaisies();
      ouvert = !ouvert;
      montrer();
      $(ouvert ? "textarea" : "button", boite)?.focus();
    } }, saisie ? "Terminer" : "Modifier", h("span.cache", null, ` : ${nom}`));
    boite.replaceChildren(h("div.bloc-tete", null, titre && h(niveau, null, titre), crayon, bouton),
      saisie ? zone(chemin, { nom, tableau, rangs: 2, indice: liste ? `${indice}, une idée par ligne` : indice })
        : miseEnForme(l, liste));
    boite.classList.toggle("vide", !l.length && !ouvert);
    // Dès qu'on écrit dans une case vide, « Terminer » apparaît pour voir le texte mis en forme.
    if (saisie) $("textarea", boite).addEventListener("input", () => { ouvert = true; bouton.hidden = false; }, { once: true });
  };
  montrer();
  return boite;
}
// Tableau à remplir : au moins trois rangées, comme sur le document.
function tableau(racine, titre, colonnes, lisible = false) {
  const base = [racine].flat(), remplies = lire(base) ?? {};
  const existants = Object.keys(remplies).filter((id) => Object.values(remplies[id]).some(Boolean));
  const ids = [...new Set(["l1", "l2", "l3", ...existants])].sort((a, b) => a.localeCompare(b, "fr", { numeric: true }));
  const rangee = (id, i) => h("tr", { role: "row" }, colonnes.map(([cle, nom]) => h("td", { role: "cell", "data-nom": nom }, lisible ? bloc([...base, id, cle], { titre: null, nom: `${nom}, ligne ${i + 1}`, indice: nom, liste: false, classe: "discret" })
    : zone([...base, id, cle], { nom: `${nom}, ligne ${i + 1}`, rangs: 2 }))));
  const corps = h("tbody", { role: "rowgroup" }, ids.map(rangee));
  return [
    h("table.a-remplir", { role: "table", "aria-label": titre, class: lisible ? "lisible" : null },
      h("thead", { role: "rowgroup" }, h("tr", { role: "row" }, colonnes.map(([, nom]) => h("th", { scope: "col", role: "columnheader" }, nom)))), corps),
    h("button.ajouter", { type: "button", onclick: () => {
      const id = `l${Math.max(...[...corps.children].map((_, i) => i + 1), ...ids.map((x) => +x.slice(1) || 0)) + 1}`;
      corps.append(rangee(id, corps.children.length));
      ids.push(id);
      $("textarea", corps.lastChild).focus();
    } }, icone("plus"), "Ajouter une ligne"),
  ];
}
function choisirAnnee(cle, liste, rempli) {
  return h("div.annees", { role: "group", "aria-label": "Année" }, liste.map((a) =>
    h("button", { type: "button", "aria-pressed": String(annees[cle] === a), "data-cle": `annee/${cle}/${a}`, onclick: () => { annees[cle] = a; afficher(); } }, a, !rempli(a) && h("small", null, "à remplir"))));
}

// ---------- Mes 9 comptes ----------
const objectifsDe = (cle) => C.objectifs(donnees, (o) => o.compte === cle && (o.rythme === "unique" || C.enCours(o, jour)));
const avancement = (cle) => { const l = objectifsDe(cle); return { faits: l.filter((o) => C.estFait(donnees, o, jour)).length, total: l.length }; };
function vueComptes() {
  return partie("comptes", "Mes 9 comptes", { aide: "Comment puis-je aller de là où je suis jusque-là où je veux être ?" },
    h("ol.comptes", null, comptesTries().map(([cle, c]) => {
      const trait = h("span.trait"), chiffres = h("span.chiffres");
      vivant(() => { const { faits, total } = avancement(cle); trait.style.setProperty("--part", total ? faits / total : 0); chiffres.textContent = fr(`${faits} sur ${total}`); });
      return h("li", null, h("a", { href: `#compte/${cle}`, "data-cle": `compte/${cle}` }, h("span.numero", null, String(c.ordre)), h("span.nom", null, c.titre), trait, chiffres, icone("droite")));
    })));
}
function vueCompte(cle) {
  const tous = comptesTries(), i = tous.findIndex(([c]) => c === cle);
  if (i < 0) return vueComptes();
  const c = tous[i][1], base = ["comptes", cle], voisin = (n) => tous[(i + n + tous.length) % tous.length];
  const groupes = Object.entries(C.RYTHMES).map(([r, nom]) => [nom, objectifsDe(cle).filter((o) => o.rythme === r)]).filter(([, l]) => l.length);
  return [
    h("p.retour", null, h("a", { href: "#comptes" }, icone("gauche"), "Tous les comptes")),
    partie("compte", `Compte ${c.ordre} : ${c.titre}`, { compter: () => avancement(cle) },
      h("div.citations", null, c.citations.map((x) => h("blockquote", null, h("p", null, `« ${x.texte} »`), h("cite", null, x.auteur)))),
      h("div.deux", null,
        h("div", null, h("h3", null, "Déclaration d’objectif"),
          groupes.map(([nom, l]) => h("div.groupe.cadre", null, teteDeGroupe("h4", nom, faitsParmi(l, jour)), h("ul.lignes", null, l.map((o) => ligne(o.id, jour))))),
          boutonAjouter({ compte: cle, rythme: "unique" })),
        h("div.cote", null,
          bloc([...base, "avenir"], { titre: "Comment j’imagine mon avenir", classe: "carte" }),
          bloc([...base, "realite"], { titre: "Réalité actuelle", classe: "carte" }),
          bloc([...base, "engagement"], { titre: "Engagements précis", liste: false, classe: "carte" })))),
    h("nav.voisins", { "aria-label": "Autres comptes" }, [-1, 1].map((n) => { const [v, x] = voisin(n); return h("a", { href: `#compte/${v}` }, n < 0 && icone("gauche"), h("span", null, `${x.ordre}. ${x.titre}`), n > 0 && icone("droite")); })),
  ];
}

// ---------- Objectifs d'une année ----------
const ouverts = new Set(); // objectifs dont le détail est déplié
const annuel = (annee, id) => ({ id, annee, ...donnees.annuels[annee][id] });
const pourcent = (x) => `${Math.floor(x * 100 + 1e-9)} %`;
const pluriel = (n, un, des = `${un}s`) => `${nb(n)} ${n > 1 ? des : un}`;
const p2 = (n) => String(n).padStart(2, "0");
const MOIS_COURTS = ["janv.", "févr.", "mars", "avril", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

function vueObjectifs() {
  const present = jour.slice(0, 4), suivante = String(+present + 1);
  const remplies = Object.keys(donnees.annuels ?? {}).filter((a) => C.annuels(donnees, a).length);
  const annee = (annees.objectifs ??= remplies.includes(present) || jour.slice(5, 7) !== "12" ? present : suivante);
  const premiere = Math.min(+present, ...remplies.map(Number));
  const liste = C.annuels(donnees, annee);
  const choix = choisirAnnee("objectifs", Array.from({ length: +suivante - premiere + 1 }, (_, i) => String(premiere + i)), (a) => remplies.includes(a));
  const groupes = [...comptesTries().map(([cle, c]) => [c.titre, liste.filter((o) => o.compte === cle)]), ["Autre", liste.filter((o) => !donnees.comptes[o.compte])]].filter(([, l]) => l.length);
  return [
    partie("objectifs", `Mes objectifs ${annee}`, {
      nav: choix,
      compter: liste.length ? () => { const b = C.bilanDeLAnnee(donnees, annee, jour); return { faits: b.atteints, total: b.total }; } : null,
      dire: () => { const b = C.bilanDeLAnnee(donnees, annee, jour); return `${pluriel(b.atteints, "atteint")} sur ${b.total}`; },
      aide: !liste.length && `Écrivez ce que vous voulez atteindre en ${annee}. La page suivra votre avancement et vous dira en décembre si c’est atteint.`,
    }, liste.length > 0 && verdict(annee),
    groupes.map(([titre, l]) => h("div.groupe.cadre", null, h("h3.tete-groupe", null, titre, h("span.chiffres", null, pluriel(l.length, "objectif"))), h("ul.lignes", null, l.map((o) => ligneAnnuelle(annee, o.id))))),
    h("button.ajouter", { type: "button", "data-cle": "ajouter-annuel", onclick: () => ficheAnnuelle(annee) }, icone("plus"), `Ajouter un objectif ${annee}`),
    reprendre(annee, liste)),
    liste.length > 0 && partie("courbe", `Avancement de l’année ${annee}`, { aide: "Moyenne de tous vos objectifs, mois par mois." }, courbe(annee), chiffresDuMois(annee)),
  ].filter(Boolean);
}
// Le verdict : combien d'objectifs atteints, dans le rythme, en retard.
function verdict(annee) {
  const boite = h("div.verdict");
  vivant(() => {
    const b = C.bilanDeLAnnee(donnees, annee, jour), present = jour.slice(0, 4);
    const phrase = annee > present
      ? `L’année ${annee} commence dans ${pluriel(Math.round((C.versDate(`${annee}-01-01`) - C.versDate(jour)) / 864e5), "jour")}. Le suivi démarre le 1er janvier.`
      : annee < present
        ? b.atteints === b.total ? `Année terminée : tous vos objectifs ${annee} sont atteints.` : `Année terminée : ${pluriel(b.atteints, "objectif atteint", "objectifs atteints")} sur ${b.total}.`
        : `${pourcent(b.fait)} du chemin est fait.${b.finis ? ` Le rythme prévu à fin ${C.MOIS[b.finis - 1]} : ${pourcent(b.attendu)}.` : ""}`;
    const montres = annee > present ? [["avenir", b.total]] : Object.keys(C.STATUTS).filter((s) => s === "atteint" || b.statuts[s]).map((s) => [s, b.statuts[s] ?? 0]);
    boite.replaceChildren(
      h("ul.scores", null, montres.map(([s, n]) => h("li", null, h("strong", null, String(n)), etiquette(s, s === "atteint" && n > 1 ? "Atteints" : s === "rate" && n > 1 ? "Non atteints" : C.STATUTS[s])))),
      h("p", null, phrase),
      annee === present && b.finis > 0 && b.atteints < b.total ? h("p.aide", null, "Sur chaque barre, le petit trait noir montre où vous devriez être.") : "");
  });
  return boite;
}
const etiquette = (s, texte = C.STATUTS[s]) => h("span.statut", { "data-statut": s }, texte);

function ligneAnnuelle(annee, id) {
  const o = annuel(annee, id), present = jour.slice(0, 4), cle = `${annee}/${id}`;
  const petit = h("small"), trait = h("div.trait"), repere = h("span.repere"), etat = h("div.etat");
  const detail = o.mesure === "nombre" ? moisParMois(annee, id) : o.mesure === "etapes" ? listeDEtapes(annee, id) : null;
  const deplier = detail && h("button.lien", { type: "button", "data-cle": `detail/${cle}`, "aria-expanded": String(ouverts.has(cle)), onclick: () => {
    if (!ouverts.delete(cle)) ouverts.add(cle);
    deplier.setAttribute("aria-expanded", String(ouverts.has(cle)));
    detail.hidden = !ouverts.has(cle);
  } }, o.mesure === "nombre" ? "Mois par mois" : "Voir les étapes", h("span.cache", null, ` : ${o.texte}`));
  if (detail) detail.hidden = !ouverts.has(cle);
  const li = h("li.annuel", null,
    h("div.annuel-tete", null, h("p.texte", null, o.texte, petit), etat,
      h("button.modifier", { type: "button", "aria-label": `Modifier : ${o.texte}`, title: "Modifier", "data-cle": `modifier-annuel/${cle}`, onclick: () => ficheAnnuelle(annee, id) }, icone("crayon"))),
    h("div.barre", null, trait, repere),
    h("div.annuel-outils", null,
      o.mesure === "nombre" && annee === present && compteurDuMois(annee, id),
      o.mesure === "oui" && annee <= present && caseAnnuelle(annee, id),
      deplier),
    detail);
  vivant(() => {
    const x = annuel(annee, id), s = C.statut(donnees, x, jour), attendu = C.prevu(x, C.moisFinis(annee, jour)), part = C.avance(donnees, x);
    trait.style.setProperty("--part", part);
    repere.hidden = x.mesure === "oui" || s === "atteint" || attendu <= 0 || attendu >= 1;
    repere.style.setProperty("--part", attendu);
    repere.title = "Rythme prévu";
    etat.replaceChildren(etiquette(s));
    petit.textContent = fr(direAnnuel(x, s, attendu));
  });
  return li;
}
function direAnnuel(o, s, attendu) {
  const fin = `fin ${C.MOIS[+(o.fin ?? 12) - 1]}`;
  if (o.mesure === "oui") {
    const quand = C.atteintLe(donnees, o);
    return quand ? `Atteint le ${C.direJour(quand, { semaine: false })}` : `Prévu avant ${fin}`;
  }
  const n = o.mesure === "nombre" ? C.quantite(o) : C.etapes(o).filter((e) => e.fait).length;
  const phrases = [`${nb(n)} sur ${o.mesure === "nombre" ? `${nb(o.cible)} ${o.unite ?? ""}`.trim() : pluriel(C.total(o), "étape")}, prévu avant ${fin}`];
  if (s === "retard" && attendu < 1) phrases.push(`Rythme prévu à ce jour : ${nb(Math.floor(attendu * C.total(o) + 1e-9))}`);
  const p = s === "retard" ? C.projection(o, jour) : null;
  if (p !== null) phrases.push(`À cette vitesse : ${nb(p)} à ${fin}`);
  return phrases.join(". ");
}
const noterMois = (annee, id, mois, n) =>
  modifier([{ chemin: ["annuels", annee, id, "suivi", mois], valeur: n > 0 ? Math.round(n * 100) / 100 : null }]);
const lireMois = (annee, id, mois) => Number(lire(["annuels", annee, id, "suivi", mois])) || 0;
function saisieDuMois(annee, id, mois, cle) {
  const { texte } = annuel(annee, id);
  const e = h("input", { type: "number", min: 0, step: "any", inputmode: "decimal", "data-cle": `${cle}/${id}/${mois}`, "aria-label": `${C.majuscule(C.MOIS[+mois - 1])} : ${texte}`, onchange: () => noterMois(annee, id, mois, Number(e.value) || 0) });
  return e;
}
function compteurDuMois(annee, id) {
  const { texte, unite = "" } = annuel(annee, id), mois = jour.slice(5, 7), saisie = saisieDuMois(annee, id, mois, "ce-mois");
  const pas = (n) => () => noterMois(annee, id, mois, lireMois(annee, id, mois) + n);
  vivant(() => { saisie.value = lireMois(annee, id, mois); });
  return h("div.compteur", null,
    h("button", { type: "button", "aria-label": `Retirer 1 : ${texte}`, onclick: pas(-1) }, icone("moins")), saisie,
    h("button", { type: "button", "aria-label": `Ajouter 1 : ${texte}`, onclick: pas(1) }, icone("plus")),
    h("span", null, `${unite} en ${C.MOIS[+mois - 1]}`.trim()));
}
// Douze colonnes : ce qui a été fait chaque mois, à corriger directement sous la colonne.
function moisParMois(annee, id) {
  const cases = MOIS_COURTS.map((_, i) => {
    const mois = p2(i + 1), ouvert = `${annee}-${mois}` <= jour.slice(0, 7), colonne = h("span.colonne");
    const saisie = ouvert ? saisieDuMois(annee, id, mois, "mois") : h("span.a-venir", { title: "À venir" });
    vivant(() => {
      const n = lireMois(annee, id, mois), haut = Math.max(1e-9, ...Object.values(annuel(annee, id).suivi ?? {}).map(Number));
      colonne.style.setProperty("--part", n / haut);
      if (ouvert) saisie.value = n || "";
    });
    return h("li", { class: `${annee}-${mois}` === jour.slice(0, 7) && "auj" }, h("span.puits", null, colonne), saisie, h("span", { "aria-hidden": "true" }, MOIS_COURTS[i]));
  });
  return h("div.annuel-detail", null, h("p.aide", null, "Écrivez sous chaque mois ce que vous avez fait pendant ce mois."), h("ol.douze", null, cases));
}
function listeDEtapes(annee, id) {
  const ouvert = annee <= jour.slice(0, 4);
  return h("div.annuel-detail", null, h("ul.lignes", null, C.etapes(annuel(annee, id)).map((etape) => {
    const chemin = ["annuels", annee, id, "etapes", etape.id], petit = h("small");
    const e = h("input.case", { type: "checkbox", disabled: !ouvert, "aria-label": etape.texte, "data-cle": `etape/${id}/${etape.id}`, onchange: () => {
      const { fait, ...reste } = lire(chemin);
      modifier([{ chemin, valeur: e.checked ? { ...reste, fait: jour } : reste }]);
    } });
    const li = h("li.ligne", null, h("label", null, e, h("span.texte", null, etape.texte, petit)));
    vivant(() => { const fait = lire(chemin)?.fait; e.checked = Boolean(fait); li.classList.toggle("fait", Boolean(fait)); petit.textContent = fait ? fr(`Fait le ${C.direJour(fait, { semaine: false })}`) : ""; });
    return li;
  })));
}
function caseAnnuelle(annee, id) {
  const e = h("input.case", { type: "checkbox", "data-cle": `atteint/${id}`, "aria-label": `C’est atteint : ${annuel(annee, id).texte}`, onchange: () => {
    const o = annuel(annee, id), valeur = e.checked ? jour : null;
    modifier([...(C.partage(donnees, o) ? [{ chemin: ["objectifs", o.source, "atteint"], valeur }, { chemin: ["coches", o.source, "total"], valeur: e.checked ? 1 : null }] : []), { chemin: ["annuels", annee, id, "atteint"], valeur }]);
  } });
  vivant(() => { e.checked = Boolean(C.atteintLe(donnees, annuel(annee, id))); });
  return h("label.c-est-fait", null, e, h("span", null, "C’est atteint"));
}
// Objectifs du plan pas encore atteints : un clic ouvre la fiche déjà remplie.
function reprendre(annee, liste) {
  const pris = new Set(liste.map((o) => o.source));
  const reste = C.objectifs(donnees, (o) => !pris.has(o.id) && !o.fini && ((o.rythme === "unique" && !o.atteint) || o.rythme === "an"));
  if (!reste.length) return null;
  const e = h("details.reprendre", { open: ouverts.has("reprendre"), ontoggle: () => (e.open ? ouverts.add("reprendre") : ouverts.delete("reprendre")) },
    h("summary", null, `Reprendre un objectif de mon plan (${reste.length})`),
    h("ul.lignes.colonnes", null, reste.map((o) => h("li.ligne", null, h("button.reprise", { type: "button", "data-cle": `reprendre/${o.id}`, onclick: () => ficheAnnuelle(annee, null, { texte: o.texte, compte: o.compte, source: o.id, mesure: o.cible ? "nombre" : "oui", cible: o.cible, unite: o.unite, fin: o.echeance?.startsWith(annee) ? o.echeance.slice(5) : "12" }) },
      icone("plus"), h("span.texte", null, o.texte, h("small", null, titreDuCompte(o.compte))))))));
  return e;
}
function ficheAnnuelle(annee, id, modele = {}) {
  const o = id ? annuel(annee, id) : { texte: "", compte: "spirituel", mesure: "nombre", fin: "12", ...modele };
  const champ = (nom, ...e) => h("label.champ", null, h("span", null, nom), ...e);
  const choix = (nom, options, valeur) => h("select", { name: nom, value: valeur }, options.map(([v, t]) => h("option", { value: v }, t)));
  const texte = h("textarea", { name: "texte", required: true, rows: 2, maxlength: 500, value: o.texte });
  const mesure = choix("mesure", Object.entries(C.MESURES), o.mesure);
  const cible = h("input", { name: "cible", inputmode: "decimal", placeholder: "Exemple : 12", value: o.cible ? String(o.cible).replace(".", ",") : "" });
  const lignes = h("textarea", { name: "etapes", rows: 4, placeholder: "Une étape par ligne", value: C.etapes(o).map((e) => e.texte).join("\n") });
  const erreur = h("p.fiche-erreur", { role: "alert" });
  const selon = { nombre: [champ("Combien ?", cible), champ("De quoi ?", h("input", { name: "unite", maxlength: 30, placeholder: "Exemple : livres", value: o.unite ?? "" }))], etapes: [champ("Mes étapes", lignes)] };
  const suivreMesure = () => { for (const [m, l] of Object.entries(selon)) l.forEach((e) => { e.hidden = m !== mesure.value; }); erreur.textContent = ""; };
  mesure.addEventListener("change", suivreMesure);
  suivreMesure();
  const debut = o.debut ?? (annee === jour.slice(0, 4) ? jour.slice(5, 7) : "01");
  const fiche = $("#fiche");
  const valider = (e) => {
    e.preventDefault();
    const f = new FormData(formulaire), v = (nom) => String(f.get(nom) ?? "").trim(), m = v("mesure");
    if (!v("texte")) return texte.focus();
    const n = Number(v("cible").replace(/\s/g, "").replace(",", ".")), noms = enLignes(lignes.value);
    if (m === "nombre" && !(n > 0 && Number.isFinite(n))) { erreur.textContent = "Écrivez le nombre à atteindre, par exemple 12."; return cible.focus(); }
    if (m === "etapes" && !noms.length) { erreur.textContent = "Écrivez au moins une étape."; return lignes.focus(); }
    const anciennes = C.etapes(o), marque = Date.now().toString(36);
    // Une étape dont le texte ne change pas garde sa coche.
    const neuves = Object.fromEntries(noms.map((nom, i) => {
      const k = anciennes.findIndex((x) => x.texte === nom), a = k < 0 ? null : anciennes.splice(k, 1)[0];
      return [a?.id ?? `e${marque}${i}`, { texte: nom, ordre: i, ...(a?.fait && { fait: a.fait }) }];
    }));
    const neuf = { texte: v("texte").replace(/\s+/g, " "), compte: v("compte"), mesure: m, fin: v("fin"), debut: debut > v("fin") ? v("fin") : debut,
      cible: m === "nombre" ? n : null, unite: m === "nombre" ? v("unite") || null : null, etapes: m === "etapes" ? neuves : null };
    if (id) {
      const operations = Object.entries(neuf).filter(([c, x]) => JSON.stringify(o[c] ?? null) !== JSON.stringify(x)).map(([c, valeur]) => ({ chemin: ["annuels", annee, id, c], valeur }));
      if (operations.length) modifier(operations, { redessiner: true });
    } else {
      const valeur = Object.fromEntries(Object.entries({ ...neuf, source: o.source ?? null }).filter(([, x]) => x !== null));
      valeur.ordre = Math.max(0, ...C.annuels(donnees, annee).map((x) => x.ordre ?? 0)) + 10;
      modifier([{ chemin: ["annuels", annee, `a${marque}`], valeur }], { redessiner: true });
      annoncer("Objectif ajouté.");
    }
    fiche.close();
  };
  const formulaire = h("form", { method: "dialog", onsubmit: valider },
    h("h2", { id: "fiche-titre" }, id ? "Modifier l’objectif" : `Nouvel objectif ${annee}`),
    champ("Mon objectif", texte),
    h("div.champs", null,
      champ("Compte", choix("compte", comptesTries().map(([cle, c]) => [cle, c.titre]), o.compte)),
      champ("À atteindre avant la fin de", choix("fin", C.MOIS.map((nom, i) => [p2(i + 1), `${C.majuscule(nom)} ${annee}`]), o.fin ?? "12"))),
    champ("Comment le mesurer ?", mesure),
    h("div.champs", null, selon.nombre), selon.etapes, erreur,
    h("div.actions", null,
      h("button.bouton.plein", { type: "submit" }, "Enregistrer"),
      h("button.bouton", { type: "button", onclick: () => fiche.close() }, "Annuler"),
      id && h("button.lien.retirer", { type: "button", onclick: () => {
        fiche.close();
        const copie = structuredClone(donnees.annuels[annee][id]), chemin = ["annuels", annee, id];
        modifier([{ chemin, valeur: null }], { redessiner: true });
        annoncer("Objectif retiré.", "Annuler", () => modifier([{ chemin, valeur: copie }], { redessiner: true }));
      } }, "Retirer cet objectif")));
  fiche.replaceChildren(formulaire);
  fiche.showModal();
  if (!id) texte.focus();
}
// Courbe de l'année : le chemin fait, face au rythme prévu.
function courbe(annee) {
  const boite = h("div.courbe"), H = 280, haut = 14, bas = 30;
  let largeurVue = 0, choisi = null;
  const dessiner = () => {
    const W = boite.clientWidth;
    if (!W) return;
    const { mois } = C.bilanDeLAnnee(donnees, annee, jour), gauche = 48, droite = 8;
    const pas = (W - gauche - droite) / 12, x = (i) => gauche + pas * (i + 0.5), y = (v) => haut + (1 - v) * (H - haut - bas);
    const s = svg("svg", { width: W, height: H, role: "img", tabindex: 0, "aria-label": `Avancement ${annee}. ${mois.filter((m) => m.fait !== null).map((m, i) => `${C.MOIS[i]} : ${pourcent(m.fait)}`).join(", ") || "Pas encore commencé"}.` });
    const ecrire = (t, a, classe) => { const e = svg("text", { ...a, class: classe }); e.textContent = t; s.append(e); };
    for (const v of [0, 0.5, 1]) {
      s.append(svg("line", { x1: gauche, x2: W - droite, y1: y(v), y2: y(v), class: "grille" }));
      ecrire(pourcent(v).replace(" ", "\u00a0"), { x: gauche - 8, y: y(v) + 5, "text-anchor": "end" }, "axe");
    }
    C.MOIS.forEach((nom, i) => ecrire(pas < 42 ? nom[0].toUpperCase() : MOIS_COURTS[i], { x: x(i), y: H - 6, "text-anchor": "middle" }, "axe"));
    const trace = (cle) => mois.map((m, i) => [m[cle], i]).filter(([v]) => v !== null).map(([v, i], k) => `${k ? "L" : "M"}${x(i)} ${y(v)}`).join("");
    s.append(svg("path", { d: trace("prevu"), class: "prevu" }), svg("path", { d: trace("fait") || "M0 0", class: "fait" }));
    const dernier = mois.findLastIndex((m) => m.fait !== null);
    if (dernier >= 0) {
      s.append(svg("circle", { cx: x(dernier), cy: y(mois[dernier].fait), r: 5, class: "point" }));
      ecrire(pourcent(mois[dernier].fait), { x: x(dernier) + (dernier > 9 ? -10 : 10), y: Math.max(haut + 12, y(mois[dernier].fait) + (mois[dernier].fait < 0.1 ? -10 : 5)), "text-anchor": dernier > 9 ? "end" : "start" }, "valeur");
    }
    const fil = svg("line", { y1: haut, y2: H - bas, class: "fil", visibility: "hidden" });
    s.append(fil);
    const bulle = h("div.bulle", { hidden: true });
    const viser = (i) => {
      choisi = i;
      bulle.hidden = i === null;
      fil.setAttribute("visibility", i === null ? "hidden" : "visible");
      if (i === null) return;
      fil.setAttribute("x1", x(i));
      fil.setAttribute("x2", x(i));
      bulle.replaceChildren(h("p", null, C.majuscule(`${C.MOIS[i]} ${annee}`)),
        ...[["fait", "Fait", mois[i].fait], ["prevu", "Prévu", mois[i].prevu]].filter(([, , v]) => v !== null).map(([c, nom, v]) => h("p", null, h("i", { class: c }), h("strong", null, pourcent(v)), ` ${nom}`)));
      bulle.style.left = `${Math.min(W - bulle.offsetWidth, Math.max(0, x(i) + (i > 7 ? -bulle.offsetWidth - 10 : 10)))}px`;
    };
    const versMois = (e) => viser(Math.min(11, Math.max(0, Math.floor((e.clientX - s.getBoundingClientRect().left - gauche) / pas))));
    s.addEventListener("pointermove", versMois);
    s.addEventListener("pointerdown", versMois);
    s.addEventListener("pointerleave", () => viser(null));
    s.addEventListener("focus", () => choisi === null && viser(Math.max(0, dernier)));
    s.addEventListener("blur", () => viser(null));
    s.addEventListener("keydown", (e) => {
      const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!n) return;
      e.preventDefault();
      viser(Math.min(11, Math.max(0, (choisi ?? 0) + n)));
    });
    boite.replaceChildren(h("p.legende", null, h("span", null, h("i.fait"), "Chemin fait"), h("span", null, h("i.prevu"), "Rythme prévu")), h("div.dessin", null, s, bulle));
  };
  new ResizeObserver(() => { if (boite.clientWidth !== largeurVue) { largeurVue = boite.clientWidth; dessiner(); } }).observe(boite);
  vivant(dessiner);
  return boite;
}
function chiffresDuMois(annee) {
  const corps = h("tbody");
  vivant(() => corps.replaceChildren(...C.bilanDeLAnnee(donnees, annee, jour).mois.map((m, i) => h("tr", null, h("th", { scope: "row" }, C.majuscule(C.MOIS[i])), h("td", null, m.fait === null ? "À venir" : pourcent(m.fait)), h("td", null, pourcent(m.prevu))))));
  return h("details.reprendre", null, h("summary", null, "Voir les chiffres"),
    h("table.chiffres-mois", null, h("thead", null, h("tr", null, ["Mois", "Chemin fait", "Rythme prévu"].map((n) => h("th", { scope: "col" }, n)))), corps));
}

// ---------- Suivi mensuel ----------
function vueSuivi() {
  const annee = (annees.suivi ??= jour.slice(0, 4));
  const premiere = Math.min(+jour.slice(0, 4), ...Object.keys(donnees.suivi ?? {}).map(Number));
  const liste = Array.from({ length: +jour.slice(0, 4) + 1 - premiere + 1 }, (_, i) => String(premiere + i));
  const colonnes = [["objectif", "Objectif"], ["progression", "Progression"], ["ajustement", "Action d’ajustement"]];
  const tenu = (mois) => {
    const e = h("div.tenu");
    vivant(() => {
      const b = mois > jour.slice(0, 7) ? {} : C.bilanDuMois(donnees, mois, jour);
      const l = [["jour", "Jours"], ["semaine", "Semaines"], ["mois", "Mois"]].filter(([r]) => b[r]?.total);
      e.replaceChildren(...l.map(([r, nom]) => {
        const trait = h("span.trait");
        trait.style.setProperty("--part", b[r].faits / b[r].total);
        return h("p", null, h("span", null, nom), h("strong", null, `${nb(b[r].faits)} sur ${nb(b[r].total)}`), trait);
      }));
      if (!l.length) e.replaceChildren(h("p.rien", null, mois > jour.slice(0, 7) ? "À venir" : "Pas de coche"));
    });
    return e;
  };
  return partie("suivi", "Suivi mensuel", { nav: choisirAnnee("suivi", liste, () => true), aide: "La colonne « Tenu » se calcule seule avec vos coches. Écrivez le reste à la fin de chaque mois." },
    h("table.a-remplir.mensuel", { role: "table", "aria-label": `Suivi mensuel ${annee}` },
      h("thead", { role: "rowgroup" }, h("tr", { role: "row" }, ["Mois", "Tenu", ...colonnes.map(([, n]) => n)].map((n) => h("th", { scope: "col", role: "columnheader" }, n)))),
      h("tbody", { role: "rowgroup" }, C.MOIS.map((nom, m) => {
        const mois = `${annee}-${String(m + 1).padStart(2, "0")}`;
        return h("tr", { role: "row", class: mois === jour.slice(0, 7) && "auj" }, h("th", { scope: "row", role: "rowheader" }, C.majuscule(nom)), h("td", { role: "cell", "data-nom": "Tenu" }, tenu(mois)),
          colonnes.map(([cle, n]) => h("td", { role: "cell", "data-nom": n }, bloc(["suivi", annee, mois.slice(5), cle], { titre: null, nom: `${n}, ${nom} ${annee}`, indice: "Écrire ici", liste: false, classe: "discret" }))));
      }))));
}

// ---------- Ma vision ----------
const PLANS = [["professionnel", "professionnel"], ["spirituel", "spirituel"], ["marital", "marital"], ["familial", "familial"], ["social", "social"], ["ministere", "du ministère"], ["caractere", "de caractère"], ["emotionnel", "émotionnel"], ["accomplissement", "d’accomplissement personnel"]];
const URGENCES = [["ui", "Urgent et important"], ["i", "Important mais non urgent"], ["u", "Urgent mais pas important"], ["n", "Ni urgent ni important"]];
function taches() {
  const liste = (genre) => Object.entries(donnees.taches ?? {}).filter(([, t]) => t.genre === genre).sort((a, b) => a[1].ordre - b[1].ordre);
  const tache = ([id]) => {
    const t = donnees.taches[id];
    const e = h("input.case", { type: "checkbox", "aria-label": t.texte, "data-cle": `tache/${id}`, onchange: () => modifier([{ chemin: ["taches", id, "fait"], valeur: e.checked ? jour : null }]) });
    const li = h("li.ligne", null, h("label", null, e, h("span.texte", null, t.texte)),
      h("button.modifier", { type: "button", title: "Retirer", "aria-label": `Retirer : ${t.texte}`, onclick: () => {
        const copie = structuredClone(donnees.taches[id]);
        modifier([{ chemin: ["taches", id], valeur: null }], { redessiner: true });
        annoncer("Tâche retirée.", "Annuler", () => modifier([{ chemin: ["taches", id], valeur: copie }], { redessiner: true }));
      } }, icone("croix")),
      h("select", { "aria-label": `Déplacer : ${t.texte}`, value: t.genre, "data-cle": `genre/${id}`, onchange: (x) => modifier([{ chemin: ["taches", id, "genre"], valeur: x.target.value }], { redessiner: true }) }, URGENCES.map(([v, nom]) => h("option", { value: v }, nom))));
    vivant(() => { const fait = Boolean(lire(["taches", id])?.fait); e.checked = fait; li.classList.toggle("fait", fait); });
    return li;
  };
  return h("div.urgences", null, URGENCES.map(([genre, nom]) => {
    const champ = h("input", { name: "tache", maxlength: 300, autocomplete: "off", "aria-label": `Nouvelle tâche, ${nom.toLowerCase()}`, placeholder: "Nouvelle tâche", "data-cle": `nouvelle/${genre}` });
    return h("div.urgence", { "data-genre": genre }, h("h3", null, nom), h("ul.lignes", null, liste(genre).map(tache)),
      h("form", { onsubmit: (e) => {
        e.preventDefault();
        const texte = champ.value.trim();
        if (texte) modifier([{ chemin: ["taches", `t${Date.now().toString(36)}`], valeur: { texte, genre, ordre: Date.now() } }], { redessiner: true });
      } }, champ, h("button.bouton", { type: "submit" }, "Ajouter")));
  }));
}
function vueVision() {
  return [
    partie("personnelle", "Ma vision personnelle", { aide: `${donnees.prenom ? `${donnees.prenom}, voici` : "Voici"} ce que tu dois devenir :` },
      h("div.plans", null, PLANS.map(([cle, nom], i) => bloc(["personnelle", cle], { titre: numerote(`${i + 1}. Sur le plan ${nom}`), nom: `Sur le plan ${nom}`, classe: "carte" })))),
    partie("smart", "Mes objectifs SMART", {}, tableau("smart", "Objectifs SMART", [["objectif", "Objectif"], ["specifique", "Spécifique"], ["mesurable", "Mesurable"], ["atteignable", "Atteignable"], ["realiste", "Réaliste"], ["temporel", "Temporel"]], true)),
    partie("taches", "Classement des tâches", { aide: "Selon l’urgence et l’importance." }, taches()),
    partie("freins", "Les freins et solutions", {}, tableau("freins", "Les freins et solutions", [["objectif", "Objectif"], ["obstacle", "Obstacle possible"], ["solution", "Solution"]], true)),
  ];
}

// ---------- Bilans ----------
const DOMAINES = [["carriere", "Carrière et étude"], ["sante", "Santé"], ["finances", "Finances"], ["spirituel", "Spirituel"]];
const IDEAUX = [["carriere", "Carrière et étude"], ["sante", "Santé"], ["developpement", "Développement personnel"], ["relations", "Relations"], ["christ", "Ma relation avec Christ, vie spirituelle"]];
function vueBilans() {
  const suite = (debut, fin) => Array.from({ length: fin - debut + 1 }, (_, i) => String(debut + i));
  const present = +jour.slice(0, 4);
  const plein = (racine) => (a) => Object.values(donnees[racine]?.[a] ?? {}).some((x) => (typeof x === "string" ? x : Object.values(x ?? {}).some(Boolean)));
  const dernier = (racine, liste) => liste.filter(plein(racine)).at(-1) ?? liste.at(-1);
  const anneesBilan = suite(2024, present), anneesVision = suite(2025, present + 1);
  const a = (annees.bilans ??= dernier("bilans", anneesBilan)), v = (annees.visions ??= dernier("visions", anneesVision));
  return [
    partie("bilan", `Bilan ${a}`, { nav: choisirAnnee("bilans", anneesBilan, plein("bilans")) },
      h("div.bilan", null, DOMAINES.map(([cle, nom]) => h("div.rangee", null, h("h3", null, nom),
        [["reussites", `Réussites en ${a}`], ["defis", "Défis rencontrés"], ["lecons", "Leçons apprises"]].map(([c, titre]) => bloc(["bilans", a, cle, c], { titre, niveau: "h4", nom: `${titre}, ${nom}`, classe: c })))))),
    partie("ideal", `Ma vision idéale pour ${v}`, { nav: choisirAnnee("visions", anneesVision, plein("visions")) },
      h("div.plans", null, IDEAUX.map(([cle, nom]) => bloc(["visions", v, cle], { titre: nom, classe: "carte" })))),
  ];
}

// ---------- Priorités et éloge ----------
function vuePriorites() {
  const priorites = bloc(["priorites", "liste"], { titre: null, nom: "Mes priorités" });
  priorites.classList.add("rangs");
  return [
    partie("mes-priorites", "Mes priorités", { aide: "Ce qui compte le plus pour moi…" }, priorites),
    partie("mon-eloge", "Éloge funèbre", { aide: "Ce dont je veux qu’on se souvienne à mon sujet…" },
      h("div.eloge", null, Object.entries(donnees.eloge).sort((a, b) => a[1].ordre - b[1].ordre).map(([cle, e]) => bloc(["eloge", cle, "texte"], { titre: numerote(`${e.ordre}. ${e.titre}`), nom: e.titre, liste: false, classe: "carte" })))),
  ];
}

// ---------- Plan familial : une seule page, dans l'ordre du document ----------
function ficheDEnfant({ id, nom, age }) {
  const enfant = () => ({ id, ...donnees.famille.enfants[id] }), base = ["famille", "enfants", id], points = C.pointsDe(enfant());
  const pris = new Set(points.map((p) => p.cle)), reste = C.POINTS_ENFANT.map(([groupe, l]) => [groupe, l.filter(([c]) => !pris.has(`p_${c}`))]).filter(([, l]) => l.length);
  const choix = h("select", { "aria-label": `Points à revoir pour ${nom}`, "data-cle": `menu-enfant/${id}`, onchange: () => {
    const [genre, v] = choix.value.split("/"), ordre = Date.now();
    if (genre === "autre") { choix.value = ""; return modifierPoint(base, null); }
    const cles = genre === "tout" ? reste[+v][1].map(([c]) => `p_${c}`) : genre === "point" ? [`p_${v}`] : [];
    if (!cles.length) return;
    modifier(cles.map((c) => ({ chemin: [...base, c], valeur: { ordre } })), { redessiner: true });
    allerAuPoint([...base, cles[0]]);
  } },
    h("option", { value: "" }, "Choisir un point à revoir…"),
    reste.map(([groupe, l], i) => h("optgroup", { label: groupe }, l.map(([c, titre]) => h("option", { value: `point/${c}` }, titre)), l.length > 1 && h("option", { value: `tout/${i}` }, `Tout ajouter : ${groupe.toLowerCase()}`))),
    h("option", { value: "autre/" }, "Autre point, à écrire"));
  const trait = h("div.trait"), total = h("p.chiffres.total-enfant");
  vivant(() => {
    const faits = points.filter((p) => lire([...base, p.cle, "fait"])).length;
    trait.style.setProperty("--part", points.length ? faits / points.length : 0);
    total.textContent = fr(`${faits} sur ${points.length} revus`);
  });
  return h("div.enfant", null,
    h("div.annuel-tete", null, h("span.avatar", { "aria-hidden": "true" }, nom.slice(0, 1).toUpperCase()), h("h3", null, nom, age && h("small", null, age)),
      h("button.modifier", { type: "button", "aria-label": `Modifier : ${nom}`, title: "Modifier", "data-cle": `modifier-enfant/${id}`, onclick: () => modifierEnfant(id) }, icone("crayon"))),
    points.length > 0 && [total, trait],
    choix,
    [...new Set(points.map((p) => p.groupe))].map((g) => {
      const l = points.filter((p) => p.groupe === g), compte = h("span.chiffres");
      vivant(() => { compte.textContent = `${l.filter((p) => lire([...base, p.cle, "fait"])).length} sur ${l.length}`; });
      return h("section.groupe-points", null, h("h4", null, g, compte), h("ul", null, l.map((p) => pointDEnfant(base, p, nom))));
    }));
}
function allerAuPoint(chemin) {
  const e = $(`[data-cle="${[...chemin, "actions"].join("/")}"]`);
  e?.closest("li").scrollIntoView({ block: "center" });
  e?.focus({ preventScroll: true });
}
// Titre et texte se changent ; vides ou inchangés, ils reprennent ceux du modèle.
function ficheTitre(entete, { modele, valeurs = {}, aide: libelle }, garder) {
  const fiche = $("#fiche");
  const titre = h("input", { name: "titre", maxlength: 120, autocomplete: "off", required: !modele, value: valeurs.titre ?? modele?.[0] ?? "" });
  const aide = libelle && h("textarea", { name: "aide", rows: 3, maxlength: 500, value: valeurs.aide ?? modele?.[1] ?? "" });
  const formulaire = h("form", { method: "dialog", onsubmit: (e) => {
    e.preventDefault();
    const net = (x, i) => { const v = x.value.replace(/\s+/g, " ").trim(); return v && v !== modele?.[i] ? v : null; };
    const neuf = { titre: net(titre, 0), ...(aide && { aide: net(aide, 1) }) };
    if (!modele && !neuf.titre) return titre.focus();
    fiche.close();
    garder(neuf);
  } },
    h("h2", { id: "fiche-titre" }, entete),
    h("label.champ", null, h("span", null, "Titre"), titre), aide && h("label.champ", null, h("span", null, libelle), aide),
    h("div.actions", null, h("button.bouton.plein", { type: "submit" }, "Enregistrer"), h("button.bouton", { type: "button", onclick: () => fiche.close() }, "Annuler")));
  viderSaisies();
  fiche.replaceChildren(formulaire);
  fiche.showModal();
  titre.focus();
}
const changer = (chemin, neuf) => modifier(Object.entries(neuf).map(([c, valeur]) => ({ chemin: [...chemin, c], valeur })), { redessiner: true });
function modifierPoint(base, cle) {
  const modele = cle && C.POINTS_ENFANT.flatMap(([, l]) => l).find(([c]) => `p_${c}` === cle)?.slice(1);
  ficheTitre(cle ? "Modifier le point" : "Ajouter un point", { modele, valeurs: cle ? lire([...base, cle]) : {}, aide: "Ce qu’il faut revoir" }, (neuf) => {
    if (cle) return changer([...base, cle], neuf);
    const ordre = Date.now(), chemin = [...base, `p_x${ordre.toString(36)}`];
    modifier([{ chemin, valeur: { titre: neuf.titre, ...(neuf.aide && { aide: neuf.aide }), ordre } }], { redessiner: true });
    allerAuPoint(chemin);
  });
}
// Titres du bilan familial : les mêmes pour toutes les années.
function titreDuBilan(cle, nom, question) {
  const chemin = ["famille", "titres", cle], valeurs = lire(chemin) ?? {}, titre = valeurs.titre ?? nom;
  return { nom: titre, question: question && (valeurs.aide ?? question),
    crayon: h("button.modifier", { type: "button", title: "Modifier le titre", "aria-label": `Modifier le titre : ${titre}`, "data-cle": `modifier-titre/${cle}`,
      onclick: () => ficheTitre("Modifier le titre", { modele: [nom, question], valeurs, aide: question && "Question" }, (neuf) => changer(chemin, neuf)) }, icone("crayon")) };
}
function pointDEnfant(base, { cle, titre, aide }, nom) {
  const chemin = [...base, cle], dire = titre || "Autre point";
  const e = h("input.case", { type: "checkbox", "aria-label": `Fait : ${dire}, ${nom}`, "data-cle": `case/${chemin.join("/")}`, onchange: () => modifier([{ chemin: [...chemin, "fait"], valeur: e.checked ? jour : null }]) });
  const petit = h("small");
  const li = h("li.ligne.point", null,
    h("label", null, e, h("span.texte", null, h("strong", null, dire), h("small", null, aide), petit)),
    h("div.boutons", null, h("button.modifier", { type: "button", title: "Modifier", "aria-label": `Modifier : ${dire}`, "data-cle": `modifier-point/${chemin.join("/")}`, onclick: () => modifierPoint(base, cle) }, icone("crayon")),
    h("button.modifier", { type: "button", title: "Retirer", "aria-label": `Retirer : ${dire}`, onclick: () => {
      viderSaisies();
      const copie = structuredClone(lire(chemin));
      modifier([{ chemin, valeur: null }], { redessiner: true });
      annoncer("Point retiré.", "Annuler", () => modifier([{ chemin, valeur: copie }], { redessiner: true }));
    } }, icone("croix"))),
    bloc([...chemin, "actions"], { titre: null, nom: `Ce que nous prévoyons : ${dire}`, indice: "Ce que nous prévoyons", classe: "discret" }));
  vivant(() => { const fait = lire(chemin)?.fait; e.checked = Boolean(fait); li.classList.toggle("fait", Boolean(fait)); petit.textContent = fait ? fr(`Fait le ${C.direJour(fait, { semaine: false })}`) : ""; });
  return li;
}
function modifierEnfant(id) {
  const o = id ? donnees.famille.enfants[id] : {}, fiche = $("#fiche");
  const nom = h("input", { name: "nom", required: true, maxlength: 60, autocomplete: "off", value: o.nom ?? "" });
  const age = h("input", { name: "age", maxlength: 60, autocomplete: "off", placeholder: "Exemple : 8 mois", value: o.age ?? "" });
  const formulaire = h("form", { method: "dialog", onsubmit: (e) => {
    e.preventDefault();
    if (!nom.value.trim()) return nom.focus();
    const neuf = { nom: nom.value.trim(), age: age.value.trim() || null };
    fiche.close();
    if (id) modifier(Object.entries(neuf).map(([c, valeur]) => ({ chemin: ["famille", "enfants", id, c], valeur })), { redessiner: true });
    else modifier([{ chemin: ["famille", "enfants", `e${Date.now().toString(36)}`], valeur: { nom: neuf.nom, ...(neuf.age && { age: neuf.age }), ordre: Date.now() } }], { redessiner: true });
  } },
    h("h2", { id: "fiche-titre" }, id ? "Modifier l’enfant" : "Ajouter un enfant"),
    h("label.champ", null, h("span", null, "Prénom"), nom), h("label.champ", null, h("span", null, "Âge"), age),
    h("div.actions", null, h("button.bouton.plein", { type: "submit" }, "Enregistrer"), h("button.bouton", { type: "button", onclick: () => fiche.close() }, "Annuler"),
      id && h("button.lien.retirer", { type: "button", onclick: () => {
        fiche.close();
        const chemin = ["famille", "enfants", id], copie = structuredClone(lire(chemin));
        modifier([{ chemin, valeur: null }], { redessiner: true });
        annoncer("Enfant retiré de la page.", "Annuler", () => modifier([{ chemin, valeur: copie }], { redessiner: true }));
      } }, "Retirer de la page")));
  fiche.replaceChildren(formulaire);
  fiche.showModal();
  if (!id) nom.focus();
}
const BILAN_COUPLE = [
  ["amour", "1. Notre amour", "Chacun de nous se sent-il important aux yeux de l’autre ?"],
  ["equipe", "2. Notre équipe", "Nous sommes-nous soutenus dans les moments difficiles ?"],
  ["dialogue", "3. Notre dialogue", "Avons-nous pu tout nous dire, et nous sommes-nous compris ?"],
  ["raisons", "4. Ce qui nous unit", "Pourquoi avançons-nous ensemble ? L’un de nous a-t-il mis un projet de côté ?"],
  ["intimite", "5. Notre vie à deux", "Avons-nous protégé nos moments à deux, sans nous couper des autres ?"],
  ["valeurs", "6. Nos valeurs", "Quelles règles comptent pour nous ? Les avons-nous respectées ?"],
  ["evolution", "7. Notre évolution", "Qu’est-ce qui a changé entre nous cette année ? Que voulons-nous améliorer ?"],
];
const avecIcone = (nom, titre) => [h("span.rond", null, icone(nom)), titre];
// Haut de la page : ce qui est fait pour les enfants, et les raccourcis vers le bas de la page.
function accueilFamille() {
  const points = C.enfants(donnees).flatMap((e) => C.pointsDe({ id: e.id, ...donnees.famille.enfants[e.id] }).map((p) => ["famille", "enfants", e.id, p.cle, "fait"]));
  const faits = h("strong");
  vivant(() => { faits.textContent = String(points.filter(lire).length); });
  const rond = (nom, texte, vers) => h("button.raccourci", { type: "button", "data-cle": `raccourci/${vers}`, onclick: () => {
    const cible = $(`#partie-${vers}`);
    cible.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    cible.tabIndex = -1;
    cible.focus({ preventScroll: true });
  } }, h("span.rond", null, icone(nom)), texte);
  return h("section.accueil", { "aria-label": donnees.famille?.titre || "Plan familial" },
    donnees.famille?.titre ? h("h2.titre-plan", null, donnees.famille.titre) : "",
    points.length > 0 && [h("p.accueil-chiffre", null, faits, h("span", null, ` sur ${points.length}`)),
      h("p", null, points.length > 1 ? "points revus pour les enfants" : "point revu pour les enfants")],
    h("div.raccourcis", null, rond("drapeau", "Projets", "nos-projets"), rond("bilan", "Bilan", "notre-bilan"), rond("cible", "Objectifs", "nos-objectifs"), rond("enfant", "Enfants", "enfants")));
}
function vueFamille() {
  // Le bilan porte sur l'année qui s'achève (dès décembre), les objectifs sur la suivante.
  const present = +jour.slice(0, 4), derniere = Math.max(2026, jour.slice(5, 7) === "12" ? present : present - 1);
  const liste = Array.from({ length: derniere - 2026 + 1 }, (_, i) => String(2026 + i));
  const a = (annees.famille ??= String(derniere)), suivante = String(+a + 1);
  const rempli = (x) => Object.values(donnees.famille?.bilans?.[x] ?? {}).some(Boolean);
  const relation = titreDuBilan("relation", "Relation époux et épouse");
  return h("div.famille", null,
    accueilFamille(),
    partie("notre-vision", "Vision", {}, h("div.plans.visions", null,
      bloc(["famille", "vision"], { titre: avecIcone("famille", "Vision de notre famille"), nom: "Vision de notre famille", liste: false }),
      bloc(["famille", "couple"], { titre: avecIcone("coeur", "Vision du couple"), nom: "Vision du couple", liste: false }))),
    partie("notre-mission", "Mission", {}, h("div.sous-titre.mission", null, bloc(["famille", "engagements"], { titre: null, nom: "Mission" }))),
    partie("nos-projets", "Nos projets", {}, h("div.sous-titre.projets", null, bloc(["famille", "projets"], { titre: null, nom: "Nos projets" }))),
    partie("notre-bilan", `Bilan ${a}`, { nav: liste.length > 1 && choisirAnnee("famille", liste, rempli) },
      h("div.groupe", null, h("div.bloc-tete", null, h("h3", null, relation.nom), relation.crayon), h("div.plans.questions", null,
        BILAN_COUPLE.map(([cle, ...modele]) => {
          const { nom, question, crayon } = titreDuBilan(`couple_${cle}`, ...modele);
          return bloc(["famille", "bilans", a, `couple_${cle}`], { titre: [numerote(nom), h("small", null, question)], nom, crayon, niveau: "h4", liste: false, indice: "Notre réponse", classe: "carte" });
        }))),
      h("div.plans.domaines", null,
        [["spirituel", "Sur le plan spirituel", "foi"], ["finances", "Finances", "argent"], ["education", "Éducation", "livre"], ["autres", "Autres", "plusieurs"]].map(([cle, modele, dessin]) => {
          const { nom, crayon } = titreDuBilan(cle, modele);
          return bloc(["famille", "bilans", a, cle], { titre: avecIcone(dessin, nom), nom, crayon, classe: "carte" });
        }))),
    partie("nos-objectifs", `Nos objectifs ${suivante}`, {},
      tableau(["famille", `objectifs${suivante}`], `Nos objectifs ${suivante}`, [["objectif", "Objectif"], ["actions", "Actions à mener"]], true)),
    partie("enfants", "Enfants", { aide: "Pour chaque enfant, choisissez dans le menu les points à revoir. Écrivez ce que vous prévoyez, puis cochez quand c’est fait." },
      C.enfants(donnees).map(ficheDEnfant),
      h("button.ajouter", { type: "button", "data-cle": "ajouter-enfant", onclick: () => modifierEnfant() }, icone("plus"), "Ajouter un enfant")),
  );
}

// ---------- affichage ----------
const VUES = { plus: vuePlus, famille: vueFamille, rapport: vueFamille, "objectifs-famille": vueFamille, cocher: vueCocher, objectifs: vueObjectifs, comptes: vueComptes, compte: vueCompte, suivi: vueSuivi, vision: vueVision, bilans: vueBilans, priorites: vuePriorites };
function afficher() {
  viderSaisies();
  const [demande, detail] = location.hash.slice(1).split("/");
  const nom = VUES[demande] ? demande : "cocher";
  const cle = document.activeElement?.dataset?.cle, y = scrollY;
  vivants = [];
  $("#vue").replaceChildren(...[VUES[nom](detail)].flat());
  const famille = VUES[nom] === vueFamille;
  $("#avatar").textContent = (donnees.prenom ?? "").slice(0, 1).toUpperCase();
  const actif = { compte: "comptes", rapport: "famille", "objectifs-famille": "famille" }[nom] ?? nom;
  for (const a of $("#volets").children) {
    if ((a.hash === "#famille") === famille) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  }
  for (const a of $("#menu").children) {
    if (a.hash === `#${actif}` || (a.hash === "#plus" && SUITE.some(([c]) => c === actif))) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  if (cle) $(`[data-cle="${CSS.escape(cle)}"]`)?.focus({ preventScroll: true });
  scrollTo(0, y);
}
function changerDeJour() {
  if (jour === C.aujourdhui()) return;
  jour = C.aujourdhui();
  vus = { semaine: jour, mois: jour, an: jour };
  if (donnees && !$("#fiche").open) afficher();
}
addEventListener("hashchange", () => { if (!donnees) return; afficher(); scrollTo(0, 0); $("#vue").focus({ preventScroll: true }); });
addEventListener("pagehide", viderSaisies);
document.addEventListener("visibilitychange", () => { if (document.hidden) viderSaisies(); else { changerDeJour(); surveiller(); } });
setInterval(changerDeJour, 30_000);
for (const a of $("#menu").children) a.prepend(icone(a.dataset.icone));
$("#aller").addEventListener("click", () => $("#vue").focus());

await L.ouvrir($("#vue"), h);
try {
  await charger();
  direSauvegarde();
  if (aEnvoyer.length) transmettre();
  else surveiller();
} catch {
  $("#vue").replaceChildren(h("p.panne", null, `La page n’arrive pas à lire vos données. ${L.coupure().join(" ")}`));
}
