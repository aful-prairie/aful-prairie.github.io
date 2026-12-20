// Relais de connexion GitHub pour l'admin du site (Decap CMS).
//
// Decap ouvre une fenêtre sur /auth ; le relais envoie l'utilisateur sur GitHub,
// récupère le jeton d'accès sur /callback grâce au secret de l'application GitHub
// (qui ne quitte jamais Cloudflare), puis transmet le jeton à la page d'admin,
// uniquement si elle est servie depuis une origine autorisée (ALLOWED_ORIGINS).
//
// Variables : GITHUB_CLIENT_ID, ALLOWED_ORIGINS (wrangler.toml)
// Secret    : GITHUB_CLIENT_SECRET (wrangler secret put GITHUB_CLIENT_SECRET)

const COOKIE = "relais_etat";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== "GET") return new Response("Méthode non autorisée", { status: 405 });
    if (url.pathname === "/auth") return demarrer(url, env);
    if (url.pathname === "/callback") return retour(request, url, env);
    return new Response("Relais de connexion de l'admin AFUL Résidence de la Prairie.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  },
};

// Étape 1 : envoyer l'utilisateur sur la page d'autorisation de GitHub
function demarrer(url, env) {
  if (url.searchParams.get("provider") !== "github") {
    return new Response("Fournisseur non pris en charge", { status: 400 });
  }
  const etat = crypto.randomUUID();
  const params = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID,
    redirect_uri: `${url.origin}/callback`,
    scope: "public_repo",
    state: etat,
  });
  return new Response(null, {
    status: 302,
    headers: {
      Location: `https://github.com/login/oauth/authorize?${params}`,
      "Set-Cookie": `${COOKIE}=${etat}; Path=/callback; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
      "Cache-Control": "no-store",
    },
  });
}

// Étape 2 : GitHub renvoie ici avec un code, échangé contre un jeton
async function retour(request, url, env) {
  const code = url.searchParams.get("code");
  const etat = url.searchParams.get("state");
  const cookie = (request.headers.get("Cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`))?.[1];

  if (!code || !etat || !cookie || etat !== cookie) {
    return page(env, "error", { message: "La vérification de la connexion a échoué. Fermez cette fenêtre et réessayez." });
  }

  const reponse = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "aful-relais-admin" },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${url.origin}/callback`,
    }),
  });
  const donnees = await reponse.json().catch(() => ({}));

  if (!donnees.access_token) {
    return page(env, "error", { message: "GitHub a refusé la connexion. Fermez cette fenêtre et réessayez." });
  }
  return page(env, "success", { token: donnees.access_token, provider: "github" });
}

// Page affichée dans la fenêtre de connexion : transmet le résultat à l'admin
// (protocole Decap : « authorizing:github », puis « authorization:github:<statut>:<json> »)
function page(env, statut, contenu) {
  const origines = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const message = `authorization:github:${statut}:${JSON.stringify(contenu)}`;
  const json = (v) => JSON.stringify(v).replace(/</g, "\\u003c");
  const html = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>Connexion</title></head>
<body style="font-family:system-ui,sans-serif;padding:2rem">
<p>${statut === "success" ? "Connexion réussie, cette fenêtre va se fermer." : "La connexion a échoué. Fermez cette fenêtre et réessayez."}</p>
<script>
  const origines = ${json(origines)};
  const message = ${json(message)};
  function recevoir(e) {
    if (!origines.includes(e.origin)) return;
    window.removeEventListener("message", recevoir);
    window.opener.postMessage(message, e.origin);
  }
  if (window.opener) {
    window.addEventListener("message", recevoir);
    window.opener.postMessage("authorizing:github", "*");
  }
</script>
</body></html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Set-Cookie": `${COOKIE}=; Path=/callback; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
      "Referrer-Policy": "no-referrer",
    },
  });
}
