document.addEventListener('DOMContentLoaded', function () {
    const audioMap = {
        click: '/audio/click.mp3',
        attack: '/audio/attack.mp3',
        boss: '/audio/boss.mp3',
        victory: '/audio/victory.mp3',
        defeat: '/audio/defeat.mp3'
    };

    const playSound = (name) => {
        if (!window.audioEnabled) {
            return;
        }
        const src = audioMap[name];
        if (!src) {
            return;
        }
        const audio = new Audio(src);
        audio.volume = 0.3;
        audio.play().catch(() => {});
    };

    document.querySelectorAll('button, .btn').forEach((element) => {
        element.addEventListener('click', () => playSound('click'));
    });

    const attackButton = document.querySelector('form[action="/battle/attack"] button');
    if (attackButton) {
        attackButton.addEventListener('click', () => playSound('attack'));
    }

    const victoryEl = document.querySelector('[data-battle-result="victory"]');
    if (victoryEl) {
        playSound('victory');
    }
    const defeatEl = document.querySelector('[data-battle-result="defeat"]');
    if (defeatEl) {
        playSound('defeat');
    }

    const bossEntrance = document.querySelector('[data-boss-entrance="true"]');
    if (bossEntrance) {
        playSound('boss');
    }
});
