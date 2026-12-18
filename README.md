# WarLike Themes
Central versioned design system for the WarLike ecosystem. R01 preserves existing approved palette snapshots and introduces isolated semantic tokens and opt-in components. No global body or layout resets.

## Integration
Vendor src/themes.css, src/components.css and src/theme.js at an immutable reviewed commit, load locally, use data-wlt-theme on root and explicit wlt-* classes. Existing native theme managers must be adapted, not replaced. No floating selector or remote runtime CDN. localStorage is origin-specific; cross-app account synchronization is not implemented.

## Sources
Legacy files are exact snapshots from WarLike-Library and WarLike-Hub (source blob hashes in registry/sources.json). New token colors preserve existing palettes; missing semantic colors use the existing light/dark palette defaults. Forest Classic is a compatibility mapping of Foundation. App-specific adapters and actual rollout require separate reviewed PRs.

## Rules
Preserve editor layout, canvases, plugin skins, media, accessibility settings and semantic answer colors. HelianA keeps its educational visual identity. Backend-only services require no visual integration. Test text contrast, focus, native controls, menus, mobile and each app's existing UI before migration. Run npm test.

## Portail (R02)

- **Composants** : galerie des classes opt-in, dont les nouvelles `wlt-btn`, `wlt-ghost`, `wlt-danger-btn`, `wlt-card`, `wlt-raised`, `wlt-badge`, `wlt-alert`, `wlt-table`, `wlt-tabs`, `wlt-info`. Toujours aucun sélecteur global.
- **Comparer** : les six palettes côte à côte ; un clic applique le thème.
- **Accessibilité** : audit WCAG 2.1 de chaque palette (texte, champs, sélection, bouton principal, focus, statuts ; bordures à titre indicatif).
- **Créer un thème** : trois couleurs de base (fond, texte, accent) → 17 jetons générés par `src/color.js`, contrastes corrigés automatiquement, ajustement jeton par jeton, audit en direct, export JSON (pour `tokens/themes.json`) ou CSS, thèmes enregistrés dans le navigateur.
- **Applications** : registre filtrable avec compteurs par statut.

`src/color.js` (contraste, mélange, HSL, `ensureContrast`, `deriveTheme`, `audit`, `themeToCss`) est couvert par `tests/color.test.mjs`. Audit actuel des palettes livrées : tout passe, sauf les bordures de `clean` (1,37 : 1, indicatif).

## Studio (R03)

- **Vision des couleurs** : aperçu simulé en protanopie, deutéranopie ou tritanopie, avec l'écart restant entre succès et erreur. Simulation approximative, qui ne remplace pas un test avec des personnes concernées ; l'export garde toujours les vraies couleurs.
- **Accents proposés** : complémentaire, analogues et triade de l'accent choisi.
- **Variante inverse** : version claire d'un thème sombre (ou l'inverse) à partir des mêmes teintes.
- **Corriger les contrastes** : ajuste les jetons modifiés à la main qui ne passent plus l'audit (les bordures restent indicatives).
- **Importer un thème** : JSON (`{ "nom": { … } }`, jetons seuls ou fichier `tokens/themes.json`) ou bloc CSS ; les 17 jetons sont exigés.
- **Lien de partage** : le thème est encodé dans l'adresse (`#studio?bg=…`), sans serveur.
- **Formats d'export** : CSS, JSON WarLike, variables SCSS, Design Tokens.

Les six palettes livrées et `tokens/themes.json` ne sont pas modifiés. Ces fonctions de `src/color.js` sont couvertes par `tests/studio-tools.test.mjs`.

## Sécurité du portail — version 1.0.1

Le portail est servi avec une politique de sécurité stricte (`_headers`) : `script-src 'self'` et `style-src 'self'`, sans aucune exception. Il n'écrit donc ni script ni style dans la page ; `tests/policy.test.mjs` le vérifie. Les règles du dépôt sont dans `AGENTS.md`.
