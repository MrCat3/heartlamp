// ========== 呼吸引导 ==========
let fireGazeCurtainEl = null;
let fireGazeTapLayerEl = null;
let fireGazeEntryRingEl = null;
let fireGazeCountdownTimerId = null;
let fireGazeCountdownStartTimeoutId = null;
let fireGazeEntryInProgress = false;
let fireGazeLastTapAt = 0;
let fireGazeExitHintTimerId = null;
let fireGazeLastTapEventAt = 0;

let fireGazeNoiseNode = null;
let fireGazeGainNode = null;
let fireGazePopTimerId = null;
let fireGazeCrackleTimerId = null;
let fireGazeEntryFinalizeTimeoutId = null;

const FIRE_GAZE_VOLUME_MAX = 0.78;
const FIRE_GAZE_VOLUME_DEFAULT = FIRE_GAZE_VOLUME_MAX * 0.8;

function createMeditationFireBuffer(seconds = 2) {
    const ctx = initAudioContext();
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let brown = 0;
    let rumble = 0;
    for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        rumble = (rumble + 0.01 * white) / 1.01;
        brown = (brown + 0.02 * white) / 1.02;

        const hiss = (Math.random() * 2 - 1) * 0.002;
        const flutter = 0.86 + Math.random() * 0.14;

        data[i] = ((rumble * 0.9 + brown * 0.4) * 1.25 + hiss) * flutter;
    }

    return buffer;
}

function toggleBreathing() {
    if (state.isBreathing) {
        exitFireGazeMode();
        return;
    }

    if (!state.isLit) return;
    if (state.isBurning) return;

    state.isBreathing = true;
    resetUI();
    startFireGazeEntry();
}

function ensureFireGazeCurtain() {
    if (fireGazeCurtainEl) return;
    fireGazeCurtainEl = document.createElement('div');
    fireGazeCurtainEl.className = 'fire-gaze-curtain';
    document.body.appendChild(fireGazeCurtainEl);
}

function updateFireGazeCurtain() {
    ensureFireGazeCurtain();
    const rect = elements.flameContainer.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height * 0.55;
    fireGazeCurtainEl.style.background = `radial-gradient(circle at ${x}px ${y}px, rgba(255, 170, 90, 0.10) 0%, rgba(0, 0, 0, 0.88) 58%, rgba(0, 0, 0, 0.96) 100%)`;
}

function removeFireGazeEntryRing() {
    if (!fireGazeEntryRingEl) return;
    try { fireGazeEntryRingEl.remove(); } catch (e) {}
    fireGazeEntryRingEl = null;
}

function updateFireGazeEntryRingPosition() {
    if (!fireGazeEntryRingEl) return;
    const rect = elements.candleWrapper.getBoundingClientRect();
    const padX = 70;
    const padY = 110;
    fireGazeEntryRingEl.style.left = `${rect.left - padX}px`;
    fireGazeEntryRingEl.style.top = `${rect.top - padY}px`;
    fireGazeEntryRingEl.style.width = `${rect.width + padX * 2}px`;
    fireGazeEntryRingEl.style.height = `${rect.height + padY * 2}px`;
}

function positionFireGazeCountdown() {
    const rect = elements.flameContainer.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const top = Math.max(16, rect.top - 54);
    elements.breathGuide.style.left = `${x}px`;
    elements.breathGuide.style.top = `${top}px`;
}

function bumpFireGazeCountdownAnimation() {
    elements.breathGuide.style.animation = 'none';
    void elements.breathGuide.offsetWidth;
    elements.breathGuide.style.animation = 'fire-gaze-countdown-pop 1s ease-out';
}

function showFireGazeExitHint() {
    if (fireGazeExitHintTimerId) {
        clearTimeout(fireGazeExitHintTimerId);
        fireGazeExitHintTimerId = null;
    }

    elements.breathGuide.textContent = '双击退出';
    elements.breathGuide.classList.remove('countdown');

    elements.breathGuide.classList.add('show');
    fireGazeExitHintTimerId = setTimeout(() => {
        elements.breathGuide.classList.remove('show');
        fireGazeExitHintTimerId = null;
    }, 1500);
}

function startFireGazeEntry() {
    if (fireGazeCountdownTimerId) {
        clearInterval(fireGazeCountdownTimerId);
        fireGazeCountdownTimerId = null;
    }

    if (fireGazeCountdownStartTimeoutId) {
        clearTimeout(fireGazeCountdownStartTimeoutId);
        fireGazeCountdownStartTimeoutId = null;
    }

    if (fireGazeEntryFinalizeTimeoutId) {
        clearTimeout(fireGazeEntryFinalizeTimeoutId);
        fireGazeEntryFinalizeTimeoutId = null;
    }

    fireGazeEntryInProgress = true;
    fireGazeLastTapAt = 0;

    hideVolumePopover();
    stopFireGazeSound();
    disableSound();

    document.body.classList.add('fire-gaze-mode');
    updateFireGazeCurtain();

    elements.breathBtn.classList.add('active');

    elements.breathGuide.classList.add('countdown');
    elements.breathGuide.classList.remove('show');
    elements.breathGuide.textContent = '';
    removeFireGazeEntryRing();

    let countdown = 3;
    positionFireGazeCountdown();

    const tick = () => {
        if (!state.isBreathing) return;

        elements.breathGuide.classList.add('show');
        elements.breathGuide.textContent = String(countdown);
        bumpFireGazeCountdownAnimation();
        updateFireGazeCurtain();

        removeFireGazeEntryRing();
        fireGazeEntryRingEl = document.createElement('div');
        fireGazeEntryRingEl.className = 'fire-gaze-entry-ring';
        document.body.appendChild(fireGazeEntryRingEl);
        updateFireGazeEntryRingPosition();
        positionFireGazeCountdown();

        if (countdown === 1) {
            if (fireGazeCountdownTimerId) {
                clearInterval(fireGazeCountdownTimerId);
                fireGazeCountdownTimerId = null;
            }
            fireGazeEntryFinalizeTimeoutId = setTimeout(() => {
                fireGazeEntryFinalizeTimeoutId = null;
                startFireGazeSound();
                enterFireGazeMode();
            }, 1000);
            countdown = 0;
            return;
        }

        countdown -= 1;
    };

    fireGazeCountdownStartTimeoutId = setTimeout(() => {
        fireGazeCountdownStartTimeoutId = null;
        tick();
        fireGazeCountdownTimerId = setInterval(tick, 1000);
    }, 260);
}

function enterFireGazeMode() {
    removeFireGazeEntryRing();
    elements.breathGuide.classList.remove('countdown');
    elements.breathGuide.classList.remove('show');
    elements.breathGuide.textContent = '';
    elements.breathGuide.style.left = '';
    elements.breathGuide.style.top = '';

    updateFireGazeCurtain();
    startFireGazeSound();

    if (!fireGazeTapLayerEl) {
        fireGazeTapLayerEl = document.createElement('div');
        fireGazeTapLayerEl.className = 'fire-gaze-tap-layer';
        document.body.appendChild(fireGazeTapLayerEl);

        const handleTap = () => {
            const now = Date.now();
            if (now - fireGazeLastTapEventAt < 80) return;
            fireGazeLastTapEventAt = now;

            if (now - fireGazeLastTapAt < 320) {
                exitFireGazeMode();
                return;
            }
            fireGazeLastTapAt = now;
            showFireGazeExitHint();
        };

        if (window.PointerEvent) {
            fireGazeTapLayerEl.addEventListener('pointerup', (e) => {
                if (e.pointerType && e.pointerType !== 'touch') return;
                handleTap();
            });
        } else {
            fireGazeTapLayerEl.addEventListener('touchend', (e) => {
                e.preventDefault();
                handleTap();
            }, { passive: false });
        }
    }
}

function exitFireGazeMode() {
    if (fireGazeCountdownTimerId) {
        clearInterval(fireGazeCountdownTimerId);
        fireGazeCountdownTimerId = null;
    }

    if (fireGazeCountdownStartTimeoutId) {
        clearTimeout(fireGazeCountdownStartTimeoutId);
        fireGazeCountdownStartTimeoutId = null;
    }

    if (fireGazeEntryFinalizeTimeoutId) {
        clearTimeout(fireGazeEntryFinalizeTimeoutId);
        fireGazeEntryFinalizeTimeoutId = null;
    }
    fireGazeEntryInProgress = false;

    removeFireGazeEntryRing();
    stopFireGazeSound();

    if (fireGazeTapLayerEl) {
        try { fireGazeTapLayerEl.remove(); } catch (e) {}
        fireGazeTapLayerEl = null;
    }

    if (fireGazeExitHintTimerId) {
        clearTimeout(fireGazeExitHintTimerId);
        fireGazeExitHintTimerId = null;
    }

    elements.breathGuide.classList.remove('show', 'countdown');
    elements.breathGuide.textContent = '';
    elements.breathGuide.style.left = '';
    elements.breathGuide.style.top = '';

    document.body.classList.remove('fire-gaze-mode');
    elements.breathBtn.classList.remove('active');

    if (fireGazeCurtainEl) {
        try { fireGazeCurtainEl.remove(); } catch (e) {}
        fireGazeCurtainEl = null;
    }

    state.isBreathing = false;
    refreshNoisePlayback();
}

function startFireGazeSound() {
    const ctx = initAudioContext();
    if (fireGazeNoiseNode) return;
    stopFireGazeSound();

    const base = ctx.createBufferSource();
    base.buffer = createMeditationFireBuffer(2);
    base.loop = true;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 1700;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 620;
    bandpass.Q.value = 0.85;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -30;
    compressor.knee.value = 22;
    compressor.ratio.value = 3.6;
    compressor.attack.value = 0.02;
    compressor.release.value = 0.22;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(FIRE_GAZE_VOLUME_DEFAULT, ctx.currentTime + 0.18);

    base.connect(lowpass);
    lowpass.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(compressor);
    compressor.connect(ctx.destination);

    base.start();

    fireGazeNoiseNode = base;
    fireGazeGainNode = gain;

    const schedulePop = () => {
        if (!state.isBreathing) return;
        playFireGazePop();
        const next = 260 + Math.random() * 900;
        fireGazePopTimerId = setTimeout(schedulePop, next);
    };

    const scheduleCrackle = () => {
        if (!state.isBreathing) return;
        playFireGazeCrackle();
        const next = 60 + Math.random() * 160;
        fireGazeCrackleTimerId = setTimeout(scheduleCrackle, next);
    };

    fireGazePopTimerId = setTimeout(schedulePop, 420);
    fireGazeCrackleTimerId = setTimeout(scheduleCrackle, 120);
}

function stopFireGazeSound() {
    if (fireGazePopTimerId) {
        clearTimeout(fireGazePopTimerId);
        fireGazePopTimerId = null;
    }

    if (fireGazeCrackleTimerId) {
        clearTimeout(fireGazeCrackleTimerId);
        fireGazeCrackleTimerId = null;
    }

    if (!audioContext) {
        fireGazeNoiseNode = null;
        fireGazeGainNode = null;
        return;
    }

    const ctx = audioContext;
    const nodeToStop = fireGazeNoiseNode;
    const nodeGain = fireGazeGainNode;
    fireGazeNoiseNode = null;
    fireGazeGainNode = null;

    if (nodeGain) {
        try {
            nodeGain.gain.cancelScheduledValues(ctx.currentTime);
        } catch (e) {}
        nodeGain.gain.setValueAtTime(nodeGain.gain.value, ctx.currentTime);
        nodeGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.25);
    }

    if (nodeToStop) {
        try {
            nodeToStop.stop(ctx.currentTime + 0.26);
        } catch (e) {
            try { nodeToStop.stop(); } catch (e2) {}
        }
        try { nodeToStop.disconnect(); } catch (e) {}
    }
}

function playFireGazePop() {
    const ctx = initAudioContext();
    const duration = 0.04;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        const t = i / bufferSize;
        const env = 1 - t;
        data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 900;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 4200;

    const gain = ctx.createGain();
    const peak = 0.14 + Math.random() * 0.08;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(peak, ctx.currentTime + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    src.connect(hp);
    hp.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);

    src.start();
    src.stop(ctx.currentTime + duration);
}

function playFireGazeCrackle() {
    const ctx = initAudioContext();
    const duration = 0.012;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        const t = i / bufferSize;
        const env = 1 - t;
        data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1500;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 7600;

    const gain = ctx.createGain();
    const peak = 0.045 + Math.random() * 0.05;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(peak, ctx.currentTime + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    src.connect(hp);
    hp.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);

    src.start();
    src.stop(ctx.currentTime + duration);
}
