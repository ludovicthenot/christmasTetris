"use strict";

const PINGOUIN_RESOLUTION = 1.6;
const PINGOUIN_SOL = 262;
const PINGOUIN_CENTRE = 100;

const PINGOUIN_DEFS = `<defs>
<radialGradient id="plumes" cx="0.38" cy="0.3" r="0.85"><stop offset="0" stop-color="#40577c"/><stop offset="0.55" stop-color="#22304a"/><stop offset="1" stop-color="#141b2b"/></radialGradient>
<radialGradient id="ventre" cx="0.42" cy="0.32" r="0.75"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d6e4f2"/></radialGradient>
<linearGradient id="orange" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc44f"/><stop offset="1" stop-color="#ea8616"/></linearGradient>
<linearGradient id="rouge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4565f"/><stop offset="1" stop-color="#a41d29"/></linearGradient>
<linearGradient id="vert" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#43c47e"/><stop offset="1" stop-color="#1b7a44"/></linearGradient>
</defs>`;

const TRAIT = `stroke="#101624" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const TRAIT_FIN = `stroke="#101624" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;

const yeuxOuverts = (cy = 95, ry = 10.5) => `
<ellipse cx="82" cy="${cy}" rx="8.5" ry="${ry}" fill="#141821"/>
<ellipse cx="118" cy="${cy}" rx="8.5" ry="${ry}" fill="#141821"/>
<circle cx="85.5" cy="${cy - 5}" r="3.4" fill="#ffffff"/>
<circle cx="121.5" cy="${cy - 5}" r="3.4" fill="#ffffff"/>
<circle cx="79" cy="${cy + 5}" r="1.7" fill="#ffffff"/>
<circle cx="115" cy="${cy + 5}" r="1.7" fill="#ffffff"/>`;

const SOURCILS = (pente) => `
<path d="M71 ${84 + pente} L 90 ${78}" fill="none" stroke="#141821" stroke-width="3.5" stroke-linecap="round"/>
<path d="M110 ${78} L 129 ${84 + pente}" fill="none" stroke="#141821" stroke-width="3.5" stroke-linecap="round"/>`;

const BOITE_YEUX = [64, 72, 72, 42];
const PIVOT_YEUX = [100, 95];

const PINGOUIN_PIECES = {
    "aile-gauche": {
        boite: [6, 144, 56, 82], pivot: [52, 156],
        svg: `<path d="M56 150 C 40 152 22 176 13 205 C 9 217 19 222 27 213 C 41 197 53 181 59 166 Z" fill="url(#plumes)" ${TRAIT}/>
<path d="M44 162 C 34 172 25 189 19 203" fill="none" stroke="#5a739a" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>`,
    },
    "aile-droite": {
        boite: [138, 144, 56, 82], pivot: [148, 156],
        svg: `<path d="M144 150 C 160 152 178 176 187 205 C 191 217 181 222 173 213 C 159 197 147 181 141 166 Z" fill="url(#plumes)" ${TRAIT}/>
<path d="M156 162 C 166 172 175 189 181 203" fill="none" stroke="#5a739a" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>`,
    },
    "pied-gauche": {
        boite: [56, 238, 46, 28], pivot: [80, 250],
        svg: `<path d="M60 255 C 60 245 72 242 83 244 C 95 246 100 253 97 259 C 90 263 66 263 60 255 Z" fill="url(#orange)" ${TRAIT}/>
<path d="M75 252 L 74 259 M85 251 L 86 259" fill="none" stroke="#c46a10" stroke-width="2" stroke-linecap="round"/>`,
    },
    "pied-droit": {
        boite: [98, 238, 46, 28], pivot: [120, 250],
        svg: `<path d="M140 255 C 140 245 128 242 117 244 C 105 246 100 253 103 259 C 110 263 134 263 140 255 Z" fill="url(#orange)" ${TRAIT}/>
<path d="M125 252 L 126 259 M115 251 L 114 259" fill="none" stroke="#c46a10" stroke-width="2" stroke-linecap="round"/>`,
    },
    corps: {
        boite: [36, 112, 128, 150], pivot: [100, 262],
        svg: `<path d="M100 116 C 142 116 161 158 161 199 C 161 238 134 257 100 257 C 66 257 39 238 39 199 C 39 158 58 116 100 116 Z" fill="url(#plumes)" ${TRAIT}/>
<path d="M100 138 C 127 138 143 168 143 201 C 143 231 125 248 100 248 C 75 248 57 231 57 201 C 57 168 73 138 100 138 Z" fill="url(#ventre)"/>
<ellipse cx="78" cy="178" rx="7" ry="16" fill="#ffffff" opacity="0.65" transform="rotate(18 78 178)"/>`,
    },
    tete: {
        boite: [42, 34, 116, 116], pivot: [100, 140],
        svg: `<circle cx="100" cy="92" r="54" fill="url(#plumes)" ${TRAIT}/>
<path d="M100 84 C 93 69 64 64 57 88 C 51 111 70 137 100 139 C 130 137 149 111 143 88 C 136 64 107 69 100 84 Z" fill="url(#ventre)"/>
<ellipse cx="69" cy="114" rx="9" ry="5.5" fill="#ff8fa3" opacity="0.6"/>
<ellipse cx="131" cy="114" rx="9" ry="5.5" fill="#ff8fa3" opacity="0.6"/>
<ellipse cx="76" cy="60" rx="15" ry="8" fill="#ffffff" opacity="0.18" transform="rotate(-28 76 60)"/>`,
    },
    "yeux-ouverts": { boite: BOITE_YEUX, pivot: PIVOT_YEUX, svg: yeuxOuverts() },
    "yeux-fermes": {
        boite: BOITE_YEUX, pivot: PIVOT_YEUX,
        svg: `<path d="M73 96 Q 82 101 91 96" fill="none" stroke="#141821" stroke-width="3.5" stroke-linecap="round"/>
<path d="M109 96 Q 118 101 127 96" fill="none" stroke="#141821" stroke-width="3.5" stroke-linecap="round"/>`,
    },
    "yeux-joie": {
        boite: BOITE_YEUX, pivot: PIVOT_YEUX,
        svg: `<path d="M73 99 Q 82 86 91 99" fill="none" stroke="#141821" stroke-width="4" stroke-linecap="round"/>
<path d="M109 99 Q 118 86 127 99" fill="none" stroke="#141821" stroke-width="4" stroke-linecap="round"/>`,
    },
    "yeux-inquiets": { boite: BOITE_YEUX, pivot: PIVOT_YEUX, svg: yeuxOuverts(97, 10) + SOURCILS(0) },
    "yeux-tristes": {
        boite: BOITE_YEUX, pivot: PIVOT_YEUX,
        svg: `${yeuxOuverts(99, 8.5)}${SOURCILS(3)}
<path d="M76 106 Q 72.5 111 76 113.5 Q 79.5 111 76 106 Z" fill="#8fd6ff" stroke="#2a6f9e" stroke-width="1"/>`,
    },
    "bec-haut": {
        boite: [84, 98, 32, 20], pivot: [100, 104],
        svg: `<path d="M87 104 Q 100 97 113 104 Q 107 114 100 116 Q 93 114 87 104 Z" fill="url(#orange)" ${TRAIT_FIN}/>
<path d="M93 103.5 Q 100 100.5 106 103.5" fill="none" stroke="#fff3c4" stroke-width="2" stroke-linecap="round" opacity="0.85"/>`,
    },
    "bec-bas": {
        boite: [88, 106, 24, 18], pivot: [100, 111],
        svg: `<path d="M91 111 Q 100 108 109 111 Q 104 121 100 122 Q 96 121 91 111 Z" fill="#e07d12" ${TRAIT_FIN}/>
<ellipse cx="100" cy="111.8" rx="6" ry="2.2" fill="#7a1f2b"/>`,
    },
    bonnet: {
        boite: [44, 0, 126, 68], pivot: [100, 56],
        svg: `<path d="M56 52 C 56 22 84 5 114 6 C 140 7 158 20 166 38 C 156 32 146 30 138 33 C 141 40 143 46 144 52 Z" fill="url(#rouge)" ${TRAIT}/>
<path d="M78 30 C 90 16 108 12 124 14" fill="none" stroke="#ff8f97" stroke-width="3" stroke-linecap="round" opacity="0.6"/>
<rect x="47" y="45" width="106" height="19" rx="9.5" fill="#fbf6ea" ${TRAIT}/>
<circle cx="64" cy="52" r="2.2" fill="#e2dccb"/><circle cx="84" cy="57" r="2.4" fill="#e2dccb"/>
<circle cx="104" cy="51" r="2.2" fill="#e2dccb"/><circle cx="124" cy="57" r="2.4" fill="#e2dccb"/>
<circle cx="142" cy="52" r="2.2" fill="#e2dccb"/>`,
    },
    pompon: {
        boite: [152, 28, 28, 28], pivot: [164, 34],
        svg: `<circle cx="166" cy="42" r="10.5" fill="#fbf6ea" ${TRAIT}/>
<circle cx="162.5" cy="38.5" r="3.5" fill="#ffffff"/>
<path d="M159.5 47 Q 166 51 172.5 46" fill="none" stroke="#e2dccb" stroke-width="2" stroke-linecap="round"/>`,
    },
    echarpe: {
        boite: [40, 124, 120, 38], pivot: [100, 145],
        svg: `<path d="M46 133 Q 100 149 154 133 L 156 146 Q 100 164 44 146 Z" fill="url(#vert)" ${TRAIT}/>
<path d="M50 140 Q 100 156 150 140" fill="none" stroke="#fbf6ea" stroke-width="3.5" stroke-dasharray="5 9" stroke-linecap="round"/>`,
    },
    "echarpe-bout": {
        boite: [108, 136, 40, 76], pivot: [122, 146],
        svg: `<path d="M114 146 L 130 144 L 140 196 L 122 199 Z" fill="url(#vert)" ${TRAIT}/>
<path d="M117 162 L 133 160 M120 178 L 137 176" fill="none" stroke="#fbf6ea" stroke-width="4"/>
<path d="M124 201 L 123 208 M129 200 L 129 207 M134 199 L 135 206 M139 198 L 140 204" fill="none" stroke="#1b7a44" stroke-width="2.5" stroke-linecap="round"/>
<circle cx="122" cy="146" r="7.5" fill="url(#vert)" ${TRAIT}/>`,
    },
};

const EXPRESSIONS_YEUX = { normal: "yeux-ouverts", joie: "yeux-joie", inquiet: "yeux-inquiets", triste: "yeux-tristes" };

function svgPiecePingouin(nom) {
    const p = PINGOUIN_PIECES[nom];
    const [x, y, w, h] = p.boite;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${PINGOUIN_DEFS}${p.svg}</svg>`;
}

const PINGOUIN_URLS = {};

function chargerPingouin(scene) {
    Object.keys(PINGOUIN_PIECES).forEach((nom) => {
        const cle = `pingouin-${nom}`;
        if (scene.textures.exists(cle)) return;
        if (!PINGOUIN_URLS[nom]) {
            PINGOUIN_URLS[nom] = URL.createObjectURL(new Blob([svgPiecePingouin(nom)], { type: "image/svg+xml" }));
        }
        scene.load.svg(cle, PINGOUIN_URLS[nom], { scale: PINGOUIN_RESOLUTION });
    });
}

function svgPingouinComplet() {
    const ordre = [
        ["pied-gauche"], ["pied-droit"], ["aile-gauche"], ["aile-droite"], ["corps"], ["tete"],
        ["yeux-ouverts"], ["yeux-fermes", true], ["yeux-joie", true], ["yeux-inquiets", true], ["yeux-tristes", true],
        ["bec-bas"], ["bec-haut"], ["bonnet"], ["pompon"], ["echarpe"], ["echarpe-bout"],
    ];
    const groupes = ordre.map(([nom, cache]) => {
        const p = PINGOUIN_PIECES[nom];
        const contenu = p.svg.replace(/url\(#/g, "url(#glacon-");
        return `<g id="${nom}" data-pivot="${p.pivot.join(" ")}" style="transform-origin: ${p.pivot[0]}px ${p.pivot[1]}px"${cache ? ' display="none"' : ""}>\n${contenu}\n</g>`;
    });
    const defs = PINGOUIN_DEFS.replace(/id="/g, 'id="glacon-');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="540" viewBox="0 0 200 270">\n<title>Glaçon, le pingouin emballeur</title>\n${defs}\n${groupes.join("\n")}\n</svg>\n`;
}

class Pingouin extends Phaser.GameObjects.Container {
    constructor(scene, x, y, hauteur) {
        super(scene, x, y);
        scene.add.existing(this);
        this.u = hauteur / PINGOUIN_SOL;
        this.echelleImage = this.u / PINGOUIN_RESOLUTION;
        this.expression = "normal";
        this.clignement = false;
        this.tweensIdle = [];
        this.gestes = [];

        this.saut = scene.add.container(0, 0);
        this.add(this.saut);
        const sol = [PINGOUIN_CENTRE, PINGOUIN_SOL];
        this.piedG = this.membre("pied-gauche", this.saut, sol);
        this.piedD = this.membre("pied-droit", this.saut, sol);
        this.corps = scene.add.container(0, 0);
        this.saut.add(this.corps);
        this.aileG = this.membre("aile-gauche", this.corps, sol);
        this.aileD = this.membre("aile-droite", this.corps, sol);
        this.ventre = this.membre("corps", this.corps, sol);
        this.tete = this.membre(null, this.corps, sol, [100, 140]);
        this.teteAnim = scene.add.container(0, 0);
        this.tete.c.add(this.teteAnim);
        const cou = [100, 140];
        this.crane = this.membre("tete", this.teteAnim, cou);
        this.yeux = this.membre("yeux-ouverts", this.teteAnim, cou);
        this.becBas = this.membre("bec-bas", this.teteAnim, cou);
        this.becHaut = this.membre("bec-haut", this.teteAnim, cou);
        this.bonnet = this.membre("bonnet", this.teteAnim, cou);
        this.pompon = this.membre("pompon", this.bonnet.c, [100, 56]);
        this.echarpe = this.membre("echarpe", this.corps, sol);
        this.echarpeBout = this.membre("echarpe-bout", this.corps, sol);

        this.yeuxX0 = this.yeux.c.x;
        this.yeuxY0 = this.yeux.c.y;
        this.becBasY0 = this.becBas.img.y;
        this.demarrerIdle();
        this.programmerClignement();
    }

    membre(nom, parent, pivotParent, pivotPropre = null) {
        const pivot = pivotPropre || PINGOUIN_PIECES[nom].pivot;
        const u = this.u;
        const c = this.scene.add.container((pivot[0] - pivotParent[0]) * u, (pivot[1] - pivotParent[1]) * u);
        parent.add(c);
        let img = null;
        if (nom) {
            const [bx, by, bw, bh] = PINGOUIN_PIECES[nom].boite;
            img = this.scene.add.image(0, 0, `pingouin-${nom}`)
                .setOrigin((pivot[0] - bx) / bw, (pivot[1] - by) / bh)
                .setScale(this.echelleImage);
            c.add(img);
        }
        return { c, img };
    }

    idle(config) {
        const t = this.scene.tweens.add({ yoyo: true, repeat: -1, ease: "Sine.easeInOut", ...config });
        this.tweensIdle.push(t);
        return t;
    }

    demarrerIdle() {
        this.idle({ targets: this.corps, scaleY: { from: 1, to: 1.03 }, scaleX: { from: 1, to: 0.99 }, duration: 1150 });
        this.idle({ targets: this.tete.c, angle: { from: -3, to: 3 }, duration: 1800 });
        this.idle({ targets: this.pompon.c, angle: { from: -14, to: 12 }, duration: 900 });
        this.idle({ targets: this.bonnet.c, angle: { from: -2, to: 2 }, duration: 1500, delay: 200 });
        this.idle({ targets: this.aileG.c, angle: { from: 0, to: 5 }, duration: 1300 });
        this.idle({ targets: this.aileD.c, angle: { from: 0, to: -5 }, duration: 1300, delay: 150 });
        this.idle({ targets: this.echarpeBout.c, angle: { from: -4, to: 7 }, duration: 1100 });
    }

    programmerClignement() {
        this.minuteurClignement = this.scene.time.delayedCall(Phaser.Math.Between(2200, 4200), () => {
            if (!this.active) return;
            const base = EXPRESSIONS_YEUX[this.expression];
            if (base === "yeux-ouverts" || base === "yeux-inquiets") {
                this.clignement = true;
                this.yeux.img.setTexture("pingouin-yeux-fermes");
                this.scene.time.delayedCall(120, () => {
                    if (!this.active) return;
                    this.clignement = false;
                    this.yeux.img.setTexture(`pingouin-${EXPRESSIONS_YEUX[this.expression]}`);
                });
            }
            this.programmerClignement();
        });
    }

    geste(config) {
        const t = this.scene.tweens.add(config);
        this.gestes.push(t);
        return t;
    }

    arreterGestes(cibles) {
        cibles.forEach((c) => this.scene.tweens.killTweensOf(c));
    }

    setExpression(nom) {
        this.expression = EXPRESSIONS_YEUX[nom] ? nom : "normal";
        if (!this.clignement) this.yeux.img.setTexture(`pingouin-${EXPRESSIONS_YEUX[this.expression]}`);
        return this;
    }

    regarder(dx, dy = 0) {
        const u = this.u;
        this.yeux.c.x = this.yeuxX0 + Phaser.Math.Clamp(dx, -1, 1) * 3.5 * u;
        this.yeux.c.y = this.yeuxY0 + Phaser.Math.Clamp(dy, -1, 1) * 2.5 * u;
        return this;
    }

    regarderPoint(x, y) {
        const m = this.getWorldTransformMatrix();
        const tx = m.tx, ty = m.ty - 150 * this.u * this.scaleY;
        return this.regarder((x - tx) / (220 * this.u), (y - ty) / (220 * this.u));
    }

    parler(oui) {
        if (!this.active) return this;
        this.arreterGestes([this.becBas.img, this.teteAnim]);
        this.becBas.img.y = this.becBasY0;
        this.teteAnim.angle = this.expression === "triste" ? 6 : 0;
        this.parle = oui;
        if (!oui) return this;
        const u = this.u;
        this.geste({ targets: this.becBas.img, y: this.becBasY0 + 5 * u, duration: 105, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        this.geste({ targets: this.teteAnim, angle: { from: -4, to: 4 }, duration: 260, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        return this;
    }

    battre(aile, de, a, fois, duree = 140) {
        this.arreterGestes([aile.img]);
        aile.img.angle = 0;
        this.geste({
            targets: aile.img, angle: { from: de, to: a }, duration: duree, yoyo: true, repeat: fois - 1, ease: "Sine.easeInOut",
            onComplete: () => this.geste({ targets: aile.img, angle: 0, duration: 200 }),
        });
    }

    saluer() {
        this.arreterGestes([this.aileD.img]);
        this.geste({
            targets: this.aileD.img, angle: -105, duration: 260, ease: "Back.easeOut",
            onComplete: () => this.geste({
                targets: this.aileD.img, angle: { from: -105, to: -140 }, duration: 170, yoyo: true, repeat: 3, ease: "Sine.easeInOut",
                onComplete: () => this.geste({ targets: this.aileD.img, angle: 0, duration: 300, ease: "Sine.easeInOut" }),
            }),
        });
        return this;
    }

    sauter(hauteur = 40, fois = 1) {
        const u = this.u;
        this.arreterGestes([this.saut]);
        this.saut.y = 0;
        this.saut.scaleY = 1;
        this.geste({
            targets: this.saut, scaleY: 0.88, scaleX: 1.08, duration: 90, yoyo: true, ease: "Quad.easeOut",
            onComplete: () => this.geste({
                targets: this.saut, y: -hauteur * u, duration: 230, yoyo: true, ease: "Quad.easeOut", repeat: fois - 1,
                onComplete: () => {
                    this.saut.y = 0;
                    this.geste({ targets: this.saut, scaleY: 0.92, scaleX: 1.05, duration: 80, yoyo: true });
                },
            }),
        });
        return this;
    }

    joie(duree = 1500) {
        this.setExpression("joie");
        this.sauter(42, 2);
        this.battre(this.aileG, 0, 70, 6, 120);
        this.battre(this.aileD, 0, -70, 6, 120);
        if (this.retourNormal) this.retourNormal.remove();
        this.retourNormal = this.scene.time.delayedCall(duree, () => {
            if (this.active && this.expression === "joie") this.setExpression("normal");
        });
        return this;
    }

    content() {
        this.setExpression("joie");
        this.sauter(18, 1);
        this.battre(this.aileD, 0, -55, 2, 120);
        if (this.retourNormal) this.retourNormal.remove();
        this.retourNormal = this.scene.time.delayedCall(800, () => {
            if (this.active && this.expression === "joie") this.setExpression("normal");
        });
        return this;
    }

    inquiet(oui) {
        if (oui === this.estInquiet) return this;
        this.estInquiet = oui;
        this.arreterGestes([this.saut, this.aileG.img, this.aileD.img]);
        this.saut.x = 0;
        this.aileG.img.angle = 0;
        this.aileD.img.angle = 0;
        if (oui) {
            this.setExpression("inquiet");
            const u = this.u;
            this.geste({ targets: this.saut, x: { from: -1.4 * u, to: 1.4 * u }, duration: 60, yoyo: true, repeat: -1 });
            this.geste({ targets: this.aileG.img, angle: 25, duration: 250, ease: "Sine.easeOut" });
            this.geste({ targets: this.aileD.img, angle: -25, duration: 250, ease: "Sine.easeOut" });
        } else if (this.expression === "inquiet") {
            this.setExpression("normal");
        }
        return this;
    }

    triste() {
        this.inquiet(false);
        this.setExpression("triste");
        this.arreterGestes([this.aileG.img, this.aileD.img, this.teteAnim]);
        this.geste({ targets: this.teteAnim, angle: 6, y: 4 * this.u, duration: 500, ease: "Sine.easeInOut" });
        this.geste({ targets: this.aileG.img, angle: -12, duration: 500 });
        this.geste({ targets: this.aileD.img, angle: 12, duration: 500 });
        return this;
    }

    oups(duree = 1200) {
        this.setExpression("triste");
        this.battre(this.aileG, 0, 40, 2, 110);
        this.battre(this.aileD, 0, -40, 2, 110);
        if (this.retourNormal) this.retourNormal.remove();
        this.retourNormal = this.scene.time.delayedCall(duree, () => {
            if (this.active && this.expression === "triste") this.setExpression(this.estInquiet ? "inquiet" : "normal");
        });
        return this;
    }

    lancerSort() {
        this.arreterGestes([this.aileG.img, this.aileD.img]);
        this.geste({ targets: this.aileG.img, angle: 120, duration: 200, yoyo: true, hold: 350, ease: "Back.easeOut" });
        this.geste({ targets: this.aileD.img, angle: -120, duration: 200, yoyo: true, hold: 350, ease: "Back.easeOut" });
        this.sauter(14, 1);
        return this;
    }

    tenirBonnet(oui) {
        this.arreterGestes([this.aileD.img]);
        this.geste({ targets: this.aileD.img, angle: oui ? -150 : 0, duration: 260, ease: "Sine.easeInOut" });
        return this;
    }

    normal() {
        this.inquiet(false);
        this.arreterGestes([this.teteAnim]);
        this.teteAnim.angle = 0;
        this.teteAnim.y = 0;
        this.setExpression("normal");
        return this;
    }

    detruire() {
        const cibles = [];
        const parcourir = (o) => {
            cibles.push(o);
            if (o.list) o.list.forEach(parcourir);
        };
        parcourir(this);
        cibles.forEach((o) => this.scene.tweens.killTweensOf(o));
        if (this.minuteurClignement) this.minuteurClignement.remove();
        if (this.retourNormal) this.retourNormal.remove();
        this.destroy();
    }
}
