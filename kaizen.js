"use strict";

const PALIER_KAIZEN = 6;
const MULTI_MAX_KAIZEN = 8;
const DUREE_DOUBLE = 20000;

const REGLAGES_KAIZEN = {
    facile: { vies: 4, ventDes: 7, acceleration: 0.04, texte: "Tout doux, avec 4 cœurs." },
    moyen: { vies: 3, ventDes: 4, acceleration: 0.05, texte: "Le vent se lève au palier 4." },
    difficile: { vies: 3, ventDes: 1, acceleration: 0.06, texte: "Vent dès le début, ça accélère vite !" },
};

const ZONES_KAIZEN = [
    { des: 0, nom: "Les toits du village", haut: 0x0b1a3a, bas: 0x2a3f73, neige: 1.1, phrase: "En route vers le ciel !" },
    { des: 2, nom: "La mer de nuages", haut: 0x16336f, bas: 0x7193cc, neige: 0.6, phrase: "On traverse les nuages, c'est tout doux !" },
    { des: 4, nom: "L'aurore boréale", haut: 0x041826, bas: 0x0e4a52, neige: 0.35, aurore: true, phrase: "Regarde les lumières du Grand Nord !" },
    { des: 6, nom: "La nuit étoilée", haut: 0x04051a, bas: 0x221548, neige: 0.15, phrase: "On touche presque les étoiles !" },
    { des: 8, nom: "Tout près de la Lune", haut: 0x000006, bas: 0x10102e, neige: 0.05, phrase: "Coucou la Lune !" },
    { des: 11, nom: "Au-delà des étoiles", haut: 0x14002c, bas: 0x3d0b4f, neige: 0.05, phrase: "Personne n'est jamais monté aussi haut !" },
];

const TYPES_BONUS = {
    etoile: { couleur: 0xffd76a, clair: "#fff4c2", fonce: "#c98a12", poids: 40 },
    double: { couleur: 0x6cf09a, clair: "#dcffe8", fonce: "#1f8a4c", poids: 25 },
    coeur: { couleur: 0xff5a6e, clair: "#ffd9de", fonce: "#b3263a", poids: 15 },
    givre: { couleur: 0x6cc4ff, clair: "#e0f4ff", fonce: "#2c79b8", poids: 10 },
    mini: { couleur: 0xc78bff, clair: "#f1e2ff", fonce: "#7a3fc0", poids: 10 },
    or: { couleur: 0xffa62b, clair: "#fff0c4", fonce: "#b06508", poids: 22 },
};

const INTRO_KAIZEN = [
    "Bienvenue dans Ton Kaizen ! Kaizen, ça veut dire devenir un peu meilleur à chaque fois.",
    "Ici, pas de ligne d'arrivée : on empile pour monter toujours plus haut, palier après palier !",
    "Chaque palier gèle le bas de ta tour et augmente ton multiplicateur de points.",
    "Fais passer tes cadeaux dans les bulles magiques : étoiles, points x2, cœurs et sorts !",
    "Si un cadeau tombe, tu perds un cœur et le multiplicateur baisse. Moi, je te suis sur mon nuage !",
];

const PHRASES_KAIZEN = {
    debut: ["On monte jusqu'où ?", "Toujours plus haut !"],
    palier: ["Palier atteint ! On continue !", "Kaizen : encore un peu mieux !", "La tour est bien gelée en bas !"],
    bonus: ["Bien attrapé !", "Un bonus !", "Youpi !"],
    perdu: ["Quelle ascension !", "On fera mieux la prochaine fois !"],
    vol: ["Oh ! Le Père Noël passe… il va se servir dans ta tour !", "Attention, le traîneau arrive ! Il manque un cadeau au Père Noël !"],
    farce: ["Hihi… j'ai une idée de farce !", "Psst… je reviens tout de suite !"],
    pasTaFaute: ["Pas grave, ce n'est pas ta faute !", "Ça, c'est la faute du voleur !"],
};

function melangerCouleurs(a, b, t) {
    const ca = Phaser.Display.Color.ValueToColor(a), cb = Phaser.Display.Color.ValueToColor(b);
    const c = Phaser.Display.Color.Interpolate.ColorWithColor(ca, cb, 1000, Math.round(Phaser.Math.Clamp(t, 0, 1) * 1000));
    return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
}

function tirerBonus(palier) {
    const choix = Object.entries(TYPES_BONUS).filter(([type]) => type !== "coeur" || palier >= 2);
    let reste = Math.random() * choix.reduce((a, [, d]) => a + d.poids, 0);
    for (const [type, d] of choix) {
        reste -= d.poids;
        if (reste <= 0) return type;
    }
    return "etoile";
}

class KaizenScene extends TourCadeauxScene {
    constructor() {
        super("pile-kaizen");
    }

    preparerMode() {
        this.mode = "kaizen";
        this.reglagesKaizen = REGLAGES_KAIZEN[this.difficulte];
        this.reglages = { ...DIFFICULTES[this.difficulte].tour, vies: this.reglagesKaizen.vies, vent: false, plateforme: 21 };
        this.vitesseDepart = this.reglages.vitesse;
        this.palier = 0;
        this.multi = 1;
        this.score = 0;
        this.scoreAffiche = 0;
        this.hauteurMax = 0;
        this.doubleTemps = 0;
        this.tenuePalier = 0;
        this.zone = 0;
        this.lignesPaliers = {};
        this.bonus = [];
        this.palierPrepare = 0;
        this.finY = this.yPalier(1);
        this.cleCiel = null;
        this.orPartie = 0;
        this.graceJusqua = 0;
        this.volEnCours = false;
        this.farce = false;
        this.cadeauxEnleves = [];
        this.minuteurPereNoel = Phaser.Math.Between(35000, 50000);
        this.minuteurFarce = Phaser.Math.Between(60000, 80000);
    }

    yPalier(n) {
        return this.sol - n * PALIER_KAIZEN * this.s;
    }

    altitude() {
        return Math.max(0, (this.sol - this.hauteurAffichee) / (PALIER_KAIZEN * this.s));
    }

    facteur() {
        return this.multi * (this.doubleTemps > 0 ? 2 : 1);
    }

    optionsPereNoel() {
        return { profondeur: 4.3 };
    }

    introLignes() {
        return INTRO_KAIZEN;
    }

    phrasesDebut() {
        return PHRASES_KAIZEN.debut;
    }

    titreMode() {
        return `Ton Kaizen · ${DIFFICULTES[this.difficulte].nom}`;
    }

    yApparition() {
        return this.cameras.main.scrollY + 70 * this.k;
    }

    estPerdue(p) {
        const bas = this.cameras.main.scrollY + this.H + 3 * this.s;
        if (p === this.piece) return p.body.position.y > Math.min(bas, this.sol + 3 * this.s);
        if (super.estPerdue(p)) return true;
        return !p.body.isStatic && p.body.speed > 2.5 && p.body.position.y > bas;
    }

    eclatMonde(x, y, teintes, nombre, force, cle) {
        return this.eclat(x, y, teintes, nombre, force, cle).setDepth(12.5);
    }

    annonceMonde(x, y, texte, couleur, taille) {
        return this.annonce(x, y, texte, couleur, taille).setDepth(14);
    }

    creerTexturesKaizen() {
        const { k } = this;
        textureCanvas(this, "nuage-kaizen", 240, 100, (ctx) => {
            const bosses = [[60, 62, 34], [100, 46, 42], [150, 52, 38], [190, 64, 30], [124, 70, 40], [80, 74, 28]];
            ctx.fillStyle = "rgba(120, 150, 200, 0.35)";
            bosses.forEach(([x, y, r]) => {
                ctx.beginPath();
                ctx.arc(x, y + 6, r, 0, Math.PI * 2);
                ctx.fill();
            });
            bosses.forEach(([x, y, r]) => {
                const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r);
                g.addColorStop(0, "rgba(255, 255, 255, 1)");
                g.addColorStop(1, "rgba(214, 230, 250, 1)");
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(x, y, r, 0, Math.PI * 2);
                ctx.fill();
            });
        });
        const rl = Math.round(70 * k);
        textureCanvas(this, `lune-kaizen-${rl}`, rl * 2, rl * 2, (ctx) => {
            const g = ctx.createRadialGradient(rl * 0.7, rl * 0.6, rl * 0.1, rl, rl, rl);
            g.addColorStop(0, "#fffdf0");
            g.addColorStop(0.7, "#f1e6bf");
            g.addColorStop(1, "#d8c88f");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(rl, rl, rl - 1, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "rgba(170, 150, 95, 0.35)";
            [[0.62, 0.55, 0.16], [1.3, 0.8, 0.12], [0.95, 1.35, 0.2], [1.45, 1.35, 0.08], [0.55, 1.15, 0.07]].forEach(([x, y, r]) => {
                ctx.beginPath();
                ctx.arc(rl * x, rl * y, rl * r, 0, Math.PI * 2);
                ctx.fill();
            });
        });
        const r = Math.round(22 * k);
        Object.entries(TYPES_BONUS).forEach(([type, d]) => {
            textureCanvas(this, `bonus-${type}-${r}`, r * 2, r * 2, (ctx) => {
                const g = ctx.createRadialGradient(r * 0.7, r * 0.6, 1, r, r, r);
                g.addColorStop(0, d.clair);
                g.addColorStop(0.65, versHex(d.couleur));
                g.addColorStop(1, d.fonce);
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(r, r, r - 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
                ctx.beginPath();
                ctx.ellipse(r * 0.72, r * 0.55, r * 0.32, r * 0.18, -0.6, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = "#ffffff";
                ctx.strokeStyle = d.fonce;
                ctx.lineWidth = 2;
                ctx.lineCap = "round";
                if (type === "etoile") {
                    etoile(ctx, r, r * 1.05, r * 0.58);
                    ctx.fill();
                    ctx.stroke();
                } else if (type === "double") {
                    ctx.font = `${Math.round(r * 0.95)}px 'Lilita One', sans-serif`;
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    ctx.lineWidth = 3;
                    ctx.strokeText("x2", r, r * 1.06);
                    ctx.fillText("x2", r, r * 1.06);
                } else if (type === "coeur") {
                    const cle = `coeur-${Math.round(34 * k)}`;
                    if (this.textures.exists(cle)) ctx.drawImage(this.textures.get(cle).getSourceImage(), r * 0.42, r * 0.45, r * 1.16, r * 1.16);
                } else if (type === "or") {
                    ctx.drawImage(this.textures.get(textureOr(this, r * 1.2)).getSourceImage(), r * 0.4, r * 0.4, r * 1.2, r * 1.2);
                } else if (type === "givre") {
                    ctx.lineWidth = 2.5;
                    for (let i = 0; i < 3; i++) {
                        const a = (i * Math.PI) / 3;
                        ctx.beginPath();
                        ctx.moveTo(r - Math.cos(a) * r * 0.55, r - Math.sin(a) * r * 0.55);
                        ctx.lineTo(r + Math.cos(a) * r * 0.55, r + Math.sin(a) * r * 0.55);
                        ctx.strokeStyle = "#ffffff";
                        ctx.stroke();
                    }
                } else {
                    rectArrondi(ctx, r * 0.45, r * 0.82, r * 0.62, r * 0.62, r * 0.1);
                    ctx.fill();
                    rectArrondi(ctx, r * 1.12, r * 0.6, r * 0.42, r * 0.42, r * 0.08);
                    ctx.fill();
                }
            });
        });
    }

    creerDecor() {
        const { W, H, k } = this;
        this.creerTexturesKaizen();
        this.ciel = this.add.graphics().setDepth(-1);
        const points = this.add.graphics();
        for (let i = 0; i < 170; i++) {
            points.fillStyle(0xffffff, Phaser.Math.FloatBetween(0.35, 1));
            points.fillCircle(Phaser.Math.Between(0, W), Phaser.Math.Between(0, H), Phaser.Math.FloatBetween(0.6, 1.9) * k);
        }
        const scintilles = [];
        for (let i = 0; i < 14; i++) {
            const e = this.add.image(Phaser.Math.Between(20, W - 20), Phaser.Math.Between(20, H * 0.8), "etincelle")
                .setScale(Phaser.Math.FloatBetween(0.4, 0.8) * k).setBlendMode(Phaser.BlendModes.ADD);
            this.tweens.add({ targets: e, alpha: { from: 1, to: 0.15 }, duration: Phaser.Math.Between(700, 1600), yoyo: true, repeat: -1, delay: i * 140 });
            scintilles.push(e);
        }
        this.etoilesCiel = this.add.container(0, 0, [points, ...scintilles]).setDepth(-0.6).setAlpha(0);
        const rl = Math.round(70 * k);
        const halo = this.add.image(0, 0, "lueur").setScale(5 * k).setTint(0xfff3c4).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD);
        this.lune = this.add.container(W * 0.72, H + 200 * k, [halo, this.add.image(0, 0, `lune-kaizen-${rl}`)]).setDepth(-0.4).setAlpha(0);
        this.creerFond("village");
        this.fond.parallaxe = 0.35;
        this.creerNeige(1.1);
        this.creerGuirlande(0, W, 4 * k, 3, 10);
        this.creerNuages();
        this.time.addEvent({ delay: 1700, loop: true, callback: () => this.etoileFilante() });
        this.majCiel();
    }

    creerNuages() {
        const { W, H } = this;
        const poser = (n, profondeur, fmin, fmax, alpha, echelle) => {
            for (let i = 0; i < n; i++) {
                const f = Phaser.Math.FloatBetween(fmin, fmax);
                const defil = this.yPalier(Phaser.Math.FloatBetween(2, 4.6)) - H * 0.62;
                const img = this.add.image(Phaser.Math.Between(-60, W + 60), Phaser.Math.Between(-40, H + 40) + f * defil, "nuage-kaizen")
                    .setDepth(profondeur).setAlpha(alpha * Phaser.Math.FloatBetween(0.7, 1)).setScale(echelle * Phaser.Math.FloatBetween(0.7, 1.5) * this.k);
                img.parallaxe = f;
                this.tweens.add({ targets: img, x: img.x + Phaser.Math.Between(-90, 90), duration: Phaser.Math.Between(9000, 16000), yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
            }
        };
        poser(18, 4.2, 0.55, 0.85, 0.85, 1.1);
        poser(5, 13.5, 1.15, 1.3, 0.4, 1.6);
    }

    etoileFilante() {
        if (this.enPause || this.altitude() < 5.5) return;
        const { W, H, k } = this;
        const x = Phaser.Math.Between(W * 0.3, W * 0.95), y = Phaser.Math.Between(30 * k, H * 0.35);
        const dx = -260 * k, dy = 120 * k;
        const tete = this.add.image(x, y, "etincelle").setDepth(-0.5).setScale(0.7 * k).setBlendMode(Phaser.BlendModes.ADD);
        const trainee = this.add.image(x, y, "lueur").setOrigin(0, 0.5).setDepth(-0.5).setTint(0xbfe6ff)
            .setScale(1.6 * k, 0.1 * k).setRotation(Math.atan2(-dy, -dx)).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({
            targets: [tete, trainee], x: x + dx, y: y + dy, alpha: 0, duration: 750, ease: "Quad.easeIn",
            onComplete: () => { tete.destroy(); trainee.destroy(); },
        });
    }

    majCiel() {
        const { W, H, k } = this;
        const a = this.altitude();
        let i = 0;
        while (i + 1 < ZONES_KAIZEN.length && ZONES_KAIZEN[i + 1].des <= a) i += 1;
        const z = ZONES_KAIZEN[i], suivante = ZONES_KAIZEN[i + 1];
        const t = suivante ? Phaser.Math.Clamp(a - (suivante.des - 1), 0, 1) : 0;
        const haut = suivante ? melangerCouleurs(z.haut, suivante.haut, t) : z.haut;
        const bas = suivante ? melangerCouleurs(z.bas, suivante.bas, t) : z.bas;
        const cle = `${haut}-${bas}`;
        if (cle !== this.cleCiel) {
            this.cleCiel = cle;
            this.ciel.clear();
            this.ciel.fillGradientStyle(haut, haut, bas, bas, 1);
            this.ciel.fillRect(0, 0, W, H);
        }
        this.etoilesCiel.setAlpha(Phaser.Math.Clamp(a - 4.6, 0, 1));
        this.lune.setAlpha(Phaser.Math.Clamp(a - 6.6, 0, 1));
        this.lune.y = Math.max(150 * k, H + 160 * k - (a - 7) * 240 * k);
        if (this.fond) this.fond.setAlpha(Phaser.Math.Clamp(1 - a / 2.2, 0, 1));
    }

    creerCheminee() {
        const { W, H, k, cx, sol } = this;
        const demi = this.largeurPlateforme / 2;
        const g = this.add.graphics().setDepth(6);
        g.fillGradientStyle(0xcfe2f4, 0xcfe2f4, 0x6f8fb4, 0x6f8fb4, 1);
        g.fillRect(cx - demi, sol + 10 * k, demi * 2, H - sol);
        g.fillStyle(0x5b7ba2, 0.35);
        for (let i = 0; i < 9; i++) {
            const x = cx - demi + ((i + 0.5) * demi * 2) / 9;
            g.fillTriangle(x - 26 * k, H, x + 26 * k, H, x + Phaser.Math.Between(-10, 10) * k, sol + Phaser.Math.Between(40, 70) * k);
        }
        g.fillStyle(0xf3f8ff, 1);
        g.fillRoundedRect(cx - demi - 8 * k, sol - 2 * k, demi * 2 + 16 * k, 22 * k, 10 * k);
        for (let i = 0; i <= 24; i++) {
            const x = cx - demi + (demi * 2 * i) / 24;
            g.fillCircle(x, sol + 14 * k, (i % 3 ? 9 : 13) * k);
        }
        g.fillStyle(0xffffff, 0.8);
        g.fillRect(cx - demi + 6 * k, sol + 1 * k, demi * 2 - 12 * k, 3 * k);
        g.fillStyle(0xdcebf8, 1);
        for (const sens of [-1, 1]) {
            const bord = cx + sens * (demi + 4 * k);
            for (let j = 0; j < 4; j++) g.fillEllipse(bord - sens * j * 3 * k, sol + (28 + j * 16) * k, (10 - j * 2) * k, 18 * k);
        }
        const lumieres = this.add.graphics().setDepth(6.2);
        for (let i = 0; i < 14; i++) {
            const x = cx - demi + 20 * k + (i * (demi * 2 - 40 * k)) / 13;
            lumieres.fillStyle(COULEURS_AMPOULES[i % COULEURS_AMPOULES.length], 1);
            lumieres.fillCircle(x, sol + 34 * k + Math.sin(i * 1.3) * 4 * k, 4 * k);
        }
        this.tweens.add({ targets: lumieres, alpha: { from: 1, to: 0.55 }, duration: 700, yoyo: true, repeat: -1 });
        const lueur = this.add.image(cx, sol + 40 * k, "lueur").setScale(12 * k, 1.6 * k).setTint(0xbfe6ff).setAlpha(0.25)
            .setBlendMode(Phaser.BlendModes.ADD).setDepth(5);
        this.tweens.add({ targets: lueur, alpha: { from: 0.15, to: 0.3 }, duration: 1300, yoyo: true, repeat: -1 });
        this.add.rectangle(0, H, W, 8 * k, 0xe9f3fb).setOrigin(0, 1).setDepth(6);
    }

    creerLigneArrivee() {
        this.anneau = this.add.graphics().setDepth(29);
        this.texteCompte = this.add.text(this.cx, 0, "", this.titre(46)).setOrigin(0.5).setDepth(30);
    }

    creerRegle() {
        const { k, sol } = this;
        this.regleX = this.cx - this.largeurPlateforme / 2 - 26 * k;
        this.regle = this.add.graphics().setDepth(7);
        this.meilleure = sol;
        this.jauge = this.add.graphics().setDepth(7.5);
        this.repere = this.add.triangle(this.regleX + 10 * k, sol, 0, 0, 14 * k, -8 * k, 14 * k, 8 * k, 0x5ee08a).setOrigin(0, 0.5).setDepth(8);
        this.repere.setStrokeStyle(1.5 * k, 0x103020);
    }

    creerStats() {
        const { k } = this;
        const g = this.add.graphics().setDepth(19);
        this.dessinerCadre(g, 18 * k, 152 * k, 210 * k, 174 * k, { rayon: 16 });
        this.etiquette(123 * k, 154 * k, "Score", { profondeur: 20 });
        this.texteScore = this.add.text(123 * k, 194 * k, "0", this.titre(32, "#ffffff")).setOrigin(0.5).setDepth(20);
        this.texteMulti = this.ligneStat(234 * k, "Multiplicateur", "#ffd76a");
        this.textePalier = this.ligneStat(266 * k, "Palier");
        this.texteHauteur = this.ligneStat(298 * k, "Hauteur");
        this.barreDouble = this.add.graphics().setDepth(20);
        const py = 352 * k;
        const g2 = this.add.graphics().setDepth(19);
        g2.fillStyle(0x000000, 0.3);
        g2.fillRoundedRect(48 * k, py - 14 * k, 150 * k, 34 * k, 17 * k);
        g2.fillStyle(0x0d1d38, 0.92);
        g2.fillRoundedRect(48 * k, py - 17 * k, 150 * k, 34 * k, 17 * k);
        g2.lineStyle(2 * k, 0xf4c95d, 0.9);
        g2.strokeRoundedRect(48 * k, py - 17 * k, 150 * k, 34 * k, 17 * k);
        this.iconeOr = this.add.image(68 * k, py, textureOr(this, 24 * k)).setDepth(20);
        this.texteOr = this.add.text(184 * k, py + 1 * k, "0", this.titre(19, "#ffe27a")).setOrigin(1, 0.5).setDepth(20);
    }

    gagnerOr(n, x = null, y = null) {
        const { k } = this;
        n = Math.max(1, Math.round(n));
        this.orPartie += n;
        ajouterOr(n);
        const ix = this.iconeOr.x, iy = this.iconeOr.y;
        const finir = () => {
            this.texteOr.setText(formaterNombre(this.orPartie));
            this.tweens.add({ targets: [this.iconeOr, this.texteOr], scale: { from: 1.35, to: 1 }, duration: 300, ease: "Back.easeOut" });
        };
        this.annonce(ix + 70 * k, iy - 22 * k, `+${n}`, "#ffe27a", 18);
        if (x === null) {
            finir();
            return n;
        }
        const sy = y - this.cameras.main.scrollY;
        const nb = Math.min(6, 2 + Math.floor(n / 10));
        for (let i = 0; i < nb; i++) {
            const piece = this.add.image(x + Phaser.Math.Between(-16, 16) * k, sy + Phaser.Math.Between(-10, 10) * k, textureOr(this, 22 * k)).setDepth(30);
            this.tweens.add({
                targets: piece, x: ix, y: iy, scale: { from: 1.25, to: 0.7 }, duration: 650 + i * 70, delay: i * 50, ease: "Cubic.easeIn",
                onComplete: () => {
                    piece.destroy();
                    if (i === nb - 1) finir();
                },
            });
        }
        return n;
    }

    majVols(delta) {
        if (this.volEnCours) return;
        this.minuteurPereNoel -= delta;
        this.minuteurFarce -= delta;
        if (this.palier < 1) return;
        if (this.minuteurPereNoel <= 0) {
            this.minuteurPereNoel = this.volPereNoel() ? Phaser.Math.Between(40000, 60000) : 8000;
        } else if (this.minuteurFarce <= 0) {
            this.minuteurFarce = this.farcePingouin() ? Phaser.Math.Between(70000, 100000) : 10000;
        }
    }

    ciblesVol() {
        return this.pieces.filter((p) => !p.perdue && !p.body.isStatic && p.body.isSleeping);
    }

    enleverCadeau(p, porteur, ox, oy, echelle) {
        if (p.perdue || p.body.isStatic) return false;
        p.perdue = true;
        p.vole = true;
        this.matter.world.remove(p.body);
        this.graceJusqua = this.time.now + 4500;
        this.excuseDite = false;
        this.pieces.forEach((q) => {
            if (!q.perdue && !q.body.isStatic) this.M.Sleeping.set(q.body, false);
        });
        this.eclatMonde(p.body.position.x, p.body.position.y, [0xffd76a, 0xffffff], 22, 0.8, "etincelle");
        p.image.monde = true;
        p.image.setDepth(porteur === this.pingouin ? 20.5 : 12.9);
        p.porteur = { objet: porteur, ox, oy, f: 0, x0: p.image.x, y0: p.image.y };
        this.tweens.add({ targets: p.porteur, f: 1, duration: 380, ease: "Sine.easeOut" });
        this.tweens.add({ targets: p.image, scale: echelle, duration: 380 });
        this.cadeauxEnleves.push(p);
        return true;
    }

    majCadeauxEnleves() {
        this.cadeauxEnleves = this.cadeauxEnleves.filter((p) => {
            const o = p.porteur.objet;
            if (!p.image.active) return false;
            if (!o.active) {
                p.image.destroy();
                return false;
            }
            const f = p.porteur.f;
            p.image.x = p.porteur.x0 + (o.x + p.porteur.ox - p.porteur.x0) * f;
            p.image.y = p.porteur.y0 + (o.y + p.porteur.oy - p.porteur.y0) * f;
            return true;
        });
    }

    volPereNoel() {
        const cibles = this.ciblesVol();
        if (cibles.length < 4) return false;
        const { W, k } = this;
        const cible = auHasard(cibles);
        this.volEnCours = true;
        const tp = Math.round(300 * k);
        const dir = Math.random() < 0.5 ? 1 : -1;
        const marge = tp * 0.8;
        const yv = cible.body.position.y - 46 * k;
        this.bavarder(auHasard(PHRASES_KAIZEN.vol), 2400);
        this.pingouin.oups(1400);
        if (this.sons.pret && this.sons.pret()) this.sons.grelots(0, 24);
        const img = this.add.image(dir > 0 ? -marge : W + marge, yv, `pere-noel-${tp}`).setDepth(12.8).setScale(0.8).setFlipX(dir < 0);
        const poussiere = this.add.particles(0, 0, "etincelle", {
            lifespan: 1000, speed: { min: 5, max: 30 }, gravityY: 20 * k, scale: { start: 0.45 * k, end: 0 },
            alpha: { start: 1, end: 0 }, frequency: 24, tint: [0xfff1a8, 0xffffff, 0xffd166], blendMode: "ADD",
        }).setDepth(12.7);
        poussiere.startFollow(img, -dir * tp * 0.34, tp * 0.08);
        const x0 = img.x, x1 = dir > 0 ? W + marge : -marge;
        const etat = { t: 0 };
        let tente = false;
        this.tweens.add({
            targets: etat, t: 1, duration: 3600, ease: "Linear",
            onUpdate: () => {
                img.x = x0 + (x1 - x0) * etat.t;
                img.y = yv + Math.sin(etat.t * Math.PI * 2) * 8 * k;
                img.rotation = dir * Math.cos(etat.t * Math.PI * 2) * 0.04;
                if (!tente && (dir > 0 ? img.x >= cible.body.position.x + dir * 30 * k : img.x <= cible.body.position.x + dir * 30 * k)) {
                    tente = true;
                    if (this.etat === "jeu" && this.enleverCadeau(cible, img, -dir * tp * 0.24, -6 * k, 0.5)) {
                        this.sons.ligne(1, 0);
                        this.annonceMonde(cible.body.position.x, cible.body.position.y - 30 * k, "Hop, volé !", "#ffd76a", 20);
                    }
                }
            },
            onComplete: () => {
                poussiere.stop();
                img.destroy();
                this.time.delayedCall(1200, () => poussiere.destroy());
                this.volEnCours = false;
            },
        });
        return true;
    }

    farcePingouin() {
        const cibles = this.ciblesVol().sort((a, b) => a.body.bounds.min.y - b.body.bounds.min.y);
        if (cibles.length < 5) return false;
        const { k } = this;
        const pris = cibles.slice(0, Phaser.Math.Between(2, 3));
        const pg = this.pingouin;
        this.volEnCours = true;
        this.farce = true;
        const depart = { x: pg.x };
        const haut = Math.min(...pris.map((p) => p.body.bounds.min.y));
        const cx = pris.reduce((a, p) => a + p.body.position.x, 0) / pris.length;
        pg.setExpression("joie");
        this.bavarder(auHasard(PHRASES_KAIZEN.farce), 1600);
        this.time.delayedCall(900, () => {
            this.sons.cri();
            this.tweens.add({
                targets: pg, x: cx, y: haut - 4 * k, scale: 0.7, duration: 1100, ease: "Sine.easeInOut",
                onComplete: () => {
                    const ok = this.etat === "jeu" ? pris.filter((p, i) => this.enleverCadeau(p, pg, (i - (pris.length - 1) / 2) * 16 * k, -(176 + i * 24) * k, 0.6)) : [];
                    pg.sauter(20, 2);
                    if (ok.length) {
                        this.sons.ligne(1, 0);
                        this.bullePingouin.x = pg.x + 40 * k;
                        this.bullePingouin.pointeX = pg.x + 10 * k;
                        this.bavarder(`Je t'emprunte ${ok.length} cadeaux ! Hihihi !`, 2000);
                    }
                    this.time.delayedCall(800, () => {
                        this.tweens.add({
                            targets: pg, x: depart.x, y: this.pingouinY, duration: 1200, ease: "Sine.easeInOut",
                            onComplete: () => {
                                ok.forEach((p) => {
                                    if (!p.image.active) return;
                                    this.eclatMonde(p.image.x, p.image.y, COULEURS_AMPOULES, 14, 0.7, "etincelle");
                                    p.image.destroy();
                                });
                                this.tweens.add({ targets: pg, scale: 1, duration: 300, ease: "Back.easeOut" });
                                this.bullePingouin.x = depart.x + 40 * k;
                                this.bullePingouin.pointeX = depart.x + 10 * k;
                                this.farce = false;
                                this.volEnCours = false;
                                pg.joie(1000);
                                if (ok.length) this.bavarder("Je les garde bien au chaud dans mon nuage !", 2200);
                            },
                        });
                    });
                },
            });
        });
        return true;
    }

    apresCreation() {
        const { k, H } = this;
        this.pingouin.monde = true;
        this.pingouinSol = H - 14 * k;
        this.pingouinY = this.pingouinSol;
        this.nuagePingouin = this.add.image(this.pingouin.x, this.pingouinSol, "nuage-kaizen").setDepth(19.6).setScale(0.95 * k).setAlpha(0);
        this.nuagePingouin.monde = true;
        for (let n = 1; n <= 3; n++) this.preparerPalier(n);
        this.appliquerDefilement();
    }

    preparerPalier(n) {
        if (n <= this.palierPrepare) return;
        this.palierPrepare = n;
        const { k, s, cx } = this;
        const y = this.yPalier(n), y0 = this.yPalier(n - 1);
        const x = this.regleX;
        const r = this.regle;
        r.lineStyle(3 * k, 0xdfe7f2, 0.6);
        r.lineBetween(x, y0, x, y);
        for (let i = 0; i <= PALIER_KAIZEN; i++) {
            const c = (n - 1) * PALIER_KAIZEN + i;
            const yy = this.sol - c * s;
            r.lineBetween(x - (c % 2 ? 5 : 9) * k, yy, x, yy);
            if (i > 0 && c % 2 === 0) this.add.text(x - 14 * k, yy, String(c), this.style(12, "#cfe6f5")).setOrigin(1, 0.5).setDepth(7);
        }
        const x1 = cx - this.largeurPlateforme / 2, x2 = cx + this.largeurPlateforme / 2;
        const g = this.add.graphics().setDepth(7);
        g.fillStyle(0xf4c95d, 0.1);
        g.fillRect(x1, y - 6 * k, x2 - x1, 12 * k);
        g.lineStyle(3 * k, 0xf4c95d, 0.9);
        for (let xx = x1; xx < x2; xx += 18 * k) g.lineBetween(xx, y, Math.min(xx + 10 * k, x2), y);
        const libelle = this.add.text(x1 + 8 * k, y - 15 * k, `Palier ${n}`, this.titre(17)).setOrigin(0, 0.5).setDepth(7);
        const gain = this.add.text(x2 - 8 * k, y - 15 * k, `x${Math.min(MULTI_MAX_KAIZEN, n + 1)}`, this.titre(17, "#6cf09a")).setOrigin(1, 0.5).setDepth(7);
        const zone = ZONES_KAIZEN.find((z) => z.des === n);
        if (zone) this.add.text(cx, y - 15 * k, zone.nom, this.style(14, "#cfe6f5", { fontStyle: "600" })).setOrigin(0.5).setDepth(7).setAlpha(0.85);
        this.lignesPaliers[n] = { g, libelle, gain };
        const nombre = n === 1 ? 1 : 2;
        const cote = Math.random() < 0.5 ? -1 : 1;
        for (let i = 0; i < nombre; i++) {
            const sens = nombre === 1 ? (Math.random() < 0.5 ? -1 : 1) : (i ? -cote : cote);
            const yb = y0 - (nombre === 1 ? Phaser.Math.FloatBetween(2, 4.5) : i ? Phaser.Math.FloatBetween(3.6, 5.2) : Phaser.Math.FloatBetween(1.8, 3)) * s;
            const xb = cx + sens * Phaser.Math.FloatBetween(1.5, 7) * s;
            this.creerBonus(tirerBonus(n), xb, yb);
        }
    }

    creerBonus(type, x, y) {
        const { k } = this;
        const d = TYPES_BONUS[type];
        const r = Math.round(22 * k);
        const halo = this.add.image(0, 0, "lueur").setScale(1.6 * k).setTint(d.couleur).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD);
        const boule = this.add.image(0, 0, `bonus-${type}-${r}`);
        const c = this.add.container(x, y, [halo, boule]).setDepth(9.8);
        this.tweens.add({ targets: boule, y: -6 * k, duration: 900 + Math.random() * 300, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        this.tweens.add({ targets: halo, alpha: { from: 0.3, to: 0.65 }, scale: { from: 1.4 * k, to: 1.9 * k }, duration: 800, yoyo: true, repeat: -1 });
        this.bonus.push({ type, x, y, r: r * 0.95, objet: c, pris: false });
    }

    majBonus() {
        if (!this.bonus.length) return;
        const corps = [];
        if (this.piece) corps.push(this.piece.body);
        this.pieces.forEach((p) => {
            if (!p.perdue && !p.body.isStatic && !p.body.isSleeping && p.body.speed > 0.4) corps.push(p.body);
        });
        if (!corps.length) return;
        this.bonus.forEach((b) => {
            if (b.pris) return;
            for (const corp of corps) {
                const bb = corp.bounds;
                if (b.x + b.r < bb.min.x || b.x - b.r > bb.max.x || b.y + b.r < bb.min.y || b.y - b.r > bb.max.y) continue;
                const touche = corp.parts.slice(1).some((part) => {
                    const pb = part.bounds;
                    const nx = Phaser.Math.Clamp(b.x, pb.min.x, pb.max.x), ny = Phaser.Math.Clamp(b.y, pb.min.y, pb.max.y);
                    return (nx - b.x) ** 2 + (ny - b.y) ** 2 < b.r * b.r;
                });
                if (touche) {
                    this.prendreBonus(b);
                    break;
                }
            }
        });
        this.bonus = this.bonus.filter((b) => !b.pris);
    }

    prendreBonus(b) {
        b.pris = true;
        const { k } = this;
        const d = TYPES_BONUS[b.type];
        this.tweens.killTweensOf(b.objet.list);
        this.tweens.add({ targets: b.objet, scale: 2, alpha: 0, duration: 320, ease: "Quad.easeOut", onComplete: () => b.objet.destroy() });
        this.eclatMonde(b.x, b.y, [d.couleur, 0xffffff], 18, 0.7, "etincelle");
        this.sons.ligne(1, 0);
        let texte = "";
        let type = b.type;
        if (type === "coeur" && !this.gagnerCoeur()) type = "etoile";
        if (type === "etoile") {
            const pts = this.gagnerPoints(150 * (this.palier + 1));
            texte = `+${formaterNombre(pts)}`;
        } else if (type === "double") {
            this.doubleTemps = DUREE_DOUBLE;
            texte = "Points x2 !";
            this.tweens.add({ targets: this.texteMulti, scale: { from: 1.6, to: 1 }, duration: 400, ease: "Back.easeOut" });
        } else if (type === "coeur") {
            texte = "+1 cœur";
        } else if (type === "or") {
            texte = `+${this.gagnerOr(3 * this.multi, b.x, b.y)} pièces d'or`;
        } else {
            const givre = type === "givre";
            const cle = givre ? "chargesGivre" : "chargesMini";
            const bouton = givre ? this.boutonGivre : this.boutonMini;
            if (this[cle] < 3) this[cle] += 1;
            this.tweens.add({ targets: bouton, scale: { from: 1.3, to: 1 }, duration: 400, ease: "Back.easeOut" });
            texte = givre ? "+1 Givre" : "+1 Mini";
        }
        this.annonceMonde(b.x, b.y - 18 * k, texte, versHex(d.couleur), 22);
        if (Math.random() < 0.5) this.bavarder(auHasard(PHRASES_KAIZEN.bonus), 1300);
        this.majHud();
    }

    gagnerCoeur() {
        if (this.vies >= this.reglages.vies) return false;
        const i = this.vies;
        this.vies += 1;
        const c = this.coeurs[i];
        if (c.battement) c.battement.stop();
        c.setVisible(true).setScale(0.2);
        this.tweens.add({
            targets: c, scale: 1, duration: 380, ease: "Back.easeOut",
            onComplete: () => {
                c.battement = this.tweens.add({ targets: c, scale: 1.14, duration: 180, yoyo: true, repeat: -1, repeatDelay: 1500, ease: "Sine.easeOut" });
            },
        });
        this.eclat(c.x, c.y, [0xff5a6e, 0xffffff], 12, 0.5, "etincelle");
        if (this.vies === 2) {
            this.tweens.killTweensOf(this.lueurCoeur);
            this.lueurCoeur.setAlpha(0);
            const premier = this.coeurs[0];
            if (premier.battement) premier.battement.stop();
            premier.setScale(1);
            premier.battement = this.tweens.add({ targets: premier, scale: 1.14, duration: 180, yoyo: true, repeat: -1, repeatDelay: 1500, ease: "Sine.easeOut" });
        }
        return true;
    }

    gagnerPoints(base, x = null, y = null) {
        const pts = Math.round(base * this.facteur());
        this.score += pts;
        if (x !== null) this.annonceMonde(x, y, `+${pts}`, this.doubleTemps > 0 ? "#6cf09a" : "#ffd76a", 16);
        return pts;
    }

    relacher() {
        const p = this.piece;
        super.relacher();
        if (p && this.etat === "jeu") this.gagnerPoints(10, p.body.position.x, p.body.bounds.min.y - 8 * this.k);
    }

    perdrePiece(p) {
        if (p.perdue) return;
        if (this.etat === "jeu" && p !== this.piece && this.time.now < this.graceJusqua) {
            p.perdue = true;
            this.matter.world.remove(p.body);
            const y = Math.min(p.body.position.y, this.cameras.main.scrollY + this.H - 30 * this.k);
            this.eclatMonde(Phaser.Math.Clamp(p.body.position.x, 30 * this.k, this.W - 30 * this.k), y, [0xffffff, 0xdfe7f2], 16, 0.7, "flocon");
            this.tweens.add({ targets: p.image, alpha: 0, scale: 0.4, duration: 300, onComplete: () => p.image.destroy() });
            this.sons.tomber();
            if (!this.excuseDite) {
                this.excuseDite = true;
                this.bavarder(auHasard(PHRASES_KAIZEN.pasTaFaute), 1800);
            }
            return;
        }
        const enJeu = this.etat === "jeu";
        super.perdrePiece(p);
        if (!enJeu || this.etat !== "jeu" || this.multi <= 1) return;
        this.multi -= 1;
        this.rougeMulti = this.time.now + 700;
        this.texteMulti.setColor("#ff6b7d");
        this.tweens.add({ targets: this.texteMulti, scale: { from: 1.5, to: 1 }, duration: 380, ease: "Back.easeOut" });
        this.annonce(this.texteMulti.x - 20 * this.k, this.texteMulti.y + 4 * this.k, `x${this.multi}`, "#ff6b7d", 20);
    }

    majSommet(delta) {
        const sommet = this.mesurerSommet();
        this.hauteurAffichee += (sommet - this.hauteurAffichee) * Math.min(1, delta / 120);
        this.repere.y = this.hauteurAffichee;
        this.majJauge();
        const cellules = Math.floor((this.sol - sommet) / this.s + 0.05);
        if (cellules > this.hauteurMax) {
            this.gagnerPoints(25 * (cellules - this.hauteurMax));
            this.hauteurMax = cellules;
        }
        if (sommet <= this.yPalier(this.palier + 1) + 2) {
            this.tenuePalier += delta;
            if (this.tenuePalier >= 600) {
                this.tenuePalier = 0;
                this.atteindrePalier(this.palier + 1);
            }
        } else {
            this.tenuePalier = 0;
        }
    }

    atteindrePalier(n) {
        const { k, cx } = this;
        this.palier = n;
        this.finY = this.yPalier(n + 1);
        this.multi = Math.min(MULTI_MAX_KAIZEN, this.multi + 1);
        const pts = this.gagnerPoints(300 * n);
        this.gagnerOr(5 * this.multi, cx, this.yPalier(n));
        this.preparerPalier(n + 3);
        const ligne = this.lignesPaliers[n];
        const y = this.yPalier(n);
        if (ligne) {
            ligne.libelle.setColor("#6cf09a");
            ligne.gain.setText("Atteint !");
            this.tweens.add({ targets: [ligne.libelle, ligne.gain], scale: { from: 1.4, to: 1 }, duration: 400, ease: "Back.easeOut" });
            this.tweens.add({ targets: ligne.g, alpha: 0.35, duration: 600 });
        }
        const flash = this.add.image(cx, y, "lueur").setScale(12 * k, 0.8 * k).setTint(0x8dffb5).setBlendMode(Phaser.BlendModes.ADD).setDepth(9);
        this.tweens.add({ targets: flash, alpha: 0, scaleY: 2 * k, duration: 900, onComplete: () => flash.destroy() });
        for (let i = 0; i < 5; i++) {
            this.time.delayedCall(i * 120, () => this.eclatMonde(cx + Phaser.Math.Between(-300, 300) * k, y, COULEURS_AMPOULES, 18, 1));
        }
        this.geler(y);
        const r = this.reglagesKaizen;
        this.reglages.vitesse = Math.min(this.vitesseDepart * 1.8, this.reglages.vitesse * (1 + r.acceleration));
        if (!this.reglages.vent && n >= r.ventDes) {
            this.reglages.vent = true;
            this.prochainVent = Phaser.Math.Between(5000, 8000);
        }
        const zone = ZONES_KAIZEN.findIndex((z) => z.des === n);
        let sous = `Multiplicateur x${this.multi} · +${formaterNombre(pts)}`;
        if (zone > 0) {
            this.zone = zone;
            const z = ZONES_KAIZEN[zone];
            sous = `${z.nom} · x${this.multi}`;
            this.reglerNeige(z.neige);
            this.majAurores(!!z.aurore);
            this.bavarder(z.phrase, 2600);
        } else {
            this.bavarder(auHasard(PHRASES_KAIZEN.palier), 2000);
        }
        this.banniere(`Palier ${n} !`, sous, "#8dffb5");
        this.time.delayedCall(700, () => this.passagePereNoel({ ...this.optionsPereNoel(), y: this.H * Phaser.Math.FloatBetween(0.12, 0.26), duree: 5600 }));
        this.sons.niveau();
        this.pingouin.joie(1400);
        this.tweens.add({ targets: this.texteMulti, scale: { from: 1.7, to: 1 }, duration: 450, ease: "Back.easeOut" });
        this.majHud();
    }

    geler(y) {
        const aGeler = this.pieces
            .filter((p) => !p.perdue && !p.body.isStatic && p.body.isSleeping && p.body.bounds.min.y >= y + this.s)
            .sort((a, b) => b.body.position.y - a.body.position.y);
        aGeler.forEach((p, i) => {
            this.M.Body.setStatic(p.body, true);
            p.gele = true;
            this.time.delayedCall(i * 50, () => {
                if (!p.image.active) return;
                p.image.setTintFill(0xffffff);
                this.time.delayedCall(90, () => p.image.active && p.image.setTint(0x9fdcff));
            });
        });
        if (aGeler.length) {
            this.sons.givre();
            this.annonceMonde(this.cx, y + 30 * this.k, "Tour gelée !", "#bfe6ff", 20);
        }
    }

    majCamera(delta) {
        const cam = this.cameras.main;
        const cible = Math.min(0, this.hauteurAffichee - this.H * 0.62);
        cam.scrollY += (cible - cam.scrollY) * Math.min(1, delta / 450);
    }

    majPingouinKaizen(t, delta) {
        const { k } = this;
        if (this.farce) {
            this.nuagePingouin.setPosition(this.pingouin.x, this.pingouin.y + 6 * k).setScale(0.95 * k * this.pingouin.scale);
            this.nuagePingouin.setAlpha(Math.min(1, this.nuagePingouin.alpha + delta / 250));
            this.bullePingouin.y = this.pingouin.y - this.cameras.main.scrollY - 246 * k * this.pingouin.scale;
            return;
        }
        const cible = Math.min(this.pingouinSol, this.hauteurAffichee + 200 * k);
        this.pingouinY += (cible - this.pingouinY) * Math.min(1, delta / 600);
        const enLair = this.pingouinY < this.pingouinSol - 12 * k;
        const balance = enLair ? Math.sin(t / 650) * 5 * k : 0;
        this.pingouin.y = this.pingouinY + balance;
        this.nuagePingouin.setPosition(this.pingouin.x, this.pingouin.y + 6 * k).setScale(0.95 * k);
        const alpha = this.nuagePingouin.alpha + ((enLair ? 1 : 0) - this.nuagePingouin.alpha) * Math.min(1, delta / 250);
        this.nuagePingouin.setAlpha(alpha);
        this.bullePingouin.y = this.pingouin.y - this.cameras.main.scrollY - 246 * k;
    }

    dessinerGuides() {
        const { k } = this;
        const b = this.piece.body.bounds;
        const bas = Math.min(this.sol, this.cameras.main.scrollY + this.H);
        const g = this.guides;
        g.clear();
        if (b.max.y >= bas) return;
        g.fillStyle(0xffffff, 0.05);
        g.fillRect(b.min.x, b.max.y, b.max.x - b.min.x, bas - b.max.y);
        g.lineStyle(1.5 * k, 0xffffff, 0.25);
        for (const x of [b.min.x, b.max.x]) {
            for (let y = b.max.y + 4 * k; y < bas; y += 14 * k) g.lineBetween(x, y, x, Math.min(y + 7 * k, bas));
        }
    }

    defilementPour(o) {
        if (o.parallaxe !== undefined) return o.parallaxe;
        if (o.monde !== undefined) return o.monde ? 1 : 0;
        return o.depth >= 4.5 && o.depth < 15 ? 1 : 0;
    }

    appliquerDefilement() {
        const regler = (o, f) => {
            if (o.scrollFactorY !== f && o.setScrollFactor) o.setScrollFactor(f);
            if (o instanceof Phaser.GameObjects.Container) o.list.forEach((c) => regler(c, f));
        };
        this.children.list.forEach((o) => regler(o, this.defilementPour(o)));
    }

    update(t, delta) {
        super.update(t, delta);
        if (!this.enPause && this.etat !== "attente") {
            this.majCamera(delta);
            this.majPingouinKaizen(t, delta);
            this.majCadeauxEnleves();
            if (this.etat === "jeu") {
                this.majVols(delta);
                this.majBonus();
                if (this.doubleTemps > 0) {
                    this.doubleTemps = Math.max(0, this.doubleTemps - delta);
                    if (!this.doubleTemps) this.majHud();
                }
            }
            this.scoreAffiche += (this.score - this.scoreAffiche) * Math.min(1, delta / 160);
            if (Math.abs(this.score - this.scoreAffiche) < 1) this.scoreAffiche = this.score;
            this.texteScore.setText(formaterNombre(this.scoreAffiche));
            this.dessinerBarreDouble();
        }
        this.majCiel();
        this.appliquerDefilement();
    }

    dessinerBarreDouble() {
        const { k } = this;
        const g = this.barreDouble;
        g.clear();
        if (this.doubleTemps <= 0) return;
        const ratio = this.doubleTemps / DUREE_DOUBLE;
        g.fillStyle(0x0a1326, 0.8);
        g.fillRoundedRect(38 * k, 246 * k, 170 * k, 5 * k, 2.5 * k);
        g.fillStyle(0x6cf09a, 1);
        g.fillRoundedRect(38 * k, 246 * k, Math.max(5 * k, 170 * k * ratio), 5 * k, 2.5 * k);
    }

    majHud() {
        const { s } = this;
        const rouge = this.rougeMulti && this.time.now < this.rougeMulti;
        this.texteMulti.setColor(rouge ? "#ff6b7d" : this.doubleTemps > 0 ? "#6cf09a" : "#ffd76a");
        this.texteMulti.setText(`x${this.facteur()}`);
        this.textePalier.setText(String(this.palier));
        const h = Math.max(0, (this.sol - this.hauteurAffichee) / s);
        this.texteHauteur.setText(h.toFixed(1).replace(".", ","));
        const prochain = this.file[0];
        if (prochain) this.imgProchain.setTexture(texturePiece(this, prochain, Math.round(22 * this.k)).cle);
        this.boutonGivre.compte.setText(`${this.chargesGivre}`);
        this.boutonMini.compte.setText(`${this.chargesMini}`);
        this.boutonGivre.img.setAlpha(this.chargesGivre > 0 ? 1 : 0.4);
        this.boutonMini.img.setAlpha(this.chargesMini > 0 ? 1 : 0.4);
    }

    echec() {
        if (this.etat !== "jeu") return;
        this.etat = "fini";
        if (this.piece) {
            this.piece.image.destroy();
            this.piece = null;
        }
        this.guides.clear();
        this.lueurPiece.setVisible(false);
        this.pieces.filter((p) => !p.perdue).sort((a, b) => a.body.position.y - b.body.position.y).forEach((p, i) => {
            this.time.delayedCall(i * 40, () => p.image.active && p.image.setTint(0x5b6270));
        });
        this.sons.perdu();
        this.pingouin.triste();
        this.bavarder(auHasard(PHRASES_KAIZEN.perdu), 3000);
        this.banniere("Plus de cœurs !", `Palier ${this.palier} · ${formaterNombre(this.score)} points`, "#ff9a7a");
        const bonusOr = Math.floor(this.score / 500);
        if (bonusOr > 0) this.gagnerOr(bonusOr);
        this.resultat = {
            mode: "kaizen", difficulte: this.difficulte, score: this.score, palier: this.palier, hauteur: this.hauteurMax, pieces: this.nbPieces, or: this.orPartie, gagne: false,
        };
        this.time.delayedCall(2400, () => {
            const entree = { score: this.score, palier: this.palier, hauteur: this.hauteurMax, pieces: this.nbPieces, date: Date.now() };
            this.demanderNom("kaizen", this.difficulte, entree, (rang) => this.afficherFin(rang));
        });
    }

    afficherFin(rang) {
        const { W, k } = this;
        const p = this.ouvrirPanneau(470, 400);
        const quitter = this.retour ? () => this.revenir(this.resultat) : () => this.allerMenu();
        p.principal = () => this.recommencer();
        p.echap = quitter;
        p.ajouter(this.add.text(W / 2, p.y + 40 * k, "Belle ascension !", this.titre(36)).setOrigin(0.5));
        p.ajouter(this.add.text(W / 2, p.y + 94 * k, formaterNombre(this.score), this.titre(46, "#ffffff")).setOrigin(0.5));
        p.ajouter(this.add.text(W / 2, p.y + 130 * k, "points", this.style(15, "#cfe6f5")).setOrigin(0.5));
        const infos = [["Palier", String(this.palier)], ["Hauteur", String(this.hauteurMax)], ["Cadeaux", String(this.nbPieces)]];
        infos.forEach(([titre, valeur], i) => {
            const x = W / 2 + (i - 1) * 130 * k;
            p.ajouter(this.add.text(x, p.y + 170 * k, titre, this.style(15, "#9fc6ea", { fontStyle: "500" })).setOrigin(0.5));
            p.ajouter(this.add.text(x, p.y + 198 * k, valeur, this.style(22, "#ffffff", { fontStyle: "700" })).setOrigin(0.5));
        });
        const texteOr = p.ajouter(this.add.text(W / 2 + 14 * k, p.y + 240 * k, `+${formaterNombre(this.orPartie)} pièces d'or`, this.titre(22, "#ffe27a")).setOrigin(0.5));
        p.ajouter(this.add.image(texteOr.x - texteOr.width / 2 - 18 * k, p.y + 240 * k, textureOr(this, 26 * k)));
        if (rang >= 0) {
            const place = rang === 0 ? "1er" : `${rang + 1}e`;
            p.ajouter(this.add.text(W / 2, p.y + 278 * k, `Tu es ${place} du classement ${DIFFICULTES[this.difficulte].nom.toLowerCase()} !`, this.style(17, "#5ee08a")).setOrigin(0.5));
        }
        p.ajouter(this.creerBouton(W / 2 - 150 * k, p.y + p.h - 44 * k, "Rejouer", () => this.recommencer(), { largeur: 140, principal: true }));
        p.ajouter(this.creerBouton(W / 2, p.y + p.h - 44 * k, "Classement", () => {
            p.fermer();
            this.montrerClassement("kaizen", this.difficulte, rang, { ensuite: () => this.afficherFin(rang) });
        }, { largeur: 140 }));
        p.ajouter(this.creerBouton(W / 2 + 150 * k, p.y + p.h - 44 * k, this.retour ? "Remonter" : "Menu", quitter, { largeur: 140 }));
    }
}
