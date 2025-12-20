const CONTACT_WECHAT_ID = 'yushch1988';

function openContactPanel() {
    resetUI({ closeContact: false });
    elements.contactPanel.classList.add('show');
    elements.contactFab.classList.add('active');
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
