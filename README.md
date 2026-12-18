<p align="center">
  <a href="https://xixuanchen.github.io/lulupig/">
    <img src="docs/cover.png" width="100%" alt="LULU JUMP · 点击和 LULU 猪一起开跑">
  </a>
</p>

<h1 align="center">LULU 猪跳跳</h1>

<p align="center">
  <a href="https://xixuanchen.github.io/lulupig/"><b>▶ 在线开玩</b></a>
  &nbsp; · &nbsp;
  <a href="index.html">离线版文件</a>
</p>

LULU 猪正在果园里向你招手。按下空格，带它跳过蛋糕、躲开飞碟，跑到 1000 分就能看见圣诞雪夜。

| 动作 | 电脑 | 手机或平板 |
| :--- | :--- | :--- |
| 开始 | <kbd>空格</kbd> 或点击画面 | 轻点屏幕 |
| 跳跃 | <kbd>空格</kbd> 或 <kbd>↑</kbd> | 轻点右半屏 |
| 趴低快跑 | 按住 <kbd>↓</kbd> | 按住左半屏 |
| 重新来过 | <kbd>空格</kbd> 或点击重试 | 轻点重试 |

<p align="center">
  <img src="docs/jump.png" width="32%" alt="跳过糖果镇的蛋糕">
  <img src="docs/cloud.png" width="32%" alt="云海中飞来一队飞碟">
  <img src="docs/snow.png" width="32%" alt="趴低躲过圣诞铃铛">
</p>

### 跑远一点

- **500 分**后会遇到飞行队列。等最后一个飞过去再松手，最长一队有三个。
- 过了 **500 分**，跑速提升得更快，障碍也越来越密。**1300 分**时达到最高速度，连续两组地面障碍之间只隔 **0.87～1.21 秒**。
- 每局到 **1000 分**必定第一次进入圣诞雪夜。每段雪夜持续约 **110 秒**。
- 离开雪夜后，每跑过 **3 张普通地图（600 分）**就抽一次，顺序不限。第一次抽签的概率是 **30%**，抽中后依次减半至 **15%、7.5%、3.75%**……没抽中则保持原概率。
- 最高分保存在当前浏览器里。手机横屏能看得更远。

开跑后会响起《直到大地变成一颗酸橙》。第一次进入雪夜时，Mariah Carey 的《All I Want for Christmas Is You》从开头的铃声响起。同一局里，两首歌都会从上次淡出的位置接着播放。重新开局时，概率和两首歌的进度一起重置。

### 离线游玩与开发

打开[离线版文件](index.html)，点击右上角的下载图标，用浏览器打开保存的文件即可。画面、脚本和两首音乐都在同一个 HTML 文件里。

开发时使用 Node.js 22 或更新版本，无需安装依赖。修改 `src/` 后，在项目根目录运行以下命令。

```sh
node build.cjs
node --test tests/*.test.cjs
```

构建会沿用仓库中 `index.html` 的内嵌录音，请保留这个文件。GitHub Pages 直接发布 `main` 分支根目录，更新时一并提交重新生成的 `index.html`。

本项目为非官方同人小游戏。LULU 猪形象及音乐的相关权利归各自权利人所有。
