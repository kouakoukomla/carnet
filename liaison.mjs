// Sur le téléphone : la page lit et écrit directement dans le dépôt GitHub privé.
// La clé GitHub reste sur l'appareil, chiffrée par le mot de passe ; elle n'est en clair qu'en mémoire.
import * as C from "./calculs.mjs?v=c4205b1515";
import { resume } from "./resume.mjs?v=c4205b1515";

const PROPRIETAIRE = location.hostname.split(".")[0], DEPOT = "plan-de-vie";
const API = `https://api.github.com/repos/${PROPRIETAIRE}/${DEPOT}`;
const COFFRE = "plan-de-vie-coffre", TOURS = 600_000, ABSENCE = 5 * 60_000;
const NOUVELLE_CLE = `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams({ name: "Plan de vie telephone", target_name: PROPRIETAIRE, expires_in: "366", contents: "write" })}`;

let cle = null, tete = null, connues = null, panne = null, quand = null;

// ---------- coffre ----------
const b64 = (o) => btoa(String.fromCharCode(...new Uint8Array(o)));
const octets = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
async function serrure(motDePasse, sel) {
  const brut = await crypto.subtle.importKey("raw", new TextEncoder().encode(motDePasse), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: sel, iterations: TOURS }, brut, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function fermer(secret, motDePasse) {
  const sel = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const boite = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await serrure(motDePasse, sel), new TextEncoder().encode(secret));
  localStorage.setItem(COFFRE, JSON.stringify({ sel: b64(sel), iv: b64(iv), boite: b64(boite) }));
}
async function rouvrir(motDePasse) {
  const c = JSON.parse(localStorage.getItem(COFFRE));
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: octets(c.iv) }, await serrure(motDePasse, octets(c.sel)), octets(c.boite)));
}

// ---------- GitHub ----------
async function appel(chemin, { corps, methode = corps ? "POST" : "GET", brut = false } = {}) {
  let r;
  try {
    r = await fetch(API + chemin, { method: methode, cache: "no-store", headers: { authorization: `Bearer ${cle}`, accept: brut ? "application/vnd.github.raw+json" : "application/vnd.github+json", ...(corps && { "content-type": "application/json" }) }, body: corps && JSON.stringify(corps) });
  } catch { throw echec("reseau"); }
  if (r.status === 401) throw echec("cle");
  if (!r.ok) throw Object.assign(echec("github"), { statut: r.status });
  panne = null;
  return r.json();
}
function echec(genre) { panne = genre; return new Error(genre); }

const lireTete = async () => (await appel("/git/ref/heads/main")).object.sha;
async function relire() {
  const sha = await lireTete();
  if (sha !== tete) {
    connues = await appel(`/contents/donnees.json?ref=${sha}`, { brut: true });
    tete = sha;
  }
  quand = new Date().toISOString();
}
const etat = () => ({ version: tete, sauvegarde: { etat: "ok", quand } });

export async function donnees() {
  await relire();
  return { donnees: structuredClone(connues), ...etat() };
}
export async function sauvegarde() {
  // Sans adopter la nouvelle version : c'est la page qui la redemande si elle a changé.
  const sha = await lireTete();
  quand = new Date().toISOString();
  return { ...etat(), version: sha };
}
export async function modifier(operations) {
  if (C.verifier(operations)) return { refus: true };
  for (let essai = 0; ; essai++) {
    const neuves = C.appliquer(structuredClone(connues), structuredClone(operations));
    const fichier = (path, content) => ({ path, mode: "100644", type: "blob", content });
    const parent = await appel(`/git/commits/${tete}`);
    const arbre = await appel("/git/trees", { corps: { base_tree: parent.tree.sha, tree: [fichier("donnees.json", `${JSON.stringify(neuves, null, 1)}\n`), fichier("README.md", resume(neuves))] } });
    const commit = await appel("/git/commits", { corps: { message: "Mise à jour depuis le téléphone", tree: arbre.sha, parents: [tete] } });
    try {
      await appel("/git/refs/heads/main", { methode: "PATCH", corps: { sha: commit.sha } });
    } catch (e) {
      if (e.statut !== 422 || essai >= 4) throw e;
      await relire(); // le PC a écrit entre-temps : on repart de sa version
      continue;
    }
    const seul = !essai;
    connues = neuves;
    tete = commit.sha;
    quand = new Date().toISOString();
    // Repartie d'une version plus récente que celle affichée : la page doit se relire.
    return seul ? etat() : { ...etat(), version: null };
  }
}
export function coupure() {
  if (panne === "cle") return ["Clé GitHub refusée.", "Elle a expiré ou a été supprimée. Fermez la page, puis choisissez « Mettre une nouvelle clé »."];
  if (panne === "github") return ["GitHub ne répond pas bien.", "Nouvel essai dans un instant. Vos coches sont gardées."];
  return ["Pas de connexion.", "Vos coches partiront dès qu’elle revient."];
}

// ---------- nouvelle version de la page ----------
// GitHub fait garder la page dix minutes au téléphone : on demande donc la vraie, hors mémoire, et on compare les numéros.
const EDITION = new URL(import.meta.url).searchParams.get("v");
if (new URLSearchParams(location.search).get("v") === EDITION) history.replaceState(null, "", location.pathname + location.hash);
export async function nouvelle() {
  const r = await fetch(`${location.pathname}?n=${Date.now()}`, { cache: "no-store", signal: AbortSignal.timeout(3000) });
  const v = r.ok && /page\.mjs\?v=([a-z0-9]+)/.exec(await r.text())?.[1];
  // Déjà demandée il y a moins d'une minute et toujours pas là : on ne tourne pas en rond.
  const p = new URLSearchParams(location.search);
  return v && v !== EDITION && !(p.get("v") === v && Date.now() - p.get("n") < 60_000) ? v : null;
}
export const recharger = (v) => location.replace(`${location.pathname}?v=${v}&n=${Date.now()}${location.hash}`);
export const sansArret = false; // se recharger redemande le mot de passe : jamais en pleine utilisation

// ---------- écran verrouillé ----------
export async function ouvrir(vue, h) {
  const barre = document.querySelector('meta[name="theme-color"]'), couleur = barre?.content;
  document.body.dataset.verrou = "";
  if (barre) barre.content = "#ffffff";
  await new Promise((entrer) => {
    const champ = (nom, attributs) => { const e = h("input", { required: true, ...attributs }); return [e, h("label.champ", null, h("span", null, nom), e)]; };
    const ecran = (genre, titre, contenu, bouton, valider, bas) => {
      document.body.dataset.verrou = genre;
      const erreur = h("p.verrou-erreur", { role: "alert" }), b = h("button.bouton.plein", { type: "submit" }, bouton);
      const f = h("form.verrou", { "aria-label": "Ouvrir votre plan", onsubmit: async (e) => {
        e.preventDefault();
        b.disabled = true;
        erreur.textContent = "";
        try { await valider(); entrer(); } catch (x) { cle = null; erreur.textContent = x.message; }
        b.disabled = false;
      } }, titre ? h("h2", null, titre.slice(0, titre.lastIndexOf(" ") + 1), h("em", null, titre.slice(titre.lastIndexOf(" ") + 1))) : [], contenu, erreur, h("div.actions", null, b, bas));
      vue.replaceChildren(f);
      if (!matchMedia("(pointer: coarse)").matches) f.querySelector("input")?.focus();
    };
    // Pour que le téléphone propose de retenir le mot de passe au bon endroit.
    const compte = () => h("input", { type: "text", name: "username", autocomplete: "username", value: "PLAN DE VIE", hidden: true, readonly: true });

    const verifierCle = async () => {
      let depot;
      try { depot = await appel(""); }
      catch (e) {
        throw new Error(e.message === "reseau" ? "Pas de connexion internet. Réessayez." : e.message === "cle" ? "GitHub refuse cette clé. Vérifiez qu’elle est copiée en entier." : "Cette clé n’ouvre pas le dépôt « plan-de-vie ». Choisissez-le bien au moment de la créer.");
      }
      if (!depot.private) throw new Error("Le dépôt « plan-de-vie » est public. Remettez-le en « Private » avant de continuer.");
      if (!depot.permissions?.push) throw new Error("Cette clé peut lire mais pas écrire. Il faut « Contents : Read and write ».");
    };
    const premiere = () => {
      const [k, ck] = champ("La clé GitHub", { type: "password", name: "cle", autocomplete: "off", placeholder: "github_pat_…" });
      const [m, cm] = champ("Un mot de passe pour ouvrir la page (8 caractères au moins)", { type: "password", autocomplete: "new-password", minlength: 8 });
      const [m2, cm2] = champ("Le même mot de passe, encore une fois", { type: "password", autocomplete: "new-password", minlength: 8 });
      ecran("cle", "Première ouverture", [
        h("ol.etapes", null,
          h("li", null, h("a", { href: NOUVELLE_CLE, target: "_blank", rel: "noreferrer" }, "Créez votre clé sur GitHub"), "."),
          h("li", null, "Sous « Repository access », choisissez « Only select repositories », puis plan-de-vie."),
          h("li", null, "Vérifiez que « Contents » est sur « Read and write »."),
          h("li", null, "Touchez « Generate token », copiez la clé et collez-la ici.")),
        compte(), ck, cm, cm2], "Verrouiller et ouvrir", async () => {
        const secret = k.value.trim();
        if (!secret.startsWith("github_pat_")) throw new Error("Cette clé n’est pas du bon type : elle doit commencer par « github_pat_ ».");
        if (m.value !== m2.value) throw new Error("Les deux mots de passe sont différents.");
        cle = secret;
        await verifierCle();
        await fermer(secret, m.value);
      });
    };
    const habituelle = () => {
      const [m, cm] = champ("Mot de passe", { type: "password", autocomplete: "current-password" });
      ecran("mot", "", [h("p.verrou-aide", null, "Tapez votre mot de passe pour ouvrir votre plan."), compte(), cm], "Ouvrir", async () => {
        try { cle = await rouvrir(m.value); } catch { throw new Error("Mot de passe incorrect."); }
      }, h("button.bouton", { type: "button", onclick: premiere }, "Mettre une nouvelle clé"));
    };
    if (window.top !== window.self) return; // jamais dans la page d'un autre site
    if (localStorage.getItem(COFFRE)) habituelle(); else premiere();
  });
  delete document.body.dataset.verrou;
  history.replaceState(null, "", "#accueil"); // après le mot de passe : toujours l'écran d'accueil
  if (barre) barre.content = couleur;
  vue.replaceChildren(h("p.panne", null, "Lecture de vos données…"));
  // Cinq minutes hors de la page : elle se verrouille.
  let depart = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) depart = Date.now();
    else if (depart && Date.now() - depart > ABSENCE) location.reload();
  });
}
