// ========== 状态管理 ==========
        const state = {
            isLit: false,
            soundEnabled: false,
            isBreathing: false,
            isBurning: false,
            breathPhase: 'idle', // idle, inhale, hold, exhale
            mouseX: 0,
            mouseY: 0,
            stats: {
                totalLights: 0,
                totalWishes: 0,
                totalCards: 0
            }
        };

        // 从本地存储加载统计
        const savedStats = localStorage.getItem('heartLampStats');
        if (savedStats) {
            state.stats = JSON.parse(savedStats);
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
            burnCompleteMain: document.getElementById('burnCompleteMain'),
            burnCompleteReply: document.getElementById('burnCompleteReply'),
            burnCompleteGuide: document.getElementById('burnCompleteGuide'),
            cardPanel: document.getElementById('cardPanel'),
            card: document.getElementById('card'),
            cardSymbol: document.getElementById('cardSymbol'),
            cardText: document.getElementById('cardText'),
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

        const CONTACT_WECHAT_ID = 'yushch1988';

        function openContactPanel() {
            closeWishPanel();
            closeCardPanel();
            elements.contactPanel.classList.add('show');
            elements.contactFab.classList.add('active');
            hideVolumePopover();
        }

        function closeContactPanel() {
            elements.contactPanel.classList.remove('show');
            elements.contactFab.classList.remove('active');
        }

        function toggleContactPanel() {
            if (elements.contactPanel.classList.contains('show')) {
                closeContactPanel();
            } else {
                openContactPanel();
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
        const mantras = [
            "允许自己休息",
            "你已经很努力了",
            "此刻，只需要呼吸",
            "一切都会过去的",
            "你值得被温柔以待",
            "放下不属于你的",
            "今夜，与自己和解",
            "你的存在本身就是意义",
            "慢一点，没关系",
            "这一刻，你是安全的",
            "接纳此刻的自己",
            "不必完美，只需真实",
            "你的感受是重要的",
            "给自己一个拥抱",
            "夜很深，心要静"
        ];

        // ========== 灵修卡库 (100张) ==========
        const cards = [
            // 自然意象 (1-20)
            { symbol: "🌙", text: "月亮提醒你：\n黑暗只是暂时的\n光明终会到来" },
            { symbol: "🌊", text: "像水一样流动\n不必与生活对抗\n顺势而为" },
            { symbol: "🌱", text: "种子在黑暗中发芽\n你的成长\n也在悄然发生" },
            { symbol: "🦋", text: "蝴蝶曾是毛毛虫\n转变需要时间\n请耐心等待" },
            { symbol: "⭐", text: "你是宇宙的一部分\n你的存在\n本身就是奇迹" },
            { symbol: "🔥", text: "让旧的燃尽\n为新的腾出空间\n释放即是重生" },
            { symbol: "🌸", text: "花开不是为了谁\n你的绽放\n只为自己" },
            { symbol: "🏔️", text: "山不向你走来\n但你可以\n选择自己的路" },
            { symbol: "💫", text: "迷茫是正常的\n它意味着\n你正在寻找答案" },
            { symbol: "🌈", text: "雨后有彩虹\n眼泪之后\n是更清澈的视野" },
            { symbol: "🕊️", text: "放手不是放弃\n是给自己\n飞翔的自由" },
            { symbol: "🌿", text: "像植物一样\n向着光生长\n其他的交给时间" },
            { symbol: "💎", text: "钻石经历高压\n你的困难\n正在打磨你" },
            { symbol: "🌻", text: "向日葵追随太阳\n你也可以\n选择看向光明" },
            { symbol: "🎐", text: "风铃不问风从哪来\n接受当下\n发出自己的声音" },
            { symbol: "🌾", text: "稻穗越饱满\n头垂得越低\n谦逊是一种力量" },
            { symbol: "🍃", text: "落叶不是死亡\n是为了来年\n更好的重生" },
            { symbol: "🌺", text: "每朵花都有\n自己的花期\n不必羡慕他人" },
            { symbol: "🦅", text: "鹰击长空\n是因为它敢于\n离开舒适的巢穴" },
            { symbol: "🐚", text: "贝壳经历沙砾\n才孕育出珍珠\n痛苦会变成礼物" },
            
            // 宇宙星辰 (21-35)
            { symbol: "🌍", text: "地球在宇宙中\n不过是一粒尘埃\n你的烦恼也是" },
            { symbol: "☀️", text: "太阳每天升起\n从不问昨天\n今天是新的开始" },
            { symbol: "🌑", text: "新月看不见\n但它一直都在\n你的力量也是" },
            { symbol: "✨", text: "星星在白天也存在\n只是你看不见\n美好一直都在" },
            { symbol: "🌌", text: "银河浩瀚无边\n你的可能性\n同样无限" },
            { symbol: "☄️", text: "流星划过天际\n短暂却耀眼\n活出你的光芒" },
            { symbol: "🪐", text: "每颗行星都有\n自己的轨道\n走好你的路" },
            { symbol: "🌠", text: "许愿不是迷信\n是给自己\n一个方向" },
            { symbol: "🔮", text: "未来不可预测\n但你可以\n创造它" },
            { symbol: "⚡", text: "闪电转瞬即逝\n却能照亮黑夜\n你也有这种力量" },
            { symbol: "🌪️", text: "风暴终会过去\n而你会变得\n更加坚强" },
            { symbol: "❄️", text: "雪花虽然脆弱\n却能覆盖大地\n温柔也是力量" },
            { symbol: "🌤️", text: "乌云遮不住太阳\n困难挡不住\n你前进的脚步" },
            { symbol: "🌅", text: "日落是为了\n让你期待\n明天的日出" },
            { symbol: "🌄", text: "黎明前最黑暗\n坚持住\n光就要来了" },
            
            // 禅意哲思 (36-55)
            { symbol: "🧘", text: "静坐片刻\n让思绪沉淀\n答案自会浮现" },
            { symbol: "☯️", text: "阴阳相生\n好坏相依\n接纳生命的全部" },
            { symbol: "🪷", text: "莲花出淤泥\n而不染\n环境不能定义你" },
            { symbol: "🎋", text: "竹子中空\n所以能承受风雨\n放空才能承载更多" },
            { symbol: "🍵", text: "茶要慢慢品\n生活也是\n不必急于求成" },
            { symbol: "🪨", text: "水滴石穿\n不是力量大\n而是坚持久" },
            { symbol: "🏯", text: "千年古刹\n始于一砖一瓦\n大事始于小事" },
            { symbol: "📿", text: "念珠一颗颗数\n烦恼一个个放\n慢慢来" },
            { symbol: "🕯️", text: "一灯能除千年暗\n一念能灭万年愚\n觉醒在当下" },
            { symbol: "🪞", text: "镜子不评判\n它只是呈现\n接纳真实的自己" },
            { symbol: "⚖️", text: "天平需要平衡\n生活也是\n工作与休息同样重要" },
            { symbol: "🎭", text: "面具戴久了\n会忘记真实的脸\n偶尔做回自己" },
            { symbol: "🧩", text: "人生是拼图\n每一块都有意义\n包括那些不完美" },
            { symbol: "🔑", text: "钥匙就在你手中\n打开心门\n只需要勇气" },
            { symbol: "🚪", text: "一扇门关上\n另一扇会打开\n保持信心" },
            { symbol: "🌀", text: "漩涡的中心\n反而最平静\n在混乱中找到内心的宁静" },
            { symbol: "♾️", text: "无限的符号\n是躺下的8\n换个角度看问题" },
            { symbol: "🎯", text: "箭离弦后\n无法收回\n说话做事要三思" },
            { symbol: "⏳", text: "沙漏里的沙\n一粒粒落下\n珍惜当下每一刻" },
            { symbol: "🧭", text: "指南针指向北方\n但路要自己走\n方向比速度重要" },
            
            // 情感治愈 (56-75)
            { symbol: "💝", text: "你值得被爱\n首先\n要学会爱自己" },
            { symbol: "🤗", text: "给自己一个拥抱\n你已经\n做得很好了" },
            { symbol: "😢", text: "哭泣不是软弱\n是情绪的出口\n让眼泪流出来" },
            { symbol: "😌", text: "允许自己休息\n不必时刻\n保持坚强" },
            { symbol: "🥰", text: "你的笑容\n是世界上\n最美的风景" },
            { symbol: "💪", text: "你比想象中\n更加坚强\n相信自己" },
            { symbol: "🫂", text: "孤独的时候\n记得\n有人在远方想你" },
            { symbol: "💌", text: "写一封信给自己\n告诉自己\n一切都会好的" },
            { symbol: "🎈", text: "放飞气球\n也放飞烦恼\n让它们随风而去" },
            { symbol: "🧸", text: "每个人心里\n都住着一个小孩\n偶尔让它出来玩" },
            { symbol: "🎀", text: "给生活系个蝴蝶结\n平凡的日子\n也值得庆祝" },
            { symbol: "🌷", text: "送自己一朵花\n不需要理由\n你值得美好" },
            { symbol: "☕", text: "泡一杯热茶\n暖暖手\n也暖暖心" },
            { symbol: "🛁", text: "泡个热水澡\n洗去疲惫\n明天又是新的一天" },
            { symbol: "😴", text: "好好睡一觉\n很多问题\n醒来就不是问题了" },
            { symbol: "🎵", text: "听一首喜欢的歌\n让音乐\n治愈你的心" },
            { symbol: "📖", text: "读一本好书\n在别人的故事里\n找到自己的答案" },
            { symbol: "🖼️", text: "生活是一幅画\n你是画家\n可以随时重新上色" },
            { symbol: "🎨", text: "不必活成\n别人期待的样子\n你的人生你做主" },
            { symbol: "🪁", text: "风筝飞得高\n是因为有线牵着\n牵挂也是一种爱" },
            
            // 人生智慧 (76-90)
            { symbol: "🚶", text: "千里之行\n始于足下\n现在就开始" },
            { symbol: "🏃", text: "不必跑得最快\n只要一直\n在路上" },
            { symbol: "🧗", text: "登山不是为了\n让别人看见\n是为了看见更远" },
            { symbol: "🎢", text: "人生如过山车\n有高有低\n享受这个过程" },
            { symbol: "🎪", text: "生活是一场马戏\n有时你是观众\n有时你是演员" },
            { symbol: "🎲", text: "人生充满变数\n但你可以\n选择如何应对" },
            { symbol: "🃏", text: "拿到什么牌\n不重要\n重要的是怎么打" },
            { symbol: "🎮", text: "游戏可以重来\n人生不能\n珍惜每一次选择" },
            { symbol: "📱", text: "放下手机\n抬头看看\n真实的世界" },
            { symbol: "💡", text: "灵感来自生活\n多观察\n多感受" },
            { symbol: "🔍", text: "答案往往\n就在眼前\n只是你没注意到" },
            { symbol: "🗝️", text: "打开心扉\n才能让阳光\n照进来" },
            { symbol: "🌉", text: "桥是为了连接\n而不是分隔\n主动伸出手" },
            { symbol: "🏠", text: "家不是房子\n是有爱的人\n在等你回来" },
            { symbol: "🛤️", text: "路是走出来的\n不是等出来的\n迈出第一步" },
            
            // 勇气力量 (91-100)
            { symbol: "🦁", text: "狮子不会\n因为狗叫\n而停下脚步" },
            { symbol: "🐉", text: "龙潜深渊\n是为了\n一飞冲天" },
            { symbol: "⚔️", text: "勇士的伤疤\n是荣耀的勋章\n你的经历塑造了你" },
            { symbol: "🛡️", text: "保护好自己\n才能保护\n你爱的人" },
            { symbol: "🏹", text: "弓拉得越满\n箭射得越远\n压力是动力" },
            { symbol: "🎖️", text: "每一次坚持\n都是一枚勋章\n你已经赢了很多次" },
            { symbol: "🏆", text: "真正的胜利\n是战胜昨天的自己\n你做到了" },
            { symbol: "🌟", text: "你就是那颗星\n即使在白天\n也在发光" },
            { symbol: "🔆", text: "光明在前方\n黑暗在身后\n继续向前走" },
            { symbol: "🙏", text: "感恩这一刻\n你还在呼吸\n你还有无限可能" }
        ];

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

        const NOISE_VOLUME_MAX = 0.45;
        const NOISE_VOLUME_DEFAULT = NOISE_VOLUME_MAX * 0.7;
        const NOISE_VOLUME_KEY = 'heartLampNoiseVolume';
        let noiseVolume = NOISE_VOLUME_DEFAULT;

        const savedNoiseVolume = localStorage.getItem(NOISE_VOLUME_KEY);
        if (savedNoiseVolume) {
            const parsed = parseFloat(savedNoiseVolume);
            if (!Number.isNaN(parsed)) {
                noiseVolume = Math.max(0, Math.min(NOISE_VOLUME_MAX, parsed));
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

        // ========== 点燃蜡烛 ==========
        function lightCandle() {
            if (state.isLit) return;
            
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

        // ========== 熄灭蜡烛 ==========
        function extinguishCandle() {
            if (!state.isLit) return;
            
            state.isLit = false;
            refreshNoisePlayback();
            
            // 显示烟雾
            elements.smoke.classList.add('rising');
            setTimeout(() => {
                elements.smoke.classList.remove('rising');
            }, 3000);
            
            elements.flameContainer.classList.remove('lit');
            elements.glowBg.classList.remove('lit');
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

        // ========== 呼吸引导 ==========
        let breathAnimationId = null;
        let breathStartTime = 0;

        function toggleBreathing() {
            if (state.isBreathing) {
                // 停止
                state.isBreathing = false;
                if (breathAnimationId) {
                    cancelAnimationFrame(breathAnimationId);
                    breathAnimationId = null;
                }
                elements.breathGuide.classList.remove('show');
                elements.breathBtn.classList.remove('active');
                elements.flame.style.transform = 'scaleY(1)';
                elements.flame.style.transition = '';

                refreshNoisePlayback();
            } else {
                // 开始 - 先暂停白噪音
                state.isBreathing = true;
                hideVolumePopover();
                refreshNoisePlayback();
                elements.breathGuide.classList.add('show');
                elements.breathBtn.classList.add('active');
                elements.soundBtn.classList.remove('active');
                
                // 3秒准备倒计时
                let countdown = 4;
                elements.breathGuide.textContent = `准备... ${countdown}`;
                
                const countdownInterval = setInterval(() => {
                    if (!state.isBreathing) {
                        clearInterval(countdownInterval);
                        return;
                    }
                    countdown--;
                    if (countdown > 0) {
                        elements.breathGuide.textContent = `准备... ${countdown}`;
                    } else {
                        clearInterval(countdownInterval);
                        // 倒计时结束，开始呼吸引导
                        elements.flame.style.transition = 'transform 1.2s ease';
                        breathStartTime = performance.now();
                        runBreathCycle();
                    }
                }, 1000);
            }
        }

        function runBreathCycle() {
            // 呼吸周期配置（毫秒）
            const phases = [
                { name: '吸气', duration: 6000, startScale: 1.0, endScale: 1.12 },
                { name: '停留', duration: 2000, startScale: 1.12, endScale: 1.12 },
                { name: '呼气', duration: 8000, startScale: 1.12, endScale: 0.94 },
                { name: '放松', duration: 4000, startScale: 0.94, endScale: 1.0 }
            ];
            
            const totalCycleDuration = phases.reduce((sum, p) => sum + p.duration, 0);

            const easeInOutSine = (x) => 0.5 - Math.cos(Math.PI * x) / 2;
            let lastPhaseName = '';
            let lastDotCount = -1;
            
            function updateBreath(currentTime) {
                if (!state.isBreathing) return;
                
                // 计算当前在周期中的位置
                const elapsed = currentTime - breathStartTime;
                const cyclePosition = elapsed % totalCycleDuration;
                
                // 确定当前阶段
                let accumulatedTime = 0;
                let currentPhase = phases[0];
                let phaseElapsed = 0;
                
                for (const phase of phases) {
                    if (cyclePosition < accumulatedTime + phase.duration) {
                        currentPhase = phase;
                        phaseElapsed = cyclePosition - accumulatedTime;
                        break;
                    }
                    accumulatedTime += phase.duration;
                }
                
                const phaseProgress = Math.min(1, Math.max(0, phaseElapsed / currentPhase.duration));
                const dotCount = 1 + (Math.floor(currentTime / 700) % 3);

                if (currentPhase.name !== lastPhaseName || dotCount !== lastDotCount) {
                    elements.breathGuide.textContent = `${currentPhase.name}${'.'.repeat(dotCount)}`;
                    lastPhaseName = currentPhase.name;
                    lastDotCount = dotCount;
                }

                const eased = easeInOutSine(phaseProgress);
                const targetScale = currentPhase.startScale + (currentPhase.endScale - currentPhase.startScale) * eased;
                elements.flame.style.transform = `scaleY(${targetScale})`;
                
                // 继续动画循环
                breathAnimationId = requestAnimationFrame(updateBreath);
            }
            
            breathAnimationId = requestAnimationFrame(updateBreath);
        }

        // ========== 心愿焚烧 ==========
        function openWishPanel() {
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
            const wishes = JSON.parse(localStorage.getItem('heartLampWishes') || '[]');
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

        // ========== 抽卡 (6小时冷却) ==========
        let canDrawCard = true;
        const DRAW_COOLDOWN = 6 * 60 * 60 * 1000; // 6小时（毫秒）

        function getTimeUntilNextDraw() {
            const lastDrawTime = localStorage.getItem('heartLampLastDrawTime');
            if (!lastDrawTime) return 0;
            
            const elapsed = Date.now() - parseInt(lastDrawTime);
            const remaining = DRAW_COOLDOWN - elapsed;
            return remaining > 0 ? remaining : 0;
        }

        function formatCountdown(ms) {
            const hours = Math.floor(ms / (60 * 60 * 1000));
            const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));
            if (hours > 0) {
                return `${hours}小时${minutes}分钟后可再次抽取`;
            }
            return `${minutes}分钟后可再次抽取`;
        }

        function openCardPanel() {
            elements.cardPanel.classList.add('show');
            
            const timeRemaining = getTimeUntilNextDraw();
            
            if (timeRemaining > 0) {
                // 冷却中，显示上次抽到的卡
                const lastCard = JSON.parse(localStorage.getItem('heartLampLastCard'));
                if (lastCard) {
                    elements.cardSymbol.textContent = lastCard.symbol;
                    elements.cardText.textContent = lastCard.text;
                    elements.card.querySelector('.card-hint').textContent = formatCountdown(timeRemaining);
                }
                canDrawCard = false;
            } else {
                // 可以抽卡
                elements.cardSymbol.textContent = '🎴';
                elements.cardText.textContent = '点击抽取灵修卡';
                elements.card.querySelector('.card-hint').textContent = '轻触卡片';
                canDrawCard = true;
            }
        }

        function closeCardPanel() {
            elements.cardPanel.classList.remove('show');
        }

        function drawCard() {
            if (!canDrawCard) return;
            
            canDrawCard = false;
            state.stats.totalCards++;
            saveStats();
            
            // 随机抽卡
            const card = cards[Math.floor(Math.random() * cards.length)];
            
            // 保存抽卡记录和时间
            localStorage.setItem('heartLampLastDrawTime', Date.now().toString());
            localStorage.setItem('heartLampLastCard', JSON.stringify(card));
            
            // 翻牌动画
            elements.card.style.transform = 'rotateY(90deg)';
            
            setTimeout(() => {
                elements.cardSymbol.textContent = card.symbol;
                elements.cardText.textContent = card.text;
                elements.card.querySelector('.card-hint').textContent = '本次启示';
                elements.card.style.transform = 'rotateY(0deg)';
            }, 300);
            
            updateStats();
        }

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
                    点灯 ${state.stats.totalLights} 次 · 
                    焚愿 ${state.stats.totalWishes} 次 · 
                    抽卡 ${state.stats.totalCards} 次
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

        elements.blowBtn.addEventListener('click', extinguishCandle);
        
        const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints && navigator.maxTouchPoints > 0);

        if (isTouchDevice) {
            let soundPressTimer = null;
            let soundLongPressed = false;

            const endPress = () => {
                if (soundPressTimer) {
                    clearTimeout(soundPressTimer);
                    soundPressTimer = null;
                }
            };

            if (window.PointerEvent) {
                elements.soundBtn.addEventListener('pointerdown', (e) => {
                    if (e.pointerType && e.pointerType !== 'touch') return;
                    soundLongPressed = false;
                    if (soundPressTimer) {
                        clearTimeout(soundPressTimer);
                        soundPressTimer = null;
                    }
                    soundPressTimer = setTimeout(() => {
                        soundLongPressed = true;
                        switchNoiseType();
                    }, 420);
                });

                elements.soundBtn.addEventListener('pointerup', (e) => {
                    if (e.pointerType && e.pointerType !== 'touch') return;
                    endPress();
                    if (!soundLongPressed) {
                        toggleSound();
                    }
                });

                elements.soundBtn.addEventListener('pointercancel', endPress);
            } else {
                elements.soundBtn.addEventListener('touchstart', (e) => {
                    soundLongPressed = false;
                    if (soundPressTimer) {
                        clearTimeout(soundPressTimer);
                        soundPressTimer = null;
                    }
                    soundPressTimer = setTimeout(() => {
                        soundLongPressed = true;
                        switchNoiseType();
                    }, 420);
                }, { passive: true });

                elements.soundBtn.addEventListener('touchend', (e) => {
                    endPress();
                    if (!soundLongPressed) {
                        toggleSound();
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
                    toggleSound();
                }, 420);
            });

            elements.soundBtn.addEventListener('dblclick', (e) => {
                e.preventDefault();
                if (soundClickTimer) {
                    clearTimeout(soundClickTimer);
                    soundClickTimer = null;
                }
                switchNoiseType();
            });
        }
        
        elements.breathBtn.addEventListener('click', toggleBreathing);
        elements.wishBtn.addEventListener('click', openWishPanel);
        elements.cardBtn.addEventListener('click', openCardPanel);
        elements.contactFab.addEventListener('click', toggleContactPanel);
        elements.wishCancel.addEventListener('click', closeWishPanel);
        elements.wishBurn.addEventListener('click', burnWish);
        elements.card.addEventListener('click', drawCard);
        elements.cardClose.addEventListener('click', closeCardPanel);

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

        // 点击面板外部关闭
        elements.wishPanel.addEventListener('click', (e) => {
            if (e.target === elements.wishPanel) {
                closeWishPanel();
            }
        });

        elements.cardPanel.addEventListener('click', (e) => {
            if (e.target === elements.cardPanel) {
                closeCardPanel();
            }
        });

        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeWishPanel();
                closeCardPanel();
                closeContactPanel();
                hideVolumePopover();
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

