"use strict";

const NOEL_POLICE = "Fredoka, 'Trebuchet MS', 'Segoe UI', sans-serif";
const NOEL_TITRE = "'Lilita One', Fredoka, 'Trebuchet MS', sans-serif";
const POLICES_URL = "https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Lilita+One&display=swap";
const CLE_MUSIQUE = "pile-noel-musique";
const MUSIQUE_FICHIER = "musique.mp3";
const LOGO_FICHIER = "logo.webp";
const CLE_VOLUMES = "pile-noel-volumes";
const CLE_SON = "pile-noel-son";
const CLE_DERNIER_NOM = "pile-noel-dernier-nom";
const ATTENUATION_PAUSE = 0.35;
const TAILLE_CLASSEMENT = 5;
const COULEURS_AMPOULES = [0xff4b4b, 0xffd166, 0x5ee08a, 0x6cc4ff, 0xc78bff];

const DIFFICULTES = {
    facile: {
        nom: "Facile",
        classique: { niveauDepart: 1, vitesse: 1.6, vitesseMin: 110, charbon: 0, texte: "Les cadeaux tombent doucement." },
        tour: { plateforme: 7, hauteur: 8, vitesse: 70, vent: false, vies: 4, texte: "Grande cheminée, tour basse." },
    },
    moyen: {
        nom: "Moyen",
        classique: { niveauDepart: 1, vitesse: 1, vitesseMin: 45, charbon: 0, texte: "Ça accélère à chaque niveau." },
        tour: { plateforme: 5.5, hauteur: 11, vitesse: 90, vent: false, vies: 3, texte: "Une tour plus haute." },
    },
    difficile: {
        nom: "Difficile",
        classique: { niveauDepart: 5, vitesse: 0.85, vitesseMin: 22, charbon: 22000, texte: "Rapide, et du charbon remonte !" },
        tour: { plateforme: 4.5, hauteur: 13, vitesse: 110, vent: true, vies: 3, texte: "Petite cheminée et coups de vent !" },
    },
};

const DECORS_NIVEAUX = [
    { depuis: 1, nom: "atelier", titre: "L'atelier", phrase: "On commence dans l'atelier, bien au chaud !" },
    { depuis: 4, nom: "foret", titre: "La forêt enneigée", phrase: "On sort de l'atelier ! Il neige fort dans la forêt." },
    { depuis: 7, nom: "village", titre: "Les toits du village", phrase: "Les toits du village… Chut, tout le monde dort !" },
    { depuis: 10, nom: "aurore", titre: "Le pôle Nord", phrase: "Le pôle Nord ! Regarde ces lumières dans le ciel !" },
];

function decorPourNiveau(niveau) {
    let choisi = DECORS_NIVEAUX[0];
    DECORS_NIVEAUX.forEach((d) => { if (niveau >= d.depuis) choisi = d; });
    return choisi;
}

function lireStockage(cle, defaut) {
    try {
        const valeur = localStorage.getItem(cle);
        return valeur === null ? defaut : JSON.parse(valeur);
    } catch (e) {
        return defaut;
    }
}

function ecrireStockage(cle, valeur) {
    try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch (e) { }
}

function formaterTemps(ms) {
    const dixiemes = Math.floor(ms / 100);
    const minutes = Math.floor(dixiemes / 600);
    const secondes = Math.floor(dixiemes / 10) % 60;
    return `${minutes}:${String(secondes).padStart(2, "0")}.${dixiemes % 10}`;
}

function formaterNombre(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

function lireVolumes() {
    const lu = lireStockage(CLE_VOLUMES, {}) || {};
    const propre = (v, defaut) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : defaut);
    return { musique: propre(lu.musique, 0.45), effets: propre(lu.effets, 0.5) };
}

const NOMS_MODES = { classique: "Pile classique", tour: "Tour de cadeaux", kaizen: "Ton Kaizen" };
const SCENES_MODES = { classique: "pile-classique", tour: "pile-tour", kaizen: "pile-kaizen" };

function cleClassement(mode, difficulte) {
    return `pile-noel-classement-${mode}-${difficulte}`;
}

function auMoinsAussiBon(mode, a, b) {
    return mode === "tour" ? a.temps <= b.temps : a.score >= b.score;
}

function lireClassement(mode, difficulte) {
    const liste = lireStockage(cleClassement(mode, difficulte), []);
    if (!Array.isArray(liste)) return [];
    const valide = (e) => e && typeof e.nom === "string"
        && (mode === "tour" ? Number.isFinite(e.temps) : Number.isFinite(e.score));
    return liste.filter(valide)
        .sort((a, b) => (mode === "tour" ? a.temps - b.temps : b.score - a.score))
        .slice(0, TAILLE_CLASSEMENT);
}

function rangDansClassement(mode, difficulte, entree) {
    const rang = lireClassement(mode, difficulte).filter((e) => auMoinsAussiBon(mode, e, entree)).length;
    return rang < TAILLE_CLASSEMENT ? rang : -1;
}

function ajouterAuClassement(mode, difficulte, entree) {
    const liste = lireClassement(mode, difficulte);
    liste.push(entree);
    liste.sort((a, b) => (mode === "tour" ? a.temps - b.temps : b.score - a.score));
    const garde = liste.slice(0, TAILLE_CLASSEMENT);
    ecrireStockage(cleClassement(mode, difficulte), garde);
    return garde.indexOf(entree);
}

function textureCanvas(scene, cle, largeur, hauteur, dessiner) {
    if (scene.textures.exists(cle)) return cle;
    const tex = scene.textures.createCanvas(cle, Math.max(1, Math.ceil(largeur)), Math.max(1, Math.ceil(hauteur)));
    dessiner(tex.getContext(), largeur, hauteur);
    tex.refresh();
    return cle;
}

function chargerPolices() {
    if (chargerPolices.promesse) return chargerPolices.promesse;
    let feuille = document.querySelector(`link[href="${POLICES_URL}"]`);
    let pret = Promise.resolve();
    if (!feuille) {
        feuille = document.createElement("link");
        feuille.rel = "stylesheet";
        feuille.href = POLICES_URL;
        pret = new Promise((ok) => {
            feuille.onload = ok;
            feuille.onerror = ok;
        });
        document.head.appendChild(feuille);
    }
    const polices = pret.then(() => Promise.all(["500 20px Fredoka", "600 20px Fredoka", "700 20px Fredoka", "20px 'Lilita One'"]
        .map((f) => document.fonts.load(f)))).catch(() => null);
    chargerPolices.promesse = Promise.race([polices, new Promise((ok) => setTimeout(ok, 3500))]);
    return chargerPolices.promesse;
}

chargerPolices();

function insecable(texte) {
    return String(texte).replace(/ ([!?:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");
}

function versHex(n) {
    return `#${n.toString(16).padStart(6, "0")}`;
}

function alea(graine) {
    let v = (Math.abs(Math.floor(graine)) % 2147483646) + 1;
    return () => (v = (v * 16807) % 2147483647) / 2147483647;
}

function couleurHex(css) {
    return parseInt(css.replace("#", ""), 16);
}

function rectArrondi(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

const TYPES_PIECES = ["I", "O", "T", "S", "Z", "J", "L"];
const FORMES = {
    I: [[0, 1], [1, 1], [2, 1], [3, 1]],
    O: [[1, 0], [2, 0], [1, 1], [2, 1]],
    T: [[1, 0], [0, 1], [1, 1], [2, 1]],
    S: [[1, 0], [2, 0], [0, 1], [1, 1]],
    Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
    J: [[0, 0], [0, 1], [1, 1], [2, 1]],
    L: [[2, 0], [0, 1], [1, 1], [2, 1]],
};
const TAILLE_BOITE = { I: 4, O: 4, T: 3, S: 3, Z: 3, J: 3, L: 3 };
const DECALAGES = {
    "01": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    "10": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    "12": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    "21": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    "23": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    "32": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    "30": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    "03": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};
const DECALAGES_I = {
    "01": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    "10": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    "12": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
    "21": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    "23": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    "32": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    "30": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    "03": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};

function cellulesPiece(type, rotation) {
    let cellules = FORMES[type].map(([x, y]) => ({ x, y }));
    if (type === "O") return cellules;
    const n = TAILLE_BOITE[type];
    const tours = ((rotation % 4) + 4) % 4;
    for (let r = 0; r < tours; r++) cellules = cellules.map(({ x, y }) => ({ x: n - 1 - y, y: x }));
    return cellules;
}

function masqueDans(cellules, x, y) {
    const a = (dx, dy) => cellules.some((c) => c.x === x + dx && c.y === y + dy);
    return (a(0, -1) ? 1 : 0) | (a(1, 0) ? 2 : 0) | (a(0, 1) ? 4 : 0) | (a(-1, 0) ? 8 : 0);
}

function indexNoeud(type) {
    const cellules = cellulesPiece(type, 0);
    let meilleur = 0, max = -1;
    cellules.forEach((c, i) => {
        const m = masqueDans(cellules, c.x, c.y);
        const n = [1, 2, 4, 8].filter((b) => m & b).length;
        if (n > max) { max = n; meilleur = i; }
    });
    return meilleur;
}

class SacDeCadeaux {
    constructor() {
        this.reste = [];
    }
    suivant() {
        if (!this.reste.length) this.reste = Phaser.Utils.Array.Shuffle([...TYPES_PIECES]);
        return this.reste.pop();
    }
}

const PAPIERS = {
    I: { papier: "#3fa7e0", clair: "#86d3f7", fonce: "#1d6699", ruban: "#fbf6ea", motif: "flocons" },
    O: { papier: "#f0b93f", clair: "#ffe08a", fonce: "#a87410", ruban: "#d6343f", motif: "etoiles" },
    T: { papier: "#8b5cd6", clair: "#bc9cf2", fonce: "#55338f", ruban: "#f4c95d", motif: "pois" },
    S: { papier: "#2fa564", clair: "#74d99d", fonce: "#186a3c", ruban: "#f4c95d", motif: "rayures" },
    Z: { papier: "#e0414c", clair: "#ff8a92", fonce: "#962330", ruban: "#fbf6ea", motif: "sucre" },
    J: { papier: "#3563c9", clair: "#7299ee", fonce: "#1c3984", ruban: "#f4c95d", motif: "carreaux" },
    L: { papier: "#f08a2c", clair: "#ffb874", fonce: "#a05512", ruban: "#2fa564", motif: "sapins" },
    G: { papier: "#e8b830", clair: "#fff3b8", fonce: "#946c0e", ruban: "#d6343f", motif: "etoiles" },
    X: { papier: "#3b3b46", clair: "#5d5d6a", fonce: "#18181e", ruban: null, motif: "charbon" },
};

function tracerFond(ctx, x1, y1, x2, y2, r) {
    const [rTL, rTR, rBR, rBL] = r;
    ctx.beginPath();
    ctx.moveTo(x1 + rTL, y1);
    ctx.lineTo(x2 - rTR, y1);
    ctx.quadraticCurveTo(x2, y1, x2, y1 + rTR);
    ctx.lineTo(x2, y2 - rBR);
    ctx.quadraticCurveTo(x2, y2, x2 - rBR, y2);
    ctx.lineTo(x1 + rBL, y2);
    ctx.quadraticCurveTo(x1, y2, x1, y2 - rBL);
    ctx.lineTo(x1, y1 + rTL);
    ctx.quadraticCurveTo(x1, y1, x1 + rTL, y1);
    ctx.closePath();
}

function tracerBords(ctx, x1, y1, x2, y2, masque, r) {
    const haut = masque & 1, droite = masque & 2, bas = masque & 4, gauche = masque & 8;
    const [rTL, rTR, rBR, rBL] = r;
    ctx.beginPath();
    if (!haut) { ctx.moveTo(x1 + rTL, y1); ctx.lineTo(x2 - rTR, y1); }
    if (rTR) { ctx.moveTo(x2 - rTR, y1); ctx.quadraticCurveTo(x2, y1, x2, y1 + rTR); }
    if (!droite) { ctx.moveTo(x2, y1 + rTR); ctx.lineTo(x2, y2 - rBR); }
    if (rBR) { ctx.moveTo(x2, y2 - rBR); ctx.quadraticCurveTo(x2, y2, x2 - rBR, y2); }
    if (!bas) { ctx.moveTo(x2 - rBR, y2); ctx.lineTo(x1 + rBL, y2); }
    if (rBL) { ctx.moveTo(x1 + rBL, y2); ctx.quadraticCurveTo(x1, y2, x1, y2 - rBL); }
    if (!gauche) { ctx.moveTo(x1, y2 - rBL); ctx.lineTo(x1, y1 + rTL); }
    if (rTL) { ctx.moveTo(x1, y1 + rTL); ctx.quadraticCurveTo(x1, y1, x1 + rTL, y1); }
    ctx.stroke();
}

function geometrieCase(s, masque, x0, y0, epaisseur) {
    const haut = masque & 1, droite = masque & 2, bas = masque & 4, gauche = masque & 8;
    const e = epaisseur / 2;
    const x1 = x0 + (gauche ? 0 : e), y1 = y0 + (haut ? 0 : e);
    const x2 = x0 + s - (droite ? 0 : e), y2 = y0 + s - (bas ? 0 : e);
    const rayon = s * 0.22;
    const r = [
        !haut && !gauche ? rayon : 0,
        !haut && !droite ? rayon : 0,
        !bas && !droite ? rayon : 0,
        !bas && !gauche ? rayon : 0,
    ];
    return { x1, y1, x2, y2, r };
}

function etoile(ctx, cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const rr = i % 2 ? r * 0.45 : r;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        ctx[i ? "lineTo" : "moveTo"](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath();
}

function dessinerMotif(ctx, motif, x0, y0, s) {
    ctx.save();
    if (motif === "flocons") {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        ctx.lineWidth = Math.max(1, s * 0.045);
        ctx.lineCap = "round";
        for (const [fx, fy, fr] of [[0.3, 0.3, 0.13], [0.72, 0.7, 0.1]]) {
            for (let i = 0; i < 3; i++) {
                const a = (i * Math.PI) / 3;
                ctx.beginPath();
                ctx.moveTo(x0 + s * fx - Math.cos(a) * s * fr, y0 + s * fy - Math.sin(a) * s * fr);
                ctx.lineTo(x0 + s * fx + Math.cos(a) * s * fr, y0 + s * fy + Math.sin(a) * s * fr);
                ctx.stroke();
            }
        }
    } else if (motif === "etoiles") {
        ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
        etoile(ctx, x0 + s * 0.28, y0 + s * 0.3, s * 0.11);
        ctx.fill();
        etoile(ctx, x0 + s * 0.74, y0 + s * 0.72, s * 0.09);
        ctx.fill();
    } else if (motif === "pois") {
        ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
        for (const [fx, fy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75], [0.5, 0.5]]) {
            ctx.beginPath();
            ctx.arc(x0 + s * fx, y0 + s * fy, s * 0.07, 0, Math.PI * 2);
            ctx.fill();
        }
    } else if (motif === "rayures" || motif === "sucre") {
        ctx.strokeStyle = motif === "sucre" ? "rgba(255, 255, 255, 0.42)" : "rgba(255, 255, 255, 0.2)";
        ctx.lineWidth = s * (motif === "sucre" ? 0.14 : 0.1);
        for (let d = -s; d < s * 2; d += s * 0.4) {
            ctx.beginPath();
            ctx.moveTo(x0 + d, y0 + s);
            ctx.lineTo(x0 + d + s, y0);
            ctx.stroke();
        }
    } else if (motif === "carreaux") {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
        ctx.lineWidth = Math.max(1, s * 0.06);
        for (const f of [0.25, 0.75]) {
            ctx.beginPath();
            ctx.moveTo(x0 + s * f, y0);
            ctx.lineTo(x0 + s * f, y0 + s);
            ctx.moveTo(x0, y0 + s * f);
            ctx.lineTo(x0 + s, y0 + s * f);
            ctx.stroke();
        }
    } else if (motif === "sapins") {
        ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
        for (const [fx, fy] of [[0.27, 0.3], [0.73, 0.72]]) {
            ctx.beginPath();
            ctx.moveTo(x0 + s * fx, y0 + s * (fy - 0.13));
            ctx.lineTo(x0 + s * (fx + 0.1), y0 + s * (fy + 0.09));
            ctx.lineTo(x0 + s * (fx - 0.1), y0 + s * (fy + 0.09));
            ctx.closePath();
            ctx.fill();
        }
    } else if (motif === "charbon") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
        for (const [fx, fy, fr] of [[0.3, 0.35, 0.16], [0.68, 0.6, 0.18], [0.4, 0.78, 0.1]]) {
            ctx.beginPath();
            ctx.arc(x0 + s * fx, y0 + s * fy, s * fr, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = "rgba(255, 140, 60, 0.85)";
        for (const [fx, fy] of [[0.22, 0.62], [0.74, 0.28], [0.55, 0.5]]) {
            ctx.beginPath();
            ctx.arc(x0 + s * fx, y0 + s * fy, s * 0.035, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.restore();
}

function dessinerCase(ctx, s, p, masque, x0 = 0, y0 = 0) {
    const epaisseur = Math.max(1.5, s * 0.07);
    const { x1, y1, x2, y2, r } = geometrieCase(s, masque, x0, y0, epaisseur);
    const haut = masque & 1, droite = masque & 2, bas = masque & 4, gauche = masque & 8;
    ctx.save();
    tracerFond(ctx, x1, y1, x2, y2, r);
    ctx.clip();
    const degrade = ctx.createLinearGradient(x0, y0, x0 + s * 0.6, y0 + s);
    degrade.addColorStop(0, p.clair);
    degrade.addColorStop(0.45, p.papier);
    degrade.addColorStop(1, p.fonce);
    ctx.fillStyle = degrade;
    ctx.fillRect(x0, y0, s, s);
    dessinerMotif(ctx, p.motif, x0, y0, s);
    if (p.ruban) {
        const cx = x0 + s / 2, cy = y0 + s / 2, l = s * 0.24;
        const bandes = [];
        if (masque === 0) {
            bandes.push([x0, cy - l / 2, s, l], [cx - l / 2, y0, l, s]);
        } else {
            bandes.push([cx - l / 2, cy - l / 2, l, l]);
            if (haut) bandes.push([cx - l / 2, y0, l, s / 2]);
            if (bas) bandes.push([cx - l / 2, cy, l, s / 2]);
            if (gauche) bandes.push([x0, cy - l / 2, s / 2, l]);
            if (droite) bandes.push([cx, cy - l / 2, s / 2, l]);
        }
        ctx.fillStyle = p.ruban;
        bandes.forEach(([bx, by, bw, bh]) => ctx.fillRect(bx, by, bw, bh));
        ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
        bandes.forEach(([bx, by, bw, bh]) => {
            if (bw < bh) ctx.fillRect(bx + bw * 0.72, by, bw * 0.28, bh);
            else ctx.fillRect(bx, by + bh * 0.72, bw, bh * 0.28);
        });
    }
    if (!haut) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
        ctx.fillRect(x0, y0, s, s * 0.12);
    }
    if (!bas) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
        ctx.fillRect(x0, y0 + s * 0.86, s, s * 0.14);
    }
    ctx.restore();
    ctx.strokeStyle = p.fonce;
    ctx.lineWidth = epaisseur;
    ctx.lineCap = "round";
    tracerBords(ctx, x1, y1, x2, y2, masque, r);
}

function dessinerFantome(ctx, s, masque) {
    const epaisseur = Math.max(1.5, s * 0.08);
    const { x1, y1, x2, y2, r } = geometrieCase(s, masque, 0, 0, epaisseur);
    ctx.save();
    tracerFond(ctx, x1, y1, x2, y2, r);
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
    ctx.lineWidth = epaisseur;
    ctx.lineCap = "round";
    ctx.setLineDash([s * 0.16, s * 0.12]);
    tracerBords(ctx, x1, y1, x2, y2, masque, r);
    ctx.setLineDash([]);
}

function dessinerNoeud(ctx, s, couleur, cx, cy) {
    const t = s * 0.9;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
    ctx.lineWidth = Math.max(1, s * 0.04);
    ctx.fillStyle = couleur;
    for (const sens of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, t * 0.04);
        ctx.lineTo(sens * t * 0.2, t * 0.4);
        ctx.lineTo(sens * t * 0.08, t * 0.36);
        ctx.lineTo(0, t * 0.44);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }
    for (const sens of [-1, 1]) {
        ctx.save();
        ctx.rotate(sens * 0.5);
        ctx.beginPath();
        ctx.ellipse(sens * t * 0.2, -t * 0.04, t * 0.21, t * 0.13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
        ctx.beginPath();
        ctx.ellipse(sens * t * 0.16, -t * 0.03, t * 0.08, t * 0.05, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = couleur;
    }
    ctx.beginPath();
    ctx.arc(0, 0, t * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.beginPath();
    ctx.arc(-t * 0.03, -t * 0.03, t * 0.035, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function creerTexturesCases(scene, s) {
    Object.entries(PAPIERS).forEach(([id, p]) => {
        for (let m = 0; m < 16; m++) {
            textureCanvas(scene, `case-${id}-${m}-${s}`, s, s, (ctx) => dessinerCase(ctx, s, p, m));
        }
        if (p.ruban) {
            textureCanvas(scene, `noeud-${id}-${s}`, s, s, (ctx) => dessinerNoeud(ctx, s, p.ruban, s / 2, s / 2));
        }
    });
    for (let m = 0; m < 16; m++) {
        textureCanvas(scene, `fantome-${m}-${s}`, s, s, (ctx) => dessinerFantome(ctx, s, m));
    }
}

function texturePiece(scene, type, s, dore = false) {
    const id = dore ? "G" : type;
    const brut = cellulesPiece(type, 0);
    const minX = Math.min(...brut.map((c) => c.x)), minY = Math.min(...brut.map((c) => c.y));
    const cellules = brut.map((c) => ({ x: c.x - minX, y: c.y - minY }));
    const largeur = (Math.max(...cellules.map((c) => c.x)) + 1) * s;
    const hauteur = (Math.max(...cellules.map((c) => c.y)) + 1) * s;
    const cle = `piece-${id}-${type}-${s}`;
    textureCanvas(scene, cle, largeur, hauteur, (ctx) => {
        cellules.forEach((c) => dessinerCase(ctx, s, PAPIERS[id], masqueDans(cellules, c.x, c.y), c.x * s, c.y * s));
        const n = cellules[indexNoeud(type)];
        dessinerNoeud(ctx, s, PAPIERS[id].ruban, n.x * s + s / 2, n.y * s + s / 2);
    });
    return { cle, cellules, largeur, hauteur };
}

function creerTexturesCommunes(scene) {
    const k = scene.k;
    textureCanvas(scene, "flocon", 16, 16, (ctx) => {
        const g = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
        g.addColorStop(0, "rgba(255, 255, 255, 1)");
        g.addColorStop(0.45, "rgba(255, 255, 255, 0.85)");
        g.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 16, 16);
    });
    textureCanvas(scene, "confetti", 8, 5, (ctx) => {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, 8, 5);
    });
    textureCanvas(scene, "etincelle", 24, 24, (ctx) => {
        const g = ctx.createRadialGradient(12, 12, 0, 12, 12, 12);
        g.addColorStop(0, "rgba(255, 255, 255, 1)");
        g.addColorStop(0.3, "rgba(255, 246, 200, 0.6)");
        g.addColorStop(1, "rgba(255, 240, 180, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 24, 24);
        ctx.fillStyle = "#ffffff";
        etoile(ctx, 12, 12, 11);
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.moveTo(12, 0); ctx.lineTo(13.5, 10.5); ctx.lineTo(24, 12); ctx.lineTo(13.5, 13.5);
        ctx.lineTo(12, 24); ctx.lineTo(10.5, 13.5); ctx.lineTo(0, 12); ctx.lineTo(10.5, 10.5);
        ctx.closePath();
        ctx.fill();
    });
    textureCanvas(scene, "lueur", 64, 64, (ctx) => {
        const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, "rgba(255, 255, 255, 0.9)");
        g.addColorStop(0.35, "rgba(255, 255, 255, 0.35)");
        g.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
    });
    textureCanvas(scene, "goutte", 14, 20, (ctx) => {
        ctx.fillStyle = "#8fd3ff";
        ctx.strokeStyle = "#2a6f9e";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(7, 1);
        ctx.quadraticCurveTo(13, 11, 12, 14);
        ctx.arc(7, 14, 5, 0, Math.PI);
        ctx.quadraticCurveTo(1, 11, 7, 1);
        ctx.fill();
        ctx.stroke();
    });
    const tb = Math.round(16 * k);
    textureCanvas(scene, `ampoule-${tb}`, tb, tb * 1.4, (ctx, w, h) => {
        ctx.fillStyle = "#3a3a3a";
        ctx.fillRect(w * 0.3, 0, w * 0.4, h * 0.22);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.ellipse(w / 2, h * 0.6, w * 0.38, h * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
        ctx.beginPath();
        ctx.ellipse(w * 0.4, h * 0.5, w * 0.1, h * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
    });
    const tracerCoeur = (ctx, w) => {
        ctx.beginPath();
        ctx.moveTo(w / 2, w * 0.86);
        ctx.bezierCurveTo(w * 0.04, w * 0.56, w * 0.08, w * 0.1, w / 2, w * 0.3);
        ctx.bezierCurveTo(w * 0.92, w * 0.1, w * 0.96, w * 0.56, w / 2, w * 0.86);
        ctx.closePath();
    };
    const peindreCoeur = (ctx, w) => {
        const fond = ctx.createRadialGradient(w * 0.38, w * 0.36, w * 0.04, w / 2, w * 0.5, w * 0.5);
        fond.addColorStop(0, "#ff9aa6");
        fond.addColorStop(0.55, "#ff4d63");
        fond.addColorStop(1, "#c51f37");
        tracerCoeur(ctx, w);
        ctx.fillStyle = fond;
        ctx.fill();
        ctx.strokeStyle = "#6e1222";
        ctx.lineWidth = w * 0.07;
        ctx.stroke();
        ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
        ctx.beginPath();
        ctx.ellipse(w * 0.32, w * 0.36, w * 0.09, w * 0.055, -0.6, 0, Math.PI * 2);
        ctx.fill();
    };
    const fente = [[0.5, 0], [0.43, 0.3], [0.57, 0.44], [0.45, 0.6], [0.55, 0.74], [0.5, 1]];
    [Math.round(34 * k), Math.round(40 * k)].forEach((tc) => {
        textureCanvas(scene, `coeur-${tc}`, tc, tc, (ctx, w) => peindreCoeur(ctx, w));
        textureCanvas(scene, `coeur-vide-${tc}`, tc, tc, (ctx, w) => {
            tracerCoeur(ctx, w);
            ctx.fillStyle = "rgba(8, 16, 34, 0.6)";
            ctx.fill();
            ctx.strokeStyle = "rgba(170, 200, 235, 0.6)";
            ctx.lineWidth = w * 0.06;
            ctx.stroke();
        });
        ["g", "d"].forEach((cote) => {
            textureCanvas(scene, `coeur-${cote}-${tc}`, tc, tc, (ctx, w) => {
                const xb = cote === "g" ? 0 : w;
                ctx.save();
                ctx.beginPath();
                ctx.moveTo(xb, 0);
                fente.forEach(([fx, fy]) => ctx.lineTo(fx * w, fy * w));
                ctx.lineTo(xb, w);
                ctx.closePath();
                ctx.clip();
                peindreCoeur(ctx, w);
                ctx.restore();
            });
        });
    });
    const tcoul = Math.round(170 * k);
    textureCanvas(scene, `traineau-couleur-${tcoul}`, tcoul, tcoul * 0.56, (ctx, w, h) => dessinerTraineauCouleur(ctx, w, h));
    const tp = Math.round(300 * k);
    textureCanvas(scene, `pere-noel-${tp}`, tp, tp * 0.29, (ctx, w) => dessinerPereNoel(ctx, w));
    const tt = Math.round(220 * k);
    textureCanvas(scene, `traineau-${tt}`, tt, tt * 0.42, (ctx, w, h) => {
        const u = w / 220;
        ctx.fillStyle = "#1a1330";
        ctx.strokeStyle = "rgba(244, 201, 93, 0.85)";
        ctx.lineWidth = 1.5 * u;
        ctx.lineCap = "round";
        const renne = (x, y) => {
            ctx.beginPath();
            ctx.ellipse(x, y, 16 * u, 8 * u, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(x + 17 * u, y - 10 * u, 6 * u, 5 * u, -0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(x + 13 * u, y - 6 * u);
            ctx.lineTo(x + 16 * u, y - 10 * u);
            ctx.lineWidth = 5 * u;
            ctx.strokeStyle = "#1a1330";
            ctx.stroke();
            ctx.lineWidth = 2 * u;
            ctx.beginPath();
            ctx.moveTo(x + 15 * u, y - 14 * u); ctx.lineTo(x + 12 * u, y - 24 * u); ctx.lineTo(x + 8 * u, y - 26 * u);
            ctx.moveTo(x + 13 * u, y - 20 * u); ctx.lineTo(x + 17 * u, y - 25 * u);
            ctx.stroke();
            ctx.lineWidth = 2.5 * u;
            for (const [lx, sens] of [[-11, -1], [-6, 1], [7, -1], [12, 1]]) {
                ctx.beginPath();
                ctx.moveTo(x + lx * u, y + 5 * u);
                ctx.lineTo(x + (lx + sens * 4) * u, y + 17 * u);
                ctx.stroke();
            }
        };
        renne(150 * u, 40 * u);
        renne(195 * u, 32 * u);
        ctx.strokeStyle = "#1a1330";
        ctx.lineWidth = 1.5 * u;
        ctx.beginPath();
        ctx.moveTo(95 * u, 50 * u); ctx.lineTo(140 * u, 42 * u); ctx.lineTo(185 * u, 34 * u);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(10 * u, 50 * u);
        ctx.quadraticCurveTo(8 * u, 74 * u, 40 * u, 74 * u);
        ctx.lineTo(96 * u, 74 * u);
        ctx.quadraticCurveTo(112 * u, 72 * u, 100 * u, 46 * u);
        ctx.lineTo(90 * u, 60 * u);
        ctx.lineTo(24 * u, 60 * u);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 3 * u;
        ctx.beginPath();
        ctx.moveTo(4 * u, 84 * u);
        ctx.lineTo(104 * u, 84 * u);
        ctx.quadraticCurveTo(116 * u, 84 * u, 114 * u, 74 * u);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(30 * u, 74 * u); ctx.lineTo(30 * u, 84 * u);
        ctx.moveTo(80 * u, 74 * u); ctx.lineTo(80 * u, 84 * u);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(62 * u, 44 * u, 14 * u, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(52 * u, 34 * u);
        ctx.quadraticCurveTo(62 * u, 12 * u, 80 * u, 20 * u);
        ctx.lineTo(72 * u, 34 * u);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(30 * u, 46 * u, 12 * u, 0, Math.PI * 2);
        ctx.rect(20 * u, 34 * u, 20 * u, 16 * u);
        ctx.fill();
        ctx.strokeStyle = "rgba(244, 201, 93, 0.8)";
        ctx.lineWidth = 1.5 * u;
        ctx.beginPath();
        ctx.moveTo(10 * u, 52 * u);
        ctx.quadraticCurveTo(8 * u, 74 * u, 40 * u, 74 * u);
        ctx.lineTo(96 * u, 74 * u);
        ctx.stroke();
    });
}

function dessinerCadreCanvas(ctx, x, y, w, h, r, k, neige) {
    const hasard = alea(w * 31 + h * 17 + r);
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
    ctx.shadowBlur = 14 * k;
    ctx.shadowOffsetY = 6 * k;
    rectArrondi(ctx, x, y, w, h, r);
    ctx.fillStyle = "#13223f";
    ctx.fill();
    ctx.restore();
    const fond = ctx.createLinearGradient(0, y, 0, y + h);
    fond.addColorStop(0, "rgba(40, 66, 114, 0.97)");
    fond.addColorStop(1, "rgba(18, 30, 60, 0.97)");
    rectArrondi(ctx, x, y, w, h, r);
    ctx.fillStyle = fond;
    ctx.fill();
    ctx.save();
    rectArrondi(ctx, x, y, w, h, r);
    ctx.clip();
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    const n = Math.round((w * h) / (1400 * k * k));
    for (let i = 0; i < n; i++) {
        etoile(ctx, x + hasard() * w, y + hasard() * h, (1.5 + hasard() * 2.5) * k);
        ctx.fill();
    }
    const reflet = ctx.createLinearGradient(0, y, 0, y + 44 * k);
    reflet.addColorStop(0, "rgba(170, 215, 255, 0.2)");
    reflet.addColorStop(1, "rgba(170, 215, 255, 0)");
    ctx.fillStyle = reflet;
    ctx.fillRect(x, y, w, 44 * k);
    ctx.restore();
    ctx.lineWidth = 3 * k;
    ctx.strokeStyle = "#0a1326";
    rectArrondi(ctx, x, y, w, h, r);
    ctx.stroke();
    ctx.lineWidth = 2 * k;
    ctx.strokeStyle = "rgba(170, 215, 255, 0.5)";
    rectArrondi(ctx, x + 3 * k, y + 3 * k, w - 6 * k, h - 6 * k, Math.max(2, r - 3 * k));
    ctx.stroke();
    ctx.setLineDash([6 * k, 5 * k]);
    ctx.lineWidth = 1.6 * k;
    ctx.strokeStyle = "rgba(244, 201, 93, 0.62)";
    rectArrondi(ctx, x + 8 * k, y + 8 * k, w - 16 * k, h - 16 * k, Math.max(2, r - 7 * k));
    ctx.stroke();
    ctx.setLineDash([]);
    if (!neige) return;
    const hN = Math.min(13 * k, h * 0.16);
    const e = 2 * k;
    const haut = y - e - hN * 0.3;
    const rr = Math.min(r + e, w / 2);
    const pointes = [];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - e, y + r * 0.9);
    ctx.arcTo(x - e, haut, x + rr, haut, rr);
    ctx.lineTo(x + w + e - rr, haut);
    ctx.arcTo(x + w + e, haut, x + w + e, y + r * 0.9, rr);
    ctx.lineTo(x + w + e, y + r * 0.9);
    let px = x + w + e, py = y + r * 0.9;
    while (px > x - e + 1) {
        const largeur = (14 + hasard() * 22) * k;
        const nx = Math.max(x - e, px - largeur);
        const creux = y + hN * (0.7 + hasard() * 0.7);
        const ny = y + hN * 0.45;
        ctx.quadraticCurveTo((px + nx) / 2, creux, nx, ny);
        if (hasard() < 0.4 && nx > x + r && px < x + w - r) pointes.push([(px + nx) / 2, 0.25 * py + 0.5 * creux + 0.25 * ny]);
        px = nx;
        py = ny;
    }
    ctx.closePath();
    ctx.shadowColor = "rgba(8, 24, 60, 0.5)";
    ctx.shadowBlur = 5 * k;
    ctx.shadowOffsetY = 2.5 * k;
    const blanc = ctx.createLinearGradient(0, haut, 0, y + hN * 1.5);
    blanc.addColorStop(0, "#ffffff");
    blanc.addColorStop(1, "#d3e8ff");
    ctx.fillStyle = blanc;
    ctx.fill();
    ctx.restore();
    pointes.forEach(([gx, gy]) => {
        const l = (5 + hasard() * 8) * k, d = (2.2 + hasard() * 1.8) * k;
        ctx.beginPath();
        ctx.moveTo(gx - d, gy - 1.5 * k);
        ctx.lineTo(gx + d, gy - 1.5 * k);
        ctx.lineTo(gx, gy + l);
        ctx.closePath();
        ctx.fillStyle = "rgba(210, 238, 255, 0.9)";
        ctx.fill();
    });
    ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
    for (let i = 0; i < Math.round(w / (30 * k)); i++) {
        ctx.beginPath();
        ctx.arc(x + hasard() * w, haut + hN * (0.3 + hasard() * 0.5), (0.8 + hasard()) * k, 0, Math.PI * 2);
        ctx.fill();
    }
}

function dessinerTraineauCouleur(ctx, w, h) {
    const u = w / 170;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const cadeaux = [
        [52, 16, 26, 24, "#3fa7e0", "#fbf6ea"], [78, 10, 22, 30, "#2fa564", "#f4c95d"],
        [98, 20, 24, 20, "#8b5cd6", "#f4c95d"], [66, 2, 18, 16, "#f0b93f", "#d6343f"],
    ];
    cadeaux.forEach(([x, y, cw, ch, fond, ruban]) => {
        ctx.fillStyle = fond;
        ctx.strokeStyle = "#101624";
        ctx.lineWidth = 2 * u;
        rectArrondi(ctx, x * u, y * u, cw * u, ch * u, 3 * u);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = ruban;
        ctx.fillRect((x + cw / 2 - 2.5) * u, y * u, 5 * u, ch * u);
        ctx.fillRect(x * u, (y + ch / 2 - 2.5) * u, cw * u, 5 * u);
    });
    const corps = ctx.createLinearGradient(0, 34 * u, 0, 78 * u);
    corps.addColorStop(0, "#ef4d57");
    corps.addColorStop(1, "#9c1c28");
    ctx.fillStyle = corps;
    ctx.strokeStyle = "#101624";
    ctx.lineWidth = 2.5 * u;
    ctx.beginPath();
    ctx.moveTo(30 * u, 38 * u);
    ctx.lineTo(132 * u, 38 * u);
    ctx.quadraticCurveTo(150 * u, 36 * u, 150 * u, 22 * u);
    ctx.quadraticCurveTo(162 * u, 30 * u, 156 * u, 52 * u);
    ctx.quadraticCurveTo(148 * u, 74 * u, 120 * u, 76 * u);
    ctx.lineTo(44 * u, 76 * u);
    ctx.quadraticCurveTo(26 * u, 74 * u, 24 * u, 54 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#f4c95d";
    ctx.lineWidth = 3 * u;
    ctx.beginPath();
    ctx.moveTo(34 * u, 46 * u);
    ctx.lineTo(130 * u, 46 * u);
    ctx.stroke();
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.arc(80 * u, 60 * u, 8 * u, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#c9a24a";
    ctx.lineWidth = 4 * u;
    ctx.beginPath();
    ctx.moveTo(14 * u, 90 * u);
    ctx.lineTo(140 * u, 90 * u);
    ctx.quadraticCurveTo(160 * u, 90 * u, 162 * u, 76 * u);
    ctx.moveTo(46 * u, 76 * u);
    ctx.lineTo(46 * u, 90 * u);
    ctx.moveTo(118 * u, 76 * u);
    ctx.lineTo(118 * u, 90 * u);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(14 * u, 84 * u, 6 * u, Math.PI * 0.5, Math.PI * 1.6);
    ctx.stroke();
}

function dessinerRenne(ctx, x, y, u, nezRouge) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#4a2c16";
    ctx.lineWidth = 3.2 * u;
    [[8, 17, 14], [11, 21, 11], [-9, -18, 12], [-12, -21, 9]].forEach(([dx, fx, fy]) => {
        ctx.beginPath();
        ctx.moveTo(x + dx * u, y + 3 * u);
        ctx.lineTo(x + fx * u, y + fy * u);
        ctx.stroke();
    });
    ctx.fillStyle = "#f6efe0";
    ctx.beginPath();
    ctx.ellipse(x - 15 * u, y - 4 * u, 3.5 * u, 2.5 * u, -0.5, 0, Math.PI * 2);
    ctx.fill();
    const corps = ctx.createLinearGradient(0, y - 8 * u, 0, y + 8 * u);
    corps.addColorStop(0, "#a8704a");
    corps.addColorStop(1, "#6b4024");
    ctx.fillStyle = corps;
    ctx.strokeStyle = "#2a1709";
    ctx.lineWidth = 1.5 * u;
    ctx.beginPath();
    ctx.ellipse(x, y, 15 * u, 8 * u, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#d9b48c";
    ctx.beginPath();
    ctx.ellipse(x + 1 * u, y + 4 * u, 9 * u, 3 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8d5a36";
    ctx.beginPath();
    ctx.moveTo(x + 8 * u, y - 5 * u);
    ctx.lineTo(x + 16 * u, y - 13 * u);
    ctx.lineTo(x + 20 * u, y - 9 * u);
    ctx.lineTo(x + 13 * u, y + 1 * u);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 20 * u, y - 12 * u, 7 * u, 4.6 * u, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#c79b5a";
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.moveTo(x + 17 * u, y - 15 * u); ctx.lineTo(x + 13 * u, y - 26 * u); ctx.lineTo(x + 8 * u, y - 28 * u);
    ctx.moveTo(x + 15 * u, y - 21 * u); ctx.lineTo(x + 19 * u, y - 26 * u);
    ctx.moveTo(x + 20 * u, y - 16 * u); ctx.lineTo(x + 21 * u, y - 25 * u); ctx.lineTo(x + 25 * u, y - 28 * u);
    ctx.stroke();
    ctx.fillStyle = "#1b1020";
    ctx.beginPath();
    ctx.arc(x + 21 * u, y - 13.5 * u, 1.2 * u, 0, Math.PI * 2);
    ctx.fill();
    if (nezRouge) {
        const halo = ctx.createRadialGradient(x + 27 * u, y - 11 * u, 0, x + 27 * u, y - 11 * u, 9 * u);
        halo.addColorStop(0, "rgba(255, 90, 90, 0.8)");
        halo.addColorStop(1, "rgba(255, 90, 90, 0)");
        ctx.fillStyle = halo;
        ctx.fillRect(x + 18 * u, y - 20 * u, 18 * u, 18 * u);
    }
    ctx.fillStyle = nezRouge ? "#ff3b3b" : "#2a1709";
    ctx.beginPath();
    ctx.arc(x + 27 * u, y - 11 * u, (nezRouge ? 2.8 : 2) * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4c95d";
    ctx.fillRect(x + 6 * u, y - 7 * u, 3 * u, 13 * u);
}

function dessinerPereNoelAssis(ctx, x, y, u) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.fillStyle = "#d6343f";
    ctx.strokeStyle = "#101624";
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.ellipse(x, y, 13 * u, 15 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f6f1e6";
    ctx.fillRect(x - 2 * u, y - 13 * u, 4 * u, 24 * u);
    ctx.strokeStyle = "#a3222d";
    ctx.lineWidth = 6 * u;
    ctx.beginPath();
    ctx.moveTo(x + 6 * u, y - 5 * u);
    ctx.lineTo(x + 20 * u, y + 1 * u);
    ctx.stroke();
    ctx.fillStyle = "#2f7d4a";
    ctx.beginPath();
    ctx.arc(x + 21 * u, y + 2 * u, 4 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f6c9a8";
    ctx.beginPath();
    ctx.arc(x + 2 * u, y - 18 * u, 8 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(x + 3 * u, y - 11 * u, 9 * u, 8 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 6 * u, y - 15 * u, 5 * u, 2.2 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff9a8a";
    ctx.beginPath();
    ctx.arc(x + 8 * u, y - 18 * u, 2.2 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1b1020";
    ctx.beginPath();
    ctx.arc(x + 6 * u, y - 21 * u, 1.3 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d6343f";
    ctx.beginPath();
    ctx.moveTo(x - 7 * u, y - 23 * u);
    ctx.quadraticCurveTo(x - 4 * u, y - 36 * u, x - 16 * u, y - 37 * u);
    ctx.quadraticCurveTo(x + 4 * u, y - 40 * u, x + 10 * u, y - 24 * u);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    rectArrondi(ctx, x - 8 * u, y - 27 * u, 20 * u, 6 * u, 3 * u);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 16 * u, y - 36 * u, 3.6 * u, 0, Math.PI * 2);
    ctx.fill();
}

function dessinerPereNoel(ctx, w) {
    const u = w / 400;
    dessinerPereNoelAssis(ctx, 40 * u, 46 * u, u);
    ctx.save();
    ctx.translate(0, 18 * u);
    dessinerTraineauCouleur(ctx, 170 * u, 95 * u);
    ctx.restore();
    ctx.strokeStyle = "#c9a24a";
    ctx.lineWidth = 2.2 * u;
    ctx.beginPath();
    ctx.moveTo(158 * u, 68 * u);
    ctx.quadraticCurveTo(190 * u, 72 * u, 224 * u, 62 * u);
    ctx.lineTo(284 * u, 62 * u);
    ctx.lineTo(346 * u, 62 * u);
    ctx.stroke();
    ctx.strokeStyle = "rgba(120, 70, 40, 0.8)";
    ctx.lineWidth = 1.2 * u;
    ctx.beginPath();
    ctx.moveTo(61 * u, 48 * u);
    ctx.quadraticCurveTo(200 * u, 30 * u, 357 * u, 50 * u);
    ctx.stroke();
    dessinerRenne(ctx, 215 * u, 62 * u, u, false);
    dessinerRenne(ctx, 277 * u, 60 * u, u, false);
    dessinerRenne(ctx, 340 * u, 58 * u, u, true);
}

function dessinerEtoilesCiel(ctx, W, H, nombre, hauteurMax) {
    for (let i = 0; i < nombre; i++) {
        const x = Math.random() * W, y = Math.random() * H * hauteurMax;
        const r = Math.random() * 1.6 + 0.4;
        ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + Math.random() * 0.7})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
}

function dessinerLune(ctx, x, y, r) {
    const halo = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 4);
    halo.addColorStop(0, "rgba(255, 248, 220, 0.35)");
    halo.addColorStop(1, "rgba(255, 248, 220, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff6d8";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(210, 200, 170, 0.45)";
    for (const [dx, dy, rr] of [[-0.3, -0.2, 0.18], [0.25, 0.15, 0.22], [-0.1, 0.4, 0.12]]) {
        ctx.beginPath();
        ctx.arc(x + dx * r, y + dy * r, rr * r, 0, Math.PI * 2);
        ctx.fill();
    }
}

function dessinerSapin(ctx, x, base, h, couleur, neige) {
    const etages = 4;
    for (let i = 0; i < etages; i++) {
        const haut = base - h + (i * h) / (etages + 0.6);
        const bas = haut + h / 2.4;
        const demi = (h * 0.16) * (1 + i * 0.55);
        ctx.fillStyle = couleur;
        ctx.beginPath();
        ctx.moveTo(x, haut);
        ctx.lineTo(x + demi, bas);
        ctx.lineTo(x - demi, bas);
        ctx.closePath();
        ctx.fill();
        if (neige) {
            ctx.fillStyle = neige;
            ctx.beginPath();
            ctx.moveTo(x, haut);
            ctx.lineTo(x + demi * 0.45, haut + (bas - haut) * 0.45);
            ctx.quadraticCurveTo(x, haut + (bas - haut) * 0.6, x - demi * 0.45, haut + (bas - haut) * 0.45);
            ctx.closePath();
            ctx.fill();
        }
    }
    ctx.fillStyle = "#2a1a12";
    ctx.fillRect(x - h * 0.03, base - h * 0.06, h * 0.06, h * 0.08);
}

function vignette(ctx, W, H, force = 0.55) {
    const g = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.5, H * 0.95);
    g.addColorStop(0, "rgba(0, 0, 0, 0)");
    g.addColorStop(1, `rgba(0, 0, 0, ${force})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
}

function dessinerAtelier(ctx, W, H) {
    const mur = ctx.createLinearGradient(0, 0, 0, H);
    mur.addColorStop(0, "#6e3621");
    mur.addColorStop(1, "#3a170d");
    ctx.fillStyle = mur;
    ctx.fillRect(0, 0, W, H);
    const planche = W / 20;
    for (let x = 0; x < W; x += planche) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
        ctx.fillRect(x, 0, 2, H);
        ctx.fillStyle = "rgba(255, 210, 160, 0.05)";
        ctx.fillRect(x + 3, 0, planche * 0.4, H);
    }
    const fenetre = (fx) => {
        const fw = W * 0.16, fh = H * 0.4, fy = H * 0.12;
        const ciel = ctx.createLinearGradient(0, fy, 0, fy + fh);
        ciel.addColorStop(0, "#0d2142");
        ciel.addColorStop(1, "#2b5a85");
        ctx.fillStyle = ciel;
        ctx.fillRect(fx, fy, fw, fh);
        dessinerLune(ctx, fx + fw * 0.7, fy + fh * 0.25, fw * 0.08);
        ctx.fillStyle = "#e9f3ff";
        ctx.beginPath();
        ctx.moveTo(fx, fy + fh);
        ctx.quadraticCurveTo(fx + fw * 0.5, fy + fh * 0.78, fx + fw, fy + fh * 0.9);
        ctx.lineTo(fx + fw, fy + fh);
        ctx.closePath();
        ctx.fill();
        for (let i = 0; i < 26; i++) {
            ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
            ctx.beginPath();
            ctx.arc(fx + Math.random() * fw, fy + Math.random() * fh * 0.85, Math.random() * 2 + 0.8, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.strokeStyle = "#3a1d0f";
        ctx.lineWidth = W * 0.008;
        ctx.strokeRect(fx, fy, fw, fh);
        ctx.beginPath();
        ctx.moveTo(fx + fw / 2, fy);
        ctx.lineTo(fx + fw / 2, fy + fh);
        ctx.moveTo(fx, fy + fh / 2);
        ctx.lineTo(fx + fw, fy + fh / 2);
        ctx.stroke();
        for (const [cx, cy] of [[fx, fy], [fx + fw, fy], [fx, fy + fh], [fx + fw, fy + fh]]) {
            const givre = ctx.createRadialGradient(cx, cy, 0, cx, cy, fw * 0.16);
            givre.addColorStop(0, "rgba(235, 245, 255, 0.55)");
            givre.addColorStop(1, "rgba(235, 245, 255, 0)");
            ctx.fillStyle = givre;
            ctx.fillRect(cx - fw * 0.16, cy - fw * 0.16, fw * 0.32, fw * 0.32);
        }
    };
    fenetre(W * 0.04);
    fenetre(W * 0.8);
    const etagere = (ex, ew) => {
        const ey = H * 0.66;
        ctx.fillStyle = "#4a2513";
        ctx.fillRect(ex, ey, ew, H * 0.02);
        ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
        ctx.fillRect(ex, ey + H * 0.02, ew, H * 0.012);
        const couleurs = ["#d6343f", "#2fa564", "#f0b93f", "#3f8fe0", "#8b5cd6"];
        let x = ex + ew * 0.06;
        let i = 0;
        while (x < ex + ew * 0.9) {
            const c = couleurs[i % couleurs.length];
            ctx.fillStyle = c;
            if (i % 3 === 0) {
                const t = H * 0.05;
                ctx.fillRect(x, ey - t, t, t);
                ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
                ctx.fillRect(x + t * 0.42, ey - t, t * 0.16, t);
                x += t * 1.4;
            } else if (i % 3 === 1) {
                const r = H * 0.022;
                ctx.beginPath();
                ctx.arc(x + r, ey - r, r, 0, Math.PI * 2);
                ctx.fill();
                x += r * 3;
            } else {
                const r = H * 0.02;
                ctx.fillStyle = "#a8714a";
                ctx.beginPath();
                ctx.arc(x + r, ey - r * 1.1, r * 1.1, 0, Math.PI * 2);
                ctx.arc(x + r, ey - r * 2.9, r * 0.8, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.arc(x + r * 0.4, ey - r * 3.5, r * 0.35, 0, Math.PI * 2);
                ctx.arc(x + r * 1.6, ey - r * 3.5, r * 0.35, 0, Math.PI * 2);
                ctx.fill();
                x += r * 3.2;
            }
            i += 1;
        }
    };
    etagere(W * 0.02, W * 0.3);
    etagere(W * 0.68, W * 0.3);
    for (const lx of [W * 0.27, W * 0.73]) {
        ctx.strokeStyle = "#1f0e07";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, H * 0.12);
        ctx.stroke();
        const halo = ctx.createRadialGradient(lx, H * 0.15, 0, lx, H * 0.15, H * 0.35);
        halo.addColorStop(0, "rgba(255, 210, 130, 0.45)");
        halo.addColorStop(1, "rgba(255, 210, 130, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(lx, H * 0.15, H * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2f5a3a";
        ctx.beginPath();
        ctx.moveTo(lx - H * 0.035, H * 0.15);
        ctx.quadraticCurveTo(lx, H * 0.09, lx + H * 0.035, H * 0.15);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#fff0c0";
        ctx.beginPath();
        ctx.arc(lx, H * 0.155, H * 0.012, 0, Math.PI * 2);
        ctx.fill();
    }
    const sol = ctx.createLinearGradient(0, H * 0.88, 0, H);
    sol.addColorStop(0, "#4a2414");
    sol.addColorStop(1, "#24100a");
    ctx.fillStyle = sol;
    ctx.fillRect(0, H * 0.88, W, H * 0.12);
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    for (let y = H * 0.88; y < H; y += H * 0.035) ctx.fillRect(0, y, W, 2);
    vignette(ctx, W, H, 0.6);
}

function dessinerForet(ctx, W, H) {
    const ciel = ctx.createLinearGradient(0, 0, 0, H);
    ciel.addColorStop(0, "#071733");
    ciel.addColorStop(0.6, "#1b466d");
    ciel.addColorStop(1, "#3a6e93");
    ctx.fillStyle = ciel;
    ctx.fillRect(0, 0, W, H);
    dessinerEtoilesCiel(ctx, W, H, 140, 0.55);
    dessinerLune(ctx, W * 0.84, H * 0.16, H * 0.06);
    ctx.fillStyle = "#5d7fa0";
    ctx.beginPath();
    ctx.moveTo(0, H * 0.62);
    for (let i = 0; i <= 8; i++) ctx.lineTo((W * i) / 8, H * (0.5 + ((i * 37) % 10) / 100));
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    const couches = [
        { base: H * 0.72, h: H * 0.2, couleur: "#2d4d63", neige: "rgba(220, 235, 250, 0.55)", n: 22 },
        { base: H * 0.84, h: H * 0.28, couleur: "#1d3a4a", neige: "rgba(235, 245, 255, 0.75)", n: 14 },
        { base: H * 0.98, h: H * 0.4, couleur: "#10262f", neige: "rgba(245, 250, 255, 0.9)", n: 9 },
    ];
    couches.forEach((c, j) => {
        for (let i = 0; i < c.n; i++) {
            const x = ((i + 0.5 + ((i * 13 + j * 7) % 5) / 10) / c.n) * W;
            dessinerSapin(ctx, x, c.base, c.h * (0.8 + ((i * 7) % 5) / 12), c.couleur, c.neige);
        }
        ctx.fillStyle = j === 2 ? "#dde9f5" : "rgba(200, 220, 240, 0.5)";
        ctx.beginPath();
        ctx.moveTo(0, c.base);
        for (let i = 0; i <= 10; i++) ctx.lineTo((W * i) / 10, c.base - Math.sin(i * 1.7 + j) * H * 0.01);
        ctx.lineTo(W, H);
        ctx.lineTo(0, H);
        ctx.closePath();
        ctx.fill();
    });
    vignette(ctx, W, H, 0.5);
}

function dessinerVillage(ctx, W, H) {
    const ciel = ctx.createLinearGradient(0, 0, 0, H);
    ciel.addColorStop(0, "#110b2b");
    ciel.addColorStop(0.6, "#2a2766");
    ciel.addColorStop(1, "#4b4a8e");
    ctx.fillStyle = ciel;
    ctx.fillRect(0, 0, W, H);
    dessinerEtoilesCiel(ctx, W, H, 160, 0.6);
    dessinerLune(ctx, W * 0.14, H * 0.18, H * 0.07);
    const maison = (x, base, w, h, couleur, toit) => {
        ctx.fillStyle = couleur;
        ctx.fillRect(x, base - h, w, h);
        ctx.fillStyle = toit;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.08, base - h);
        ctx.lineTo(x + w / 2, base - h - w * 0.45);
        ctx.lineTo(x + w * 1.08, base - h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#eef4ff";
        ctx.beginPath();
        ctx.moveTo(x - w * 0.08, base - h);
        ctx.lineTo(x + w / 2, base - h - w * 0.45);
        ctx.lineTo(x + w * 1.08, base - h);
        ctx.lineTo(x + w * 0.9, base - h + w * 0.04);
        ctx.lineTo(x + w / 2, base - h - w * 0.36);
        ctx.lineTo(x + w * 0.1, base - h + w * 0.04);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = toit;
        ctx.fillRect(x + w * 0.65, base - h - w * 0.4, w * 0.12, w * 0.25);
        ctx.fillStyle = "#eef4ff";
        ctx.fillRect(x + w * 0.63, base - h - w * 0.42, w * 0.16, w * 0.04);
        for (let i = 0; i < 4; i++) {
            ctx.fillStyle = `rgba(200, 200, 220, ${0.22 - i * 0.04})`;
            ctx.beginPath();
            ctx.arc(x + w * (0.72 + i * 0.06), base - h - w * (0.5 + i * 0.12), w * (0.06 + i * 0.02), 0, Math.PI * 2);
            ctx.fill();
        }
        const fenetres = Math.max(1, Math.floor(w / (H * 0.07)));
        for (let i = 0; i < fenetres; i++) {
            const fx = x + (w * (i + 0.5)) / fenetres - H * 0.015;
            const fy = base - h * 0.62;
            const halo = ctx.createRadialGradient(fx + H * 0.015, fy + H * 0.02, 0, fx + H * 0.015, fy + H * 0.02, H * 0.06);
            halo.addColorStop(0, "rgba(255, 200, 100, 0.35)");
            halo.addColorStop(1, "rgba(255, 200, 100, 0)");
            ctx.fillStyle = halo;
            ctx.fillRect(fx - H * 0.05, fy - H * 0.04, H * 0.13, H * 0.12);
            ctx.fillStyle = "#ffd27a";
            ctx.fillRect(fx, fy, H * 0.03, H * 0.04);
        }
    };
    for (let i = 0; i < 9; i++) {
        const w = W * (0.07 + ((i * 3) % 4) / 100);
        maison((W * i) / 8.5 - W * 0.02, H * 0.78, w, H * (0.12 + ((i * 5) % 4) / 50), "#2b2350", "#3b2f63");
    }
    for (let i = 0; i < 6; i++) {
        const w = W * (0.13 + ((i * 7) % 4) / 100);
        maison((W * i) / 5.2 - W * 0.04, H * 0.98, w, H * (0.16 + ((i * 3) % 3) / 40), "#1c1638", "#2a2050");
    }
    ctx.fillStyle = "#e6eefa";
    ctx.fillRect(0, H * 0.96, W, H * 0.04);
    vignette(ctx, W, H, 0.5);
}

function dessinerAurore(ctx, W, H) {
    const ciel = ctx.createLinearGradient(0, 0, 0, H);
    ciel.addColorStop(0, "#030716");
    ciel.addColorStop(0.55, "#0a1f33");
    ciel.addColorStop(1, "#16455a");
    ctx.fillStyle = ciel;
    ctx.fillRect(0, 0, W, H);
    dessinerEtoilesCiel(ctx, W, H, 220, 0.7);
    const montagnes = [
        { base: H * 0.78, couleur: "#3d6f8c", neige: "#cfe6f5", n: 6, h: H * 0.3 },
        { base: H * 0.9, couleur: "#2a5470", neige: "#e6f3fb", n: 5, h: H * 0.26 },
    ];
    montagnes.forEach((m, j) => {
        for (let i = 0; i < m.n; i++) {
            const x = ((i + 0.3 + j * 0.4) / m.n) * W;
            const h = m.h * (0.7 + ((i * 7 + j) % 4) / 8);
            const demi = h * 0.9;
            ctx.fillStyle = m.couleur;
            ctx.beginPath();
            ctx.moveTo(x - demi, m.base);
            ctx.lineTo(x, m.base - h);
            ctx.lineTo(x + demi, m.base);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = m.neige;
            ctx.beginPath();
            ctx.moveTo(x - demi * 0.3, m.base - h * 0.7);
            ctx.lineTo(x, m.base - h);
            ctx.lineTo(x + demi * 0.3, m.base - h * 0.7);
            ctx.lineTo(x + demi * 0.12, m.base - h * 0.62);
            ctx.lineTo(x, m.base - h * 0.7);
            ctx.lineTo(x - demi * 0.14, m.base - h * 0.6);
            ctx.closePath();
            ctx.fill();
        }
    });
    ctx.fillStyle = "#e9f4fb";
    ctx.beginPath();
    ctx.moveTo(0, H * 0.9);
    ctx.quadraticCurveTo(W * 0.5, H * 0.84, W, H * 0.9);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    const ix = W * 0.88, iy = H * 0.92, ir = H * 0.07;
    ctx.fillStyle = "#f4fbff";
    ctx.beginPath();
    ctx.arc(ix, iy, ir, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(120, 170, 200, 0.7)";
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(ix, iy, ir * (i / 3), Math.PI, 0);
        ctx.stroke();
    }
    ctx.fillStyle = "#1c3a4f";
    ctx.beginPath();
    ctx.arc(ix - ir * 0.55, iy, ir * 0.3, Math.PI, 0);
    ctx.fill();
    vignette(ctx, W, H, 0.45);
}

function dessinerBandeAurore(ctx, w, h, couleur) {
    for (let x = 0; x < w; x += 2) {
        const centre = h * 0.5 + Math.sin((x / w) * Math.PI * 3) * h * 0.18 + Math.sin((x / w) * Math.PI * 7) * h * 0.06;
        const epaisseur = h * (0.22 + 0.12 * Math.sin((x / w) * Math.PI * 5));
        const g = ctx.createLinearGradient(0, centre - epaisseur, 0, centre + epaisseur * 1.6);
        g.addColorStop(0, "rgba(0, 0, 0, 0)");
        g.addColorStop(0.35, couleur.replace("A", "0.55"));
        g.addColorStop(0.6, couleur.replace("A", "0.25"));
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(x, centre - epaisseur, 2, epaisseur * 2.6);
    }
}

const DESSINS_DECORS = { atelier: dessinerAtelier, foret: dessinerForet, village: dessinerVillage, aurore: dessinerAurore };

class SonsPile {
    constructor(scene, volume = 0.5) {
        const gestionnaire = scene.sound;
        this.ctx = gestionnaire && gestionnaire.context ? gestionnaire.context : null;
        this.actif = SonsPile.lirePreference();
        if (!this.ctx) return;
        this.sortie = this.ctx.createGain();
        this.sortie.gain.value = 0.7 * volume;
        this.sortie.connect(gestionnaire.destination || this.ctx.destination);
        const longueur = this.ctx.sampleRate;
        this.bruitBlanc = this.ctx.createBuffer(1, longueur, this.ctx.sampleRate);
        const donnees = this.bruitBlanc.getChannelData(0);
        for (let i = 0; i < longueur; i++) donnees[i] = Math.random() * 2 - 1;
    }
    static lirePreference() {
        try { return localStorage.getItem(CLE_SON) !== "non"; } catch (e) { return true; }
    }
    basculer() {
        this.actif = !this.actif;
        try { localStorage.setItem(CLE_SON, this.actif ? "oui" : "non"); } catch (e) { }
    }
    reglerVolume(volume) {
        if (this.sortie) this.sortie.gain.value = 0.7 * volume;
    }
    pret() {
        return this.actif && this.ctx && this.ctx.state === "running";
    }
    note(freq, debut, duree, { type = "sine", volume = 0.3, glisse = null } = {}) {
        const t = this.ctx.currentTime + debut;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (glisse) osc.frequency.exponentialRampToValueAtTime(glisse, t + duree);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(volume, t + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + duree);
        osc.connect(gain).connect(this.sortie);
        osc.start(t);
        osc.stop(t + duree + 0.02);
    }
    bruit(debut, duree, { volume = 0.3, de = 2000, a = 400, filtre = "lowpass" } = {}) {
        const t = this.ctx.currentTime + debut;
        const source = this.ctx.createBufferSource();
        source.buffer = this.bruitBlanc;
        source.loop = duree > 0.9;
        const f = this.ctx.createBiquadFilter();
        f.type = filtre;
        f.frequency.setValueAtTime(de, t);
        f.frequency.exponentialRampToValueAtTime(a, t + duree);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(volume, t + Math.min(0.02, duree / 3));
        gain.gain.exponentialRampToValueAtTime(0.0001, t + duree);
        source.connect(f).connect(gain).connect(this.sortie);
        source.start(t);
        source.stop(t + duree + 0.02);
    }
    cloche(freq, debut, duree, volume) {
        this.note(freq, debut, duree, { volume });
        this.note(freq * 2.76, debut, duree * 0.5, { volume: volume * 0.28 });
        this.note(freq * 5.4, debut, duree * 0.25, { volume: volume * 0.1 });
    }
    grelots(debut, nombre) {
        for (let i = 0; i < nombre; i++) {
            this.bruit(debut + i * 0.06, 0.05, { volume: 0.08, de: 9000, a: 6000, filtre: "highpass" });
            this.note(2600 + Math.random() * 900, debut + i * 0.06, 0.05, { volume: 0.04 });
        }
    }
    clic() {
        if (!this.pret()) return;
        this.note(1250, 0, 0.05, { type: "triangle", volume: 0.1 });
    }
    deplacer() {
        if (!this.pret()) return;
        this.note(540, 0, 0.035, { type: "triangle", volume: 0.07 });
    }
    tourner() {
        if (!this.pret()) return;
        this.note(720, 0, 0.08, { type: "triangle", volume: 0.09, glisse: 1150 });
        this.bruit(0, 0.07, { volume: 0.05, de: 6000, a: 2500, filtre: "highpass" });
    }
    poser() {
        if (!this.pret()) return;
        this.note(190, 0, 0.1, { volume: 0.2, glisse: 110 });
        this.bruit(0, 0.06, { volume: 0.08, de: 1600, a: 300 });
    }
    chute() {
        if (!this.pret()) return;
        this.bruit(0, 0.25, { volume: 0.35, de: 2600, a: 120 });
        this.note(170, 0, 0.24, { volume: 0.32, glisse: 50 });
        this.cloche(1568, 0.02, 0.4, 0.06);
    }
    reserve() {
        if (!this.pret()) return;
        this.bruit(0, 0.2, { volume: 0.14, de: 500, a: 4500, filtre: "bandpass" });
        this.note(620, 0, 0.14, { type: "triangle", volume: 0.08, glisse: 940 });
    }
    ligne(n, combo) {
        if (!this.pret()) return;
        const gamme = [523, 659, 784, 1047, 1319];
        const decal = Math.pow(2, Math.min(Math.max(combo, 0), 9) / 12);
        for (let i = 0; i <= n; i++) this.cloche(gamme[i] * decal, i * 0.07, 0.55, 0.2);
        this.grelots(0.05, 3 + n * 2);
    }
    hottePleine() {
        if (!this.pret()) return;
        [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.cloche(f, i * 0.08, 0.7, 0.2));
        [523, 659, 784, 1047].forEach((f) => this.note(f, 0.55, 1.2, { type: "triangle", volume: 0.11 }));
        this.note(130, 0.5, 1.2, { type: "triangle", volume: 0.18 });
        this.grelots(0.4, 14);
    }
    niveau() {
        if (!this.pret()) return;
        [784, 988, 1175, 1568].forEach((f, i) => this.cloche(f, i * 0.1, 0.5, 0.2));
        [784, 988, 1175].forEach((f) => this.note(f, 0.45, 0.8, { type: "triangle", volume: 0.1 }));
    }
    danger() {
        if (!this.pret()) return;
        this.note(233, 0, 0.12, { type: "square", volume: 0.05 });
        this.note(196, 0.16, 0.16, { type: "square", volume: 0.05 });
    }
    charbon() {
        if (!this.pret()) return;
        this.note(75, 0, 0.5, { type: "sawtooth", volume: 0.1, glisse: 48 });
        this.bruit(0, 0.5, { volume: 0.22, de: 700, a: 90 });
    }
    perdu() {
        if (!this.pret()) return;
        [523, 466, 415, 392].forEach((f, i) => this.note(f, i * 0.2, 0.3, { type: "triangle", volume: 0.2 }));
        this.note(262, 0.85, 0.9, { type: "triangle", volume: 0.2, glisse: 196 });
    }
    victoire() {
        if (!this.pret()) return;
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.cloche(f, i * 0.11, 0.5, 0.18));
        [523, 659, 784, 1047].forEach((f) => this.note(f, 0.85, 1.3, { type: "triangle", volume: 0.11 }));
        this.grelots(0.8, 16);
    }
    blip() {
        if (!this.pret()) return;
        const f = 820 + Math.random() * 260;
        this.note(f, 0, 0.05, { type: "triangle", volume: 0.06, glisse: f * 1.25 });
    }
    cri() {
        if (!this.pret()) return;
        this.note(1050, 0, 0.09, { type: "triangle", volume: 0.12, glisse: 1650 });
        this.note(1350, 0.11, 0.12, { type: "triangle", volume: 0.12, glisse: 900 });
    }
    decompte(final) {
        if (!this.pret()) return;
        if (final) this.cloche(1047, 0, 0.7, 0.25);
        else this.note(659, 0, 0.16, { type: "triangle", volume: 0.2 });
    }
    givre() {
        if (!this.pret()) return;
        for (let i = 0; i < 7; i++) this.bruit(i * 0.04, 0.05, { volume: 0.12, de: 9500, a: 5000, filtre: "highpass" });
        [2093, 2637, 3136, 2637, 3520].forEach((f, i) => this.note(f, 0.05 + i * 0.06, 0.4, { volume: 0.06 }));
    }
    tomber() {
        if (!this.pret()) return;
        this.note(950, 0, 0.55, { volume: 0.14, glisse: 180 });
        this.bruit(0.5, 0.18, { volume: 0.2, de: 900, a: 120 });
    }
    vent() {
        if (!this.pret()) return;
        this.bruit(0, 2.4, { volume: 0.12, de: 380, a: 900, filtre: "bandpass" });
    }
    arrivee() {
        if (!this.pret()) return;
        this.note(880, 0, 0.12, { type: "triangle", volume: 0.12 });
    }
}

class SceneNoel extends Phaser.Scene {
    initialiserCommun(donnees = {}) {
        this.donnees = donnees || {};
        this.retour = this.donnees.retour || null;
        this.chemin = this.donnees.chemin || "";
        this.fichierMusique = this.donnees.musique === false ? null : (this.donnees.musique || this.chemin + MUSIQUE_FICHIER);
        const { width: W, height: H } = this.scale;
        this.W = W;
        this.H = H;
        this.k = Math.min(W / 1280, H / 720);
        this.volumes = lireVolumes();
        this.sons = new SonsPile(this, this.volumes.effets);
        this.enPause = false;
        this.panneau = null;
        this.reglage = null;
        this.boutonSonPanneau = null;
        this.dialogue = null;
        this.saisie = null;
        this.musique = null;
        this.aurores = [];
        this.time.paused = false;
        this.tweens.resumeAll();
        this.cameras.main.fadeIn(280, 5, 11, 22);
        appliquerTheme(this);
        creerTexturesCommunes(this);
        creerTexturesBoutique(this);
        this.input.on("pointermove", (p) => {
            if (this.reglage && p.isDown) this.reglage.appliquer(p);
        });
        this.input.on("pointerup", () => {
            if (!this.reglage) return;
            if (this.reglage.fin) this.reglage.fin();
            this.reglage = null;
        });
        this.input.keyboard.on("keydown-M", () => {
            if (!this.saisie) this.basculerSon();
        });
        this.input.on("pointerdown", () => {
            if (this.dialogue && !this.saisie) this.avancerHistoire();
        });
        this.input.keyboard.addCapture("SPACE,UP,DOWN,LEFT,RIGHT");
        const surBlur = () => this.mettrePause();
        this.game.events.on("blur", surBlur);
        this.events.once("shutdown", () => {
            this.game.events.off("blur", surBlur);
            if (this.saisie) this.saisie.retirer();
        });
        this.preparerMusique();
    }

    toucheInterface(e) {
        if (this.saisie) return true;
        const valider = e.code === "Enter" || e.code === "NumpadEnter" || e.code === "Space";
        const sortir = e.code === "Escape" || e.code === "KeyP";
        if (this.dialogue) {
            if (valider && !e.repeat) this.avancerHistoire();
            return true;
        }
        if (this.panneau) {
            if (e.repeat) return true;
            if (valider && this.panneau.principal) this.panneau.principal();
            else if (sortir && this.panneau.echap) this.panneau.echap();
            return true;
        }
        if (sortir && !e.repeat && this.peutPauser()) {
            this.mettrePause();
            return true;
        }
        return this.enPause;
    }

    bavarder(texte, duree = 2400) {
        if (!this.pingouin || !this.bullePingouin) return;
        const { k } = this;
        const b = this.bullePingouin;
        if (this.bavardage) {
            this.bavardage.objets.forEach((o) => { this.tweens.killTweensOf(o); o.destroy(); });
            this.bavardage.minuteur.remove();
        }
        const texteObj = this.add.text(0, 0, insecable(texte), {
            fontFamily: NOEL_POLICE, fontStyle: "500", fontSize: `${Math.round(17 * k)}px`, color: "#1b2433", resolution: 2,
            align: "center", wordWrap: { width: b.largeur - 28 * k },
        }).setOrigin(0.5);
        const w = Math.max(120 * k, texteObj.width + 30 * k), h = texteObj.height + 22 * k;
        const x = Phaser.Math.Clamp(b.x, w / 2 + 8 * k, this.W - w / 2 - 8 * k);
        const y = b.y - h / 2;
        const g = this.add.graphics();
        g.fillStyle(0x000000, 0.25);
        g.fillRoundedRect(x - w / 2, y - h / 2 + 4 * k, w, h, 14 * k);
        g.fillStyle(0xf6fbff, 1);
        g.fillRoundedRect(x - w / 2, y - h / 2, w, h, 14 * k);
        const qx = Phaser.Math.Clamp(b.pointeX ?? b.x, x - w / 2 + 18 * k, x + w / 2 - 18 * k);
        g.fillTriangle(qx - 9 * k, y + h / 2 - 1, qx + 9 * k, y + h / 2 - 1, qx + (b.sens || 0) * 6 * k, y + h / 2 + 14 * k);
        g.lineStyle(2.5 * k, 0x7cc4ef, 1);
        g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 14 * k);
        texteObj.setPosition(x, y);
        const boite = this.add.container(0, 0, [g, texteObj]).setDepth(b.profondeur || 36).setAlpha(0);
        boite.y = 8 * k;
        this.tweens.add({ targets: boite, alpha: 1, y: 0, duration: 180, ease: "Back.easeOut" });
        this.pingouin.parler(true);
        const finir = () => {
            this.pingouin.parler(false);
            this.tweens.add({
                targets: boite, alpha: 0, duration: 220,
                onComplete: () => boite.destroy(),
            });
            this.bavardage = null;
        };
        const minuteur = this.time.delayedCall(Math.min(900, duree * 0.45), () => this.pingouin.parler(false));
        const fin = this.time.delayedCall(duree, finir);
        this.bavardage = { objets: [boite], minuteur: { remove: () => { minuteur.remove(); fin.remove(); } } };
    }

    style(taille, couleur = "#f6efe0", extra = {}) {
        const k = this.k;
        return {
            fontFamily: NOEL_POLICE,
            fontStyle: "600",
            fontSize: `${Math.round(taille * k)}px`,
            color: couleur,
            resolution: 2,
            shadow: { offsetX: 0, offsetY: 2 * k, color: "#000000", blur: 4 * k, fill: true },
            ...extra,
        };
    }

    titre(taille, couleur = "#ffd76a", extra = {}) {
        const k = this.k;
        return {
            fontFamily: NOEL_TITRE,
            fontSize: `${Math.round(taille * k)}px`,
            color: couleur,
            resolution: 2,
            stroke: "#16102b",
            strokeThickness: Math.max(2, Math.round(taille * k * 0.13)),
            shadow: { offsetX: 0, offsetY: 3 * k, color: "#000000", blur: 6 * k, fill: true, stroke: true },
            ...extra,
        };
    }

    textureCadre(w, h, { rayon = 16, neige = true } = {}) {
        const { k } = this;
        const m = Math.round(22 * k);
        const lw = Math.round(w), lh = Math.round(h);
        const cle = `cadre-${lw}-${lh}-${rayon}-${neige ? 1 : 0}-${Math.round(k * 100)}`;
        textureCanvas(this, cle, lw + m * 2, lh + m * 2, (ctx) => dessinerCadreCanvas(ctx, m, m, lw, lh, rayon * k, k, neige));
        return { cle, m };
    }

    etiquette(x, y, texte, { profondeur = 9, couleur = 0xc8303f } = {}) {
        const { k } = this;
        const fonce = Phaser.Display.Color.IntegerToColor(couleur).darken(24).color;
        const t = this.add.text(0, -1 * k, texte, this.style(14, "#fff6e0", {
            fontStyle: "700", shadow: { offsetX: 0, offsetY: 1.5 * k, color: versHex(fonce), blur: 0, fill: true },
        })).setOrigin(0.5);
        const w = t.width + 28 * k, h = 24 * k;
        const g = this.add.graphics();
        g.fillStyle(fonce, 1);
        [-1, 1].forEach((sens) => {
            const x1 = sens * (w / 2 - 6 * k), x2 = sens * (w / 2 + 11 * k), y1 = -h / 2 + 6 * k, y2 = h / 2 + 5 * k;
            g.fillPoints([
                { x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2 - sens * 6 * k, y: (y1 + y2) / 2 }, { x: x2, y: y2 }, { x: x1, y: y2 },
            ], true);
        });
        g.fillStyle(0x000000, 0.25);
        g.fillRoundedRect(-w / 2, -h / 2 + 3 * k, w, h, 6 * k);
        g.fillStyle(couleur, 1);
        g.fillRoundedRect(-w / 2, -h / 2, w, h, 6 * k);
        g.fillStyle(0xffffff, 0.2);
        g.fillRoundedRect(-w / 2 + 3 * k, -h / 2 + 2 * k, w - 6 * k, h * 0.4, 4 * k);
        g.lineStyle(1.5 * k, 0xf4c95d, 0.95);
        g.strokeRoundedRect(-w / 2, -h / 2, w, h, 6 * k);
        return this.add.container(x, y, [g, t]).setDepth(profondeur);
    }

    creerAideTouches(x, bas, largeur, lignes, profondeur = 8) {
        const { k } = this;
        const pas = 25 * k, haut = 32 * k;
        const hauteur = haut + lignes.length * pas + 12 * k;
        const y = bas - hauteur;
        const g = this.add.graphics().setDepth(profondeur);
        this.dessinerCadre(g, x, y, largeur, hauteur, { rayon: 14 });
        this.etiquette(x + largeur / 2, y + 2 * k, "Commandes", { profondeur: profondeur + 1, couleur: 0x2b8a55 });
        lignes.forEach(([touches, texte], i) => {
            let tx = x + 16 * k;
            const ty = y + haut + i * pas + pas / 2;
            touches.forEach((touche) => {
                const t = this.add.text(0, 0, touche, {
                    fontFamily: NOEL_POLICE, fontStyle: "700", fontSize: `${Math.round(12 * k)}px`, color: "#1b2a44", resolution: 2,
                }).setOrigin(0.5).setDepth(profondeur + 1);
                const w = Math.max(22 * k, t.width + 12 * k), h = 19 * k;
                g.fillStyle(0x7f97b8, 1);
                g.fillRoundedRect(tx, ty - h / 2 + 2.5 * k, w, h, 5 * k);
                g.fillStyle(0xeef5ff, 1);
                g.fillRoundedRect(tx, ty - h / 2, w, h - 0.5 * k, 5 * k);
                t.setPosition(tx + w / 2, ty);
                tx += w + 4 * k;
            });
            this.add.text(tx + 4 * k, ty, texte, this.style(14, "#dfeaf6", { fontStyle: "500" })).setOrigin(0, 0.5).setDepth(profondeur + 1);
        });
        return { x, y, hauteur };
    }

    creerFond(nom) {
        const { W, H } = this;
        const cle = textureCanvas(this, `decor-${nom}-${W}x${H}`, W, H, (ctx) => DESSINS_DECORS[nom](ctx, W, H));
        this.fond = this.add.image(0, 0, cle).setOrigin(0).setDepth(0);
        this.decorActuel = nom;
        this.majAurores(nom === "aurore");
    }

    changerDecor(nom) {
        if (nom === this.decorActuel) return;
        const { W, H } = this;
        const cle = textureCanvas(this, `decor-${nom}-${W}x${H}`, W, H, (ctx) => DESSINS_DECORS[nom](ctx, W, H));
        const nouveau = this.add.image(0, 0, cle).setOrigin(0).setDepth(0.5).setAlpha(0);
        const ancien = this.fond;
        this.fond = nouveau;
        this.decorActuel = nom;
        this.tweens.add({
            targets: nouveau, alpha: 1, duration: 1400, ease: "Sine.easeInOut",
            onComplete: () => {
                if (ancien) ancien.destroy();
                nouveau.setDepth(0);
            },
        });
        this.majAurores(nom === "aurore");
    }

    majAurores(actives) {
        if (!actives) {
            this.aurores.forEach((a) => {
                this.tweens.killTweensOf(a);
                this.tweens.add({ targets: a, alpha: 0, duration: 800, onComplete: () => a.destroy() });
            });
            this.aurores = [];
            return;
        }
        if (this.aurores.length) return;
        const { W, H } = this;
        [["rgba(80, 255, 170, A)", 0.1, 0], ["rgba(150, 110, 255, A)", 0.2, 1], ["rgba(80, 220, 255, A)", 0.05, 2]].forEach(([couleur, y, i]) => {
            const cle = textureCanvas(this, `aurore-${i}-${W}`, W * 1.2, H * 0.45, (ctx, w, h) => dessinerBandeAurore(ctx, w, h, couleur));
            const bande = this.add.image(W / 2, H * y, cle).setOrigin(0.5, 0).setDepth(0.8).setAlpha(0)
                .setBlendMode(Phaser.BlendModes.ADD);
            this.tweens.add({ targets: bande, alpha: { from: 0, to: 0.75 }, duration: 1500 });
            this.tweens.add({
                targets: bande, x: W / 2 + (i % 2 ? -1 : 1) * 60 * this.k, scaleY: { from: 0.9, to: 1.15 },
                duration: 5000 + i * 1300, yoyo: true, repeat: -1, ease: "Sine.easeInOut",
            });
            this.aurores.push(bande);
        });
    }

    creerNeige(intensite = 1) {
        const { W, H, k } = this;
        this.neigeFond = this.add.particles(0, 0, "flocon", {
            x: { min: -50, max: W + 50 }, y: -20,
            lifespan: 14000,
            speedY: { min: 25 * k, max: 60 * k },
            speedX: { min: -18 * k, max: 18 * k },
            scale: { min: 0.15 * k, max: 0.45 * k },
            alpha: { min: 0.3, max: 0.8 },
            frequency: 70,
        }).setDepth(1);
        this.neigeDevant = this.add.particles(0, 0, "flocon", {
            x: { min: -50, max: W + 50 }, y: -20,
            lifespan: 8000,
            speedY: { min: 70 * k, max: 130 * k },
            speedX: { min: -30 * k, max: 30 * k },
            scale: { min: 0.5 * k, max: 0.95 * k },
            alpha: { min: 0.4, max: 0.85 },
            frequency: 420,
        }).setDepth(45);
        if (this.neigeFond.fastForward) {
            this.neigeFond.fastForward(9000);
            this.neigeDevant.fastForward(5000);
        }
        this.reglerNeige(intensite);
    }

    reglerNeige(intensite) {
        if (!this.neigeFond) return;
        this.neigeFond.frequency = Math.max(12, 70 / intensite);
        this.neigeDevant.frequency = Math.max(60, 420 / intensite);
    }

    creerGuirlande(x1, x2, y, profondeur, creux = 14) {
        const { k } = this;
        const g = this.add.graphics().setDepth(profondeur);
        g.lineStyle(2.5 * k, 0x1e3a24, 1);
        const n = Math.max(4, Math.round((x2 - x1) / (34 * k)));
        const point = (t) => ({ x: x1 + (x2 - x1) * t, y: y + Math.sin(t * Math.PI * Math.max(1, n / 6)) ** 2 * creux * k });
        g.beginPath();
        for (let i = 0; i <= 60; i++) {
            const p = point(i / 60);
            if (i === 0) g.moveTo(p.x, p.y);
            else g.lineTo(p.x, p.y);
        }
        g.strokePath();
        const objets = [g];
        const tb = Math.round(16 * k);
        for (let i = 0; i <= n; i++) {
            const p = point(i / n);
            const couleur = COULEURS_AMPOULES[i % COULEURS_AMPOULES.length];
            const lueur = this.add.image(p.x, p.y + 10 * k, "lueur").setScale(0.75 * k).setTint(couleur)
                .setDepth(profondeur).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6);
            const ampoule = this.add.image(p.x, p.y + 2 * k, `ampoule-${tb}`).setOrigin(0.5, 0).setTint(couleur)
                .setDepth(profondeur).setAngle(Phaser.Math.Between(-12, 12));
            this.tweens.add({
                targets: [lueur], alpha: { from: 0.75, to: 0.15 }, duration: Phaser.Math.Between(500, 1100),
                yoyo: true, repeat: -1, delay: Phaser.Math.Between(0, 900), ease: "Sine.easeInOut",
            });
            objets.push(lueur, ampoule);
        }
        return objets;
    }

    dessinerCadre(g, x, y, w, h, { rayon = 16, neige = true } = {}) {
        const { cle, m } = this.textureCadre(w, h, { rayon, neige });
        return this.add.image(Math.round(x) - m, Math.round(y) - m, cle).setOrigin(0).setDepth((g ? g.depth : 0) - 0.01);
    }

    creerIconeRonde(cle, dessinerDedans) {
        const { k } = this;
        const t = Math.round(34 * k);
        return textureCanvas(this, `${cle}-${t}`, t, t, (ctx) => {
            const fond = ctx.createRadialGradient(t * 0.4, t * 0.32, 1, t / 2, t / 2, t / 2);
            fond.addColorStop(0, "#4a7cc6");
            fond.addColorStop(1, "#1a2e57");
            ctx.fillStyle = fond;
            ctx.beginPath();
            ctx.arc(t / 2, t / 2, t / 2 - 1, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#0a1326";
            ctx.lineWidth = Math.max(1, 1.6 * k);
            ctx.stroke();
            ctx.strokeStyle = "rgba(190, 228, 255, 0.75)";
            ctx.beginPath();
            ctx.arc(t / 2, t / 2, t / 2 - 3 * k, 0, Math.PI * 2);
            ctx.stroke();
            dessinerDedans(ctx, t);
        });
    }

    creerBoutonsHaut() {
        const { W, k } = this;
        const cleP = this.creerIconeRonde("icone-pause", (ctx, t) => {
            ctx.fillStyle = "#f6efe0";
            ctx.fillRect(t * 0.34, t * 0.3, t * 0.11, t * 0.4);
            ctx.fillRect(t * 0.55, t * 0.3, t * 0.11, t * 0.4);
        });
        const dessinerSon = (coupe) => (ctx, t) => {
            ctx.fillStyle = "#f6efe0";
            ctx.fillRect(t * 0.22, t * 0.4, t * 0.12, t * 0.2);
            ctx.beginPath();
            ctx.moveTo(t * 0.34, t * 0.4);
            ctx.lineTo(t * 0.5, t * 0.26);
            ctx.lineTo(t * 0.5, t * 0.74);
            ctx.lineTo(t * 0.34, t * 0.6);
            ctx.fill();
            ctx.lineCap = "round";
            ctx.lineWidth = Math.max(1.5, 2 * k);
            if (coupe) {
                ctx.strokeStyle = "#ff6b6b";
                ctx.beginPath();
                ctx.moveTo(t * 0.6, t * 0.38); ctx.lineTo(t * 0.78, t * 0.62);
                ctx.moveTo(t * 0.78, t * 0.38); ctx.lineTo(t * 0.6, t * 0.62);
                ctx.stroke();
            } else {
                ctx.strokeStyle = "#f6efe0";
                for (const r of [0.12, 0.22]) {
                    ctx.beginPath();
                    ctx.arc(t * 0.5, t / 2, t * r, -0.9, 0.9);
                    ctx.stroke();
                }
            }
        };
        this.clesSon = {
            on: this.creerIconeRonde("icone-son-on", dessinerSon(false)),
            off: this.creerIconeRonde("icone-son-off", dessinerSon(true)),
        };
        this.boutonSon = this.add.image(W - 26 * k, 28 * k, this.sons.actif ? this.clesSon.on : this.clesSon.off)
            .setDepth(50).setInteractive({ useHandCursor: true });
        this.boutonSon.on("pointerdown", (p, x, y, e) => { e.stopPropagation(); this.basculerSon(); });
        if (this.peutPauser !== SceneNoel.prototype.peutPauser) {
            this.boutonPause = this.add.image(W - 68 * k, 28 * k, cleP).setDepth(50).setInteractive({ useHandCursor: true });
            this.boutonPause.on("pointerdown", (p, x, y, e) => { e.stopPropagation(); this.mettrePause(); });
        }
    }

    creerBouton(x, y, texte, action, { largeur = 200, principal = false, profondeur = 62, hauteur = null, taille = null, couleur = null } = {}) {
        const { k } = this;
        const w = largeur * k, h = (hauteur || (principal ? 52 : 44)) * k;
        const r = Math.min(h / 2, 18 * k);
        const g = this.add.graphics();
        const t = this.add.text(0, 0, texte, this.style(taille || (principal ? 22 : 18), "#ffffff", { fontStyle: "700" })).setOrigin(0.5);
        let base = couleur ?? (principal ? 0xd83445 : 0x2e9c5e);
        let etat = 0;
        const dessiner = () => {
            if (!g.active) return;
            const c = Phaser.Display.Color.IntegerToColor(base);
            const corps = etat === 1 ? c.clone().lighten(8).color : base;
            const bord = c.clone().darken(24).color;
            const dy = etat === 2 ? 3 * k : 0;
            g.clear();
            g.fillStyle(0x000000, 0.3);
            g.fillRoundedRect(-w / 2, -h / 2 + 8 * k, w, h, r);
            g.fillStyle(bord, 1);
            g.fillRoundedRect(-w / 2, -h / 2 + 4 * k, w, h, r);
            g.fillStyle(corps, 1);
            g.fillRoundedRect(-w / 2, -h / 2 + dy, w, h, r);
            g.fillStyle(0xffffff, 0.22);
            g.fillRoundedRect(-w / 2 + 5 * k, -h / 2 + dy + 3 * k, w - 10 * k, h * 0.4, Math.min(r - 2 * k, h * 0.2));
            g.lineStyle(1.5 * k, 0xffffff, 0.35);
            g.strokeRoundedRect(-w / 2, -h / 2 + dy, w, h, r);
            t.y = dy - 1 * k;
            t.setStroke(versHex(bord), Math.max(2, Math.round(3.5 * k)));
        };
        dessiner();
        const bouton = this.add.container(x, y, [g, t]).setDepth(profondeur).setSize(w, h + 4 * k)
            .setInteractive({ useHandCursor: true });
        const echelle = (v) => {
            if (bouton.animEchelle) bouton.animEchelle.stop();
            bouton.animEchelle = this.tweens.add({ targets: bouton, scale: v, duration: 140, ease: "Back.easeOut" });
        };
        bouton.on("pointerover", () => { etat = 1; dessiner(); echelle(1.05); });
        bouton.on("pointerout", () => { etat = 0; dessiner(); echelle(1); });
        bouton.on("pointerup", () => { etat = 1; dessiner(); });
        bouton.on("pointerdown", (p, lx, ly, e) => {
            e.stopPropagation();
            etat = 2;
            dessiner();
            this.sons.clic();
            action();
        });
        bouton.changerCouleur = (c) => {
            base = c;
            dessiner();
        };
        bouton.texte = t;
        return bouton;
    }

    ouvrirPanneau(largeur, hauteur, { principal = null, echap = null } = {}) {
        const { W, H, k } = this;
        const w = largeur * k, h = hauteur * k;
        const x = (W - w) / 2, y = (H - h) / 2;
        const objets = [];
        const voile = this.add.rectangle(0, 0, W, H, 0x040914, 0.66).setOrigin(0).setDepth(60).setInteractive().setAlpha(0);
        this.tweens.add({ targets: voile, alpha: 1, duration: 180 });
        const g = this.add.graphics().setDepth(61);
        const cadre = this.dessinerCadre(g, x, y, w, h, { rayon: 22 });
        const bx = W / 2, by = y + 1 * k;
        g.fillStyle(0x9c1c28, 1);
        g.fillTriangle(bx - 3 * k, by, bx - 20 * k, by + 26 * k, bx - 8 * k, by + 24 * k);
        g.fillTriangle(bx + 3 * k, by, bx + 20 * k, by + 26 * k, bx + 8 * k, by + 24 * k);
        g.fillStyle(0xd83445, 1);
        g.fillEllipse(bx - 15 * k, by - 3 * k, 28 * k, 17 * k);
        g.fillEllipse(bx + 15 * k, by - 3 * k, 28 * k, 17 * k);
        g.fillStyle(0xffffff, 0.25);
        g.fillEllipse(bx - 17 * k, by - 6 * k, 14 * k, 6 * k);
        g.fillEllipse(bx + 13 * k, by - 6 * k, 14 * k, 6 * k);
        g.fillStyle(0xb32533, 1);
        g.fillCircle(bx, by - 2 * k, 7 * k);
        const debut = Date.now();
        const glisser = (o) => {
            if (Date.now() - debut > 80) return;
            const y0 = o.y;
            o.y = y0 + 18 * k;
            this.tweens.add({ targets: o, y: y0, duration: 300, ease: "Back.easeOut" });
        };
        glisser(cadre);
        glisser(g);
        objets.push(voile, cadre, g);
        const panneau = {
            x, y, w, h, principal, echap,
            ajouter: (o) => { o.setDepth(62); objets.push(o); glisser(o); return o; },
            fermer: () => {
                objets.forEach((o) => {
                    this.tweens.killTweensOf(o);
                    o.destroy();
                });
                if (this.panneau === panneau) this.panneau = null;
            },
        };
        this.panneau = panneau;
        return panneau;
    }

    basculerSon() {
        this.sons.basculer();
        if (this.boutonSon) this.boutonSon.setTexture(this.sons.actif ? this.clesSon.on : this.clesSon.off);
        if (this.musique) this.musique.setMute(!this.sons.actif);
        if (this.boutonSonPanneau) this.boutonSonPanneau.texte.setText(this.texteSon());
        this.sons.clic();
    }

    texteSon() {
        return this.sons.actif ? "Son coupé : non" : "Son coupé : oui";
    }

    volumeMusique() {
        const v = this.volumes.musique;
        return v * v * 0.6 * (this.enPause ? ATTENUATION_PAUSE : 1);
    }

    reglerVolume(type, valeur) {
        this.volumes[type] = valeur;
        ecrireStockage(CLE_VOLUMES, this.volumes);
        if (type === "musique" && this.musique) this.musique.setVolume(this.volumeMusique());
        if (type === "effets") this.sons.reglerVolume(valeur);
        if (!this.sons.actif && valeur > 0) this.basculerSon();
    }

    creerReglette(p, y, libelle, valeur, changer, fin = null) {
        const { W, k } = this;
        const x0 = W / 2 - 60 * k, largeur = 160 * k;
        p.ajouter(this.add.text(W / 2 - 180 * k, y, libelle, this.style(17)).setOrigin(0, 0.5));
        const g = p.ajouter(this.add.graphics());
        const bouton = p.ajouter(this.add.image(x0, y, "lueur").setScale(0.5 * k).setTint(0xf4c95d));
        const centre = p.ajouter(this.add.circle(x0, y, 9 * k, 0xd6343f).setStrokeStyle(2 * k, 0xfff1c4));
        const pourcent = p.ajouter(this.add.text(x0 + largeur + 18 * k, y, "", this.style(16)).setOrigin(0, 0.5));
        const dessiner = (v) => {
            g.clear();
            g.fillStyle(0x000000, 0.45);
            g.fillRoundedRect(x0, y - 5 * k, largeur, 10 * k, 5 * k);
            g.fillStyle(0xf4c95d, 1);
            g.fillRoundedRect(x0, y - 5 * k, Math.max(10 * k, largeur * v), 10 * k, 5 * k);
            bouton.x = centre.x = x0 + largeur * v;
            pourcent.setText(`${Math.round(v * 100)} %`);
        };
        dessiner(valeur);
        const zone = p.ajouter(this.add.zone(x0 + largeur / 2, y, largeur + 36 * k, 36 * k)
            .setInteractive({ useHandCursor: true }));
        const appliquer = (pointeur) => {
            const v = Math.round(Phaser.Math.Clamp((pointeur.x - x0) / largeur, 0, 1) * 20) / 20;
            dessiner(v);
            changer(v);
        };
        zone.on("pointerdown", (pointeur, lx, ly, e) => {
            e.stopPropagation();
            this.reglage = { appliquer, fin };
            appliquer(pointeur);
        });
    }

    ouvrirReglagesSon(ensuite = null) {
        const { W, k } = this;
        const p = this.ouvrirPanneau(440, 300);
        const retour = () => {
            this.reglage = null;
            this.boutonSonPanneau = null;
            p.fermer();
            if (ensuite) ensuite();
        };
        p.principal = p.echap = retour;
        p.ajouter(this.add.text(W / 2, p.y + 40 * k, "Le son", this.titre(34)).setOrigin(0.5));
        this.creerReglette(p, p.y + 96 * k, "Musique", this.volumes.musique, (v) => this.reglerVolume("musique", v));
        this.creerReglette(p, p.y + 146 * k, "Bruitages", this.volumes.effets,
            (v) => this.reglerVolume("effets", v), () => this.sons.cloche && this.sons.pret() && this.sons.cloche(1047, 0, 0.4, 0.2));
        this.boutonSonPanneau = p.ajouter(this.creerBouton(W / 2, p.y + 200 * k, this.texteSon(),
            () => this.basculerSon(), { largeur: 230 }));
        p.ajouter(this.creerBouton(W / 2, p.y + p.h - 38 * k, "Retour", retour, { largeur: 170, principal: true }));
    }

    preparerMusique() {
        if (!this.fichierMusique || SceneNoel.musiqueIntrouvable) return;
        if (this.cache.audio.exists(CLE_MUSIQUE)) {
            this.jouerMusique();
            return;
        }
        this.load.audio(CLE_MUSIQUE, this.fichierMusique);
        this.load.once(`filecomplete-audio-${CLE_MUSIQUE}`, () => this.jouerMusique());
        this.load.once("loaderror", (fichier) => {
            if (fichier.key === CLE_MUSIQUE) SceneNoel.musiqueIntrouvable = true;
        });
        this.load.start();
    }

    jouerMusique() {
        const statut = this.sys.settings.status;
        if (statut === Phaser.Scenes.SHUTDOWN || statut === Phaser.Scenes.DESTROYED) return;
        this.musique = this.sound.get(CLE_MUSIQUE) || this.sound.add(CLE_MUSIQUE, { loop: true, volume: this.volumeMusique() });
        this.musique.setMute(!this.sons.actif);
        this.musique.setVolume(this.volumeMusique());
        if (this.musique.isPlaying) return;
        if (this.sound.locked) this.sound.once("unlocked", () => this.musique && this.musique.play());
        else this.musique.play();
    }

    arreterMusique() {
        const m = this.sound.get(CLE_MUSIQUE);
        if (!m) return;
        m.stop();
        m.destroy();
        this.musique = null;
    }

    peutPauser() {
        return false;
    }

    surPause() { }

    surReprise() { }

    mettrePause() {
        if (this.enPause || this.panneau || this.saisie || !this.peutPauser()) return;
        this.enPause = true;
        this.time.paused = true;
        this.tweensFiges = this.tweens.getTweens().filter((t) => t.isPlaying());
        this.tweensFiges.forEach((t) => t.pause());
        this.surPause();
        if (this.musique) this.musique.setVolume(this.volumeMusique());
        this.afficherPanneauPause();
    }

    afficherPanneauPause() {
        const { W, k } = this;
        const p = this.ouvrirPanneau(320, 300, { principal: () => this.reprendre(), echap: () => this.reprendre() });
        p.ajouter(this.add.text(W / 2, p.y + 40 * k, "Pause", this.titre(38)).setOrigin(0.5));
        const choix = [
            ["Reprendre", () => this.reprendre(), true],
            ["Recommencer", () => this.recommencer(), false],
            ["Son", () => {
                p.fermer();
                this.ouvrirReglagesSon(() => this.afficherPanneauPause());
            }, false],
            this.retour ? ["Remonter", () => this.quitter(), false] : ["Menu", () => this.allerMenu(), false],
        ];
        choix.forEach(([texte, action, principal], i) => {
            p.ajouter(this.creerBouton(W / 2, p.y + (100 + i * 52) * k, texte, action, { largeur: 220, principal }));
        });
    }

    reprendre() {
        if (!this.enPause) return;
        this.enPause = false;
        if (this.panneau) this.panneau.fermer();
        this.time.paused = false;
        (this.tweensFiges || []).forEach((t) => t.resume());
        this.tweensFiges = null;
        this.surReprise();
        if (this.musique) this.musique.setVolume(this.volumeMusique());
    }

    allerMenu() {
        this.scene.start("pile-noel", { ...this.donnees, menu: true });
    }

    recommencer() {
        this.scene.restart({ ...this.donnees, histoire: false });
    }

    quitter() {
        this.revenir({ mode: this.mode || null, gagne: false, abandon: true });
    }

    revenir(resultat) {
        this.events.emit("mini-jeu-fini", resultat);
        if (this.retour) {
            this.arreterMusique();
            this.scene.resume(this.retour, resultat);
            this.scene.stop();
        } else {
            this.allerMenu();
        }
    }

    annonce(x, y, texte, couleur = "#f4c95d", taille = 26) {
        const t = this.add.text(x, y, texte, this.titre(taille, couleur)).setOrigin(0.5).setDepth(40);
        this.tweens.add({ targets: t, y: y - 50 * this.k, alpha: { from: 1, to: 0 }, scale: { from: 0.7, to: 1.15 }, duration: 1100, ease: "Quad.easeOut", onComplete: () => t.destroy() });
        return t;
    }

    banniere(texte, sousTexte = "", couleur = "#f4c95d") {
        const { W, H, k } = this;
        const objets = [];
        const fond = this.add.rectangle(W / 2, H * 0.45, W, 110 * k, 0x050b16, 0.55).setDepth(41).setScale(1, 0);
        const t = this.add.text(W / 2, H * 0.43, texte, this.titre(58, couleur)).setOrigin(0.5).setDepth(42).setScale(0.3).setAlpha(0);
        objets.push(fond, t);
        if (sousTexte) {
            const s = this.add.text(W / 2, H * 0.5, sousTexte, this.style(20)).setOrigin(0.5).setDepth(42).setAlpha(0);
            objets.push(s);
            this.tweens.add({ targets: s, alpha: 1, duration: 300, delay: 200 });
        }
        this.tweens.add({ targets: fond, scaleY: 1, duration: 220, ease: "Quad.easeOut" });
        this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 420, ease: "Back.easeOut" });
        this.time.delayedCall(1300, () => {
            this.tweens.add({ targets: objets, alpha: 0, duration: 350, onComplete: () => objets.forEach((o) => o.destroy()) });
        });
    }

    eclat(x, y, teintes, nombre = 20, force = 1, cle = "confetti") {
        const k = this.k;
        const e = this.add.particles(x, y, cle, {
            speed: { min: 80 * k * force, max: 280 * k * force },
            angle: { min: 0, max: 360 },
            gravityY: 420 * k,
            lifespan: { min: 600, max: 1200 },
            scale: { start: cle === "confetti" ? 1.3 * k : 0.6 * k, end: 0 },
            rotate: { min: 0, max: 360 },
            tint: teintes,
            emitting: false,
        }).setDepth(38);
        e.explode(nombre);
        this.time.delayedCall(1500, () => e.destroy());
        return e;
    }

    traineau(depart = 0.2, arrivee = 0.08, profondeur = 2) {
        const { W, H, k } = this;
        const tt = Math.round(220 * k);
        const img = this.add.image(-tt, H * depart, `traineau-${tt}`).setDepth(profondeur).setScale(0.85);
        const poussiere = this.add.particles(0, 0, "etincelle", {
            lifespan: 900, speed: { min: 5, max: 30 }, scale: { start: 0.5 * k, end: 0 }, alpha: { start: 1, end: 0 },
            frequency: 28, tint: [0xfff1a8, 0xffffff, 0xffd166], blendMode: "ADD",
        }).setDepth(profondeur);
        poussiere.startFollow(img, -tt * 0.35, tt * 0.12);
        this.sons.grelots && this.sons.pret() && this.sons.grelots(0, 18);
        this.tweens.add({
            targets: img, x: W + tt, y: H * arrivee, duration: 4200, ease: "Sine.easeIn",
            onComplete: () => {
                poussiere.stop();
                img.destroy();
                this.time.delayedCall(1000, () => poussiere.destroy());
            },
        });
    }

    passagePereNoel({ profondeur = 2, y = null, sens = null, echelle = 1, duree = 7000 } = {}) {
        const { W, H, k } = this;
        const tp = Math.round(300 * k);
        const dir = sens || (Math.random() < 0.5 ? 1 : -1);
        const y0 = y ?? Phaser.Math.Between(Math.round(H * 0.1), Math.round(H * 0.32));
        const marge = tp * echelle;
        const img = this.add.image(dir > 0 ? -marge : W + marge, y0, `pere-noel-${tp}`).setDepth(profondeur)
            .setScale(echelle).setFlipX(dir < 0);
        const poussiere = this.add.particles(0, 0, "etincelle", {
            lifespan: 1100, speed: { min: 5, max: 30 }, gravityY: 20 * k, scale: { start: 0.55 * k * echelle, end: 0 },
            alpha: { start: 1, end: 0 }, frequency: 22, tint: [0xfff1a8, 0xffffff, 0xffd166], blendMode: "ADD",
        }).setDepth(profondeur);
        poussiere.startFollow(img, -dir * tp * 0.42 * echelle, tp * 0.1 * echelle);
        if (this.sons.pret && this.sons.pret()) this.sons.grelots(0, 22);
        const etat = { t: 0 };
        this.tweens.add({
            targets: etat, t: 1, duration: duree, ease: "Linear",
            onUpdate: () => {
                img.x = dir > 0 ? -marge + (W + 2 * marge) * etat.t : W + marge - (W + 2 * marge) * etat.t;
                img.y = y0 + Math.sin(etat.t * Math.PI * 3) * 12 * k - etat.t * 50 * k;
                img.rotation = dir * Math.cos(etat.t * Math.PI * 3) * 0.04 - dir * 0.03;
            },
            onComplete: () => {
                poussiere.stop();
                img.destroy();
                this.time.delayedCall(1200, () => poussiere.destroy());
            },
        });
        return img;
    }

    programmerPereNoel(min = 20000, max = 34000, options = {}) {
        this.time.delayedCall(Phaser.Math.Between(min, max), () => {
            if (!this.scene.isActive()) return;
            if (this.etat === "jeu" && !this.enPause) this.passagePereNoel(typeof options === "function" ? options() : options);
            this.programmerPereNoel(min, max, options);
        });
    }

    decompte(ensuite) {
        const { W, H } = this;
        const etapes = ["3", "2", "1", "C'est parti !"];
        etapes.forEach((texte, i) => {
            this.time.delayedCall(i * 650, () => {
                const final = i === etapes.length - 1;
                this.sons.decompte(final);
                const t = this.add.text(W / 2, H * 0.45, texte, this.titre(final ? 60 : 92, final ? "#6cf09a" : "#ffd76a"))
                    .setOrigin(0.5).setDepth(44).setScale(1.8).setAlpha(0);
                this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 260, ease: "Back.easeOut" });
                this.tweens.add({ targets: t, alpha: 0, scale: 0.8, duration: 260, delay: final ? 520 : 380, onComplete: () => t.destroy() });
                if (final) this.time.delayedCall(300, ensuite);
            });
        });
    }

    creerBulle(profondeur, x, y, largeur, hauteur) {
        const { k } = this;
        const g = this.add.graphics().setDepth(profondeur);
        g.fillStyle(0x000000, 0.3);
        g.fillRoundedRect(x, y + 5 * k, largeur, hauteur, 18 * k);
        g.fillStyle(0xf6fbff, 1);
        g.fillRoundedRect(x, y, largeur, hauteur, 18 * k);
        g.fillTriangle(x + 2 * k, y + hauteur * 0.55, x - 26 * k, y + hauteur * 0.8, x + 2 * k, y + hauteur * 0.82);
        g.lineStyle(3 * k, 0x7cc4ef, 1);
        g.strokeRoundedRect(x, y, largeur, hauteur, 18 * k);
        const nom = this.add.text(x + 20 * k, y + 14 * k, "Glaçon", {
            fontFamily: NOEL_TITRE, fontSize: `${Math.round(18 * k)}px`, color: "#2276ad", resolution: 2,
        }).setDepth(profondeur);
        const texte = this.add.text(x + 20 * k, y + 40 * k, "", {
            fontFamily: NOEL_POLICE, fontStyle: "500", fontSize: `${Math.round(20 * k)}px`, color: "#1b2433", resolution: 2,
            wordWrap: { width: largeur - 40 * k }, lineSpacing: 4 * k,
        }).setDepth(profondeur);
        return { objets: [g, nom, texte], texte };
    }

    raconter(lignes, ensuite) {
        const { W, H, k } = this;
        const voile = this.add.rectangle(0, 0, W, H, 0x050b16, 0.55).setOrigin(0).setDepth(52);
        const pingouin = new Pingouin(this, W * 0.17, H * 0.9, 330 * k).setDepth(53);
        pingouin.saluer();
        const bulle = this.creerBulle(53, W * 0.31, H * 0.42, W * 0.6, 150 * k);
        const suite = this.add.text(W * 0.91 - 18 * k, H * 0.42 + 140 * k, "clique ▶", {
            fontFamily: NOEL_POLICE, fontSize: `${Math.round(14 * k)}px`, color: "#4a6f8c", resolution: 2,
        }).setOrigin(1, 1).setDepth(53);
        this.tweens.add({ targets: suite, alpha: { from: 1, to: 0.3 }, duration: 600, yoyo: true, repeat: -1 });
        this.dialogue = { lignes, index: 0, ensuite, texte: bulle.texte, pingouin, objets: [voile, suite, ...bulle.objets] };
        this.afficherLigne();
    }

    afficherLigne() {
        const d = this.dialogue;
        const ligne = d.texte.getWrappedText(insecable(d.lignes[d.index])).join("\n");
        d.texte.setText("");
        d.complet = false;
        d.ligne = ligne;
        d.pingouin.parler(true);
        let n = 0;
        if (d.machine) d.machine.remove();
        d.machine = this.time.addEvent({
            delay: 26, repeat: ligne.length - 1,
            callback: () => {
                n += 1;
                d.texte.setText(ligne.slice(0, n));
                if (n % 3 === 0 && ligne[n - 1].trim()) this.sons.blip();
                if (n >= ligne.length) {
                    d.complet = true;
                    d.pingouin.parler(false);
                }
            },
        });
    }

    avancerHistoire() {
        const d = this.dialogue;
        if (!d) return;
        if (!d.complet) {
            d.machine.remove();
            d.texte.setText(d.ligne);
            d.pingouin.parler(false);
            d.complet = true;
            return;
        }
        d.index += 1;
        if (d.index < d.lignes.length) {
            this.afficherLigne();
            return;
        }
        d.machine.remove();
        d.objets.forEach((o) => { this.tweens.killTweensOf(o); o.destroy(); });
        d.pingouin.detruire();
        this.dialogue = null;
        d.ensuite();
    }

    montrerClassement(mode, difficulte, surligne = -1, { choix = false, ensuite = null } = {}) {
        const { W, k } = this;
        const p = this.ouvrirPanneau(470, choix ? 430 : 380);
        const fermer = () => {
            p.fermer();
            if (ensuite) ensuite();
        };
        p.principal = p.echap = fermer;
        p.ajouter(this.add.text(W / 2, p.y + 38 * k, "Classement", this.titre(34)).setOrigin(0.5));
        let y = p.y + 72 * k;
        if (choix) {
            Object.entries(NOMS_MODES).forEach(([m, texte], i) => {
                p.ajouter(this.creerBouton(W / 2 + (i - 1) * 146 * k, y, texte, () => {
                    p.fermer();
                    this.montrerClassement(m, difficulte, -1, { choix, ensuite });
                }, { largeur: 138, hauteur: 34, taille: 14, couleur: m === mode ? 0xd83445 : 0x35608f }));
            });
            y += 42 * k;
            Object.entries(DIFFICULTES).forEach(([d, def], i) => {
                p.ajouter(this.creerBouton(W / 2 + (i - 1) * 130 * k, y, def.nom, () => {
                    p.fermer();
                    this.montrerClassement(mode, d, -1, { choix, ensuite });
                }, { largeur: 120, hauteur: 32, taille: 15, couleur: d === difficulte ? 0xd83445 : 0x35608f }));
            });
            y += 22 * k;
        } else {
            const titreMode = NOMS_MODES[mode];
            p.ajouter(this.add.text(W / 2, y, `${titreMode} · ${DIFFICULTES[difficulte].nom}`, this.style(15, "#cfe6f5")).setOrigin(0.5));
        }
        const liste = lireClassement(mode, difficulte);
        const yListe = y + 34 * k;
        if (!liste.length) {
            p.ajouter(this.add.text(W / 2, yListe + 70 * k, "Personne pour l'instant.\nÀ toi de jouer !", { ...this.style(18), align: "center" }).setOrigin(0.5));
        }
        const couleursRang = ["#f4c95d", "#d9d9e6", "#e0a070"];
        liste.forEach((e, i) => {
            const ly = yListe + i * 36 * k;
            const couleur = i === surligne ? "#5ee08a" : "#f6efe0";
            if (i === surligne) {
                const fond = this.add.graphics();
                fond.fillStyle(0x5ee08a, 0.15);
                fond.fillRoundedRect(p.x + 20 * k, ly - 16 * k, p.w - 40 * k, 32 * k, 10 * k);
                p.ajouter(fond);
            }
            p.ajouter(this.add.text(p.x + 40 * k, ly, `${i + 1}.`, this.style(19, couleursRang[i] || couleur)).setOrigin(0, 0.5));
            p.ajouter(this.add.text(p.x + 76 * k, ly, e.nom, this.style(19, couleur)).setOrigin(0, 0.5));
            const valeur = mode === "tour" ? formaterTemps(e.temps) : formaterNombre(e.score);
            const detail = mode === "tour" ? `${e.pieces ?? "?"} cadeaux` : mode === "kaizen" ? `palier ${e.palier ?? 0}` : `${e.lignes ?? 0} lignes`;
            p.ajouter(this.add.text(p.x + p.w - 150 * k, ly, valeur, this.style(19, couleur)).setOrigin(1, 0.5));
            p.ajouter(this.add.text(p.x + p.w - 40 * k, ly, detail, this.style(14, "#cfe6f5")).setOrigin(1, 0.5));
        });
        p.ajouter(this.creerBouton(W / 2, p.y + p.h - 38 * k, "Retour", fermer, { largeur: 170 }));
    }

    demanderNom(mode, difficulte, entree, ensuite) {
        const rang = rangDansClassement(mode, difficulte, entree);
        if (rang < 0) {
            if (ensuite) ensuite(-1);
            return;
        }
        const { W, k } = this;
        const p = this.ouvrirPanneau(440, 260);
        p.ajouter(this.add.text(W / 2, p.y + 40 * k, "Nouveau record !", this.titre(34)).setOrigin(0.5));
        const place = rang === 0 ? "1er" : `${rang + 1}e`;
        p.ajouter(this.add.text(W / 2, p.y + 82 * k, `Tu es ${place} du classement. Écris ton prénom :`, this.style(16)).setOrigin(0.5));
        const zx = W / 2 - 140 * k, zy = p.y + 104 * k;
        const champ = this.add.graphics()
            .setInteractive(new Phaser.Geom.Rectangle(zx, zy, 280 * k, 46 * k), Phaser.Geom.Rectangle.Contains);
        champ.fillStyle(0xf6fbff, 1);
        champ.fillRoundedRect(zx, zy, 280 * k, 46 * k, 10 * k);
        champ.lineStyle(2.5 * k, 0xc9a24a, 1);
        champ.strokeRoundedRect(zx, zy, 280 * k, 46 * k, 10 * k);
        champ.on("pointerdown", (pt, x, y, e) => { e.stopPropagation(); html.focus(); });
        p.ajouter(champ);
        const texte = p.ajouter(this.add.text(W / 2, zy + 23 * k, "", {
            fontFamily: NOEL_POLICE, fontStyle: "600", fontSize: `${Math.round(23 * k)}px`, color: "#1b2433", resolution: 2,
        }).setOrigin(0.5));
        const curseur = p.ajouter(this.add.rectangle(W / 2, zy + 23 * k, 2 * k, 26 * k, 0x1b2433));
        this.tweens.add({ targets: curseur, alpha: { from: 1, to: 0 }, duration: 450, yoyo: true, repeat: -1 });
        const html = document.createElement("input");
        html.type = "text";
        html.maxLength = 12;
        html.autocomplete = "off";
        html.setAttribute("aria-label", "Ton prénom");
        html.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0";
        html.value = String(lireStockage(CLE_DERNIER_NOM, "")).slice(0, 12);
        document.body.appendChild(html);
        this.input.keyboard.disableGlobalCapture();
        const afficher = () => {
            texte.setText(html.value);
            curseur.x = W / 2 + texte.width / 2 + 3 * k;
        };
        const valider = () => {
            if (!this.saisie) return;
            const tape = html.value.trim();
            if (tape) ecrireStockage(CLE_DERNIER_NOM, tape);
            this.saisie.retirer();
            this.saisie = null;
            p.fermer();
            const index = ajouterAuClassement(mode, difficulte, { ...entree, nom: tape || "Glaçon" });
            if (ensuite) ensuite(index);
        };
        const refocus = () => { if (this.saisie) html.focus(); };
        this.saisie = {
            retirer: () => {
                html.remove();
                this.input.off("pointerdown", refocus);
                this.input.keyboard.enableGlobalCapture();
            },
        };
        html.addEventListener("input", () => {
            const propre = html.value.replace(/[^\p{L}\p{N} '-]/gu, "").slice(0, 12);
            if (propre !== html.value) html.value = propre;
            afficher();
        });
        html.addEventListener("keydown", (e) => {
            e.stopPropagation();
            if (e.key === "Enter") {
                e.preventDefault();
                valider();
            }
        });
        this.input.on("pointerdown", refocus);
        afficher();
        html.focus();
        p.ajouter(this.creerBouton(W / 2, p.y + p.h - 44 * k, "OK", valider, { largeur: 150, principal: true }));
    }
}
