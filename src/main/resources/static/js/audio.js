(() => {
    const STORAGE_KEY = "abyssEchoMuted";
    const MASTER_GAIN = 0.25;
    const MAX_OSCILLATORS = 12;
    const MIN_SOUND_INTERVAL_MS = 50;
    const activeOscillators = new Set();
    const lastPlayedAt = new Map();
    let audioContext = null;
    let masterGain = null;
    let muteGain = null;
    let muted = false;

    try {
        muted = window.localStorage.getItem(STORAGE_KEY) === "true";
    } catch {
        muted = false;
    }

    const sounds = {
        shoot: {
            tones: [{ type: "triangle", from: 1050, to: 1500, duration: 0.08, volume: 0.12 }]
        },
        boom: {
            tones: [{ type: "sawtooth", from: 100, to: 45, duration: 0.3, volume: 0.2 }],
            noise: { duration: 0.3, volume: 0.16 }
        },
        frost: {
            tones: [{ type: "sine", from: 1450, to: 650, duration: 0.15, volume: 0.12 }]
        },
        kill: {
            tones: [{ type: "triangle", from: 620, to: 430, duration: 0.1, volume: 0.1 }]
        },
        place: {
            tones: [
                { type: "sine", from: 520, to: 660, duration: 0.1, delay: 0, volume: 0.1 },
                { type: "sine", from: 780, to: 920, duration: 0.08, delay: 0.07, volume: 0.1 }
            ]
        },
        wave: {
            tones: [
                { type: "triangle", from: 523, to: 523, duration: 0.32, delay: 0, volume: 0.09 },
                { type: "triangle", from: 659, to: 659, duration: 0.32, delay: 0.08, volume: 0.09 },
                { type: "triangle", from: 784, to: 784, duration: 0.32, delay: 0.16, volume: 0.09 }
            ]
        },
        win: {
            tones: [
                { type: "sine", from: 523, to: 523, duration: 0.42, delay: 0, volume: 0.1 },
                { type: "sine", from: 659, to: 659, duration: 0.42, delay: 0.18, volume: 0.1 },
                { type: "sine", from: 784, to: 784, duration: 0.42, delay: 0.36, volume: 0.1 },
                { type: "sine", from: 1047, to: 1047, duration: 0.42, delay: 0.58, volume: 0.1 }
            ]
        },
        lose: {
            tones: [{ type: "sawtooth", from: 190, to: 65, duration: 1, volume: 0.13 }]
        }
    };

    function init() {
        if (!audioContext) {
            const AudioContextType = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextType) {
                return false;
            }
            try {
                audioContext = new AudioContextType();
                masterGain = audioContext.createGain();
                masterGain.gain.value = MASTER_GAIN;
                muteGain = audioContext.createGain();
                muteGain.gain.value = muted ? 0 : 1;
                masterGain.connect(muteGain);
                muteGain.connect(audioContext.destination);
            } catch {
                audioContext = null;
                masterGain = null;
                muteGain = null;
                return false;
            }
        }

        try {
            const resumePromise = audioContext.resume();
            if (resumePromise && typeof resumePromise.catch === "function") {
                resumePromise.catch(() => {});
            }
        } catch {
            return false;
        }
        return true;
    }

    function setMuted(value) {
        muted = Boolean(value);
        try {
            window.localStorage.setItem(STORAGE_KEY, String(muted));
        } catch {
            muted = false;
        }

        if (muteGain && audioContext) {
            try {
                muteGain.gain.setTargetAtTime(muted ? 0 : 1, audioContext.currentTime, 0.01);
            } catch {
                muted = false;
            }
        }
        return muted;
    }

    function isMuted() {
        return muted;
    }

    function scheduleTone(note, startAt) {
        const oscillator = audioContext.createOscillator();
        const envelope = audioContext.createGain();
        const toneStart = startAt + (note.delay || 0);
        const toneEnd = toneStart + note.duration;
        const attackEnd = Math.min(toneStart + 0.008, toneEnd);

        oscillator.type = note.type;
        oscillator.frequency.setValueAtTime(note.from, toneStart);
        if (note.to !== note.from) {
            oscillator.frequency.exponentialRampToValueAtTime(note.to, toneEnd);
        }
        envelope.gain.setValueAtTime(0.0001, toneStart);
        envelope.gain.exponentialRampToValueAtTime(note.volume, attackEnd);
        envelope.gain.exponentialRampToValueAtTime(0.0001, toneEnd);
        oscillator.connect(envelope);
        envelope.connect(masterGain);
        activeOscillators.add(oscillator);
        oscillator.addEventListener("ended", () => {
            activeOscillators.delete(oscillator);
            oscillator.disconnect();
            envelope.disconnect();
        }, { once: true });
        oscillator.start(toneStart);
        oscillator.stop(toneEnd + 0.01);
    }

    function scheduleNoise(noise, startAt) {
        const frameCount = Math.max(1, Math.ceil(audioContext.sampleRate * noise.duration));
        const buffer = audioContext.createBuffer(1, frameCount, audioContext.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let index = 0; index < frameCount; index += 1) {
            samples[index] = (Math.random() * 2 - 1) * (1 - index / frameCount);
        }

        const source = audioContext.createBufferSource();
        const envelope = audioContext.createGain();
        const endAt = startAt + noise.duration;
        source.buffer = buffer;
        envelope.gain.setValueAtTime(noise.volume, startAt);
        envelope.gain.exponentialRampToValueAtTime(0.0001, endAt);
        source.connect(envelope);
        envelope.connect(masterGain);
        source.addEventListener("ended", () => {
            source.disconnect();
            envelope.disconnect();
        }, { once: true });
        source.start(startAt);
        source.stop(endAt);
    }

    function play(name) {
        const sound = sounds[name];
        if (!sound || !audioContext || muted || document.hidden) {
            return false;
        }
        const nowMs = performance.now();
        const previousPlay = lastPlayedAt.get(name);
        if (previousPlay !== undefined && nowMs - previousPlay < MIN_SOUND_INTERVAL_MS) {
            return false;
        }

        const tones = sound.tones || [];
        if (activeOscillators.size + tones.length > MAX_OSCILLATORS) {
            return false;
        }

        lastPlayedAt.set(name, nowMs);
        try {
            const startAt = audioContext.currentTime;
            tones.forEach((note) => scheduleTone(note, startAt));
            if (sound.noise) {
                scheduleNoise(sound.noise, startAt);
            }
            return true;
        } catch {
            return false;
        }
    }

    function handleVisibilityChange() {
        if (!audioContext) {
            return;
        }
        try {
            const operation = document.hidden ? audioContext.suspend() : audioContext.resume();
            if (operation && typeof operation.catch === "function") {
                operation.catch(() => {});
            }
        } catch {
            return;
        }
    }

    const AudioFx = Object.freeze({ init, play, setMuted, isMuted });
    window.AudioFx = AudioFx;
    document.addEventListener("pointerdown", () => {
        AudioFx.init();
    }, { capture: true, once: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);
})();
