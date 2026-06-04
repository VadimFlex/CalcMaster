(function() {
    let currentExpr = '';
    let currentResult = '0';
    let memory = 0;
    let history = [];

    const exprScreen = document.getElementById('exprScreen');
    const resultScreen = document.getElementById('resultScreen');
    const memoryBar = document.getElementById('memoryBar');
    const memoryNum = document.getElementById('memoryNum');
    const logList = document.getElementById('logList');
    const logPanel = document.getElementById('logPanel');
    const mobileHistoryBtn = document.getElementById('mobileHistoryBtn');

    window.addEventListener('DOMContentLoaded', () => {
        loadAppState();
        renderHistory();
        updateDisplay();
        updateMemoryUI();

        document.querySelector('.keypad').addEventListener('click', handleKeypad);
        document.getElementById('clearLog').addEventListener('click', clearHistory);
        document.getElementById('exportLog').addEventListener('click', exportHistory);
        document.getElementById('importLog').addEventListener('click', () => {
            document.getElementById('importFileInput').click();
        });
        document.getElementById('importFileInput').addEventListener('change', importHistory);

        mobileHistoryBtn.addEventListener('click', toggleMobileHistory);

        window.addEventListener('keydown', handleKeyboard);
    });

    function handleKeypad(e) {
        const key = e.target.closest('.key');
        if (!key) return;
        const action = key.dataset.key;
        playClickFeedback();

        if (['mc','mr','m+','m-','clear','backspace','equals'].includes(action)) {
            processAction(action);
        } else if (['%','/','*','-','+','pow'].includes(action)) {
            appendOperator(action);
        } else {
            appendCharacter(action);
        }
        updateDisplay();
        saveAppState();
    }

    function appendCharacter(ch) {
        if (ch === '.' && currentExpr.endsWith('.')) return;
        currentExpr += ch;
    }

    function appendOperator(op) {
        if (op === 'pow') {
            currentExpr += '^';
        } else {
            const map = { '×':'*', '÷':'/', '−':'-' };
            currentExpr += map[op] || op;
        }
    }

    function processAction(action) {
        switch(action) {
            case 'clear':
                currentExpr = '';
                currentResult = '0';
                resultScreen.textContent = '0'; // наконец-то пофиксил))
                break;
            case 'backspace':
                currentExpr = currentExpr.slice(0, -1);
                break;
            case 'equals':
                evaluateExpression();
                break;
            case 'mc':
                memory = 0;
                updateMemoryUI();
                break;
            case 'mr':
                currentExpr += memory.toString();
                break;
            case 'm+':
                memory += parseFloat(currentResult) || 0;
                updateMemoryUI();
                break;
            case 'm-':
                memory -= parseFloat(currentResult) || 0;
                updateMemoryUI();
                break;
        }
    }

    function evaluateExpression() {
        if (!currentExpr.trim()) return;
        let raw = currentExpr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\^/g, '**');
        if (!/^[0-9+\-*/.%() ]+$/.test(raw)) {
            showTemporaryError('Недопустимое выражение');
            return;
        }
        try {
            const result = Function('"use strict"; return (' + raw + ')')();
            if (!isFinite(result)) throw new Error('Деление на ноль');
            const formatted = formatResult(result);
            addHistoryItem(currentExpr, formatted);
            currentExpr = formatted;
            currentResult = formatted;
            resultScreen.textContent = formatted;
        } catch (e) {
            showTemporaryError('Ошибка');
        }
    }

    function formatResult(num) {
        if (Math.abs(num) < 1e-12) return '0';
        if (!isFinite(num)) return '∞';
        return parseFloat(num.toFixed(10)).toString();
    }

    function showTemporaryError(msg) {
        resultScreen.textContent = msg;
        setTimeout(() => {
            if (resultScreen.textContent === msg) {
                resultScreen.textContent = currentResult;
            }
        }, 1500);
    }

    // История
    function addHistoryItem(expr, res) {
        history.unshift({ expr, res, time: new Date().toLocaleTimeString() });
        if (history.length > 25) history.pop();
        renderHistory();
    }

    function renderHistory() {
        logList.innerHTML = '';
        if (history.length === 0) {
            logList.innerHTML = '<p class="log-placeholder">Нет записей</p>';
            return;
        }
        history.forEach(item => {
            const div = document.createElement('div');
            div.className = 'log-item';
            div.innerHTML = `<div class="log-expr">${item.expr}</div><div class="log-res">= ${item.res}</div>`;
            div.addEventListener('click', () => {
                currentExpr = item.expr;
                currentResult = item.res;
                resultScreen.textContent = item.res;
                updateDisplay();
                playClickFeedback();
                saveAppState();
            });
            logList.appendChild(div);
        });
    }

    function clearHistory() {
        history = [];
        renderHistory();
        saveAppState();
    }

    function exportHistory() {
        if (history.length === 0) return alert('История пуста');
        const blob = new Blob([JSON.stringify(history)], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'calc-history.json';
        a.click();
        URL.revokeObjectURL(url);
    }

    function importHistory(event) {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (Array.isArray(data) && data.every(item => item.expr && item.res)) {
                    history = data;
                    renderHistory();
                    saveAppState();
                } else {
                    alert('Некорректный файл истории');
                }
            } catch (ex) {
                alert('Ошибка чтения файла');
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    }

    // Память
    function updateMemoryUI() {
        if (memory !== 0) {
            memoryBar.classList.add('active');
            memoryNum.textContent = memory;
        } else {
            memoryBar.classList.remove('active');
            memoryNum.textContent = '0';
        }
    }

    function updateDisplay() {
        exprScreen.textContent = currentExpr;
        exprScreen.scrollLeft = exprScreen.scrollWidth;
    }

    // Клава
    function handleKeyboard(e) {
        const key = e.key;
        if (key >= '0' && key <= '9' || key === '.') appendCharacter(key);
        else if (key === '+') appendOperator('+');
        else if (key === '-') appendOperator('−');
        else if (key === '*') appendOperator('×');
        else if (key === '/') appendOperator('÷');
        else if (key === '%') appendOperator('%');
        else if (key === 'Enter' || key === '=') {
            e.preventDefault();
            processAction('equals');
        }
        else if (key === 'Backspace') processAction('backspace');
        else if (key === 'Escape') processAction('clear');
        else return;
        updateDisplay();
        saveAppState();
        playClickFeedback();
    }

    // История для мобилок
    function toggleMobileHistory() {
        logPanel.classList.toggle('history-open');
    }

    // bom
    function saveAppState() {
        const state = { expr: currentExpr, result: currentResult, mem: memory, hist: history };
        localStorage.setItem('calcMaster', JSON.stringify(state));
    }

    function loadAppState() {
        const raw = localStorage.getItem('calcMaster');
        if (raw) {
            try {
                const data = JSON.parse(raw);
                currentExpr = data.expr || '';
                currentResult = data.result || '0';
                memory = data.mem || 0;
                history = data.hist || [];
                resultScreen.textContent = currentResult;
            } catch(e){}
        }
    }

    // Звук
    function playClickFeedback() {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.frequency.value = 800;
            gain.gain.setValueAtTime(0.08, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
            osc.start(ctx.currentTime);
            osc.stop(ctx.currentTime + 0.05);
        } catch(e) {}
    }
})();