# Site Riingo

Site vitrine de Riingo (location de matériel informatique), hébergé sur **GitHub Pages**. Site statique : HTML, CSS et JavaScript, sans serveur.

## Où modifier quoi

| Quoi | Où | Qui |
|---|---|---|
| Textes légaux, FAQ, conditions, durées | `content/site.json` | Claude |
| Catalogue et packs | `content/catalogue.json` (généré depuis le parc Riingo) | Claude |
| Pages et mise en page | `assets/app.js`, `assets/styles.css` | Claude |

## Demandes de devis

Le formulaire envoie chaque demande par email à riingo.group@gmail.com via Web3Forms.
Dans `content/site.json`, `devis.access_key` doit contenir la clé Web3Forms (clé publique, sans risque dans le code).
Tant qu'elle vaut `null`, le site reste en mode prévisualisation : rien n'est envoyé.

## Espace client

Désactivé pour la première mise en ligne (`compte.actif: false`). Étape 2 : Supabase.
Aucune donnée client ne doit être ajoutée à ce dépôt (il est public).

## Publication

Chaque modification de la branche `main` est publiée automatiquement par GitHub Pages.
Les modifications passent par une branche, relue par Thomas avant fusion.
