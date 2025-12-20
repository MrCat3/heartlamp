// ========== 状态管理 ==========
        const state = {
            isLit: false,
            soundEnabled: false,
            isBreathing: false,
            isBurning: false,
            stats: {
                totalLights: 0,
                totalWishes: 0,
                totalCards: 0
            }
        };

        // 从本地存储加载统计
        const savedStats = localStorage.getItem('heartLampStats');
        if (savedStats) {
            try {
                const parsed = JSON.parse(savedStats);
                if (parsed && typeof parsed === 'object') {
                    state.stats = {
                        ...state.stats,
                        ...parsed
                    };
                }
            } catch (e) {}
        }

        // ========== DOM元素 ==========
        const elements = {
            glowBg: document.getElementById('glowBg'),
            mantra: document.getElementById('mantra'),
            flameContainer: document.getElementById('flameContainer'),
            flame: document.getElementById('flame'),
            smoke: document.getElementById('smoke'),
            clickHint: document.getElementById('clickHint'),
            breathGuide: document.getElementById('breathGuide'),
            toolbar: document.getElementById('toolbar'),
            candleWrapper: document.getElementById('candleWrapper'),
            volumePopover: document.getElementById('volumePopover'),
            volumeRange: document.getElementById('volumeRange'),
            volumeValue: document.getElementById('volumeValue'),
            particleLayer: document.getElementById('particleLayer'),
            wishPanel: document.getElementById('wishPanel'),
            wishPaper: document.getElementById('wishPaper'),
            wishText: document.getElementById('wishText'),
            wishActions: document.getElementById('wishActions'),
            burnComplete: document.getElementById('burnComplete'),
            burnCompleteReply: document.getElementById('burnCompleteReply'),
            burnCompleteGuide: document.getElementById('burnCompleteGuide'),
            cardPanel: document.getElementById('cardPanel'),
            card: document.getElementById('card'),
            cardSymbol: document.getElementById('cardSymbol'),
            cardText: document.getElementById('cardText'),
            cardGallery: document.getElementById('cardGallery'),
            cardGalleryGrid: document.getElementById('cardGalleryGrid'),
            cardGalleryPrev: document.getElementById('cardGalleryPrev'),
            cardGalleryNext: document.getElementById('cardGalleryNext'),
            cardGalleryPage: document.getElementById('cardGalleryPage'),
            goodnight: document.getElementById('goodnight'),
            stats: document.getElementById('stats'),
            soundHint: document.getElementById('soundHint'),
            burnGlow: document.getElementById('burnGlow'),
            contactPanel: document.getElementById('contactPanel'),
            contactFab: document.getElementById('contactFab'),
            contactLineWechat: document.getElementById('contactLineWechat'),
            contactLineIdea: document.getElementById('contactLineIdea'),
            // 按钮
            wishBtn: document.getElementById('wishBtn'),
            cardBtn: document.getElementById('cardBtn'),
            soundBtn: document.getElementById('soundBtn'),
            breathBtn: document.getElementById('breathBtn'),
            blowBtn: document.getElementById('blowBtn'),
            wishCancel: document.getElementById('wishCancel'),
            wishBurn: document.getElementById('wishBurn'),
            cardClose: document.getElementById('cardClose')
        };

        function resetUI(options = {}) {
            const {
                closeWish = true,
                closeCard = true,
                closeGallery = true,
                closeContact = true,
                hideVolume = true,
                stopBreathing = false
            } = options;

            if (closeWish) closeWishPanel();
            if (closeCard) closeCardPanel();
            if (closeGallery) closeCardGallery();
            if (closeContact) closeContactPanel();
            if (hideVolume) hideVolumePopover();

            if (stopBreathing && state.isBreathing) {
                toggleBreathing();
            }
        }

        async function copyText(text) {
            const t = String(text || '').trim();
            if (!t) return false;

            if (navigator.clipboard && navigator.clipboard.writeText) {
                try {
                    await navigator.clipboard.writeText(t);
                    return true;
                } catch (e) {}
            }

            try {
                const ta = document.createElement('textarea');
                ta.value = t;
                ta.setAttribute('readonly', '');
                ta.style.position = 'fixed';
                ta.style.left = '-9999px';
                ta.style.top = '0';
                document.body.appendChild(ta);
                ta.select();
                ta.setSelectionRange(0, ta.value.length);
                const ok = document.execCommand('copy');
                ta.remove();
                return ok;
            } catch (e) {
                return false;
            }
        }

        // ========== 灵修短语库 ==========
        // ========== 音频系统 ==========

        // ========== 呼吸引导 ==========
        // ========== 心愿焚烧 ==========

        // ========== 抽卡 (6小时冷却) ==========
        // ========== 鼠标交互 ==========
        function handleMouseMove(e) {
            if (!state.isLit) return;
            if (state.isBreathing) return;
            
            const rect = elements.candleWrapper.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top;
            
            const deltaX = (e.clientX - centerX) / 50;
            const deltaY = (e.clientY - centerY) / 100;
            
            // 限制偏移范围
            const clampedX = Math.max(-10, Math.min(10, deltaX));
            const clampedY = Math.max(-5, Math.min(5, deltaY));
            
            elements.flame.style.transform = `skewX(${clampedX}deg) scaleY(${1 - clampedY * 0.02})`;
        }

        // ========== 统计 ==========
        function saveStats() {
            localStorage.setItem('heartLampStats', JSON.stringify(state.stats));
        }

        function updateStats() {
            if (state.isLit) {
                elements.stats.innerHTML = `
                    <span data-stats="lights">点灯 ${state.stats.totalLights} 次</span> · 
                    <span data-stats="wishes">焚愿 ${state.stats.totalWishes} 次</span> · 
                    <span data-stats="cards">抽卡 ${state.stats.totalCards} 次</span>
                `;
                elements.stats.classList.add('show');
            } else {
                elements.stats.classList.remove('show');
            }
        }

        // ========== 事件绑定 ==========
        elements.candleWrapper.addEventListener('click', () => {
            if (!state.isLit) {
                lightCandle();
            }
        });

        elements.stats.addEventListener('click', (e) => {
            const cardPart = e && e.target && e.target.closest ? e.target.closest('[data-stats="cards"]') : null;
            if (!cardPart) return;
            disableSound();
            resetUI({ stopBreathing: true });
            openCardEntry();
        });

        elements.blowBtn.addEventListener('click', () => {
            disableSound();
            extinguishCandle();
        });
        
        const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints && navigator.maxTouchPoints > 0);

        if (isTouchDevice) {
            let soundPressTimer = null;
            let soundLongPressed = false;
            let soundTapTimer = null;
            let soundLastTapAt = 0;

            const scheduleSoundSingleTap = () => {
                if (soundTapTimer) {
                    clearTimeout(soundTapTimer);
                    soundTapTimer = null;
                }
                soundTapTimer = setTimeout(() => {
                    soundTapTimer = null;
                    resetUI({ stopBreathing: true });
                    toggleSound();
                }, 260);
            };

            const handleSoundShortPressRelease = () => {
                const now = Date.now();
                if (soundLastTapAt && (now - soundLastTapAt) <= 320) {
                    soundLastTapAt = 0;
                    if (soundTapTimer) {
                        clearTimeout(soundTapTimer);
                        soundTapTimer = null;
                    }
                    resetUI({ stopBreathing: true });
                    switchNoiseType();
                    return;
                }
                soundLastTapAt = now;
                scheduleSoundSingleTap();
            };

            const endPress = () => {
                if (soundPressTimer) {
                    clearTimeout(soundPressTimer);
                    soundPressTimer = null;
                }
            };

            if (window.PointerEvent) {
                elements.soundBtn.addEventListener('pointerdown', (e) => {
                    if (e.pointerType && e.pointerType !== 'touch') return;
                    resetUI({ stopBreathing: true });
                    soundLongPressed = false;
                    if (soundPressTimer) {
                        clearTimeout(soundPressTimer);
                        soundPressTimer = null;
                    }
                    soundPressTimer = setTimeout(() => {
                        soundLongPressed = true;
                        soundLastTapAt = 0;
                        if (soundTapTimer) {
                            clearTimeout(soundTapTimer);
                            soundTapTimer = null;
                        }
                        resetUI({ stopBreathing: true });
                        switchNoiseType();
                    }, 420);
                });

                elements.soundBtn.addEventListener('pointerup', (e) => {
                    if (e.pointerType && e.pointerType !== 'touch') return;
                    endPress();
                    if (!soundLongPressed) {
                        handleSoundShortPressRelease();
                    }
                });

                elements.soundBtn.addEventListener('pointercancel', endPress);
            } else {
                elements.soundBtn.addEventListener('touchstart', (e) => {
                    resetUI({ stopBreathing: true });
                    soundLongPressed = false;
                    if (soundPressTimer) {
                        clearTimeout(soundPressTimer);
                        soundPressTimer = null;
                    }
                    soundPressTimer = setTimeout(() => {
                        soundLongPressed = true;
                        soundLastTapAt = 0;
                        if (soundTapTimer) {
                            clearTimeout(soundTapTimer);
                            soundTapTimer = null;
                        }
                        resetUI({ stopBreathing: true });
                        switchNoiseType();
                    }, 420);
                }, { passive: true });

                elements.soundBtn.addEventListener('touchend', (e) => {
                    endPress();
                    if (!soundLongPressed) {
                        handleSoundShortPressRelease();
                    }
                    e.preventDefault();
                }, { passive: false });

                elements.soundBtn.addEventListener('touchcancel', endPress, { passive: true });
            }

            elements.soundBtn.addEventListener('contextmenu', (e) => e.preventDefault());
        } else {
            // 声音按钮：单击开关，双击切换类型（用延迟 + dblclick 组合，避免误触发）
            let soundClickTimer = null;

            elements.soundBtn.addEventListener('click', (e) => {
                if (soundClickTimer) {
                    clearTimeout(soundClickTimer);
                    soundClickTimer = null;
                }
                soundClickTimer = setTimeout(() => {
                    soundClickTimer = null;
                    resetUI({ stopBreathing: true });
                    toggleSound();
                }, 420);
            });

            elements.soundBtn.addEventListener('dblclick', (e) => {
                e.preventDefault();
                if (soundClickTimer) {
                    clearTimeout(soundClickTimer);
                    soundClickTimer = null;
                }
                resetUI({ stopBreathing: true });
                switchNoiseType();
            });
        }
        
        elements.breathBtn.addEventListener('click', () => {
            hideVolumePopover();
            disableSound();
            toggleBreathing();
        });
        bindWishEvents();
        elements.cardBtn.addEventListener('click', () => {
            disableSound();
            resetUI({ stopBreathing: true });
            openCardPanel();
        });
        elements.contactFab.addEventListener('click', toggleContactPanel);
        bindCardEvents();

        elements.contactPanel.addEventListener('click', (e) => {
            if (e.target === elements.contactPanel) {
                closeContactPanel();
            }
        });

        elements.contactLineWechat.addEventListener('click', async () => {
            const ok = await copyText(CONTACT_WECHAT_ID);
            showSoundHint(ok ? '已复制微信号' : '复制失败，请手动复制');
        });

        document.addEventListener('mousemove', handleMouseMove);

        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                resetUI();
            }
            if (e.key === ' ' && state.isLit) {
                e.preventDefault();
                toggleBreathing();
            }
        });

        elements.volumeRange.addEventListener('input', () => {
            const percent = parseInt(elements.volumeRange.value, 10);
            const clampedPercent = Number.isNaN(percent) ? 0 : Math.max(0, Math.min(100, percent));
            noiseVolume = (clampedPercent / 100) * NOISE_VOLUME_MAX;
            localStorage.setItem(NOISE_VOLUME_KEY, String(noiseVolume));
            elements.volumeValue.textContent = `${clampedPercent}%`;

            if (shouldPlayNoise()) {
                applyNoiseVolumeRamp(noiseVolume, 0.12);
            }
            showVolumePopover();
        });

        document.addEventListener('click', (e) => {
            if (!elements.volumePopover.classList.contains('show')) return;
            if (e.target === elements.soundBtn) return;
            if (elements.volumePopover.contains(e.target)) return;
            hideVolumePopover();
        });

        // ========== 初始化 ==========
        function init() {
            initCardModule();

            // 根据时间显示不同问候
            const hour = new Date().getHours();
            if (hour >= 22 || hour < 6) {
                elements.clickHint.textContent = '深夜了，点燃一盏心灯';
            } else if (hour >= 6 && hour < 12) {
                elements.clickHint.textContent = '早安，点燃今日的光';
            } else if (hour >= 12 && hour < 18) {
                elements.clickHint.textContent = '午后时光，点燃片刻宁静';
            } else {
                elements.clickHint.textContent = '傍晚了，点燃一盏心灯';
            }

            updateVolumeUI();

            elements.contactLineWechat.textContent = `欢迎联系我 VX：${CONTACT_WECHAT_ID}`;
            elements.contactLineIdea.textContent = '如果你有更多产品的想法';
        }

        init();

