# Mes vœux

Un site pour envoyer des vœux personnalisés par lien : chaque personne reçoit un lien `https://ton-site/UUID`.
Elle ouvre une enveloppe 3D cartoon (casser le sceau, ouvrir le rabat, tirer la lettre), lit la lettre en markdown, puis signe (en option) le **contrat d'amitié**.

## Démarrage rapide

```bash
npm install
npm run dev
```

Ouvre ensuite `http://localhost:5173/demo` pour voir la lettre de démonstration.

## Écrire une lettre

```bash
npm run new-letter -- "Camille"
```

Cela crée `letters/<uuid>.md` avec un modèle, et affiche le lien à envoyer.
Options : `--no-sign` (pas de contrat à signer pour cette lettre), `--slug demo` (identifiant lisible au lieu d'un UUID).

Chaque lettre est un fichier markdown dans `letters/`. L'identifiant du lien est le nom du fichier sans `.md`.
Exemple : `letters/3f2b....md` → `https://ton-site/3f2b...`.

En-tête optionnel en haut du fichier (frontmatter) :

```markdown
---
to: Camille                 # prénom affiché sur le site
from: Nathan                # signataire (défaut : config "from")
requireSignature: true      # true/false pour forcer ou désactiver le contrat
contractTitle: Contrat d'amitié
contractText: Je soussigné(e) renouvelle notre amitié pour une année de plus.
---

# Joyeux Noël, Camille ! ✨

Le texte de la lettre, en **markdown** (titres, listes, gras, citations, liens, images…).
```

Pour lister les lettres et leurs liens : `npm run links`.

Compteur de jours : écris `{{days:2024-06-10}}` dans une lettre, il est remplacé par le nombre de jours écoulés depuis cette date (ex. `935`).

## Fichier de config

`voeux.config.json` :

| Champ | Rôle |
| --- | --- |
| `from` | Ton prénom, utilisé par défaut comme signataire |
| `siteTitle` | Titre affiché sur la page d'accueil sans lien |
| `siteUrl` | URL publique du site, utilisée par `new-letter` et `links` pour afficher les liens |
| `requireSignature` | `true` : le contrat d'amitié est affiché à la fin de chaque lettre. `false` : simple formule de fin |
| `contractTitle` | Titre du contrat |
| `contractText` | Texte du contrat |
| `signatureLabel` | Texte du bouton de signature |
| `signedLabel` | Texte du tampon une fois signé |
| `audio.sfx` | `true` : effets sonores pendant l'ouverture |
| `audio.music` | `true` : musique de fond (démarre au premier clic du visiteur) |
| `audio.track` | Musique de fond : `gymnopedie`, `clair-de-lune`, `traumerei` ou `canon` |
| `audio.musicVolume` | Volume de la musique, de 0 à 1 (0.22 par défaut) |
| `audio.sfxVolume` | Volume des effets sonores, de 0 à 1 |

## Fonctionnement

1. **Sceau** : on clique 4 fois sur le sceau de cire (`SEAL_CLICKS` dans `src/components/EnvelopeScene.tsx`) ; il se fissure à chaque clic puis éclate en morceaux.
2. **Rabat** : on clique sur le rabat ou l'enveloppe, il s'ouvre.
3. **Lettre** : on clique sur le papier, il sort de l'enveloppe.
4. **Lecture** : le papier s'affiche et se fait défiler.
5. **Signature** (si activée) : en bas de la lettre, un bouton fait signer le contrat d'amitié (tampon + confettis).

L'ouverture et la signature sont mémorisées dans le navigateur du destinataire (`localStorage`) : il retombe directement sur la lettre à sa prochaine visite.
La signature est donc stockée sur l'appareil du destinataire, pas sur un serveur.

## Effets sonores et musique

Tout est activable ou coupable dans `voeux.config.json` (`audio`).
Un bouton 🎵 / 🔇 en haut à droite permet aussi au visiteur de couper le son (son choix est mémorisé).
La musique démarre au premier clic du visiteur (règle des navigateurs), en fondu doux, et tourne en boucle.

### Effets sonores (dans `public/sfx/`)

| Moment | Fichier | Source |
| --- | --- | --- |
| Sceau cassé | `pop.mp3` (`pop-large-in`) | wyzowl/sfx-kit, CC0 |
| Rabat ouvert | `whoosh.mp3` (`whoosh-medium-soft`) | wyzowl/sfx-kit, CC0 |
| Lettre tirée | `paper-slide.mp3` (`foley-paper-slide`) | wyzowl/sfx-kit, CC0 |
| Lettre affichée | `paper-touch.mp3` (`foley-paper-touch`) | wyzowl/sfx-kit, CC0 |
| Signature | `stamp.mp3` (`impact-light-firm`) + `shimmer.mp3` (`shimmer-medium-soft`) | wyzowl/sfx-kit, CC0 |
| Bouton son | `click.mp3` (`click-clip-medium`) | wyzowl/sfx-kit, CC0 |

Source : https://github.com/wyzowl/sfx-kit (licence CC0 1.0, aucune attribution requise).
Fichiers WAV d'origine convertis en MP3.

### Musiques de fond proposées (dans `public/music/`)

| Clé `audio.track` | Morceau | Ambiance | Auteur / licence |
| --- | --- | --- | --- |
| `gymnopedie` (défaut) | Erik Satie — Gymnopédie n°1 | Lent, tendre, mélancolique : le grand classique des vœux | Robin Alciatore, Musopen — domaine public |
| `clair-de-lune` | Claude Debussy — Clair de lune | Rêveur et lumineux, très connu | Laurens Goedhart — CC BY 3.0 |
| `traumerei` | Robert Schumann — Rêverie (Träumerei) | Nostalgique, chaleureux, comme un souvenir d'enfance | Musopen — domaine public |
| `canon` | Johann Pachelbel — Canon en ré majeur | Joyeux et émouvant, idéal pour les fêtes | Kevin MacLeod (incompetech.com) — CC BY 4.0 |

Enregistrements récupérés sur Wikimedia Commons, convertis en MP3 96 kbps.
Les licences CC BY demandent de citer l'auteur : pour un site privé, ajoute la mention dans le pied de page ou garde-la ici.
Pour changer de musique, modifie `audio.track` dans `voeux.config.json`.

## Mise en ligne (GitHub Pages)

```bash
npm run build
```

Le build est prévu pour un site de projet GitHub Pages à l'adresse `https://nathansnb.github.io/voeux/` :

- `vite.config.ts` utilise le chemin de base `/voeux/` en production (et `/` en développement) ;
- le build copie `dist/index.html` en `dist/404.html` pour que les liens directs comme `/voeux/anais` fonctionnent ;
- `public/.nojekyll` évite le traitement Jekyll.

Le code source est sur la branche `main` du dépôt `NathanSNB/voeux`, et le dossier `dist/` est publié sur la branche `gh-pages` (c'est elle que GitHub Pages utilise).
Pour republier après une modification :

```bash
npm run build
# pousser le contenu de dist/ sur la branche gh-pages
```

`siteUrl` dans `voeux.config.json` vaut déjà `https://nathansnb.github.io/voeux`.

## Technologies

Vite, React, Three.js (react-three-fiber + drei), marked.
