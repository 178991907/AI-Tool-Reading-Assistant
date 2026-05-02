// AI 护眼大字版 Pro Content Script

let config = {
    enabled: true,
    fontSize: 32,
    kaitiMode: true,
    eyeCareMode: false,
    magnifierEnabled: true,
    showFloatingBtn: true
};

// --- 护眼模式动态样式注入 ---
// 创建一个专用 style 元素，用于动态开关护眼模式
const eyeCareStyleEl = document.createElement('style');
eyeCareStyleEl.id = 'ai-eye-care-injected-style';
document.head.appendChild(eyeCareStyleEl);

// 护眼模式的全局 CSS：通过覆盖主题变量和核心标签实现，避免破坏页面布局
const EYE_CARE_CSS = `
/* 覆盖各大 AI 平台（尤其是 Gemini）的底层深色主题变量 */
:root, html, body, [data-theme="dark"], .dark {
    --background: #f4f7ed !important;
    --bg-canvas: #f4f7ed !important;
    --surface-color: #f4f7ed !important;
    --md-sys-color-background: #f4f7ed !important;
    --md-sys-color-surface: #f4f7ed !important;
    --gem-sys-color--surface: #f4f7ed !important;
    --gem-sys-color--background: #f4f7ed !important;
    --gem-sys-color--surface-container: #f4f7ed !important;
    --gem-sys-color--surface-container-low: #f4f7ed !important;
    --gem-sys-color--surface-container-lowest: #f4f7ed !important;
    --gem-sys-color--surface-container-high: #e6eae0 !important;
    --gem-sys-color--surface-container-highest: #e6eae0 !important;
    --gem-sys-color--on-surface: #1a1a1a !important;
    --gem-sys-color--on-surface-variant: #333 !important;
}

/* 仅对页面骨架和聊天流容器强制背景，绝对不能对所有 div 设置背景 */
body, main, aside, article, header, footer, nav, [role="navigation"], [class*="sidebar"], [class*="side-nav"],
[class*="chat-stream"], [class*="Conversation"], [class*="message-list"],
[class*="bottom-wrapper"], [class*="input-area"], fieldset {
    background-color: #f4f7ed !important;
}

/* 精准覆盖文本元素的颜色，避免使用通配符 * 破坏 SVG 或图标 */
p, span:not([class*="icon"]), li, h1, h2, h3, h4, h5, h6, a, label, 
td, th, blockquote, strong, em, b, i, code, pre, .message-content, .markdown, .prose,
[class*="text"], [class*="title"], [class*="label"] {
    color: #1a1a1a !important;
    -webkit-text-fill-color: #1a1a1a !important;
}

/* 针对侧边栏列表项的特殊处理，防止选中状态颜色冲突 */
[role="navigation"] li, [class*="sidebar"] li, [role="navigation"] a, [class*="sidebar"] a {
    background-color: transparent !important;
}
[role="navigation"] li:hover, [class*="sidebar"] li:hover, [role="navigation"] a:hover, [class*="sidebar"] a:hover {
    background-color: #e6eae0 !important;
}

/* 强制将深色卡片、附件块、按钮、以及【用户输入的气泡】的背景改为浅护眼色，防止"黑底黑字" */
[role="button"], button, [class*="chip"], [class*="attachment"], [class*="card"], [class*="file"], [class*="reference"], [class*="snippet"],
[data-message-author-role="user"], [data-testid*="user"], [class*="user-message"], [class*="user-turn"], [class*="query"], [class*="UserTurn"] {
    background-color: #e6eae0 !important; /* 比主背景稍微深一点的护眼色 */
    background-image: none !important;
}

/* 输入框区域强制浅色 */
textarea, [contenteditable="true"], .ql-editor, input[type="text"] {
    background-color: #fff !important;
    color: #1a1a1a !important;
    -webkit-text-fill-color: #1a1a1a !important;
    border: 1px solid #ccc !important;
}

/* --- 保护我们自己的 UI --- */
#ai-control-panel {
    background: white !important;
}
#ai-control-panel * {
    color: #333 !important;
    -webkit-text-fill-color: #333 !important;
}
#ai-learning-card {
    background: white !important;
}
#ai-learning-card * {
    color: #333 !important;
    -webkit-text-fill-color: #333 !important;
}
.learning-card-pinyin {
    color: #e91e63 !important;
    -webkit-text-fill-color: #e91e63 !important;
}
#ai-magnifier {
    background: white !important;
    color: #222 !important;
    -webkit-text-fill-color: #222 !important;
}
#ai-floating-btn {
    background-color: #4285f4 !important;
    background-image: url(${chrome.runtime.getURL('icon128.png')}) !important;
    background-size: 32px !important;
    background-repeat: no-repeat !important;
    background-position: center !important;
}
`;

// --- 初始化 UI 元素 ---

const magnifier = document.createElement('div');
magnifier.id = 'ai-magnifier';
document.body.appendChild(magnifier);

const floatingBtn = document.createElement('div');
floatingBtn.id = 'ai-floating-btn';
// 初始样式设置，确保在护眼模式未开启时也能正常显示图标
floatingBtn.style.backgroundImage = `url(${chrome.runtime.getURL('icon128.png')})`;
floatingBtn.style.backgroundSize = '32px';
floatingBtn.style.backgroundRepeat = 'no-repeat';
floatingBtn.style.backgroundPosition = 'center';
document.body.appendChild(floatingBtn);

const controlPanel = document.createElement('div');
controlPanel.id = 'ai-control-panel';
controlPanel.innerHTML = `
    <div style="font-weight:bold;margin-bottom:10px;font-size:16px;color:#333;">助学中心</div>
    <div style="display:flex;justify-content:space-between;font-size:13px;">
        <span>字体大小:</span>
        <span id="ai-fs-val">32px</span>
    </div>
    <input type="range" id="ai-fs-slider" min="20" max="64" value="32" style="width:100%;margin:10px 0;">
    <label style="display:flex;align-items:center;gap:8px;font-size:14px;cursor:pointer;">
        <input type="checkbox" id="ai-kaiti-toggle" checked> 楷体模式
    </label>
    <label style="display:flex;align-items:center;gap:8px;font-size:14px;cursor:pointer;margin-top:5px;">
        <input type="checkbox" id="ai-eyecare-toggle"> 护眼色调
    </label>
`;
document.body.appendChild(controlPanel);

const learningCard = document.createElement('div');
learningCard.id = 'ai-learning-card';
learningCard.innerHTML = `
    <div class="learning-card-close">×</div>
    <div class="learning-card-pinyin" id="ai-pinyin">---</div>
    <div id="ai-stroke-draw" class="learning-card-stroke"></div>
    <div style="font-size:13px;color:#666;margin-top:12px;">观察每一笔的书写顺序</div>
`;
document.body.appendChild(learningCard);

// --- 逻辑实现 ---

chrome.storage.sync.get(['fontSize', 'kaitiMode', 'eyeCareMode', 'magnifierEnabled', 'enabled', 'showFloatingBtn'], (data) => {
    Object.assign(config, data);
    updatePanelUI();
    applyStyles();
});

chrome.runtime.onMessage.addListener((request) => {
    if (request.type === 'UPDATE_CONFIG') {
        Object.assign(config, request.config);
        updatePanelUI();
        applyStyles();
    }
});

function updatePanelUI() {
    document.getElementById('ai-fs-slider').value = config.fontSize;
    document.getElementById('ai-fs-val').innerText = config.fontSize + 'px';
    document.getElementById('ai-kaiti-toggle').checked = config.kaitiMode;
    document.getElementById('ai-eyecare-toggle').checked = config.eyeCareMode;
}

// --- 悬浮按钮拖拽 ---
let isDragging = false;
let startX, startY, initialRight, initialTop;

floatingBtn.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    initialRight = parseInt(getComputedStyle(floatingBtn).right);
    initialTop = parseInt(getComputedStyle(floatingBtn).top);
    floatingBtn.style.transition = 'none';
});

document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = startX - e.clientX;
    const dy = e.clientY - startY;
    floatingBtn.style.right = `${initialRight + dx}px`;
    floatingBtn.style.top = `${initialTop + dy}px`;
    controlPanel.style.right = `${initialRight + dx + 70}px`;
    controlPanel.style.top = `${initialTop + dy}px`;
});

document.addEventListener('mouseup', () => {
    if (isDragging) {
        isDragging = false;
        floatingBtn.style.transition = 'transform 0.2s';
    }
});

floatingBtn.addEventListener('click', (e) => {
    if (Math.abs(startX - e.clientX) > 5 || Math.abs(startY - e.clientY) > 5) return;
    e.stopPropagation();
    controlPanel.classList.toggle('show');
});

// 面板控制
document.getElementById('ai-fs-slider').oninput = (e) => {
    config.fontSize = parseInt(e.target.value);
    document.getElementById('ai-fs-val').innerText = config.fontSize + 'px';
    applyStyles();
    saveConfig();
};

document.getElementById('ai-kaiti-toggle').onchange = (e) => {
    config.kaitiMode = e.target.checked;
    applyStyles();
    saveConfig();
};

document.getElementById('ai-eyecare-toggle').onchange = (e) => {
    config.eyeCareMode = e.target.checked;
    applyStyles();
    saveConfig();
};

function saveConfig() {
    chrome.storage.sync.set(config);
}

function applyStyles() {
    const body = document.body;

    if (config.enabled) {
        // 字体大小
        body.classList.add('ai-big-font');
        body.style.setProperty('--ai-font-size', `${config.fontSize}px`);

        // 楷体
        if (config.kaitiMode) body.classList.add('ai-kaiti-mode');
        else body.classList.remove('ai-kaiti-mode');

        // 护眼模式：通过动态注入/清空 CSS 文本来开关
        if (config.eyeCareMode) {
            eyeCareStyleEl.textContent = EYE_CARE_CSS;
        } else {
            eyeCareStyleEl.textContent = '';
        }

        // 悬浮按钮显示/隐藏
        if (config.showFloatingBtn) {
            floatingBtn.style.setProperty('display', 'flex', 'important');
        } else {
            floatingBtn.style.setProperty('display', 'none', 'important');
            controlPanel.classList.remove('show'); // 隐藏按钮时同时也关闭面板
        }
    } else {
        body.classList.remove('ai-big-font', 'ai-kaiti-mode');
        eyeCareStyleEl.textContent = '';
        floatingBtn.style.setProperty('display', 'none', 'important');
        controlPanel.classList.remove('show');
    }
}

// --- 汉字检测与交互 ---

function isChinese(char) {
    return /[\u4e00-\u9fa5]/.test(char);
}

// 放大镜实时跟随
document.addEventListener('mousemove', (e) => {
    if (!config.enabled || !config.magnifierEnabled) {
        magnifier.style.display = 'none';
        return;
    }

    const target = e.target;
    const isChatArea = target.closest('.message-content, .markdown, .prose, [class*="message"]');

    if (isChatArea) {
        const char = getCharUnderCursor(e);
        if (char && isChinese(char)) {
            magnifier.innerText = char;
            magnifier.style.display = 'block';

            let x = e.clientX + 25;
            let y = e.clientY - magnifier.offsetHeight - 25;

            if (x + magnifier.offsetWidth > window.innerWidth) x = e.clientX - magnifier.offsetWidth - 25;
            if (y < 0) y = e.clientY + 25;

            magnifier.style.left = `${x}px`;
            magnifier.style.top = `${y}px`;
            return;
        }
    }
    magnifier.style.display = 'none';
});

// 点击汉字弹出学习卡片
document.addEventListener('click', (e) => {
    if (!config.enabled) return;

    const target = e.target;
    const isChatArea = target.closest('.message-content, .markdown, .prose, [class*="message"]');

    if (isChatArea) {
        const char = getCharUnderCursor(e);
        if (char && isChinese(char)) {
            showLearningCard(char, e);
        }
    }

    // 点击外部关闭
    if (!controlPanel.contains(e.target) && e.target !== floatingBtn) {
        controlPanel.classList.remove('show');
    }
    if (!learningCard.contains(e.target) && !isChatArea) {
        learningCard.style.display = 'none';
    }
});

function getCharUnderCursor(e) {
    const range = document.caretRangeFromPoint(e.clientX, e.clientY);
    if (!range || range.startContainer.nodeType !== Node.TEXT_NODE) return null;
    return range.startContainer.textContent[range.startOffset];
}

function showLearningCard(char, e) {
    learningCard.style.display = 'flex';

    let x = e.clientX + 20;
    let y = e.clientY + 20;

    if (x + 240 > window.innerWidth) x = window.innerWidth - 250;
    if (y + 350 > window.innerHeight) y = window.innerHeight - 360;

    learningCard.style.left = `${x}px`;
    learningCard.style.top = `${y}px`;

    if (typeof cnchar !== 'undefined') {
        // 设置笔顺数据源，使用国内访问更稳定的镜像
        if (typeof cnchar.setResourceBase === 'function') {
            cnchar.setResourceBase('https://fastly.jsdelivr.net/npm/cnchar-data/');
        }
        const pinyin = cnchar.spell(char, 'tone');
        const pinyinEl = document.getElementById('ai-pinyin');
        pinyinEl.innerText = pinyin;
        pinyinEl.style.fontSize = '42px';
        pinyinEl.style.marginBottom = '15px';

        document.getElementById('ai-stroke-draw').innerHTML = '';
        cnchar.draw(char, {
            el: '#ai-stroke-draw',
            type: 'animation',
            style: { length: 180, strokeColor: '#333' },
            animation: { strokeAnimationSpeed: 1, delayBetweenStrokes: 400 }
        });
    }
}

document.querySelector('.learning-card-close').onclick = (e) => {
    e.stopPropagation();
    learningCard.style.display = 'none';
};

// 监听新生成的对话内容
const observer = new MutationObserver(() => applyStyles());
observer.observe(document.body, { childList: true, subtree: true });
