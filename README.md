# La Pile de Noël

Un jeu de Noël en [Phaser 3](https://phaser.io) : des cadeaux en forme de pièces
tombent du tapis roulant de l'atelier, et Glaçon, le pingouin emballeur du pôle Nord,
compte sur toi pour les ranger avant le départ du traîneau.

![Glaçon](pingouin.svg)

## Trois modes de jeu

### Pile classique

Les cadeaux tombent dans une grille de 10 × 20. Une rangée complète part dans la hotte.

- **Hotte pleine** : 4 rangées d'un coup.
- **Toupie** : faire tourner le cadeau violet au dernier moment pour le glisser dans un trou.
- **Combos** et **enchaînements** (deux gros coups de suite = points × 1,5).
- **Atelier tout propre** : vider complètement la grille.
- Cadeau fantôme en pointillés, réserve, aperçu des 3 prochains cadeaux.
- Le niveau monte toutes les 10 rangées et le décor change :
  atelier → forêt enneigée → toits du village → pôle Nord (aurores boréales).

### Tour de cadeaux

Un mode avec de la physique : on empile les cadeaux sur une cheminée jusqu'à la
ligne dorée. Si la tour tient 3 secondes au-dessus de la ligne, c'est gagné.

- Les cadeaux glissent et basculent. Un cadeau qui tombe du toit coûte un cœur.
- **Magie de Glaçon** :
  - **Givre** (`E`) colle les 3 derniers cadeaux posés ;
  - **Mini** (`R`) rapetisse le cadeau qui tombe.
  - On regagne des sorts en posant des cadeaux.
- En difficile, des **coups de vent** secouent la tour.

### Ton Kaizen

Une tour **sans fin** (Kaizen : devenir un peu meilleur à chaque fois). La caméra
monte avec la tour, et Glaçon suit sur son nuage.

- Tous les 6 étages, un **palier** : il gèle le bas de la tour, donne des points et
  augmente le **multiplicateur** (jusqu'à x8). Perdre un cadeau le fait baisser de 1.
- Des **bulles bonus** flottent entre les paliers. On les attrape en y faisant
  passer un cadeau : étoile (points), points x2 pendant 20 s, cœur, Givre, Mini.
- Le ciel change en montant : toits du village → mer de nuages → aurore boréale →
  nuit étoilée → tout près de la Lune → au-delà des étoiles.
- La chute accélère un peu à chaque palier, et le vent arrive plus ou moins tôt
  selon la difficulté. La partie s'arrête quand il n'y a plus de cœurs.
- De temps en temps, le **Père Noël** passe en traîneau et vole un cadeau au hasard
  dans la pile. Plus rarement, **Glaçon** fait une farce : il part sur son nuage et
  emporte les 2 ou 3 cadeaux du sommet. Les cadeaux qui tombent juste après un vol
  ne coûtent pas de cœur.
- On gagne des **pièces d'or** : à chaque palier (5 × multiplicateur), avec les
  bulles pièce d'or (3 × multiplicateur), et en fin de partie (1 pièce par
  500 points). Elles restent gagnées même si on quitte la partie.

## Boutique et réglages

Les pièces d'or s'utilisent dans la **boutique** (bouton Boutique, ou clic sur la
bourse en haut à droite du menu) :

- **Papiers cadeaux** : Papier cadeau (offert), Sucre d'orge, Pain d'épices,
  Palais de glace, Nuit dorée, Néon boréal. Le thème change les couleurs, les
  rubans et les motifs des cadeaux dans les trois modes.
- **Traînées** : un effet derrière le cadeau qui tombe. Aucune (offerte),
  Poudreuse, Confettis, Étincelles dorées, Petits cœurs, Pluie d'étoiles, Voile
  d'aurore.

Le bouton **Réglages** regroupe le son et l'apparence : on y choisit le thème et la
traînée parmi ceux déjà achetés.

## Petits secrets du menu

- Les cadeaux qui tombent derrière le menu s'**attrapent à la souris** : on les
  pose sur les cartes, le panneau Records ou les boutons pour construire sa propre
  tour. La molette (ou le clic droit) tourne le cadeau tenu, et on peut le lancer.
- Clique plusieurs fois vite sur Glaçon : il fond, plonge dans la neige, tourne
  comme une toupie ou reçoit une boule de neige.

## Difficultés

| | Pile classique | Tour de cadeaux |
|---|---|---|
| Facile | chute lente | grande cheminée, tour basse, 4 cœurs |
| Moyen | ça accélère à chaque niveau | tour plus haute, 3 cœurs |
| Difficile | départ au niveau 5, du charbon remonte toutes les 22 s | petite cheminée, tour haute, coups de vent |

En Ton Kaizen : facile 4 cœurs et vent au palier 7, moyen 3 cœurs et vent au
palier 4, difficile petite cheminée et vent dès le début.

Chaque mode et chaque difficulté a son propre classement (top 5). Pile classique
et Ton Kaizen : meilleur score. Tour : temps le plus court.

## Commandes

| Touche | Pile classique | Tour de cadeaux et Ton Kaizen |
|---|---|---|
| ← → (ou Q/A et D) | bouger | bouger |
| ↑ ou X | tourner | tourner |
| Z ou W | tourner dans l'autre sens | tourner |
| ↓ | descendre vite | descendre vite |
| Espace | lâcher d'un coup | chute rapide |
| C ou Maj | réserve | |
| E / R | | Givre / Mini |
| P ou Échap | pause | pause |
| M | couper le son | couper le son |

Sur écran tactile, des boutons s'affichent à l'écran.

## Lancer le jeu

Le jeu doit être ouvert **par un serveur web** (une adresse en `http://`), pas en
double-cliquant sur le fichier. Trois façons au choix :

### 1. Avec npm (le plus simple)

Il faut avoir [Node.js](https://nodejs.org) installé. Dans un terminal, **dans le
dossier du projet** (celui qui contient `package.json`) :

```bash
npm start
```

Le navigateur s'ouvre sur http://localhost:8080. `Ctrl + C` dans le terminal pour arrêter.

### 2. Avec l'extension Live Server de VS Code

Clic droit sur `index.html` → **Open with Live Server**.

### 3. Avec MAMP

Mettre le dossier dans `C:\MAMP\htdocs\`, démarrer MAMP, puis ouvrir
`http://localhost:8888/<nom-du-dossier>/`.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | page du jeu (charge Phaser depuis un CDN) |
| `commun.js` | cadeaux, décors, sons, neige, menus, pause, classement, bulles |
| `pingouin.js` | Glaçon : SVG découpé en pièces animables (ailes, pieds, tête, yeux, bec, bonnet, pompon, écharpe) |
| `pingouin.svg` | Glaçon en un seul fichier SVG, chaque pièce est un groupe avec son pivot |
| `classique.js` | mode Pile classique |
| `tour.js` | mode Tour de cadeaux (physique Matter) |
| `kaizen.js` | mode Ton Kaizen (tour sans fin, paliers, bonus, vols, pièces d'or) |
| `boutique.js` | pièces d'or, thèmes de cadeaux, traînées, boutique et réglages |
| `menu.js` | menu principal, histoire, cadeaux à empiler, gags de Glaçon |
| `lanceur.js` | crée le jeu Phaser |
| `logo.webp`, `musique.mp3` | logo et musique de fond |

## Intégrer le mini-jeu dans un autre jeu Phaser

Charger les scripts dans cet ordre : `commun.js`, `boutique.js`, `pingouin.js`, `classique.js`,
`tour.js`, `kaizen.js`, `menu.js`. Ajouter les quatre scènes, puis lancer le menu depuis la scène
du jeu principal (par exemple quand le joueur entre dans une cheminée) :

```js
this.scene.add("pile-noel", MenuPileScene);
this.scene.add("pile-classique", PileClassiqueScene);
this.scene.add("pile-tour", TourCadeauxScene);
this.scene.add("pile-kaizen", KaizenScene);

this.scene.pause();
this.scene.launch("pile-noel", {
    retour: this.scene.key,
    chemin: "minijeux/pile-noel/",
    mode: "tour",
    menu: false,
    difficulte: "facile",
    histoire: false,
});

this.events.on("resume", (scene, resultat) => {
    console.log(resultat);
});
```

Options de lancement :

- `retour` : clé de la scène à reprendre à la fin. Un bouton « Remonter » apparaît.
- `chemin` : dossier où se trouvent `logo.webp` et `musique.mp3`.
- `mode` : `"classique"`, `"tour"` ou `"kaizen"`.
- `menu: false` : lance directement le mode, sans passer par le menu.
- `difficulte` : `"facile"`, `"moyen"` ou `"difficile"`.
- `histoire` : `false` pour sauter les bulles d'histoire.
- `objectif` : nombre de rangées à faire pour gagner en Pile classique.
- `musique` : `false` pour couper la musique, ou un autre fichier.

Le résultat renvoyé ressemble à :

- Pile classique : `{ mode, difficulte, score, lignes, niveau, temps, gagne }`
- Tour de cadeaux : `{ mode, difficulte, temps, pieces, vies, gagne }`
- Ton Kaizen : `{ mode, difficulte, score, palier, hauteur, pieces, or, gagne }`

## Polices

Les textes utilisent **Fredoka** et **Lilita One** (Google Fonts, licence libre OFL).
`commun.js` les charge tout seul. Sans connexion internet, le jeu prend une police
de secours.

## Musique

`musique.mp3` est le fichier « Tetris (Christmas Version) ». C'est un arrangement
d'un morceau connu : ses droits ne sont pas libres. Il convient pour un projet perso
ou d'école, mais il faudra le remplacer par une musique libre de droits avant toute
diffusion publique.
