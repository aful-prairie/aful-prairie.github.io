// Range les PDF déposés depuis l'admin.
//
// L'admin dépose toujours les fichiers dans src/fichiers/ajouts/. À chaque publication,
// ce script les déplace dans le dossier de l'année du document qui les cite
// (ex. src/fichiers/2027/) et corrige les liens dans les documents.
// Les fichiers déjà rangés ailleurs ne sont jamais touchés.
//
// Usage : node scripts/ranger-fichiers.mjs   (depuis la racine du site)

import fs from "node:fs";
import path from "node:path";

const DOCUMENTS = "src/documents";
const RACINE = "src";
const AJOUTS = "/fichiers/ajouts/";

// Ligne « fichier: /fichiers/ajouts/... » dans l'en-tête d'un document (avec ou sans tiret, guillemets)
const LIGNE_FICHIER = /^(\s*(?:-\s+)?fichier:\s*["']?)(\/fichiers\/ajouts\/[^"'\n]+?)(["']?\s*)$/gm;

const deplaces = new Map(); // adresse dans ajouts -> nouvelle adresse

function avecSuffixe(nom, n) {
  const point = nom.lastIndexOf(".");
  return point > 0 ? `${nom.slice(0, point)}-${n}${nom.slice(point)}` : `${nom}-${n}`;
}

function ranger(url, annee, document) {
  if (deplaces.has(url)) return deplaces.get(url);

  const source = path.join(RACINE, decodeURI(url));
  if (!fs.existsSync(source)) {
    console.warn(`Fichier introuvable : ${url} (cité par ${document}), lien laissé tel quel.`);
    return url;
  }

  const dossier = path.join(RACINE, "fichiers", annee);
  fs.mkdirSync(dossier, { recursive: true });

  // Nom tel qu'il apparaît dans l'adresse ; suffixe -1, -2… si un fichier du même nom existe déjà
  const segment = url.slice(AJOUTS.length);
  let nom = segment;
  for (let n = 1; fs.existsSync(path.join(dossier, decodeURI(nom))); n++) nom = avecSuffixe(segment, n);

  fs.renameSync(source, path.join(dossier, decodeURI(nom)));
  const cible = `/fichiers/${annee}/${nom}`;
  deplaces.set(url, cible);
  console.log(`Rangé : ${url} -> ${cible}`);
  return cible;
}

let documentsModifies = 0;

for (const nom of fs.readdirSync(DOCUMENTS).filter((n) => n.endsWith(".md")).sort()) {
  const chemin = path.join(DOCUMENTS, nom);
  const texte = fs.readFileSync(chemin, "utf8");
  const entete = texte.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!entete || !entete[1].includes(AJOUTS)) continue;

  const annee = entete[1].match(/^date:\s*["']?(\d{4})-\d{2}-\d{2}/m)?.[1];
  if (!annee) {
    console.warn(`Pas de date lisible dans ${nom} : fichiers laissés dans ajouts.`);
    continue;
  }

  const nouvelEntete = entete[1].replace(LIGNE_FICHIER, (tout, avant, url, apres) => avant + ranger(url, annee, nom) + apres);
  if (nouvelEntete !== entete[1]) {
    fs.writeFileSync(chemin, texte.replace(entete[1], () => nouvelEntete));
    documentsModifies++;
  }
}

console.log(
  deplaces.size
    ? `${deplaces.size} fichier(s) rangé(s), ${documentsModifies} document(s) mis à jour.`
    : "Aucun fichier à ranger.",
);
