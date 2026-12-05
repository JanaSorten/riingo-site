# Site Riingo

Site vitrine de Riingo (location de matériel informatique), hébergé sur **GitHub Pages**. Site statique : HTML, CSS et JavaScript, sans serveur.

## Où modifier quoi

| Quoi | Où | Qui |
|---|---|---|
| Textes légaux, FAQ, conditions, durées | `content/site.json` | Claude |
| Catalogue et packs | `content/catalogue.json` (généré depuis le parc Riingo) | Claude |
| Pages et mise en page | `assets/app.js`, `assets/styles.css` | Claude |

## Demandes de devis

À l'envoi, le formulaire ouvre la messagerie du visiteur avec un email pré-rempli pour riingo.group@gmail.com (`devis.mode: "mailto"`). Aucun service extérieur.
Étape suivante prévue : envoi via le serveur Riingo (Render) avec enregistrement dans l'admin et notification Brevo.

## Espace client

Désactivé pour l'instant (`compte.actif: false`). Prévu sur Render (serveur + base) avec emails de connexion Brevo.
Aucune donnée client ne doit être ajoutée à ce dépôt (il est public).

## Publication

Chaque modification de la branche `main` est publiée automatiquement par GitHub Pages.
Les modifications passent par une branche, relue par Thomas avant fusion.
