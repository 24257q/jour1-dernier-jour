# Scores Lighthouse

Lighthouse 12, Chromium sans interface, build de production (`npm run build && npm start`), mesure après démarrage du serveur.

| Page | Accessibilité | Bonnes pratiques | SEO | Performance |
|---|---|---|---|---|
| Accueil `/` | 100 | 100 | 100 | 99 |
| Connexion `/login` | 100 | 100 | 100 | 99 |
| Nos choix `/choix` | 100 | 100 | 100 | 95 |

Les pages connectées ne sont pas mesurées par Lighthouse (il faut une session) : elles sont couvertes par l'audit axe-core (`rapport-axe.md`).
