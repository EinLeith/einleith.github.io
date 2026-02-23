document.addEventListener('DOMContentLoaded', () => {
    const uploadForm = document.getElementById('upload-form');
    const pasteForm = document.getElementById('paste-form');
    const output = document.getElementById('formatted-text');
    const copyButton = document.getElementById('copy-button');
    const body = document.body;

    const modalOverlay = document.getElementById('modal-overlay');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');

    let isTranslated = false;
    let deferredPrompt;

    uploadForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const file = document.getElementById('xlsxFile').files[0];

        if (!file) {
            alert('Bitte eine XLSX-Datei auswählen.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (loadEvent) => {
            const data = new Uint8Array(loadEvent.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
            output.textContent = convertToMarkdownTable(jsonData);
        };
        reader.readAsArrayBuffer(file);
    });

    pasteForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const excelData = document.getElementById('excelData').value.trim();
        if (!excelData) {
            alert('Bitte Daten einfügen.');
            return;
        }
        output.textContent = convertPastedDataToMarkdownTable(excelData);
    });

    copyButton.addEventListener('click', async () => {
        const text = output.textContent;
        if (!text) {
            alert('Noch kein Ergebnis zum Kopieren vorhanden.');
            return;
        }
        await navigator.clipboard.writeText(text);
        alert('Text in die Zwischenablage kopiert.');
    });

    setupCookieClicker();
    setupThemeToggle();
    setupTranslation();
    setupModals();
    setupInstallPrompt();
    registerServiceWorker();

    function convertToMarkdownTable(data) {
        if (!data || data.length === 0) return '';

        const headers = data[0].map((item) => item ?? '');
        const headerRow = `| ${headers.join(' | ')} |`;
        const separatorRow = `| ${headers.map(() => '---').join(' | ')} |`;
        const rows = data
            .slice(1)
            .filter((row) => row.length > 0)
            .map((row) => `| ${row.map((cell) => cell ?? '').join(' | ')} |`);

        return [headerRow, separatorRow, ...rows].join('\n');
    }

    function convertPastedDataToMarkdownTable(rawData) {
        const rows = rawData.split('\n').map((line) => line.split('\t'));
        return convertToMarkdownTable(rows);
    }

    function setupCookieClicker() {
        let cookieCount = 0;
        let highScore = Number(localStorage.getItem('highScore') || 0);

        const cookie = document.getElementById('cookie');
        const cookieCounter = document.getElementById('cookie-count');
        const highScoreCounter = document.getElementById('high-score');

        highScoreCounter.textContent = String(highScore);

        cookie.addEventListener('click', () => {
            cookieCount += 1;
            cookieCounter.textContent = String(cookieCount);
            if (cookieCount > highScore) {
                highScore = cookieCount;
                highScoreCounter.textContent = String(highScore);
                localStorage.setItem('highScore', String(highScore));
            }
        });
    }

    function setupThemeToggle() {
        const themeToggle = document.getElementById('dark-mode-toggle');
        const storedTheme = localStorage.getItem('theme');

        if (storedTheme === 'dark-mode') {
            body.classList.add('dark-mode');
        }

        themeToggle.addEventListener('click', () => {
            body.classList.toggle('dark-mode');
            localStorage.setItem('theme', body.classList.contains('dark-mode') ? 'dark-mode' : 'light-mode');
        });
    }

    function setupTranslation() {
        const translateButton = document.getElementById('translate-button');

        const translations = {
            'So funktioniert es': 'How it works',
            'Excel-Datei hochladen oder Daten direkt einfügen.': 'Upload an Excel file or paste data directly.',
            'Automatisch als Markdown-Tabelle formatieren.': 'Automatically format as a Markdown table.',
            'Ergebnis kopieren und in Mantis einfügen.': 'Copy the result and paste it into Mantis.'
        };

        translateButton.addEventListener('click', () => {
            const items = document.querySelectorAll('.translatable');
            items.forEach((item) => {
                const currentText = item.textContent.trim();
                if (isTranslated) {
                    const original = Object.keys(translations).find((key) => translations[key] === currentText);
                    if (original) item.textContent = original;
                } else if (translations[currentText]) {
                    item.textContent = translations[currentText];
                }
            });

            isTranslated = !isTranslated;
            translateButton.textContent = isTranslated ? '🇩🇪 Deutsch' : '🇬🇧 English';
        });
    }

    function setupModals() {
        const closeButton = document.getElementById('close-modal');

        document.getElementById('about-btn').addEventListener('click', () => {
            openModal('Impressum', `
                <p><strong>Projekt:</strong> Excel Formatter für Mantis</p>
                <p><strong>Autor:</strong> Leith Al-Shalbi</p>
                <p><strong>Kontakt:</strong> <a href="mailto:leith.alshalbi@analytic-company.com">E-Mail schreiben</a></p>
            `);
        });

        document.getElementById('privacy-btn').addEventListener('click', () => {
            openModal('Datenschutz', `
                <p>Diese Seite speichert keine personenbezogenen Daten auf dem Server.</p>
                <p>Für die Cookie-Highscore-Funktion wird ausschließlich ein Wert lokal im Browser gespeichert.</p>
                <p>Externe CDNs (z. B. Bootstrap, Google Fonts) können technische Verbindungsdaten verarbeiten.</p>
            `);
        });

        document.getElementById('share-btn').addEventListener('click', () => {
            const pageUrl = encodeURIComponent(window.location.href);
            const pageTitle = encodeURIComponent(document.title);

            openModal('Seite teilen', `
                <p>Teile diese Website mit deinem Team:</p>
                <p>
                    <a href="https://www.facebook.com/sharer/sharer.php?u=${pageUrl}" target="_blank" rel="noopener">Facebook</a> ·
                    <a href="https://twitter.com/intent/tweet?url=${pageUrl}&text=${pageTitle}" target="_blank" rel="noopener">Twitter/X</a>
                </p>
            `);
        });

        closeButton.addEventListener('click', closeModal);
        modalOverlay.addEventListener('click', (event) => {
            if (event.target === modalOverlay) closeModal();
        });

        function openModal(title, content) {
            modalTitle.textContent = title;
            modalBody.innerHTML = content;
            modalOverlay.classList.remove('hidden');
            modalOverlay.setAttribute('aria-hidden', 'false');
        }

        function closeModal() {
            modalOverlay.classList.add('hidden');
            modalOverlay.setAttribute('aria-hidden', 'true');
        }
    }

    function setupInstallPrompt() {
        const installBtn = document.createElement('button');
        installBtn.className = 'btn footer-btn';
        installBtn.textContent = 'App installieren';
        installBtn.style.display = 'none';
        document.querySelector('.site-footer').appendChild(installBtn);

        window.addEventListener('beforeinstallprompt', (event) => {
            event.preventDefault();
            deferredPrompt = event;
            installBtn.style.display = 'inline-block';
        });

        installBtn.addEventListener('click', async () => {
            if (!deferredPrompt) return;
            deferredPrompt.prompt();
            deferredPrompt = null;
            installBtn.style.display = 'none';
        });
    }

    function registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('sw');
        }
    }
});
