# 快速开始指南

## 本地开发

### 方法1: 直接打开
直接双击 `index.html` 文件在浏览器中打开。

### 方法2: 使用HTTP服务器

**Python 3:**
```bash
python -m http.server 8000
```

**Node.js:**
```bash
npx http-server -p 8000
```

**PHP:**
```bash
php -S localhost:8000
```

然后访问 `http://localhost:8000`

## Docker部署

### 构建镜像
```bash
docker build -t timer-app .
```

### 运行容器
```bash
docker run -d -p 80:80 --name timer timer-app
```

访问 `http://localhost`

## Nginx部署

### 1. 复制文件
```bash
sudo cp -r * /usr/share/nginx/html/
```

### 2. 复制配置文件
```bash
sudo cp nginx.conf /etc/nginx/conf.d/timer.conf
```

### 3. 测试配置
```bash
sudo nginx -t
```

### 4. 重载配置
```bash
sudo nginx -s reload
```

## 功能使用

### 创建计时器
1. 在左侧表单中输入计时器名称
2. 选择类型（倒计时/正计时）
3. 输入时长（秒）
4. 点击"创建计时器"

### 管理计时器
- **开始/暂停**: 点击"开始"或"暂停"按钮
- **重置**: 点击"重置"按钮
- **全屏**: 点击全屏图标
- **删除**: 点击删除图标

### 背景图片
1. 点击"选择文件"按钮
2. 选择一张或多张图片
3. 图片会自动上传并轮换显示
4. 点击"清除背景"删除所有背景

### 主题切换
点击右上角的主题图标切换暗色/亮色主题

### 通知提醒
首次使用时，浏览器会请求通知权限。允许后，计时器完成时会显示通知。

## 注意事项

1. **浏览器兼容性**: 建议使用Chrome、Firefox、Safari或Edge最新版本
2. **通知权限**: 需要用户允许浏览器通知权限
3. **全屏模式**: 某些浏览器可能需要用户交互才能进入全屏
4. **背景图片**: 图片以Base64格式存储在LocalStorage中，建议不要上传过大的图片（< 5MB）

## 故障排除

### 通知不工作
- 检查浏览器是否允许通知权限
- 查看浏览器控制台是否有错误

### 背景图片不显示
- 检查图片格式是否支持（JPG、PNG、GIF等）
- 检查图片大小是否过大
- 查看浏览器控制台是否有错误

### 数据丢失
- 数据存储在浏览器LocalStorage中
- 清除浏览器数据会删除所有计时器和设置
- 建议定期备份数据

## 技术支持

如有问题，请查看 `README.md` 文件或提交Issue。

