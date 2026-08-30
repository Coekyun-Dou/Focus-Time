<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&height=190&color=0:0A2540,50:0B5ED7,100:4DA3FF&text=Focus%20Times%20.%20专注时间&fontAlign=50&fontAlignY=38&fontSize=52&fontColor=ffffff&desc=培养专注习惯，高效时间管理&descAlign=50&descAlignY=58" alt="header" />
</div>

<p align="center">
    <img src="https://img.shields.io/badge/Browser-Edge_|_Chrome-0078D7?style=flat-square&logo=microsoft-edge&logoColor=white" alt="Email" />  
    <img src="https://img.shields.io/badge/Manifest-V3-blue?style=flat-square" alt="GitHub" />
    <img src="https://img.shields.io/badge/Language-TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="CSDN" />
  </a>
</p>



### 🖥️ 功能简介

这是一个专为提升专注力而设计的 **Edge 浏览器插件** —— 当你开启「学习锁定」模式后，只有你预设的白名单域名可以正常访问，其余网站统统被拦截，并重定向到本地的倒计时页面，直到锁定时间结束。让你的每一次浏览，都聚焦在真正重要的事情上。 🎯

------

#### ✨ 核心功能一览

- 🌐 **域名白名单管理**
  自由配置允许访问的网站域名，打造属于你的「专注网络白名单」。
- ⏳ **定时锁定 & 倒计时可见**
  锁定期间，页面会清晰展示剩余学习时间，让你对专注进度一目了然。
- 🚫 **非法网页智能拦截**
  自动识别并拦截白名单外的网页，拒绝分心干扰，将你温柔地拉回专注轨道。
- 🔐 **密码保护机制**
  编辑白名单或提前结束锁定时，需输入预设密码，防止临时“手滑”破功。
- ⚡ **严格模式**
  开启后，锁定期间任何修改设置的操作均需密码验证，为你的专注力加上“双重锁”。

<video src="https://github.com/Coekyun-Dou/Focus-Time/blob/main/readmesrc/8.mp4?raw=true"></video>

------

### 📁 目录结构

```
Focus Time/
├── 📄 manifest.json               # 插件清单文件
├── 📄 package.json                # 项目依赖配置
├── 📄 tsconfig.json               # TypeScript 编译配置
├── 🌐 _locales/                   # 中英文多语言支持
├── 📜 scripts/
│   └── copy-assets.js             # 构建后自动复制 HTML 到 dist
├── 🧩 src/                        # 源代码主目录
│   ├── types.ts                   # 公共类型定义 & 默认配置
│   ├── 📚 lib/                    # 核心工具库（storage / domain / crypto）
│   ├── 🔧 background/             # Service Worker、拦截规则、状态机、定时器
│   ├── 🖥️ popup/                  # 浏览器弹窗界面
│   ├── ⚙️ options/                # 设置页面
│   └── 🚫 blocked/                # 拦截后的倒计时页面
└── 📦 dist/                       # 构建输出目录（加载到 Edge 的最终文件）
```

------

### 🛠️ 开发与构建

> 确保已安装 **Node.js** 环境。

```bash
# 安装依赖
npm install
# 构建项目
npm run build
```

- 构建完成后，插件文件会生成在 `dist/` 目录中，直接加载到 Edge 浏览器即可使用。🚀

------

### 🧪 在 Edge 中加载（开发模式）

1、打开浏览器，进入 `edge://extensions`

![image-20260829144622947](https://github.com/Coekyun-Dou/Focus-Time/blob/main/readmesrc/1.png?raw=true)

2、在页面右下角，**打开「开发人员模式」** 开关

<img src="https://github.com/Coekyun-Dou/Focus-Time/blob/main/readmesrc/2.png?raw=true" alt="image-20260829144714553" style="zoom:80%;" />

3、点击 **「加载解压缩的扩展」**，选择本项目中的 `dist/` 文件夹

Step1：加载压缩的扩展![image-20260829144747294](https://github.com/Coekyun-Dou/Focus-Time/blob/main/readmesrc/3.png?raw=true)

Step2：选择 `dist/` 文件夹

<img src="https://github.com/Coekyun-Dou/Focus-Time/blob/main/readmesrc/4.png?raw=true" alt="image-20260829144714553" style="zoom:60%;" />

Step3：启动浏览器插件

![image-20260829145320577](https://github.com/Coekyun-Dou/Focus-Time/blob/main/readmesrc/5.png?raw=true)

4、加载成功后，点击工具栏上的插件图标 🧩，即可开始使用

<img src="https://github.com/Coekyun-Dou/Focus-Time/blob/main/readmesrc/6.png?raw=true" alt="image-20260829145447260" style="zoom:67%;" />

<img src="https://github.com/Coekyun-Dou/Focus-Time/blob/main/readmesrc/7.png?raw=true" alt="image-20260829145515392" style="zoom:80%;" />

------

### 🚀 使用流程

1. **配置白名单**
   打开插件的 **「Settings」** 页面，添加你信任的域名（例如 `zhihu.com`、`github.com`）。
2. **（可选）设置密码**
   为后续操作增加一道安全屏障，防止轻易中断专注。
3. **开始锁定**
   点击工具栏图标 ⏱️，输入你计划专注的学习时长（单位：分钟），然后点击 **Start** 按钮。
4. **自动拦截干扰**
   锁定期间，如果尝试访问非白名单网站，会被自动重定向到倒计时页面 ⏳，提醒你保持专注。
5. **结束锁定**
   - 学习时间结束后，锁定会自动解除 ✅
   - 如需提前结束，点击 **End session** 按钮；若已设置密码，则需验证通过后方可退出 🔐

------

This project follows the git-contributor [Felix](https://github.com/Coekyun-Dou),  updated at `Thu Aug 29 2026 14:55:51 GMT+0800`.

<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&height=105&section=footer&color=0:0A2540,50:0B5ED7,100:4DA3FF&text=Copyright%C2%A9%202026%20Felix%20Du&fontAlign=50&fontAlignY=85&fontSize=14&fontColor=d3d3d3" alt="footer" />
</div>
