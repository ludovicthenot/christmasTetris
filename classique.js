"use strict";

const COLONNES = 10;
const RANGEES = 22;
const CACHEES = 2;
const VISIBLES = RANGEES - CACHEES;
const NOMS_LIGNES = ["", "Un paquet !", "Double ruban !", "Triple paquet !", "Hotte pleine !"];
const SCORES_LIGNES = [0, 100, 300, 500, 800];
const SCORES_TOUPIE = [400, 800, 1200, 1600];
const NOMS_TOUPIE = ["Toupie !", "Toupie simple !", "Toupie double !", "Toupie triple !"];
const DELAI_DAS = 170;
const DELAI_ARR = 50;
const DELAI_POSE = 500;
const MAX_RESETS = 15;

const INTRO_CLASSIQUE = [
    "Coucou, c'est Glaçon ! Bienvenue dans l'atelier du Père Noël.",
    "Le tapis roulant s'est emballé : les cadeaux tombent de partout !",
    "Range-les bien serrés. Chaque rangée complète file tout droit dans la hotte du Père Noël.",
    "Quatre rangées d'un coup ? C'est une Hotte pleine ! Et si tu tournes le cadeau violet au dernier moment pour le glisser dans un trou… c'est une Toupie !",
    "Allez, au travail ! Le traîneau part à minuit !",
];

const PHRASES_CLASSIQUE = {
    debut: ["C'est parti ! Range bien les cadeaux !", "Au travail, petit lutin… euh, petit champion !"],
    ligne: ["Bien rangé !", "Hop, dans la hotte !", "Joli paquet !", "Bravo !"],
    quatre: ["HOTTE PLEINE ! Waouh !", "Le Père Noël va être fier !", "Quatre d'un coup ! Génial !"],
    toupie: ["Une toupie ! Trop fort !", "Quelle pirouette !"],
    combo: ["Encore ! Encore !", "Ça s'enchaîne !"],
    danger: ["Attention, ça monte !", "Vite, vite, fais des rangées !", "Aïe aïe aïe, c'est presque plein !"],
    charbon: ["Oh non, du charbon !", "Qui a mis du charbon là ?!"],
    perdu: ["Oh non… les cadeaux débordent !", "Pas grave, on recommence ?"],
    propre: ["Tout propre ! Incroyable !"],
};

function auHasard(liste) {
    return liste[Math.floor(Math.random() * liste.length)];
}

class PileClassiqueScene extends SceneNoel {
    constructor() {
        super({ key: "pile-classique" });
    }

    preload() {
        chargerPingouin(this);
    }

    create(donnees) {
        this.initialiserCommun(donnees);
        this.mode = "classique";
        this.difficulte = DIFFICULTES[this.donnees.difficulte] ? this.donnees.difficulte : "moyen";
        this.reglages = DIFFICULTES[this.difficulte].classique;
        this.objectif = Number(this.donnees.objectif) || 0;
        const { W, H, k } = this;
        this.s = Math.round(30 * k);
        this.sPetit = Math.round(24 * k);
        this.sMini = Math.round(18 * k);
        creerTexturesCases(this, this.s);
        this.plateauX = Math.round((W - COLONNES * this.s) / 2);
        this.plateauY = Math.round(H - 30 * k - VISIBLES * this.s);

        this.etat = "attente";
        this.grille = Array.from({ length: RANGEES }, () => Array(COLONNES).fill(null));
        this.sac = new SacDeCadeaux();
        this.file = [];
        this.remplirFile();
        this.reserve = null;
        this.reserveUtilisee = false;
        this.piece = null;
        this.score = 0;
        this.lignes = 0;
        this.niveau = this.reglages.niveauDepart;
        this.combo = -1;
        this.b2b = false;
        this.temps = 0;
        this.idPiece = 0;
        this.compteurScore = null;
        this.idCharbon = 0;
        this.tenu = { gauche: false, droite: false, bas: false };
        this.dasDir = 0;
        this.dasTemps = 0;
        this.arrTemps = 0;
        this.chuteAcc = 0;
        this.poseTemps = 0;
        this.resets = 0;
        this.auSol = false;
        this.derniereRotation = false;
        this.danger = false;
        this.prochainCharbon = this.reglages.charbon;
        this.alerteCharbon = false;

        const decor = decorPourNiveau(this.niveau);
        this.creerFond(decor.nom);
        this.creerNeige(1 + (this.niveau - 1) * 0.12);
        this.creerGuirlande(0, W, 4 * k, 3, 10);
        this.creerPlateau();
        this.traineeCadeau = creerTrainee(this, 11.8);
        this.creerPanneaux();
        this.creerPingouinJeu();
        this.creerBoutonsHaut();
        this.tactile = this.sys.game.device.input.touch;
        if (this.tactile) this.creerPaveTactile();
        else this.creerAide();

        this.input.keyboard.on("keydown", (e) => this.toucheEnfoncee(e));
        this.input.keyboard.on("keyup", (e) => this.toucheRelachee(e));
        this.rendreGrille();
        this.rendreCotes();

        if (this.donnees.histoire !== false && !PileClassiqueScene.introVue) {
            PileClassiqueScene.introVue = true;
            this.pingouin.setVisible(false);
            this.raconter(INTRO_CLASSIQUE, () => {
                this.pingouin.setVisible(true);
                this.demarrer();
            });
        } else {
            this.demarrer();
        }
    }

    demarrer() {
        this.programmerPereNoel(24000, 40000, () => ({ y: this.H * Phaser.Math.FloatBetween(0.08, 0.2), duree: 8000 }));
        this.decompte(() => {
            this.etat = "jeu";
            this.apparaitre();
            this.bavarder(auHasard(PHRASES_CLASSIQUE.debut));
        });
    }

    peutPauser() {
        return (this.etat === "jeu" || this.etat === "nettoyage") && !this.dialogue;
    }

    cx(x) {
        return this.plateauX + x * this.s + this.s / 2;
    }

    cy(y) {
        return this.plateauY + (y - CACHEES) * this.s + this.s / 2;
    }

    creerPlateau() {
        const { k, s } = this;
        const x = this.plateauX, y = this.plateauY, w = COLONNES * s, h = VISIBLES * s;
        const g = this.add.graphics().setDepth(8);
        this.dessinerCadre(g, x - 10 * k, y - 10 * k, w + 20 * k, h + 20 * k, { rayon: 18 });
        g.fillStyle(0x06101f, 0.55);
        g.fillRect(x, y, w, h);
        g.lineStyle(1, 0xbfe3ff, 0.07);
        for (let i = 1; i < COLONNES; i++) g.lineBetween(x + i * s, y, x + i * s, y + h);
        for (let j = 1; j < VISIBLES; j++) g.lineBetween(x, y + j * s, x + w, y + j * s);
        this.cadreDanger = this.add.graphics().setDepth(8.5).setAlpha(0);
        this.cadreDanger.lineStyle(5 * k, 0xff4b4b, 1);
        this.cadreDanger.strokeRoundedRect(x - 6 * k, y - 6 * k, w + 12 * k, h + 12 * k, 12 * k);
        this.cadreDanger.fillStyle(0xff2a2a, 0.12);
        this.cadreDanger.fillRect(x, y, w, s * 5);

        this.cases = [];
        this.noeuds = [];
        for (let j = 0; j < RANGEES; j++) {
            this.cases.push([]);
            this.noeuds.push([]);
            for (let i = 0; i < COLONNES; i++) {
                if (j < CACHEES) {
                    this.cases[j].push(null);
                    this.noeuds[j].push(null);
                    continue;
                }
                this.cases[j].push(this.add.image(this.cx(i), this.cy(j), `case-I-0-${s}`).setDepth(10).setVisible(false));
                this.noeuds[j].push(this.add.image(this.cx(i), this.cy(j), `noeud-I-${s}`).setDepth(11).setVisible(false));
            }
        }
        this.imgFantome = Array.from({ length: 4 }, () => this.add.image(0, 0, `fantome-0-${s}`).setDepth(9.5).setVisible(false));
        this.imgPiece = Array.from({ length: 4 }, () => this.add.image(0, 0, `case-I-0-${s}`));
        this.imgNoeud = this.add.image(0, 0, `noeud-I-${s}`);
        this.conteneurPiece = this.add.container(0, 0, [...this.imgPiece, this.imgNoeud]).setDepth(12).setVisible(false);
        const forme = this.make.graphics({}, false);
        forme.fillStyle(0xffffff, 1);
        forme.fillRect(x, y, w, h);
        this.conteneurPiece.setMask(forme.createGeometryMask());
        this.aff = null;
        this.cible = null;
    }

    creerCase(x, y, w, h, titre, couleur) {
        const { k } = this;
        const g = this.add.graphics().setDepth(8);
        this.dessinerCadre(g, x, y, w, h, { rayon: 16 });
        if (titre) this.etiquette(x + w / 2, y + 2 * k, titre, { profondeur: 9.5, couleur });
        return g;
    }

    creerLigneStat(x, y, w, libelle, couleur = "#ffffff") {
        const { k } = this;
        this.add.text(x + 20 * k, y, libelle, this.style(15, "#9fc6ea", { fontStyle: "500" })).setOrigin(0, 0.5).setDepth(9);
        return this.add.text(x + w - 20 * k, y, "", this.style(21, couleur, { fontStyle: "700" })).setOrigin(1, 0.5).setDepth(9);
    }

    creerPanneaux() {
        const { W, k, s } = this;
        const largeur = 190 * k;
        const gx = this.plateauX - 26 * k - largeur;
        const dx = this.plateauX + COLONNES * s + 26 * k;
        const y0 = this.plateauY - 8 * k;
        this.creerCase(gx, y0, largeur, 122 * k, "Réserve");
        this.zoneReserve = { x: gx + largeur / 2, y: y0 + 68 * k };
        this.imgReserve = this.add.image(this.zoneReserve.x, this.zoneReserve.y, "flocon").setDepth(9).setVisible(false);

        const ys = y0 + 150 * k;
        const charbon = !!this.reglages.charbon;
        const g = this.creerCase(gx, ys, largeur, (202 + (charbon ? 36 : 0)) * k, "Score");
        this.texteScore = this.add.text(gx + largeur / 2, ys + 48 * k, "0", this.titre(34, "#ffffff")).setOrigin(0.5).setDepth(9);
        g.lineStyle(1.5 * k, 0x9fc6ea, 0.3);
        g.lineBetween(gx + 18 * k, ys + 82 * k, gx + largeur - 18 * k, ys + 82 * k);
        this.texteNiveau = this.creerLigneStat(gx, ys + 106 * k, largeur, "Niveau", "#ffd76a");
        this.texteLignes = this.creerLigneStat(gx, ys + 142 * k, largeur, this.objectif ? "Objectif" : "Lignes");
        this.texteTemps = this.creerLigneStat(gx, ys + 178 * k, largeur, "Temps");
        if (charbon) this.texteCharbon = this.creerLigneStat(gx, ys + 214 * k, largeur, "Charbon dans", "#ff9a7a");

        this.creerCase(dx, y0, largeur, 300 * k, "À venir");
        this.ySuivantes = [y0 + 80 * k, y0 + 168 * k, y0 + 240 * k];
        this.imgsSuivantes = this.ySuivantes.map((y) => this.add.image(dx + largeur / 2, y, "flocon").setDepth(9));
        const gl = this.add.graphics().setDepth(8.5);
        gl.lineStyle(1.5 * k, 0x9fc6ea, 0.25);
        gl.lineBetween(dx + 24 * k, y0 + 126 * k, dx + largeur - 24 * k, y0 + 126 * k);
        this.creerCase(dx, y0 + 324 * k, largeur, 76 * k, "Lieu", 0x2b8a55);
        this.texteLieu = this.add.text(dx + largeur / 2, y0 + 368 * k, decorPourNiveau(this.niveau).titre, this.style(18)).setOrigin(0.5).setDepth(9);
        this.add.text(24 * k, 50 * k, `Pile classique · ${DIFFICULTES[this.difficulte].nom}`, this.titre(20)).setOrigin(0, 0.5).setDepth(50);
        this.zonePingouin = { x: (dx + largeur + W) / 2, sol: this.H - 22 * k };
    }

    creerPingouinJeu() {
        const { k } = this;
        const hauteur = 240 * k;
        this.pingouin = new Pingouin(this, this.zonePingouin.x, this.zonePingouin.sol, hauteur).setDepth(20);
        this.bullePingouin = {
            x: this.zonePingouin.x, y: this.zonePingouin.sol - hauteur - 6 * k, largeur: 240 * k,
            pointeX: this.zonePingouin.x, sens: 0, profondeur: 36,
        };
    }

    creerAide() {
        const { k, H } = this;
        this.creerAideTouches(22 * k, H - 22 * k, 226 * k, [
            [["←", "→"], "bouger"], [["↑", "X"], "tourner"], [["Z", "W"], "tourner à l'envers"], [["↓"], "descendre vite"],
            [["Espace"], "lâcher d'un coup"], [["C", "Maj"], "réserve"], [["P", "Échap"], "pause"], [["M"], "son"],
        ]);
    }

    creerPaveTactile() {
        const { k, H } = this;
        this.input.addPointer(2);
        const bouton = (x, y, texte, appui, relache = null, r = 34) => {
            const g = this.add.graphics();
            g.fillStyle(0x0c1a30, 0.75);
            g.fillCircle(0, 0, r * k);
            g.lineStyle(2.5 * k, 0xc9a24a, 1);
            g.strokeCircle(0, 0, r * k);
            const t = this.add.text(0, 0, texte, this.style(texte.length > 2 ? 15 : 26)).setOrigin(0.5);
            const c = this.add.container(x * k, H - y * k, [g, t]).setDepth(50).setSize(r * 2 * k, r * 2 * k)
                .setInteractive(new Phaser.Geom.Circle(r * k, r * k, r * k), Phaser.Geom.Circle.Contains);
            c.on("pointerdown", (p, lx, ly, e) => {
                e.stopPropagation();
                c.setScale(0.92);
                if (!this.enPause && !this.panneau && this.etat === "jeu") appui();
            });
            const fin = () => {
                c.setScale(1);
                if (relache) relache();
            };
            c.on("pointerup", fin);
            c.on("pointerout", fin);
        };
        bouton(60, 230, "↻", () => this.tourner(1));
        bouton(205, 230, "Réserve", () => this.garder());
        bouton(132, 150, "▼▼", () => this.chuteDirecte());
        bouton(48, 80, "◀", () => this.debutDeplacement(-1), () => { this.tenu.gauche = false; });
        bouton(216, 80, "▶", () => this.debutDeplacement(1), () => { this.tenu.droite = false; });
        bouton(132, 46, "▼", () => { this.tenu.bas = true; }, () => { this.tenu.bas = false; });
    }

    toucheEnfoncee(e) {
        if (this.toucheInterface(e)) return;
        if (this.etat !== "jeu" || !this.piece) {
            if (["ArrowDown", "KeyS"].includes(e.code)) this.tenu.bas = true;
            return;
        }
        switch (e.code) {
            case "ArrowLeft": case "KeyA":
                if (!e.repeat) this.debutDeplacement(-1);
                break;
            case "ArrowRight": case "KeyD":
                if (!e.repeat) this.debutDeplacement(1);
                break;
            case "ArrowDown": case "KeyS":
                this.tenu.bas = true;
                break;
            case "ArrowUp": case "KeyX":
                if (!e.repeat) this.tourner(1);
                break;
            case "KeyZ": case "KeyW": case "ControlLeft": case "ControlRight":
                if (!e.repeat) this.tourner(-1);
                break;
            case "Space":
                if (!e.repeat) this.chuteDirecte();
                break;
            case "KeyC": case "ShiftLeft": case "ShiftRight":
                if (!e.repeat) this.garder();
                break;
            default:
                break;
        }
    }

    toucheRelachee(e) {
        switch (e.code) {
            case "ArrowLeft": case "KeyA":
                this.tenu.gauche = false;
                break;
            case "ArrowRight": case "KeyD":
                this.tenu.droite = false;
                break;
            case "ArrowDown": case "KeyS":
                this.tenu.bas = false;
                break;
            default:
                break;
        }
    }

    debutDeplacement(dir) {
        this.tenu[dir < 0 ? "gauche" : "droite"] = true;
        this.dasDir = dir;
        this.dasTemps = 0;
        this.arrTemps = 0;
        this.deplacer(dir);
    }

    majDas(delta) {
        if (!this.dasDir) return;
        const tenu = this.dasDir < 0 ? this.tenu.gauche : this.tenu.droite;
        if (!tenu) {
            const autre = this.dasDir < 0 ? this.tenu.droite : this.tenu.gauche;
            this.dasDir = autre ? -this.dasDir : 0;
            this.dasTemps = 0;
            this.arrTemps = 0;
            return;
        }
        this.dasTemps += delta;
        if (this.dasTemps < DELAI_DAS) return;
        this.arrTemps += delta;
        while (this.arrTemps >= DELAI_ARR) {
            this.arrTemps -= DELAI_ARR;
            if (!this.deplacer(this.dasDir, true)) {
                this.arrTemps = 0;
                break;
            }
        }
    }

    remplirFile() {
        while (this.file.length < 4) this.file.push(this.sac.suivant());
    }

    cellules(p = this.piece, dx = 0, dy = 0, rot = p.rot) {
        return cellulesPiece(p.type, rot).map((c) => ({ x: c.x + p.x + dx, y: c.y + p.y + dy }));
    }

    libre(cellules) {
        return cellules.every((c) => c.x >= 0 && c.x < COLONNES && c.y < RANGEES && (c.y < 0 || !this.grille[c.y][c.x]));
    }

    distanceChute() {
        let n = 0;
        while (this.libre(this.cellules(this.piece, 0, n + 1))) n += 1;
        return n;
    }

    apparaitre(type = null) {
        if (!type) {
            type = this.file.shift();
            this.remplirFile();
            this.glisserFile();
        }
        const p = { type, rot: 0, x: 3, y: 0 };
        this.piece = p;
        if (!this.libre(this.cellules())) {
            this.rendrePiece();
            this.perdre();
            return;
        }
        if (this.libre(this.cellules(p, 0, 1))) p.y += 1;
        this.plusBas = p.y;
        this.resets = 0;
        this.poseTemps = 0;
        this.chuteAcc = 0;
        this.derniereRotation = false;
        this.auSol = !this.libre(this.cellules(p, 0, 1));
        this.rendrePiece();
        this.rendreCotes();
    }

    apresMouvement() {
        if (this.auSol && this.resets < MAX_RESETS) {
            this.poseTemps = 0;
            this.resets += 1;
        }
        this.auSol = !this.libre(this.cellules(this.piece, 0, 1));
        this.rendrePiece();
    }

    deplacer(dir, auto = false) {
        if (!this.piece || this.etat !== "jeu") return false;
        if (!this.libre(this.cellules(this.piece, dir, 0))) return false;
        this.piece.x += dir;
        this.derniereRotation = false;
        if (!auto || Math.random() < 0.5) this.sons.deplacer();
        this.apresMouvement();
        return true;
    }

    tourner(sens) {
        const p = this.piece;
        if (!p || this.etat !== "jeu") return false;
        if (p.type === "O") {
            this.sons.deplacer();
            return false;
        }
        const vers = (p.rot + sens + 4) % 4;
        const essais = (p.type === "I" ? DECALAGES_I : DECALAGES)[`${p.rot}${vers}`];
        for (const [kx, ky] of essais) {
            if (this.libre(this.cellules(p, kx, -ky, vers))) {
                p.x += kx;
                p.y -= ky;
                p.rot = vers;
                this.derniereRotation = true;
                if (this.aff) this.aff.angle = Phaser.Math.Clamp(this.aff.angle - sens * 90, -180, 180);
                this.sons.tourner();
                if (p.y > this.plusBas) {
                    this.plusBas = p.y;
                    this.resets = 0;
                }
                this.apresMouvement();
                return true;
            }
        }
        return false;
    }

    garder() {
        if (!this.piece || this.reserveUtilisee || this.etat !== "jeu") return;
        const type = this.piece.type;
        const sortie = this.reserve;
        this.reserve = type;
        this.reserveUtilisee = true;
        this.piece = null;
        this.sons.reserve();
        const { k } = this;
        this.imgReserve.setScale(0.2).setAngle(-90);
        this.tweens.add({ targets: this.imgReserve, scale: 1, angle: 0, duration: 260, ease: "Back.easeOut" });
        const lueur = this.add.image(this.zoneReserve.x, this.zoneReserve.y, "lueur").setScale(2.2 * k)
            .setTint(couleurHex(PAPIERS[type].clair)).setBlendMode(Phaser.BlendModes.ADD).setDepth(8.6);
        this.tweens.add({ targets: lueur, alpha: 0, scale: 3 * k, duration: 420, onComplete: () => lueur.destroy() });
        this.apparaitre(sortie);
        this.rendreCotes();
    }

    chuteDirecte() {
        if (!this.piece || this.etat !== "jeu") return;
        const n = this.distanceChute();
        const avant = this.cellules();
        this.piece.y += n;
        if (n > 0) this.derniereRotation = false;
        this.score += 2 * n;
        this.trainee(avant, n, this.piece.type);
        this.sons.chute();
        this.cameras.main.shake(90, 0.003);
        this.verrouiller(true);
    }

    estToupie() {
        const p = this.piece;
        if (p.type !== "T" || !this.derniereRotation) return false;
        let n = 0;
        [[0, 0], [2, 0], [0, 2], [2, 2]].forEach(([dx, dy]) => {
            const x = p.x + dx, y = p.y + dy;
            if (x < 0 || x >= COLONNES || y >= RANGEES || (y >= 0 && this.grille[y][x])) n += 1;
        });
        return n >= 3;
    }

    verrouiller(dur = false) {
        const p = this.piece;
        const cellules = this.cellules();
        if (cellules.every((c) => c.y < CACHEES)) {
            this.perdre();
            return;
        }
        const toupie = this.estToupie();
        this.idPiece += 1;
        const noeud = indexNoeud(p.type);
        cellules.forEach((c, i) => {
            if (c.y >= 0) this.grille[c.y][c.x] = { type: p.type, id: this.idPiece, noeud: i === noeud };
        });
        this.piece = null;
        this.reserveUtilisee = false;
        this.cacherPiece();
        if (!dur) this.sons.poser();
        this.rendreGrille();
        this.flashPose(cellules, p.type);
        const pleines = [];
        for (let y = 0; y < RANGEES; y++) if (this.grille[y].every(Boolean)) pleines.push(y);
        if (!pleines.length) this.ecraser(cellules, dur);
        this.compter(pleines.length, toupie, cellules);
        if (pleines.length) this.nettoyer(pleines);
        else this.apresPose();
    }

    compter(n, toupie, cellules) {
        const { k } = this;
        const niv = this.niveau;
        let points = 0, nom = "", difficile = false;
        if (toupie) {
            points = SCORES_TOUPIE[n] * niv;
            nom = NOMS_TOUPIE[n];
            difficile = n > 0;
        } else if (n) {
            points = SCORES_LIGNES[n] * niv;
            nom = NOMS_LIGNES[n];
            difficile = n === 4;
        }
        let enchaine = false;
        if (n) {
            if (difficile && this.b2b) {
                points = Math.floor(points * 1.5);
                enchaine = true;
            }
            this.b2b = difficile;
            this.combo += 1;
            if (this.combo > 0) points += 50 * this.combo * niv;
        } else {
            this.combo = -1;
        }
        this.score += points;
        if (!nom) return;
        const xs = cellules.map((c) => this.cx(c.x));
        const ys = cellules.map((c) => this.cy(c.y));
        const mx = Phaser.Math.Clamp((Math.min(...xs) + Math.max(...xs)) / 2, this.plateauX + 90 * k, this.plateauX + COLONNES * this.s - 90 * k);
        const my = Math.max(this.plateauY + 60 * k, Math.min(...ys) - 20 * k);
        const couleur = toupie ? "#c78bff" : n === 4 ? "#ffd166" : "#f6efe0";
        this.annonce(mx, my, nom, couleur, n === 4 || toupie ? 30 : 24);
        this.time.delayedCall(140, () => this.annonce(mx, my + 34 * k, `+${formaterNombre(points)}`, "#5ee08a", 20));
        if (enchaine) this.time.delayedCall(260, () => this.annonce(mx, my + 64 * k, "Enchaînement ×1,5", "#7cc4ef", 18));
        if (this.combo > 0) this.time.delayedCall(380, () => this.annonce(mx, my + 92 * k, `Combo ×${this.combo}`, "#ff9a7a", 20));
        if (toupie) {
            this.pingouin.joie();
            this.bavarder(auHasard(PHRASES_CLASSIQUE.toupie));
            this.eclat(mx, my, [0xc78bff, 0xffffff, 0xf4c95d], 30, 1.1, "etincelle");
        } else if (n === 4) {
            this.pingouin.joie(2000);
            this.bavarder(auHasard(PHRASES_CLASSIQUE.quatre), 2800);
        } else if (this.combo >= 2) {
            this.pingouin.content();
            this.bavarder(auHasard(PHRASES_CLASSIQUE.combo));
        } else if (n) {
            this.pingouin.content();
            if (Math.random() < 0.35) this.bavarder(auHasard(PHRASES_CLASSIQUE.ligne), 1600);
        }
    }

    nettoyer(rangees) {
        const { k, s } = this;
        this.etat = "nettoyage";
        const n = rangees.length;
        this.sons[n === 4 ? "hottePleine" : "ligne"](n, this.combo);
        rangees.forEach((y) => {
            const ry = this.cy(y);
            const flash = this.add.rectangle(this.plateauX, ry, COLONNES * s, s, 0xffffff, 0).setOrigin(0, 0.5)
                .setDepth(14).setBlendMode(Phaser.BlendModes.ADD);
            this.tweens.add({ targets: flash, alpha: { from: 0.95, to: 0 }, duration: 320, onComplete: () => flash.destroy() });
            const ruban = this.add.rectangle(this.plateauX, ry, COLONNES * s, s * 0.32, 0xf4c95d).setOrigin(0, 0.5)
                .setDepth(15).setScale(0, 1);
            this.tweens.add({
                targets: ruban, scaleX: 1, duration: 170, ease: "Quad.easeOut",
                onComplete: () => this.tweens.add({ targets: ruban, alpha: 0, scaleY: 3, duration: 160, onComplete: () => ruban.destroy() }),
            });
            const teintes = new Set();
            for (let x = 0; x < COLONNES; x++) {
                const c = this.grille[y][x];
                if (c) teintes.add(couleurHex(PAPIERS[c.type].papier));
                const img = this.cases[y][x];
                const nd = this.noeuds[y][x];
                this.tweens.add({
                    targets: [img, nd], scale: 0, angle: Phaser.Math.Between(-60, 60), duration: 170, delay: 90 + x * 12, ease: "Back.easeIn",
                });
            }
            this.eclat(this.plateauX + (COLONNES * s) / 2, ry, [...teintes, 0xffffff, 0xf4c95d], 14 + n * 4, 1.2);
        });
        if (n === 4) {
            this.cameras.main.flash(260, 255, 236, 190);
            this.cameras.main.shake(260, 0.006);
            this.banniere("Hotte pleine !", "4 rangées d'un coup", "#ffd166");
            this.traineau();
            const { W, H } = this;
            [0.3, 0.5, 0.7].forEach((f, i) => this.time.delayedCall(i * 120, () => this.eclat(W * f, H * 0.35, COULEURS_AMPOULES, 26, 1.4)));
        } else if (n >= 2) {
            this.cameras.main.shake(120, 0.0025);
        }
        this.time.delayedCall(n === 4 ? 430 : 330, () => this.retirerLignes(rangees));
    }

    retirerLignes(rangees) {
        const { s } = this;
        rangees.forEach((y) => {
            for (let x = 0; x < COLONNES; x++) {
                this.tweens.killTweensOf(this.cases[y][x]);
                this.tweens.killTweensOf(this.noeuds[y][x]);
            }
        });
        const nouvelle = Array.from({ length: RANGEES }, () => Array(COLONNES).fill(null));
        const chute = Array(RANGEES).fill(0);
        let dest = RANGEES - 1;
        for (let y = RANGEES - 1; y >= 0; y--) {
            if (rangees.includes(y)) continue;
            nouvelle[dest] = this.grille[y];
            chute[dest] = dest - y;
            dest -= 1;
        }
        this.grille = nouvelle;
        this.rendreGrille();
        for (let y = CACHEES; y < RANGEES; y++) {
            if (!chute[y]) continue;
            for (let x = 0; x < COLONNES; x++) {
                const img = this.cases[y][x], nd = this.noeuds[y][x];
                if (!img.visible) continue;
                const cible = this.cy(y);
                img.y = cible - chute[y] * s;
                nd.y = img.y;
                this.tweens.add({ targets: [img, nd], y: cible, duration: 90 + chute[y] * 25, ease: "Quad.easeIn" });
            }
        }
        const n = rangees.length;
        this.lignes += n;
        if (this.grille.every((r) => r.every((c) => !c))) {
            const bonus = 2000 * this.niveau;
            this.score += bonus;
            this.banniere("Atelier tout propre !", `+${formaterNombre(bonus)}`, "#7cc4ef");
            this.bavarder(auHasard(PHRASES_CLASSIQUE.propre));
            this.pingouin.joie(2000);
        }
        const niveau = this.reglages.niveauDepart + Math.floor(this.lignes / 10);
        if (niveau > this.niveau) this.monterNiveau(niveau);
        this.rendreCotes();
        if (this.objectif && this.lignes >= this.objectif) {
            this.gagner();
            return;
        }
        this.etat = "jeu";
        this.apresPose();
    }

    monterNiveau(niveau) {
        const ancien = decorPourNiveau(this.niveau);
        this.niveau = niveau;
        const decor = decorPourNiveau(niveau);
        this.time.delayedCall(250, () => {
            this.sons.niveau();
            this.banniere(`Niveau ${niveau}`, "Les cadeaux tombent plus vite !", "#5ee08a");
        });
        this.pingouin.joie(1600);
        this.reglerNeige(1 + (niveau - 1) * 0.12);
        if (decor.nom !== ancien.nom) {
            this.changerDecor(decor.nom);
            this.texteLieu.setText(decor.titre);
            this.time.delayedCall(900, () => this.bavarder(decor.phrase, 3200));
            this.traineau();
        } else if (this.decorActuel === "aurore") {
            this.aurores.forEach((a) => this.tweens.add({ targets: a, alpha: 1, duration: 300, yoyo: true }));
        }
    }

    apresPose() {
        this.majDanger();
        if (this.charbonEnAttente) {
            this.charbonEnAttente = false;
            this.ajouterCharbon();
            if (this.etat !== "jeu") return;
        }
        this.apparaitre();
    }

    majDanger() {
        let haut = RANGEES;
        for (let y = 0; y < RANGEES; y++) {
            if (this.grille[y].some(Boolean)) {
                haut = y;
                break;
            }
        }
        const danger = haut < CACHEES + 5;
        if (danger === this.danger) return;
        this.danger = danger;
        this.tweens.killTweensOf(this.cadreDanger);
        this.pingouin.inquiet(danger);
        if (danger) {
            this.sons.danger();
            this.bavarder(auHasard(PHRASES_CLASSIQUE.danger));
            this.tweens.add({ targets: this.cadreDanger, alpha: { from: 0.25, to: 1 }, duration: 420, yoyo: true, repeat: -1 });
        } else {
            this.tweens.add({ targets: this.cadreDanger, alpha: 0, duration: 300 });
        }
    }

    ajouterCharbon() {
        const { k, s } = this;
        const debordement = this.grille[0].some(Boolean);
        const trou = Phaser.Math.Between(0, COLONNES - 1);
        this.grille.shift();
        this.grille.push(Array.from({ length: COLONNES }, (_, x) => {
            if (x === trou) return null;
            this.idCharbon += 1;
            return { type: "X", id: `x${this.idCharbon}`, noeud: false };
        }));
        this.sons.charbon();
        this.cameras.main.shake(160, 0.004);
        this.rendreGrille();
        for (let y = CACHEES; y < RANGEES; y++) {
            for (let x = 0; x < COLONNES; x++) {
                const img = this.cases[y][x], nd = this.noeuds[y][x];
                if (!img.visible) continue;
                img.y = this.cy(y) + s;
                nd.y = img.y;
                this.tweens.add({ targets: [img, nd], y: this.cy(y), duration: 180, ease: "Quad.easeOut" });
            }
        }
        const fumee = this.add.particles(this.plateauX + (COLONNES * s) / 2, this.plateauY + VISIBLES * s, "flocon", {
            x: { min: -COLONNES * s / 2, max: COLONNES * s / 2 },
            speedY: { min: -60 * k, max: -20 * k }, speedX: { min: -20 * k, max: 20 * k },
            lifespan: 900, scale: { start: 0.8 * k, end: 1.6 * k }, alpha: { start: 0.5, end: 0 },
            tint: [0x3b3b46, 0x5d5d6a], emitting: false,
        }).setDepth(14);
        fumee.explode(24);
        this.time.delayedCall(1000, () => fumee.destroy());
        this.pingouin.oups();
        if (Math.random() < 0.6) this.bavarder(auHasard(PHRASES_CLASSIQUE.charbon));
        if (this.piece) {
            if (!this.libre(this.cellules())) this.piece.y -= 1;
            if (!this.libre(this.cellules())) {
                this.perdre();
                return;
            }
            this.auSol = !this.libre(this.cellules(this.piece, 0, 1));
            this.rendrePiece();
        }
        if (debordement) this.perdre();
        else this.majDanger();
    }

    intervalle() {
        const n = Math.min(this.niveau, 20);
        const base = Math.pow(0.8 - (n - 1) * 0.007, n - 1) * 1000;
        return Math.max(this.reglages.vitesseMin, base * this.reglages.vitesse);
    }

    update(t, delta) {
        if (this.enPause) return;
        this.majJeu(delta);
        this.animerPiece(delta);
    }

    majJeu(delta) {
        if (this.etat !== "jeu" && this.etat !== "nettoyage") return;
        this.temps += delta;
        this.texteTemps.setText(formaterTemps(this.temps));
        if (this.reglages.charbon) this.majCharbon(delta);
        if (this.etat !== "jeu" || !this.piece) return;
        this.majDas(delta);
        if (!this.piece) return;
        const intervalle = this.intervalle();
        const rapide = this.tenu.bas;
        const effectif = rapide ? Math.max(16, Math.min(intervalle / 20, 50)) : intervalle;
        this.effectif = effectif;
        this.chuteAcc += delta;
        let bouge = false;
        while (this.chuteAcc >= effectif) {
            this.chuteAcc -= effectif;
            if (this.libre(this.cellules(this.piece, 0, 1))) {
                this.piece.y += 1;
                this.derniereRotation = false;
                bouge = true;
                if (rapide) this.score += 1;
                if (this.piece.y > this.plusBas) {
                    this.plusBas = this.piece.y;
                    this.resets = 0;
                    this.poseTemps = 0;
                }
            } else {
                this.chuteAcc = 0;
                break;
            }
        }
        if (bouge) {
            this.auSol = !this.libre(this.cellules(this.piece, 0, 1));
            this.rendrePiece();
            if (rapide) this.rendreCotes();
        }
        if (this.auSol) {
            this.poseTemps += delta;
            if (this.poseTemps >= DELAI_POSE) this.verrouiller();
        }
    }

    majCharbon(delta) {
        if (this.etat !== "jeu") return;
        this.prochainCharbon -= delta;
        this.texteCharbon.setText(`${Math.max(0, Math.ceil(this.prochainCharbon / 1000))} s`);
        if (!this.alerteCharbon && this.prochainCharbon <= 2500) {
            this.alerteCharbon = true;
            this.sons.danger();
            this.tweens.add({ targets: this.texteCharbon, scale: { from: 1, to: 1.25 }, duration: 200, yoyo: true, repeat: 4 });
            const { s } = this;
            const alerte = this.add.rectangle(this.plateauX, this.plateauY + VISIBLES * s, COLONNES * s, s * 1.5, 0xff5a3a, 0.35)
                .setOrigin(0, 1).setDepth(14).setBlendMode(Phaser.BlendModes.ADD);
            this.tweens.add({ targets: alerte, alpha: { from: 0.4, to: 0 }, duration: 400, yoyo: true, repeat: 2, onComplete: () => alerte.destroy() });
        }
        if (this.prochainCharbon <= 0) {
            this.prochainCharbon = this.reglages.charbon;
            this.alerteCharbon = false;
            this.charbonEnAttente = true;
            if (this.piece && !this.auSol) {
                this.charbonEnAttente = false;
                this.ajouterCharbon();
            }
        }
    }

    rendreGrille() {
        const { s } = this;
        const meme = (y, x, id) => y >= 0 && y < RANGEES && x >= 0 && x < COLONNES && this.grille[y][x] && this.grille[y][x].id === id;
        for (let y = CACHEES; y < RANGEES; y++) {
            for (let x = 0; x < COLONNES; x++) {
                const c = this.grille[y][x];
                const img = this.cases[y][x], nd = this.noeuds[y][x];
                img.setScale(1).setAngle(0).setAlpha(1).setPosition(this.cx(x), this.cy(y));
                nd.setScale(1).setAngle(0).setAlpha(1).setPosition(this.cx(x), this.cy(y));
                if (this.gris) {
                    img.setTint(0x5b6270);
                    nd.setTint(0x5b6270);
                } else {
                    img.clearTint();
                    nd.clearTint();
                }
                if (!c) {
                    img.setVisible(false);
                    nd.setVisible(false);
                    continue;
                }
                const m = (meme(y - 1, x, c.id) ? 1 : 0) | (meme(y, x + 1, c.id) ? 2 : 0) | (meme(y + 1, x, c.id) ? 4 : 0) | (meme(y, x - 1, c.id) ? 8 : 0);
                img.setTexture(`case-${c.type}-${m}-${s}`).setVisible(true);
                if (c.noeud && PAPIERS[c.type].ruban) nd.setTexture(`noeud-${c.type}-${s}`).setVisible(true);
                else nd.setVisible(false);
            }
        }
    }

    cacherPiece() {
        this.conteneurPiece.setVisible(false);
        this.imgFantome.forEach((i) => i.setVisible(false));
        this.aff = null;
        this.cible = null;
    }

    rendrePiece() {
        const p = this.piece;
        if (!p) {
            this.cacherPiece();
            return;
        }
        const { s } = this;
        const rel = cellulesPiece(p.type, p.rot);
        const cellules = this.cellules();
        const chute = this.etat === "jeu" ? this.distanceChute() : 0;
        const teinte = couleurHex(PAPIERS[p.type].clair);
        const centre = (TAILLE_BOITE[p.type] - 1) / 2;
        cellules.forEach((c, i) => {
            const m = masqueDans(rel, rel[i].x, rel[i].y);
            this.imgPiece[i].setTexture(`case-${p.type}-${m}-${s}`).setPosition((rel[i].x - centre) * s, (rel[i].y - centre) * s);
            const fy = c.y + chute;
            this.imgFantome[i].setTexture(`fantome-${m}-${s}`).setTint(teinte).setPosition(this.cx(c.x), this.cy(fy))
                .setVisible(chute > 0 && fy >= CACHEES);
        });
        const ni = indexNoeud(p.type);
        this.imgNoeud.setTexture(`noeud-${p.type}-${s}`).setPosition((rel[ni].x - centre) * s, (rel[ni].y - centre) * s);
        this.cible = { x: this.cx(p.x + centre), y: this.cy(p.y + centre) };
        if (!this.aff || this.aff.piece !== p) {
            this.aff = { piece: p, x: this.cible.x, y: this.cible.y - s * 0.9, angle: 0, echelle: 0.5 };
            this.tweens.add({ targets: this.aff, echelle: 1, duration: 260, ease: "Back.easeOut" });
        }
        this.conteneurPiece.setVisible(true);
        this.animerPiece(0);
        const mx = cellules.reduce((a, c) => a + this.cx(c.x), 0) / 4;
        const my = cellules.reduce((a, c) => a + this.cy(c.y), 0) / 4;
        this.pingouin.regarderPoint(mx, my);
    }

    animerPiece(delta) {
        const a = this.aff, c = this.cible;
        if (!this.piece || !a || !c) return;
        const f = 1 - Math.exp(-delta / 34);
        const fv = 1 - Math.exp(-delta / 22);
        const fa = 1 - Math.exp(-delta / 48);
        const glisse = this.etat === "jeu" && !this.auSol && this.effectif ? Phaser.Math.Clamp(this.chuteAcc / this.effectif, 0, 1) * this.s : 0;
        const ty = c.y + glisse;
        a.x += (c.x - a.x) * f;
        a.y += (ty - a.y) * fv;
        a.angle -= a.angle * fa;
        if (Math.abs(a.angle) < 0.2) a.angle = 0;
        if (Math.abs(c.x - a.x) < 0.2) a.x = c.x;
        if (Math.abs(ty - a.y) < 0.2) a.y = ty;
        const penche = Phaser.Math.Clamp(((c.x - a.x) / this.s) * 10, -8, 8);
        this.conteneurPiece.setPosition(a.x, a.y).setAngle(a.angle + penche).setScale(a.echelle);
        if (this.traineeCadeau && delta > 0 && this.etat === "jeu" && !this.auSol) {
            const img = this.imgPiece[Phaser.Math.Between(0, 3)];
            const x = a.x + img.x * a.echelle, y = a.y + (img.y - this.s / 2) * a.echelle;
            if (y > this.plateauY) emettreTrainee(this.traineeCadeau, x - this.s * 0.45, x + this.s * 0.45, y, delta, 1.4);
        }
    }

    glisserFile() {
        const { k } = this;
        this.imgsSuivantes.forEach((img, i) => {
            this.tweens.killTweensOf(img);
            img.y = this.ySuivantes[i] + 30 * k;
            img.setAlpha(0).setScale(0.85);
            this.tweens.add({ targets: img, y: this.ySuivantes[i], alpha: 1, scale: 1, duration: 280, delay: i * 60, ease: "Back.easeOut" });
        });
    }

    ecraser(cellules, dur) {
        const { s } = this;
        const visibles = cellules.filter((c) => c.y >= CACHEES);
        if (!visibles.length) return;
        const xs = visibles.map((c) => this.cx(c.x));
        const xc = (Math.min(...xs) + Math.max(...xs)) / 2;
        const bas = Math.max(...visibles.map((c) => this.cy(c.y))) + s / 2;
        const sx = dur ? 1.12 : 1.07, sy = dur ? 0.78 : 0.86;
        visibles.forEach((c) => {
            const x = this.cx(c.x), y = this.cy(c.y);
            [this.cases[c.y][c.x], this.noeuds[c.y][c.x]].forEach((o) => {
                o.setPosition(xc + (x - xc) * sx, bas - (bas - y) * sy).setScale(sx, sy);
                this.tweens.add({ targets: o, x, y, scaleX: 1, scaleY: 1, duration: dur ? 320 : 240, ease: "Back.easeOut" });
            });
        });
    }

    sauter(texte) {
        this.tweens.killTweensOf(texte);
        texte.setScale(1);
        this.tweens.add({ targets: texte, scale: { from: 1.35, to: 1 }, duration: 320, ease: "Back.easeOut" });
    }

    rendreCotes() {
        const { sPetit, sMini } = this;
        const compteur = this.compteurScore || (this.compteurScore = { v: this.score, cible: this.score });
        if (compteur.cible !== this.score) {
            const ecart = this.score - compteur.v;
            compteur.cible = this.score;
            this.tweens.killTweensOf(compteur);
            if (ecart >= 40) {
                this.tweens.add({
                    targets: compteur, v: this.score, duration: 650, ease: "Quad.easeOut",
                    onUpdate: () => this.texteScore.setText(formaterNombre(Math.round(compteur.v))),
                });
                this.sauter(this.texteScore);
            } else {
                compteur.v = this.score;
            }
        }
        if (!this.tweens.isTweening(compteur)) this.texteScore.setText(formaterNombre(this.score));
        const niveau = String(this.niveau);
        if (this.texteNiveau.text && this.texteNiveau.text !== niveau) this.sauter(this.texteNiveau);
        this.texteNiveau.setText(niveau);
        const lignes = this.objectif ? `${this.lignes} / ${this.objectif}` : String(this.lignes);
        if (this.texteLignes.text && this.texteLignes.text !== lignes) this.sauter(this.texteLignes);
        this.texteLignes.setText(lignes);
        if (this.reserve) {
            const t = texturePiece(this, this.reserve, sPetit);
            this.imgReserve.setTexture(t.cle).setVisible(true).setAlpha(this.reserveUtilisee ? 0.4 : 1);
        } else {
            this.imgReserve.setVisible(false);
        }
        this.imgsSuivantes.forEach((img, i) => {
            const type = this.file[i];
            const t = texturePiece(this, type, i === 0 ? sPetit : sMini);
            img.setTexture(t.cle).setVisible(true);
        });
    }

    flashPose(cellules, type) {
        const { s } = this;
        const rel = cellulesPiece(type, 0);
        cellules.forEach((c, i) => {
            if (c.y < CACHEES) return;
            const f = this.add.image(this.cx(c.x), this.cy(c.y), `case-${type}-0-${s}`).setTintFill(0xffffff).setAlpha(0.65).setDepth(13);
            this.tweens.add({ targets: f, alpha: 0, duration: 180, onComplete: () => f.destroy() });
        });
        return rel;
    }

    trainee(avant, n, type) {
        if (n <= 0) return;
        const { k, s } = this;
        const colonnes = {};
        avant.forEach((c) => {
            const col = colonnes[c.x] || (colonnes[c.x] = { haut: c.y, bas: c.y });
            col.haut = Math.min(col.haut, c.y);
            col.bas = Math.max(col.bas, c.y);
        });
        const teinte = couleurHex(PAPIERS[type].clair);
        let gauche = Infinity, droite = -Infinity, sol = 0;
        Object.entries(colonnes).forEach(([x, col]) => {
            const haut = Math.max(this.plateauY, this.cy(col.haut) - s / 2);
            const bas = this.cy(col.bas + n) + s / 2;
            gauche = Math.min(gauche, this.cx(+x) - s / 2);
            droite = Math.max(droite, this.cx(+x) + s / 2);
            sol = Math.max(sol, bas);
            if (bas - haut <= s) return;
            const r = this.add.image(this.cx(+x), (haut + bas) / 2, "lueur").setDisplaySize(s * 0.9, bas - haut)
                .setTint(teinte).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.75).setDepth(9);
            this.tweens.add({ targets: r, alpha: 0, scaleX: 0, duration: 280, onComplete: () => r.destroy() });
        });
        const neige = this.add.particles(0, 0, "flocon", {
            x: { min: gauche, max: droite }, y: sol,
            speedX: { min: -90 * k, max: 90 * k }, speedY: { min: -110 * k, max: -30 * k },
            gravityY: 260 * k, lifespan: 520, scale: { start: 0.55 * k, end: 0 }, alpha: { start: 0.95, end: 0 },
            emitting: false,
        }).setDepth(15);
        neige.explode(16);
        this.time.delayedCall(700, () => neige.destroy());
        if (this.traineeCadeau) {
            for (let i = 0; i < 18; i++) {
                this.traineeCadeau.emitParticleAt(Phaser.Math.FloatBetween(gauche, droite), Phaser.Math.FloatBetween(Math.max(this.plateauY, sol - (n + 2) * s), sol - s));
            }
        }
    }

    perdre() {
        if (this.etat === "fini") return;
        this.etat = "fini";
        this.imgFantome.forEach((i) => i.setVisible(false));
        this.tweens.killTweensOf(this.cadreDanger);
        this.cadreDanger.setAlpha(0);
        this.sons.perdu();
        this.pingouin.triste();
        this.bavarder(auHasard(PHRASES_CLASSIQUE.perdu), 3200);
        this.cameras.main.shake(300, 0.006);
        for (let i = 0; i < VISIBLES; i++) {
            const y = RANGEES - 1 - i;
            this.time.delayedCall(i * 45, () => {
                for (let x = 0; x < COLONNES; x++) {
                    this.cases[y][x].setTint(0x5b6270);
                    this.noeuds[y][x].setTint(0x5b6270);
                }
                [...this.imgPiece, this.imgNoeud].forEach((img) => {
                    if (Math.abs(this.conteneurPiece.y + img.y - this.cy(y)) < this.s / 2) img.setTint(0x5b6270);
                });
            });
        }
        this.gris = true;
        this.time.delayedCall(VISIBLES * 45 + 900, () => this.finPartie(false));
    }

    gagner() {
        if (this.etat === "fini") return;
        this.etat = "fini";
        this.cacherPiece();
        this.sons.victoire();
        this.pingouin.joie(4000);
        this.bavarder("Toutes les rangées sont dans la hotte ! Merci !", 3200);
        this.banniere("Bravo !", `${this.objectif} rangées dans la hotte`, "#ffd166");
        this.traineau();
        const { W, H } = this;
        for (let i = 0; i < 6; i++) {
            this.time.delayedCall(i * 220, () => this.eclat(W * (0.2 + Math.random() * 0.6), H * (0.2 + Math.random() * 0.4), COULEURS_AMPOULES, 30, 1.5));
        }
        this.time.delayedCall(2200, () => this.finPartie(true));
    }

    finPartie(gagne) {
        this.resultat = {
            mode: "classique", difficulte: this.difficulte, score: this.score, lignes: this.lignes,
            niveau: this.niveau, temps: Math.round(this.temps), gagne,
        };
        const entree = { score: this.score, lignes: this.lignes, niveau: this.niveau, temps: Math.round(this.temps), date: Date.now() };
        if (this.score <= 0) {
            this.afficherFin(-1, gagne);
            return;
        }
        this.demanderNom("classique", this.difficulte, entree, (rang) => this.afficherFin(rang, gagne));
    }

    afficherFin(rang, gagne) {
        const { W, k } = this;
        const p = this.ouvrirPanneau(470, 390);
        const quitter = this.retour ? () => this.revenir(this.resultat) : () => this.allerMenu();
        p.principal = () => this.recommencer();
        p.echap = quitter;
        p.ajouter(this.add.text(W / 2, p.y + 40 * k, gagne ? "Bravo !" : "Fin de la partie", this.titre(36)).setOrigin(0.5));
        p.ajouter(this.add.text(W / 2, p.y + 92 * k, formaterNombre(this.score), this.titre(46, "#ffffff")).setOrigin(0.5));
        p.ajouter(this.add.text(W / 2, p.y + 128 * k, "points", this.style(15, "#cfe6f5")).setOrigin(0.5));
        const infos = [["Lignes", String(this.lignes)], ["Niveau", String(this.niveau)], ["Temps", formaterTemps(this.temps)]];
        infos.forEach(([titre, valeur], i) => {
            const x = W / 2 + (i - 1) * 130 * k;
            p.ajouter(this.add.text(x, p.y + 168 * k, titre, this.style(15, "#9fc6ea", { fontStyle: "500" })).setOrigin(0.5));
            p.ajouter(this.add.text(x, p.y + 196 * k, valeur, this.style(23, "#ffffff", { fontStyle: "700" })).setOrigin(0.5));
        });
        if (rang >= 0) {
            const place = rang === 0 ? "1er" : `${rang + 1}e`;
            p.ajouter(this.add.text(W / 2, p.y + 238 * k, `Tu es ${place} du classement ${DIFFICULTES[this.difficulte].nom.toLowerCase()} !`, this.style(17, "#5ee08a")).setOrigin(0.5));
        }
        p.ajouter(this.creerBouton(W / 2 - 150 * k, p.y + p.h - 44 * k, "Rejouer", () => this.recommencer(), { largeur: 140, principal: true }));
        p.ajouter(this.creerBouton(W / 2, p.y + p.h - 44 * k, "Classement", () => {
            p.fermer();
            this.montrerClassement("classique", this.difficulte, rang, { ensuite: () => this.afficherFin(rang, gagne) });
        }, { largeur: 140 }));
        p.ajouter(this.creerBouton(W / 2 + 150 * k, p.y + p.h - 44 * k, this.retour ? "Remonter" : "Menu", quitter, { largeur: 140 }));
    }
}
