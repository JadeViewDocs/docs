// 自定义 slot / 组件的多语言文案字典（dumi 内置外壳文案已自带中/英，这里只放「我们自己写的」文案）。
// 取词：useT() 读当前路由语言（useSiteStore(s => s.locale.id)），返回对应语言对象；未知语言回退中文。
// 约定：两套语言对象「结构必须一致」（同样的键），新增文案两边都要加。
// @ts-ignore 主题 store 深层路径无类型声明
import { useSiteStore } from 'dumi-theme-lobehub/dist/store/useSiteStore';

const zh = {
  // 右侧本页目录标题（lobehub 原版写死英文，这里按语言取词）
  tocTitle: '本页目录',
  // 顶部导航项（按 link 映射，见 JadeNavbar）
  nav: { docs: '文档', sdks: 'SDKs', products: '产品', showcase: '案例', blog: '博客', releases: '发行版本' },
  // 导航「文档」「SDKs」下拉
  navbar: {
    countSuffix: ' 篇', // {n} 篇
    sdk: {
      web: { title: 'Web SDK', desc: '前端 / JavaScript 集成' },
      rust: { title: 'Rust SDK', desc: '用 Rust 开发 Windows 桌面应用' },
      py: { title: 'Python SDK', desc: 'Python 桌面应用开发' },
      go: { title: 'Golang SDK', desc: 'Go 封装，纯 Go 零依赖构建' },
      ey: { title: '易语言 SDK', desc: '易语言模块封装' },
      vol: { title: '火山 SDK', desc: '火山窗口 SDK 适配' },
    },
    docsSections: {
      spec: { title: '文档指南', desc: '入门教程、核心设计原理与程序发行行为。' },
      v3api: { title: 'v3 API', desc: 'JadeView 3.0 独立 API 文档，与 v2 不兼容。' },
      api: { title: 'v2 API', desc: '窗口、WebView、IPC、原生 UI 等完整 C API 参考。' },
    },
    download: { title: 'SDK 下载中心', desc: '获取各端 SDK 安装包与历史版本' },
    products: {
      jadepack: { title: 'JadePack', desc: '官方图形化打包工具：JAPK 混淆 / 签名加密与安装包构建。' },
      jadeEc: { title: 'Jade EC 查看器', desc: '易语言 .ec 模块现代化查看器，三栏布局 + 多维度搜索。' },
      showcase: { title: '案例', desc: '用 JadeView 构建的真实应用与社区生态。' },
      cleanPro: { title: 'Clean Pro', desc: '分析磁盘空间、清理 Windows 系统垃圾、识别应用残留，并安全迁移文件夹。' },
    },
  },
  // 首页 HomeExtra
  home: {
    v3: {
      badge: '全新版本',
      title: 'JadeView 3.0',
      desc: '对象模型重新设计：窗口与页面各自独立，原生右键菜单、原生标题栏自定义、只读 JAPK 挂载，桌面应用开发更直接。',
      cta: '看看改了什么',
      // 中文首页 CTA 指向 3.0 介绍博客（英文站暂无该文，见下方 en 同名项）
      link: '/blog/next-3-0-intro',
      points: ['窗口与页面分离', '原生右键菜单', '原生标题栏自定义', '性能提升90%'],
    },
    features: [
      { image: '🦀', title: 'Rust 核心', desc: '核心库采用 Rust 编写，内存安全、线程安全，杜绝空指针与数据竞争；约 3MB 运行时，完整启动仅需约 16ms。', link: '/docs/spec/behavior' },
      { image: '🌐', title: '跨平台 · 系统 WebView', desc: '一套代码同时支持 Windows 与 Linux，复用系统自带 WebView（Windows 上的 WebView2、Linux 上的 WebKitGTK），享受与系统浏览器同级别的安全更新与兼容性。', link: '/docs/spec/compatibility' },
      { image: '🔗', title: 'C 语言 API', desc: '稳定的二进制接口（ABI），跨语言调用无性能损耗，接口向后兼容。', link: '/docs/api' },
      { image: '⚡', title: 'IPC 双向通信', desc: '前后端双向通信延迟低于 1ms、每秒 800+ 请求；jade.invoke / jade.on 高效互通。', link: '/docs/spec/ipc-communication' },
      { image: '🧩', title: 'MCP 协议支持', desc: '基于 Model Context Protocol 标准，支持 AI 模型直接调用 JadeView API，实现智能体驱动的桌面应用开发。', link: '/docs/spec/mcp' },
      { image: '🔒', title: '资源安全 · JAPK', desc: 'JAPK 资源包支持代码混淆、AES-256-GCM 加密与 Ed25519 签名，可内存载入、无需落地磁盘。', link: '/docs/api/japk' },
    ],
    bentoTitle: '快速上手',
    bentoSub: '用熟悉的 C 接口，几分钟跑起第一个 WebView 窗口。',
    bento: [
      { label: 'STEP 1', title: '初始化库', desc: '注册 app-ready 事件后初始化 DLL，完整流程仅需约 16ms。', code: 'JadeView_init(...)' },
      { label: 'STEP 2', title: '创建窗口', desc: '一行调用创建 WebView 窗口，支持自定义标题栏与无边框窗口。', code: 'create_webview_window(...)' },
      {
        label: 'STEP 3', title: 'IPC 通信',
        desc: '前后端双向 IPC，延迟低于 1ms，jade.invoke / jade.on 高效互通。',
        code: `const res = await jade.invoke('getData', {});
jade.on('backend-event', (data) => {});`,
      },
      {
        label: 'C EXAMPLE', title: 'Hello JadeView',
        code: `#include "jadeview.h"

int main() {
    jade_on("app-ready", app_ready_callback);
    JadeView_init(1, NULL, NULL, "我的应用",
                  "com.example.myapp", 0);
    run_message_loop();
    return 0;
}`,
      },
      { label: 'PERFORMANCE', title: '16ms', desc: '完整启动耗时（不含 HTML 加载）' },
      { label: 'LIGHTWEIGHT', title: '~3MB', desc: '运行时体积' },
    ],
    techTitle: '使用你喜欢的前端技术栈',
    techSub: '从 React、Vue 到原生 HTML，用任何熟悉的前端技术构建桌面应用。',
    devsTitle: '核心开发者',
    devsSub: '由 JadeView 开发委员会维护。',
    devs: [
      { name: 'Tuyang', avatar: '/avatar/B.jpg', url: 'https://github.com/tuyangJs', bio: 'JadeView 核心架构师，负责 Rust 核心库开发与 IPC 通信协议设计。' },
      { name: '洛洛', avatar: '/avatar/L.jpg', url: 'https://github.com/PatrickAlex2019', bio: '负责 UI 设计 ＆ Logo 设计。' },
      { name: '花生', avatar: '/avatar/D.jpg', url: 'https://github.com/245867', bio: '全能型开发者，负责 JadeView 项目的对外宣传与维护。' },
      { name: '落雪有声', avatar: '/avatar/C.jpg', url: 'https://github.com/luoxueyousheng', bio: '火山视窗 SDK 核心开发者，负责适配火山视窗 API。' },
      { name: '哪有不湿鞋', avatar: '/avatar/A.jpg', url: 'https://github.com/a657938016', bio: '易语言 SDK 核心开发者，负责适配易语言模块维护。' },
      { name: '青舟', avatar: '/avatar/Q.jpg', url: 'https://github.com/lazyso', bio: '全栈开发者，负责 Python SDK2 的开发及维护。' },
    ],
  },
  // 文档页面包屑行（DocBreadcrumb）
  doc: {
    editPage: '编辑此页',
    contributorsTip: (name: string, commits: number) => `${name} · ${commits} 次提交`,
  },
  // 发行版本页（ReleaseNotes builtin）
  releases: {
    title: '发行版本',
    subtitle: 'JadeView 各版本的更新内容、发布日期与下载入口。',
    justNow: '刚刚',
    minutesAgo: (minutes: number) => `${minutes} 分钟前`,
    halfHourAgo: '半个小时前',
    almostAnHourAgo: '快一个小时前',
    hoursAgo: (hours: number) => (hours === 1 ? '一个小时前' : `${hours} 个小时前`),
    yesterday: '昨天',
    dateLocale: 'zh-CN',
    loading: '加载中…',
    loadFailed: '加载失败 · ',
    retry: '重试',
    backToList: '返回列表',
    noDetail: '暂无详细说明',
    notFound: '未找到该版本',
    tabReleases: '发行版本',
    tabCalendar: '发行日历',
    tabAll: '所有发行',
    tabCompare: "版本对比",
    filterLabel: "发行类型",
    platforms: "发行平台",
    viewNotes: "发行说明",
    webSdkLatest: "最新发行",
    copyInstall: "复制安装命令",
    installCopied: "安装命令已复制",
    installCopyFailed: "无法复制，请手动选中命令。",
    recent: "近期发行",
    versionPolicy: "版本号说明",
    year: "年份",
    eventCount: (count: number) => count + " 个发行",
    empty: "暂无发行记录",
    offline: "暂时无法连接实时来源，当前显示站点保存的发行记录。",
    compareIntro: "选择两个版本，对照各自公开的发行说明、发布日期和版本类型。",
    baseVersion: "基准版本",
    targetVersion: "对照版本",
    swapVersions: "交换两个版本",
    compareEmpty: "至少需要两个发行版本才能对比。",
    latestStable: '最新稳定版',
    stable: '稳定版',
    prerelease: '预发布',
    filterAll: '全部',
    prev: '上一页',
    next: '下一页',
    pageInfo: (page: number, total: number, count: number) => `第 ${page} / ${total} 页 · 共 ${count} 个发行`,
    policy: [
      { t: '主版本号', d: '含破坏性更新和新特性，不在发布周期内' },
      { t: '次版本号', d: '每月发布带有新特性的向下兼容版本' },
      { t: '修订版本号', d: '日常 bugfix 与紧急修复，随时发布，不固定周期' },
    ],
    week: ['日', '一', '二', '三', '四', '五', '六'],
    months: ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'],
  },
  // SDK 下载页（SdkDownload builtin）
  sdkDownload: {
    title: 'SDK 下载中心',
    subtitle: '选择对应平台的 SDK 模块进行下载，每个 SDK 均包含完整的 API 封装与示例代码。',
    about: 'SDK 介绍',
    details: '详情',
    close: '关闭 SDK 详情',
    version: 'SDK 版本',
    loading: '正在获取 SDK',
    changelog: '更新日志',
    authorPrefix: '作者 ',
    compatPrefix: '兼容 JadeView ',
    fetching: '获取中',
    download: '下载',
    noFile: '暂无下载文件',
    empty: '暂无 SDK 信息，请稍后重试。',
  },
  // 页底（自定义 Footer slot）；备案号 / 服务商等法务文案保持中文。
  footer: {
    navigation: '页脚导航',
    language: '语言',
    hosting: { prefix: '由 ', suffix: ' 提供云计算服务' },
    tagline: '轻量、安全、易用的 WebView 窗口库。',
    rights: '保留所有权利',
    columns: [
      {
        title: 'SDK',
        items: [
          { title: 'Web SDK', url: '/sdks/web-sdk/quickstart', openExternal: false },
          { title: 'Rust SDK', url: '/sdks/rust-sdk', openExternal: false },
          { title: 'Python SDK', url: '/sdks/python-sdk', openExternal: false },
          { title: '易语言 SDK', url: '/sdks/easy-language-sdk', openExternal: false },
          { title: '火山 SDK', url: '/sdks/voldp-sdk', openExternal: false },
        ],
      },
      {
        title: '社区',
        items: [
          { title: '问题反馈中心', url: '/issues', openExternal: false },
          { title: 'QQ 群：703623743', url: 'https://qm.qq.com/q/MVsl5VWokC', openExternal: true },
          { title: 'QQ 频道', url: 'https://pd.qq.com/s/gvltzzwa1', openExternal: true },
          { title: '邮箱', url: 'mailto:ihanlong@qq.com', openExternal: false },
        ],
      },
      {
        title: '友情链接',
        items: [
          { title: '镜芯 API', url: 'https://api2.wer.plus/', openExternal: true },
          { title: '小维 API', url: 'https://openapi.52vmy.cn/', openExternal: true },
          { title: '科利特尔网', url: 'https://www.colithel.com/', openExternal: true },
        ],
      },
    ],
  },
  // 案例页（Showcase builtin）；案例为真实项目，名称保留、描述/徽标本地化。
  showcase: {
    title: '案例',
    subtitle: '从开源示例到桌面工具，看看开发者如何用 JadeView 构建应用。',
    appsTitle: '应用与工具',
    cta: '获取应用',
    cases: [
      {
        name: 'JadeView Playground',
        desc: '基于 React 前端与 Python 宿主的开源示例项目，演示窗口控制、前后端 IPC 和本地调试。',
        link: 'https://github.com/tuyangJs/jadeview-playground',
        badge: '开源示例',
        cta: '查看源码',
      },
      {
        name: 'Electron asar GUI 工具',
        desc: '一款简洁易用的 Electron asar 文件打包 / 解包工具，图形界面操作，开箱即用。',
        link: 'https://github.com/HyJunYaa/Electron-asar-Gui-Tool',
        image: '/showcase/electron-asar.jpg',
        badge: '社区生态',
      },
      {
        name: 'Jade EC 查看器',
        desc: '易语言 .ec 模块文件现代化查看器，支持浏览子程序、DLL 命令、类、自定义数据类型、全局变量与常量；三栏布局、亚克力背景、深浅主题与多维度搜索。',
        link: '/jade-ec',
        image: '/showcase/jade-ec.jpg',
        badge: '',
      },
    ],
  },
  jadepack: {
    hero: {
      eyebrow: '官方打包工具',
      logo: '/product/jadepack.svg',
      title: 'JadePack',
      tagline: '把前端资源一键构建为 JAPK 资源包（混淆 / 签名加密），或生成 Windows 安装包。无需命令行，桌面客户端可视化操作。',
      note: '按月付费 · Windows 10 / 11 · NSIS 安装包',
      actions: [
        { text: '下载 JadePack', link: 'https://store.jade.run/downloads/jadepack/latest', external: true, primary: true },
        { text: '查看接入文档', link: '/docs/api/jadepack' },
      ],
    },
    features: {
      title: '核心能力',
      sub: '从轻量混淆到签名加密，覆盖资源分发全链路。',
      items: [
        { icon: '🔒', title: '资源混淆', desc: '3 层可逆变换（XOR + 字节置换 + 位旋转），生成非明文混淆包，加载无需公钥，适合内部工具与原型分发。' },
        { icon: '🛡️', title: '签名加密', desc: 'Ed25519 签名 + AES-256-GCM 加密双重保护，验证来源与完整性、防篡改，面向生产与商业分发。' },
        { icon: '📦', title: '解包文件', desc: '可将 .node 原生模块等指定文件设为解包存储，不混淆 / 加密，便于从文件系统直接加载。' },
        { icon: '🏗️', title: '编译安装包', desc: '一键打包为 NSIS 安装包，内含主程序、资源与 WebView2 运行时；压缩级别、图标、语言、快捷方式可配。' },
      ],
    },
    integration: {
      title: '与 JadeView 集成',
      sub: 'JadePack 产出的 JAPK 包通过 JadeView API 加载。',
      items: [
        { code: 'set_protocol_service_path', title: '本地文件加载', desc: '注册本地 JAPK / 目录到自定义协议，拿到可直接打开的 URL', link: '/docs/api/japk' },
        { code: 'JadeView_load_from_bytes', title: '从内存加载', desc: '直接从内存字节加载；签名包加载前用 set_public_key 设公钥', link: '/docs/api/japk-load-memory' },
      ],
    },
    cta: {
      title: '开始打包你的应用',
      desc: '下载 JadePack，几步生成受保护的 JAPK 资源包与安装程序。',
      action: { text: '下载 JadePack', link: 'https://store.jade.run/downloads/jadepack/latest', external: true },
    },
  },
  jadeEc: {
    hero: {
      eyebrow: '易语言 · 模块查看器',
      logo: '/product/jade-ec.svg',
      title: 'Jade EC 查看器',
      tagline: '易语言 .ec 模块文件的现代化查看器：解析浏览子程序、DLL 命令、类、数据类型、全局变量与常量，三栏布局 + 多维度搜索，像读 IDE 一样读模块。',
      note: '基于 JadeView 构建 · 约 3MB 运行时 · 毫秒级启动',
      actions: [
        { text: '下载最新版', link: 'https://github.com/tuyangJs/Jade_ec/releases', external: true, primary: true },
        { text: 'GitHub 源码', link: 'https://github.com/tuyangJs/Jade_ec', external: true },
      ],
    },
    features: {
      title: '核心功能',
      sub: '解析、检索、跳转，一应俱全。',
      items: [
        { icon: '🗂️', title: '分类浏览', desc: '子程序、DLL 命令、类、自定义数据类型、全局变量、常量分区清晰，拖拽或双击 .ec 直接打开。' },
        { icon: '🔍', title: '多维度搜索', desc: '按名称 / 类型 / 备注 / 方法 / 参数检索，空格分词搜多个关键词，多种匹配模式。' },
        { icon: '⌨️', title: '命令面板', desc: 'Ctrl + P 跨所有分类模糊跳转任意符号，前缀 / 子串 / 子序列匹配，键盘上下选择。' },
        { icon: '💡', title: '参数提示 / 跳转', desc: '参数类、返回类悬浮即得 VSCode 式类型提示，自定义类一键跳转到详情。' },
        { icon: '🔗', title: '交叉引用', desc: '类与数据类型详情页列出所有被引用位置，配合类型跳转形成双向导航。' },
        { icon: '⭐', title: '收藏 / 记忆', desc: '☆ 收藏常用项、记录搜索历史与导航位置，按文件 MD5 独立存储。' },
      ],
    },
    shots: {
      title: '界面一览',
      sub: '现代化三栏布局，亚克力材质，深浅主题与可调侧边栏。',
      items: [
        { cap: '主界面 · 三栏布局', src: 'https://github.com/user-attachments/assets/364c856f-18ff-4d4c-8d8a-8ae4af2d1448' },
        { cap: '多维度搜索 · 多模式 / 空格分词', src: 'https://github.com/user-attachments/assets/f0b8c5b2-2c24-4b3b-8d81-7a928de6d7d3' },
        { cap: '背景材质与透明度', src: 'https://github.com/user-attachments/assets/f95f2a97-8c63-4fe7-b4a1-69e521e73ed9' },
        { cap: '深色 / 浅色主题', src: 'https://github.com/user-attachments/assets/4647f635-d403-489c-8d1d-11600879b97d' },
      ],
    },
    cta: {
      title: '用现代方式阅读 .ec 模块',
      desc: '下载 Jade EC 查看器，或在 GitHub 查看源码与更新日志。',
      action: { text: '下载最新版', link: 'https://github.com/tuyangJs/Jade_ec/releases', external: true },
    },
  },
  issuePortal: {
    eyebrow: 'JadeView · 问题反馈与 Issue 助手',
    title: '创建 Issue / 提交反馈',
    subtitle: '结构化收集环境与复现信息，自动生成规范 Markdown 并预填跳转 GitHub 提交，大幅缩短定位耗时。',
    formTitle: '填写反馈信息',
    previewTitle: 'Markdown 预览',
    required: '必填',
    defaultTitleHint: '简述问题或建议',
    copyMd: '复制正文',
    copyAll: '复制完整报告',
    copied: '已复制',
    copiedToast: '已复制结构化 Markdown 报告',
    copyFailedToast: '复制失败，请手动全选预览内容',
    submitGithub: '在 GitHub 提交 Issue（已预填）',
    qqGroup: 'QQ 群交流',
    fillRequiredTip: '填写「标题」与「详细描述」后即可一键生成带预填正文的 GitHub Issue。',
    repos: {
      jadeview: 'JadeView 动态库 (DLL / SO)',
      playground: 'Playground 跨语言示例',
      docs: 'jade.run 文档站',
    },
    kinds: {
      bug: { title: '问题反馈 (Bug)', desc: '运行时崩溃、窗口行为异常、IPC 或权限回调问题' },
      feature: { title: '功能建议 (Feature)', desc: '希望新增的原生 API、配置能力或交互体验优化' },
      release: { title: '发行版问题 (Release)', desc: '特定构建版本异常、下载包缺失或 ABI 兼容问题' },
      host: { title: '宿主语言适配 (Host PR)', desc: 'Go / Rust / C# 等多语言宿主接入 Playground 或文档' },
    },
    fields: {
      titleLabel: 'Issue 标题',
      titlePlaceholder: '例如：BarOverlay 模式下高 DPI 缩放时标题栏区域偏移',
      osLabel: '操作系统与架构',
      versionLabel: 'JadeView 动态库版本',
      versionPlaceholder: '从发行版本列表选择',
      versionLoading: '正在加载发行版本…',
      latestStable: '最新稳定版',
      prerelease: '预发布',
      sdkLabel: '语言绑定 / SDK',
      detailsLabelBug: '复现步骤与现象描述',
      detailsPlaceholderBug: '1. 创建窗口并设置的参数...\n2. 执行的操作...\n3. 观察到的异常行为...',
      detailsLabelFeature: '需求背景与详细说明',
      detailsPlaceholderFeature: '描述使用场景、目标编程语言，以及当前能力缺失点...',
      expectedLabelBug: '期望行为',
      expectedPlaceholderBug: '说明按文档预期应该出现什么结果',
      expectedLabelFeature: '期望方案 / 接口设计',
      expectedPlaceholderFeature: '例如希望增加的函数签名、回调字段或前端插槽',
      logsLabel: '错误日志 / 最小代码片段（可选）',
      logsPlaceholder: '粘贴终端输出、事件序列或最小复现代码...',
    },
    md: {
      envSection: '运行环境',
      targetRepo: '目标仓库',
      type: '反馈类型',
      os: '系统与架构',
      version: 'JadeView 版本',
      sdk: '使用 SDK / 语言',
      stepsSection: '复现步骤与现象',
      backgroundSection: '需求背景与说明',
      expectedSection: '期望行为',
      proposalSection: '期望方案',
      logsSection: '日志与代码片段',
      notProvided: '未填写',
      placeholderDetails: '（待补充详细描述）',
      footerNote: '由 jade.run/issues 反馈助手生成',
    },
    troubleshootTitle: '提交前快速排查',
    troubleshootLinks: [
      { label: '查看最新发行版本与更新日志', link: '/releases' },
      { label: '快速开始与动态库加载指南', link: '/docs/spec/quickstart' },
      { label: '核心行为与进程生命周期说明', link: '/docs/spec/behavior' },
    ],
  },
};

const en: typeof zh = {
  tocTitle: 'Table of Contents',
  nav: { docs: 'Docs', sdks: 'SDKs', products: 'Products', showcase: 'Showcase', blog: 'Blog', releases: 'Releases' },
  navbar: {
    countSuffix: ' docs', // {n} docs
    sdk: {
      web: { title: 'Web SDK', desc: 'Frontend / JavaScript integration' },
      rust: { title: 'Rust SDK', desc: 'Build Windows desktop apps in Rust' },
      py: { title: 'Python SDK', desc: 'Python desktop app development' },
      go: { title: 'Golang SDK', desc: 'Go wrapper, pure-Go zero-dependency build' },
      ey: { title: 'E-Language SDK', desc: 'E-Language (易语言) module wrapper' },
      vol: { title: 'VolDP SDK', desc: 'VolDP window SDK adaptation' },
    },
    docsSections: {
      spec: { title: 'Guide', desc: 'Getting-started tutorials, core design principles and release behavior.' },
      v3api: { title: 'v3 API', desc: 'Standalone JadeView 3.0 API reference; not compatible with v2.' },
      api: { title: 'v2 API', desc: 'Complete C API reference: windows, WebView, IPC, native UI and more.' },
    },
    download: { title: 'SDK Download Center', desc: 'Get SDK installers and past versions for every platform' },
    products: {
      jadepack: { title: 'JadePack', desc: 'Official GUI packaging tool: JAPK obfuscation / signing and installer builds.' },
      jadeEc: { title: 'Jade EC Viewer', desc: 'A modern viewer for E-Language .ec modules — three-column layout + search.' },
      showcase: { title: 'Showcase', desc: 'Real apps built with JadeView and the community ecosystem.' },
      cleanPro: { title: 'Clean Pro', desc: 'Analyze disk space, clean Windows system junk, identify app leftovers, and safely migrate folders.' },
    },
  },
  home: {
    v3: {
      badge: 'New major version',
      title: 'JadeView 3.0',
      desc: 'A redesigned object model: windows and pages are separate objects, with native context menus, native title bar styling and read-only JAPK mounts for more direct desktop development.',
      cta: 'Explore v3 docs',
      // 英文站还没有对应的介绍文章，先留在文档入口，避免 404
      link: '/docs/v3api',
      points: ['Separate window / page', 'Native context menu', 'Native title bar styling', '90% faster'],
    },
    features: [
      { image: '🦀', title: 'Rust Core', desc: 'The core library is written in Rust — memory-safe and thread-safe, eliminating null pointers and data races. ~3MB runtime, full startup in ~16ms.', link: '/docs/spec/behavior' },
      { image: '🌐', title: 'Cross-platform · System WebView', desc: 'One codebase for both Windows and Linux, reusing the system WebView (WebView2 on Windows, WebKitGTK on Linux) for browser-grade security updates and compatibility.', link: '/docs/spec/compatibility' },
      { image: '🔗', title: 'C API', desc: 'A stable binary interface (ABI) with zero-overhead cross-language calls and backward-compatible APIs.', link: '/docs/api' },
      { image: '⚡', title: 'Two-way IPC', desc: 'Two-way front-end/back-end communication with sub-1ms latency and 800+ requests per second via jade.invoke / jade.on.', link: '/docs/spec/ipc-communication' },
      { image: '🧩', title: 'MCP Protocol Support', desc: 'Based on the Model Context Protocol standard, enabling AI models to directly invoke JadeView APIs for intelligent agent-driven desktop application development.', link: '/docs/spec/mcp' },
      { image: '🔒', title: 'Asset Security · JAPK', desc: 'JAPK asset packages support code obfuscation, AES-256-GCM encryption and Ed25519 signing, and can be loaded in memory without touching disk.', link: '/docs/api/japk' },
    ],
    bentoTitle: 'Quick Start',
    bentoSub: 'Spin up your first WebView window in minutes using the familiar C API.',
    bento: [
      { label: 'STEP 1', title: 'Initialize', desc: 'Register the app-ready event then initialize the DLL — takes ~16ms in total.', code: 'JadeView_init(...)' },
      { label: 'STEP 2', title: 'Create a Window', desc: 'Create a WebView window in one call, with custom title bars and frameless windows.', code: 'create_webview_window(...)' },
      {
        label: 'STEP 3', title: 'IPC',
        desc: 'Two-way IPC with sub-1ms latency — communicate via jade.invoke / jade.on.',
        code: `const res = await jade.invoke('getData', {});
jade.on('backend-event', (data) => {});`,
      },
      {
        label: 'C EXAMPLE', title: 'Hello JadeView',
        code: `#include "jadeview.h"

int main() {
    jade_on("app-ready", app_ready_callback);
    JadeView_init(1, NULL, NULL, "My App",
                  "com.example.myapp", 0);
    run_message_loop();
    return 0;
}`,
      },
      { label: 'PERFORMANCE', title: '16ms', desc: 'Full startup time (excluding HTML loading)' },
      { label: 'LIGHTWEIGHT', title: '~3MB', desc: 'Runtime size' },
    ],
    techTitle: 'Use the Front-end Stack You Love',
    techSub: 'From React and Vue to plain HTML — build desktop apps with any front-end tech you know.',
    devsTitle: 'Core Developers',
    devsSub: 'Maintained by the JadeView development committee.',
    devs: [
      { name: 'Tuyang', avatar: '/avatar/B.jpg', url: 'https://github.com/tuyangJs', bio: 'Lead architect of JadeView, responsible for the Rust core library and IPC protocol design.' },
      { name: '洛洛', avatar: '/avatar/L.jpg', url: 'https://github.com/PatrickAlex2019', bio: 'In charge of UI and logo design.' },
      { name: '花生', avatar: '/avatar/D.jpg', url: 'https://github.com/245867', bio: 'All-round developer, handling JadeView’s outreach and maintenance.' },
      { name: '落雪有声', avatar: '/avatar/C.jpg', url: 'https://github.com/luoxueyousheng', bio: 'Core developer of the VolDP SDK, adapting the VolDP API.' },
      { name: '哪有不湿鞋', avatar: '/avatar/A.jpg', url: 'https://github.com/a657938016', bio: 'Core developer of the E-Language SDK, maintaining the E-Language module.' },
      { name: '青舟', avatar: '/avatar/Q.jpg', url: 'https://github.com/lazyso', bio: 'Full-stack developer, building and maintaining Python SDK 2.' },
    ],
  },
  doc: {
    editPage: 'Edit this page',
    contributorsTip: (name: string, commits: number) =>
      `${name} · ${commits} commit${commits > 1 ? 's' : ''}`,
  },
  releases: {
    title: 'Releases',
    subtitle: 'Update notes, release dates and downloads for each version of JadeView.',
    justNow: 'Just now',
    minutesAgo: (minutes: number) => (minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`),
    halfHourAgo: 'Half an hour ago',
    almostAnHourAgo: 'Almost an hour ago',
    hoursAgo: (hours: number) => (hours === 1 ? '1 hour ago' : `${hours} hours ago`),
    yesterday: 'Yesterday',
    dateLocale: 'en-US',
    loading: 'Loading…',
    loadFailed: 'Failed to load · ',
    retry: 'Retry',
    backToList: 'Back to list',
    noDetail: 'No details available',
    notFound: 'Version not found',
    tabReleases: 'Releases',
    tabCalendar: 'Calendar',
    tabAll: 'All Releases',
    tabCompare: "Compare",
    filterLabel: "Release type",
    platforms: "Release platforms",
    viewNotes: "Release notes",
    webSdkLatest: "Latest release",
    copyInstall: "Copy install command",
    installCopied: "Install command copied",
    installCopyFailed: "Could not copy. Select the command to copy it manually.",
    recent: "Recent releases",
    versionPolicy: "Versioning policy",
    year: "Year",
    eventCount: (count: number) => count + (count === 1 ? " release" : " releases"),
    empty: "No releases to display",
    offline: "Live sources are unavailable. Showing the site's saved release records.",
    compareIntro: "Choose two versions to compare their published release notes, dates and release types.",
    baseVersion: "Base version",
    targetVersion: "Compare version",
    swapVersions: "Swap versions",
    compareEmpty: "At least two releases are needed to compare.",
    latestStable: 'Latest Stable',
    stable: 'Stable',
    prerelease: 'Prerelease',
    filterAll: 'All',
    prev: 'Previous',
    next: 'Next',
    pageInfo: (page: number, total: number, count: number) => `Page ${page} / ${total} · ${count} releases`,
    policy: [
      { t: 'Major', d: 'Breaking changes and new features; outside the regular release cadence.' },
      { t: 'Minor', d: 'Backward-compatible feature releases, shipped monthly.' },
      { t: 'Patch', d: 'Routine bugfixes and urgent fixes — shipped anytime, no fixed cadence.' },
    ],
    week: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  },
  sdkDownload: {
    title: 'SDK Download Center',
    subtitle: 'Pick the SDK module for your platform. Each SDK ships with complete API wrappers and example code.',
    about: 'About',
    details: 'Details',
    close: 'Close SDK details',
    version: 'SDK version',
    loading: 'Loading SDKs',
    changelog: 'Changelog',
    authorPrefix: 'By ',
    compatPrefix: 'Compatible with JadeView ',
    fetching: 'Fetching',
    download: 'Download',
    noFile: 'No download available',
    empty: 'No SDK information available. Please try again later.',
  },
  footer: {
    navigation: 'Footer navigation',
    language: 'Language',
    hosting: { prefix: 'Cloud services by ', suffix: '' },
    tagline: 'A lightweight, secure and easy-to-use WebView window library.',
    rights: 'All rights reserved',
    columns: [
      {
        title: 'SDK',
        items: [
          { title: 'Web SDK', url: '/sdks/web-sdk/quickstart', openExternal: false },
          { title: 'Rust SDK', url: '/sdks/rust-sdk', openExternal: false },
          { title: 'Python SDK', url: '/sdks/python-sdk', openExternal: false },
          { title: 'E-Language SDK', url: '/sdks/easy-language-sdk', openExternal: false },
          { title: 'VolDP SDK', url: '/sdks/voldp-sdk', openExternal: false },
        ],
      },
      {
        title: 'Community',
        items: [
          { title: 'Issues & Feedback', url: '/issues', openExternal: false },
          { title: 'QQ Group: 703623743', url: 'https://qm.qq.com/q/MVsl5VWokC', openExternal: true },
          { title: 'QQ Channel', url: 'https://pd.qq.com/s/gvltzzwa1', openExternal: true },
          { title: 'Email', url: 'mailto:ihanlong@qq.com', openExternal: false },
        ],
      },
      {
        title: 'Friends',
        items: [
          { title: 'JingXin API', url: 'https://api2.wer.plus/', openExternal: true },
          { title: 'XiaoWei API', url: 'https://openapi.52vmy.cn/', openExternal: true },
          { title: 'Colithel', url: 'https://www.colithel.com/', openExternal: true },
        ],
      },
    ],
  },
  showcase: {
    title: 'Showcase',
    subtitle: 'Explore open-source examples and desktop tools built with JadeView.',
    appsTitle: 'Apps and tools',
    cta: 'Get the app',
    cases: [
      {
        name: 'JadeView Playground',
        desc: 'An open-source example with a React frontend and a Python host, demonstrating window controls, IPC, and local debugging.',
        link: 'https://github.com/tuyangJs/jadeview-playground',
        badge: 'Open-source example',
        cta: 'View source',
      },
      {
        name: 'Electron asar GUI Tool',
        desc: 'A clean, easy-to-use tool for packing and unpacking Electron asar files — graphical and ready to use out of the box.',
        link: 'https://github.com/HyJunYaa/Electron-asar-Gui-Tool',
        image: '/showcase/electron-asar.jpg',
        badge: 'Community',
      },
      {
        name: 'Jade EC Viewer',
        desc: 'A modern viewer for E-Language .ec module files — browse subroutines, DLL commands, classes, custom data types, globals and constants; with a three-column layout, acrylic background, light/dark themes and multi-dimensional search.',
        link: '/en-US/jade-ec',
        image: '/showcase/jade-ec.jpg',
        badge: '',
      },
    ],
  },
  jadepack: {
    hero: {
      eyebrow: 'Official packaging tool',
      logo: '/product/jadepack.svg',
      title: 'JadePack',
      tagline: 'Turn your frontend assets into JAPK packages (obfuscated / signed & encrypted) or a Windows installer in one click — a visual desktop client, no command line.',
      note: 'Monthly subscription · Windows 10 / 11 · NSIS installer',
      actions: [
        { text: 'Download JadePack', link: 'https://store.jade.run/downloads/jadepack/latest', external: true, primary: true },
        { text: 'Integration docs', link: '/docs/api/jadepack' },
      ],
    },
    features: {
      title: 'Capabilities',
      sub: 'From lightweight obfuscation to signed encryption — the whole distribution chain.',
      items: [
        { icon: '🔒', title: 'Obfuscation', desc: 'A 3-layer reversible transform (XOR + byte permutation + bit rotation) produces a non-plaintext package; loads without a public key, ideal for internal tools and prototypes.' },
        { icon: '🛡️', title: 'Sign & encrypt', desc: 'Ed25519 signature + AES-256-GCM encryption verify origin and integrity and prevent tampering — for production and commercial distribution.' },
        { icon: '📦', title: 'Unpacked files', desc: 'Mark files such as .node native modules as unpacked — neither obfuscated nor encrypted — so they load straight from the filesystem.' },
        { icon: '🏗️', title: 'Build installer', desc: 'Package into an NSIS installer with the main program, assets and WebView2 runtime; configurable compression, icon, language and shortcuts.' },
      ],
    },
    integration: {
      title: 'Integrates with JadeView',
      sub: 'JAPK packages from JadePack load through the JadeView API.',
      items: [
        { code: 'set_protocol_service_path', title: 'Load from a local file', desc: 'Register a local JAPK / directory to the custom protocol and get a ready-to-open URL', link: '/docs/api/japk' },
        { code: 'JadeView_load_from_bytes', title: 'Load from memory', desc: 'Load straight from in-memory bytes; set a public key before loading signed packages', link: '/docs/api/japk-load-memory' },
      ],
    },
    cta: {
      title: 'Start packaging your app',
      desc: 'Download JadePack and produce protected JAPK packages and an installer in a few steps.',
      action: { text: 'Download JadePack', link: 'https://store.jade.run/downloads/jadepack/latest', external: true },
    },
  },
  jadeEc: {
    hero: {
      eyebrow: 'E-Language · Module viewer',
      logo: '/product/jade-ec.svg',
      title: 'Jade EC Viewer',
      tagline: 'A modern viewer for E-Language .ec module files: browse subroutines, DLL commands, classes, data types, globals and constants — a three-column layout with multi-dimensional search, so you read a module like in an IDE.',
      note: 'Built with JadeView · ~3 MB runtime · millisecond startup',
      actions: [
        { text: 'Download latest', link: 'https://github.com/tuyangJs/Jade_ec/releases', external: true, primary: true },
        { text: 'Source on GitHub', link: 'https://github.com/tuyangJs/Jade_ec', external: true },
      ],
    },
    features: {
      title: 'Core features',
      sub: 'Parse, search and jump — everything you need.',
      items: [
        { icon: '🗂️', title: 'Browse by category', desc: 'Subroutines, DLL commands, classes, custom data types, globals and constants, clearly sectioned; drag or double-click an .ec to open.' },
        { icon: '🔍', title: 'Multi-dimensional search', desc: 'Search by name / type / remark / method / parameter, multi-keyword with spaces, multiple matching modes.' },
        { icon: '⌨️', title: 'Command palette', desc: 'Ctrl + P fuzzy-jumps to any symbol across all categories — prefix / substring / subsequence — with keyboard navigation.' },
        { icon: '💡', title: 'Hints & jumps', desc: 'Hover any parameter/return class for VSCode-style type hints; click a custom class to jump to its detail.' },
        { icon: '🔗', title: 'Cross-references', desc: 'Class and data-type pages list every place a type is referenced, pairing with type jumps for two-way navigation.' },
        { icon: '⭐', title: 'Favorites & memory', desc: 'Star (☆) frequent items and remember search history and navigation position, stored per file by MD5.' },
      ],
    },
    shots: {
      title: 'A look at the interface',
      sub: 'A modern three-column layout with acrylic material, light/dark themes and a resizable sidebar.',
      items: [
        { cap: 'Main interface · three-column layout', src: 'https://github.com/user-attachments/assets/364c856f-18ff-4d4c-8d8a-8ae4af2d1448' },
        { cap: 'Search · multiple modes / space keywords', src: 'https://github.com/user-attachments/assets/f0b8c5b2-2c24-4b3b-8d81-7a928de6d7d3' },
        { cap: 'Background material & opacity', src: 'https://github.com/user-attachments/assets/f95f2a97-8c63-4fe7-b4a1-69e521e73ed9' },
        { cap: 'Light / Dark theme', src: 'https://github.com/user-attachments/assets/4647f635-d403-489c-8d1d-11600879b97d' },
      ],
    },
    cta: {
      title: 'Read .ec modules the modern way',
      desc: 'Download Jade EC Viewer, or browse the source and changelog on GitHub.',
      action: { text: 'Download latest', link: 'https://github.com/tuyangJs/Jade_ec/releases', external: true },
    },
  },
  issuePortal: {
    eyebrow: 'JadeView · Issue & Feedback Center',
    title: 'Create an Issue / Feedback',
    subtitle: 'Collect structured environment details and repro steps, then jump directly to GitHub with pre-filled Markdown.',
    formTitle: 'Issue Details',
    previewTitle: 'Markdown Preview',
    required: 'Required',
    defaultTitleHint: 'Short summary',
    copyMd: 'Copy body',
    copyAll: 'Copy full report',
    copied: 'Copied',
    copiedToast: 'Structured Markdown report copied to clipboard',
    copyFailedToast: 'Copy failed; please copy from the preview panel',
    submitGithub: 'Create on GitHub (Pre-filled)',
    qqGroup: 'QQ Group',
    fillRequiredTip: 'Enter both a Title and Details to unlock one-click pre-filled submission on GitHub.',
    repos: {
      jadeview: 'JadeView Releases (DLL / SO)',
      playground: 'Playground Multi-Host',
      docs: 'jade.run Docs',
    },
    kinds: {
      bug: { title: 'Bug Report', desc: 'Crash, window behavior, IPC, or WebView rendering issue' },
      feature: { title: 'Feature Request', desc: 'Propose new native APIs, options, or ergonomics' },
      release: { title: 'Release / DLL Issue', desc: 'Download artifact, checksum, or version regression' },
      host: { title: 'Host Language (PR)', desc: 'Go / Rust / C# host integration & Playground specs' },
    },
    fields: {
      titleLabel: 'Title',
      titlePlaceholder: 'e.g. BarOverlay drag region offset under 150% DPI scaling',
      osLabel: 'OS & Architecture',
      versionLabel: 'JadeView Library Version',
      versionPlaceholder: 'Select from releases',
      versionLoading: 'Loading releases…',
      latestStable: 'Latest Stable',
      prerelease: 'Prerelease',
      sdkLabel: 'SDK / Host Language',
      detailsLabelBug: 'Reproduction Steps & Observed Behavior',
      detailsPlaceholderBug: '1. Window / WebView setup...\n2. Action performed...\n3. Unexpected result...',
      detailsLabelFeature: 'Motivation & Problem Statement',
      detailsPlaceholderFeature: 'Describe the use case, host language, and what is missing today...',
      expectedLabelBug: 'Expected Behavior',
      expectedPlaceholderBug: 'What should happen according to the documentation?',
      expectedLabelFeature: 'Proposed Design / API',
      expectedPlaceholderFeature: 'Desired C API signature, callback payload, or UI slot',
      logsLabel: 'Logs / Minimal Repro Snippet (Optional)',
      logsPlaceholder: 'Paste console output, event trace, or minimal snippet...',
    },
    md: {
      envSection: 'Environment',
      targetRepo: 'Repository',
      type: 'Issue Type',
      os: 'OS & Arch',
      version: 'JadeView Version',
      sdk: 'SDK / Language',
      stepsSection: 'Reproduction & Behavior',
      backgroundSection: 'Motivation',
      expectedSection: 'Expected Behavior',
      proposalSection: 'Proposed Design',
      logsSection: 'Logs & Code Snippet',
      notProvided: 'Not provided',
      placeholderDetails: '(Details pending)',
      footerNote: 'Generated via jade.run/issues',
    },
    troubleshootTitle: 'Quick Checks Before Submitting',
    troubleshootLinks: [
      { label: 'Latest releases & changelogs', link: '/en-US/releases' },
      { label: 'Quick Start & dynamic library setup', link: '/docs/spec/quickstart' },
      { label: 'Runtime behavior & lifecycle notes', link: '/docs/spec/behavior' },
    ],
  },
};

const STRINGS = { 'zh-CN': zh, 'en-US': en } as const;
export type Strings = typeof zh;

export function useT(): Strings {
  const id = useSiteStore((s: any) => s?.locale?.id) as keyof typeof STRINGS;
  return STRINGS[id] ?? zh;
}

// 当前语言的路由前缀（zh-CN 默认为 '/'，en-US 为 '/en-US'）。
export function useLocaleBase(): string {
  return useSiteStore((s: any) => s?.locale?.base) || '/';
}

// 把站内绝对链接补上当前语言前缀；默认语言（base '/'）或外链/已带前缀的不变。
export function localeHref(base: string, link?: string): string | undefined {
  if (!link || !link.startsWith('/') || base === '/') return link;
  const b = base.replace(/\/$/, '');
  return link === b || link.startsWith(b + '/') ? link : b + link;
}
