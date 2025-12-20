// ========== 音频系统 ==========
let audioContext = null;
let noiseNode = null;
let gainNode = null;
let noiseFilter = null;
let currentNoiseType = 0; // 0: 棕噪音, 1: 雨声, 2: 篝火, 3: 海浪, 4: 森林

const noiseTypes = [
    { name: '棕噪音', icon: '🔊' },
    { name: '雨声', icon: '🌧️' },
    { name: '篝火', icon: '🔥' },
    { name: '海浪', icon: '🌊' },
    { name: '森林', icon: '🌲' }
];

const NOISE_VOLUME_MAX = 1.4;
const NOISE_VOLUME_DEFAULT = NOISE_VOLUME_MAX * 0.7;
const NOISE_VOLUME_KEY = 'heartLampNoiseVolume';
let noiseVolume = NOISE_VOLUME_DEFAULT;

const savedNoiseVolume = localStorage.getItem(NOISE_VOLUME_KEY);
if (savedNoiseVolume) {
    const parsed = parseFloat(savedNoiseVolume);
    if (!Number.isNaN(parsed)) {
        // 兼容旧版本：可能存的是 0-100 的百分比，或 0-1 的比例
        if (parsed > 1) {
            const percent = Math.max(0, Math.min(100, parsed));
            noiseVolume = (percent / 100) * NOISE_VOLUME_MAX;
        } else if (parsed > NOISE_VOLUME_MAX) {
            const ratio = Math.max(0, Math.min(1, parsed));
            noiseVolume = ratio * NOISE_VOLUME_MAX;
        } else {
            noiseVolume = parsed;
            const oldMax = 0.45;
            const prevMax = 1.0;
            if (NOISE_VOLUME_MAX > oldMax && noiseVolume > 0 && noiseVolume <= oldMax) {
                noiseVolume = (noiseVolume / oldMax) * NOISE_VOLUME_MAX;
            } else if (NOISE_VOLUME_MAX > prevMax && noiseVolume > 0 && noiseVolume <= prevMax) {
                noiseVolume = (noiseVolume / prevMax) * NOISE_VOLUME_MAX;
            }
        }
        noiseVolume = Math.max(0, Math.min(NOISE_VOLUME_MAX, noiseVolume));
        try { localStorage.setItem(NOISE_VOLUME_KEY, String(noiseVolume)); } catch (e) {}
    }
}

function updateVolumeUI() {
    const percent = Math.round((noiseVolume / NOISE_VOLUME_MAX) * 100);
    elements.volumeValue.textContent = `${percent}%`;
    elements.volumeRange.value = String(percent);
}

function applyNoiseVolumeRamp(target, seconds = 0.15) {
    if (!audioContext || !gainNode) return;
    const ctx = audioContext;
    const now = ctx.currentTime;
    try {
        gainNode.gain.cancelScheduledValues(now);
    } catch (e) {}
    gainNode.gain.setValueAtTime(gainNode.gain.value, now);
    gainNode.gain.linearRampToValueAtTime(target, now + seconds);
}

function initAudioContext() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    // 确保 AudioContext 处于运行状态（浏览器安全策略可能会暂停它）
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
    return audioContext;
}

// 点火音效（柔和版，适合深夜）
function playIgniteSound() {
    const ctx = initAudioContext();

    // 柔和的点火声 - 像火柴轻轻划过
    const duration = 0.6;

    // 噪音生成（更柔和的棕噪音）
    const bufferSize = ctx.sampleRate * duration;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // 棕噪音更柔和
        output[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = output[i];
        output[i] *= 2;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    // 低通滤波器 - 去掉刺耳的高频
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 2000;

    // 带通滤波器 - 模拟火焰的温暖感
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 800;
    bandpass.Q.value = 0.5;

    // 音量包络 - 缓慢上升，缓慢下降
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0, ctx.currentTime);
    noiseGain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.15); // 更小的音量
    noiseGain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.3);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(lowpass);
    lowpass.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    noise.start(ctx.currentTime);
    noise.stop(ctx.currentTime + duration);
}

// 生成不同类型的噪音
function createNoise(type) {
    const ctx = initAudioContext();
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    switch(type) {
        case 0: // 棕噪音 - 深沉柔和
            let lastOut = 0;
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                output[i] = (lastOut + (0.02 * white)) / 1.02;
                lastOut = output[i];
                output[i] *= 5; // 增强音量
            }
            break;

        case 1: // 雨声 - 轻柔细雨（无雷声）
            let rainLast = 0;
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                // 柔和的粉噪音（雨打窗户的沙沙声）
                rainLast = (rainLast + white * 0.05) * 0.995;
                output[i] = rainLast * 2; // 降低音量
            }
            break;

        case 2: // 篝火 - 柔和的火焰声
            let fireOut = 0;
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                // 低频的火焰底噪
                fireOut = (fireOut + (0.015 * white)) / 1.015;
                output[i] = fireOut * 3;
            }
            break;

        case 3: // 海浪 - 潮起潮落
            for (let i = 0; i < bufferSize; i++) {
                const t = i / ctx.sampleRate;
                // 波浪起伏
                const wave1 = Math.sin(t * 0.15) * 0.5 + 0.5;
                const wave2 = Math.sin(t * 0.25 + 1) * 0.3 + 0.5;
                const combinedWave = (wave1 + wave2) / 2;
                const white = Math.random() * 2 - 1;
                output[i] = white * combinedWave * 1.5;
            }
            break;

        case 4: // 森林 - 轻柔的风声
            let forestLast = 0;
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                // 轻柔的风吹树叶声
                forestLast = (forestLast + white * 0.03) * 0.995;
                output[i] = forestLast * 2.5;
            }
            break;
    }

    return noiseBuffer;
}

function updateSoundUI() {
    if (state.soundEnabled) {
        elements.soundBtn.textContent = noiseTypes[currentNoiseType].icon;
        if (shouldPlayNoise()) {
            elements.soundBtn.classList.add('active');
        } else {
            elements.soundBtn.classList.remove('active');
        }
        return;
    }

    elements.soundBtn.textContent = '🔇';
    elements.soundBtn.classList.remove('active');
}

function disableSound() {
    if (!state.soundEnabled) {
        hideVolumePopover();
        updateSoundUI();
        return;
    }

    state.soundEnabled = false;
    stopSound();
    updateSoundUI();
    hideVolumePopover();
}

function shouldPlayNoise() {
    return state.soundEnabled && state.isLit && !state.isBreathing && !state.isBurning;
}

function refreshNoisePlayback() {
    updateSoundUI();

    if (!shouldPlayNoise()) {
        stopSound();
        return;
    }

    if (!noiseNode) {
        createWhiteNoise();
    }
}

function createWhiteNoise() {
    const ctx = initAudioContext();

    if (!gainNode) {
        gainNode = ctx.createGain();
        gainNode.gain.value = 0;
        gainNode.connect(ctx.destination);
    }

    if (!noiseFilter) {
        noiseFilter = ctx.createBiquadFilter();
        noiseFilter.type = 'lowpass';
        noiseFilter.connect(gainNode);
    }

    stopSound();

    noiseNode = ctx.createBufferSource();
    noiseNode.buffer = createNoise(currentNoiseType);
    noiseNode.loop = true; // 循环播放

    switch(currentNoiseType) {
        case 0: noiseFilter.frequency.value = 800; break;  // 棕噪音
        case 1: noiseFilter.frequency.value = 2000; break; // 雨声
        case 2: noiseFilter.frequency.value = 1200; break; // 篝火
        case 3: noiseFilter.frequency.value = 1500; break; // 海浪
        case 4: noiseFilter.frequency.value = 2500; break; // 森林
        default: noiseFilter.frequency.value = 1000;
    }

    noiseNode.connect(noiseFilter);

    try {
        gainNode.gain.cancelScheduledValues(ctx.currentTime);
    } catch(e) {}
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(noiseVolume, ctx.currentTime + 0.4);

    noiseNode.start();
}

function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    refreshNoisePlayback();
    showSoundHint(state.soundEnabled ? `${noiseTypes[currentNoiseType].name}已开启` : '白噪音已关闭');

    if (state.soundEnabled) {
        showVolumePopover();
    } else {
        hideVolumePopover();
    }
}

// 停止声音（不改变状态，用于临时暂停）
function stopSound() {
    if (!audioContext) {
        noiseNode = null;
        return;
    }

    const ctx = audioContext;
    const nodeToStop = noiseNode;
    noiseNode = null;

    if (gainNode) {
        try {
            gainNode.gain.cancelScheduledValues(ctx.currentTime);
        } catch(e) {}
        gainNode.gain.setValueAtTime(gainNode.gain.value, ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
    }

    if (nodeToStop) {
        try {
            nodeToStop.stop(ctx.currentTime + 0.31);
        } catch(e) {
            try { nodeToStop.stop(); } catch(e2) {}
        }
        try { nodeToStop.disconnect(); } catch(e) {}
    }
}

// 切换噪音类型（长按或双击）
function switchNoiseType() {
    currentNoiseType = (currentNoiseType + 1) % noiseTypes.length;
    updateSoundUI();

    if (shouldPlayNoise()) {
        createWhiteNoise();
    }

    if (state.soundEnabled) {
        showSoundHint(`切换至: ${noiseTypes[currentNoiseType].name}`);
        showVolumePopover();
    } else {
        showSoundHint(`已选择: ${noiseTypes[currentNoiseType].name}（开启后生效）`);
    }
}

function showSoundHint(text) {
    elements.soundHint.textContent = text;
    elements.soundHint.classList.add('show');
    setTimeout(() => {
        elements.soundHint.classList.remove('show');
    }, 2000);
}

let volumePopoverTimer = null;

function showVolumePopover() {
    updateVolumeUI();

    const rect = elements.soundBtn.getBoundingClientRect();
    const left = rect.left + rect.width / 2;
    const top = rect.top - 10;

    elements.volumePopover.style.left = `${left}px`;
    elements.volumePopover.style.top = `${top}px`;
    elements.volumePopover.classList.add('show');

    if (volumePopoverTimer) {
        clearTimeout(volumePopoverTimer);
        volumePopoverTimer = null;
    }
    volumePopoverTimer = setTimeout(() => {
        hideVolumePopover();
    }, 2500);
}

function hideVolumePopover() {
    elements.volumePopover.classList.remove('show');
    if (volumePopoverTimer) {
        clearTimeout(volumePopoverTimer);
        volumePopoverTimer = null;
    }
}
