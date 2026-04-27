// AI 护眼大字版 Pro Popup Script

const controls = [
    { id: 'enabled', type: 'checkbox' },
    { id: 'fontSize', type: 'range', valueDisplay: 'fontSizeValue', unit: 'px' },
    { id: 'kaitiMode', type: 'checkbox' },
    { id: 'magnifierEnabled', type: 'checkbox' },
    { id: 'eyeCareMode', type: 'checkbox' },
    { id: 'showFloatingBtn', type: 'checkbox' }
];

// 初始化加载配置
chrome.storage.sync.get(controls.map(c => c.id), (data) => {
    controls.forEach(c => {
        const el = document.getElementById(c.id);
        if (!el) return;

        if (data[c.id] !== undefined) {
            if (c.type === 'checkbox') el.checked = data[c.id];
            else el.value = data[c.id];
        }
        
        if (c.valueDisplay) {
            document.getElementById(c.valueDisplay).innerText = el.value + (c.unit || '');
        }

        // 绑定交互事件
        const eventType = c.type === 'range' ? 'input' : 'change';
        el.addEventListener(eventType, () => {
            if (c.valueDisplay) {
                document.getElementById(c.valueDisplay).innerText = el.value + (c.unit || '');
            }
            saveAndSync();
        });
    });
});

function saveAndSync() {
    const config = {};
    controls.forEach(c => {
        const el = document.getElementById(c.id);
        if (el) {
            config[c.id] = c.type === 'checkbox' ? el.checked : parseInt(el.value);
        }
    });

    // 1. 保存到 Storage
    chrome.storage.sync.set(config, () => {
        // 2. 实时通知所有相关标签页更新
        chrome.tabs.query({}, (tabs) => {
            tabs.forEach(tab => {
                try {
                    if (tab.url && (
                        tab.url.includes("gemini.google.com") || 
                        tab.url.includes("chatgpt.com") || 
                        tab.url.includes("openai.com") || 
                        tab.url.includes("claude.ai") || 
                        tab.url.includes("deepseek.com") || 
                        tab.url.includes("poe.com")
                    )) {
                        chrome.tabs.sendMessage(tab.id, { type: 'UPDATE_CONFIG', config });
                    }
                } catch (e) {
                    // 忽略无权访问或未加载 content script 的标签页
                }
            });
        });
    });
}
