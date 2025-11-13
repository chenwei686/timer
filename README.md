# 计时器应用

一个功能丰富、界面精美的静态计时器应用，支持多个计时器的创建和管理。
![img_1.png](img/设置页面.png)
![img.png](img/全屏展示.png)
## 功能特性

### 核心功能
- ✅ **多计时器管理** - 支持创建和管理多个计时器
- ✅ **倒计时/正计时/当前时间** - 支持倒计时、正计时和当前时间三种模式
- ✅ **本地存储** - 所有数据保存在浏览器本地存储中
- ✅ **全屏模式** - 支持全屏展示计时器
- ✅ **通知提醒** - 倒计时完成时发送浏览器通知
- ✅ **背景图片** - 支持自定义背景图片，多张图片自动轮换

### 视觉和交互
- ✅ **玻璃态设计** - 精美的毛玻璃效果
- ✅ **流畅动效** - 丰富的动画和过渡效果
- ✅ **渐变背景** - 自适应模糊渐变背景，随主题色变化
- ✅ **主题切换** - 支持暗色/亮色主题，自动检测系统主题
- ✅ **响应式设计** - 完美适配桌面、平板和移动设备

## 技术栈

- **HTML5** - 语义化标签和现代Web标准
- **CSS3** - 玻璃态效果、渐变、动画、响应式布局
- **Vanilla JavaScript** - 原生JavaScript，无框架依赖
- **LocalStorage** - 浏览器本地存储
- **Web Notifications API** - 浏览器通知
- **Fullscreen API** - 全屏显示

## 安装和部署

### 本地开发

1. 克隆或下载项目
2. 直接在浏览器中打开 `index.html` 文件

或者使用简单的HTTP服务器：

```bash
# 使用Python
python -m http.server 8000

# 使用Node.js
npx http-server -p 8000

# 使用PHP
php -S localhost:8000
```

### Nginx部署

1. 将项目文件复制到nginx的html目录：
```bash
cp -r * /usr/share/nginx/html/
```

2. 复制nginx配置文件：
```bash
cp nginx.conf /etc/nginx/conf.d/timer.conf
```

3. 测试并重载nginx配置：
```bash
nginx -t
nginx -s reload
```

4. 访问应用：
```
http://your-server-ip
```

### Docker部署

创建 `Dockerfile`：
```dockerfile
FROM nginx:alpine
COPY . /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

构建和运行：
```bash
docker build -t timer-app .
docker run -d -p 80:80 timer-app
```

## 使用方法

### 创建计时器

1. 在左侧表单中输入计时器名称
2. 选择计时器类型（倒计时/正计时）
3. 输入时长（秒）
4. 点击"创建计时器"按钮

### 管理计时器

- **开始/暂停** - 点击"开始"或"暂停"按钮控制计时器
- **重置** - 点击"重置"按钮将计时器恢复到初始状态
- **全屏** - 点击全屏图标进入全屏模式
- **删除** - 点击删除图标删除计时器

### 背景图片

1. 在"背景设置"区域选择图片文件（支持多选）
2. 上传的图片会自动保存并轮换显示
3. 点击"清除背景"可以删除所有背景图片

### 主题切换

点击右上角的主题切换按钮可以在暗色和亮色主题之间切换。应用会自动检测系统主题偏好。

### 通知提醒

首次使用时，浏览器会请求通知权限。允许后，计时器完成时会显示浏览器通知。

## 浏览器兼容性

- Chrome/Edge (最新版本)
- Firefox (最新版本)
- Safari (最新版本)
- 移动浏览器 (iOS Safari, Chrome Mobile)

## 数据存储

所有数据保存在浏览器的LocalStorage中：
- `timers` - 计时器数据
- `backgroundImages` - 背景图片数据（Base64编码）
- `theme` - 主题设置

数据完全存储在本地，不会上传到服务器。

## 注意事项

1. **通知权限** - 需要用户允许浏览器通知权限才能收到提醒
2. **全屏模式** - 某些浏览器可能需要用户交互才能进入全屏
3. **背景图片** - 背景图片以Base64格式存储在LocalStorage中，建议不要上传过大的图片
4. **浏览器兼容性** - 建议使用现代浏览器以获得最佳体验

## 开发说明

### 项目结构

```
timer/
├── index.html      # 主HTML文件
├── style.css       # 样式文件
├── script.js       # JavaScript逻辑
├── nginx.conf      # Nginx配置文件
└── README.md       # 项目文档
```

### 自定义样式

可以通过修改CSS变量来自定义主题色：

```css
:root {
    --primary-color: #6366f1;
    --secondary-color: #8b5cf6;
    --accent-color: #ec4899;
}
```

### 扩展功能

- 可以添加音效提醒
- 可以添加更多计时器预设
- 可以添加计时器分组功能
- 可以添加数据导出/导入功能

## 许可证

MIT License

## 作者

计时器应用

