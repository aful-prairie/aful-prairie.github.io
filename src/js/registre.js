// Filtre et recherche dans la liste des documents (fonctionne sans serveur).
(() => {
  const champ = document.querySelector("[data-recherche]");
  const puces = [...document.querySelectorAll("[data-filtre]")];
  const annees = [...document.querySelectorAll("[data-annee]")];
  const vide = document.querySelector("[data-vide]");
  const compte = document.querySelector("[data-compte]");
  if (!champ || !annees.length) return;

  let filtre = "tout";
  const normaliser = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

  function appliquer() {
    const mots = normaliser(champ.value).split(/\s+/).filter(Boolean);
    let total = 0;
    for (const annee of annees) {
      const anneeTexte = annee.querySelector("h3").textContent;
      let visibles = 0;
      for (const doc of annee.querySelectorAll(".doc")) {
        const texte = doc.dataset.texte + " " + anneeTexte;
        const ok =
          (filtre === "tout" || doc.dataset.groupe === filtre) &&
          mots.every((m) => texte.includes(m));
        doc.hidden = !ok;
        if (ok) visibles++;
      }
      annee.hidden = visibles === 0;
      total += visibles;
    }
    vide.hidden = total > 0;
    compte.textContent = total;
  }

  for (const puce of puces) {
    puce.addEventListener("click", () => {
      filtre = puce.dataset.filtre;
      puces.forEach((p) => p.setAttribute("aria-pressed", String(p === puce)));
      appliquer();
    });
  }
  champ.addEventListener("input", appliquer);
})();
