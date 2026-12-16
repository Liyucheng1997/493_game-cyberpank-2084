# 赛博朋克 2084 · 末班车

一百年前，真理部每天重印报纸。现在，电屏每天午夜重写记忆。你是校订员林岑。今晚要复核一趟空车，车里却有人叫出了你的小名。

**[在线游玩](https://liyucheng1997.github.io/493_game-cyberpank-2084/)** · [下载离线版](https://github.com/Liyucheng1997/493_game-cyberpank-2084/raw/refs/heads/main/release/赛博朋克2084.html)

[![赛博朋克 2084 游戏主菜单](preview/home.jpg)](https://liyucheng1997.github.io/493_game-cyberpank-2084/)

## 游玩

双击 [离线游戏](release/赛博朋克2084.html)，推荐 Windows 桌面版 Chrome 或 Edge，开启硬件加速，使用键盘和鼠标。可单独复制这一份 HTML，无需联网、开发环境或本地服务器。第一次点击后才启动声音。部分聊天窗口的 HTML 预览会禁用脚本，请从文件夹打开。

| 操作 | 按键 |
| --- | --- |
| 移动、加速 | WASD、Shift |
| 转向 | 鼠标或方向键。若浏览器释放了鼠标，点击场景重新捕获，也可按下左键拖动 |
| 交互、锁定回放 | E |
| 暂时干扰巡逻 | Q，持续 4 秒，从使用起第 11 秒恢复 |
| 调查记录 | J |
| 暂停、关闭面板 | Esc |
| 全屏 | F |

靠近黄色值班终端开始。小地图上方为北，白色箭头是你，红色圆圈是巡逻区域。接近光锥时留意暴露进度。触发记忆重置会回到南端，已保存的证据保留。任务没有现实时间倒计时。

解开终端后自动存档，也可暂停后选择保存并返回主菜单。结束后可以回到签字前。存档放在当前浏览器本地，切换文件路径、浏览器、使用隐私模式或清除站点数据可能使进度无法继续。开发入口和独立版的存档可能相互独立。

## 范围与制作

本作是原创单人第一人称短篇，包含一张实时 3D 屋顶地图、三项主线调查、一项可选回放与三种结局。远景城市和剧情特写使用静态美术。可行走区域限于校订站天台。广播为中文系统合成音，人物对话以字幕呈现。

- [美术提示词与路径](ART.md) 记录了内置图像工具生成的七份素材。
- [原创配乐](assets/last.mp3) 以 88 BPM 循环，生成代码见 tools/score.py。广播生成代码见 tools/speech.ps1，使用 Windows Kangkang 中文语音。两者需要 FFmpeg，配乐渲染另需 NumPy 与 SciPy。游戏运行无需这些工具。
- 主程序使用 Three.js、WebGL 2、Web Audio。第三方许可见 THREE-LICENSE.txt。

## 开发和测试

使用 Node.js 和 npm。在原目录执行 npm ci 安装依赖，npm run release 重新打包开发入口和独立版。修改美术和声音后也要重新打包。开发入口为 index.html。

- src/game.js 管理操作、界面、存档、巡逻、列车回放。
- src/world.js 包含几何体、灯光、雨水、反射着色器、辉光与碰撞。
- src/story.js 包含剧情、终端和结局。src/audio.js 处理混音与实时音效。
- npm test 使用 Chrome 和 Playwright 验证主流程、终端、结局与重生。通过预设存档切换测试位置。
- npm run route 从南端用键盘连续通关，测试中固定帧步长，不修改存档。
- node tools/test.mjs release/赛博朋克2084.html 验证独立版。

