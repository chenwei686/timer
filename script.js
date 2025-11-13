// 计时器应用主逻辑
class TimerApp {
    constructor() {
        this.timers = [];
        this.backgroundImages = [];
        this.currentBackgroundIndex = 0;
        this.backgroundInterval = null;
        this.notificationPermission = false;
        this.theme = localStorage.getItem('theme') || 'dark';
        
        this.init();
    }

    init() {
        this.loadTimers();
        this.loadTheme();
        this.loadBackgrounds();
        this.setupEventListeners();
        this.setupBackgroundRotation();
        this.requestNotificationPermission();
        this.renderTimers();
    }

    // 加载计时器数据
    loadTimers() {
        const saved = localStorage.getItem('timers');
        if (saved) {
            this.timers = JSON.parse(saved).map(timer => ({
                ...timer,
                interval: null,
                paused: false,
                startTime: null,
                elapsed: timer.elapsed || 0
            }));
        }
    }

    // 保存计时器数据
    saveTimers() {
        const toSave = this.timers.map(timer => ({
            id: timer.id,
            name: timer.name,
            type: timer.type,
            duration: timer.duration,
            elapsed: timer.elapsed,
            running: false,
            paused: false
        }));
        localStorage.setItem('timers', JSON.stringify(toSave));
    }

    // 加载背景图片
    loadBackgrounds() {
        const saved = localStorage.getItem('backgroundImages');
        if (saved) {
            try {
                this.backgroundImages = JSON.parse(saved);
                if (this.backgroundImages.length > 0) {
                    this.currentBackgroundIndex = this.currentBackgroundIndex % this.backgroundImages.length;
                    this.updateBackground();
                }
            } catch (e) {
                console.error('加载背景图片失败:', e);
                this.backgroundImages = [];
            }
        }
    }

    // 保存背景图片
    saveBackgrounds() {
        localStorage.setItem('backgroundImages', JSON.stringify(this.backgroundImages));
    }

    // 加载主题
    loadTheme() {
        document.documentElement.setAttribute('data-theme', this.theme);
        const themeIcon = document.querySelector('#themeToggle svg');
        if (this.theme === 'light') {
            themeIcon.style.transform = 'rotate(180deg)';
        }
    }

    // 设置事件监听器
    setupEventListeners() {
        // 创建计时器表单
        document.getElementById('timerForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createTimer();
        });

        // 主题切换
        document.getElementById('themeToggle').addEventListener('click', () => {
            this.toggleTheme();
        });

        // 背景图片上传
        document.getElementById('backgroundUpload').addEventListener('change', (e) => {
            this.handleBackgroundUpload(e.target.files);
        });

        // 清除背景
        document.getElementById('clearBackgrounds').addEventListener('click', () => {
            this.clearBackgrounds();
        });

        // 退出全屏功能通过ESC键实现

        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                // 无论当前是否检测为全屏，都调用退出全屏方法
                this.exitFullscreen();
                // 阻止浏览器默认的ESC行为，确保只处理一次
                e.preventDefault();
            }
        });
    }

    // 创建新计时器
    createTimer() {
        const name = document.getElementById('timerName').value.trim();
        const type = document.getElementById('timerType').value;
        const duration = parseInt(document.getElementById('timerDuration').value) || 60;

        if (!name) {
            this.showNotification('请输入计时器名称', 'warning');
            return;
        }

        const timer = {
            id: Date.now().toString(),
            name: name,
            type: type,
            duration: duration,
            elapsed: type === 'countdown' ? duration : 0,
            running: false,
            paused: false,
            interval: null,
            startTime: null
        };

        this.timers.push(timer);
        this.saveTimers();
        this.renderTimers();
        
        // 重置表单
        document.getElementById('timerForm').reset();
        document.getElementById('timerDuration').value = 60;
        
        this.showNotification('计时器创建成功', 'success');
    }

    // 删除计时器
    deleteTimer(id) {
        const timer = this.timers.find(t => t.id === id);
        if (timer && timer.interval) {
            clearInterval(timer.interval);
        }
        this.timers = this.timers.filter(t => t.id !== id);
        this.saveTimers();
        this.renderTimers();
        this.showNotification('计时器已删除', 'success');
    }

    // 启动/暂停计时器
    toggleTimer(id) {
        const timer = this.timers.find(t => t.id === id);
        if (!timer) return;

        if (timer.running) {
            this.pauseTimer(timer);
        } else {
            this.startTimer(timer);
        }
        this.saveTimers();
        this.renderTimer(timer);
    }

    // 启动计时器
    startTimer(timer) {
        if (timer.interval) {
            clearInterval(timer.interval);
        }

        timer.running = true;
        timer.paused = false;
        
        // 计算已过去的时间
        const elapsedSeconds = timer.type === 'countdown' 
            ? timer.duration - timer.elapsed 
            : timer.elapsed;
        timer.startTime = Date.now() - (elapsedSeconds * 1000);

        timer.interval = setInterval(() => {
            if (timer.type === 'countdown') {
                const elapsed = Math.floor((Date.now() - timer.startTime) / 1000);
                timer.elapsed = Math.max(0, timer.duration - elapsed);
                if (timer.elapsed <= 0) {
                    timer.elapsed = 0;
                    this.completeTimer(timer);
                    return;
                }
            } else {
                timer.elapsed = Math.floor((Date.now() - timer.startTime) / 1000);
            }
            this.renderTimer(timer);
            this.saveTimers();
        }, 100);
    }

    // 暂停计时器
    pauseTimer(timer) {
        timer.running = false;
        timer.paused = true;
        if (timer.interval) {
            clearInterval(timer.interval);
            timer.interval = null;
        }
    }

    // 重置计时器
    resetTimer(id) {
        const timer = this.timers.find(t => t.id === id);
        if (!timer) return;

        if (timer.interval) {
            clearInterval(timer.interval);
        }
        timer.running = false;
        timer.paused = false;
        timer.elapsed = timer.type === 'countdown' ? timer.duration : 0;
        timer.startTime = null;
        
        this.saveTimers();
        this.renderTimer(timer);
    }

    // 完成计时器
    completeTimer(timer) {
        if (timer.interval) {
            clearInterval(timer.interval);
        }
        timer.running = false;
        timer.elapsed = timer.type === 'countdown' ? 0 : timer.elapsed;
        
        this.showNotification(`${timer.name} ${timer.type === 'countdown' ? '倒计时' : '计时'}完成！`, 'success');
        this.sendNotification(`${timer.name} ${timer.type === 'countdown' ? '倒计时' : '计时'}完成！`);
        
        this.saveTimers();
        this.renderTimer(timer);
    }

    // 全屏显示
    enterFullscreen(id) {
        const timer = this.timers.find(t => t.id === id);
        if (!timer) return;

        const overlay = document.getElementById('fullscreenOverlay');
        const nameEl = document.getElementById('fullscreenName');
        const timeEl = document.getElementById('fullscreenTime');
        const playPauseBtn = document.getElementById('fullscreenPlayPause');
        const resetBtn = document.getElementById('fullscreenReset');

        overlay.classList.add('active');
        nameEl.textContent = timer.name;
        timeEl.textContent = this.formatTime(timer.elapsed, timer.type);
        playPauseBtn.textContent = timer.running ? '暂停' : '开始';
        resetBtn.textContent = '重置';

        // 清除旧的更新间隔
        if (overlay.dataset.updateInterval) {
            clearInterval(overlay.dataset.updateInterval);
        }

        // 全屏模式下的时间更新
        const updateInterval = setInterval(() => {
            const currentTimer = this.timers.find(t => t.id === id);
            if (currentTimer) {
                timeEl.textContent = this.formatTime(currentTimer.elapsed, currentTimer.type);
                playPauseBtn.textContent = currentTimer.running ? '暂停' : '开始';
                
                // 如果计时器完成，退出全屏
                if (currentTimer.type === 'countdown' && currentTimer.elapsed <= 0 && !currentTimer.running) {
                    setTimeout(() => this.exitFullscreen(), 2000);
                }
            } else {
                // 计时器已删除，退出全屏
                this.exitFullscreen();
            }
        }, 100);

        // 保存更新间隔ID
        overlay.dataset.updateInterval = updateInterval;
        overlay.dataset.timerId = id;

        // 绑定事件处理
        const handlePlayPause = () => {
            this.toggleTimer(id);
        };
        
        const handleReset = () => {
            this.resetTimer(id);
            timeEl.textContent = this.formatTime(timer.elapsed, timer.type);
            playPauseBtn.textContent = '开始';
        };

        playPauseBtn.onclick = handlePlayPause;
        resetBtn.onclick = handleReset;

        // 请求浏览器全屏
        if (overlay.requestFullscreen) {
            overlay.requestFullscreen().catch(err => {
                console.log('无法进入全屏模式:', err);
            });
        }
    }

    // 退出全屏
    exitFullscreen() {
        const overlay = document.getElementById('fullscreenOverlay');
        overlay.classList.remove('active');
        
        // 清除更新间隔
        if (overlay.dataset.updateInterval) {
            clearInterval(overlay.dataset.updateInterval);
            delete overlay.dataset.updateInterval;
        }
        
        // 清除定时器ID
        if (overlay.dataset.timerId) {
            delete overlay.dataset.timerId;
        }

        // 退出浏览器全屏
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(err => {
                console.log('无法退出全屏模式:', err);
            });
        }
    }

    // 检查是否在全屏模式
    isFullscreen() {
        return document.getElementById('fullscreenOverlay').classList.contains('active');
    }

    // 渲染所有计时器
    renderTimers() {
        const container = document.getElementById('timerList');
        
        // 清空容器
        while (container.firstChild) {
            container.removeChild(container.firstChild);
        }
        
        if (this.timers.length === 0) {
            const emptyState = document.createElement('div');
            emptyState.className = 'empty-state';
            
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
            svg.setAttribute('width', '100');
            svg.setAttribute('height', '100');
            svg.setAttribute('viewBox', '0 0 24 24');
            svg.setAttribute('fill', 'none');
            svg.setAttribute('stroke', 'currentColor');
            svg.setAttribute('stroke-width', '2');
            svg.setAttribute('stroke-linecap', 'round');
            svg.setAttribute('stroke-linejoin', 'round');
            
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', '12');
            circle.setAttribute('cy', '12');
            circle.setAttribute('r', '10');
            
            const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
            polyline.setAttribute('points', '12 6 12 12 16 14');
            
            svg.appendChild(circle);
            svg.appendChild(polyline);
            
            const p = document.createElement('p');
            p.textContent = '还没有计时器，创建一个吧！';
            
            emptyState.appendChild(svg);
            emptyState.appendChild(p);
            container.appendChild(emptyState);
            return;
        }

        this.timers.forEach(timer => {
            this.renderTimer(timer);
        });
    }

    // 渲染单个计时器
    renderTimer(timer) {
        const container = document.getElementById('timerList');
        let card = document.getElementById(`timer-${timer.id}`);
        
        if (!card) {
            // 创建新卡片
            card = document.createElement('div');
            card.className = 'timer-card';
            card.id = `timer-${timer.id}`;
            container.appendChild(card);
        } else {
            // 清空现有卡片内容
            while (card.firstChild) {
                card.removeChild(card.firstChild);
            }
        }
        
        // 更新运行状态
        if (timer.running) {
            card.classList.add('running');
        } else {
            card.classList.remove('running');
        }
        
        // 创建卡片头部
        const header = document.createElement('div');
        header.className = 'timer-header';
        
        const name = document.createElement('h3');
        name.className = 'timer-name';
        name.textContent = timer.name;
        
        const actions = document.createElement('div');
        actions.className = 'timer-actions';
        
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-small';
        deleteBtn.title = '删除';
        const deleteIcon = this.createSVGIcon([
            { tag: 'polyline', attrs: { points: '3 6 5 6 21 6' } },
            { tag: 'path', attrs: { d: 'm19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' } }
        ]);
        deleteBtn.appendChild(deleteIcon);
        deleteBtn.addEventListener('click', () => this.deleteTimer(timer.id));
        
        actions.appendChild(deleteBtn);
        header.appendChild(name);
        header.appendChild(actions);
        
        // 创建计时器类型
        const type = document.createElement('div');
        type.className = 'timer-type';
        type.textContent = timer.type === 'countdown' ? '倒计时' : '正计时';
        
        // 创建时间显示
        const display = document.createElement('div');
        display.className = 'timer-display';
        display.textContent = this.formatTime(timer.elapsed, timer.type);
        
        // 创建控制按钮
        const controls = document.createElement('div');
        controls.className = 'timer-controls';
        
        const playPauseBtn = document.createElement('button');
        playPauseBtn.className = 'btn btn-primary';
        playPauseBtn.textContent = timer.running ? '暂停' : '开始';
        playPauseBtn.addEventListener('click', () => this.toggleTimer(timer.id));
        
        const resetBtn = document.createElement('button');
        resetBtn.className = 'btn btn-secondary';
        resetBtn.textContent = '重置';
        resetBtn.addEventListener('click', () => this.resetTimer(timer.id));
        
        const fullscreenBtn = document.createElement('button');
        fullscreenBtn.className = 'btn btn-fullscreen';
        fullscreenBtn.title = '全屏';
        const fullscreenIcon = this.createSVGIcon([
            { tag: 'path', attrs: { d: 'M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3' } }
        ]);
        fullscreenBtn.appendChild(fullscreenIcon);
        fullscreenBtn.addEventListener('click', () => this.enterFullscreen(timer.id));
        
        controls.appendChild(playPauseBtn);
        controls.appendChild(resetBtn);
        controls.appendChild(fullscreenBtn);
        
        // 组装卡片
        card.appendChild(header);
        card.appendChild(type);
        card.appendChild(display);
        card.appendChild(controls);
    }

    // 创建SVG图标
    createSVGIcon(paths, viewBox = '0 0 24 24', size = 16) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        svg.setAttribute('width', size.toString());
        svg.setAttribute('height', size.toString());
        svg.setAttribute('viewBox', viewBox);
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        
        paths.forEach(path => {
            const element = document.createElementNS('http://www.w3.org/2000/svg', path.tag);
            Object.keys(path.attrs).forEach(attr => {
                element.setAttribute(attr, path.attrs[attr]);
            });
            svg.appendChild(element);
        });
        
        return svg;
    }

    // 格式化时间显示
    formatTime(seconds, type) {
        if (type === 'countdown' && seconds <= 0) {
            return '00:00';
        }
        
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;

        if (hours > 0) {
            return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        }
        return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }


    // 切换主题
    toggleTheme() {
        this.theme = this.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', this.theme);
        localStorage.setItem('theme', this.theme);
        
        const themeIcon = document.querySelector('#themeToggle svg');
        themeIcon.style.transform = this.theme === 'light' ? 'rotate(180deg)' : 'rotate(0deg)';
    }

    // 处理背景图片上传
    handleBackgroundUpload(files) {
        if (files.length === 0) return;

        let loadedCount = 0;
        const totalFiles = Array.from(files).filter(f => f.type.startsWith('image/')).length;

        Array.from(files).forEach(file => {
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    this.backgroundImages.push(e.target.result);
                    loadedCount++;
                    
                    // 如果是第一张图片，立即显示
                    if (this.backgroundImages.length === 1) {
                        this.updateBackground();
                    }
                    
                    // 所有图片加载完成后保存并重新设置轮换
                    if (loadedCount === totalFiles) {
                        this.saveBackgrounds();
                        this.setupBackgroundRotation();
                        this.showNotification(`已添加 ${loadedCount} 张背景图片`, 'success');
                    }
                };
                reader.onerror = () => {
                    loadedCount++;
                    if (loadedCount === totalFiles) {
                        this.showNotification('部分图片加载失败', 'warning');
                    }
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // 清除背景图片
    clearBackgrounds() {
        this.backgroundImages = [];
        this.currentBackgroundIndex = 0;
        this.saveBackgrounds();
        this.updateBackground();
        this.setupBackgroundRotation();
        this.showNotification('背景图片已清除', 'success');
    }

    // 更新背景图片
    updateBackground() {
        const bgElement = document.querySelector('.background-image');
        if (this.backgroundImages.length === 0) {
            bgElement.style.backgroundImage = 'none';
            bgElement.classList.remove('active');
            return;
        }

        const currentBg = this.backgroundImages[this.currentBackgroundIndex];
        bgElement.style.backgroundImage = `url(${currentBg})`;
        bgElement.classList.add('active');
    }

    // 设置背景图片轮换
    setupBackgroundRotation() {
        // 清除旧的轮换间隔
        if (this.backgroundInterval) {
            clearInterval(this.backgroundInterval);
            this.backgroundInterval = null;
        }

        // 如果有多张背景图片，设置轮换
        if (this.backgroundImages.length > 1) {
            // 每20秒轮换一次背景
            this.backgroundInterval = setInterval(() => {
                if (this.backgroundImages.length > 1) {
                    const bgElement = document.querySelector('.background-image');
                    if (bgElement) {
                        bgElement.classList.remove('active');
                        
                        setTimeout(() => {
                            this.currentBackgroundIndex = (this.currentBackgroundIndex + 1) % this.backgroundImages.length;
                            this.updateBackground();
                        }, 500);
                    }
                }
            }, 20000);
        }
    }

    // 请求通知权限
    requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().then(permission => {
                this.notificationPermission = permission === 'granted';
            });
        } else if ('Notification' in window && Notification.permission === 'granted') {
            this.notificationPermission = true;
        }
    }

    // 发送通知
    sendNotification(message) {
        if (this.notificationPermission && 'Notification' in window) {
            new Notification('计时器提醒', {
                body: message,
                icon: '/favicon.ico',
                badge: '/favicon.ico'
            });
        }
    }

    // 显示通知
    showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideInRight 0.3s ease-out reverse';
            setTimeout(() => {
                notification.remove();
            }, 300);
        }, 3000);
    }
}

// 检测系统主题
function detectSystemTheme() {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
        return 'light';
    }
    return 'dark';
}

// 监听系统主题变化
if (window.matchMedia) {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: light)');
    mediaQuery.addEventListener('change', (e) => {
        const savedTheme = localStorage.getItem('theme');
        if (!savedTheme) {
            const app = window.app;
            if (app) {
                app.theme = e.matches ? 'light' : 'dark';
                document.documentElement.setAttribute('data-theme', app.theme);
            }
        }
    });
}

// 初始化应用
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new TimerApp();
    window.app = app;
    
    // 如果没有保存的主题，使用系统主题
    if (!localStorage.getItem('theme')) {
        const systemTheme = detectSystemTheme();
        app.theme = systemTheme;
        app.loadTheme();
    }
});

