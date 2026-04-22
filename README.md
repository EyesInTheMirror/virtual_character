# 虚拟人物展示页

这是一个零依赖的静态网页项目，用来展示一个可通过键盘快捷键控制状态的虚拟人物。

## 功能

- 静止状态：人物保持微笑，并带有轻微呼吸、浮动和眨眼动画。
- 发言状态：人物嘴部持续模拟说话时的开合节奏。
- 键盘控制：支持快捷键切换状态与切换全屏。
- 全屏模式：隐藏界面提示，仅保留人物舞台和键盘控制。
- 简洁背景：使用柔和渐变、光晕和轻纹理营造简洁舞台感。

## 文件说明

- index.html：页面结构。
- styles.css：背景、人物造型和动画样式。
- main.js：键盘控制、状态管理和全屏逻辑。

## 运行方式

1. 直接用浏览器打开 index.html。
2. 或者在 VS Code 中安装 Live Server 后右键 index.html 选择 Open with Live Server。

## 快捷键

- 1：切换到静止状态。
- 2：切换到发言状态。
- Space：在静止和发言之间切换。
- F：切换全屏。
- Esc：退出全屏。

## 上传到 GitHub

先在 GitHub 网站新建一个空仓库，然后在当前项目目录打开 PowerShell，依次执行：

```powershell
cd "d:\Study\项目\virtual person"
git init
git add .
git commit -m "feat: create virtual person demo"
git branch -M main
git remote add origin https://github.com/你的用户名/你的仓库名.git
git push -u origin main
```

如果 GitHub 要求登录，常见方式有两种：

- HTTPS：输入 GitHub 用户名和个人访问令牌。
- SSH：先配置 SSH Key，再把远程地址换成 git@github.com:你的用户名/你的仓库名.git。

## 可继续扩展的方向

- 为人物增加更多情绪状态，比如开心、思考、惊讶。
- 接入麦克风音量，让嘴部动画跟随真实说话幅度。
- 替换为 SVG 或 Canvas 人物，以便做更精细的口型动画。