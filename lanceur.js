"use strict";

chargerPolices().then(() => {
    window.jeu = new Phaser.Game({
        type: Phaser.AUTO,
        parent: "jeu",
        backgroundColor: "#050b16",
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: 1280, height: 720 },
        scene: [MenuPileScene, PileClassiqueScene, TourCadeauxScene, KaizenScene],
    });
});
