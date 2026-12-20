import fs from "node:fs";
import path from "node:path";

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

function toDate(value) {
  if (value instanceof Date) return value;
  return new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
}

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/fichiers": "fichiers" });
  eleventyConfig.addPassthroughCopy({ "src/images": "images" });
  eleventyConfig.addPassthroughCopy({ "src/fonts": "fonts" });
  eleventyConfig.addPassthroughCopy({ "src/css": "css" });
  eleventyConfig.addPassthroughCopy({ "src/js": "js" });
  eleventyConfig.addPassthroughCopy({ "src/admin": "admin" });
  eleventyConfig.ignores.add("src/admin/**");
  // Change à chaque construction du site (sert à contourner le cache des réglages de l'admin)
  eleventyConfig.addGlobalData("versionSite", Date.now().toString(36));

  // Tous les documents, du plus récent au plus ancien
  eleventyConfig.addCollection("documents", (api) =>
    api.getFilteredByGlob("src/documents/*.md").sort((a, b) => b.date - a.date)
  );

  // Documents regroupés par année : [{ annee, documents }]
  eleventyConfig.addCollection("parAnnee", (api) => {
    const docs = api.getFilteredByGlob("src/documents/*.md").sort((a, b) => b.date - a.date);
    const groupes = new Map();
    for (const doc of docs) {
      const annee = toDate(doc.date).getUTCFullYear();
      if (!groupes.has(annee)) groupes.set(annee, []);
      groupes.get(annee).push(doc);
    }
    return [...groupes].map(([annee, documents]) => ({ annee, documents }));
  });

  eleventyConfig.addFilter("dateLongue", (value) => {
    const d = toDate(value);
    const jour = d.getUTCDate();
    return `${jour === 1 ? "1er" : jour} ${MOIS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  });
  eleventyConfig.addFilter("dateIso", (value) => toDate(value).toISOString().slice(0, 10));
  eleventyConfig.addFilter("annee", (value) => toDate(value).getUTCFullYear());

  // Taille lisible d'un fichier de src/ (ex. « 320 Ko »)
  eleventyConfig.addFilter("taille", (url) => {
    try {
      const octets = fs.statSync(path.join("src", decodeURI(url))).size;
      if (octets < 1024 * 1024) return `${Math.max(1, Math.round(octets / 1024))} Ko`;
      return `${(octets / 1024 / 1024).toFixed(1).replace(".", ",")} Mo`;
    } catch {
      return "";
    }
  });

  eleventyConfig.addFilter("parCategorie", (docs, cat) => docs.filter((d) => d.data.categorie === cat));
  eleventyConfig.addFilter("parGroupe", (docs, groupe, categories) =>
    docs.filter((d) => categories[d.data.categorie]?.groupe === groupe)
  );
  eleventyConfig.addFilter("texteRecherche", (doc) =>
    [doc.data.title, ...(doc.data.fichiers || []).map((f) => f.titre), doc.rawInput || ""]
      .join(" ")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/\s+/g, " ")
      .slice(0, 600)
  );

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
