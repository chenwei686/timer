// 首页逻辑
class HomeApp {
    constructor() {
        this.timers = [];
        this.backgroundImages = [];
        this.currentBackgroundIndex = 0;
        this.backgroundInterval = null;
        this.theme = localStorage.getItem('theme') || 'dark';
        this.clockInterval = null;
        
        this.init();
    }

    init() {
        this.loadTheme();
        this.loadBackgrounds();
        this.loadTimers();
        this.setupEventListeners();
        this.setupBackgroundRotation();
        this.startClock();
        this.renderRecentTimers();
        this.startTimerUpdates();
    }

    // 加载计时器数据
    loadTimers() {
        const saved = localStorage.getItem('timers');
        if (saved) {
            try {
                const timers = JSON.parse(saved);
                this.timers = timers.map(timer => ({
                    ...timer,
                    interval: null,
                    paused: false,
                    startTime: null,
                    elapsed: timer.elapsed || 0,
                    targetTime: timer.targetTime || null,
                    createdAt: timer.createdAt || Date.now()
                }));
                // 恢复运行中的计时器
                this.timers.forEach(timer => {
                    if (timer.targetTime) {
                        this.updateTargetTimeTimer(timer);
                    }
                });
            } catch (e) {
                console.error('加载计时器失败:', e);
                this.timers = [];
            }
        }
    }

    // 更新固定截止时间的计时器
    updateTargetTimeTimer(timer) {
        if (!timer.targetTime) return;
        
        const now = new Date();
        const [hours, minutes] = timer.targetTime.split(':').map(Number);
        const target = new Date();
        target.setHours(hours, minutes, 0, 0);
        
        // 如果目标时间已过，设置为明天的目标时间
        if (target <= now) {
            target.setDate(target.getDate() + 1);
        }
        
        const diff = Math.floor((target - now) / 1000);
        timer.elapsed = Math.max(0, diff);
        timer.duration = timer.elapsed;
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

    // 加载主题
    loadTheme() {
        document.documentElement.setAttribute('data-theme', this.theme);
        const themeIcon = document.querySelector('#themeToggle svg');
        if (themeIcon && this.theme === 'light') {
            themeIcon.style.transform = 'rotate(180deg)';
        }
    }

    // 设置事件监听器
    setupEventListeners() {
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                this.toggleTheme();
            });
        }

        // 退出全屏功能通过ESC键实现

        // 时钟全屏按钮
        const clockFullscreen = document.getElementById('clockFullscreen');
        if (clockFullscreen) {
            clockFullscreen.addEventListener('click', () => {
                this.enterClockFullscreen();
            });
        }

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

    // 启动时钟
    startClock() {
        this.updateClock();
        this.clockInterval = setInterval(() => {
            this.updateClock();
        }, 1000);
    }

    // 更新时钟显示
    updateClock() {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        
        const hoursEl = document.getElementById('timeHours');
        const minutesEl = document.getElementById('timeMinutes');
        const secondsEl = document.getElementById('timeSeconds');
        const dateEl = document.getElementById('clockDate');
        
        // 更新小时（只在变化时触发动画）
        if (hoursEl && hoursEl.textContent !== hours) {
            hoursEl.classList.remove('time-update');
            void hoursEl.offsetWidth; // 强制重排
            hoursEl.textContent = hours;
            hoursEl.classList.add('time-update');
            setTimeout(() => hoursEl.classList.remove('time-update'), 800);
        }
        
        // 更新分钟（只在变化时触发动画）
        if (minutesEl && minutesEl.textContent !== minutes) {
            minutesEl.classList.remove('time-update');
            void minutesEl.offsetWidth; // 强制重排
            minutesEl.textContent = minutes;
            minutesEl.classList.add('time-update');
            setTimeout(() => minutesEl.classList.remove('time-update'), 800);
        }
        
        // 更新秒数（每秒都有动画效果）
        if (secondsEl) {
            const oldSeconds = secondsEl.textContent;
            
            // 如果秒数变化，触发动画
            if (oldSeconds !== seconds) {
                secondsEl.classList.remove('time-update');
                void secondsEl.offsetWidth; // 强制重排以触发动画
                secondsEl.textContent = seconds;
                secondsEl.classList.add('time-update');
                setTimeout(() => secondsEl.classList.remove('time-update'), 800);
            }
        }
        
        // 更新日期
        if (dateEl) {
            const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
            const dateStr = `${now.getFullYear()}年${String(now.getMonth() + 1).padStart(2, '0')}月${String(now.getDate()).padStart(2, '0')}日 ${weekdays[now.getDay()]}`;
            if (dateEl.textContent !== dateStr) {
                dateEl.textContent = dateStr;
            }
        }
    }

    // 启动计时器更新
    startTimerUpdates() {
        // 首次渲染
        this.renderRecentTimers();
        
        // 定时更新显示（不重新创建DOM，每秒更新一次以减少闪烁）
        setInterval(() => {
            this.updateTimers();
            this.updateRecentTimerDisplays();
        }, 1000);
    }

    // 更新计时器
    updateTimers() {
        this.timers.forEach(timer => {
            if (timer.targetTime) {
                // 固定截止时间的计时器，始终更新
                const now = new Date();
                const [hours, minutes] = timer.targetTime.split(':').map(Number);
                const target = new Date();
                target.setHours(hours, minutes, 0, 0);
                
                // 如果目标时间已过，设置为明天的目标时间
                if (target <= now) {
                    target.setDate(target.getDate() + 1);
                }
                
                const diff = Math.floor((target - now) / 1000);
                timer.elapsed = Math.max(0, diff);
                timer.duration = timer.elapsed;
                
                // 如果倒计时完成，触发完成事件
                if (timer.elapsed <= 0) {
                    this.completeTimer(timer);
                }
            } else if (timer.running && timer.startTime) {
                // 普通计时器
                if (timer.type === 'countdown') {
                    const elapsed = Math.floor((Date.now() - timer.startTime) / 1000);
                    timer.elapsed = Math.max(0, timer.duration - elapsed);
                    if (timer.elapsed <= 0) {
                        timer.elapsed = 0;
                        this.completeTimer(timer);
                    }
                } else {
                    timer.elapsed = Math.floor((Date.now() - timer.startTime) / 1000);
                }
            }
        });
    }

    // 完成计时器
    completeTimer(timer) {
        if (timer.targetTime) {
            // 固定截止时间的计时器，自动重置为明天的目标时间
            this.updateTargetTimeTimer(timer);
            // 发送通知
            this.sendNotification(`${timer.name} 倒计时完成！`);
        } else {
            timer.running = false;
        }
    }
    
    // 发送通知
    sendNotification(message) {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('计时器提醒', {
                body: message,
                icon: '/favicon.ico',
                badge: '/favicon.ico'
            });
        }
    }

    // 渲染最近5个计时器（6宫格布局）
    renderRecentTimers() {
        const container = document.getElementById('timer-grid');
        if (!container) return;
        
        // 获取最近添加的5个计时器
        const recentTimers = [...this.timers]
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
            .slice(0, 5);
        
        // 保存当前显示的计时器ID
        const currentIds = Array.from(container.children)
            .map(child => child.id)
            .filter(id => id && id.startsWith('recent-timer-'));
        
        const newIds = recentTimers.map(timer => `recent-timer-${timer.id}`);
        
        // 只有当列表发生变化时才重新渲染
        const idsChanged = currentIds.length !== newIds.length ||
            currentIds.some((id, index) => id !== newIds[index]);
        
        if (idsChanged) {
            // 保留第一个卡片（当前时间），只更新计时器部分
            const currentTimeCard = container.querySelector('[data-type="current-time"]');
            
            // 清空容器，但保留当前时间卡片
            while (container.firstChild) {
                if (container.firstChild === currentTimeCard) {
                    container.firstChild = currentTimeCard.nextSibling;
                } else {
                    container.removeChild(container.firstChild);
                }
            }
            
            // 重新添加当前时间卡片
            if (currentTimeCard) {
                container.appendChild(currentTimeCard);
            }
            
            // 渲染计时器
            recentTimers.forEach(timer => {
                const card = this.createTimerCard(timer);
                container.appendChild(card);
            });18
        } else {
            // 只更新显示内容
            this.updateRecentTimerDisplays();
        }
    }

    // 更新最近计时器显示（不重新创建DOM）
    updateRecentTimerDisplays() {
        const container = document.getElementById('timer-grid');
        if (!container) return;
        
        // 获取最近添加的5个计时器
        const recentTimers = [...this.timers]
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
            .slice(0, 5);
        
        recentTimers.forEach((timer) => {
            // 通过ID查找卡片
            const card = document.getElementById(`recent-timer-${timer.id}`);
            if (!card || !container.contains(card)) {
                // 如果卡片不存在或不在容器中，重新渲染
                this.renderRecentTimers();
                return;
            }
            
            // 更新时间显示（只在内容变化时更新）
            const display = card.querySelector('.timer-display');
            if (display) {
                const newTime = this.formatTime(timer.elapsed, timer.type);
                if (display.textContent !== newTime) {
                    display.textContent = newTime;
                }
            }
            
            // 更新运行状态
            const isRunning = timer.targetTime || timer.running;
            if (isRunning && !card.classList.contains('running')) {
                card.classList.add('running');
            } else if (!isRunning && card.classList.contains('running')) {
                card.classList.remove('running');
            }
            
            // 更新按钮状态（只在状态变化时更新）
            const playPauseBtn = card.querySelector('.btn-primary');
            if (playPauseBtn && !timer.targetTime) {
                const newText = timer.running ? '暂停' : '开始';
                if (playPauseBtn.textContent !== newText) {
                    playPauseBtn.textContent = newText;
                }
            }
        });
    }

    // 创建计时器卡片（6宫格布局）
    createTimerCard(timer) {
        const card = document.createElement('div');
        card.id = `recent-timer-${timer.id}`;
        // 固定截止时间的计时器始终显示为运行状态
        const isRunning = timer.targetTime || timer.running;
        card.className = `timer-card ${isRunning ? 'running' : ''}`;
        
        const header = document.createElement('div');
        header.className = 'timer-header';
        
        const name = document.createElement('h3');
        name.className = 'timer-name';
        name.textContent = timer.name;
        
        const type = document.createElement('div');
        type.className = 'timer-type';
        if (timer.targetTime) {
            type.textContent = `每日 ${timer.targetTime}`;
        } else {
            type.textContent = timer.type === 'countdown' ? '倒计时' : '正计时';
        }
        
        const display = document.createElement('div');
        display.className = 'timer-display';
        display.textContent = this.formatTime(timer.elapsed, timer.type);
        
        const controls = document.createElement('div');
        controls.className = 'timer-controls';
        
        header.appendChild(name);
        header.appendChild(type);
        
        card.appendChild(header);
        
        // 固定截止时间的计时器不显示开始/暂停按钮
        if (!timer.targetTime) {
            const playPauseBtn = document.createElement('button');
            playPauseBtn.className = 'btn btn-primary btn-small';
            playPauseBtn.textContent = timer.running ? '暂停' : '开始';
            playPauseBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleTimer(timer.id);
            });
            controls.appendChild(playPauseBtn);
        }
        
        const fullscreenBtn = document.createElement('button');
        fullscreenBtn.className = 'btn btn-fullscreen btn-small';
        fullscreenBtn.title = '全屏';
        const fullscreenIcon = this.createSVGIcon([
            { tag: 'path', attrs: { d: 'M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3' } }
        ]);
        fullscreenBtn.appendChild(fullscreenIcon);
        fullscreenBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.enterFullscreen(timer.id);
        });
        
        controls.appendChild(fullscreenBtn);
        
        card.appendChild(name);
        card.appendChild(type);
        card.appendChild(display);
        card.appendChild(controls);
        
        // 点击卡片进入全屏（除了控制按钮外）
        card.addEventListener('click', (e) => {
            // 只有当点击的不是按钮时才进入全屏
            if (!e.target.closest('button')) {
                this.enterFullscreen(timer.id);
            }
        });
        
        return card;
    }

    // 切换计时器
    toggleTimer(id) {
        const timer = this.timers.find(t => t.id === id);
        if (!timer) return;
        
        if (timer.targetTime) {
            // 固定截止时间的计时器不需要手动启动/暂停
            return;
        }
        
        if (timer.running) {
            timer.running = false;
            if (timer.interval) {
                clearInterval(timer.interval);
            }
        } else {
            timer.running = true;
            timer.startTime = Date.now() - (timer.type === 'countdown' 
                ? (timer.duration - timer.elapsed) * 1000
                : timer.elapsed * 1000);
        }
        
        this.saveTimers();
        this.updateRecentTimerDisplays();
    }

    // 格式化时间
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

    // 全屏显示
    enterFullscreen(id) {
        const timer = this.timers.find(t => t.id === id);
        if (!timer) return;
        
        const overlay = document.getElementById('fullscreenOverlay');
        const nameEl = document.getElementById('fullscreenName');
        const timeEl = document.getElementById('fullscreenTime');
        const playPauseBtn = document.getElementById('fullscreenPlayPause');
        const resetBtn = document.getElementById('fullscreenReset');
        const bgElement = document.querySelector('.background-image');
        
        if (!overlay || !nameEl || !timeEl) return;
        
        overlay.classList.add('active');
        
        // 确保背景图片在全屏模式下激活
        if (bgElement && this.backgroundImages.length > 0) {
            bgElement.classList.add('active');
        }
        nameEl.textContent = timer.name;
        timeEl.textContent = this.formatTime(timer.elapsed, timer.type);
        
        if (playPauseBtn) {
            playPauseBtn.textContent = timer.running ? '暂停' : '开始';
            playPauseBtn.style.display = timer.targetTime ? 'none' : 'inline-flex';
        }
        
        if (resetBtn) {
            resetBtn.textContent = '重置';
            resetBtn.style.display = timer.targetTime ? 'none' : 'inline-flex';
        }
        
        // 清除旧的更新间隔
        if (overlay.dataset.updateInterval) {
            clearInterval(overlay.dataset.updateInterval);
        }
        
        // 全屏模式下的时间更新
        const updateInterval = setInterval(() => {
            const currentTimer = this.timers.find(t => t.id === id);
            if (currentTimer) {
                timeEl.textContent = this.formatTime(currentTimer.elapsed, currentTimer.type);
                if (playPauseBtn && !currentTimer.targetTime) {
                    playPauseBtn.textContent = currentTimer.running ? '暂停' : '开始';
                }
            } else {
                this.exitFullscreen();
            }
        }, 100);
        
        overlay.dataset.updateInterval = updateInterval;
        overlay.dataset.timerId = id;
        
        // 请求浏览器全屏
        if (overlay.requestFullscreen) {
            overlay.requestFullscreen().catch(err => {
                console.log('无法进入全屏模式:', err);
            });
        }
    }

    // 退出全屏
    // 时钟全屏显示
    enterClockFullscreen() {
        const overlay = document.getElementById('fullscreenOverlay');
        const nameEl = document.getElementById('fullscreenName');
        const timeEl = document.getElementById('fullscreenTime');
        const playPauseBtn = document.getElementById('fullscreenPlayPause');
        const resetBtn = document.getElementById('fullscreenReset');
        const bgElement = document.querySelector('.background-image');
        
        if (!overlay || !nameEl || !timeEl) return;
        
        // 隐藏控制按钮
        if (playPauseBtn) {
            playPauseBtn.style.display = 'none';
        }
        if (resetBtn) {
            resetBtn.style.display = 'none';
        }
        
        overlay.classList.add('active');
        
        // 确保背景图片在全屏模式下激活
        if (bgElement && this.backgroundImages.length > 0) {
            bgElement.classList.add('active');
        }
        nameEl.textContent = '当前时间';
        
        // 获取当前时间并格式化
        const updateTime = () => {
            const now = new Date();
            const hours = now.getHours().toString().padStart(2, '0');
            const minutes = now.getMinutes().toString().padStart(2, '0');
            const seconds = now.getSeconds().toString().padStart(2, '0');
            timeEl.textContent = `${hours}:${minutes}:${seconds}`;
        };
        
        updateTime();
        
        // 清除旧的更新间隔
        if (overlay.dataset.updateInterval) {
            clearInterval(overlay.dataset.updateInterval);
        }
        
        // 设置时间更新间隔
        const updateInterval = setInterval(updateTime, 1000);
        overlay.dataset.updateInterval = updateInterval;
        overlay.dataset.type = 'clock'; // 标记为时钟全屏
        
        // 请求浏览器全屏
        if (overlay.requestFullscreen) {
            overlay.requestFullscreen().catch(err => {
                console.log('无法进入全屏模式:', err);
            });
        }
    }

    exitFullscreen() {
        const overlay = document.getElementById('fullscreenOverlay');
        if (!overlay) return;
        
        overlay.classList.remove('active');
        
        if (overlay.dataset.updateInterval) {
            clearInterval(overlay.dataset.updateInterval);
            delete overlay.dataset.updateInterval;
        }
        
        // 清除全屏类型标记
        if (overlay.dataset.type) {
            delete overlay.dataset.type;
        }
        
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(err => {
                console.log('无法退出全屏模式:', err);
            });
        }
    }

    // 检查是否在全屏模式
    isFullscreen() {
        const overlay = document.getElementById('fullscreenOverlay');
        return overlay && overlay.classList.contains('active');
    }

    // 保存计时器
    saveTimers() {
        const toSave = this.timers.map(timer => ({
            id: timer.id,
            name: timer.name,
            type: timer.type,
            duration: timer.duration,
            elapsed: timer.elapsed,
            targetTime: timer.targetTime,
            createdAt: timer.createdAt,
            running: false,
            paused: false
        }));
        localStorage.setItem('timers', JSON.stringify(toSave));
    }

    // 切换主题
    toggleTheme() {
        this.theme = this.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', this.theme);
        localStorage.setItem('theme', this.theme);
        
        const themeIcon = document.querySelector('#themeToggle svg');
        if (themeIcon) {
            themeIcon.style.transform = this.theme === 'light' ? 'rotate(180deg)' : 'rotate(0deg)';
        }
    }

    // 更新背景图片
    updateBackground() {
        const bgElement = document.querySelector('.background-image');
        if (!bgElement) return;
        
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
        if (this.backgroundInterval) {
            clearInterval(this.backgroundInterval);
            this.backgroundInterval = null;
        }
        
        if (this.backgroundImages.length > 1) {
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
}

// 初始化应用
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new HomeApp();
    window.app = app;
});

