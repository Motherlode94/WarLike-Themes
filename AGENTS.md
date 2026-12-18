# Règles du dépôt — WarLike Themes

## Ce dépôt

Le système de design central et versionné de l'écosystème WarLike : jetons (`tokens/themes.json`), feuilles générées (`src/themes.css`), composants opt-in `wlt-*` (`src/components.css`), gestionnaire de thème (`src/theme.js`), copies exactes d'anciennes feuilles (`legacy/`), registre des applications (`registry/`) et un portail (`index.html`) pour comparer, auditer et créer des thèmes.

## Avant de proposer un changement

```sh
npm test    # vérifie aussi que src/themes.css correspond aux jetons
```

`src/themes.css` est généré : on modifie `tokens/themes.json`, puis `npm run build`.

## Interdit ici

- Un sélecteur global, un reset de `body` ou de mise en page : tout passe par `data-wlt-theme` et des classes `wlt-*` explicites.
- Modifier un fichier de `legacy/` : ce sont des copies exactes, dont l'origine est tracée dans `registry/sources.json`.
- Changer la couleur d'un jeton existant d'une palette approuvée, ou renommer un jeton ou une classe déjà utilisés par une application, sans demande du propriétaire (WL-COMPAT-001).
- Livrer une palette qui ne passe pas l'audit de contraste du texte, des champs, de la sélection, du bouton principal, du focus et des statuts (les bordures restent indicatives).
- Imposer le thème à une application : les gestionnaires de thème existants s'adaptent, ils ne se remplacent pas ; la disposition des éditeurs, les canvas, les réglages d'accessibilité et l'identité de HelianA sont préservés.
- Faire charger ces fichiers depuis ce site par une autre application : elle en copie une révision relue (WL-LOCAL-001).
- Présenter la simulation de vision des couleurs comme un test d'accessibilité (WL-HONEST-001).
- Un script ou un style écrit dans la page, un attribut `style="…"`, un `onclick="…"` : la politique est `script-src 'self'`, `style-src 'self'` (WL-WEB-004).

## Autorisations

- Travail sur branche dédiée ; cinq pull requests ouvertes au plus (WL-PR-005).
- Ouvrir une PR, fusionner, modifier `main`, déployer ou toucher à Cloudflare : autorisation explicite du propriétaire (WL-PR-006).

## Règles communes

Ce dépôt suit la bible de production WarLike (dépôt `WarLike-Bible-`). Quand les capacités changent, le README et la version changent dans la même PR (WL-WORK-004).
