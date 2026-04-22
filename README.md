<div align="center">
  <h1>纵横星宇</h1>
  <p>3D 星盘可视化 + 本地命理算法 + AI 解读的交互式 Web 应用</p>
  <p>
    <img src="https://img.shields.io/badge/React-18.3.1-61dafb.svg" alt="React">
    <img src="https://img.shields.io/badge/TypeScript-5.8.3-3178c6.svg" alt="TypeScript">
    <img src="https://img.shields.io/badge/Vite-6.3.5-646cff.svg" alt="Vite">
    <img src="https://img.shields.io/badge/Three.js-0.160.0-black.svg" alt="Three.js">
    <img src="https://img.shields.io/badge/Zustand-5.0.3-orange.svg" alt="Zustand">
    <img src="https://img.shields.io/badge/OpenAI_API-Integrated-brightgreen.svg" alt="OpenAI API">
  </p>
</div>

**纵横星宇** 是一个将 **西洋占星、八字、六爻、塔罗** 融合到统一赛博视觉语言中的前端 Web 项目。它不是单纯把用户问题交给大模型，而是先在本地完成星盘、八字、六爻、塔罗等结构化计算，再结合本地知识库与 AI 生成可阅读、可交互、可视化的占算结果。

---

## 项目定位

- **项目目标**：做一个兼具视觉表现力、交互体验和专业规则基础的命理占算产品原型
- **核心形态**：主页负责星盘展示与个人输入，占卜页负责人生轨迹预测、塔罗问事、六爻问事
- **核心方法**：本地算法先算结构，AI 再做整合表达
- **展示重点**：3D 可视化、规则可追溯、多术数融合、移动端可演示

---

## 项目亮点

### 1. 视觉与交互一体化
- 主页不是传统表单页，而是基于 `three` + `@react-three/fiber` 的 3D 星轨场景
- 项目统一使用霓虹按钮、漫画描边、半色调纹理、赛博故障字效形成完整视觉识别
- 用户可以在星盘、时间轴、占卜流程之间自然切换，体验感强于普通文本式命理工具

### 2. 本地算法先行，AI 后置解释
- 西洋占星、八字、六爻、塔罗的关键结构结果都先在本地生成
- AI 不负责“瞎算”，而是基于结构化上下文输出自然语言分析
- 这让结果更可控，也更适合在汇报里强调“算法层”和“表达层”分离

### 3. 多体系融合，不止单一占卜
- 首页是西洋占星与流运展示入口
- 人生轨迹预测融合西洋占星与八字
- 问事模块同时支持塔罗和六爻两条路径
- 项目不是单点功能，而是“多术数能力集成平台”的雏形

### 4. 有实时感和过程感
- AI 解读支持流式回填
- 人生底色与人生时间轴已拆分为两页，减少等待阻塞
- 塔罗翻牌、六爻摇卦都保留了仪式化交互流程

### 5. 具备基础移动端可演示能力
- 对首页、占卜页、人生轨迹页、塔罗、六爻等模块做了最小移动端适配
- 移动端会主动降低 3D 渲染压力，保证基本可用

---

## 总体架构

项目当前可以概括为五层架构：

### 1. 表现层
- `Home.tsx`、`Divination.tsx`
- 负责页面结构、流程切换和视图组织

### 2. 交互组件层
- `StarOrbit`
- `FloatingInputWindow`
- `TimelineSlider`
- `PlanetPopup`
- `TarotFlipCard`
- `CoinToss`

### 3. 状态管理层
- `useAppStore.ts`
- 统一管理出生信息、星盘数据、时间轴状态、弹窗状态、历史解读记录等共享状态

### 4. 本地算法与上下文层
- `astrology.ts`
- `bazi.ts`
- `liuyao.ts`
- `divinationData.ts`
- 负责生成结构化命理数据，并整理为 AI 可用上下文

### 5. AI 解读层
- `openai.ts`
- 负责 prompt 组装、流式输出、结果解析、fallback 与不同占卜模式下的文本生成

---

## 页面与路由

| 路由 | 说明 |
| --- | --- |
| `/` | 首页，包含 3D 星轨、出生信息输入、时间轴、相位提示、天体弹窗、`DIVINE` 入口 |
| `/divination` | 占卜页，包含人生轨迹预测、塔罗、六爻三条主流程 |

说明：
- 路由定义见 [App.tsx](file:///c:/Users/llk/Desktop/trae/zonghengxingyu/src/App.tsx)
- 当前使用 `BrowserRouter` 根路径模式，配合 `vercel.json` 重写规则可直接部署到 Vercel

---

## 功能模块说明

### 1. 首页星盘系统

首页是项目的视觉核心和输入入口，主要承担三件事：**采集出生信息、展示星盘、承接交互跳转**。

**当前能力：**
- 输入出生日期、出生时间、出生地点
- 支持“不详时辰”、性别、相位显示等控制项
- 自动联动太阳星座和上升信息
- 3D 展示黄道、行星、轨道和相位线
- 通过时间轴查看流运行星变化
- 天体点击后弹出 AI 解读
- 通过 `DIVINE` 按钮进入占卜页

**关键文件：**
- [Home.tsx](file:///c:/Users/llk/Desktop/trae/zonghengxingyu/src/pages/Home.tsx)
- [index.tsx](file:///c:/Users/llk/Desktop/trae/zonghengxingyu/src/components/StarOrbit/index.tsx)
- [FloatingInputWindow.tsx](file:///c:/Users/llk/Desktop/trae/zonghengxingyu/src/components/UI/FloatingInputWindow.tsx)
- [TimelineSlider.tsx](file:///c:/Users/llk/Desktop/trae/zonghengxingyu/src/components/UI/TimelineSlider.tsx)
- [PlanetPopup.tsx](file:///c:/Users/llk/Desktop/trae/zonghengxingyu/src/components/UI/PlanetPopup.tsx)

### 2. 本地占卜算法

项目的核心竞争力之一在于：**先算结构，再做解释**。

**西洋占星本地算法：**
- 计算太阳、月亮、水星、金星、火星、木星、土星黄经
- 计算星座落点、宫位落点、逆行状态
- 识别主要相位与次要相位
- 生成流运事件标签与短提示
- 输出结构化星盘上下文

**八字本地算法：**
- 计算年柱、月柱、日柱、时柱
- 计算日主、月令、十神
- 计算地支藏干与藏干十神
- 计算起运、顺逆排运与大运列表
- 计算常用神煞：天乙贵人、文昌贵人、羊刃、桃花、驿马、华盖、孤辰、寡宿

**六爻本地算法：**
- 铜钱逐爻起卦
- 生成主卦、变卦、动爻
- 计算世应位置与六亲关系
- 计算月支、日支
- 装配八宫首卦纳甲
- 输出基础旺衰判断

**塔罗本地数据层：**
- 本地牌库抽牌
- 记录三张牌顺序与正逆位
- 牌义、关键词、案例数据上下文拼装

### 3. 人生轨迹预测

人生轨迹预测是项目里最复杂的一条能力链，当前已经拆成两页：

- **人生底色**：更偏长期性格底层与生命推进方式
- **人生时间轴**：更偏阶段性变化、年龄段主题与风险机会

**当前生成方式：**
- 先构建占星上下文和八字排盘
- 人生底色使用流式输出优先展示
- 人生时间轴使用本地 8 段骨架 + AI 摘要补全
- 时间轴请求在后台并行预生成，减少体感等待
- 对时间轴 JSON 做了解析容错和 fallback 处理

**这条链路适合在 PPT 里重点讲**，因为它最能体现：
- 多体系数据融合
- 本地规则与 AI 分工
- 流式输出与性能优化

### 4. 星座塔罗

塔罗模块强调的是“仪式感 + 解读感”。

**当前流程：**
- 输入问题
- 进入塔罗分支
- 抽取三张牌
- 逐张翻牌
- 展示正逆位
- 结合本地牌义与 AI 输出综合结论

### 5. 量子六爻

六爻模块强调的是“结构完整性”。

**当前流程：**
- 输入问题
- 逐爻摇卦
- 得到主卦 / 变卦 / 动爻
- 计算世应、六亲、月日支、纳甲、旺衰
- 构造六爻上下文并输出 AI 卦解

### 6. AI 解读系统

AI 在项目中承担的是“表达层”，而不是“替代规则层”。

**当前 AI 覆盖：**
- 天体弹窗解读
- 人生轨迹预测
- 塔罗问事解读
- 六爻问事解读

**当前上下文来源：**
- 西洋占星结构化摘要
- 八字四柱、十神、大运、神煞
- 六爻主卦、变卦、世应、六亲、纳甲、旺衰
- 塔罗牌义与关键词

---

## 核心数据流

项目的典型数据流可以概括为：

1. 用户输入出生信息或问题
2. 前端本地生成结构化命理数据
3. 结合知识库整理成 AI 上下文
4. 调用 `openai.ts` 发起流式或普通请求
5. 前端解析响应并回填页面
6. 用户继续交互，例如拖动时间轴、翻牌、摇卦、切换页面

其中最重要的设计思想是：
- **结构计算本地完成**
- **文本解释交给 AI**
- **UI 负责把推理过程可视化**

---

## 技术栈

### 前端基础
- `React 18.3.1`
- `TypeScript 5.8.3`
- `Vite 6.3.5`
- `react-router-dom 7.3.0`
- `zustand 5.0.3`
- `tailwindcss 3`

### 3D 与视觉
- `three`
- `@react-three/fiber`
- `@react-three/drei`
- `@react-three/postprocessing`
- `postprocessing`
- `lucide-react`

### 业务与 AI
- `astronomy-engine`
- `date-fns`
- `axios`
- `openai`

---

## 目录结构

```text
src/
├── api/
│   ├── astrology.ts        # 西洋占星计算、上下文组装、事件检测
│   ├── bazi.ts             # 八字排盘、十神、大运、神煞
│   ├── liuyao.ts           # 六爻起卦、纳甲、旺衰、卦象结构
│   ├── openai.ts           # AI prompt、流式请求、结果解析
│   └── divinationData.ts   # 塔罗牌数据与静态占卜资料
├── components/
│   ├── StarOrbit/          # 主页 3D 星盘与相位系统
│   ├── Divination/         # 塔罗、铜钱摇卦等占卜子组件
│   └── UI/                 # 输入窗、时间轴、弹窗、按钮等
├── data/
│   ├── knowledge/          # 占星 / 八字 / 六爻 / 塔罗本地知识库
│   └── china-city-coordinates.json
├── hooks/
│   └── useMobile.ts        # 移动端检测
├── pages/
│   ├── Home.tsx            # 首页
│   └── Divination.tsx      # 占卜页
├── store/
│   └── useAppStore.ts      # 全局状态管理
└── assets/                 # 背景图与视觉资源
```

---

## 关键文件说明

### [Home.tsx](file:///c:/Users/llk/Desktop/trae/zonghengxingyu/src/pages/Home.tsx)
- 首页布局与主交互入口
- 负责接入星盘、输入窗、时间轴和 `DIVINE`

### [index.tsx](file:///c:/Users/llk/Desktop/trae/zonghengxingyu/src/components/StarOrbit/index.tsx)
- 3D 星轨核心组件
- 负责星体展示、相位线、后处理与移动端渲染降级

### [Divination.tsx](file:///c:/Users/llk/Desktop/trae/zonghengxingyu/src/pages/Divination.tsx)
- 占卜页总控制器
- 负责人生轨迹预测、塔罗、六爻三条流程
- 当前也是人生时间轴优化的主承载文件

### [astrology.ts](file:///c:/Users/llk/Desktop/trae/zonghengxingyu/src/api/astrology.ts)
- 西洋占星计算与结构化上下文生成

### [bazi.ts](file:///c:/Users/llk/Desktop/trae/zonghengxingyu/src/api/bazi.ts)
- 八字排盘与大运、十神、神煞计算

### [liuyao.ts](file:///c:/Users/llk/Desktop/trae/zonghengxingyu/src/api/liuyao.ts)
- 六爻结构生成、纳甲与旺衰基础

### [openai.ts](file:///c:/Users/llk/Desktop/trae/zonghengxingyu/src/api/openai.ts)
- AI prompt 组装、流式输出、分模式请求与解析容错

---

## 环境变量

参考 [`.env.example`](file:///c:/Users/llk/Desktop/trae/zonghengxingyu/.env.example)：

```bash
VITE_OPENAI_API_KEY=your_volcengine_api_key
VITE_VOLCENGINE_MODEL=your_volcengine_endpoint_id
```

- `VITE_OPENAI_API_KEY`：AI 接口调用密钥
- `VITE_VOLCENGINE_MODEL`：火山引擎模型接入点 ID

---

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
```

### 3. 启动项目

```bash
npm run dev
```

### 4. 常用命令

```bash
npm run dev
npm run check
npm run build
npm run preview
npm run lint
```

---

## 部署说明

- 当前构建基于根路径 `/`
- 项目包含 `vercel.json`，用于将前端路由重写到 `index.html`
- 构建前请确认：
  - `npm run check` 通过
  - 环境变量配置正确
  - 静态资源路径可访问
- Vercel 推荐配置：
  - Framework Preset: `Vite`
  - Build Command: `npm run build`
  - Output Directory: `dist`
  - 安装命令: `npm install`

---

## 数据与知识来源

- 城市经纬度数据：`src/data/china-city-coordinates.json`
- 本地知识库：
  - `western-astrology.json`
  - `bazi-basics.json`
  - `liuyao.json`
  - `tarot.json`

这些知识文件用于增强 prompt 的专业上下文，降低 AI 输出偏空、偏泛的问题。

---

## 算法与 AI 分工

### 本地算法负责
- 行星位置、宫位、相位、流运事件
- 八字四柱、十神、大运、神煞
- 六爻主卦、变卦、世应、六亲、纳甲、旺衰
- 塔罗抽牌、顺序、正逆位与牌义检索

### AI 负责
- 将结构化结果转成自然语言分析
- 归纳多系统信息并生成更适合阅读的文本
- 承接流式输出与多模式文案生成

### 这样设计的意义
- 降低纯模型幻觉
- 保证结果可追溯、可复现
- 让算法正确性与文案表现力分层
- 方便后续继续扩展更多术数规则

---

## 当前已完成能力

- 首页 3D 星盘与时间轴联动
- 出生信息输入与太阳 / 上升联动显示
- 天体点击后的 AI 解读
- 人生底色与人生时间轴双页预测
- 塔罗三牌翻牌与解读
- 六爻摇卦与卦解
- 人生时间轴本地骨架 + AI 摘要补全
- 首页与占卜页基础移动端适配
