// 设置页面逻辑
class SettingsApp {
    constructor() {
        this.timers = [];
        this.backgroundImages = [];
        this.currentBackgroundIndex = 0;
        this.backgroundInterval = null;
        this.notificationPermission = false;
        this.theme = localStorage.getItem('theme') || 'dark';
        this.sidebarCollapsed = false;
        
        this.setupSidebarToggle();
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
        this.startTimerUpdates();
    }

    // 启动计时器更新
    startTimerUpdates() {
        // 定时更新显示（不重新创建DOM，每秒更新一次以减少闪烁）
        setInterval(() => {
            this.updateTimers();
            this.updateTimerDisplays();
        }, 1000);
    }
    
    // 更新计时器显示（不重新创建DOM）
    updateTimerDisplays() {
        this.timers.forEach(timer => {
            const card = document.getElementById(`timer-${timer.id}`);
            if (!card) return;
            
            // 更新时间显示
            const display = card.querySelector('.timer-display');
            if (display) {
                const newTime = this.formatTime(timer.elapsed, timer.type);
                if (display.textContent !== newTime) {
                    display.textContent = newTime;
                }
            }
            
            // 更新运行状态
            const isRunning = timer.targetTime || timer.running;
            if (isRunning) {
                card.classList.add('running');
            } else {
                card.classList.remove('running');
            }
            
            // 更新按钮状态
            const playPauseBtn = card.querySelector('.btn-primary');
            if (playPauseBtn && !timer.targetTime) {
                const newText = timer.running ? '暂停' : '开始';
                if (playPauseBtn.textContent !== newText) {
                    playPauseBtn.textContent = newText;
                }
            }
        });
    }

    // 更新计时器
    updateTimers() {
        this.timers.forEach(timer => {
            if (timer.targetTime === 'current-time') {
                // 当前时间计时器不需要更新elapsed，因为显示的是当前时间
                return;
            } else if (timer.targetTime) {
                // 固定截止时间的计时器，始终更新
                this.updateTargetTimeTimer(timer);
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
        
        if (target <= now) {
            target.setDate(target.getDate() + 1);
        }
        
        const diff = Math.floor((target - now) / 1000);
        timer.elapsed = Math.max(0, diff);
        timer.duration = timer.elapsed;
    }

    // 保存计时器数据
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
        if (themeIcon && this.theme === 'light') {
            themeIcon.style.transform = 'rotate(180deg)';
        }
    }


    
    // 设置侧边栏收缩/展开功能
    setupSidebarToggle() {
        const sidebarToggle = document.getElementById('sidebarToggle');
        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', () => {
                this.toggleSidebar();
            });
        }
    }
    
    // 切换侧边栏收缩/展开状态
    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        const mainContent = document.querySelector('.main-content');
        const sidebarToggle = document.getElementById('sidebarToggle');
        
        if (!sidebar || !mainContent || !sidebarToggle) return;
        
        this.sidebarCollapsed = !this.sidebarCollapsed;
        
        if (this.sidebarCollapsed) {
            sidebar.classList.add('collapsed');
            mainContent.classList.add('sidebar-collapsed');
            sidebarToggle.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="21" y1="12" x2="3" y2="12"></line>
                <line x1="21" y1="6" x2="3" y2="6"></line>
                <line x1="21" y1="18" x2="3" y2="18"></line>
            </svg>`;
        } else {
            sidebar.classList.remove('collapsed');
            mainContent.classList.remove('sidebar-collapsed');
            sidebarToggle.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>`;
        }
    }

    // 设置事件监听器
    setupEventListeners() {
        // 创建计时器表单
        const timerForm = document.getElementById('timerForm');
        if (timerForm) {
            timerForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.createTimer();
            });
        }

        // 计时器类型切换
        const timerType = document.getElementById('timerType');
        if (timerType) {
            timerType.addEventListener('change', (e) => {
                this.handleTimerTypeChange(e.target.value);
            });
        }

        // 主题切换
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                this.toggleTheme();
            });
        }

        // 背景图片上传
        const backgroundUpload = document.getElementById('backgroundUpload');
        if (backgroundUpload) {
            backgroundUpload.addEventListener('change', (e) => {
                this.handleBackgroundUpload(e.target.files);
            });
        }

        // 清除背景
        const clearBackgrounds = document.getElementById('clearBackgrounds');
        if (clearBackgrounds) {
            clearBackgrounds.addEventListener('click', () => {
                this.clearBackgrounds();
            });
        }

        // 退出全屏
        const exitFullscreen = document.getElementById('exitFullscreen');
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

    // 处理计时器类型变化
    handleTimerTypeChange(type) {
        const durationGroup = document.getElementById('durationGroup');
        const targetTimeGroup = document.getElementById('targetTimeGroup');
        
        if (type === 'countdown') {
            // 显示两个选项：时长或截止时间
            if (durationGroup) durationGroup.style.display = 'block';
            if (targetTimeGroup) targetTimeGroup.style.display = 'block';
        } else if (type === 'stopwatch') {
            // 正计时只显示时长
            if (durationGroup) durationGroup.style.display = 'block';
            if (targetTimeGroup) targetTimeGroup.style.display = 'none';
        } else if (type === 'current-time') {
            // 当前时间不需要设置时长或截止时间
            if (durationGroup) durationGroup.style.display = 'none';
            if (targetTimeGroup) targetTimeGroup.style.display = 'none';
        }
    }

    // 创建新计时器
    createTimer() {
        const name = document.getElementById('timerName').value.trim();
        const type = document.getElementById('timerType').value;
        const duration = parseInt(document.getElementById('timerDuration').value) || 60;
        const targetTime = document.getElementById('targetTime').value;

        if (!name) {
            this.showNotification('请输入计时器名称', 'warning');
            return;
        }

        let elapsed = 0;
        let finalTargetTime = null;

        if (type === 'countdown' && targetTime) {
            // 使用固定截止时间
            finalTargetTime = targetTime;
            const now = new Date();
            const [hours, minutes] = targetTime.split(':').map(Number);
            const target = new Date();
            target.setHours(hours, minutes, 0, 0);
            
            // 如果目标时间已过，设置为明天的目标时间
            if (target <= now) {
                target.setDate(target.getDate() + 1);
            }
            
            elapsed = Math.floor((target - now) / 1000);
        } else if (type === 'countdown') {
            // 使用时长
            elapsed = duration;
        } else if (type === 'stopwatch') {
            // 正计时
            elapsed = 0;
        } else if (type === 'current-time') {
            // 当前时间计时器
            elapsed = 0;
            // 对于当前时间计时器，我们设置一个特殊标志
            finalTargetTime = 'current-time';
        }

        const timer = {
            id: Date.now().toString(),
            name: name,
            type: type,
            duration: duration,
            elapsed: elapsed,
            targetTime: finalTargetTime,
            running: type === 'current-time' ? true : false, // 当前时间计时器始终运行
            paused: false,
            interval: null,
            startTime: null,
            createdAt: Date.now()
        };

        this.timers.push(timer);
        this.saveTimers();
        this.renderTimers();
        
        // 重置表单
        if (document.getElementById('timerForm')) {
            document.getElementById('timerForm').reset();
            document.getElementById('timerDuration').value = 60;
            document.getElementById('targetTime').value = '';
            this.handleTimerTypeChange('countdown');
        }
        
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

        if (timer.targetTime || timer.type === 'current-time') {
            // 固定截止时间的计时器和当前时间计时器不需要手动启动/暂停
            return;
        }

        if (timer.running) {
            this.pauseTimer(timer);
        } else {
            this.startTimer(timer);
        }
        this.saveTimers();
        this.updateTimerDisplays();
    }

    // 启动计时器
    startTimer(timer) {
        if (timer.interval) {
            clearInterval(timer.interval);
        }

        timer.running = true;
        timer.paused = false;
        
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

        if (timer.targetTime) {
            // 固定截止时间的计时器，重新计算时间
            this.updateTargetTimeTimer(timer);
            this.saveTimers();
            this.updateTimerDisplays();
            return;
        }

        if (timer.interval) {
            clearInterval(timer.interval);
        }
        timer.running = false;
        timer.paused = false;
        timer.elapsed = timer.type === 'countdown' ? timer.duration : 0;
        timer.startTime = null;
        
        this.saveTimers();
        this.updateTimerDisplays();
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
        this.updateTimerDisplays();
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
                if (currentTimer.targetTime) {
                    this.updateTargetTimeTimer(currentTimer);
                }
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

        // 绑定事件处理
        if (playPauseBtn && !timer.targetTime) {
            playPauseBtn.onclick = () => {
                this.toggleTimer(id);
            };
        }
        
        if (resetBtn) {
            resetBtn.onclick = () => {
                this.resetTimer(id);
            };
        }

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
        if (!overlay) return;
        
        overlay.classList.remove('active');
        
        if (overlay.dataset.updateInterval) {
            clearInterval(overlay.dataset.updateInterval);
            delete overlay.dataset.updateInterval;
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

    // 渲染所有计时器
    renderTimers() {
        const container = document.getElementById('timerList');
        if (!container) return;
        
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
        if (!container) return;
        
        let card = document.getElementById(`timer-${timer.id}`);
        
        // 如果卡片不存在，创建新卡片
        if (!card) {
            card = document.createElement('div');
            card.className = 'timer-card';
            card.id = `timer-${timer.id}`;
            container.appendChild(card);
            
            // 创建卡片内容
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
            
            const type = document.createElement('div');
            type.className = 'timer-type';
            if (timer.targetTime === 'current-time') {
                type.textContent = '当前时间';
            } else if (timer.targetTime) {
                type.textContent = `每日 ${timer.targetTime}`;
            } else {
                type.textContent = timer.type === 'countdown' ? '倒计时' : '正计时';
            }
            
            const display = document.createElement('div');
            display.className = 'timer-display';
            display.textContent = this.formatTime(timer.elapsed, timer.type);
            
            const controls = document.createElement('div');
            controls.className = 'timer-controls';
            
            // 只为非当前时间计时器和非固定截止时间计时器添加控制按钮
            if (timer.type !== 'current-time' && !timer.targetTime) {
                const playPauseBtn = document.createElement('button');
                playPauseBtn.className = 'btn btn-primary';
                playPauseBtn.textContent = timer.running ? '暂停' : '开始';
                playPauseBtn.addEventListener('click', () => this.toggleTimer(timer.id));
                controls.appendChild(playPauseBtn);
                
                const resetBtn = document.createElement('button');
                resetBtn.className = 'btn btn-secondary';
                resetBtn.textContent = '重置';
                resetBtn.addEventListener('click', () => this.resetTimer(timer.id));
                controls.appendChild(resetBtn);
            }
            
            const fullscreenBtn = document.createElement('button');
            fullscreenBtn.className = 'btn btn-fullscreen';
            fullscreenBtn.title = '全屏';
            const fullscreenIcon = this.createSVGIcon([
                { tag: 'path', attrs: { d: 'M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3' } }
            ]);
            fullscreenBtn.appendChild(fullscreenIcon);
            fullscreenBtn.addEventListener('click', () => this.enterFullscreen(timer.id));
            controls.appendChild(fullscreenBtn);
            
            card.appendChild(header);
            card.appendChild(type);
            card.appendChild(display);
            card.appendChild(controls);
        }
        
        // 更新运行状态
        const isRunning = timer.targetTime === 'current-time' || timer.targetTime || timer.running;
        if (isRunning) {
            card.classList.add('running');
        } else {
            card.classList.remove('running');
        }
        
        // 更新显示内容
        const display = card.querySelector('.timer-display');
        if (display) {
            display.textContent = this.formatTime(timer.elapsed, timer.type);
        }
        
        // 更新类型显示
        const type = card.querySelector('.timer-type');
        if (type) {
            let newTypeText;
            if (timer.targetTime === 'current-time') {
                newTypeText = '当前时间';
            } else if (timer.targetTime) {
                newTypeText = `每日 ${timer.targetTime}`;
            } else {
                newTypeText = timer.type === 'countdown' ? '倒计时' : '正计时';
            }
            
            if (type.textContent !== newTypeText) {
                type.textContent = newTypeText;
            }
        }
        
        // 更新按钮状态
        const playPauseBtn = card.querySelector('.btn-primary');
        if (playPauseBtn && timer.type !== 'current-time' && !timer.targetTime) {
            const newText = timer.running ? '暂停' : '开始';
            if (playPauseBtn.textContent !== newText) {
                playPauseBtn.textContent = newText;
            }
        }
    }

    // 获取计时器类型显示文本
    getTimerTypeText(timer) {
        if (timer.targetTime === 'current-time') {
            return '当前时间';
        } else if (timer.targetTime) {
            return `每日 ${timer.targetTime}`;
        } else {
            return timer.type === 'countdown' ? '倒计时' : '正计时';
        }
    }

    // 格式化时间显示
    formatTime(seconds, type) {
        if (type === 'current-time') {
            // 当前时间计时器显示当前时间
            const now = new Date();
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const secs = String(now.getSeconds()).padStart(2, '0');
            return `${hours}:${minutes}:${secs}`;
        }
        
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
                    
                    if (this.backgroundImages.length === 1) {
                        this.updateBackground();
                    }
                    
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

// 初始化应用
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new SettingsApp();
    window.app = app;
    
    // 初始化表单显示
    const timerType = document.getElementById('timerType');
    if (timerType) {
        app.handleTimerTypeChange(timerType.value);
    }
});

