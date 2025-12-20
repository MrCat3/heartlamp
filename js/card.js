// ========== 抽卡 (6小时冷却) ==========
let canDrawCard = true;
const DISABLE_CARD_COOLDOWN = false;
const DRAW_COOLDOWN = DISABLE_CARD_COOLDOWN ? 0 : (6 * 60 * 60 * 1000);

let cardHasBeenTouched = false;
let cardAcceptInProgress = false;

const ACCEPTED_CARDS_KEY = 'heartLampAcceptedCards';
let acceptedCards = [];
let cardGalleryPageIndex = 0;

let cardEventsBound = false;

function initCardModule() {
    acceptedCards = loadAcceptedCards();

    if ((acceptedCards || []).length === 0) {
        const rawLastCard = localStorage.getItem('heartLampLastCard');
        let lastCard = null;
        if (rawLastCard) {
            try {
                lastCard = JSON.parse(rawLastCard);
            } catch (e) {
                lastCard = null;
            }
        }
        const lastAcceptedDrawTime = localStorage.getItem('heartLampLastAcceptedDrawTime');
        if (lastCard && lastAcceptedDrawTime) {
            addAcceptedCard(lastCard, lastAcceptedDrawTime);
        }
    }
}

function bindCardEvents() {
    if (cardEventsBound) return;
    cardEventsBound = true;

    elements.card.addEventListener('click', drawCard);
    elements.cardClose.addEventListener('click', acceptCard);

    elements.cardGalleryPrev.addEventListener('click', () => {
        cardGalleryPageIndex = Math.max(0, cardGalleryPageIndex - 1);
        renderCardGallery();
    });

    elements.cardGalleryNext.addEventListener('click', () => {
        cardGalleryPageIndex = cardGalleryPageIndex + 1;
        renderCardGallery();
    });

    elements.cardGallery.addEventListener('click', (e) => {
        if (e.target === elements.cardGallery) {
            closeCardGallery();
        }
    });

    elements.cardPanel.addEventListener('click', (e) => {
        if (e.target === elements.cardPanel) {
            closeCardPanel();
        }
    });
}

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

    elements.card.style.opacity = '';
    elements.card.style.transform = '';

    cardHasBeenTouched = false;
    cardAcceptInProgress = false;

    const pendingDrawTime = localStorage.getItem('heartLampPendingDrawTime');
    const timeRemaining = getTimeUntilNextDraw();
    const rawLastCard = localStorage.getItem('heartLampLastCard');
    let lastCard = null;
    if (rawLastCard) {
        try {
            lastCard = JSON.parse(rawLastCard);
        } catch (e) {
            lastCard = null;
        }
    }

    if (pendingDrawTime && lastCard) {
        elements.cardSymbol.textContent = lastCard.symbol;
        elements.cardText.textContent = lastCard.text;
        elements.card.querySelector('.card-hint').textContent = '轻触卡片后收下';
        canDrawCard = false;
        return;
    }

    if (lastCard) {
        elements.cardSymbol.textContent = lastCard.symbol;
        elements.cardText.textContent = lastCard.text;
        if (timeRemaining > 0) {
            elements.card.querySelector('.card-hint').textContent = formatCountdown(timeRemaining);
            canDrawCard = false;
        } else {
            elements.card.querySelector('.card-hint').textContent = '轻触抽取新卡';
            canDrawCard = true;
        }
        return;
    }

    if (timeRemaining > 0) {
        canDrawCard = false;
    } else {
        elements.cardSymbol.textContent = '🎴';
        elements.cardText.textContent = '点击抽取灵修卡';
        elements.card.querySelector('.card-hint').textContent = '轻触卡片';
        canDrawCard = true;
    }
}

function closeCardPanel() {
    elements.cardPanel.classList.remove('show');
    elements.card.style.opacity = '';
    elements.card.style.transform = '';
    cardHasBeenTouched = false;
    cardAcceptInProgress = false;
}

function loadAcceptedCards() {
    const raw = localStorage.getItem(ACCEPTED_CARDS_KEY);
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter((c) => c && typeof c === 'object');
    } catch (e) {
        return [];
    }
}

function saveAcceptedCards(cards) {
    localStorage.setItem(ACCEPTED_CARDS_KEY, JSON.stringify(cards));
}

function getAcceptedCardsSorted() {
    const items = Array.isArray(acceptedCards) ? [...acceptedCards] : [];
    items.sort((a, b) => {
        const ta = parseInt(a.time || a.drawTime || 0, 10) || 0;
        const tb = parseInt(b.time || b.drawTime || 0, 10) || 0;
        return tb - ta;
    });
    return items;
}

function getCardCollectionCount() {
    return Math.max(state.stats.totalCards || 0, (acceptedCards || []).length);
}

function addAcceptedCard(card, drawTime) {
    if (!card) return;
    const time = String(drawTime || Date.now());
    const exists = (acceptedCards || []).some((c) => String(c.time || c.drawTime || '') === time);
    if (exists) return;
    acceptedCards = Array.isArray(acceptedCards) ? acceptedCards : [];
    acceptedCards.push({
        symbol: card.symbol,
        text: card.text,
        time
    });
    saveAcceptedCards(acceptedCards);
}

function openCardViewer(card) {
    if (!card) return;
    elements.cardPanel.classList.add('show');
    elements.card.style.opacity = '';
    elements.card.style.transform = '';
    elements.cardSymbol.textContent = card.symbol || '🎴';
    elements.cardText.textContent = card.text || '';
    elements.card.querySelector('.card-hint').textContent = '已收藏';
    canDrawCard = false;
    cardHasBeenTouched = false;
    cardAcceptInProgress = false;
}

function closeCardGallery() {
    if (!elements.cardGallery) return;
    elements.cardGallery.classList.remove('show');
}

function renderCardGallery() {
    const displayCount = getCardCollectionCount();
    const known = getAcceptedCardsSorted();
    const items = [...known];
    if (items.length < displayCount) {
        const missing = displayCount - items.length;
        for (let i = 0; i < missing; i++) {
            items.push({
                symbol: '🂠',
                text: '旧版本未保存',
                placeholder: true,
                time: `missing-${i}`
            });
        }
    }

    const totalPages = Math.max(1, Math.ceil(items.length / 5));
    cardGalleryPageIndex = Math.max(0, Math.min(cardGalleryPageIndex, totalPages - 1));
    const start = cardGalleryPageIndex * 5;
    const pageItems = items.slice(start, start + 5);
    const count = Math.max(1, pageItems.length);

    elements.cardGalleryGrid.className = `card-gallery-grid count-${count}`;
    elements.cardGalleryGrid.innerHTML = '';

    pageItems.forEach((c, idx) => {
        const thumb = document.createElement('div');
        thumb.className = `card-thumb slot-${idx}${c.placeholder ? ' placeholder' : ''}`;

        const symbol = document.createElement('div');
        symbol.className = 'symbol';
        symbol.textContent = c.symbol || '🎴';

        const text = document.createElement('div');
        text.className = 'text';
        text.textContent = c.text || '';

        thumb.appendChild(symbol);
        thumb.appendChild(text);

        if (!c.placeholder) {
            thumb.addEventListener('click', () => {
                closeCardGallery();
                openCardViewer(c);
            });
        }

        elements.cardGalleryGrid.appendChild(thumb);
    });

    elements.cardGalleryPage.textContent = `${cardGalleryPageIndex + 1}/${totalPages}`;
    elements.cardGalleryPrev.disabled = cardGalleryPageIndex <= 0;
    elements.cardGalleryNext.disabled = cardGalleryPageIndex >= totalPages - 1;
}

function openCardGallery() {
    if (!elements.cardGallery) return;
    elements.cardGallery.classList.add('show');
    cardGalleryPageIndex = 0;
    renderCardGallery();
}

function openCardEntry() {
    const lastDrawTime = localStorage.getItem('heartLampLastDrawTime');
    const pendingDrawTime = localStorage.getItem('heartLampPendingDrawTime');
    const lastAcceptedDrawTime = localStorage.getItem('heartLampLastAcceptedDrawTime');
    const hasPendingToAccept = !!lastDrawTime && pendingDrawTime === lastDrawTime && lastDrawTime !== lastAcceptedDrawTime;

    if (hasPendingToAccept) {
        openCardPanel();
        return;
    }

    const count = getCardCollectionCount();
    if (count <= 0) {
        openCardPanel();
        return;
    }

    if (count === 1) {
        const known = getAcceptedCardsSorted();
        if (known.length > 0) {
            openCardViewer(known[0]);
            return;
        }
        const rawLastCard = localStorage.getItem('heartLampLastCard');
        let lastCard = null;
        if (rawLastCard) {
            try {
                lastCard = JSON.parse(rawLastCard);
            } catch (e) {
                lastCard = null;
            }
        }
        if (lastCard) {
            openCardViewer(lastCard);
            return;
        }
        openCardPanel();
        return;
    }

    openCardGallery();
}

function showCardTapHint() {
    const existingRings = document.querySelectorAll('.card-tap-ring');
    for (const r of existingRings) {
        try { r.remove(); } catch (e) {}
    }

    const hintEl = elements.card ? elements.card.querySelector('.card-hint') : null;
    const targetEl = hintEl || elements.card;
    if (!targetEl) return;

    const rect = targetEl.getBoundingClientRect();
    const ring = document.createElement('div');
    ring.className = 'card-tap-ring';
    const padX = hintEl ? 18 : 26;
    const padY = hintEl ? 10 : 20;
    ring.style.left = `${rect.left - padX}px`;
    ring.style.top = `${rect.top - padY}px`;
    ring.style.width = `${rect.width + padX * 2}px`;
    ring.style.height = `${rect.height + padY * 2}px`;
    document.body.appendChild(ring);

    const cleanup = () => {
        try { ring.remove(); } catch (e) {}
    };
    ring.addEventListener('animationend', cleanup, { once: true });
    ring.addEventListener('animationcancel', cleanup, { once: true });
}

function acceptCard() {
    if (cardAcceptInProgress) return;

    const lastDrawTime = localStorage.getItem('heartLampLastDrawTime');
    const pendingDrawTime = localStorage.getItem('heartLampPendingDrawTime');
    const lastAcceptedDrawTime = localStorage.getItem('heartLampLastAcceptedDrawTime');
    const hasPendingToAccept = !!lastDrawTime && pendingDrawTime === lastDrawTime && lastDrawTime !== lastAcceptedDrawTime;

    if (!hasPendingToAccept) {
        if (canDrawCard) {
            showCardTapHint();
            return;
        }

        closeCardPanel();
        return;
    }

    if (!cardHasBeenTouched) {
        showCardTapHint();
        return;
    }

    cardAcceptInProgress = true;

    const rawLastCard = localStorage.getItem('heartLampLastCard');
    let lastCard = null;
    if (rawLastCard) {
        try {
            lastCard = JSON.parse(rawLastCard);
        } catch (e) {
            lastCard = null;
        }
    }
    localStorage.setItem('heartLampLastAcceptedDrawTime', lastDrawTime);
    localStorage.removeItem('heartLampPendingDrawTime');

    if (lastCard) {
        state.stats.totalCards++;
        addAcceptedCard(lastCard, lastDrawTime);
        saveStats();
        updateStats();
    }

    closeCardPanel();
}

function drawCard() {
    cardHasBeenTouched = true;
    if (!canDrawCard) {
        const pendingDrawTime = localStorage.getItem('heartLampPendingDrawTime');
        if (pendingDrawTime) {
            elements.card.querySelector('.card-hint').textContent = '本次启示';
        }
        return;
    }

    canDrawCard = false;

    // 随机抽卡
    const card = cards[Math.floor(Math.random() * cards.length)];

    // 保存抽卡记录和时间
    const drawTime = Date.now().toString();
    localStorage.setItem('heartLampLastDrawTime', drawTime);
    localStorage.setItem('heartLampPendingDrawTime', drawTime);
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
