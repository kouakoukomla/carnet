// Fabrique README.md : le résumé du plan, lisible sur github.com (téléphone compris) une fois connecté.
import * as C from "./calculs.mjs?v=c6cfdaef33";

const uneLigne = (t) => t.replace(/\s+/g, " ").trim();

export function resume(donnees, maintenant = new Date()) {
  const jour = C.cleDuJour(maintenant);
  const titres = donnees.comptes ?? {};
  const l = [];
  const case_ = (fait, texte) => l.push(`- [${fait ? "x" : " "}] ${uneLigne(texte)}`);
  l.push("# PLAN DE VIE", "", "> Enseigne-nous à bien compter nos jours, afin que nous appliquions notre cœur à la sagesse. (Psaume 90:12)", "");
  l.push(`Résumé du ${C.direJour(jour)}, à ${C.direHeure(maintenant)}. Il se met à jour tout seul à chaque changement.`);
  l.push("Pour modifier : icône **PLAN DE VIE** sur le Bureau du PC.");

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

  if (donnees.famille) {
    const f = donnees.famille, lignes = (v) => (Array.isArray(v) ? v : String(v ?? "").split("\n")).filter((x) => x.trim());
    const rubrique = (titre, l2) => l2.length && l.push("", `### ${titre}`, "", ...l2.map((x) => `- ${uneLigne(x)}`));
    l.push("", `## Famille ${f.nom ?? ""}`.trim());
    rubrique("Vision de notre famille", lignes(f.vision));
    rubrique("Vision du couple", lignes(f.couple));
    rubrique("Mission", lignes(f.engagements));
    rubrique("Nos projets", lignes(f.projets));
    const suivante = +jour.slice(0, 4) + (jour.slice(5, 7) === "12" ? 1 : 0);
    rubrique(`Nos objectifs ${suivante}`, Object.values(f[`objectifs${suivante}`] ?? {}).filter((o) => o.objectif).map((o) => [o.objectif, ...lignes(o.actions)].join(" / ")));
    for (const e of C.enfants(donnees)) {
      l.push("", `### ${e.nom}${e.age ? ` (${e.age})` : ""}`, "");
      for (const p of C.pointsDe(e)) case_(p.fait, [p.titre || "Autre point", ...lignes(p.actions)].join(" / "));
    }
  }

  if (donnees.entreprise) {
    const e = donnees.entreprise, lignes = (v) => String(v ?? "").split("\n").filter((x) => x.trim());
    l.push("", `## Entreprise ${e.nom ?? ""}`.trim());
    const rubriques = [["Vision", e.vision], ["Mission", e.mission], ...Object.entries(e.objectifs ?? {}).flatMap(([a, o]) => [["Court terme", o.ct], ["Moyen terme", o.mt], ["Long terme", o.lt]].map(([nom, v]) => [`Objectifs ${a}, ${nom.toLowerCase()}`, v]))];
    for (const [titre, v] of rubriques) if (lignes(v).length) l.push("", `### ${titre}`, "", ...lignes(v).map((x) => `- ${uneLigne(x)}`));
  }

  for (const annee of Object.keys(donnees.meditation ?? {}).sort()) {
    const b = C.bilanMeditation(donnees, annee, jour);
    if (b.faits) l.push("", `## Méditation de la Bible ${annee}`, "", `${b.faits} jours médités sur ${b.ecoules}, plus longue série : ${b.meilleure}.`);
  }

  l.push("", "## Mes déclarations");
  for (const [cle, compte] of Object.entries(titres).sort((a, b) => a[1].ordre - b[1].ordre)) {
    const liste = C.objectifs(donnees, (o) => o.compte === cle && !o.fini);
    if (liste.length) l.push("", `### ${compte.titre}`, "", ...liste.map((o) => `- ${uneLigne(o.texte)}`));
  }

  l.push("", "---", "", "Dossier privé : le garder en **Private** dans les réglages GitHub. Tous les textes sont dans `donnees.json`.", "");
  return l.join("\n");
}
