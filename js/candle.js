// ========== 点燃/熄灭蜡烛 ==========
let smokeTimerId = null;
let extinguishCleanupTimerId = null;

function lightCandle() {
    if (state.isLit) return;

    if (smokeTimerId) {
        clearTimeout(smokeTimerId);
        smokeTimerId = null;
    }
    if (extinguishCleanupTimerId) {
        clearTimeout(extinguishCleanupTimerId);
        extinguishCleanupTimerId = null;
    }
    elements.smoke.classList.remove('rising');
    elements.flameContainer.classList.remove('smoking', 'fadeout', 'extinguishing');

    state.isLit = true;
    state.stats.totalLights++;
    saveStats();

    // 播放点火音效
    playIgniteSound();

    // 火焰点燃动画（从小到大）
    elements.flame.classList.add('igniting');
    setTimeout(() => {
        elements.flame.classList.remove('igniting');
    }, 800);

    elements.flameContainer.classList.add('lit');
    elements.clickHint.classList.add('hidden');

    // 光晕延迟出现（跟随火焰）
    setTimeout(() => {
        elements.glowBg.classList.add('lit');
    }, 300);

    // 工具栏延迟出现
    setTimeout(() => {
        elements.toolbar.classList.add('show');
        elements.contactFab.classList.add('show');
    }, 600);

    elements.goodnight.classList.remove('show');

    // 显示随机灵修短语
    const randomMantra = mantras[Math.floor(Math.random() * mantras.length)];
    elements.mantra.textContent = randomMantra;
    setTimeout(() => {
        elements.mantra.classList.add('show');
    }, 800);

    // 5秒后隐藏短语
    setTimeout(() => {
        elements.mantra.classList.remove('show');
    }, 5500);

    // 启动火星粒子效果
    startFlameParticles();

    refreshNoisePlayback();
    updateStats();
}

// 火焰微粒效果（持续的小火星）
let flameParticleInterval = null;

function startFlameParticles() {
    if (flameParticleInterval) return;

    flameParticleInterval = setInterval(() => {
        if (!state.isLit) {
            clearInterval(flameParticleInterval);
            flameParticleInterval = null;
            return;
        }

        // 随机产生小火星
        if (Math.random() < 0.3) {
            createFlameSpark();
        }
    }, 500);
}

function createFlameSpark() {
    const flameRect = elements.flame.getBoundingClientRect();
    const spark = document.createElement('div');
    spark.className = 'flame-spark';

    const startX = flameRect.left + flameRect.width / 2 + (Math.random() - 0.5) * 20;
    const startY = flameRect.top + 20;

    spark.style.cssText = `
        position: fixed;
        left: ${startX}px;
        top: ${startY}px;
        width: 3px;
        height: 3px;
        background: #ffcc00;
        border-radius: 50%;
        pointer-events: none;
        box-shadow: 0 0 4px #ff6b35;
        animation: spark-fly 1s ease-out forwards;
    `;

    document.body.appendChild(spark);
    setTimeout(() => spark.remove(), 1000);
}

function extinguishCandle() {
    if (!state.isLit) return;

    state.isLit = false;
    refreshNoisePlayback();
    resetUI({ stopBreathing: false });

    if (smokeTimerId) {
        clearTimeout(smokeTimerId);
        smokeTimerId = null;
    }
    if (extinguishCleanupTimerId) {
        clearTimeout(extinguishCleanupTimerId);
        extinguishCleanupTimerId = null;
    }

    elements.flameContainer.classList.remove('smoking', 'fadeout');
    elements.flameContainer.classList.add('extinguishing');
    elements.smoke.classList.add('rising');

    smokeTimerId = setTimeout(() => {
        elements.smoke.classList.remove('rising');
        elements.flameContainer.classList.remove('lit');
        elements.glowBg.classList.remove('lit');
        smokeTimerId = null;

        extinguishCleanupTimerId = setTimeout(() => {
            elements.flameContainer.classList.remove('extinguishing');
            extinguishCleanupTimerId = null;
        }, 600);
    }, 3000);

    elements.toolbar.classList.remove('show');
    elements.contactFab.classList.remove('show');
    elements.mantra.classList.remove('show');
    elements.breathGuide.classList.remove('show');

    // 停止呼吸引导
    if (state.isBreathing) {
        toggleBreathing();
    }

    // 显示晚安
    setTimeout(() => {
        elements.goodnight.classList.add('show');
        elements.clickHint.classList.remove('hidden');
        elements.clickHint.textContent = '点击重新点燃';
    }, 1000);

    // 3秒后隐藏晚安
    setTimeout(() => {
        elements.goodnight.classList.remove('show');
    }, 4000);
}
