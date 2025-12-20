// ========== 心愿焚烧 ==========
let wishEventsBound = false;

function bindWishEvents() {
    if (wishEventsBound) return;
    wishEventsBound = true;

    elements.wishBtn.addEventListener('click', openWishPanel);
    elements.wishCancel.addEventListener('click', closeWishPanel);
    elements.wishBurn.addEventListener('click', burnWish);

    // 点击面板外部关闭
    elements.wishPanel.addEventListener('click', (e) => {
        if (e.target === elements.wishPanel) {
            closeWishPanel();
        }
    });
}

function openWishPanel() {
    disableSound();
    resetUI({ closeWish: false });
    elements.wishPanel.classList.add('show');
    elements.wishPanel.classList.remove('burning');
    elements.wishPaper.classList.remove('burning');
    state.isBurning = false;
    refreshNoisePlayback();
    elements.wishText.value = '';
    elements.wishText.disabled = false;
    elements.wishActions.style.display = 'flex';
    elements.burnComplete.classList.remove('show');
    elements.burnCompleteReply.textContent = '';
    elements.burnCompleteGuide.textContent = '';
}

function closeWishPanel() {
    elements.wishPanel.classList.remove('show');
    elements.wishPanel.classList.remove('burning');
    state.isBurning = false;
    refreshNoisePlayback();
}

function burnWish() {
    const wishText = elements.wishText.value.trim();
    if (!wishText) {
        elements.wishText.placeholder = '请先写下你的心事...';
        return;
    }

    state.stats.totalWishes++;
    saveStats();

    // 保存心愿到本地（可选查看历史）
    let wishes = [];
    try {
        const parsed = JSON.parse(localStorage.getItem('heartLampWishes') || '[]');
        wishes = Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        wishes = [];
    }
    wishes.push({
        text: wishText,
        time: new Date().toISOString()
    });
    localStorage.setItem('heartLampWishes', JSON.stringify(wishes));

    // 焚烧时暂停白噪音
    state.isBurning = true;
    refreshNoisePlayback();

    // 隐藏按钮
    elements.wishText.disabled = true;
    elements.wishActions.style.display = 'none';

    // 屏幕震动
    document.body.classList.add('shake');
    setTimeout(() => document.body.classList.remove('shake'), 500);

    // 触发光晕
    elements.burnGlow.classList.add('active');
    setTimeout(() => elements.burnGlow.classList.remove('active'), 2500);

    // 开始焚烧动画
    elements.wishPanel.classList.add('burning');
    elements.wishPaper.classList.add('burning');

    // 预先拿一次位置（避免每个粒子波次重复触发布局计算）
    const paperRect = elements.wishPaper.getBoundingClientRect();
    const paperCenterX = paperRect.left + paperRect.width / 2;
    const paperCenterY = paperRect.top + paperRect.height / 2;

    // 第一波：火焰粒子从纸张边缘升起
    createFireParticles(paperRect);

    // 第二波：火星四溅
    setTimeout(() => createSparkBurst(paperCenterX, paperCenterY), 300);

    // 第三波：大量灰烬飘散
    setTimeout(() => createAshParticles(paperRect), 800);

    // 第四波：余烬飘落（焚烧后期）
    setTimeout(() => createEmberParticles(paperCenterX, paperCenterY), 1500);

    // 持续的火焰效果
    const fireInterval = setInterval(() => createFireParticles(paperRect), getFireIntervalMs());
    setTimeout(() => clearInterval(fireInterval), getFireTotalDurationMs());

    // 显示完成提示（进入宇宙）
    setTimeout(() => {
        const response = getUniverseResponseForWish(wishText);
        elements.burnCompleteReply.textContent = response.reply;
        elements.burnCompleteGuide.textContent = response.guide;
        elements.burnComplete.classList.add('show');
        state.isBurning = false;
        refreshNoisePlayback();
    }, 2500);

    // 自动关闭
    setTimeout(() => {
        closeWishPanel();
        updateStats();
    }, 6500);
}

// ========== V1：粒子性能优化（自适应质量档位 + 批量插入 + rAF节流） ==========
const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const deviceMemory = navigator.deviceMemory || 4;
const hardwareConcurrency = navigator.hardwareConcurrency || 4;

let particleQuality = 1;
if (prefersReducedMotion) {
    particleQuality = 0.35;
} else if (deviceMemory <= 2 || hardwareConcurrency <= 4) {
    particleQuality = 0.65;
} else if (deviceMemory <= 4 || hardwareConcurrency <= 6) {
    particleQuality = 0.85;
}

const PARTICLE_CAP = 320;

function getParticleRoot() {
    return elements.particleLayer || document.body;
}

function scaleCount(n, min = 6) {
    return Math.max(min, Math.round(n * particleQuality));
}

function canSpawnMoreParticles(extra = 0) {
    const root = getParticleRoot();
    return root.childElementCount + extra <= PARTICLE_CAP;
}

function mountParticles(particles, startClass) {
    if (!particles || particles.length === 0) return;
    const root = getParticleRoot();

    const frag = document.createDocumentFragment();
    for (const p of particles) frag.appendChild(p);
    root.appendChild(frag);

    requestAnimationFrame(() => {
        for (const p of particles) {
            if (startClass) p.classList.add(startClass);
        }
    });
}

function removeOnAnimationEnd(el) {
    const cleanup = () => {
        try { el.remove(); } catch (e) {}
    };
    el.addEventListener('animationend', cleanup, { once: true });
    el.addEventListener('animationcancel', cleanup, { once: true });
}

function getFireIntervalMs() {
    return particleQuality < 0.8 ? 520 : 400;
}

function getFireTotalDurationMs() {
    return particleQuality < 0.8 ? 1700 : 2000;
}

// 火焰粒子
function createFireParticles(rectOverride) {
    if (!canSpawnMoreParticles()) return;

    const rect = rectOverride || elements.wishPaper.getBoundingClientRect();
    const colors = ['#ff4500', '#ff6b35', '#ffa500', '#ffcc00', '#fff'];

    const count = scaleCount(30, 10);
    if (!canSpawnMoreParticles(count)) return;

    const particles = [];
    let maxDuration = 0;

    for (let i = 0; i < count; i++) {
        const particle = document.createElement('div');
        particle.className = 'fire-particle';

        // 随机位置（纸张范围内）
        const x = rect.left + Math.random() * rect.width;
        const y = rect.top + Math.random() * rect.height;

        // 随机大小
        const size = 4 + Math.random() * 12;

        // 随机颜色
        const color = colors[Math.floor(Math.random() * colors.length)];

        // 随机动画参数
        const duration = (0.9 + Math.random() * 1.2) * (particleQuality < 0.8 ? 0.9 : 1);
        const drift = (Math.random() - 0.5) * 80;
        const riseHeight = -150 - Math.random() * 200;

        if (duration > maxDuration) maxDuration = duration;

        particle.style.cssText = `
            left: ${x}px;
            top: ${y}px;
            width: ${size}px;
            height: ${size}px;
            background: ${color};
            box-shadow: 0 0 ${size}px ${color}, 0 0 ${size * 2}px ${color};
            --duration: ${duration}s;
            --drift: ${drift}px;
            --rise-height: ${riseHeight}px;
        `;

        removeOnAnimationEnd(particle);
        particles.push(particle);
    }

    mountParticles(particles, 'rise');

    // 兜底回收（批次级，避免极端情况下残留）
    setTimeout(() => {
        for (const p of particles) {
            if (p && p.isConnected) {
                try { p.remove(); } catch (e) {}
            }
        }
    }, Math.round((maxDuration + 0.2) * 1000));
}

// 火星四溅
function createSparkBurst(centerXOverride, centerYOverride) {
    if (!canSpawnMoreParticles()) return;

    let centerX = centerXOverride;
    let centerY = centerYOverride;
    if (typeof centerX !== 'number' || typeof centerY !== 'number') {
        const rect = elements.wishPaper.getBoundingClientRect();
        centerX = rect.left + rect.width / 2;
        centerY = rect.top + rect.height / 2;
    }

    const count = scaleCount(40, 14);
    if (!canSpawnMoreParticles(count)) return;

    const particles = [];
    let maxDuration = 0;

    for (let i = 0; i < count; i++) {
        const spark = document.createElement('div');
        spark.className = 'spark-particle';

        // 从中心向四周爆发
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const distance = (90 + Math.random() * 190) * (particleQuality < 0.8 ? 0.9 : 1);
        const tx = Math.cos(angle) * distance;
        const ty = Math.sin(angle) * distance - 50;

        const duration = (0.75 + Math.random() * 0.7) * (particleQuality < 0.8 ? 0.9 : 1);
        if (duration > maxDuration) maxDuration = duration;

        spark.style.cssText = `
            left: ${centerX}px;
            top: ${centerY}px;
            --tx: ${tx}px;
            --ty: ${ty}px;
            --duration: ${duration}s;
        `;

        removeOnAnimationEnd(spark);
        particles.push(spark);
    }

    mountParticles(particles, 'burst');

    // 兜底回收（批次级）
    setTimeout(() => {
        for (const p of particles) {
            if (p && p.isConnected) {
                try { p.remove(); } catch (e) {}
            }
        }
    }, Math.round((maxDuration + 0.2) * 1000));
}

// 灰烬粒子
function createAshParticles(rectOverride) {
    if (!canSpawnMoreParticles()) return;

    const rect = rectOverride || elements.wishPaper.getBoundingClientRect();
    const total = scaleCount(50, 16);
    if (!canSpawnMoreParticles(total)) return;

    const startAt = performance.now();
    const intervalMs = particleQuality < 0.8 ? 70 : 50;
    const batchSize = particleQuality < 0.8 ? 3 : 4;
    let created = 0;

    const spawnBatch = () => {
        if (!canSpawnMoreParticles()) return;

        const particles = [];
        for (let i = 0; i < batchSize && created < total; i++, created++) {
            const particle = document.createElement('div');
            particle.className = 'ash-particle';

            // 随机位置
            const x = rect.left + Math.random() * rect.width;
            const y = rect.top + Math.random() * rect.height;

            // 随机大小
            const size = 2 + Math.random() * 6;

            // 随机灰烬颜色
            const grayValue = 60 + Math.random() * 80;
            const color = Math.random() > 0.3
                ? `rgb(${grayValue}, ${grayValue * 0.9}, ${grayValue * 0.8})`
                : '#ff6b35';

            particle.style.cssText = `
                left: ${x}px;
                top: ${y}px;
                width: ${size}px;
                height: ${size}px;
                background: ${color};
                --drift: ${(Math.random() - 0.5) * 150}px;
                --rotate: ${Math.random() * 720}deg;
            `;

            removeOnAnimationEnd(particle);
            particles.push(particle);
        }

        mountParticles(particles, 'float');
    };

    const tick = (now) => {
        if (created >= total) return;

        const elapsed = now - startAt;
        const shouldHaveCreated = Math.floor(elapsed / intervalMs) * batchSize;
        if (created < Math.min(total, shouldHaveCreated + batchSize)) {
            spawnBatch();
        }

        requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);

    // 兜底回收（灰烬固定3秒动画）
    setTimeout(() => {
        const root = getParticleRoot();
        const nodes = root.querySelectorAll('.ash-particle');
        for (const n of nodes) {
            try { n.remove(); } catch (e) {}
        }
    }, 3500);
}

// 余烬飘落效果
function createEmberParticles(centerXOverride, centerYOverride) {
    if (!canSpawnMoreParticles()) return;

    let centerX = centerXOverride;
    let centerY = centerYOverride;
    if (typeof centerX !== 'number' || typeof centerY !== 'number') {
        const rect = elements.wishPaper.getBoundingClientRect();
        centerX = rect.left + rect.width / 2;
        centerY = rect.top + rect.height / 2;
    }

    const total = scaleCount(25, 10);
    if (!canSpawnMoreParticles(total)) return;

    const startAt = performance.now();
    const intervalMs = particleQuality < 0.8 ? 110 : 80;
    const batchSize = particleQuality < 0.8 ? 2 : 3;
    let created = 0;

    const spawnBatch = () => {
        if (!canSpawnMoreParticles()) return;

        const particles = [];
        for (let i = 0; i < batchSize && created < total; i++, created++) {
            const ember = document.createElement('div');
            ember.className = 'ember-particle';

            // 从纸张位置开始
            const x = centerX + (Math.random() - 0.5) * 100;
            const y = centerY + (Math.random() - 0.5) * 50;

            // 随机大小（小的发光点）
            const size = 2 + Math.random() * 4;

            // 橙红色发光
            const hue = 20 + Math.random() * 30;
            const color = `hsl(${hue}, 100%, 60%)`;

            // 飘落参数
            const driftX = (Math.random() - 0.5) * 100;
            const fallHeight = 150 + Math.random() * 200;
            const duration = (1.8 + Math.random() * 1.8) * (particleQuality < 0.8 ? 0.95 : 1);

            ember.style.cssText = `
                left: ${x}px;
                top: ${y}px;
                width: ${size}px;
                height: ${size}px;
                background: ${color};
                box-shadow: 0 0 ${size * 2}px ${color}, 0 0 ${size * 4}px ${color};
                --drift-x: ${driftX}px;
                --fall-height: ${fallHeight}px;
                --duration: ${duration}s;
            `;

            removeOnAnimationEnd(ember);
            particles.push(ember);
        }

        mountParticles(particles, 'fall');
    };

    const tick = (now) => {
        if (created >= total) return;

        const elapsed = now - startAt;
        const shouldHaveCreated = Math.floor(elapsed / intervalMs) * batchSize;
        if (created < Math.min(total, shouldHaveCreated + batchSize)) {
            spawnBatch();
        }

        requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);

    // 兜底回收
    setTimeout(() => {
        const root = getParticleRoot();
        const nodes = root.querySelectorAll('.ember-particle');
        for (const n of nodes) {
            try { n.remove(); } catch (e) {}
        }
    }, 4500);
}
