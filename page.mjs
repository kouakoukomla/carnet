import * as C from "./calculs.mjs?v=949094d4d4";
import * as L from "./liaison.mjs?v=949094d4d4"; // vers le PC, ou vers GitHub sur le téléphone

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
  oeil: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12M12 9.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 0 0 0-5.6",
  bilan: "M6 3h9l4 4v14H6zM9.5 12h6M9.5 16h6",
  etoile: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.500 9.700l5.900-.8z",
  famille: "M8.500 5a3 3 0 1 0 0 6a3 3 0 0 0 0-6M2.800 19.500c0-3.300 2.500-5.500 5.700-5.500s5.700 2.200 5.700 5.500M16.500 8a2.400 2.400 0 1 0 0 4.800a2.400 2.400 0 0 0 0-4.800M17 15c2.500 0 4.200 1.700 4.200 4.500",
  coeur: "M12 20S3.5 15 3.5 9.2A4.7 4.7 0 0 1 12 6.5a4.7 4.7 0 0 1 8.5 2.7C20.5 15 12 20 12 20",
  livre: "M12 6.5C10 5 7 4.5 3.5 5v13.500C7 18 10 18.500 12 20c2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500v13",
  soleil: "M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8M12 2.500v2.200M12 19.300v2.200M2.500 12h2.200M19.300 12h2.200M5.300 5.300l1.500 1.500M17.200 17.200l1.500 1.500M5.300 18.700l1.500-1.500M17.200 6.800l1.500-1.500",
  bible: "M6 3.500h12v17H6zM12 7.500v8M9.500 10h5",
  boussole: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M15.8 8.2l-2.200 5.400-5.400 2.200 2.200-5.400z",
  mallette: "M4 8h16v11.500H4zM9 8V5h6v3M4 13h16M12 12v2",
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

// ---------- déclarations ----------
// Une déclaration se lit : ni case, ni date, ni suivi.
const declarationsDe = (cle) => C.objectifs(donnees, (o) => o.compte === cle && !o.fini);
const combien = (cle) => pluriel(declarationsDe(cle).length, "déclaration");
const boutonModifier = (id) =>
  h("button.modifier", { type: "button", "aria-label": `Modifier : ${objet(id).texte}`, title: "Modifier", "data-cle": `modifier/${id}`, onclick: () => ouvrirFiche(id) }, icone("crayon"));
const declarations = (cle) => h("ul.declarations", null, declarationsDe(cle).map((o) => h("li", null, h("span.texte", null, o.texte), boutonModifier(o.id))));

// Titre de partie : le gros trait se remplit à mesure que les cases sont cochées.
// Les mots d'un grand titre arrivent l'un après l'autre (voir « entree » dans style.css).
function accentuer(titre) {
  if (typeof titre !== "string") return titre;
  return titre.trim().split(" ").flatMap((mot, i, tous) => {
    const e = h("span.mot", null, i && i === tous.length - 1 ? h("em", null, mot) : mot);
    e.style.setProperty("--rang", i);
    return i ? [" ", e] : [e];
  });
}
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
    h("div.partie-tete", null, h("h2", null, accentuer(titre)), compter && chiffres, nav),
    aide && h("p.aide", null, aide), ...contenu);
}
const boutonAjouter = (compte) =>
  h("button.ajouter", { type: "button", "data-cle": `ajouter/${compte ?? ""}`, onclick: () => ouvrirFiche(null, { compte }) }, icone("plus"), "Ajouter une déclaration");

// ---------- Mes déclarations ----------
function vueDeclarations() {
  return [h("section.partie.declare", { "aria-label": "Mes déclarations, compte par compte" },
    h("h2.titre-plan", null, accentuer("Mes déclarations")),
    comptesTries().filter(([cle]) => declarationsDe(cle).length).map(([cle, c]) => h("div.cadre.declaration", null,
      h("h3", null, h("span.numero-titre", null, String(c.ordre), h("span.cache", null, ". ")), h("a", { href: `#compte/${cle}` }, c.titre)),
      declarations(cle)))),
    boutonAjouter()];
}
// L'écran d'accueil et la page « Plan de vie » ne montrent que des icônes : rien du contenu avant de l'ouvrir.
const icones = (liste) => h("nav.icones", { "aria-label": "Ouvrir" }, liste.map(([cle, nom, titre]) => h("a", { href: `#${cle}` }, h("span.carreau", null, icone(nom)), h("strong", null, titre))));
const nomComplet = () => [donnees.prenom, donnees.famille?.nom].filter(Boolean).join(" ") || "Plan de vie";
// L'écran d'accueil : les icônes en haut, puis le jour, l'heure, le verset et le calendrier, sur fond noir.
let moisAccueil = null;
const direHeure = () => new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
function vueAccueil() {
  const present = jour.slice(0, 7), m = moisAccueil ?? present, [a, mm] = m.split("-"), prenom = donnees.prenom ?? "";
  const tourner = (x) => () => { moisAccueil = x === present ? null : x; afficher(); };
  const fleche = (n, nom) => { const x = C.decalerMois(m, n); return h("button", { type: "button", disabled: x < C.DEBUT_MEDITATION.slice(0, 7) || x.slice(0, 4) > jour.slice(0, 4), "aria-label": `${nom} : ${C.direMois(x)}`, "data-cle": `mois-accueil/${n}`, onclick: tourner(x) }, icone(n < 0 ? "gauche" : "droite")); };
  const jours = Array.from({ length: C.joursDuMois(+a, +mm) }, (_, n) => {
    const x = `${m}-${p2(n + 1)}`;
    return h("button", { type: "button", "aria-label": `${C.direJour(x)} : ouvrir la méditation`, "aria-current": x === jour && "date", onclick: () => { jourMedite = x; moisDeplies.add(m); location.hash = "meditation"; } }, String(n + 1));
  });
  jours[0].style.gridColumnStart = (C.versDate(`${m}-01`).getDay() + 6) % 7 + 1;
  return h("div.nuit", null,
    icones([["plan", "boussole", "Plan de vie"], ["famille", "famille", nomDuVolet("famille")], ["entreprise", "mallette", nomDuVolet("entreprise")], ["finances", "argent", "Gestion des finances"], ["meditation", "bible", "Méditation journalière de la Bible"]]),
    h("section.nuit-bas", { "aria-label": "Aujourd’hui" },
      h("div.nuit-jour", null,
        h("p.nuit-semaine", null, C.direJour(jour).split(" ")[0]),
        h("div", null,
          h("p.nuit-numero", null, jour.slice(8)),
          h("h2.nuit-salut", null, `${new Date().getHours() < 18 ? "Bonjour" : "Bonsoir"}${prenom && `, ${prenom}`}`),
          h("p.nuit-mois", null, C.majuscule(C.direMois(present))),
          h("blockquote", null, h("p", null, "Enseigne-nous à bien compter nos jours, afin que nous appliquions notre cœur à la sagesse."), h("cite", null, "Psaume 90:12")),
          h("p.nuit-heure", null, "Il est ", h("strong", { id: "heure" }, direHeure())))),
      h("div.nuit-calendrier", null,
        h("h3", null, C.majuscule(C.direMois(m))),
        h("div.nuit-jours", null, ["L", "M", "M", "J", "V", "S", "D"].map((x) => h("span", { "aria-hidden": "true" }, x)), jours),
        h("div.nuit-barre", null, h("button.rond-vert", { type: "button", "data-cle": "mois-accueil/0", "aria-label": "Revenir au mois présent", title: "Aujourd’hui", onclick: tourner(present) }, icone("soleil")), h("i"), fleche(-1, "Mois précédent"), fleche(1, "Mois suivant")))));
}
function vuePlan() {
  return h("section.garde", { "aria-label": "Plan de vie" },
    h("div.garde-carte", null,
      h("div.garde-tete", null, h("span.carreau", null, icone("boussole")), h("div", null, h("h2.garde-nom", null, accentuer(nomComplet())), h("p", null, "Plan de vie"))),
      donnees.portrait && h("div.garde-photo", null, h("img", { src: donnees.portrait, width: 520, height: 520, alt: "" }))),
    icones([["declarations", "livre", "Mes déclarations"], ["objectifs", "cible", "Mes objectifs"], ["comptes", "comptes", "Mes comptes"], ...SUITE]));
}
// Sur petit écran, « Plus » mène aux parties qui n'ont pas leur place dans la barre du bas.
const SUITE = [["vision", "oeil", "Ma vision", "Vision personnelle, objectifs SMART, tâches, freins"], ["bilans", "bilan", "Bilans", "Mes objectifs de l’année en chiffres, réussites, défis, leçons"], ["priorites", "etoile", "Priorités et éloge", "Ce qui compte le plus pour moi"]];
function vuePlus() {
  return partie("plus", "Plus", {}, h("ul.rangees", null, SUITE.map(([cle, nom, titre, aide]) =>
    h("li", null, h("a", { href: `#${cle}` }, h("span.rond", null, icone(nom)), h("span.texte", null, h("strong", null, titre), h("small", null, aide)), icone("droite"))))));
}

// ---------- fiche d'une déclaration ----------
function ouvrirFiche(id, modele = {}) {
  const o = id ? objet(id) : { texte: "", ...modele };
  const champ = (nom, e) => h("label.champ", null, h("span", null, nom), e);
  const texte = h("textarea", { name: "texte", required: true, rows: 3, maxlength: 500, value: o.texte });
  const compte = h("select", { name: "compte", value: o.compte ?? comptesTries()[0][0] }, comptesTries().map(([cle, c]) => h("option", { value: cle }, c.titre)));
  const fiche = $("#fiche");
  const valider = (e) => {
    e.preventDefault();
    const neuf = { texte: texte.value.replace(/\s+/g, " ").trim(), compte: compte.value };
    if (!neuf.texte) return texte.focus();
    if (id) {
      const operations = Object.entries(neuf).filter(([c, x]) => o[c] !== x).map(([c, valeur]) => ({ chemin: ["objectifs", id, c], valeur }));
      if (operations.length) modifier(operations, { redessiner: true });
    } else {
      const ordre = Math.max(0, ...Object.values(donnees.objectifs).map((x) => x.ordre ?? 0)) + 10;
      modifier([{ chemin: ["objectifs", `n${Date.now().toString(36)}`], valeur: { ...neuf, rythme: "unique", ordre } }], { redessiner: true });
      annoncer("Déclaration ajoutée.");
    }
    fiche.close();
  };
  fiche.replaceChildren(h("form", { method: "dialog", onsubmit: valider },
    h("h2", { id: "fiche-titre" }, id ? "Modifier la déclaration" : "Nouvelle déclaration"),
    champ("Ma déclaration", texte), champ("Compte", compte),
    h("div.actions", null,
      h("button.bouton.plein", { type: "submit" }, "Enregistrer"),
      h("button.bouton", { type: "button", onclick: () => fiche.close() }, "Annuler"),
      id && h("button.lien.retirer", { type: "button", onclick: () => { fiche.close(); retirer(id); } }, "Retirer cette déclaration"))));
  fiche.showModal();
  if (!id) texte.focus();
}
function retirer(id) {
  const copie = structuredClone(donnees.objectifs[id]), coches = structuredClone(donnees.coches?.[id]);
  modifier([...(coches ? [{ chemin: ["coches", id], valeur: null }] : []), { chemin: ["objectifs", id], valeur: null }], { redessiner: true });
  annoncer("Déclaration retirée.", "Annuler", () => modifier([{ chemin: ["objectifs", id], valeur: copie }, ...(coches ? [{ chemin: ["coches", id], valeur: coches }] : [])], { redessiner: true }));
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
function vueComptes() {
  return partie("comptes", "Mes 9 comptes", { aide: "Comment puis-je aller de là où je suis jusque-là où je veux être ?" },
    h("ol.comptes", null, comptesTries().map(([cle, c]) => {
      return h("li", null, h("a", { href: `#compte/${cle}`, "data-cle": `compte/${cle}` }, h("span.numero", null, String(c.ordre)), h("span.nom", null, c.titre), h("span.chiffres", null, combien(cle)), icone("droite")));
    })));
}
function vueCompte(cle) {
  const tous = comptesTries(), i = tous.findIndex(([c]) => c === cle);
  if (i < 0) return vueComptes();
  const c = tous[i][1], base = ["comptes", cle], voisin = (n) => tous[(i + n + tous.length) % tous.length];
  return [
    h("p.retour", null, h("a", { href: "#comptes" }, icone("gauche"), "Tous les comptes")),
    partie("compte", `Compte ${c.ordre} : ${c.titre}`, {},
      h("div.citations", null, c.citations.map((x) => h("blockquote", null, h("p", null, `« ${x.texte} »`), h("cite", null, x.auteur)))),
      h("div.deux", null,
        h("div", null, h("h3", null, "Déclaration d’objectif"),
          h("div.cadre.declaration", null, declarations(cle)),
          boutonAjouter(cle)),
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
    liste.length > 0 && h("p.vers-bilan", null, h("a", { href: "#bilans", onclick: () => { annees.chiffres = annee; } }, icone("bilan"), `Voir le bilan ${annee}`)),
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
// Les chiffres de l'année : ce qui est atteint, compte par compte, puis objectif par objectif.
function bilanChiffre() {
  const present = jour.slice(0, 4), liste = Object.keys(donnees.annuels ?? {}).filter((a) => C.annuels(donnees, a).length).sort();
  if (!liste.length) return null;
  const annee = (annees.chiffres ??= liste.filter((a) => a <= present).at(-1) ?? liste[0]), b = C.bilanFinal(donnees, annee, jour);
  const reste = b.total - b.atteints, clos = b.moment === "fini" || b.moment === "decembre";
  const phrase = b.atteints === b.total ? `Tous vos objectifs ${annee} sont atteints.`
    : b.moment === "fini" ? `L’année est terminée : ${pluriel(b.atteints, "objectif atteint", "objectifs atteints")} sur ${b.total}.`
      : b.moment === "decembre" ? `C’est le mois du bilan : il reste ${pluriel(reste, "objectif")} à atteindre avant le 31 décembre.`
        : b.moment === "encours" ? `Bilan provisoire au ${C.direJour(jour, { semaine: false })}. Il devient définitif fin décembre ${annee}.`
          : `L’année ${annee} n’a pas encore commencé.`;
  const jauge = (part) => { const e = h("span.trait"); e.style.setProperty("--part", part); return e; };
  const ligne = (o) => {
    const fait = o.part >= 1, quand = o.mesure === "oui" && C.atteintLe(donnees, o);
    const n = o.mesure === "nombre" ? C.quantite(o) : C.etapes(o).filter((e) => e.fait).length;
    const detail = o.mesure === "oui" ? (quand ? `Atteint le ${C.direJour(quand, { semaine: false })}` : b.moment === "fini" ? "Pas fait" : "Pas encore fait")
      : `${nb(n)} sur ${o.mesure === "nombre" ? `${nb(o.cible)} ${o.unite ?? ""}`.trim() : pluriel(C.total(o), "étape")}`;
    return h("li", null, h("span.texte", null, o.texte, h("small", null, detail)),
      h("span.resultat", null, etiquette(o.etat, b.moment === "decembre" && !fait ? "Pas encore atteint" : C.STATUTS[o.etat]), h("strong", null, pourcent(o.part))));
  };
  return partie("chiffres-annee", `Bilan de mes objectifs ${annee}`, { nav: liste.length > 1 && choisirAnnee("chiffres", liste, () => true) },
    h("div.verdict", null,
      h("ul.scores", null, [[String(b.atteints), `${b.atteints > 1 ? "atteints" : "atteint"} sur ${b.total}`], [String(reste), clos ? (reste > 1 ? "non atteints" : "non atteint") : "à atteindre"], [pourcent(b.part), "du chemin fait"]].map(([n, nom]) => h("li", null, h("strong", null, n), h("span", null, nom)))),
      h("p", null, phrase)),
    h("div.cadre", null, h("h3", null, "Par compte"), h("ul.par-compte", null, b.comptes.map((c) =>
      h("li", null, h("span", null, titreDuCompte(c.cle)), h("span.chiffres", null, `${c.atteints} sur ${c.total} · ${pourcent(c.part)}`), jauge(c.part))))),
    h("div.cadre", null, h("h3", null, "Objectif par objectif"), h("ul.resultats", null, b.lignes.map(ligne))),
    h("div.cadre", null, h("h3", null, "Mois par mois"), courbe(annee), chiffresDuMois(annee)));
}
const IDEAUX = [["carriere", "Carrière et étude"], ["sante", "Santé"], ["developpement", "Développement personnel"], ["relations", "Relations"], ["christ", "Ma relation avec Christ, vie spirituelle"]];
function vueBilans() {
  const suite = (debut, fin) => Array.from({ length: fin - debut + 1 }, (_, i) => String(debut + i));
  const present = +jour.slice(0, 4);
  const fin = jour.slice(5, 7) === "12";
  const plein = (racine) => (a) => Object.values(donnees[racine]?.[a] ?? {}).some((x) => (typeof x === "string" ? x : Object.values(x ?? {}).some(Boolean)));
  // Tout part de 2026. On écrit le bilan de l'année qui s'achève, et la vision de celle qui vient.
  const anneesBilan = suite(2026, Math.max(2026, present)), anneesVision = suite(2026, present + 1);
  const a = (annees.bilans ??= String(Math.max(2026, fin ? present : present - 1))), v = (annees.visions ??= String(fin ? present + 1 : present));
  return [
    bilanChiffre(),
    partie("bilan", `Bilan ${a}, avec mes mots`, { nav: choisirAnnee("bilans", anneesBilan, plein("bilans")) },
      h("div.bilan", null, DOMAINES.map(([cle, nom]) => h("div.rangee", null, h("h3", null, nom),
        [["reussites", `Réussites en ${a}`], ["defis", "Défis rencontrés"], ["lecons", "Leçons apprises"]].map(([c, titre]) => bloc(["bilans", a, cle, c], { titre, niveau: "h4", nom: `${titre}, ${nom}`, classe: c })))))),
    partie("ideal", `Ma vision idéale pour ${v}`, { nav: choisirAnnee("visions", anneesVision, plein("visions")) },
      h("div.plans", null, IDEAUX.map(([cle, nom]) => bloc(["visions", v, cle], { titre: nom, classe: "carte" })))),
  ].filter(Boolean);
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

// ---------- Famille : une seule page, dans l'ordre du document ----------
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
  const faits = h("strong"), anneau = h("div.anneau", null, faits);
  vivant(() => {
    const n = points.filter(lire).length;
    faits.textContent = String(n).padStart(2, "0");
    anneau.style.setProperty("--part", points.length ? n / points.length : 0);
  });
  const rond = (nom, texte, vers) => h("button.raccourci", { type: "button", "data-cle": `raccourci/${vers}`, onclick: () => {
    const cible = $(`#partie-${vers}`);
    cible.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    cible.tabIndex = -1;
    cible.focus({ preventScroll: true });
  } }, h("span.rond", null, icone(nom)), texte);
  return h("section.accueil", { "aria-label": donnees.famille?.titre || nomDuVolet("famille") },
    donnees.famille?.titre ? h("h2.titre-plan", null, accentuer(donnees.famille.titre)) : "",
    points.length > 0 && h("div.tour", null, anneau,
      h("p", null, `sur ${points.length} ${points.length > 1 ? "points revus" : "point revu"} pour les enfants`)),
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

// ---------- Entreprise ----------
// Les noms viennent des données : la page en ligne, publique, ne les contient pas.
const nomDuVolet = (cle) => [cle === "famille" ? "Famille" : "Entreprise", donnees[cle]?.nom].filter(Boolean).join(" ");
const TERMES = [["ct", "Court terme", "drapeau"], ["mt", "Moyen terme", "cible"], ["lt", "Long terme", "etoile"]];
function vueEntreprise() {
  const e = donnees.entreprise ?? {};
  // En décembre, l'année suivante s'ajoute pour la préparer.
  const derniere = Math.max(2027, +jour.slice(0, 4) + (jour.slice(5, 7) === "12" ? 1 : 0));
  const liste = Array.from({ length: derniere - 2027 + 1 }, (_, i) => String(2027 + i));
  const a = (annees.entreprise ??= String(Math.max(2027, +jour.slice(0, 4))));
  return h("div.famille.entreprise", null,
    h("section.accueil", { "aria-label": nomDuVolet("entreprise") },
      h("h2.titre-plan", null, accentuer(nomDuVolet("entreprise")))),
    partie("vision-entreprise", "Vision et mission", {}, h("div.plans.visions", null,
      bloc(["entreprise", "vision"], { titre: avecIcone("oeil", "Vision"), nom: "Vision de l’entreprise", liste: false }),
      bloc(["entreprise", "mission"], { titre: avecIcone("cible", "Mission"), nom: "Mission de l’entreprise", liste: false }))),
    partie("objectifs-entreprise", `Objectifs ${a}`, { nav: liste.length > 1 && choisirAnnee("entreprise", liste, (x) => Object.values(e.objectifs?.[x] ?? {}).some(Boolean)) },
      h("div.plans.domaines", null, TERMES.map(([cle, nom, dessin]) =>
        bloc(["entreprise", "objectifs", a, cle], { titre: avecIcone(dessin, nom), nom: `Objectifs ${a}, ${nom.toLowerCase()}`, indice: "Mes objectifs", classe: "carte" })))));
}

// ---------- Gestion des finances ----------
const euros = (n) => `${n.toLocaleString("fr-FR", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}\u00a0€`;
const duMois = (m) => `${/^[ao]/.test(C.direMois(m)) ? "d’" : "de "}${C.MOIS[+m.slice(5) - 1]}`;
let moisBudget = null;
// Une case de montant : elle s'enregistre en la quittant, et refuse ce qui n'est pas un nombre.
function caseMontant(chemin, nom, cle, { valeur, negatif = false, indice = "0" }) {
  const ecrire = () => { const v = valeur(); saisie.value = v === null ? "" : v.toLocaleString("fr-FR", { maximumFractionDigits: 2 }); };
  const sauver = () => {
    saisies.delete(sauver);
    const vide = !saisie.value.trim(), n = C.lireMontant(saisie.value), faux = n === null || (n < 0 && !negatif);
    saisie.setAttribute("aria-invalid", String(faux));
    if (faux) { annoncer("Écrivez seulement un montant, par exemple 1250,50."); return; }
    const neuf = vide || (!n && !negatif) ? null : n;
    if (neuf !== (lire(chemin) ?? null)) modifier([{ chemin, valeur: neuf }]);
    ecrire();
  };
  const saisie = h("input.montant", { type: "text", inputmode: negatif ? "text" : "decimal", autocomplete: "off", maxlength: 14, "aria-label": nom, "data-cle": cle, placeholder: indice,
    oninput: () => saisies.add(sauver), onchange: sauver, onfocus: () => saisie.select(),
    onkeydown: (e) => { if (e.key === "Enter") { const l = [...document.querySelectorAll("#vue .montant")]; (l[l.indexOf(saisie) + 1] ?? saisie).focus(); } } });
  ecrire();
  return saisie;
}
function carteDuBudget(groupe, titre, mois) {
  const somme = h("span.chiffres");
  vivant(() => { somme.textContent = euros(C.sousTotal(donnees, groupe, mois)); });
  const [a, m] = mois.split("-");
  return h("div.cadre.poste", null,
    h("div.poste-tete", null, h("h3", null, titre), somme,
      h("button.modifier", { type: "button", "aria-label": `Modifier les lignes : ${titre}`, title: "Modifier les lignes", "data-cle": `lignes/${groupe}`, onclick: () => ficheDesLignes(groupe, titre, mois) }, icone("crayon"))),
    h("ul.postes", null, C.lignesDuBudget(donnees, groupe, mois).map(({ id, nom }) => h("li", null, h("label", null, h("span", null, nom),
      h("span.saisie-euro", null, caseMontant(["finances", "montants", a, m, id], `${nom}, ${C.direMois(mois)}`, `montant/${id}`, { valeur: () => C.montant(donnees, mois, id) || null }), h("span", { "aria-hidden": "true" }, "€")))))));
}
// Renommer, ajouter ou retirer les lignes d'une famille de dépenses.
function ficheDesLignes(groupe, titre, mois) {
  const fiche = $("#fiche"), liste = h("div");
  const rang = (ligne) => {
    const e = h("input", { type: "text", maxlength: 80, value: ligne?.nom ?? "", placeholder: "Nom de la ligne", "aria-label": ligne ? `Ligne : ${ligne.nom}` : "Nouvelle ligne" });
    e.ligne = ligne;
    const r = h("div.rang-ligne", null, e, h("button.modifier", { type: "button", title: "Retirer", "aria-label": `Retirer : ${ligne?.nom ?? "nouvelle ligne"}`, onclick: () => { e.value = ""; r.hidden = true; } }, icone("croix")));
    return r;
  };
  liste.append(...C.lignesDuBudget(donnees, groupe, mois).map(rang));
  const formulaire = h("form", { onsubmit: (e) => {
    e.preventDefault();
    const operations = [];
    [...liste.querySelectorAll("input")].forEach((champ, i) => {
      const nom = champ.value.trim().replace(/\s+/g, " "), { ligne } = champ;
      if (ligne && !nom) operations.push({ chemin: ["finances", "lignes", ligne.id, "retire"], valeur: mois });
      else if (ligne && nom !== ligne.nom) operations.push({ chemin: ["finances", "lignes", ligne.id, "nom"], valeur: nom });
      else if (!ligne && nom) operations.push({ chemin: ["finances", "lignes", `n${Date.now().toString(36)}${i}`], valeur: { groupe, nom, ordre: Date.now() + i } });
    });
    const avant = structuredClone(donnees.finances?.lignes ?? {}), retirees = operations.filter((o) => o.chemin[3] === "retire");
    fiche.close();
    if (operations.length) modifier(operations, { redessiner: true });
    if (retirees.length) annoncer(`${pluriel(retirees.length, "ligne retirée", "lignes retirées")} à partir ${duMois(mois)}.`, "Annuler", () =>
      modifier(retirees.map(({ chemin }) => ({ chemin, valeur: avant[chemin[2]]?.retire ?? null })), { redessiner: true }));
  } },
    h("h2", { id: "fiche-titre" }, titre), h("p.aide", null, `Changez un nom, ajoutez une ligne ou retirez-la. Une ligne retirée disparaît à partir ${duMois(mois)} ; les mois d’avant ne changent pas.`),
    liste, h("button.ajouter", { type: "button", onclick: () => { liste.append(rang(null)); $("input", liste.lastChild).focus(); } }, icone("plus"), "Ajouter une ligne"),
    h("div.actions", null, h("button.bouton.plein", { type: "submit" }, "Enregistrer"), h("button.bouton", { type: "button", onclick: () => fiche.close() }, "Annuler")));
  fiche.replaceChildren(formulaire);
  fiche.showModal();
}
function vueFinances() {
  const mois = (moisBudget ??= jour.slice(0, 7)), [a, m] = mois.split("-"), avant = C.decalerMois(mois, -1);
  const aller = (x) => () => { viderSaisies(); moisBudget = x; afficher(); };
  const fleche = (n, nom) => { const x = C.decalerMois(mois, n); return h("button.fleche", { type: "button", "aria-label": `${nom} : ${C.direMois(x)}`, "data-cle": `mois-budget/${n}`, onclick: aller(x) }, icone(n < 0 ? "gauche" : "droite")); };
  const nombres = {}, chiffre = (cle) => (nombres[cle] = h("strong")), phrase = h("p.budget-phrase"), trait = h("div.trait");
  const solde = caseMontant(["finances", "soldes", a, m], `Solde du compte au début ${duMois(mois)}`, "solde", { negatif: true, valeur: () => lire(["finances", "soldes", a, m]) ?? null });
  const reprise = h("button.ajouter", { type: "button", "data-cle": "reprendre-mois", onclick: () => {
    const copie = Object.fromEntries(C.BUDGET.flatMap(([g]) => C.lignesDuBudget(donnees, g, mois)).map(({ id }) => [id, C.montant(donnees, avant, id)]).filter(([, n]) => n));
    modifier([{ chemin: ["finances", "montants", a, m], valeur: copie }], { redessiner: true });
    annoncer(`Montants ${duMois(avant)} repris.`, "Annuler", () => modifier([{ chemin: ["finances", "montants", a, m], valeur: null }], { redessiner: true }));
  } }, icone("plus"), `Reprendre les montants ${duMois(avant)}`);
  const carte = h("div.verdict.budget-carte", null,
        h("p.budget-reste", null, h("span", null, "Somme restante"), chiffre("reste")), trait, phrase,
        h("ul.budget-totaux", null, h("li", null, h("span", null, "Total revenus"), chiffre("revenus")), h("li", null, h("span", null, "Total dépenses"), chiffre("depenses")),
          h("li", null, h("label", null, h("span", null, "Solde du compte au début du mois"), h("span.saisie-euro", null, solde, h("span", { "aria-hidden": "true" }, "€")))),
          h("li", null, h("span", null, "Solde prévu à la fin du mois"), chiffre("fin"))));
  vivant(() => {
    const b = C.budgetDuMois(donnees, mois), x = C.budgetDuMois(donnees, avant);
    for (const c of ["revenus", "depenses", "reste", "fin"]) nombres[c].textContent = euros(b[c]);
    solde.placeholder = b.ecrit ? "0" : b.debut.toLocaleString("fr-FR");
    nombres.reste.parentElement.dataset.sens = b.reste < 0 ? "moins" : "plus";
    trait.style.setProperty("--part", b.revenus ? Math.min(1, b.depenses / b.revenus) : b.depenses ? 1 : 0);
    phrase.textContent = fr(!b.revenus && !b.depenses ? "Écrivez vos revenus et vos dépenses plus bas : les totaux se calculent tout seuls."
      : b.reste < 0 ? `Les dépenses dépassent les revenus de ${euros(-b.reste)}.`
      : b.revenus ? `Les dépenses prennent ${pourcent(b.depenses / b.revenus)} des revenus.` : "");
    reprise.hidden = Boolean(b.revenus || b.depenses) || !(x.revenus || x.depenses);
  });
  const lignes = C.MOIS.map((nom, i) => {
    const x = `${a}-${p2(i + 1)}`, c = [0, 1, 2].map(() => h("td"));
    vivant(() => { const b = C.budgetDuMois(donnees, x); [b.revenus, b.depenses, b.reste].forEach((n, k) => { c[k].textContent = n ? euros(Math.round(n)) : "–"; }); c[2].dataset.sens = b.reste < 0 ? "moins" : ""; });
    return h("tr", { class: x === mois && "choisi" }, h("th", { scope: "row" }, h("button.lien", { type: "button", "data-cle": `mois-tableau/${x}`, onclick: () => { aller(x)(); $("#partie-budget").scrollIntoView(); } }, C.majuscule(nom))), c);
  });
  const sommes = [0, 1, 2].map(() => h("td"));
  vivant(() => { const t = C.MOIS.map((_, i) => C.budgetDuMois(donnees, `${a}-${p2(i + 1)}`)); ["revenus", "depenses", "reste"].forEach((c, k) => { sommes[k].textContent = euros(Math.round(t.reduce((s, b) => s + b[c], 0))); }); });
  return h("div.famille.finances", null,
    h("section.accueil", { "aria-label": "Gestion des finances" }, h("h2.titre-plan", null, accentuer("Gestion des finances"))),
    partie("budget", C.majuscule(C.direMois(mois)), { nav: h("div.mois-nav", null, fleche(-1, "Mois précédent"), fleche(1, "Mois suivant")) },
      carte,
      reprise),
    partie("revenus-mois", "Vos revenus", {}, carteDuBudget("revenus", "Revenus du mois", mois)),
    partie("depenses-mois", "Vos dépenses", {}, h("div.postes-grille", null, C.BUDGET.slice(1).map(([g, titre]) => carteDuBudget(g, titre, mois)))),
    partie("budget-annuel", `Budget prévisionnel ${a}`, { aide: "Touchez un mois pour l’ouvrir. Ici, les montants sont arrondis à l’euro." },
      h("div.cadre.annee-cadre", null, h("table.annee-budget", null,
        h("thead", null, h("tr", null, ["Mois", "Revenus", "Dépenses", "Reste"].map((t) => h("th", { scope: "col" }, t)))), h("tbody", null, lignes),
        h("tfoot", null, h("tr", null, h("th", { scope: "row" }, "Total"), sommes))))));
}

// ---------- Méditation journalière de la Bible ----------
let jourMedite = null;
const moisDeplies = new Set(), notesDepliees = new Set();
const depliable = (ouverts, cle, titre, droite, contenu) => h("details.mois-plie", { open: ouverts.has(cle), ontoggle: (e) => { if (e.target.open) ouverts.add(cle); else ouverts.delete(cle); } },
  h("summary", { "data-cle": `plie/${cle}` }, h("strong", null, titre), droite), contenu);
function vueMeditation() {
  const present = jour.slice(0, 4), d = (jourMedite ??= jour), a = d.slice(0, 4), base = ["meditation", a, d.slice(5)];
  const aller = (x) => { viderSaisies(); jourMedite = x; moisDeplies.add(x.slice(0, 7)); afficher(); };
  const ouvrirPage = (x) => () => { aller(x); $("#partie-page-du-jour").scrollIntoView(); };
  if (!moisDeplies.size) moisDeplies.add(d.slice(0, 7));
  const total = C.joursDeLAnnee(+a), fleche = (n, nom) => {
    const x = C.decaler(d, n), hors = x < C.DEBUT_MEDITATION || x.slice(0, 4) > present;
    return h("button.fleche", { type: "button", disabled: hors, "aria-label": `${nom} : ${C.direJour(x)}`, "data-cle": `jour-medite/${n}`, onclick: () => aller(x) }, icone(n < 0 ? "gauche" : "droite"));
  };
  const coche = h("input.case", { type: "checkbox", disabled: d > jour, "data-cle": "medite", onchange: () => modifier([{ chemin: [...base, "fait"], valeur: coche.checked ? jour : null }]) });
  vivant(() => { coche.checked = Boolean(C.pageDuJour(donnees, d).fait); });
  const champ = (cle, titre, indice, rangs) => h("label.champ", null, h("span", null, titre), zone([...base, cle], { nom: `${titre}, ${C.direJour(d)}`, rangs, indice }));
  // Le calendrier : un bouton par jour, rempli quand la méditation est faite.
  const mois = C.MOIS.map((nom, i) => {
    const m = `${a}-${p2(i + 1)}`, compte = h("span.chiffres"), jours = Array.from({ length: C.joursDuMois(+a, i + 1) }, (_, n) => {
      const x = `${m}-${p2(n + 1)}`;
      return h("button.jour-medite", { type: "button", "data-cle": `jour/${x}`, class: [x === d && "choisi", x === jour && "auj", x > jour && "futur"].filter(Boolean).join(" ") || null, onclick: ouvrirPage(x) }, String(n + 1));
    });
    jours[0].style.gridColumnStart = (C.versDate(`${m}-01`).getDay() + 6) % 7 + 1;
    vivant(() => {
      let faits = 0;
      jours.forEach((b, n) => { const x = `${m}-${p2(n + 1)}`, fait = x <= jour && C.aMedite(donnees, x); faits += fait; b.classList.toggle("fait", fait); b.setAttribute("aria-label", `${C.direJour(x)}${fait ? ", médité" : ""}`); });
      compte.textContent = `${faits} sur ${jours.length}`;
    });
    return depliable(moisDeplies, m, C.majuscule(nom), compte, h("div.jours-medites", null, ["L", "M", "M", "J", "V", "S", "D"].map((x) => h("span", { "aria-hidden": "true" }, x)), jours));
  });
  // Le bilan se calcule seul.
  const nombres = {}, score = (cle, nom) => h("div", null, (nombres[cle] = h("strong")), h("span", null, nom)),
    scores = h("div.scores", null, score("faits", "jours médités"), score("serie", a === present ? "jours de suite" : "meilleure série"), score("notes", "jours avec notes")), phrases = h("div.bilan-phrases"), trait = h("div.trait"), colonnes = C.MOIS.map(() => [h("span.colonne"), h("span.nombre")]);
  vivant(() => {
    const b = C.bilanMeditation(donnees, a, jour), haut = Math.max(...b.mois.map((x) => x.faits));
    nombres.faits.textContent = nb(b.faits);
    nombres.serie.textContent = nb(a === present ? b.serie : b.meilleure);
    nombres.notes.textContent = nb(b.notes);
    trait.style.setProperty("--part", b.faits / b.total);
    b.mois.forEach((x, i) => { colonnes[i][0].style.setProperty("--part", x.faits / x.total); colonnes[i][1].textContent = x.faits || ""; });
    const fort = C.MOIS.filter((_, i) => haut && b.mois[i].faits === haut), livres = b.livres.slice(0, 3).map((l) => `${l.nom} (${pluriel(l.jours, "jour")})`);
    phrases.replaceChildren(...(!b.faits ? [a === present ? "Le bilan se remplira au fil de vos méditations." : `Aucune méditation notée en ${a} pour l’instant.`] : [
      `Vous avez médité ${pluriel(b.faits, "jour")} sur ${nb(b.ecoules)}${a === present ? " depuis le 1er janvier" : ""}, soit ${b.faits * 100 < b.ecoules ? "moins de 1 %" : pourcent(b.faits / b.ecoules)}.`,
      `Votre plus longue série : ${pluriel(b.meilleure, "jour")} de suite.`,
      fort.length < 4 && `${fort.length > 1 ? "Vos mois les plus réguliers" : "Votre mois le plus régulier"} : ${fort.join(", ")}.`,
      livres.length && `Les livres les plus médités : ${livres.join(", ")}.`,
    ]).filter(Boolean).map((t) => h("p", null, fr(t))));
  });
  // Relire ses notes, mois par mois.
  const relecture = h("div.relecture");
  let vues = null;
  vivant(() => {
    const pages = Object.entries(donnees.meditation?.[a] ?? {}).filter(([, p]) => p.note?.trim() || p.passage?.trim()).sort(([x], [y]) => x.localeCompare(y)), etat = JSON.stringify(pages);
    if (etat === vues) return;
    vues = etat;
    const parMois = Map.groupBy ? Map.groupBy(pages, ([x]) => x.slice(0, 2)) : pages.reduce((m, p) => m.set(p[0].slice(0, 2), [...(m.get(p[0].slice(0, 2)) ?? []), p]), new Map());
    relecture.replaceChildren(...(pages.length ? [...parMois].map(([m, liste]) => depliable(notesDepliees, `notes-${a}-${m}`, C.majuscule(C.MOIS[+m - 1]), h("span.chiffres", null, pluriel(liste.length, "page")),
      h("ul.pages-notees", null, liste.map(([x, p]) => h("li", null, h("button.lien", { type: "button", "data-cle": `relire/${x}`, onclick: ouvrirPage(`${a}-${x}`) }, C.majuscule(C.direJour(`${a}-${x}`, { annee: false }))),
        p.passage?.trim() && h("strong", null, p.passage), p.note?.trim() && h("p", null, p.note)))))) : [h("p.aide", null, "Vos notes apparaîtront ici.")]));
  });
  const annees = Array.from({ length: +present - 2026 + 1 }, (_, i) => String(2026 + i));
  return h("div.famille.meditation", null,
    h("section.accueil", { "aria-label": "Méditation journalière de la Bible" }, h("h2.titre-plan", null, accentuer("Méditation journalière de la Bible"))),
    h("div.annees", { role: "group", "aria-label": "Année" }, annees.map((x) => h("button", { type: "button", "aria-pressed": String(x === a), "data-cle": `annee-medite/${x}`, onclick: () => aller(x === present ? jour : `${x}-01-01`) }, x))),
    partie("page-du-jour", C.majuscule(C.direJour(d)), { nav: h("div.mois-nav", null, fleche(-1, "Jour précédent"), fleche(1, "Jour suivant")) },
      h("div.cadre.page-meditee", null,
        h("p.aide", null, `Jour ${C.numeroDuJour(d)} sur ${total}`, d !== jour && h("button.lien", { type: "button", "data-cle": "revenir-aujourdhui", onclick: () => aller(jour) }, "Revenir à aujourd’hui")),
        champ("passage", "Passage de la Bible", "Par exemple : Jean 3.16", 1),
        champ("note", "Mes notes", "Ce que je retiens de ma méditation…", 6),
        h("label.medite", null, coche, h("span", null, d > jour ? "Ce jour n’est pas encore arrivé" : "J’ai médité ce jour")))),
    partie("annee-meditee", `Mes ${total} jours de ${a}`, { aide: "Touchez un jour pour ouvrir sa page. Un jour se colore quand vous cochez la case ou écrivez une note." }, h("div.mois-medites", null, mois)),
    partie("bilan-medite", `Bilan ${a}`, {},
      h("div.verdict", null, scores, trait, phrases),
      h("div.cadre", null, h("h3", null, "Mois par mois"), h("ol.douze.douze-bilan", null, colonnes.map(([c, n], i) => h("li", null, h("span.puits", null, c), n, h("span", null, MOIS_COURTS[i])))))),
    partie("relire-notes", "Relire mes notes", {}, relecture));
}

// ---------- affichage ----------
const VUES = { accueil: vueAccueil, plan: vuePlan, plus: vuePlus, famille: vueFamille, entreprise: vueEntreprise, finances: vueFinances, meditation: vueMeditation, rapport: vueFamille, "objectifs-famille": vueFamille, declarations: vueDeclarations, objectifs: vueObjectifs, comptes: vueComptes, compte: vueCompte, vision: vueVision, bilans: vueBilans, priorites: vuePriorites };
let adresseVue;
function afficher() {
  viderSaisies();
  const [demande, detail] = location.hash.slice(1).split("/");
  const nom = VUES[demande] ? demande : "accueil";
  const cle = document.activeElement?.dataset?.cle, y = scrollY;
  vivants = [];
  $("#vue").replaceChildren(...[VUES[nom](detail)].flat());
  // L'entrée animée ne joue qu'en changeant de page, jamais après une simple modification.
  $("#vue").classList.toggle("entree", adresseVue !== location.hash);
  adresseVue = location.hash;
  document.body.dataset.vue = nom; // l'accueil est noir, le reste est clair
  const barre = $('meta[name="theme-color"]');
  if (barre) barre.content = nom === "accueil" ? "#17171a" : "#f5f0fd";
  // La rubrique ouverte : elle seule est à l'écran, avec le retour vers les icônes.
  const rubrique = { accueil: "accueil", famille: "famille", rapport: "famille", "objectifs-famille": "famille", entreprise: "entreprise", finances: "finances", meditation: "meditation" }[nom] ?? "plan", dedans = rubrique === "plan" && nom !== "plan";
  $("#chemin").hidden = nom === "accueil";
  $("#chemin").replaceChildren(h("a", { href: "#accueil" }, icone("gauche"), "Accueil"), ...(dedans ? [h("a", { href: "#plan" }, "Plan de vie")] : []));
  $("#menu").hidden = !dedans;
  $("#avatar").replaceChildren(donnees.portrait ? h("img", { src: donnees.portrait, alt: "" }) : (donnees.prenom ?? "").slice(0, 1).toUpperCase());
  const actif = { compte: "comptes", rapport: "famille", "objectifs-famille": "famille" }[nom] ?? nom;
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
  if (donnees && !$("#fiche").open) afficher();
}
addEventListener("hashchange", () => { if (!donnees) return; afficher(); scrollTo(0, 0); $("#vue").focus({ preventScroll: true }); });
addEventListener("pagehide", viderSaisies);
document.addEventListener("visibilitychange", () => { if (document.hidden) viderSaisies(); else { changerDeJour(); surveiller(); } });
setInterval(changerDeJour, 30_000);
setInterval(() => { const e = $("#heure"); if (e) e.textContent = direHeure(); }, 5_000);
for (const a of $("#menu").children) a.prepend(icone(a.dataset.icone));
$("#aller").addEventListener("click", () => $("#vue").focus());

// L'ouverture : une barre frappe les lettres qui tombent, elles forment « PLAN DE VIE »,
// puis la barre se redresse et devient le « I ». Toucher l'écran ou une touche la passe.
async function ouverture() {
  if (!["", "#accueil"].includes(location.hash) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const lettres = [..."PLAN DE VIE"].map((c, i) => h(i === 5 || i === 6 ? "span.penche" : "span", null, c === " " ? "\u00a0" : c));
  const ligne = h("i"), mot = h("p", null, lettres, ligne), rideau = h("div.ouverture", { "aria-hidden": "true" }, mot);
  let fini = false;
  const finir = () => {
    if (fini) return;
    fini = true;
    removeEventListener("keydown", finir);
    $("#vue").classList.remove("entree");
    void $("#vue").offsetWidth;
    $("#vue").classList.add("entree");
    mot.animate({ transform: ["none", "scale(1.12)"] }, { duration: 420, easing: "ease-in", fill: "forwards" });
    rideau.animate({ opacity: [1, 0] }, { duration: 420, fill: "forwards" });
    setTimeout(() => rideau.remove(), 430);
  };
  rideau.addEventListener("pointerdown", finir);
  addEventListener("keydown", finir);
  document.body.append(rideau);
  const style = getComputedStyle(mot), police = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  await Promise.race([Promise.all([police, getComputedStyle(lettres[5]).font].map((p) => document.fonts.load(p, "PLAN DE VIE"))).catch(() => {}), new Promise((ok) => setTimeout(ok, 1200))]);
  if (fini) return;
  const mesure = document.createElement("canvas").getContext("2d");
  mesure.font = police;
  const l = mesure.measureText("I"), haut = l.actualBoundingBoxAscent, epais = l.actualBoundingBoxRight + l.actualBoundingBoxLeft;
  const sol = ligne.getBoundingClientRect().bottom, barre = lettres[9], boite = barre.getBoundingClientRect(), bx = boite.left + boite.width / 2;
  const CHUTE = 520, VOL = 640, ECART = 240, DEBUT = 480, PETIT = .36;
  const ordre = [10, 8, 6, 5, 3, 2, 1, 0], coup = (k) => DEBUT + CHUTE + k * ECART, dernier = coup(ordre.length - 1);
  ordre.forEach((n, k) => {
    const e = lettres[n], b = e.getBoundingClientRect(), cx = b.left + b.width / 2, cy = sol - haut * .5, sens = n > 9 ? 1 : -1;
    const dx = bx - cx, dy = haut * .5 - epais - haut * .5 * PETIT, pas = [], tout = CHUTE + VOL + 200;
    e.style.transformOrigin = `50% ${cy - b.top}px`;
    const poser = (t, x, y, angle, taille) => pas.push({ offset: t / tout, transform: `translate(${x}px, ${y}px) rotate(${angle}deg) scale(${taille})` });
    for (let i = 0; i <= 8; i++) { const u = i / 8; poser(u * CHUTE, dx, dy - (cy + haut) * (1 - u * u), 0, PETIT); }
    const arc = haut * 1.7;
    for (let i = 1; i <= 20; i++) { const u = i / 20; poser(CHUTE + u * VOL, dx * (1 - u), dy * (1 - u) - 4 * arc * u * (1 - u), sens * 360 * (1 - (1 - u) ** 1.6), PETIT + (1 - PETIT) * u ** .8); }
    poser(tout - 110, 0, -haut * .07, 0, 1);
    poser(tout, 0, 0, 0, 1);
    e.animate(pas, { duration: tout, delay: coup(k) - CHUTE, fill: "both" });
  });
  const total = dernier + VOL + 200, bas = haut / 2 - epais / 2, gestes = [];
  barre.style.transformOrigin = `50% ${sol - haut / 2 - boite.top}px`;
  const geste = (t, angle, x = 0, y = bas, easing = "ease-out") => gestes.push({ offset: t / total, transform: `translate(${x}px, ${y}px) rotate(${angle}deg)`, easing });
  geste(0, 360, innerWidth - bx + haut);
  geste(420, 90);
  ordre.forEach((n, k) => { const s = n > 9 ? 1 : -1; geste(coup(k) - 70, 90); geste(coup(k), 90 + 16 * s); geste(coup(k) + 60, 90 - 14 * s); geste(coup(k) + 120, 90); });
  geste(dernier + 200, 90, 0, bas, "ease-in-out");
  geste(dernier + 560, -7, 0, -haut * .06);
  geste(dernier + 700, 0, 0, 0);
  geste(total, 0, 0, 0);
  barre.animate(gestes, { duration: total, fill: "both" });
  mot.style.visibility = "visible";
  setTimeout(finir, total + 550);
}

await L.ouvrir($("#vue"), h);
ouverture();
try {
  await charger();
  direSauvegarde();
  if (aEnvoyer.length) transmettre();
  else surveiller();
} catch {
  $("#vue").replaceChildren(h("p.panne", null, `La page n’arrive pas à lire vos données. ${L.coupure().join(" ")}`));
}
