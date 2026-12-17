"use strict";

const DUREE_VICTOIRE = 3000;

const INTRO_TOUR = [
    "Coucou, c'est Glaçon ! Ce soir, on livre par les cheminées… alors on construit une tour de cadeaux !",
    "Empile les cadeaux sur la cheminée jusqu'à la ligne dorée. Si la tour tient trois secondes là-haut, c'est gagné !",
    "Attention, ici les cadeaux glissent et basculent. Si un cadeau tombe du toit, tu perds un cœur.",
    "J'ai deux sorts pour t'aider : E pour le Givre qui colle les derniers cadeaux, R pour rapetisser le cadeau qui tombe.",
];

const PHRASES_TOUR = {
    debut: ["Empile jusqu'à la ligne dorée !", "Doucement… ça glisse !"],
    tombe: ["Oups ! Un cadeau est tombé !", "Aïe ! Attention au bord !", "Oh non, il a glissé !"],
    givre: ["Brrr ! Givre magique !", "Hop, collés par le givre !"],
    mini: ["Abracadabra… tout petit !", "Rapetissé !"],
    vent: ["Accroche-toi, le vent souffle !", "Le vent du Grand Nord !"],
    presque: ["Ça tient… ça tient…", "Ne bouge plus, la tour !"],
    rate: ["Presque ! Encore un peu !"],
    gagne: ["On a réussi ! Le traîneau peut charger !", "Bravo, quelle tour !"],
    perdu: ["La tour s'est écroulée…", "Pas grave, on recommence ?"],
};

const INERTIE_CADEAU = 1.5;

function blocsPiece(cellules) {
    const lignes = {};
    cellules.forEach((c) => (lignes[c.y] = lignes[c.y] || []).push(c.x));
    const runs = [];
    Object.keys(lignes).map(Number).sort((a, b) => a - b).forEach((y) => {
        const xs = lignes[y].sort((a, b) => a - b);
        let debut = xs[0], fin = xs[0];
        for (let i = 1; i <= xs.length; i++) {
            if (i < xs.length && xs[i] === fin + 1) {
                fin = xs[i];
                continue;
            }
            const prec = runs.find((r) => r.x === debut && r.l === fin - debut + 1 && r.y + r.h === y);
            if (prec) prec.h += 1;
            else runs.push({ x: debut, y, l: fin - debut + 1, h: 1 });
            if (i < xs.length) debut = fin = xs[i];
        }
    });
    return runs;
}

class TourCadeauxScene extends SceneNoel {
    static introsVues = {};

    constructor(cle = "pile-tour") {
        super({
            key: cle,
            physics: {
                default: "matter",
                matter: { gravity: { y: 1 }, enableSleeping: true, autoUpdate: false, positionIterations: 14, velocityIterations: 10, constraintIterations: 4 },
            },
        });
    }

    preload() {
        chargerPingouin(this);
    }

    create(donnees) {
        this.initialiserCommun(donnees);
        this.difficulte = DIFFICULTES[this.donnees.difficulte] ? this.donnees.difficulte : "moyen";
        const { W, H, k } = this;
        this.M = Phaser.Physics.Matter.Matter;
        this.s = Math.round(32 * k);
        this.cx = Math.round(W / 2 + 40 * k);
        this.sol = Math.round(H - 120 * k);
        this.limiteX = 330 * k;
        this.preparerMode();
        this.largeurPlateforme = Math.round(this.reglages.plateforme * this.s);

        this.etat = "attente";
        this.sac = new SacDeCadeaux();
        this.file = [];
        this.remplirFile();
        this.piece = null;
        this.pieces = [];
        this.vies = this.reglages.vies;
        this.nbPieces = 0;
        this.temps = 0;
        this.chargesGivre = 1;
        this.chargesMini = 1;
        this.tenu = { gauche: false, droite: false, bas: false };
        this.rapide = false;
        this.dasDir = 0;
        this.dasTemps = 0;
        this.arrTemps = 0;
        this.compteVictoire = null;
        this.hauteurAffichee = this.sol;
        this.prochainVent = Phaser.Math.Between(9000, 13000);
        this.ventActif = 0;
        this.alerteVent = false;

        this.creerDecor();
        this.creerCheminee();
        this.creerLigneArrivee();
        this.creerRegle();
        this.creerHud();
        this.creerPingouinTour();
        this.creerBoutonsHaut();
        this.guides = this.add.graphics().setDepth(9);
        this.lueurPiece = this.add.image(0, 0, "lueur").setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35).setDepth(9.6).setVisible(false);
        this.tweens.add({ targets: this.lueurPiece, alpha: { from: 0.22, to: 0.42 }, duration: 700, yoyo: true, repeat: -1 });
        this.tactile = this.sys.game.device.input.touch;
        if (this.tactile) this.creerPaveTactile();
        else this.creerAide();

        this.plateforme = this.matter.add.rectangle(this.cx, this.sol + 7 * k, this.largeurPlateforme, 14 * k, {
            isStatic: true, friction: 1, frictionStatic: 10, restitution: 0, label: "cheminee",
        });

        this.input.keyboard.on("keydown", (e) => this.toucheEnfoncee(e));
        this.input.keyboard.on("keyup", (e) => this.toucheRelachee(e));
        this.matter.world.on("collisionstart", (ev) => this.surChoc(ev));
        this.events.once("shutdown", () => {
            if (this.emetteurVent) this.emetteurVent.destroy();
        });
        this.traineeCadeau = creerTrainee(this, 9.6);
        this.apresCreation();
        this.programmerPereNoel(18000, 30000, () => this.optionsPereNoel());
        this.majHud();

        if (this.donnees.histoire !== false && !TourCadeauxScene.introsVues[this.mode]) {
            TourCadeauxScene.introsVues[this.mode] = true;
            this.pingouin.setVisible(false);
            this.raconter(this.introLignes(), () => {
                this.pingouin.setVisible(true);
                this.demarrer();
            });
        } else {
            this.demarrer();
        }
    }

    preparerMode() {
        this.mode = "tour";
        this.reglages = DIFFICULTES[this.difficulte].tour;
        this.finY = this.sol - this.reglages.hauteur * this.s;
    }

    creerDecor() {
        this.creerFond("village");
        this.creerNeige(1.1);
        this.creerGuirlande(0, this.W, 4 * this.k, 3, 10);
    }

    apresCreation() { }

    optionsPereNoel() {
        return {};
    }

    introLignes() {
        return INTRO_TOUR;
    }

    phrasesDebut() {
        return PHRASES_TOUR.debut;
    }

    titreMode() {
        return `Tour de cadeaux · ${DIFFICULTES[this.difficulte].nom}`;
    }

    yApparition() {
        return 70 * this.k;
    }

    estPerdue(p) {
        return p.body.position.y > this.sol + 3 * this.s || Math.abs(p.body.position.x - this.cx) > this.W;
    }

    eclatMonde(x, y, teintes, nombre, force, cle) {
        return this.eclat(x, y, teintes, nombre, force, cle);
    }

    demarrer() {
        this.decompte(() => {
            this.etat = "jeu";
            this.apparaitre();
            this.bavarder(auHasard(this.phrasesDebut()));
        });
    }

    peutPauser() {
        return this.etat === "jeu" && !this.dialogue;
    }

    surPause() {
        this.matter.world.pause();
    }

    surReprise() {
        this.matter.world.resume();
    }

    remplirFile() {
        while (this.file.length < 3) this.file.push(this.sac.suivant());
    }

    creerCheminee() {
        const { W, H, k, cx, sol } = this;
        const lw = this.largeurPlateforme;
        const toitY = sol + 72 * k;
        const g = this.add.graphics().setDepth(6);
        g.fillStyle(0x4a1820, 1);
        g.beginPath();
        g.moveTo(cx - 600 * k, H);
        g.lineTo(cx - 320 * k, toitY);
        g.lineTo(cx + 320 * k, toitY);
        g.lineTo(cx + 600 * k, H);
        g.closePath();
        g.fillPath();
        g.lineStyle(2 * k, 0x2d0d12, 0.8);
        for (let y = toitY + 14 * k; y < H; y += 14 * k) {
            const t = (y - toitY) / (H - toitY);
            const demi = 320 * k + t * 280 * k;
            g.lineBetween(cx - demi, y, cx + demi, y);
        }
        const larg = lw - 18 * k;
        g.fillStyle(0x9c3f2e, 1);
        g.fillRect(cx - larg / 2, sol + 12 * k, larg, toitY - sol);
        g.lineStyle(1.5 * k, 0x5e2117, 0.9);
        let rangee = 0;
        for (let y = sol + 12 * k; y < toitY + 6 * k; y += 12 * k) {
            g.lineBetween(cx - larg / 2, y, cx + larg / 2, y);
            const decal = rangee % 2 ? 12 * k : 0;
            for (let x = cx - larg / 2 + decal; x < cx + larg / 2; x += 24 * k) g.lineBetween(x, y, x, Math.min(y + 12 * k, toitY + 6 * k));
            rangee += 1;
        }
        g.fillStyle(0x6e2a1f, 1);
        g.fillRoundedRect(cx - lw / 2, sol, lw, 14 * k, 3 * k);
        g.fillStyle(0xffffff, 0.15);
        g.fillRect(cx - lw / 2 + 3 * k, sol + 2 * k, lw - 6 * k, 3 * k);
        g.fillStyle(0xf3f8ff, 1);
        for (const sens of [-1, 1]) {
            g.fillCircle(cx + sens * (lw / 2 - 2 * k), sol + 10 * k, 6 * k);
            g.fillEllipse(cx + sens * (lw / 2 - 1 * k), sol + 18 * k, 5 * k, 10 * k);
        }
        g.fillStyle(0xe9f3fb, 1);
        g.beginPath();
        g.moveTo(cx - 330 * k, toitY + 4 * k);
        for (let i = 0; i <= 20; i++) {
            const x = cx - 330 * k + (660 * k * i) / 20;
            g.lineTo(x, toitY - (i % 2 ? 9 : 4) * k);
        }
        g.lineTo(cx + 330 * k, toitY + 10 * k);
        g.lineTo(cx - 330 * k, toitY + 10 * k);
        g.closePath();
        g.fillPath();
        g.fillStyle(0xffffff, 0.15);
        g.fillRect(cx - larg / 2, toitY - 4 * k, larg, 6 * k);
        const lueur = this.add.image(cx, toitY + 70 * k, "lueur").setScale(5 * k, 2 * k).setTint(0xffb35c).setAlpha(0.25)
            .setBlendMode(Phaser.BlendModes.ADD).setDepth(5);
        this.tweens.add({ targets: lueur, alpha: { from: 0.18, to: 0.32 }, duration: 900, yoyo: true, repeat: -1 });
        this.add.rectangle(0, H, W, 8 * k, 0xe9f3fb).setOrigin(0, 1).setDepth(6);
    }

    creerLigneArrivee() {
        const { k, cx, finY } = this;
        const g = this.add.graphics().setDepth(7);
        const x1 = cx - 270 * k, x2 = cx + 270 * k;
        g.fillStyle(0xf4c95d, 0.12);
        g.fillRect(x1, finY - 6 * k, x2 - x1, 12 * k);
        g.lineStyle(3 * k, 0xf4c95d, 1);
        for (let x = x1; x < x2; x += 18 * k) g.lineBetween(x, finY, Math.min(x + 10 * k, x2), finY);
        this.ligne = g;
        this.halo = this.add.image(cx, finY, "lueur").setScale(9 * k, 0.5 * k).setTint(0xffd166).setAlpha(0.2)
            .setBlendMode(Phaser.BlendModes.ADD).setDepth(7);
        this.tweens.add({ targets: this.halo, alpha: { from: 0.12, to: 0.35 }, duration: 1100, yoyo: true, repeat: -1 });
        const drapeau = this.add.graphics().setDepth(7);
        drapeau.lineStyle(3 * k, 0xdfe7f2, 1);
        drapeau.lineBetween(x1, finY, x1, finY - 46 * k);
        drapeau.fillStyle(0xd6343f, 1);
        drapeau.fillTriangle(x1, finY - 46 * k, x1 + 30 * k, finY - 38 * k, x1, finY - 30 * k);
        this.add.text(x1 + 10 * k, finY - 14 * k, "Arrivée", this.titre(17)).setOrigin(0, 0.5).setDepth(7);
        const tt = Math.round(170 * k);
        const lueur = this.add.image(cx + 300 * k, finY - 30 * k, "lueur").setScale(3.2 * k, 1.8 * k).setTint(0xffd98a).setAlpha(0.35)
            .setBlendMode(Phaser.BlendModes.ADD).setDepth(7);
        this.traineauGare = this.add.image(cx + 300 * k, finY - 30 * k, `traineau-couleur-${tt}`).setDepth(7);
        this.tweens.add({ targets: lueur, y: finY - 40 * k, duration: 1600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        this.tweens.add({ targets: this.traineauGare, y: finY - 40 * k, duration: 1600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        this.anneau = this.add.graphics().setDepth(29);
        this.texteCompte = this.add.text(cx, finY - 46 * k, "", this.titre(46)).setOrigin(0.5).setDepth(30);
    }

    creerRegle() {
        const { k, s, cx, sol, finY } = this;
        const x = cx - 300 * k;
        const g = this.add.graphics().setDepth(7);
        g.lineStyle(3 * k, 0xdfe7f2, 0.6);
        g.lineBetween(x, sol, x, finY);
        for (let i = 0; i <= this.reglages.hauteur; i++) {
            const y = sol - i * s;
            g.lineBetween(x - (i % 2 ? 5 : 9) * k, y, x, y);
            if (i % 2 === 0 && i > 0) this.add.text(x - 14 * k, y, String(i), this.style(12, "#cfe6f5")).setOrigin(1, 0.5).setDepth(7);
        }
        this.regleX = x;
        this.meilleure = sol;
        this.jauge = this.add.graphics().setDepth(7.5);
        this.repere = this.add.triangle(x + 10 * k, sol, 0, 0, 14 * k, -8 * k, 14 * k, 8 * k, 0x5ee08a).setOrigin(0, 0.5).setDepth(8);
        this.repere.setStrokeStyle(1.5 * k, 0x103020);
    }

    creerHud() {
        const { W, k } = this;
        this.add.text(24 * k, 50 * k, this.titreMode(), this.titre(20)).setOrigin(0, 0.5).setDepth(50);
        const tg = Math.round(40 * k);
        const gc = this.add.graphics().setDepth(19);
        this.dessinerCadre(gc, 18 * k, 76 * k, 210 * k, 58 * k, { rayon: 16 });
        const n = this.reglages.vies, pas = 46 * k, x0 = 123 * k - ((n - 1) * pas) / 2, yc = 107 * k;
        this.lueurCoeur = this.add.image(x0, yc, "lueur").setScale(1.7 * k).setTint(0xff3b55).setAlpha(0)
            .setBlendMode(Phaser.BlendModes.ADD).setDepth(20.5);
        this.coeursVides = [];
        this.coeurs = [];
        for (let i = 0; i < n; i++) {
            this.coeursVides.push(this.add.image(x0 + i * pas, yc, `coeur-vide-${tg}`).setDepth(20));
            const c = this.add.image(x0 + i * pas, yc, `coeur-${tg}`).setDepth(21);
            c.battement = this.tweens.add({
                targets: c, scale: 1.14, duration: 180, yoyo: true, repeat: -1, repeatDelay: 1500, delay: 500 + i * 160, ease: "Sine.easeOut",
            });
            this.coeurs.push(c);
        }
        this.creerStats();

        const bx = W - 206 * k;
        const gp = this.add.graphics().setDepth(19);
        this.dessinerCadre(gp, bx, 70 * k, 184 * k, 116 * k, { rayon: 16 });
        this.etiquette(bx + 92 * k, 72 * k, "Prochain", { profondeur: 20 });
        this.imgProchain = this.add.image(bx + 92 * k, 134 * k, "flocon").setDepth(20);

        const gs = this.add.graphics().setDepth(19);
        this.dessinerCadre(gs, bx, 210 * k, 184 * k, 140 * k, { rayon: 16 });
        this.etiquette(bx + 92 * k, 212 * k, "Magie de Glaçon", { profondeur: 20, couleur: 0x3f6fc4 });
        this.boutonGivre = this.creerBoutonSort(bx + 48 * k, 276 * k, "givre", "E", () => this.lancerGivre());
        this.boutonMini = this.creerBoutonSort(bx + 136 * k, 276 * k, "mini", "R", () => this.lancerMini());
    }

    ligneStat(y, libelle, couleur = "#ffffff") {
        const { k } = this;
        this.add.text(38 * k, y, libelle, this.style(15, "#9fc6ea", { fontStyle: "500" })).setOrigin(0, 0.5).setDepth(20);
        return this.add.text(208 * k, y, "", this.style(20, couleur, { fontStyle: "700" })).setOrigin(1, 0.5).setDepth(20);
    }

    creerStats() {
        const { k } = this;
        const g = this.add.graphics().setDepth(19);
        this.dessinerCadre(g, 18 * k, 152 * k, 210 * k, 120 * k, { rayon: 16 });
        this.texteTemps = this.ligneStat(184 * k, "Temps", "#ffd76a");
        this.textePieces = this.ligneStat(216 * k, "Cadeaux posés");
        this.texteHauteur = this.ligneStat(248 * k, "Hauteur");
    }

    creerBoutonSort(x, y, nom, touche, action) {
        const { k } = this;
        const r = Math.round(30 * k);
        const cle = textureCanvas(this, `sort-${nom}-${r}`, r * 2, r * 2, (ctx) => {
            const g = ctx.createRadialGradient(r * 0.8, r * 0.7, 2, r, r, r);
            g.addColorStop(0, nom === "givre" ? "#d9f3ff" : "#f2dcff");
            g.addColorStop(1, nom === "givre" ? "#2c79b8" : "#7a3fc0");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(r, r, r - 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#0a1326";
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(r, r, r - 5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = "#ffffff";
            ctx.fillStyle = "#ffffff";
            ctx.lineCap = "round";
            if (nom === "givre") {
                ctx.lineWidth = 3;
                for (let i = 0; i < 3; i++) {
                    const a = (i * Math.PI) / 3;
                    ctx.beginPath();
                    ctx.moveTo(r - Math.cos(a) * r * 0.55, r - Math.sin(a) * r * 0.55);
                    ctx.lineTo(r + Math.cos(a) * r * 0.55, r + Math.sin(a) * r * 0.55);
                    ctx.stroke();
                }
                ctx.lineWidth = 2;
                for (let i = 0; i < 6; i++) {
                    const a = (i * Math.PI) / 3;
                    const px = r + Math.cos(a) * r * 0.38, py = r + Math.sin(a) * r * 0.38;
                    ctx.beginPath();
                    ctx.moveTo(px + Math.cos(a + 0.8) * r * 0.14, py + Math.sin(a + 0.8) * r * 0.14);
                    ctx.lineTo(px, py);
                    ctx.lineTo(px + Math.cos(a - 0.8) * r * 0.14, py + Math.sin(a - 0.8) * r * 0.14);
                    ctx.stroke();
                }
            } else {
                rectArrondi(ctx, r * 0.32, r * 0.86, r * 0.56, r * 0.56, r * 0.1);
                ctx.fill();
                rectArrondi(ctx, r * 0.98, r * 0.98, r * 0.34, r * 0.34, r * 0.07);
                ctx.fill();
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(r * 0.9, r * 0.86);
                ctx.lineTo(r * 1.35, r * 0.42);
                ctx.stroke();
                etoile(ctx, r * 1.42, r * 0.36, r * 0.16);
                ctx.fill();
            }
        });
        const img = this.add.image(0, 0, cle);
        const compte = this.add.text(r * 0.78, -r * 0.72, "", this.style(15, "#ffffff", { fontStyle: "700", backgroundColor: "#d83445", padding: { x: 6 * k, y: 1 * k } })).setOrigin(0.5);
        const lettre = this.add.text(0, r + 15 * k, `${touche} · ${nom === "givre" ? "Givre" : "Mini"}`, this.style(14, "#dfeaf6", { fontStyle: "500" })).setOrigin(0.5);
        const c = this.add.container(x, y, [img, lettre, compte]).setDepth(20).setSize(r * 2, r * 2)
            .setInteractive({ useHandCursor: true });
        c.on("pointerdown", (p, lx, ly, e) => {
            e.stopPropagation();
            if (!this.enPause && !this.panneau) action();
        });
        c.on("pointerover", () => c.setScale(1.08));
        c.on("pointerout", () => c.setScale(1));
        c.compte = compte;
        c.img = img;
        return c;
    }

    creerPingouinTour() {
        const { H, k } = this;
        const x = 150 * k, sol = H - 14 * k, hauteur = 240 * k;
        this.pingouin = new Pingouin(this, x, sol, hauteur).setDepth(20);
        this.bullePingouin = { x: x + 40 * k, y: sol - hauteur - 6 * k, largeur: 250 * k, pointeX: x + 10 * k, sens: -1, profondeur: 36 };
    }

    creerAide() {
        const { W, H, k } = this;
        const largeur = 206 * k;
        this.creerAideTouches(W - largeur - 22 * k, H - 22 * k, largeur, [
            [["←", "→"], "bouger"], [["↑", "X"], "tourner"], [["↓"], "descendre vite"], [["Espace"], "chute rapide"],
            [["E"], "givre"], [["R"], "mini"], [["P"], "pause"], [["M"], "son"],
        ], 19);
    }

    creerPaveTactile() {
        const { W, H, k } = this;
        this.input.addPointer(2);
        const bouton = (x, y, texte, appui, relache = null, r = 34) => {
            const g = this.add.graphics();
            g.fillStyle(0x0c1a30, 0.75);
            g.fillCircle(0, 0, r * k);
            g.lineStyle(2.5 * k, 0xc9a24a, 1);
            g.strokeCircle(0, 0, r * k);
            const t = this.add.text(0, 0, texte, this.style(26)).setOrigin(0.5);
            const c = this.add.container(W - x * k, H - y * k, [g, t]).setDepth(50).setSize(r * 2 * k, r * 2 * k)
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
        bouton(216, 200, "↻", () => this.tournerPiece());
        bouton(72, 200, "▼▼", () => { this.rapide = true; });
        bouton(216, 80, "◀", () => this.debutDeplacement(-1), () => { this.tenu.gauche = false; });
        bouton(48, 80, "▶", () => this.debutDeplacement(1), () => { this.tenu.droite = false; });
        bouton(132, 46, "▼", () => { this.tenu.bas = true; }, () => { this.tenu.bas = false; });
    }

    toucheEnfoncee(e) {
        if (this.toucheInterface(e)) return;
        if (this.etat !== "jeu") return;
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
            case "ArrowUp": case "KeyX": case "KeyZ": case "KeyW":
                if (!e.repeat) this.tournerPiece();
                break;
            case "Space":
                if (!e.repeat && this.piece) this.rapide = true;
                break;
            case "KeyE":
                if (!e.repeat) this.lancerGivre();
                break;
            case "KeyR":
                if (!e.repeat) this.lancerMini();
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
        this.decaler(dir);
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
        if (this.dasTemps < 190) return;
        this.arrTemps += delta;
        while (this.arrTemps >= 70) {
            this.arrTemps -= 70;
            if (!this.decaler(this.dasDir, true)) break;
        }
    }

    solides() {
        const liste = [this.plateforme];
        this.pieces.forEach((p) => { if (!p.perdue) liste.push(p.body); });
        return liste;
    }

    chevauche(corps, tolerance = 0.5) {
        const { Collision, Bounds } = this.M;
        const miennes = corps.parts.length === 1 ? [corps] : corps.parts.slice(1);
        for (const autre of this.solides()) {
            if (!Bounds.overlaps(autre.bounds, corps.bounds)) continue;
            const siennes = autre.parts.length === 1 ? [autre] : autre.parts.slice(1);
            for (const a of siennes) {
                for (const b of miennes) {
                    if (!Bounds.overlaps(a.bounds, b.bounds)) continue;
                    const c = Collision.collides(a, b);
                    if (c && c.collided !== false && c.depth > tolerance) return true;
                }
            }
        }
        return false;
    }

    apparaitre() {
        if (this.etat !== "jeu" || this.piece) return;
        const { M, s, k } = this;
        const type = this.file.shift();
        this.remplirFile();
        const tex = texturePiece(this, type, s);
        const gx = tex.cellules.reduce((a, c) => a + (c.x + 0.5) * s, 0) / 4;
        const gy = tex.cellules.reduce((a, c) => a + (c.y + 0.5) * s, 0) / 4;
        const parts = blocsPiece(tex.cellules).map((r) => M.Bodies.rectangle((r.x + r.l / 2) * s - gx, (r.y + r.h / 2) * s - gy, r.l * s, r.h * s, {
            density: 0.0016,
        }));
        const body = M.Body.create({
            parts, friction: 0.95, frictionStatic: 8, frictionAir: 0.012, restitution: 0, slop: 0.02, sleepThreshold: 50, label: "cadeau",
        });
        M.Body.setInertia(body, body.inertia * INERTIE_CADEAU);
        const x = this.cx;
        const y = this.yApparition() + gy;
        M.Body.setPosition(body, { x, y });
        const image = this.add.image(x, y, tex.cle).setOrigin(gx / tex.largeur, gy / tex.hauteur).setDepth(10).setScale(0.3).setAlpha(0);
        this.tweens.add({ targets: image, scale: 1, alpha: 1, duration: 220, ease: "Back.easeOut" });
        const papier = PAPIERS[type];
        this.eclatMonde(x, y, [couleurHex(papier.clair), couleurHex(papier.papier), 0xffffff], 10, 0.45, "etincelle");
        this.lueurPiece.setTint(couleurHex(papier.clair));
        this.piece = { body, image, type, echelle: 1 };
        this.rapide = false;
        this.sons.arrivee();
        this.majHud();
        if (this.chevauche(body)) this.relacher();
    }

    descendre(dy) {
        const pas = 2 * this.k;
        let reste = dy;
        while (reste > 0) {
            const d = Math.min(pas, reste);
            if (!this.deplacerPiece(0, d)) return false;
            reste -= d;
        }
        return true;
    }

    avancerPhysique(delta) {
        if (!this.matter.world.enabled) return;
        const total = Math.min(delta, 50);
        const n = Math.max(1, Math.ceil(total / (1000 / 120)));
        this.M.Sleeping._motionSleepThreshold = 0.012;
        for (let i = 0; i < n; i++) this.matter.world.step(total / n);
    }

    deplacerPiece(dx, dy) {
        const p = this.piece;
        const b = p.body;
        const avant = { x: b.position.x, y: b.position.y };
        const x = Phaser.Math.Clamp(avant.x + dx, this.cx - this.limiteX, this.cx + this.limiteX);
        this.M.Body.setPosition(b, { x, y: avant.y + dy });
        if (this.chevauche(b)) {
            this.M.Body.setPosition(b, avant);
            return false;
        }
        return x !== avant.x || dy !== 0;
    }

    decaler(dir, auto = false) {
        if (!this.piece || this.etat !== "jeu") return false;
        const ok = this.deplacerPiece(dir * this.s * 0.5, 0);
        if (ok && (!auto || Math.random() < 0.5)) this.sons.deplacer();
        return ok;
    }

    tournerPiece() {
        const p = this.piece;
        if (!p || this.etat !== "jeu") return;
        const { M, s } = this;
        const b = p.body;
        const angle = b.angle;
        const pos = { x: b.position.x, y: b.position.y };
        M.Body.setAngle(b, angle + Math.PI / 2);
        if (!this.chevauche(b)) {
            this.sons.tourner();
            return;
        }
        for (const [dx, dy] of [[s / 2, 0], [-s / 2, 0], [s, 0], [-s, 0], [0, -s / 2], [s / 2, -s / 2], [-s / 2, -s / 2]]) {
            M.Body.setPosition(b, { x: pos.x + dx, y: pos.y + dy });
            if (!this.chevauche(b)) {
                this.sons.tourner();
                return;
            }
        }
        M.Body.setPosition(b, pos);
        M.Body.setAngle(b, angle);
    }

    relacher() {
        const p = this.piece;
        if (!p) return;
        this.piece = null;
        this.guides.clear();
        this.matter.world.add(p.body);
        p.body.lache = this.time.now;
        this.M.Body.setVelocity(p.body, { x: 0, y: Math.min(4, this.vitesseChute() / 60) });
        p.image.setRotation(p.body.angle).setPosition(p.body.position.x, p.body.position.y);
        this.pieces.push(p);
        this.nbPieces += 1;
        this.sons.poser();
        const { k } = this;
        const b = p.body.bounds;
        const neige = this.add.particles(0, 0, "flocon", {
            x: { min: b.min.x, max: b.max.x }, y: b.max.y,
            speedX: { min: -60 * k, max: 60 * k }, speedY: { min: -70 * k, max: -20 * k },
            gravityY: 200 * k, lifespan: 420, scale: { start: 0.45 * k, end: 0 }, alpha: { start: 0.9, end: 0 }, emitting: false,
        }).setDepth(11);
        neige.explode(10);
        this.time.delayedCall(600, () => neige.destroy());
        if (this.nbPieces % 6 === 0 && this.chargesGivre < 3) {
            this.chargesGivre += 1;
            this.annonce(this.boutonGivre.x, this.boutonGivre.y - 50 * k, "+1 Givre", "#9fd8ff", 18);
            this.tweens.add({ targets: this.boutonGivre, scale: { from: 1.3, to: 1 }, duration: 400, ease: "Back.easeOut" });
        }
        if (this.nbPieces % 8 === 0 && this.chargesMini < 3) {
            this.chargesMini += 1;
            this.annonce(this.boutonMini.x, this.boutonMini.y - 50 * k, "+1 Mini", "#d9b8ff", 18);
            this.tweens.add({ targets: this.boutonMini, scale: { from: 1.3, to: 1 }, duration: 400, ease: "Back.easeOut" });
        }
        this.majHud();
        this.time.delayedCall(220, () => this.apparaitre());
    }

    vitesseChute() {
        const base = this.reglages.vitesse * this.k;
        if (this.rapide) return base * 9;
        if (this.tenu.bas) return base * 4;
        return base;
    }

    lancerGivre() {
        if (this.etat !== "jeu" || this.chargesGivre <= 0) return;
        const cibles = this.pieces.filter((p) => !p.perdue && !p.gele).slice(-3);
        if (!cibles.length) return;
        this.chargesGivre -= 1;
        const { k } = this;
        cibles.forEach((p, i) => {
            this.M.Body.setStatic(p.body, true);
            p.gele = true;
            this.time.delayedCall(i * 90, () => {
                p.image.setTint(0x9fdcff);
                const { x, y } = p.body.position;
                this.eclatMonde(x, y, [0xffffff, 0x9fd8ff, 0xd9f3ff], 12, 0.6, "etincelle");
                const givre = this.add.image(x, y, "lueur").setScale(2 * k).setTint(0x9fd8ff).setBlendMode(Phaser.BlendModes.ADD).setDepth(12);
                this.tweens.add({ targets: givre, alpha: 0, scale: 3.5 * k, duration: 500, onComplete: () => givre.destroy() });
            });
        });
        this.sons.givre();
        this.cameras.main.flash(160, 200, 235, 255);
        this.pingouin.lancerSort();
        this.bavarder(auHasard(PHRASES_TOUR.givre), 1800);
        this.majHud();
    }

    lancerMini() {
        const p = this.piece;
        if (!p || this.etat !== "jeu" || this.chargesMini <= 0 || p.echelle < 1) return;
        this.chargesMini -= 1;
        this.M.Body.scale(p.body, 0.6, 0.6);
        this.M.Body.setInertia(p.body, p.body.inertia * INERTIE_CADEAU);
        p.echelle = 0.6;
        this.tweens.add({ targets: p.image, scale: 0.6, duration: 260, ease: "Back.easeIn" });
        const { x, y } = p.body.position;
        this.eclatMonde(x, y, [0xc78bff, 0xffffff, 0xf4c95d], 18, 0.7, "etincelle");
        this.sons.reserve();
        this.pingouin.lancerSort();
        this.bavarder(auHasard(PHRASES_TOUR.mini), 1600);
        this.majHud();
    }

    perdrePiece(p) {
        if (p.perdue) return;
        p.perdue = true;
        if (p === this.piece) this.piece = null;
        else this.matter.world.remove(p.body);
        this.pieces.forEach((q) => {
            if (!q.perdue && !q.body.isStatic) this.M.Sleeping.set(q.body, false);
        });
        if (this.etat !== "jeu") {
            p.image.destroy();
            return;
        }
        const { H, k } = this;
        const x = Phaser.Math.Clamp(p.body.position.x, 30 * k, this.W - 30 * k);
        const y = Math.min(p.body.position.y, this.cameras.main.scrollY + H - 30 * k);
        this.eclatMonde(x, y, [0xffffff, 0xdfe7f2], 22, 0.9, "flocon");
        this.tweens.add({ targets: p.image, alpha: 0, scale: 0.4, duration: 300, onComplete: () => p.image.destroy() });
        this.sons.tomber();
        this.vies -= 1;
        this.casserCoeur(this.vies);
        this.cameras.main.shake(140, 0.004);
        if (this.vies <= 0) {
            this.echec();
            return;
        }
        this.pingouin.oups();
        this.bavarder(auHasard(PHRASES_TOUR.tombe), 1800);
    }

    casserCoeur(i) {
        const coeur = this.coeurs[i];
        if (!coeur || !coeur.visible) return;
        const { k } = this;
        const tg = Math.round(40 * k);
        if (coeur.battement) coeur.battement.stop();
        coeur.setVisible(false);
        this.tweens.add({ targets: this.coeursVides[i], scale: { from: 0.5, to: 1 }, duration: 320, ease: "Back.easeOut" });
        [["g", -1], ["d", 1]].forEach(([cote, sens]) => {
            const moitie = this.add.image(coeur.x, coeur.y, `coeur-${cote}-${tg}`).setDepth(22).setScale(1.25);
            this.tweens.add({ targets: moitie, x: coeur.x + sens * 28 * k, angle: sens * 45, duration: 700, ease: "Quad.easeOut" });
            this.tweens.add({ targets: moitie, y: coeur.y + 80 * k, alpha: 0, scale: 0.9, duration: 700, ease: "Quad.easeIn", onComplete: () => moitie.destroy() });
        });
        this.eclat(coeur.x, coeur.y, [0xff5a6e, 0xffb3bd, 0xffffff], 16, 0.6, "etincelle");
        this.annonce(coeur.x + 30 * k, coeur.y + 20 * k, "-1", "#ff6b7d", 24);
        const rouge = this.add.rectangle(0, 0, this.W, this.H, 0xff2a3a).setOrigin(0).setDepth(43)
            .setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
        this.tweens.add({ targets: rouge, alpha: 0.2, duration: 100, yoyo: true, onComplete: () => rouge.destroy() });
        if (this.vies === 1) {
            const dernier = this.coeurs[0];
            if (dernier.battement) dernier.battement.stop();
            dernier.setScale(1);
            dernier.battement = this.tweens.add({ targets: dernier, scale: 1.24, duration: 150, yoyo: true, repeat: -1, repeatDelay: 360, ease: "Sine.easeOut" });
            this.lueurCoeur.setPosition(dernier.x, dernier.y);
            this.tweens.add({ targets: this.lueurCoeur, alpha: { from: 0.1, to: 0.6 }, duration: 255, yoyo: true, repeat: -1 });
        } else if (this.vies <= 0) {
            this.tweens.killTweensOf(this.lueurCoeur);
            this.lueurCoeur.setAlpha(0);
        }
    }

    surChoc(ev) {
        if (this.etat === "attente") return;
        const { k } = this;
        const t = this.time.now;
        ev.pairs.forEach((paire) => {
            const a = paire.bodyA.parent, b = paire.bodyB.parent;
            const corps = a.label === "cadeau" ? a : b.label === "cadeau" ? b : null;
            if (!corps) return;
            const v = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
            if (v < 1.4 || (corps.lache && t - corps.lache < 150) || (corps.dernierChoc && t - corps.dernierChoc < 220)) return;
            corps.dernierChoc = t;
            const appui = paire.collision && paire.collision.supports && paire.collision.supports[0];
            const x = appui && Number.isFinite(appui.x) ? appui.x : corps.position.x;
            const y = appui && Number.isFinite(appui.y) ? appui.y : corps.bounds.max.y;
            const neige = this.add.particles(x, y, "flocon", {
                speed: { min: 30 * k, max: (60 + v * 25) * k }, angle: { min: 200, max: 340 }, gravityY: 240 * k,
                lifespan: 460, scale: { start: 0.42 * k, end: 0 }, alpha: { start: 0.9, end: 0 }, emitting: false,
            }).setDepth(11);
            neige.explode(Math.min(14, Math.round(v * 2.5)));
            this.time.delayedCall(600, () => neige.destroy());
            if (v > 3) {
                this.cameras.main.shake(70, 0.0018);
                if (this.etat === "jeu") this.sons.poser();
            }
        });
    }

    majJauge() {
        const { k, sol, finY } = this;
        const x = this.regleX, h = this.hauteurAffichee;
        const ratio = Phaser.Math.Clamp((sol - h) / (sol - finY), 0, 1);
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(
            Phaser.Display.Color.ValueToColor(0x5ee08a), Phaser.Display.Color.ValueToColor(0xffd76a), 100, Math.round(ratio * 100));
        const couleur = Phaser.Display.Color.GetColor(c.r, c.g, c.b);
        const g = this.jauge;
        g.clear();
        if (sol - h > 2 * k) {
            g.fillStyle(couleur, 0.22);
            g.fillRect(x - 6 * k, h, 12 * k, sol - h);
            g.fillStyle(couleur, 0.95);
            g.fillRect(x - 2.5 * k, h, 5 * k, sol - h);
        }
        if (h < this.meilleure) this.meilleure = h;
        if (this.meilleure < sol - 6 * k) {
            g.fillStyle(0xffd76a, 1);
            g.fillTriangle(x - 16 * k, this.meilleure, x - 6 * k, this.meilleure - 5 * k, x - 6 * k, this.meilleure + 5 * k);
        }
        this.repere.setFillStyle(couleur);
    }

    dessinerAnneau() {
        const g = this.anneau;
        g.clear();
        if (this.compteVictoire === null) return;
        const { k } = this;
        const r = 34 * k, ax = this.cx, ay = this.finY - 46 * k;
        const fait = Phaser.Math.Clamp(1 - this.compteVictoire / DUREE_VICTOIRE, 0, 1);
        g.fillStyle(0x0a1326, 0.6);
        g.fillCircle(ax, ay, r);
        g.lineStyle(6 * k, 0xffffff, 0.15);
        g.strokeCircle(ax, ay, r);
        g.lineStyle(6 * k, 0xffd76a, 1);
        g.beginPath();
        g.arc(ax, ay, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fait);
        g.strokePath();
    }

    majVent(delta) {
        if (!this.reglages.vent) return;
        const { W, H, k } = this;
        if (this.ventActif > 0) {
            this.ventActif -= delta;
            const f = 0.001 * 0.16 * this.ventDir;
            this.pieces.forEach((p) => {
                if (p.perdue || p.body.isStatic) return;
                this.M.Sleeping.set(p.body, false);
                this.M.Body.applyForce(p.body, p.body.position, { x: p.body.mass * f, y: 0 });
            });
            if (this.piece) this.deplacerPiece(this.ventDir * 26 * k * delta / 1000, 0);
            if (this.ventActif <= 0) {
                this.prochainVent = Phaser.Math.Between(9000, 14000);
                this.alerteVent = false;
                if (this.emetteurVent) this.emetteurVent.stop();
                this.pingouin.tenirBonnet(false);
                this.pingouin.inquiet(false);
            }
            return;
        }
        this.prochainVent -= delta;
        if (!this.alerteVent && this.prochainVent <= 1600) {
            this.alerteVent = true;
            this.ventDir = Math.random() < 0.5 ? -1 : 1;
            const fleche = this.add.text(this.ventDir > 0 ? 260 * k : W - 260 * k, H * 0.3, this.ventDir > 0 ? "Coup de vent  ➜" : "⬅  Coup de vent", this.titre(30, "#bfe6ff"))
                .setOrigin(0.5).setDepth(30).setAlpha(0);
            this.tweens.add({ targets: fleche, alpha: 1, x: fleche.x + this.ventDir * 40 * k, duration: 400, yoyo: true, hold: 700, onComplete: () => fleche.destroy() });
            this.sons.danger();
        }
        if (this.prochainVent <= 0) {
            this.ventActif = 2600;
            this.sons.vent();
            this.pingouin.tenirBonnet(true);
            this.bavarder(auHasard(PHRASES_TOUR.vent), 2000);
            if (this.emetteurVent) this.emetteurVent.destroy();
            this.emetteurVent = this.add.particles(this.ventDir > 0 ? -30 : W + 30, 0, "flocon", {
                y: { min: 0, max: H }, speedX: { min: 650 * k * this.ventDir, max: 950 * k * this.ventDir }, speedY: { min: -20, max: 40 },
                lifespan: 2200, scaleX: 2.6 * k, scaleY: 0.35 * k, alpha: { start: 0.85, end: 0.2 }, frequency: 8,
            }).setDepth(44);
        }
    }

    mesurerSommet() {
        let haut = this.sol;
        this.pieces.forEach((p) => {
            if (p.perdue) return;
            const b = p.body;
            if (!b.isStatic && !b.isSleeping && b.speed > 0.35) return;
            if (b.bounds.min.y < haut) haut = b.bounds.min.y;
        });
        return haut;
    }

    update(t, delta) {
        if (this.enPause) return;
        this.avancerPhysique(delta);
        if (this.etat === "attente") return;
        this.pieces.forEach((p) => {
            if (p.perdue) return;
            p.image.setPosition(p.body.position.x, p.body.position.y).setRotation(p.body.angle);
            if (this.estPerdue(p)) this.perdrePiece(p);
        });
        if (this.etat !== "jeu") return;
        this.temps += delta;
        this.majVent(delta);
        if (this.etat !== "jeu") return;
        const p = this.piece;
        if (p) {
            this.majDas(delta);
            const dy = this.vitesseChute() * delta / 1000;
            if (dy > 0 && !this.descendre(dy)) {
                this.relacher();
            } else if (this.estPerdue(p)) {
                this.perdrePiece(p);
                if (this.etat === "jeu") this.time.delayedCall(220, () => this.apparaitre());
            }
            if (this.piece) {
                const img = this.piece.image;
                img.y = this.piece.body.position.y;
                img.x += (this.piece.body.position.x - img.x) * Math.min(1, delta / 45);
                let diff = this.piece.body.angle - img.rotation;
                diff = Math.atan2(Math.sin(diff), Math.cos(diff));
                img.rotation += diff * Math.min(1, delta / 50);
                this.dessinerGuides();
                this.pingouin.regarderPoint(img.x, img.y);
                const b = this.piece.body.bounds;
                emettreTrainee(this.traineeCadeau, b.min.x, b.max.x, b.min.y + 4 * this.k, delta, this.rapide ? 2.5 : 1);
                this.lueurPiece.setVisible(true).setPosition(img.x, img.y)
                    .setDisplaySize((b.max.x - b.min.x) * 2, (b.max.y - b.min.y) * 2);
            }
        }
        if (!this.piece) this.lueurPiece.setVisible(false);
        this.majSommet(delta);
        this.majHud();
    }

    dessinerGuides() {
        const { k } = this;
        const b = this.piece.body.bounds;
        const g = this.guides;
        g.clear();
        g.fillStyle(0xffffff, 0.05);
        g.fillRect(b.min.x, b.max.y, b.max.x - b.min.x, this.sol - b.max.y);
        g.lineStyle(1.5 * k, 0xffffff, 0.25);
        for (const x of [b.min.x, b.max.x]) {
            for (let y = b.max.y + 4 * k; y < this.sol; y += 14 * k) g.lineBetween(x, y, x, Math.min(y + 7 * k, this.sol));
        }
    }

    majSommet(delta) {
        const sommet = this.mesurerSommet();
        this.hauteurAffichee += (sommet - this.hauteurAffichee) * Math.min(1, delta / 120);
        this.repere.y = this.hauteurAffichee;
        this.majJauge();
        const atteint = sommet <= this.finY + 2;
        if (atteint) {
            if (this.compteVictoire === null) {
                this.compteVictoire = DUREE_VICTOIRE;
                this.bavarder(auHasard(PHRASES_TOUR.presque), 2600);
                this.pingouin.inquiet(true);
                this.tweens.add({ targets: this.halo, alpha: 0.8, duration: 200 });
            }
            const avant = Math.ceil(this.compteVictoire / 1000);
            this.compteVictoire -= delta;
            const apres = Math.ceil(this.compteVictoire / 1000);
            if (apres !== avant || !this.texteCompte.text) {
                this.texteCompte.setText(String(Math.max(1, apres))).setScale(1.5);
                this.tweens.add({ targets: this.texteCompte, scale: 1, duration: 250, ease: "Back.easeOut" });
                this.sons.decompte(false);
            }
            this.dessinerAnneau();
            if (this.compteVictoire <= 0) this.gagner();
        } else if (this.compteVictoire !== null) {
            this.compteVictoire = null;
            this.dessinerAnneau();
            this.texteCompte.setText("");
            this.pingouin.inquiet(false);
            this.bavarder(auHasard(PHRASES_TOUR.rate), 1600);
        }
    }

    majHud() {
        const { s } = this;
        this.texteTemps.setText(formaterTemps(this.temps));
        this.textePieces.setText(String(this.nbPieces));
        const h = Math.max(0, (this.sol - this.hauteurAffichee) / s);
        this.texteHauteur.setText(`${h.toFixed(1).replace(".", ",")} / ${this.reglages.hauteur}`);
        const prochain = this.file[0];
        if (prochain) this.imgProchain.setTexture(texturePiece(this, prochain, Math.round(22 * this.k)).cle);
        this.boutonGivre.compte.setText(`${this.chargesGivre}`);
        this.boutonMini.compte.setText(`${this.chargesMini}`);
        this.boutonGivre.img.setAlpha(this.chargesGivre > 0 ? 1 : 0.4);
        this.boutonMini.img.setAlpha(this.chargesMini > 0 ? 1 : 0.4);
    }

    figerTout() {
        this.pieces.forEach((p) => {
            if (!p.perdue && !p.body.isStatic) this.M.Body.setStatic(p.body, true);
        });
    }

    gagner() {
        if (this.etat !== "jeu") return;
        this.etat = "fini";
        this.texteCompte.setText("");
        if (this.piece) {
            this.piece.image.destroy();
            this.piece = null;
        }
        this.guides.clear();
        this.anneau.clear();
        this.lueurPiece.setVisible(false);
        this.figerTout();
        const { W, k } = this;
        this.pieces.filter((p) => !p.perdue).sort((a, b) => b.body.position.y - a.body.position.y).forEach((p, i) => {
            this.time.delayedCall(i * 80, () => {
                p.image.setTintFill(0xfff4c8);
                this.eclat(p.body.position.x, p.body.position.y, [0xffd76a, 0xffffff], 6, 0.4, "etincelle");
                this.time.delayedCall(110, () => (p.gele ? p.image.setTint(0x9fdcff) : p.image.clearTint()));
            });
        });
        this.sons.victoire();
        this.time.delayedCall(500, () => this.passagePereNoel({ y: this.H * 0.18, sens: 1, duree: 5200 }));
        this.pingouin.inquiet(false);
        this.pingouin.joie(5000);
        this.bavarder(auHasard(PHRASES_TOUR.gagne), 3200);
        this.banniere("Tour terminée !", `en ${formaterTemps(this.temps)}`, "#ffd166");
        this.tweens.killTweensOf(this.traineauGare);
        this.tweens.add({ targets: this.traineauGare, x: W + 200 * k, y: this.finY - 120 * k, duration: 2600, ease: "Sine.easeIn", delay: 600 });
        for (let i = 0; i < 7; i++) {
            this.time.delayedCall(i * 200, () => this.eclat(this.cx + Phaser.Math.Between(-260, 260) * k, this.finY + Phaser.Math.Between(-60, 60) * k, COULEURS_AMPOULES, 28, 1.4));
        }
        this.resultat = {
            mode: "tour", difficulte: this.difficulte, temps: Math.round(this.temps), pieces: this.nbPieces, vies: this.vies, gagne: true,
        };
        this.time.delayedCall(2600, () => {
            const entree = { temps: Math.round(this.temps), pieces: this.nbPieces, date: Date.now() };
            this.demanderNom("tour", this.difficulte, entree, (rang) => this.afficherFin(rang, true));
        });
        this.reglerNeige(1.6);
    }

    echec() {
        if (this.etat !== "jeu") return;
        this.etat = "fini";
        this.texteCompte.setText("");
        if (this.piece) {
            this.piece.image.destroy();
            this.piece = null;
        }
        this.guides.clear();
        this.anneau.clear();
        this.lueurPiece.setVisible(false);
        this.pieces.filter((p) => !p.perdue).sort((a, b) => b.body.position.y - a.body.position.y).forEach((p, i) => {
            this.time.delayedCall(i * 60, () => p.image.setTint(0x5b6270));
        });
        this.sons.perdu();
        this.pingouin.triste();
        this.bavarder(auHasard(PHRASES_TOUR.perdu), 3000);
        this.banniere("Plus de cœurs !", "La tour s'est écroulée", "#ff9a7a");
        this.resultat = {
            mode: "tour", difficulte: this.difficulte, temps: Math.round(this.temps), pieces: this.nbPieces, vies: 0, gagne: false,
        };
        this.time.delayedCall(2400, () => this.afficherFin(-1, false));
    }

    afficherFin(rang, gagne) {
        const { W, k } = this;
        const p = this.ouvrirPanneau(470, 360);
        const quitter = this.retour ? () => this.revenir(this.resultat) : () => this.allerMenu();
        p.principal = () => this.recommencer();
        p.echap = quitter;
        p.ajouter(this.add.text(W / 2, p.y + 40 * k, gagne ? "Tour terminée !" : "Perdu…", this.titre(36)).setOrigin(0.5));
        p.ajouter(this.add.text(W / 2, p.y + 94 * k, formaterTemps(this.temps), this.titre(46, "#ffffff")).setOrigin(0.5));
        p.ajouter(this.add.text(W / 2, p.y + 130 * k, gagne ? "pour atteindre la ligne dorée" : "de construction", this.style(15, "#cfe6f5")).setOrigin(0.5));
        const infos = [["Cadeaux", String(this.nbPieces)], ["Cœurs restants", String(Math.max(0, this.vies))]];
        infos.forEach(([titre, valeur], i) => {
            const x = W / 2 + (i - 0.5) * 170 * k;
            p.ajouter(this.add.text(x, p.y + 170 * k, titre, this.style(15, "#f4c95d")).setOrigin(0.5));
            p.ajouter(this.add.text(x, p.y + 198 * k, valeur, this.style(22)).setOrigin(0.5));
        });
        if (rang >= 0) {
            const place = rang === 0 ? "1er" : `${rang + 1}e`;
            p.ajouter(this.add.text(W / 2, p.y + 238 * k, `Tu es ${place} du classement ${DIFFICULTES[this.difficulte].nom.toLowerCase()} !`, this.style(17, "#5ee08a")).setOrigin(0.5));
        }
        p.ajouter(this.creerBouton(W / 2 - 150 * k, p.y + p.h - 44 * k, "Rejouer", () => this.recommencer(), { largeur: 140, principal: true }));
        p.ajouter(this.creerBouton(W / 2, p.y + p.h - 44 * k, "Classement", () => {
            p.fermer();
            this.montrerClassement("tour", this.difficulte, rang, { ensuite: () => this.afficherFin(rang, gagne) });
        }, { largeur: 140 }));
        p.ajouter(this.creerBouton(W / 2 + 150 * k, p.y + p.h - 44 * k, this.retour ? "Remonter" : "Menu", quitter, { largeur: 140 }));
    }
}
