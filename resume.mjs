// Fabrique README.md : le résumé du plan, lisible sur github.com (téléphone compris) une fois connecté.
import * as C from "./calculs.mjs?v=af5ae354d7";

const uneLigne = (t) => t.replace(/\s+/g, " ").trim();

export function resume(donnees, maintenant = new Date()) {
  const jour = C.cleDuJour(maintenant);
  const titres = donnees.comptes ?? {};
  const l = [];
  const case_ = (fait, texte) => l.push(`- [${fait ? "x" : " "}] ${uneLigne(texte)}`);
  const section = (titre, rythme) => {
    const { faits, total } = C.compte(donnees, rythme, jour);
    if (!total) return;
    l.push("", `## ${titre} : ${faits} sur ${total}`, "");
    for (const o of C.aTenir(donnees, rythme, jour)) {
      const n = C.nombre(donnees, o, jour);
      case_(C.estFait(donnees, o, jour), o.texte + (o.cible ? ` : ${String(n).replace(".", ",")} sur ${o.cible}` : ""));
    }
  };

  l.push("# PLAN DE VIE", "", "> Enseigne-nous à bien compter nos jours, afin que nous appliquions notre cœur à la sagesse. (Psaume 90:12)", "");
  l.push(`Résumé du ${C.direJour(jour)}, à ${C.direHeure(maintenant)}. Il se met à jour tout seul à chaque coche.`);
  l.push("Pour cocher : icône **PLAN DE VIE** sur le Bureau du PC.");

  for (const annee of [+jour.slice(0, 4), +jour.slice(0, 4) + 1].map(String)) {
    const liste = C.annuels(donnees, annee);
    if (!liste.length) continue;
    l.push("", `## Objectifs ${annee} : ${C.bilanDeLAnnee(donnees, annee, jour).atteints} sur ${liste.length}`, "");
    for (const o of liste) {
      const n = o.mesure === "nombre" ? C.quantite(o) : C.etapes(o).filter((e) => e.fait).length;
      const s = C.statut(donnees, o, jour);
      case_(s === "atteint", `${o.texte} (${C.STATUTS[s].toLowerCase()}${o.mesure === "oui" ? "" : `, ${String(n).replace(".", ",")} sur ${String(C.total(o)).replace(".", ",")} ${o.mesure === "nombre" ? o.unite ?? "" : "étapes"}`.trimEnd()})`);
    }
  }

  if (donnees.famille || C.projets(donnees).length) {
    const f = donnees.famille ?? {}, lignes = (v) => (Array.isArray(v) ? v : String(v ?? "").split("\n")).filter((x) => x.trim());
    l.push("", "## Plan familial");
    for (const [titre, v] of [["Vision de notre famille", f.vision], ["Vision de notre couple", [...lignes(f.couple), ...lignes(f.engagements)]], ["Notre mission", f.mission]]) {
      if (lignes(v).length) l.push("", `### ${titre}`, "", ...lignes(v).map((x) => `- ${uneLigne(x)}`));
    }
    const projets = C.projets(donnees);
    if (projets.length) l.push("", "### Nos projets", "");
    for (const p of projets) case_((p.fait ?? 0) >= p.cible, `${p.texte} : ${String(p.fait ?? 0).replace(".", ",")} sur ${p.cible}${p.fin ? `, d’ici ${p.fin}` : ""}`);
    for (const annee of [+jour.slice(0, 4), +jour.slice(0, 4) + 1].map(String)) {
      const liste = C.annuels(donnees, annee, true);
      if (!liste.length) continue;
      l.push("", `### Nos objectifs ${annee}`, "");
      for (const o of liste) { const s = C.statut(donnees, o, jour); case_(s === "atteint", `${o.texte} (${C.STATUTS[s].toLowerCase()})`); }
    }
  }

  section(C.majuscule(C.direJour(jour)), "jour");
  section(`Semaine ${C.direSemaine(jour)}`, "semaine");
  section(C.majuscule(C.direMois(jour.slice(0, 7))), "mois");
  section(`Année ${jour.slice(0, 4)}`, "an");

  const uniques = C.objectifs(donnees, (o) => o.rythme === "unique");
  const atteints = uniques.filter((o) => o.atteint);
  l.push("", `## À atteindre une fois : ${atteints.length} sur ${uniques.length}`);
  for (const [cle, compte] of Object.entries(titres).sort((a, b) => a[1].ordre - b[1].ordre)) {
    const liste = uniques.filter((o) => o.compte === cle);
    if (!liste.length) continue;
    l.push("", `### ${compte.titre}`, "");
    for (const o of liste) {
      const n = C.nombre(donnees, o, jour);
      const suite = o.atteint ? ` (atteint le ${C.direJour(o.atteint, { semaine: false })})`
        : [o.cible && ` : ${String(n).replace(".", ",")} sur ${o.cible}${o.unite ? ` ${o.unite}` : ""}`, o.echeance && `, prévu pour ${C.direMois(o.echeance)}`].filter(Boolean).join("");
      case_(o.atteint, o.texte + suite);
    }
  }

  l.push("", "---", "", "Dossier privé : le garder en **Private** dans les réglages GitHub. Toutes les coches et tous les textes sont dans `donnees.json`.", "");
  return l.join("\n");
}
