"use strict";

const CLE_OR = "pile-noel-or";
const CLE_COSMETIQUES = "pile-noel-cosmetiques";
const PAPIERS_NOEL = JSON.parse(JSON.stringify(PAPIERS));
let themeDesTextures = "noel";

function papier(papier, clair, fonce, ruban, motif) {
    return { papier, clair, fonce, ruban, motif };
}

const THEMES_PIECES = {
    noel: { nom: "Papier cadeau", prix: 0, papiers: {} },
    sucre: {
        nom: "Sucre d'orge", prix: 200, papiers: {
            I: papier("#f59ac0", "#ffd0e3", "#c45d8a", "#ffffff", "sucre"),
            O: papier("#8fe0c8", "#c9f7ea", "#4ea58c", "#ff7fa8", "pois"),
            T: papier("#c9a7f5", "#e8d9ff", "#8a68c0", "#ffffff", "rayures"),
            S: papier("#ffd27a", "#fff0c4", "#c99a3a", "#f57aa5", "pois"),
            Z: papier("#ff8f8f", "#ffc9c9", "#c45656", "#ffffff", "sucre"),
            J: papier("#8fc4ff", "#cfe6ff", "#4f85c4", "#ffe27a", "etoiles"),
            L: papier("#b4ec8a", "#e1ffca", "#6fae46", "#ff9ec4", "rayures"),
        },
    },
    epices: {
        nom: "Pain d'épices", prix: 300, papiers: {
            I: papier("#b8743a", "#dba06a", "#7a4519", "#fff6ea", "pois"),
            O: papier("#9c5a2a", "#c98650", "#63340f", "#ffffff", "carreaux"),
            T: papier("#c98a4b", "#e8b67e", "#85521f", "#ff8fa8", "pois"),
            S: papier("#a8642f", "#d49560", "#6b3912", "#9fe0b4", "rayures"),
            Z: papier("#8c4a22", "#b87447", "#55290c", "#fff6ea", "sucre"),
            J: papier("#b06d36", "#d99b62", "#713f16", "#ffd27a", "carreaux"),
            L: papier("#c4803f", "#e6ac70", "#7f4b18", "#ffffff", "sapins"),
        },
    },
    glace: {
        nom: "Palais de glace", prix: 450, papiers: {
            I: papier("#9fd9ff", "#e3f6ff", "#4d97c9", "#ffffff", "flocons"),
            O: papier("#c7e9ff", "#f2fbff", "#79aacb", "#8fd3ff", "etoiles"),
            T: papier("#b9c6ff", "#e6ebff", "#6f7fc4", "#ffffff", "flocons"),
            S: papier("#9ff0e6", "#dcfffa", "#4fb3a6", "#ffffff", "pois"),
            Z: papier("#d6c7ff", "#f1ebff", "#8f7ac4", "#bfe9ff", "flocons"),
            J: papier("#7fb8f0", "#c6e2ff", "#3d74ad", "#ffffff", "etoiles"),
            L: papier("#e3f1ff", "#ffffff", "#93acc4", "#7fc8ff", "flocons"),
        },
    },
    nuit: {
        nom: "Nuit dorée", prix: 650, papiers: {
            I: papier("#1f3a6e", "#35599c", "#0c1a36", "#f4c95d", "etoiles"),
            O: papier("#4a1d5e", "#7a3895", "#220a2e", "#f4c95d", "etoiles"),
            T: papier("#0f4d3f", "#1f7a63", "#052620", "#f4c95d", "sapins"),
            S: papier("#6e1a2b", "#a3324a", "#360a14", "#f4c95d", "pois"),
            Z: papier("#2a2f5e", "#464d94", "#11142e", "#ffd98a", "flocons"),
            J: papier("#13294f", "#2b4c85", "#060f22", "#f4c95d", "carreaux"),
            L: papier("#5a3a12", "#8f6122", "#2a1a06", "#ffe7a8", "etoiles"),
        },
    },
    boreal: {
        nom: "Néon boréal", prix: 900, papiers: {
            I: papier("#00d5f0", "#8ff6ff", "#00809e", "#ffffff", "etoiles"),
            O: papier("#ffdf00", "#fff59e", "#ad9600", "#ff2fa0", "pois"),
            T: papier("#c03bff", "#e39cff", "#6e12a8", "#3bffb0", "flocons"),
            S: papier("#22f07e", "#a6ffcd", "#0f9e4e", "#ffffff", "rayures"),
            Z: papier("#ff2f6e", "#ff9cbb", "#a8123e", "#ffe600", "sucre"),
            J: papier("#3b6bff", "#9cb3ff", "#1736a8", "#2bffe0", "etoiles"),
            L: papier("#ff8a00", "#ffc78f", "#a85600", "#00e5ff", "sapins"),
        },
    },
};

const TRAINEES = {
    aucune: { nom: "Aucune", prix: 0 },
    poudreuse: {
        nom: "Poudreuse", prix: 150, texture: "flocon", teintes: [0xffffff, 0xdff1ff], debit: 42,
        reglages: (k) => ({ lifespan: 900, speedX: { min: -25 * k, max: 25 * k }, speedY: { min: -10 * k, max: 30 * k }, gravityY: 30 * k, scale: { start: 0.55 * k, end: 0 }, alpha: { start: 0.95, end: 0 } }),
    },
    confettis: {
        nom: "Confettis", prix: 200, texture: "confetti", teintes: COULEURS_AMPOULES, debit: 30,
        reglages: (k) => ({ lifespan: 1000, speedX: { min: -60 * k, max: 60 * k }, speedY: { min: -40 * k, max: 20 * k }, gravityY: 160 * k, rotate: { min: 0, max: 360 }, scale: { start: 1.1 * k, end: 0.5 * k }, alpha: { start: 1, end: 0 } }),
    },
    etincelles: {
        nom: "Étincelles dorées", prix: 250, texture: "etincelle", teintes: [0xffd76a, 0xfff1a8, 0xffffff], debit: 40, ajout: true,
        reglages: (k) => ({ lifespan: 650, speed: { min: 10 * k, max: 50 * k }, rotate: { min: 0, max: 180 }, scale: { start: 0.75 * k, end: 0 }, alpha: { start: 1, end: 0 } }),
    },
    coeurs: {
        nom: "Petits cœurs", prix: 400, texture: "trainee-coeur", teintes: null, debit: 16,
        reglages: (k) => ({ lifespan: 1100, speedX: { min: -20 * k, max: 20 * k }, speedY: { min: -50 * k, max: -15 * k }, rotate: { min: -20, max: 20 }, scale: { start: 0.6 * k, end: 0.15 * k }, alpha: { start: 1, end: 0 } }),
    },
    etoiles: {
        nom: "Pluie d'étoiles", prix: 550, texture: "trainee-etoile", teintes: COULEURS_AMPOULES, debit: 24, ajout: true,
        reglages: (k) => ({ lifespan: 1000, speedX: { min: -40 * k, max: 40 * k }, speedY: { min: -20 * k, max: 40 * k }, rotate: { start: 0, end: 360 }, scale: { start: 0.75 * k, end: 0 }, alpha: { start: 1, end: 0 } }),
    },
    aurore: {
        nom: "Voile d'aurore", prix: 800, texture: "lueur", teintes: [0x5ee08a, 0x6cc4ff, 0xc78bff], debit: 55, ajout: true,
        reglages: (k) => ({ lifespan: 900, speedX: { min: -8 * k, max: 8 * k }, speedY: { min: -6 * k, max: 6 * k }, scale: { start: 0.6 * k, end: 0.1 * k }, alpha: { start: 0.5, end: 0 } }),
    },
};

const RAYONS_BOUTIQUE = {
    themes: { titre: "Papiers cadeaux", liste: THEMES_PIECES, cle: "theme", possedes: "themes" },
    trainees: { titre: "Traînées", liste: TRAINEES, cle: "trainee", possedes: "trainees" },
};

function lireOr() {
    const v = lireStockage(CLE_OR, 0);
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
}

function ajouterOr(n) {
    const total = lireOr() + Math.max(0, Math.round(n));
    ecrireStockage(CLE_OR, total);
    return total;
}

function depenserOr(n) {
    const v = lireOr();
    if (v < n) return false;
    ecrireStockage(CLE_OR, v - n);
    return true;
}

function lireCosmetiques() {
    const lu = lireStockage(CLE_COSMETIQUES, {}) || {};
    const themes = Array.isArray(lu.themes) ? lu.themes.filter((id) => THEMES_PIECES[id]) : [];
    const trainees = Array.isArray(lu.trainees) ? lu.trainees.filter((id) => TRAINEES[id]) : [];
    if (!themes.includes("noel")) themes.unshift("noel");
    if (!trainees.includes("aucune")) trainees.unshift("aucune");
    return {
        themes, trainees,
        theme: themes.includes(lu.theme) ? lu.theme : "noel",
        trainee: trainees.includes(lu.trainee) ? lu.trainee : "aucune",
    };
}

function ecrireCosmetiques(c) {
    ecrireStockage(CLE_COSMETIQUES, { themes: c.themes, trainees: c.trainees, theme: c.theme, trainee: c.trainee });
}

function appliquerTheme(scene) {
    const id = lireCosmetiques().theme;
    const theme = THEMES_PIECES[id] || THEMES_PIECES.noel;
    TYPES_PIECES.forEach((t) => Object.assign(PAPIERS[t], PAPIERS_NOEL[t], theme.papiers[t] || {}));
    if (id === themeDesTextures) return;
    themeDesTextures = id;
    const motifs = [/^case-[A-Z]-\d+-\d+$/, /^noeud-[A-Z]-\d+$/, /^piece-[A-Z]-[A-Z]-\d+$/, /^illus-(classique|tour|kaizen)-\d+$/];
    scene.textures.getTextureKeys().filter((cle) => motifs.some((m) => m.test(cle))).forEach((cle) => scene.textures.remove(cle));
}

function textureOr(scene, taille) {
    const t = Math.max(8, Math.round(taille));
    return textureCanvas(scene, `or-piece-${t}`, t, t, (ctx) => {
        const r = t / 2;
        const g = ctx.createRadialGradient(r * 0.7, r * 0.6, r * 0.1, r, r, r);
        g.addColorStop(0, "#fff4b8");
        g.addColorStop(0.55, "#ffcf45");
        g.addColorStop(1, "#c98a12");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(r, r, r - 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#9a6408";
        ctx.lineWidth = Math.max(1, t * 0.07);
        ctx.stroke();
        ctx.strokeStyle = "rgba(154, 100, 8, 0.6)";
        ctx.lineWidth = Math.max(1, t * 0.05);
        ctx.beginPath();
        ctx.arc(r, r, r * 0.7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#fff6cf";
        etoile(ctx, r, r * 1.04, r * 0.42);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
        ctx.beginPath();
        ctx.ellipse(r * 0.68, r * 0.5, r * 0.26, r * 0.13, -0.6, 0, Math.PI * 2);
        ctx.fill();
    });
}

function creerTexturesBoutique(scene) {
    textureCanvas(scene, "trainee-etoile", 24, 24, (ctx) => {
        ctx.fillStyle = "#ffffff";
        etoile(ctx, 12, 13, 11);
        ctx.fill();
    });
    textureCanvas(scene, "trainee-coeur", 24, 24, (ctx) => {
        ctx.fillStyle = "#ff5a7a";
        ctx.beginPath();
        ctx.moveTo(12, 21);
        ctx.bezierCurveTo(2, 14, 1, 8, 5, 5);
        ctx.bezierCurveTo(8, 2.5, 11, 4, 12, 7);
        ctx.bezierCurveTo(13, 4, 16, 2.5, 19, 5);
        ctx.bezierCurveTo(23, 8, 22, 14, 12, 21);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
        ctx.beginPath();
        ctx.ellipse(8, 8, 2.5, 1.5, -0.6, 0, Math.PI * 2);
        ctx.fill();
    });
    textureCanvas(scene, "boule-neige", 40, 40, (ctx) => {
        const g = ctx.createRadialGradient(15, 14, 2, 20, 20, 19);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.7, "#eef6ff");
        g.addColorStop(1, "#b9d3ee");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(20, 20, 18, 0, Math.PI * 2);
        ctx.fill();
    });
    textureOr(scene, 22 * scene.k);
}

function creerTrainee(scene, profondeur, id = null) {
    const def = TRAINEES[id || lireCosmetiques().trainee];
    if (!def || !def.texture) return null;
    const config = { ...def.reglages(scene.k), emitting: false };
    if (def.teintes) config.tint = def.teintes;
    if (def.ajout) config.blendMode = "ADD";
    const e = scene.add.particles(0, 0, def.texture, config).setDepth(profondeur);
    e.def = def;
    e.reserve = 0;
    return e;
}

function emettreTrainee(e, x1, x2, y, delta, intensite = 1) {
    if (!e || !e.active) return;
    e.reserve += (delta / 1000) * e.def.debit * intensite;
    let n = 0;
    while (e.reserve >= 1 && n < 12) {
        e.emitParticleAt(Phaser.Math.FloatBetween(x1, x2), y);
        e.reserve -= 1;
        n += 1;
    }
}

function dessinerApercuTheme(ctx, s, id) {
    const theme = THEMES_PIECES[id] || THEMES_PIECES.noel;
    const pieces = [
        ["I", [[0, 3], [1, 3], [2, 3], [3, 3]]],
        ["O", [[4, 2], [5, 2], [4, 3], [5, 3]]],
        ["L", [[6, 1], [6, 2], [6, 3], [7, 3]]],
        ["J", [[0, 1], [0, 2], [1, 2], [2, 2]]],
        ["T", [[2, 1], [3, 1], [4, 1], [3, 2]]],
    ];
    pieces.forEach(([type, cellules]) => {
        const p = { ...PAPIERS_NOEL[type], ...(theme.papiers[type] || {}) };
        const rel = cellules.map(([x, y]) => ({ x, y }));
        rel.forEach((c) => dessinerCase(ctx, s, p, masqueDans(rel, c.x, c.y), c.x * s, c.y * s));
        const n = rel[type === "O" ? 0 : 1];
        if (p.ruban) dessinerNoeud(ctx, s, p.ruban, n.x * s + s / 2, n.y * s + s / 2);
    });
}

const MenuBoutique = {
    creerBourse() {
        const { W, k } = this;
        const w = 118 * k, h = 36 * k, x = W - 72 * k - w, y = 28 * k;
        const g = this.add.graphics();
        g.fillStyle(0x000000, 0.3);
        g.fillRoundedRect(-w / 2, -h / 2 + 3 * k, w, h, h / 2);
        g.fillStyle(0x0d1d38, 0.92);
        g.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
        g.lineStyle(2 * k, 0xf4c95d, 0.9);
        g.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
        const icone = this.add.image(-w / 2 + 19 * k, 0, textureOr(this, 26 * k));
        const texte = this.add.text(w / 2 - 14 * k, 1 * k, "", this.titre(20, "#ffe27a")).setOrigin(1, 0.5);
        this.bourse = this.add.container(x + w / 2, y, [g, icone, texte]).setDepth(50).setSize(w, h)
            .setInteractive({ useHandCursor: true });
        this.bourse.texte = texte;
        this.bourse.icone = icone;
        this.bourse.on("pointerdown", (p, lx, ly, e) => {
            e.stopPropagation();
            if (this.dialogue || this.panneau) return;
            this.sons.clic();
            this.ouvrirBoutique();
        });
        this.tweens.add({ targets: icone, scaleX: { from: 1, to: 0.15 }, duration: 380, yoyo: true, repeat: -1, repeatDelay: 2600, ease: "Sine.easeInOut" });
        this.majBourse();
    },

    majBourse() {
        if (this.bourse) this.bourse.texte.setText(formaterNombre(lireOr()));
    },

    ouvrirReglages() {
        if (this.panneau || this.dialogue) return;
        const { W, k } = this;
        const p = this.ouvrirPanneau(520, 500);
        const fermer = () => {
            this.reglage = null;
            this.boutonSonPanneau = null;
            p.fermer();
            this.appliquerApparence();
        };
        p.principal = p.echap = fermer;
        p.ajouter(this.add.text(W / 2, p.y + 40 * k, "Réglages", this.titre(34)).setOrigin(0.5));
        this.creerReglette(p, p.y + 96 * k, "Musique", this.volumes.musique, (v) => this.reglerVolume("musique", v));
        this.creerReglette(p, p.y + 144 * k, "Bruitages", this.volumes.effets,
            (v) => this.reglerVolume("effets", v), () => this.sons.cloche && this.sons.pret() && this.sons.cloche(1047, 0, 0.4, 0.2));
        this.boutonSonPanneau = p.ajouter(this.creerBouton(W / 2, p.y + 196 * k, this.texteSon(), () => this.basculerSon(), { largeur: 230, hauteur: 40, taille: 17 }));
        const g = p.ajouter(this.add.graphics());
        g.lineStyle(1.5 * k, 0x9fc6ea, 0.25);
        g.lineBetween(p.x + 40 * k, p.y + 236 * k, p.x + p.w - 40 * k, p.y + 236 * k);
        p.ajouter(this.add.text(W / 2, p.y + 262 * k, "Apparence", this.titre(24)).setOrigin(0.5));
        this.creerSelecteur(p, p.y + 310 * k, "themes", "Cadeaux");
        this.creerSelecteur(p, p.y + 362 * k, "trainees", "Traînée");
        p.ajouter(this.creerBouton(W / 2 - 100 * k, p.y + p.h - 40 * k, "Boutique", () => {
            fermer();
            this.ouvrirBoutique("themes", () => this.ouvrirReglages());
        }, { largeur: 170, couleur: 0xe0a225 }));
        p.ajouter(this.creerBouton(W / 2 + 100 * k, p.y + p.h - 40 * k, "Retour", fermer, { largeur: 170, principal: true }));
    },

    creerSelecteur(p, y, rayon, libelle) {
        const { W, k } = this;
        const r = RAYONS_BOUTIQUE[rayon];
        p.ajouter(this.add.text(W / 2 - 200 * k, y, libelle, this.style(18)).setOrigin(0, 0.5));
        const nom = p.ajouter(this.add.text(W / 2 + 80 * k, y, "", this.style(18, "#ffe27a", { fontStyle: "700" })).setOrigin(0.5));
        const majNom = () => {
            const c = lireCosmetiques();
            nom.setText(r.liste[c[r.cle]].nom);
        };
        const changer = (sens) => {
            const c = lireCosmetiques();
            const liste = Object.keys(r.liste).filter((id) => c[r.possedes].includes(id));
            const i = liste.indexOf(c[r.cle]);
            c[r.cle] = liste[(i + sens + liste.length) % liste.length];
            ecrireCosmetiques(c);
            majNom();
            this.tweens.add({ targets: nom, scale: { from: 1.25, to: 1 }, duration: 260, ease: "Back.easeOut" });
            if (liste.length < 2) this.annonce(W / 2 + 80 * k, y - 26 * k, "Achète-en d'autres à la boutique !", "#9fd8ff", 15);
        };
        p.ajouter(this.creerBouton(W / 2 - 50 * k, y, "‹", () => changer(-1), { largeur: 44, hauteur: 36, taille: 24, couleur: 0x35608f }));
        p.ajouter(this.creerBouton(W / 2 + 210 * k, y, "›", () => changer(1), { largeur: 44, hauteur: 36, taille: 24, couleur: 0x35608f }));
        majNom();
    },

    appliquerApparence() {
        if (lireCosmetiques().theme === themeDesTextures) return;
        this.depart = true;
        this.cameras.main.fadeOut(200, 5, 11, 22);
        this.cameras.main.once("camerafadeoutcomplete", () => {
            this.scene.restart({ ...this.donnees, histoire: false, calme: true, choixMode: this.choixMode });
        });
    },

    ouvrirBoutique(rayon = "themes", ensuite = null) {
        if (this.panneau || this.dialogue) return;
        const { W, k } = this;
        const p = this.ouvrirPanneau(820, 540);
        const fermer = () => {
            this.apercusTrainee = [];
            p.fermer();
            this.majBourse();
            if (ensuite) ensuite();
            else this.appliquerApparence();
        };
        p.principal = p.echap = fermer;
        p.ajouter(this.add.text(W / 2, p.y + 40 * k, "La boutique de Glaçon", this.titre(34)).setOrigin(0.5));
        const bx = p.x + p.w - 96 * k, by = p.y + 42 * k;
        const g = p.ajouter(this.add.graphics());
        g.fillStyle(0x0a1730, 0.9);
        g.fillRoundedRect(bx - 62 * k, by - 18 * k, 124 * k, 36 * k, 18 * k);
        g.lineStyle(2 * k, 0xf4c95d, 0.9);
        g.strokeRoundedRect(bx - 62 * k, by - 18 * k, 124 * k, 36 * k, 18 * k);
        p.ajouter(this.add.image(bx - 42 * k, by, textureOr(this, 26 * k)));
        const solde = p.ajouter(this.add.text(bx + 48 * k, by + 1 * k, "", this.titre(20, "#ffe27a")).setOrigin(1, 0.5));
        p.ajouter(this.add.text(p.x + 34 * k, p.y + p.h - 34 * k, "Gagne des pièces d'or\ndans Ton Kaizen !", this.style(14, "#9fc6ea", { fontStyle: "500" })).setOrigin(0, 0.5));
        const onglets = {};
        let contenu = [];
        const remplir = (choix) => {
            rayon = choix;
            contenu.forEach((o) => o.destroy());
            contenu = [];
            this.apercusTrainee = [];
            solde.setText(formaterNombre(lireOr()));
            Object.entries(onglets).forEach(([id, b]) => b.changerCouleur(id === rayon ? 0xd83445 : 0x35608f));
            const r = RAYONS_BOUTIQUE[rayon];
            const c = lireCosmetiques();
            const articles = Object.entries(r.liste);
            const cols = articles.length > 6 ? 4 : 3;
            const largeur = cols === 4 ? 182 : 240;
            articles.forEach(([id, def], i) => {
                const x = W / 2 + ((i % cols) - (cols - 1) / 2) * (largeur + 14) * k;
                const y = p.y + 218 * k + Math.floor(i / cols) * 176 * k;
                contenu.push(...this.creerArticle(p, x, y, largeur, rayon, id, def, c, (article) => {
                    this.acheterOuEquiper(rayon, id, def, article, () => remplir(rayon));
                }));
            });
        };
        Object.entries(RAYONS_BOUTIQUE).forEach(([id, r], i) => {
            onglets[id] = p.ajouter(this.creerBouton(W / 2 + (i - 0.5) * 210 * k, p.y + 96 * k, r.titre, () => remplir(id),
                { largeur: 190, hauteur: 38, taille: 17 }));
        });
        p.ajouter(this.creerBouton(W / 2, p.y + p.h - 34 * k, "Retour", fermer, { largeur: 180, principal: true }));
        remplir(rayon);
    },

    creerArticle(p, x, y, largeur, rayon, id, def, c, choisir) {
        const { k } = this;
        const r = RAYONS_BOUTIQUE[rayon];
        const w = largeur * k, h = 162 * k;
        const possede = c[r.possedes].includes(id);
        const equipe = c[r.cle] === id;
        const objets = [];
        const g = p.ajouter(this.add.graphics());
        g.fillStyle(0x0a1730, 0.88);
        g.fillRoundedRect(x - w / 2, y - h / 2, w, h, 16 * k);
        g.lineStyle((equipe ? 3 : 1.5) * k, equipe ? 0x6cf09a : 0x9fc6ea, equipe ? 1 : 0.3);
        g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 16 * k);
        objets.push(g);
        if (rayon === "themes") {
            const s = Math.round(16 * k);
            const cle = textureCanvas(this, `apercu-theme-${id}-${s}`, 8 * s, 4 * s, (ctx) => dessinerApercuTheme(ctx, s, id));
            objets.push(p.ajouter(this.add.image(x, y - 32 * k, cle)));
        } else {
            const e = creerTrainee(this, 62, id);
            if (e) objets.push(p.ajouter(e));
            const cadeau = p.ajouter(this.add.image(x, y - 24 * k, texturePiece(this, "T", Math.round(16 * k)).cle));
            this.tweens.add({ targets: cadeau, y: y - 44 * k, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
            objets.push(cadeau);
            if (e) this.apercusTrainee.push({ e, cadeau });
        }
        objets.push(p.ajouter(this.add.text(x, y + 22 * k, def.nom, this.style(17, "#ffffff", { fontStyle: "700" })).setOrigin(0.5)));
        let bouton;
        if (equipe) {
            objets.push(p.ajouter(this.add.text(x, y + 56 * k, "✓ Équipé", this.style(16, "#6cf09a", { fontStyle: "700" })).setOrigin(0.5)));
        } else if (possede) {
            bouton = p.ajouter(this.creerBouton(x, y + 56 * k, "Équiper", () => choisir(article), { largeur: 130, hauteur: 34, taille: 16 }));
        } else {
            const assez = lireOr() >= def.prix;
            bouton = p.ajouter(this.creerBouton(x + 4 * k, y + 56 * k, formaterNombre(def.prix), () => choisir(article),
                { largeur: 130, hauteur: 34, taille: 17, couleur: assez ? 0xe0a225 : 0x5b6270 }));
            const icone = this.add.image(-40 * k, -1 * k, textureOr(this, 20 * k));
            bouton.add(icone);
            bouton.texte.x += 10 * k;
        }
        if (bouton) objets.push(bouton);
        const article = { x, y, objets, bouton };
        return objets;
    },

    acheterOuEquiper(rayon, id, def, article, rafraichir) {
        const { k } = this;
        const r = RAYONS_BOUTIQUE[rayon];
        const c = lireCosmetiques();
        if (!c[r.possedes].includes(id)) {
            if (!depenserOr(def.prix)) {
                const manque = def.prix - lireOr();
                this.annonce(article.x, article.y - 70 * k, `Il te manque ${formaterNombre(manque)} pièces`, "#ff9aa5", 16).setDepth(70);
                const bouton = article.bouton;
                if (bouton) {
                    if (bouton.xBase === undefined) bouton.xBase = bouton.x;
                    if (bouton.secousse) bouton.secousse.stop();
                    bouton.x = bouton.xBase;
                    bouton.secousse = this.tweens.add({
                        targets: bouton, x: { from: bouton.xBase - 6 * k, to: bouton.xBase + 6 * k }, duration: 50, yoyo: true, repeat: 3,
                        onComplete: () => { bouton.x = bouton.xBase; },
                        onStop: () => { bouton.x = bouton.xBase; },
                    });
                }
                return;
            }
            c[r.possedes].push(id);
            this.sons.niveau();
            this.eclat(article.x, article.y - 20 * k, COULEURS_AMPOULES, 30, 1).setDepth(70);
            this.annonce(article.x, article.y - 70 * k, "Acheté !", "#6cf09a", 20).setDepth(70);
        } else {
            this.sons.clic();
        }
        c[r.cle] = id;
        ecrireCosmetiques(c);
        this.majBourse();
        rafraichir();
    },

    animerApercusTrainee(delta) {
        (this.apercusTrainee || []).forEach(({ e, cadeau }) => {
            if (!e.active || !cadeau.active) return;
            const w = cadeau.displayWidth / 2;
            emettreTrainee(e, cadeau.x - w, cadeau.x + w, cadeau.y - cadeau.displayHeight / 2, delta, 1.2);
        });
    },
};
