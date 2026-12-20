# Site de l'AFUL La Résidence de la Prairie

Site statique (Eleventy) avec un espace d'administration (Decap CMS) sur `/admin/`.

## Lancer en local

```bash
npm install
npm run site     # le site sur http://localhost:8080
npm run admin    # dans un 2e terminal : permet à /admin/ d'écrire dans les fichiers
```

Ouvrir http://localhost:8080/admin/, cliquer sur « Se connecter » (pas de mot de passe en local).

## Où est quoi

- `src/documents/` : un fichier par document (titre, date, type, PDF joints, texte facultatif).
- `src/fichiers/` : les PDF, rangés par année et mois ; les nouveaux envois vont dans `src/fichiers/ajouts/`.
- `src/_data/association.json` : présentation et composition du bureau (modifiable depuis l'admin).
- `src/_data/commentaires.json` : messages de l'ancien blog, en archive.
- `src/admin/config.yml` : le formulaire de l'admin et ses réglages de connexion.

## Mise en ligne (GitHub Pages)

- Le dépôt s'appelle `<organisation>.github.io` (ex. `aful-prairie/aful-prairie.github.io`), pour que le site soit servi à la racine de `https://<organisation>.github.io`.
- `.github/workflows/deploy.yml` reconstruit et publie le site à chaque modification de la branche `main`, y compris celles faites depuis l'admin.
- Dans les réglages du dépôt : Settings → Pages → Source : « GitHub Actions ».

## Admin en ligne

- Adresse : `https://<organisation>.github.io/admin/`, connexion avec un compte GitHub qui a le droit d'écrire dans le dépôt (rôle « Write »).
- La connexion passe par un relais (Cloudflare Worker) dont l'adresse est dans `src/admin/config.yml` (`base_url`).

## Avant l'ouverture

- Compléter dans l'admin (« L'association ») : adresse du siège, directeur de la publication, e-mail de contact, composition du bureau.
  Tant qu'ils sont vides, la page Mentions légales affiche « à compléter » en surbrillance.
