"use strict";

const CLE_DIFFICULTE = "pile-noel-difficulte";
const CLE_HISTOIRE_VUE = "pile-noel-histoire-vue";

const HISTOIRE_MENU = [
    "Salut ! Moi c'est Glaçon, le pingouin emballeur du pôle Nord !",
    "Ce soir c'est le réveillon… et le tapis roulant de l'atelier s'est emballé : les cadeaux pleuvent de partout !",
    "Il faut tout ranger dans la hotte avant minuit, sinon le traîneau du Père Noël partira vide !",
    "Et pour les livraisons par les cheminées, j'ai besoin d'une tour de cadeaux bien solide… gare au vent du Grand Nord !",
    "Et si tu veux grimper jusqu'aux étoiles, essaie Ton Kaizen : une tour sans fin, palier après palier !",
    "Choisis ton défi : la Pile classique, la Tour de cadeaux ou Ton Kaizen. Je compte sur toi !",
];

const PHRASES_MENU = ["Coucou !", "Joyeux Noël !", "Hé, ça chatouille !", "On joue ?", "Tu as vu mon bonnet ?", "Brrr, il fait frais !"];
const GAGS_PINGOUIN = ["fondre", "plouf", "toupie", "boule"];
const MAX_CADEAUX_MENU = 16;

function dessinerPieceCanvas(ctx, type, rot, x0, y0, s, angle = 0) {
    const cellules = cellulesPiece(type, rot);
    const minX = Math.min(...cellules.map((c) => c.x)), minY = Math.min(...cellules.map((c) => c.y));
    const maxX = Math.max(...cellules.map((c) => c.x)), maxY = Math.max(...cellules.map((c) => c.y));
    const w = (maxX - minX + 1) * s, h = (maxY - minY + 1) * s;
    ctx.save();
    ctx.translate(x0 + w / 2, y0 + h / 2);
    ctx.rotate(angle);
    cellules.forEach((c) => {
        dessinerCase(ctx, s, PAPIERS[type], masqueDans(cellules, c.x, c.y), (c.x - minX) * s - w / 2, (c.y - minY) * s - h / 2);
    });
    const n = cellules[indexNoeud(type)];
    dessinerNoeud(ctx, s, PAPIERS[type].ruban, (n.x - minX) * s - w / 2 + s / 2, (n.y - minY) * s - h / 2 + s / 2);
    ctx.restore();
}

function dessinerIllustrationClassique(ctx, s) {
    const pieces = [
        ["I", 1, [[0, 3], [1, 3], [2, 3], [3, 3]]],
        ["O", 2, [[4, 2], [5, 2], [4, 3], [5, 3]]],
        ["L", 3, [[6, 1], [6, 2], [6, 3], [7, 3]]],
        ["J", 4, [[0, 1], [0, 2], [1, 2], [2, 2]]],
        ["T", 5, [[2, 1], [3, 1], [4, 1], [3, 2]]],
    ];
    pieces.forEach(([type, , cellules]) => {
        const rel = cellules.map(([x, y]) => ({ x, y }));
        rel.forEach((c) => dessinerCase(ctx, s, PAPIERS[type], masqueDans(rel, c.x, c.y), c.x * s, c.y * s));
    });
}

function dessinerIllustrationKaizen(ctx, w, h, s) {
    const cx = w / 2;
    [0.12, 0.42].forEach((f, i) => {
        const y = h * f;
        ctx.strokeStyle = i ? "#f4c95d" : "#6cf09a";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(8, y);
        ctx.lineTo(w - 8, y);
        ctx.stroke();
        ctx.setLineDash([]);
    });
    ctx.fillStyle = "#fff4c2";
    etoile(ctx, w - 22, h * 0.26, 9);
    ctx.fill();
    ctx.fillStyle = "#6cf09a";
    ctx.beginPath();
    ctx.arc(24, h * 0.27, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0b3a22";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("x2", 24, h * 0.27 + 1);
    const largeur = s * 2.8, haut = h - 16;
    ctx.fillStyle = "#8f3b2c";
    ctx.fillRect(cx - largeur / 2, haut, largeur, 16);
    ctx.fillStyle = "#f3f8ff";
    rectArrondi(ctx, cx - largeur / 2 - 4, haut - 4, largeur + 8, 8, 4);
    ctx.fill();
    dessinerPieceCanvas(ctx, "O", 0, cx - s, haut - 2 * s - 3, s, 0);
    dessinerPieceCanvas(ctx, "I", 1, cx - s / 2, haut - 6 * s - 4, s, 0.04);
    dessinerPieceCanvas(ctx, "T", 0, cx - 1.5 * s, haut - 8 * s - 5, s, -0.06);
    ctx.fillStyle = "#6cf09a";
    ctx.beginPath();
    ctx.moveTo(cx + 2.4 * s, h * 0.5);
    ctx.lineTo(cx + 3.2 * s, h * 0.66);
    ctx.lineTo(cx + 1.6 * s, h * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx + 2.15 * s, h * 0.66, 0.5 * s, h * 0.2);
}

function dessinerIllustrationTour(ctx, w, h, s) {
    const cx = w / 2;
    ctx.strokeStyle = "#f4c95d";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(10, 4);
    ctx.lineTo(w - 10, 4);
    ctx.stroke();
    ctx.setLineDash([]);
    const largeur = s * 3.4, haut = h - 24;
    ctx.fillStyle = "#8f3b2c";
    ctx.fillRect(cx - largeur / 2, haut, largeur, 24);
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    for (let y = haut + 6; y < h; y += 8) ctx.fillRect(cx - largeur / 2, y, largeur, 1.5);
    ctx.fillStyle = "#f3f8ff";
    rectArrondi(ctx, cx - largeur / 2 - 5, haut - 5, largeur + 10, 9, 4);
    ctx.fill();
    dessinerPieceCanvas(ctx, "O", 0, cx - s, haut - 2 * s - 4, s, 0);
    dessinerPieceCanvas(ctx, "I", 0, cx - 2 * s - 2, haut - 3 * s - 5, s, 0.05);
    dessinerPieceCanvas(ctx, "T", 2, cx - 1.5 * s + 3, haut - 5 * s - 6, s, -0.12);
}

class MenuPileScene extends SceneNoel {
    constructor() {
        super({
            key: "pile-noel",
            physics: { default: "matter", matter: { gravity: { y: 1 }, enableSleeping: true, positionIterations: 10, velocityIterations: 8 } },
        });
    }

    preload() {
        chargerPingouin(this);
        const donnees = this.sys.settings.data || {};
        if (!this.textures.exists("pile-noel-logo")) this.load.image("pile-noel-logo", (donnees.chemin || "") + LOGO_FICHIER);
    }

    create(donnees) {
        this.logo = null;
        const d = donnees || {};
        const calme = d.calme === true;
        const modeGarde = d.choixMode;
        delete d.calme;
        delete d.choixMode;
        if (d.mode && d.menu === false) {
            this.scene.start(SCENES_MODES[d.mode] || "pile-classique", d);
            return;
        }
        this.initialiserCommun(d);
        this.depart = false;
        const { W, H, k } = this;
        const lu = lireStockage(CLE_DIFFICULTE, "moyen");
        this.choixDifficulte = DIFFICULTES[d.difficulte] ? d.difficulte : DIFFICULTES[lu] ? lu : "moyen";
        this.choixMode = SCENES_MODES[modeGarde] ? modeGarde : SCENES_MODES[d.mode] ? d.mode : "classique";
        this.M = Phaser.Physics.Matter.Matter;
        this.cadeauxMenu = [];
        this.cadeauTenu = null;
        this.supports = [];
        this.apercusTrainee = [];
        this.farcePingouin = false;
        this.clicsPingouin = [];
        this.prochainGag = Phaser.Math.Between(0, GAGS_PINGOUIN.length - 1);
        this.creerFond("aurore");
        this.creerNeige(1.2);
        this.creerGuirlande(0, W, 4 * k, 3, 10);
        this.creerCadeauxVolants();
        this.creerLogo();
        this.creerPingouinMenu();
        this.cartes = {
            classique: this.creerCarte(W / 2 - 262 * k, 470 * k, "classique", "Pile classique"),
            tour: this.creerCarte(W / 2 - 14 * k, 470 * k, "tour", "Tour de cadeaux"),
            kaizen: this.creerCarte(W / 2 + 234 * k, 470 * k, "kaizen", "Ton Kaizen"),
        };
        this.creerChoixDifficulte();
        this.creerRecords();
        const y = H - 36 * k;
        this.boutonsBas = [
            ["Classement", () => this.montrerClassement(this.choixMode, this.choixDifficulte, -1, { choix: true }), null],
            ["Histoire", () => this.lancerHistoire(), null],
            ["Boutique", () => this.ouvrirBoutique(), 0xe0a225],
            ["Réglages", () => this.ouvrirReglages(), null],
        ].map(([texte, action, couleur], i) => this.creerBouton(W / 2 + (i - 1.5) * 168 * k, y, texte, action, { largeur: 152, profondeur: 20, couleur }));
        if (this.retour) {
            this.creerBouton(100 * k, 34 * k, "Remonter", () => this.revenir({ mode: null, gagne: false, abandon: true }), { largeur: 150, profondeur: 50 });
        }
        this.creerBoutonsHaut();
        this.creerBourse();
        this.creerSupports();
        this.majSelection();
        this.input.keyboard.on("keydown", (e) => this.toucheMenu(e));
        this.input.on("pointermove", (p) => {
            if (this.pingouin && this.pingouin.visible) this.pingouin.regarderPoint(p.x, p.y);
        });
        this.input.mouse.disableContextMenu();
        this.input.on("pointerup", () => this.lacherCadeau());
        this.input.on("pointerupoutside", () => this.lacherCadeau());
        this.input.on("wheel", (p, objets, dx, dy) => this.tournerCadeauTenu(dy > 0 ? 1 : -1));
        this.input.on("pointerdown", (p) => {
            if (this.cadeauTenu && p.rightButtonDown()) this.tournerCadeauTenu(1);
        });
        if (calme) {
            this.time.delayedCall(350, () => this.pingouin.content());
        } else if (d.histoire === true || (d.histoire !== false && !lireStockage(CLE_HISTOIRE_VUE, false))) {
            this.time.delayedCall(400, () => this.lancerHistoire());
        } else {
            this.time.delayedCall(500, () => {
                this.pingouin.saluer();
                this.bavarder("Coucou ! On empile des cadeaux ?", 2600);
            });
        }
    }

    lancerHistoire() {
        if (this.dialogue || this.panneau) return;
        ecrireStockage(CLE_HISTOIRE_VUE, true);
        this.pingouin.setVisible(false);
        if (this.bavardage) this.bavardage.objets.forEach((o) => o.setVisible(false));
        this.raconter(HISTOIRE_MENU, () => {
            this.pingouin.setVisible(true);
            this.pingouin.joie(1200);
        });
    }

    creerCadeauxVolants() {
        const { W, H } = this;
        const s = Math.round(20 * this.k);
        this.tailleCadeauMenu = s;
        this.lancerCadeauVolant = (img, premier) => {
            const type = TYPES_PIECES[Phaser.Math.Between(0, TYPES_PIECES.length - 1)];
            const t = texturePiece(this, type, s);
            const cote = Math.random() < 0.5;
            const x = cote ? Phaser.Math.Between(20, W * 0.24) : Phaser.Math.Between(W * 0.76, W - 20);
            img.forme = type;
            img.setTexture(t.cle).setOrigin(0.5).setPosition(x, premier ? Phaser.Math.Between(-40, H) : -60)
                .setAngle(Phaser.Math.Between(0, 3) * 90).setAlpha(0.8).setScale(Phaser.Math.FloatBetween(0.8, 1.3));
            if (!img.input) img.setInteractive({ pixelPerfect: true, useHandCursor: true });
            const duree = Phaser.Math.Between(11000, 19000) * (premier ? (H - img.y + 60) / (H + 120) : 1);
            this.tweens.add({ targets: img, y: H + 80, duration: duree, ease: "Linear", onComplete: () => this.lancerCadeauVolant(img, false) });
            this.tweens.add({ targets: img, angle: img.angle + Phaser.Math.Between(-120, 120), duration: duree });
        };
        for (let i = 0; i < 9; i++) this.nouveauCadeauVolant(true);
    }

    nouveauCadeauVolant(premier) {
        const img = this.add.image(0, 0, "flocon").setDepth(1.5);
        this.lancerCadeauVolant(img, premier);
        img.on("pointerdown", (p, lx, ly, e) => {
            if (p.rightButtonDown()) return;
            e.stopPropagation();
            if (img.cadeau) this.saisirCadeau(img.cadeau, p);
            else this.attraperCadeau(img, p);
        });
    }

    attraperCadeau(img, pointeur) {
        if (this.dialogue || this.panneau || this.cadeauTenu || this.depart) return;
        const { M } = this;
        const s = this.tailleCadeauMenu;
        this.tweens.killTweensOf(img);
        const tex = texturePiece(this, img.forme, s);
        const gx = tex.cellules.reduce((a, c) => a + (c.x + 0.5) * s, 0) / 4;
        const gy = tex.cellules.reduce((a, c) => a + (c.y + 0.5) * s, 0) / 4;
        const ox = (gx - tex.largeur / 2) * img.scaleX, oy = (gy - tex.hauteur / 2) * img.scaleY;
        const cos = Math.cos(img.rotation), sin = Math.sin(img.rotation);
        const x = img.x + ox * cos - oy * sin, y = img.y + ox * sin + oy * cos;
        const parts = blocsPiece(tex.cellules).map((r) => M.Bodies.rectangle((r.x + r.l / 2) * s - gx, (r.y + r.h / 2) * s - gy, r.l * s, r.h * s, { density: 0.0016 }));
        const body = M.Body.create({ parts, friction: 0.9, frictionStatic: 6, frictionAir: 0.02, restitution: 0.05, slop: 0.03, label: "cadeau-menu" });
        M.Body.setPosition(body, { x, y });
        M.Body.setAngle(body, img.rotation);
        this.matter.world.add(body);
        img.setOrigin(gx / tex.largeur, gy / tex.hauteur).setPosition(x, y).setAlpha(1).setDepth(22);
        this.tweens.add({ targets: img, scale: 1, duration: 160, ease: "Back.easeOut" });
        const cadeau = { img, body, forme: img.forme };
        img.cadeau = cadeau;
        this.cadeauxMenu.push(cadeau);
        this.saisirCadeau(cadeau, pointeur);
        this.time.delayedCall(Phaser.Math.Between(400, 1500), () => this.nouveauCadeauVolant(false));
        if (!MenuPileScene.astuceCadeaux) {
            MenuPileScene.astuceCadeaux = true;
            this.bavarder("Pose-le sur les menus et construis ta tour ! La molette le fait tourner.", 3400);
        }
        this.limiterCadeaux();
    }

    saisirCadeau(cadeau, pointeur) {
        if (this.dialogue || this.panneau || this.cadeauTenu || this.depart) return;
        const b = cadeau.body;
        cadeau.dx = b.position.x - pointeur.x;
        cadeau.dy = b.position.y - pointeur.y;
        cadeau.angleCible = Math.round(b.angle / (Math.PI / 2)) * (Math.PI / 2);
        b.ignoreGravity = true;
        this.M.Sleeping.set(b, false);
        cadeau.img.setDepth(23);
        this.cadeauTenu = cadeau;
        this.sons.deplacer();
    }

    lacherCadeau() {
        const c = this.cadeauTenu;
        if (!c) return;
        this.cadeauTenu = null;
        c.body.ignoreGravity = false;
        c.img.setDepth(22);
        const v = c.body.velocity;
        const n = Math.hypot(v.x, v.y);
        if (n > 16) this.M.Body.setVelocity(c.body, { x: (v.x / n) * 16, y: (v.y / n) * 16 });
    }

    tournerCadeauTenu(sens) {
        if (!this.cadeauTenu) return;
        this.cadeauTenu.angleCible += sens * (Math.PI / 2);
        this.sons.tourner();
    }

    retirerCadeau(c, fondu) {
        if (c.retire) return;
        c.retire = true;
        if (this.cadeauTenu === c) this.cadeauTenu = null;
        this.matter.world.remove(c.body);
        if (!fondu) {
            c.img.destroy();
            return;
        }
        this.tweens.add({ targets: c.img, alpha: 0, scale: 0.5, duration: 400, onComplete: () => c.img.destroy() });
    }

    limiterCadeaux() {
        const vivants = this.cadeauxMenu.filter((c) => !c.retire);
        vivants.slice(0, Math.max(0, vivants.length - MAX_CADEAUX_MENU)).forEach((c) => {
            if (c !== this.cadeauTenu) this.retirerCadeau(c, true);
        });
    }

    creerSupports() {
        const { W, k } = this;
        const ajouter = (x, haut, w, carte = null) => {
            const corps = this.matter.add.rectangle(x, haut + 8 * k, w, 16 * k, { isStatic: true, friction: 1, frictionStatic: 10, label: "support" });
            this.supports.push({ corps, carte, x });
        };
        Object.values(this.cartes).forEach((carte) => ajouter(carte.x, carte.y - 113 * k * carte.scale, 236 * k, carte));
        ajouter(W - 141 * k, 357 * k, 230 * k);
        Object.values(this.boutonsDifficulte).forEach((b) => ajouter(b.x, b.y - 19 * k, 135 * k));
        this.boutonsBas.forEach((b) => ajouter(b.x, b.y - 22 * k, 152 * k));
    }

    majSupports() {
        const k = this.k;
        let bouge = false;
        this.supports.forEach((s) => {
            if (!s.carte) return;
            const y = s.carte.y - 113 * k * s.carte.scale + 8 * k;
            if (Math.abs(s.corps.position.y - y) < 0.2) return;
            this.M.Body.setPosition(s.corps, { x: s.x, y });
            bouge = true;
        });
        if (!bouge) return;
        this.cadeauxMenu.forEach((c) => {
            if (!c.retire && c.body.isSleeping) this.M.Sleeping.set(c.body, false);
        });
    }

    majCadeauxMenu() {
        const c = this.cadeauTenu;
        if (c) {
            const p = this.input.activePointer;
            const b = c.body;
            c.dx *= 0.88;
            c.dy *= 0.88;
            this.M.Body.setVelocity(b, { x: (p.x + c.dx - b.position.x) * 0.35, y: (p.y + c.dy - b.position.y) * 0.35 });
            this.M.Body.setAngularVelocity(b, (c.angleCible - b.angle) * 0.22);
        }
        const bas = this.H + 120 * this.k;
        this.cadeauxMenu = this.cadeauxMenu.filter((g) => {
            if (g.retire) return g.img.active;
            g.img.setPosition(g.body.position.x, g.body.position.y).setRotation(g.body.angle);
            if (g.body.position.y > bas) {
                this.retirerCadeau(g, false);
                return false;
            }
            return true;
        });
    }

    clicPingouin() {
        if (this.dialogue || this.panneau || this.farcePingouin) return;
        const t = this.time.now;
        this.clicsPingouin = this.clicsPingouin.filter((c) => t - c < 1500);
        this.clicsPingouin.push(t);
        if (this.clicsPingouin.length >= 4) {
            this.clicsPingouin = [];
            this.gagPingouin();
            return;
        }
        this.sons.cri();
        this.pingouin.content();
        const n = this.clicsPingouin.length;
        this.bavarder(n === 3 ? "Encore une fois et… attention !" : n === 2 ? "Hihi, arrête !" : auHasard(PHRASES_MENU), 1500);
    }

    gagPingouin() {
        const nom = GAGS_PINGOUIN[this.prochainGag % GAGS_PINGOUIN.length];
        this.prochainGag += 1;
        this.farcePingouin = true;
        const pg = this.pingouin;
        this.basePingouin = { x: pg.x, y: pg.y };
        ({ fondre: () => this.gagFondre(), plouf: () => this.gagPlouf(), toupie: () => this.gagToupie(), boule: () => this.gagBoule() })[nom]();
    }

    finGag() {
        const pg = this.pingouin;
        this.tweens.killTweensOf(pg);
        this.tweens.killTweensOf([pg.piedG.c, pg.piedD.c]);
        pg.piedG.c.angle = 0;
        pg.piedD.c.angle = 0;
        pg.setPosition(this.basePingouin.x, this.basePingouin.y).setScale(1).setAngle(0);
        pg.normal();
        this.farcePingouin = false;
    }

    gagFondre() {
        const { k } = this;
        const pg = this.pingouin;
        const x = pg.x, sol = pg.y;
        pg.setExpression("inquiet");
        this.bavarder("Ouh là… il fait trop chaud… je fonds !", 2000);
        const flaque = this.add.ellipse(x, sol - 2 * k, 210 * k, 32 * k, 0x8fd0ff, 0.9).setDepth(14.9).setScale(0.1);
        const reflet = this.add.ellipse(x - 34 * k, sol - 7 * k, 64 * k, 8 * k, 0xffffff, 0.65).setDepth(14.95).setScale(0.1);
        const gouttes = this.add.particles(0, 0, "flocon", {
            x: { min: x - 60 * k, max: x + 60 * k }, y: { min: sol - 170 * k, max: sol - 50 * k },
            speedY: { min: 40 * k, max: 120 * k }, gravityY: 320 * k, lifespan: 550, scale: { start: 0.5 * k, end: 0.2 * k },
            tint: 0x8fd0ff, alpha: { start: 0.95, end: 0 }, frequency: 55,
        }).setDepth(15.5);
        this.tweens.add({ targets: pg, scaleY: 0.1, scaleX: 1.5, duration: 1900, ease: "Sine.easeIn" });
        this.tweens.add({ targets: [flaque, reflet], scale: 1, duration: 1900, ease: "Sine.easeIn" });
        this.time.delayedCall(1950, () => {
            gouttes.stop();
            this.bavarder("Plic… ploc…", 1400);
        });
        this.time.delayedCall(3500, () => {
            this.sons.givre();
            this.eclat(x, sol - 60 * k, [0xffffff, 0x9fd8ff], 26, 0.8, "flocon");
            this.tweens.add({ targets: [flaque, reflet], scale: 0, alpha: 0, duration: 500, onComplete: () => { flaque.destroy(); reflet.destroy(); gouttes.destroy(); } });
            this.tweens.add({
                targets: pg, scaleY: 1, scaleX: 1, duration: 750, ease: "Back.easeOut", easeParams: [2.4],
                onComplete: () => {
                    this.finGag();
                    this.pingouin.joie(1200);
                    this.bavarder("Ouf ! Je me suis regelé !", 2000);
                },
            });
        });
    }

    gagPlouf() {
        const { k } = this;
        const pg = this.pingouin;
        const x = pg.x, sol = pg.y;
        pg.setExpression("joie");
        this.bavarder("Regarde, je plonge !", 1300);
        this.tweens.add({ targets: pg, scaleY: 0.86, scaleX: 1.1, duration: 140, yoyo: true });
        this.time.delayedCall(320, () => {
            this.sons.cri();
            this.tweens.add({ targets: pg, y: sol - 240 * k, duration: 420, ease: "Quad.easeOut" });
            this.tweens.add({ targets: pg, angle: 180, duration: 760, ease: "Sine.easeInOut" });
            this.tweens.add({ targets: pg, y: sol - 125 * k, duration: 340, delay: 420, ease: "Quad.easeIn", onComplete: () => this.ploufNeige(x, sol) });
        });
    }

    ploufNeige(x, sol) {
        const { k } = this;
        const pg = this.pingouin;
        const tas = this.add.graphics().setDepth(15.5).setPosition(x, sol + 14 * k).setScale(0.3);
        tas.fillStyle(0xc9dcf0, 1);
        tas.fillEllipse(0, 12 * k, 270 * k, 96 * k);
        tas.fillStyle(0xffffff, 1);
        tas.fillEllipse(-58 * k, 0, 150 * k, 84 * k);
        tas.fillEllipse(56 * k, -4 * k, 160 * k, 92 * k);
        tas.fillEllipse(0, -22 * k, 130 * k, 74 * k);
        tas.fillStyle(0xe4eefa, 1);
        tas.fillEllipse(30 * k, 18 * k, 170 * k, 40 * k);
        this.tweens.add({ targets: tas, scale: 1, duration: 260, ease: "Back.easeOut" });
        this.eclat(x, sol - 50 * k, [0xffffff, 0xdff1ff], 36, 1.2, "flocon");
        this.sons.tomber();
        this.cameras.main.shake(160, 0.006);
        this.tweens.add({ targets: pg.piedG.c, angle: { from: -22, to: 22 }, duration: 140, yoyo: true, repeat: 7, ease: "Sine.easeInOut" });
        this.tweens.add({ targets: pg.piedD.c, angle: { from: 22, to: -22 }, duration: 140, yoyo: true, repeat: 7, ease: "Sine.easeInOut", delay: 70 });
        this.time.delayedCall(450, () => this.bavarder("Mmmf ! Mmmmf !", 1700));
        this.time.delayedCall(2400, () => {
            this.eclat(x, sol - 50 * k, [0xffffff, 0xdff1ff], 26, 1, "flocon");
            this.sons.cri();
            this.tweens.add({ targets: pg, y: sol - 230 * k, angle: "+=180", duration: 480, ease: "Quad.easeOut" });
            this.tweens.add({
                targets: pg, y: sol, duration: 380, delay: 480, ease: "Bounce.easeOut",
                onComplete: () => {
                    this.finGag();
                    pg.joie(1000);
                    this.bavarder("Brrr ! La neige est toute fraîche !", 2000);
                },
            });
            this.tweens.add({ targets: tas, alpha: 0, scaleY: 0.4, duration: 700, delay: 250, onComplete: () => tas.destroy() });
        });
    }

    gagToupie() {
        const { k } = this;
        const pg = this.pingouin;
        pg.setExpression("joie");
        this.bavarder("Youpiii ! Je suis une toupie !", 1500);
        this.sons.cri();
        this.tweens.add({
            targets: pg, scaleX: -1, duration: 105, yoyo: true, repeat: 9, ease: "Sine.easeInOut",
            onComplete: () => {
                pg.scaleX = 1;
                pg.setExpression("inquiet");
                this.bavarder("Ouh là là… tout tourne…", 2200);
                this.tweens.add({ targets: pg, angle: { from: -8, to: 8 }, duration: 380, yoyo: true, repeat: 3, ease: "Sine.easeInOut" });
                const etoiles = [0, 1, 2].map(() => this.add.image(0, 0, "trainee-etoile").setDepth(16).setTint(0xffe27a).setScale(0.9 * k));
                const etat = { t: 0 };
                const cx = pg.x, cy = pg.y - 296 * k;
                this.tweens.add({
                    targets: etat, t: 1, duration: 3000,
                    onUpdate: () => etoiles.forEach((e, i) => {
                        const a = etat.t * Math.PI * 6 + i * 2.094;
                        e.setPosition(cx + Math.cos(a) * 52 * k, cy + Math.sin(a) * 14 * k).setDepth(Math.sin(a) > 0 ? 16 : 14.5);
                    }),
                    onComplete: () => {
                        etoiles.forEach((e) => e.destroy());
                        this.finGag();
                        pg.content();
                    },
                });
            },
        });
    }

    gagBoule() {
        const { W, H, k } = this;
        const pg = this.pingouin;
        const cible = { x: pg.x + 12 * k, y: pg.y - 196 * k };
        const boule = this.add.image(W * 0.6, H + 40 * k, "boule-neige").setDepth(16).setScale(1.1 * k);
        const x0 = boule.x, y0 = boule.y;
        const etat = { t: 0 };
        this.bavarder("Hein ? C'est quoi ce bruit ?", 900);
        this.tweens.add({
            targets: etat, t: 1, duration: 800, ease: "Linear",
            onUpdate: () => {
                boule.x = x0 + (cible.x - x0) * etat.t;
                boule.y = y0 + (cible.y - y0) * etat.t - Math.sin(etat.t * Math.PI) * 240 * k;
                boule.angle = etat.t * 540;
            },
            onComplete: () => {
                boule.destroy();
                this.eclat(cible.x, cible.y, [0xffffff, 0xdff1ff], 30, 1, "flocon");
                this.sons.poser();
                pg.setExpression("triste");
                const tache = this.add.image(cible.x - pg.x, cible.y - pg.y, "boule-neige").setScale(1.3 * k, 0.9 * k);
                pg.add(tache);
                this.bavarder("Aïe ! Qui m'a lancé ça ?!", 1900);
                this.tweens.add({ targets: pg, angle: -32, duration: 220, ease: "Quad.easeOut" });
                this.tweens.add({ targets: pg, x: pg.x - 16 * k, duration: 220, ease: "Quad.easeOut" });
                this.time.delayedCall(1700, () => {
                    this.tweens.add({ targets: pg, angle: 0, x: this.basePingouin.x, duration: 560, ease: "Back.easeOut", easeParams: [2.5] });
                    this.tweens.add({ targets: tache, alpha: 0, scale: 0.4 * k, duration: 400, delay: 300, onComplete: () => tache.destroy() });
                    this.time.delayedCall(700, () => {
                        this.finGag();
                        pg.oups(900);
                        this.bavarder("Je vais me venger… à la prochaine partie !", 2300);
                    });
                });
            },
        });
    }

    creerLogo() {
        const { W, k } = this;
        if (this.textures.exists("pile-noel-logo")) {
            const logo = this.add.image(W / 2, 170 * k, this.textureLogo(Math.round(470 * k))).setDepth(10);
            logo.setScale(0.8).setAlpha(0);
            this.logo = { image: logo, y: 165 * k, debut: this.time.now + 350, echelle: 0.8 };
            this.tweens.add({ targets: logo, alpha: 1, duration: 450, ease: "Sine.easeOut" });
            this.tweens.add({ targets: this.logo, echelle: 1, duration: 950, ease: "Back.easeOut", easeParams: [1.3] });
            this.time.addEvent({
                delay: 1400, loop: true,
                callback: () => {
                    const e = this.add.image(W / 2 + Phaser.Math.Between(-210, 210) * k, Phaser.Math.Between(50, 290) * k, "etincelle")
                        .setDepth(11).setScale(0).setBlendMode(Phaser.BlendModes.ADD);
                    this.tweens.add({ targets: e, scale: { from: 0, to: 0.9 * k }, angle: 90, duration: 400, yoyo: true, onComplete: () => e.destroy() });
                },
            });
        } else {
            this.add.text(W / 2, 170 * k, "La Pile de Noël", this.titre(76)).setOrigin(0.5).setDepth(10);
        }
    }

    textureLogo(largeur) {
        const source = this.textures.get("pile-noel-logo").getSourceImage();
        const hauteur = Math.round((largeur * source.height) / source.width);
        const marge = 4;
        return textureCanvas(this, `pile-noel-logo-${largeur}`, largeur + marge * 2, hauteur + marge * 2, (ctx) => {
            let image = source, w = source.width, h = source.height;
            while (w / 2 >= largeur) {
                const etape = document.createElement("canvas");
                etape.width = Math.round(w / 2);
                etape.height = Math.round(h / 2);
                const c = etape.getContext("2d");
                c.imageSmoothingQuality = "high";
                c.drawImage(image, 0, 0, etape.width, etape.height);
                image = etape;
                w = etape.width;
                h = etape.height;
            }
            ctx.imageSmoothingQuality = "high";
            ctx.drawImage(image, marge, marge, largeur, hauteur);
        });
    }

    update(t, delta) {
        this.animerLogo();
        if (!this.cadeauxMenu) return;
        this.majSupports();
        this.majCadeauxMenu();
        this.animerApercusTrainee(delta);
    }

    animerLogo() {
        if (!this.logo) return;
        const l = this.logo;
        const t = Math.max(0, this.time.now - l.debut) / 1000;
        const entree = Phaser.Math.Easing.Sine.InOut(Math.min(1, t / 1.6));
        const k = this.k;
        l.image.y = l.y + Math.sin((t * Math.PI * 2) / 5.2) * -6 * k * entree;
        l.image.angle = Math.sin((t * Math.PI * 2) / 7.4) * 1.1 * entree;
        l.image.setScale(l.echelle * (1 + Math.sin((t * Math.PI * 2) / 3.7) * 0.01 * entree));
    }

    creerPingouinMenu() {
        const { H, k } = this;
        const x = 160 * k, sol = H - 18 * k, hauteur = 290 * k;
        this.pingouin = new Pingouin(this, x, sol, hauteur).setDepth(15);
        this.bullePingouin = { x: x + 30 * k, y: sol - hauteur - 4 * k, largeur: 250 * k, pointeX: x + 10 * k, sens: -1, profondeur: 36 };
        const zone = this.add.zone(x, sol - hauteur / 2, hauteur * 0.7, hauteur).setDepth(15).setInteractive({ useHandCursor: true });
        zone.on("pointerdown", (p, lx, ly, e) => {
            e.stopPropagation();
            this.clicPingouin();
        });
    }

    creerCarte(x, y, mode, titre) {
        const { k } = this;
        const w = 236 * k, h = 226 * k;
        const { cle: cleCadre } = this.textureCadre(w, h, { rayon: 20 });
        const fond = this.add.image(0, 0, cleCadre);
        const halo = this.add.graphics();
        halo.lineStyle(12 * k, 0xffd76a, 0.16);
        halo.strokeRoundedRect(-w / 2 - 9 * k, -h / 2 - 9 * k, w + 18 * k, h + 18 * k, 28 * k);
        halo.lineStyle(4 * k, 0xffd76a, 1);
        halo.strokeRoundedRect(-w / 2 - 4 * k, -h / 2 - 4 * k, w + 8 * k, h + 8 * k, 23 * k);
        this.tweens.add({ targets: halo, alpha: { from: 1, to: 0.55 }, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        const s = Math.round(20 * k);
        const cle = mode === "classique"
            ? textureCanvas(this, `illus-classique-${s}`, 8 * s, 4 * s, (ctx) => dessinerIllustrationClassique(ctx, s))
            : mode === "kaizen"
                ? textureCanvas(this, `illus-kaizen-${s}`, Math.round(160 * k), Math.round(140 * k), (ctx, iw, ih) => dessinerIllustrationKaizen(ctx, iw, ih, Math.round(13 * k)))
                : textureCanvas(this, `illus-tour-${s}`, Math.round(160 * k), Math.round(110 * k), (ctx, iw, ih) => dessinerIllustrationTour(ctx, iw, ih, Math.round(14 * k)));
        const illus = this.add.image(0, -h / 2 + 50 * k, cle).setOrigin(0.5, 0);
        if (illus.height > 72 * k) illus.setScale((72 * k) / illus.height);
        const t = this.add.text(0, -h / 2 + 30 * k, titre, this.titre(26)).setOrigin(0.5);
        const desc = this.add.text(0, 16 * k, "", {
            ...this.style(13, "#dfeaf6", { fontStyle: "500" }), align: "center", wordWrap: { width: w - 28 * k },
        }).setOrigin(0.5, 0);
        const objets = [halo, fond, illus, t, desc];
        if (mode === "classique") {
            const chute = this.add.image(84 * k, -58 * k, texturePiece(this, "S", Math.round(14 * k)).cle);
            objets.push(chute);
            this.tweens.add({ targets: chute, y: -44 * k, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        }
        const carte = this.add.container(x, y, objets).setDepth(20).setSize(w, h).setInteractive({ useHandCursor: true });
        carte.dessiner = (choisie, survol) => {
            halo.setVisible(choisie);
            fond.setTint(choisie ? 0xffffff : 0xa9b8d0);
            illus.setAlpha(choisie ? 1 : 0.75);
            const cible = survol ? 1.04 : choisie ? 1.02 : 0.97;
            if (carte.scale === cible) return;
            if (carte.animEchelle) carte.animEchelle.stop();
            carte.animEchelle = this.tweens.add({ targets: carte, scale: cible, duration: 180, ease: "Back.easeOut" });
        };
        carte.desc = desc;
        carte.on("pointerover", () => {
            if (this.choixMode !== mode) {
                this.choixMode = mode;
                this.majSelection();
            }
            carte.dessiner(true, true);
        });
        carte.on("pointerout", () => carte.dessiner(this.choixMode === mode, false));
        carte.on("pointerdown", (p, lx, ly, e) => {
            e.stopPropagation();
            if (this.dialogue || this.panneau) return;
            this.sons.clic();
            this.lancer(mode);
        });
        const jouer = this.add.text(0, h / 2 - 12 * k, "", this.style(15, "#6cf09a", { fontStyle: "700" })).setOrigin(0.5, 1);
        carte.add(jouer);
        carte.jouer = jouer;
        return carte;
    }

    creerChoixDifficulte() {
        const { W, k } = this;
        const y = 612 * k;
        this.add.text(W / 2 - 330 * k, y, "Difficulté", this.titre(22)).setOrigin(0, 0.5).setDepth(20);
        this.boutonsDifficulte = {};
        Object.entries(DIFFICULTES).forEach(([cle, def], i) => {
            const b = this.creerBouton(W / 2 + (i - 1) * 150 * k + 40 * k, y, def.nom, () => {
                this.choixDifficulte = cle;
                ecrireStockage(CLE_DIFFICULTE, cle);
                this.majSelection();
            }, { largeur: 135, hauteur: 38, taille: 17, profondeur: 20 });
            this.boutonsDifficulte[cle] = b;
        });
    }

    creerRecords() {
        const { W, k } = this;
        const w = 230 * k, h = 226 * k, x = W - w - 26 * k, y = 470 * k - h / 2;
        const g = this.add.graphics().setDepth(18);
        this.dessinerCadre(g, x, y, w, h, { rayon: 18 });
        this.etiquette(x + w / 2, y + 2 * k, "Records", { profondeur: 19 });
        this.texteRecordsTitre = this.add.text(x + w / 2, y + 38 * k, "", this.style(13, "#9fc6ea", { fontStyle: "500" })).setOrigin(0.5).setDepth(19);
        g.lineStyle(1.5 * k, 0x9fc6ea, 0.25);
        g.lineBetween(x + 20 * k, y + 56 * k, x + w - 20 * k, y + 56 * k);
        this.lignesRecords = [0, 1, 2].map((i) => ({
            nom: this.add.text(x + 20 * k, y + (86 + i * 38) * k, "", this.style(17)).setOrigin(0, 0.5).setDepth(19),
            valeur: this.add.text(x + w - 20 * k, y + (86 + i * 38) * k, "", this.style(17, "#ffd76a", { fontStyle: "700" })).setOrigin(1, 0.5).setDepth(19),
        }));
    }

    majSelection() {
        const def = DIFFICULTES[this.choixDifficulte];
        Object.entries(this.cartes).forEach(([mode, carte]) => {
            carte.dessiner(mode === this.choixMode, false);
            const intro = {
                classique: "Remplis des rangées pour remplir la hotte.",
                tour: "Empile jusqu'à la ligne dorée sans rien faire tomber !",
                kaizen: "Monte sans fin, palier après palier, et bats ton score !",
            }[mode];
            const texte = mode === "kaizen" ? REGLAGES_KAIZEN[this.choixDifficulte].texte : def[mode].texte;
            carte.desc.setText(`${intro}\n${texte}`);
            carte.jouer.setText(mode === this.choixMode ? "▶ Clique pour jouer" : "");
        });
        Object.entries(this.boutonsDifficulte).forEach(([cle, b]) => {
            b.changerCouleur(cle === this.choixDifficulte ? 0xd83445 : 0x35608f);
        });
        const liste = lireClassement(this.choixMode, this.choixDifficulte);
        this.texteRecordsTitre.setText(`${NOMS_MODES[this.choixMode]} · ${def.nom}`);
        this.lignesRecords.forEach((l, i) => {
            const e = liste[i];
            l.nom.setText(e ? `${i + 1}. ${e.nom}` : `${i + 1}. —`);
            l.valeur.setText(e ? (this.choixMode === "tour" ? formaterTemps(e.temps) : formaterNombre(e.score)) : "");
        });
    }

    toucheMenu(e) {
        if (this.toucheInterface(e)) return;
        const ordre = Object.keys(DIFFICULTES);
        if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
            const i = ordre.indexOf(this.choixDifficulte) + (e.code === "ArrowLeft" ? -1 : 1);
            this.choixDifficulte = ordre[(i + ordre.length) % ordre.length];
            ecrireStockage(CLE_DIFFICULTE, this.choixDifficulte);
            this.sons.clic();
            this.majSelection();
        } else if (e.code === "ArrowUp" || e.code === "ArrowDown" || e.code === "Tab") {
            if (e.code === "Tab") e.preventDefault();
            const modes = Object.keys(this.cartes);
            const i = modes.indexOf(this.choixMode) + (e.code === "ArrowUp" ? -1 : 1);
            this.choixMode = modes[(i + modes.length) % modes.length];
            this.sons.clic();
            this.majSelection();
        } else if ((e.code === "Enter" || e.code === "NumpadEnter" || e.code === "Space") && !e.repeat) {
            this.sons.clic();
            this.lancer(this.choixMode);
        }
    }

    lancer(mode) {
        if (this.depart) return;
        this.depart = true;
        ecrireStockage(CLE_DIFFICULTE, this.choixDifficulte);
        const donnees = { ...this.donnees, mode, difficulte: this.choixDifficulte, menu: true };
        delete donnees.histoire;
        this.cameras.main.fadeOut(260, 5, 11, 22);
        this.cameras.main.once("camerafadeoutcomplete", () => {
            this.scene.start(SCENES_MODES[mode], donnees);
        });
    }
}

Object.assign(MenuPileScene.prototype, MenuBoutique);
