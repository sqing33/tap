# TapTap 小游戏开发完整指南（零分成 · 纯广告变现路线）

> 适用对象：个人开发者或小型团队，目标在 TapTap 上架一款**不内购、不付费下载、只靠广告（IAA）变现**的简单小游戏。
> 全部结论均来自 TapTap 官方文档与 TapADN（Dirichlet）官方文档，文中给出原始出处链接与精确数值。
> 配套阅读：本目录下的 `02-游戏方案/` 提供了 10 个可直接立项的完整游戏方案。

---

## 0. 一页速查（决策页）

| 问题 | 结论 | 出处 |
|---|---|---|
| TapTap 抽成多少？ | **零分成**，广告收益 100% 归开发者 | 小游戏介绍 / Dirichlet 介绍 |
| 没有版号能上架吗？ | **能**。广告变现（IAA）不需要版号；只有付费下载与内购需要版号 | 小游戏介绍 |
| 广告 SDK 用谁的？ | **官方 TapADN（Dirichlet）**，不必接第三方 | ssp.dirichlet.cn |
| 小游戏广告能不能接第三方聚合？ | **不能**。开通广告变现的小游戏**必须**接入 Dirichlet | 小游戏 Dirichlet 介绍 |
| 上架前必须做的硬门槛？ | **小游戏前置备案**（预计 20 个工作日） | 小游戏前置备案文档 |
| 软著要不要？ | **要**，需「原始取得」的软著登记号 + 证书扫描件 | 资质要求 |
| 获量从哪来？ | 首页算法推荐 +【即点即玩】专区，2024-01-01 后首发自动进新游戏启计划（3 天倾斜） | 获得曝光 |
| 广告一天最多让用户看几次？ | 官方建议**单用户每日 10 次以内** | Dirichlet FAQ |
| 插屏能不能随时弹？ | **不能**，仅自然断点（关卡结束/死亡复活前），间隔建议 2-3 分钟以上 | 小游戏审核规范 / 插屏广告文档 |
| 结算怎么收钱？ | Dirichlet 生成结算单 → 电子签 → 上传发票 → 打款，T+1 数据 | Dirichlet 接入流程 |

**一句话路线图**：
```
个人主体认证 → 创建小游戏（占位名）→ 买软著（原始取得）
   → 开发小游戏（game.js + game.json + tap.* API）
   → 接 Dirichlet 测试广告位 → 真机调通 4 种广告
   → 提交小游戏前置备案（约 20 工作日）★关键路径★
   → 备齐宣传物料（4 类，共 6 个文件）→ 版本提审
   → 审核通过 → 上线当天 3 天冷启动倾斜 → 接流量扶持
   → 次日起 T+1 看 eCPM → 月底对账结算
```

---

## 1. 为什么选「TapTap 小游戏」而不是「APK 包体」

TapTap 小游戏 = **无需下载、点击即玩**，只需提交 `game.js` + 资源包，平台负责分发、运行与更新。

官方原文：
> TapTap 小游戏是 TapTap 平台推出的即点即玩的游戏方式，且可以通过丰富的 API 生态能力实现与 TapTap 社区的深度联动。

### 1.1 流量对比（官方口径）

**与 APK 共享的资源**
- 首页推荐
- 排行榜
- 编辑推荐
- 各类主要流量资源

**小游戏独享的资源**
- 首页算法推荐上**更有优势，更易获得曝光**
- **iOS 端得到更多展示**（这是相对 APK 的最大差异化，Android/iOS 双端都有【玩游戏 / 即点即玩】专区独立曝光位）
- 长期举办低门槛小游戏扶持活动（流量 + 研发基金）

平台底座：**4300 万月活用户、24 万入驻开发者**（官方数字）。

### 1.2 小游戏两种包体形式

官方原文：
> 现时支持两种形式的包体的上架，分别是 **普通小游戏** 和 **H5 小游戏**。

本指南以 **普通小游戏** 为主（H5 小游戏受引擎/运行限制更多）。

### 1.3 变现能力（官方原文）

> - **广告变现**：小游戏可以通过接入 Dirichlet（又名 TapADN）进行 IAA 变现，平台完全零分成，支持个人开发者或企业主体开发者接入。
> - **内购功能**：已有版号的小游戏可以在 iOS 和 Android 端接入内购功能，内购功能正在内测中，即将开放。

→ **本指南 10 个游戏方案全部按「无版号 + 纯 IAA」设计**，这是唯一能立刻落地的变现路径。

---

## 2. 硬门槛：资质、版号、软著、备案

### 2.1 必须清单（对照表）

| 项目 | 是否必须 | 说明 |
|---|---|---|
| TapTap 开发者主体认证 | ✅ 必须 | 个人或企业；Dirichlet 会**复用**该主体信息 |
| 软件著作权（原始取得） | ✅ 必须 | 需登记号 + 证书扫描件 |
| 小游戏前置备案 | ✅ 必须 | 工信部前置备案，官方一站式服务 |
| ICP 备案 / APP 备案 | ✅ 必须（联网游戏） | 工信部 APP 备案通知 |
| 版号 | ❌ 纯 IAA 不需要 | 只有付费下载 / 内购才需要 |
| 实名认证 + 防沉迷 | ✅ 必须 | 未成年人时长与充值限制 |
| 适龄范围标注 | ✅ 必须 | 详情页显著位置 |
| 隐私政策 / 显著位置隐私声明 | ✅ 必须 | 且需 SDK 清单披露 |

### 2.2 软著要求（细节，最容易卡人的地方）

- 权利获取方式必须是 **「原始取得」**（不是「继受取得」），这意味着**你自己必须是著作权人**，不能挂靠他人。
- 需要提供 **软著登记号 + 证书扫描件**。
- **游戏名称必须与软著完全一致**（详情页标题 = App 显示名 = 软著名）。
- 若有版号，**版号出版时间必须晚于软著出版时间**。
- **游戏资质不得互相套用**（A 游戏的软著不能用于 B 游戏）。
- 软著登记周期通常 30~60 个工作日，**建议一立项就立刻提交**。

> 💡 变现彩蛋：把软著**授权给 TapTap**，审核通过后**最高可获 1.2 万元专价流量包**（官方站内资源之一）。

### 2.3 小游戏前置备案（关键路径，最耗时）

**入口**：开发者中心 → 商店 → 小游戏管理 → 小游戏资质 → 小游戏前置备案 → 提交核准信息

**三个步骤**：
1. 填写核准资料
2. 电子化核验
3. 提交审核

**资料模块**（官方列出）：
- 开发者认证
- 小游戏包体
- 软件著作权人
- 游戏内容介绍说明
- 小游戏负责人基本情况
- 身份信息核验
- 补充材料（负责人授权书 / 不涉及前置审批承诺书，**非必填**）

**负责人身份规则**：
- 主体为**个人** → 负责人**必须为本人**
- 主体为**企业** → 可授权第三人

**电子化核验**：生成核验码后，由**运营负责人用微信/支付宝扫码**，预计约 **10 分钟**完成。

**耗时（官方）**：
- 全程预计 **20 个工作日**
- 初审 **12~16 个工作日**
- 初审通过后，**工信部会向负责人发短信核验** —— ⚠️ **必须在收到短信后 24 小时内完成认证，否则自动退回、需要重新提交**
- 通过后可查看服务核准号 / 主办单位名称 / 服务名称

**已拥有版号者可先上传版号，免传「游戏内容介绍说明」**。

### 2.4 时间线规划（个人开发者，从零到上线）

假设第 0 天立项：

```
D0        提交软著申请（30~60 工作日，最长路径，先启动）
D0        TapTap 开发者认证（个人：当天~1 天）
D1        创建小游戏项目（占位名，名称一旦提交审核难改，先想清楚）
D1~D20    开发小游戏（单人或 AI 辅助，2~3 周）
D15       Dirichlet 开户 + 建测试媒体 + 建测试推广位
D18       广告真机联调（激励视频 / 插屏 / Banner / 原生模板 4 种）
D20~D40   提交小游戏前置备案（20 工作日）★卡这里★
D40~D55   ICP 备案 / APP 备案（并行，通常 10~20 工作日）
D45       软著下发，整理证书扫描件
D55       补齐物料 → 版本提审 → 审核（通常 3~7 工作日）
D62       上线，当天进新游戏启计划，获得 3 天首页倾斜
D63+      接 Dirichlet 流量扶持（每变现 1 元 → 4-6 个首页曝光）
```

> ⚠️ **软著是长路径，必须第一天就提交。** 很多个人开发者卡在这里 1~2 个月。

---

## 3. 平台规则：审核红线（踩线即下架）

### 3.1 内容红线
- 涉政、涉赌、暴力、血腥、虐待、淫秽内容一律禁止
- **不得为简单网页打包或套模板** —— 你的游戏必须有真实的原创玩法
- **主要功能不得依赖第三方应用或跳转网页**
- **不得上传与已收录游戏相同内容**
- **服务端控制内容「先审后放」会被下架封号** —— 提审时给审核员看到的内容必须与线上版本一致
- **二次创作同人游戏暂不收录**

### 3.2 广告专项红线（最重要，逐条对应本文档的广告设计原则）
- 不得有**空白广告位**，不得以**展示广告为主要目的**
- 不得**模仿系统通知**诱导点击
- 广告关闭时或 App 在后台时，**不得存在任何广告**
- **不得有无法关闭的悬浮窗/弹窗广告**
- 不得**捆绑/强制下载**其他应用
- 广告需**显著标明「广告」**
- **Banner 高度 ≤ 屏幕 10%**，**不得遮挡操作按钮**，必须提供可随时关闭的明显「×」按钮，且固定在**非核心操作区域**
- 激励广告**不得虚假奖励诱导**（宣传文案须与实际概率一致）
- 激励广告播放期间**须可随时关闭**，关闭后能正常返回游戏
- 插屏**仅允许在自然断点触发**（关卡结束、死亡复活前），**禁止战斗过程或任务对话中强制弹出**

> 📌 这 10 条就是本指南第 6 章「广告设计规范」的**全部来源**，10 个游戏方案的广告位设计均严格对齐。

### 3.3 物料红线
- **ICON**：不得带 NEW/HOT/红点角标；不得有实物/现金/代币字样；边缘完整不得圆角切割；禁止「极速版」「送百抽」类词
- **截图**：禁止手机 UI、重复单图、水印、翻转、虚假下载按钮、「独家上线」标签
- **宣传图**：需含游戏名或 LOGO 且**不得有游戏名/LOGO 以外的文字**；不得多图拼接平铺；不得出现游戏 ICON；不得出现真人（除真人卖点游戏）；不得出现实物手机
- **宣传视频/录屏**：不得含其他平台或剪辑软件水印；不得含手机 UI（含画中画/状态栏/弹窗）；不得含表情包
- **简介与开发者的话**：不得含评价引导、引流、兑换码、用户交流群、**除 Steam 与 TapTap 详情页外的任何外链**
- **游戏标题**：不得含除「：，？！~ - ·」外的特殊符号；不能用无意义字母符号；不能用「最高级」「最好玩」；**须与软著、版号完全一致**；**App 显示名须与详情页标题一致**
- **厂商名**：仅限汉字数字字母；不得用游戏名或个人姓名命名；不得占位文本/空格/乱码；不得合并并列多个厂商名
- **上中国大陆需简体中文文案物料**

### 3.4 内购下架条款（仅供了解，本路线不涉及）
内购小游戏下架需提前 **7 日公告**（每日首登强弹、持续 7 天）+ 补偿方案 + 工单提交下架申请。

---

## 4. 宣传物料规格（精确数值，照抄即可）

| 物料类型 | 尺寸 | 格式 | 数量 | 备注 |
|---|---|---|---|---|
| 横版宣传图 | **1920 × 1080 px** | JPG/PNG，≤ 2MB | 1 张 | — |
| 方形宣传图 | **1440 × 1440 px** | JPG/PNG，≤ 2MB | 1 张 | — |
| 实机截图 | ≥ **1280 × 720 px**，单张 ≤ 2MB | JPG/PNG | **至少 3 张** | 禁止手机 UI、水印、重复单图 |
| 实机录屏 | 横版 **16:9 ≥ 1280×720**；竖版 **9:16 ≥ 720×1280** | MP4，H.264/HEVC，≤ 500MB | 1 段 | 禁止水印、手机 UI、表情包 |

> ⚠️ **官方明确：未经要求配置物料的游戏将无法通过审核或受分发流量限制。**

### 4.1 物料制作实操建议（针对本指南的 10 个小游戏）

1. **截图从真机直接截**，不要用引擎编辑器截图 —— 编辑器截图常带 gizmo/调试信息。
2. **录屏用系统录屏**，不要用第三方剪辑（剪映水印是硬红线）。录之前关掉通知栏下拉。
3. **宣传图只放 LOGO + 主视觉**，一行字都别多。文字放在详情页简介里。
4. **图标（ICON）**：用纯图形符号，尺寸 512×512 或 1024×1024 PNG，无圆角（系统自己加），无文字。
5. **游戏名一次定好**，因为软著、详情页标题、App 显示名必须三者一致。
6. 提前把 **5 个以上候选名**过一遍 §3.3 的标题规则（禁用符号、无意义字母、极限词）。

---

## 5. 小游戏技术架构

### 5.1 最小项目结构

```
你的小游戏/
├── game.js          # 逻辑入口（必需）
├── game.json        # 配置（必需）
└── assets/          # 资源（图片、音频等）
    ├── images/
    └── audio/
```

官方示例教程（贪吃蛇）的结构就是 `js/snake.js`、`js/food.js`、`js/main.js`、`gameinfo.js`。

### 5.2 game.json 配置项

| 属性 | 默认值 | 说明 |
|---|---|---|
| `deviceOrientation` | `'portrait'` | 屏幕方向 |
| `workers` | — | Worker 目录配置 |
| `subpackages` | — | 分包配置 |
| `iOSHighPerformance` | `true` | iOS 高性能模式，**当前不支持关闭** |

### 5.3 核心 API（tap 命名空间）

```javascript
// 画布
const canvas = tap.createCanvas()
const ctx = canvas.getContext('2d')

// 触摸
tap.onTouchStart(e => { /* e.touches[0].clientX / clientY */ })
tap.onTouchEnd(e => {})
tap.onTouchMove(e => {})
tap.onTouchCancel(e => {})

// 系统信息
const { screenWidth, screenHeight, pixelRatio } = tap.getSystemInfoSync()

// 提示
tap.showToast({ title: '提示文字', icon: 'success' })   // icon: success | none
```

### 5.4 Worker 的能力边界（重要的性能约束）

| 能力 | Worker 中是否可用 |
|---|---|
| 定时器（setTimeout / setInterval） | ✅ 可用 |
| WebAssembly | ✅ 可用 |
| 渲染（Canvas 绘制） | ❌ 不可用 |
| `tap.*` API | ❌ 不可用 |
| 网络 IO | ❌ 不可用 |

**工程含义**：物理/AI/寻路这类重计算放 Worker（纯计算 + 定时器 + WASM），渲染和 `tap.*` 调用留在主线程，用消息通信。这对本指南第 7 章的《主线程渲染架构》很重要。

### 5.5 性能优化（官方数值）

**纹理内存公式**：`纹理内存 = 长 × 宽 × 通道数 × 位深`

官方实例：
> 80 张 512×512 的 RGB888 png = **60 MB** 内存；降到 128×128 = **3.75 MB**，**降低 93.75%**。

**压缩纹理格式**（每像素占用）：
| 格式 | 每像素 |
|---|---|
| PVRTC 4bits | 0.5 byte |
| ETC2 RGB 8bits | 0.5 byte |
| S3TC RGBA 4bits | 0.5 byte |
| ETC2 RGBA 8bits | 1 byte |

> ⚠️ 小游戏引擎会把图片**解码成 RGBA8888**，所以转成 RGB565 **没有收益**。真正要控制的是**贴图尺寸**。

**其他官方建议**：
- UI 输出**优先 png** 而非 jpg
- 大图压缩用 tinypng / pngquant / ect2
- **合图只对 < 256×256 的图做**，合出大图 ≤ 1024×1024（建议 ≤ 2048×2048），利用率 ≥ 75%，开允许旋转，导出 RGBA8888
- 大背景抽单独资源复用
- 九宫格拉伸
- WebAssembly 支持 `.wasm` 与 `.wasm.br`

---

## 6. 广告变现：完整接入方案（本指南核心）

### 6.1 只能用 TapADN（Dirichlet），没有第二种选择

官方原文（小游戏 Dirichlet 介绍）：
> 需要开通广告变现功能的 TapTap 小游戏，**必须**接入 Dirichlet（又名 TapADN）聚合广告。

| 项目 | 内容 |
|---|---|
| 产品名 | TapADN（Tap 广告联盟）/ Dirichlet（TapADN 聚合版） |
| 运营主体 | 上海艾得蒽数字科技有限公司 |
| 备案号 | 沪ICP备2024063288号-1 |
| 媒体管理平台 | https://ssp.dirichlet.cn/ |
| 文档站 | https://ssp.dirichlet.cn/docs/ |
| 分成比例 | **0 分成，开发者 100% 现金分成** |

### 6.2 Dirichlet 的四个核心优势（官方原文）

1. **高额广告收入回报**
   - 0 分成，100% 现金分成
   - 聚合主流联盟预算，相较大部分竞媒 **eCPM 相对较高**
2. **高质量广告供给，对游戏留存更好**
   - 严格筛选的游戏直投客户与素材，**不存在 p2p、贷款、交友等低俗广告**
   - **自动安装权限完全交由开发者**，Tap 不会主动开启自动安装 → 保护评分与体验
3. **流量扶持助力用户增长** ★商业价值极高★
   - 折算比例：**开发者每变现 1 块钱 → 配套 4~6 个 TapTap 曝光**（位置为**首页推荐**）
   - **TapADN 系统自动补量，D+1 结算**：当日收益，次日系统自动消耗补量
   - 后台可查补量展现
   - ⚠️ **走第三方聚合平台接入且以竞价形式露出的，无流量扶持**
4. **托管式接入，运营成本极低**
   - 签署授权文件后**无需逐一对接、配置、运营各广告平台**
   - 只需把流量「托管」给 Dirichlet
   - 广告位、数据报表、财务结算**只在 Dirichlet 一个平台操作**
   - Dirichlet 在多家平台侧有议价优势，可屏蔽指定类型素材

**当前已支持的广告平台**：穿山甲（https://www.csjplatform.com/）、优量汇（https://adnet.qq.com/），后续更多。
**聚合模式**：Bidding + Waterfall 混合。

### 6.3 Dirichlet 开户与接入全流程（6 步）

**Step 1 — 确定签约主体（最容易出错）**
> Dirichlet 平台**复用 TapTap 开发者中心的主体资质认证信息，两者主体信息必须一致**。

- App 挂 A 主体但要用 B 主体变现 → 先在 TapTap 开发者中心用 B 资质注册新主体 → 再用「App 主体转移」把游戏从 A 转 B → 最后在 Dirichlet 把 App 与 B 绑定。
- 个人主体也可以做广告变现（官方明确支持）。

**Step 2 — 创建账户**
登录 Dirichlet 媒体管理平台 → 选择厂商 → 填写账户信息 → 签署协议。

**Step 3 — 新建媒体**
媒体 = 进行变现的游戏/应用。新建前先确认接入方式。

> 💡 小游戏特殊点：新建媒体时**应用类型选「小游戏」**。
> 未上架 Tap 的媒体：可用 **TapTap ID 登录后自助创建空白流量主**（需流量主信息/财务信息/联系人/资质），创建后签署平台协议，TapTap 用户 id 成为该流量主超管。
> 新建正式媒体时若应用商店选 TapTap **找不到预约游戏** → **先建测试媒体 + 测试推广位提前接好 SDK，正式开放下载后再转正式**。

**Step 4 — 新建推广位**
可创建的推广位类型：**激励视频、开屏、横幅 Banner、插屏、信息流**
（信息流当前**仅支持自渲染**创建，不支持模板渲染；存量模板渲染信息流不受影响）

> ⚠️ 推广位由测试转正式时 Dirichlet **会审核**，勿滥用推广位。

**Step 5 — 开发 & 测试 & 上线**
- 开发：参考本文档第 6.5 节的 `tap.*` 广告 API
- 测试：Dirichlet 平台 → **流量管理 → 测试工具**，做广告预览与调试
- ⚠️ **上线前必须把媒体、推广位的属性设为「正式」，后台开关设为「开启」，否则不产生收益**

**Step 6 — 财务结算**
- 数据报表 **T+1**，展示 eCPM 与预估收益
- 结算流程：**平台生成结算明细 → 确认明细 → 生成结算单 → 确认结算单 → 签订结算单（电子签）→ 上传发票 → 平台审核 → 完成结算**
- ⚠️ **结算单需盖公章/合同章，不可盖财务专用章**，须仔细核对开票信息

### 6.4 四种广告类型与适用场景（官方对照表）

| 广告类型 | 说明 | 适用场景 |
|---|---|---|
| Banner 广告 | 横幅广告，展示在屏幕的指定位置 | 游戏主界面、暂停界面等 |
| 激励视频广告 | 全屏视频广告，观看完毕可获得奖励 | 复活、获取道具、双倍奖励等 |
| 插屏广告 | 在游戏自然间隙展示的全屏/半屏广告 | 关卡切换、游戏暂停等 |
| 原生模板广告 | 灵活的模板化广告，融入游戏界面 | 游戏界面的任意位置 |

**收益排序（经验值）**：激励视频 > 插屏 > 原生模板 > Banner

### 6.5 小游戏广告 API 完整用法（tap.* 命名空间）

#### 接入四步
1. **创建广告位**：在 Dirichlet 平台创建广告位 → 获取 **adUnitId**
2. **接入广告 SDK**：在小游戏代码中调用对应 API
3. **测试验证**：开发环境测试广告展示，**建议配置测试工具**保障测试广告位展示
4. **提交审核**：提交正式广告位审核，**审核通过后广告才能正常展示**

---

#### 6.5.1 激励视频广告（核心玩法，建议 4 个游戏的主力）

```javascript
// 创建（单例：整个小游戏生命周期只有一个实例，多次 create 返回同一实例）
const rewardedVideoAd = tap.createRewardedVideoAd({
  adUnitId: 'your-ad-unit-id'
})

// 默认隐藏，必须调 show()
rewardedVideoAd.show()

// 关键：开发者【不能】主动隐藏或关闭激励视频，
// 只有用户点关闭按钮或视频播放完毕时才会关闭。

// 加载成功 / 失败
rewardedVideoAd.onLoad(() => {
  console.log('激励视频广告加载成功，可以播放')
})
rewardedVideoAd.onError(err => {
  console.log('激励视频广告加载失败', err)
})

// show() 返回 Promise：素材未加载完成时会 reject
rewardedVideoAd.show().then(() => {
  console.log('激励视频广告显示成功')
}).catch(err => {
  console.log('激励视频广告显示失败', err)
  // 可以尝试重新加载
  rewardedVideoAd.load().then(() => rewardedVideoAd.show())
})

// 监听关闭（关键：只有 isEnded 为 true 才发奖励）
rewardedVideoAd.onClose(res => {
  if (res && res.isEnded) {
    // 用户完整观看了视频，可以发放奖励
    giveRewardToUser()
  } else {
    // 用户中途关闭了视频，不发放奖励
    console.log('用户中途关闭了视频')
  }
})

// 用户观看完或关闭后，广告素材会被清空，并自动加载下一份
```

**官方完整示例**（可直接复制改造）：
```javascript
const rewardedVideoAd = tap.createRewardedVideoAd({
  adUnitId: 'your-ad-unit-id'
})

rewardedVideoAd.onLoad(() => {
  console.log('激励视频广告加载成功，可以播放')
})
rewardedVideoAd.onError(err => {
  console.log('激励视频广告加载失败', err)
})
rewardedVideoAd.onClose(res => {
  if (res && res.isEnded) {
    giveRewardToUser()
  } else {
    tap.showToast({
      title: '观看完整视频才能获得奖励哦',
      icon: 'none'
    })
  }
})

function showRewardedVideoAd() {
  rewardedVideoAd.show().catch(() => {
    rewardedVideoAd.load().then(() => rewardedVideoAd.show()).catch(() => {
      tap.showToast({
        title: '暂无广告，请稍后再试',
        icon: 'none'
      })
    })
  })
}

function giveRewardToUser() {
  tap.showToast({
    title: '恭喜获得奖励！',
    icon: 'success'
  })
}
```

---

#### 6.5.2 插屏广告

```javascript
const interstitialAd = tap.createInterstitialAd({
  adUnitId: 'xxxx'
})
// 创建后会自动拉取广告素材

// 默认隐藏，需调 show()
interstitialAd.show()
// 用户可以主动关闭；开发者【不能】主动隐藏插屏广告

interstitialAd.onLoad(() => console.log('插屏广告加载成功'))
interstitialAd.onError(err => console.log('插屏广告加载失败', err))

interstitialAd.show()
  .then(() => console.log('插屏广告显示成功'))
  .catch(err => console.log('插屏广告显示失败', err))

interstitialAd.onClose(() => {
  console.log('用户关闭了插屏广告')
  // 继续游戏流程
})

// 用户关闭后素材清空，自动加载下一次
// 不再需要时可销毁释放资源
interstitialAd.destroy()
```

**官方频控最佳实践**（合规要求，必须照做）：
```javascript
// 记录上次展示时间
let lastShowTime = 0
const MIN_INTERVAL = 180000 // 3分钟

function showInterstitialAd() {
  const now = Date.now()

  if (now - lastShowTime < MIN_INTERVAL) {
    console.log('展示间隔未到，跳过本次广告')
    return
  }

  interstitialAd.show().then(() => {
    lastShowTime = now
  }).catch(err => {
    // 展示失败，继续游戏流程
    resumeGame()
  })
}

// 只在关卡结束时展示
function onLevelComplete() {
  pauseGame()      // 先暂停游戏
  showInterstitialAd()
}
```

**官方展示时机清单**：
| ✅ 允许 | ❌ 禁止 |
|---|---|
| 关卡结束时 | 游戏进行中突然弹出 |
| 游戏暂停/恢复时 | 用户正在操作时 |
| 页面/场景切换时 | 任务对话进行中 |

官方建议：**每 3 分钟最多展示 1 次**，并**限制单次游戏会话中的最大展示次数**。

---

#### 6.5.3 Banner 广告

```javascript
let bannerAd = tap.createBannerAd({
  adUnitId: 'xxxx',
  style: {
    left: 10,
    top: 76,
    width: 320
  }
})

// Banner 是【原生组件】，层级最高，会覆盖在 Canvas 上
// 创建后会自动拉取广告并渲染，开发者只需控制位置与显示/隐藏
bannerAd.show()   // 默认隐藏

bannerAd.hide()   // 切到没有 Banner 的场景时必须隐藏（合规：后台/关闭时不得存在广告）

bannerAd.onLoad(() => console.log('banner 广告加载成功'))
bannerAd.onError(err => console.log(err))
bannerAd.show().then(() => console.log('banner 广告显示'))
       .catch(err => console.log(err))

// 定时刷新（单位秒，【不能低于 30 秒】）
let bannerAd2 = tap.createBannerAd({
  adUnitId: 'xxxx',
  adIntervals: 30, // 自动刷新频率不能小于 30 秒
  style: { left: 10, top: 76, width: 320 }
})
```

**尺寸规则（重要）**：
- Banner 按 `style.width` **等比缩放**，缩放范围 **300 ~ 屏幕宽度**
- `style.width < 300` → 取 300；`style.width > 屏幕宽度` → 取屏幕宽度
- 屏幕宽度用 `tap.getSystemInfoSync().screenWidth` 获取（**逻辑像素**）
- 缩放后尺寸变化时触发 `onResize(res => { res.width, res.height })`
- 实际尺寸也可读 `bannerAd.style.realWidth / realHeight`

> ⚠️ **onResize 死循环陷阱**：如果在 `onResize` 回调里重设 `width` 且总是与上一次缩放后的 `width` 不同，会导致 `onResize` 一直触发、**卡死**。不要在 onResize 里改 width。

**销毁（必须做）**：
> 每个 BannerAd 实例创建后只拉取一次广告、之后不再更新。想换内容需**创建新的 BannerAd 并销毁旧的**。

```javascript
oldBannerAd.destroy()

let newBannerAd = tap.createBannerAd({ /* ... */ })
newBannerAd.show()
```
> 不销毁废弃的 BannerAd 会导致事件监听器无法释放，积累过多会产生性能问题。

**合规约束叠加**（Banner 专项）：
- 高度 **≤ 屏幕 10%**
- **不得遮挡操作按钮**
- 必须提供可随时关闭的明显「×」按钮
- 「×」固定在**非核心操作区域**
- 广告需**显著标明「广告」**

---

#### 6.5.4 原生模板广告
用于把广告自然融入游戏界面（如主界面道具商店位），用户体验较好。小游戏侧支持原生模板化展示，具体 API 参考官方小游戏 API 文档「原生模板广告」章节。

### 6.6 广告设计总原则（把官方规范翻译成工程规则）

**收益设计（官方口径）**
1. 激励视频**让用户主动选择**观看（用户接受度高、收益最高）
2. 插屏设置合理展示间隔（**2-3 分钟以上**）
3. Banner 避免遮挡重要游戏元素
4. **接入多种广告类型**提高整体变现效率（填充率受地区/时段/广告主预算/用户质量影响）
5. **单用户每日观看广告控制在 10 次以内**（官方建议，eCPM 有边际递减）

**体验兜底（官方要求）**
- 监听加载失败事件，做好兜底处理
- 激励视频失败时，**可以提供备选方案**（如观看游戏内短视频获取部分奖励）
- **避免因广告加载失败影响正常游戏流程**

**排障清单（官方）**
| 问题 | 排查 |
|---|---|
| 广告不显示？ | ① adUnitId 是否正确 ② 无填充 → 是否配置测试工具 ③ 是否高频请求导致限流 ④ 检查网络连接 ⑤ 确认广告位状态正常 |
| 填充率低？ | 受用户地区/时间段、广告主投放预算、小游戏用户质量影响 → 建议接入多种广告类型 |

### 6.7 收益预估与流量扶持测算

**eCPM 说明**：
- **Bidding 广告位按 CPM 计费**，不存在「有展现没收益」问题
- 非 Bidding 可能按曝光/下载计费，出现有曝光无下载则无收益，但**长效流量更好**
- ⚠️ **展现量 5k 以上数据才比较可靠**，别用前几百次展示的数据做决策
- 数据 T+1，可在 Dirichlet 数据报表查看 eCPM 与预估收益

**流量扶持公式**（官方）：
```
TapTap 首页额外曝光 = 广告变现金额 × 4 ~ 6
```
- 位置：**首页推荐**
- **D+1 自动补量**，后台可查
- ⚠️ 仅对「用 TapADN SDK（聚合）托管流量」的接入方式有效；**在第三方聚合中竞价接入的无扶持**

**收益估算模型**（用于给 10 个游戏做预期）：
```
DAU × 人均广告曝光(次/天) × 填充率 × eCPM / 1000 = 日广告收入
月度收入 = 日广告收入 × 30
配套曝光 = 月广告收入 × 4~6  （可折算为额外的首页推荐展示）
```

### 6.8 广告合规（个人信息保护，必须逐条落实）

来源：https://ssp.dirichlet.cn/docs/compliance/（发布日期 2025-10-24）

**① 退出个性化广告（强制）**
- 必须在 App 内提供「个性化广告」开关
- 参数：`personal_ads_type`，**不传或传空默认启用；0 关闭、1 开启**（支持版本 Android 4.2.7.3+）
- 关闭后**广告数量不变，相关度降低**
- ⚠️ **SDK 不会自动保存用户偏好，开发者必须自行持久化（如 SharedPreferences）并在每次启动时重新设置**
- 可在 SDK 初始化前或用户改开关后调用

Android 实现（TapADN SDK）：
```java
public void setPersonalizedAdEnabled(boolean enabled) {
    TapAdSdk.putMediaGlobalSettings(
        Constants.Personalization.PERSONAL_ADS_TYPE,
        enabled ? Constants.Personalization.PERSONAL_ADS_TYPE_ALLOW
                 : Constants.Personalization.PERSONAL_ADS_TYPE_LIMIT
    );
}
```
TapADN SDK（聚合）版把 `TapAdSdk` 换成 `DirichletSdk`。

建议的用户可见文案（官方建议表述）：
> 开启个性化广告：我们会根据你的使用情况，为你展示更相关的广告。
> 关闭个性化广告：广告数量不变，你仍会看到广告，但广告相关度可能降低。

**② SDK 初始化时机（硬要求）**
> 请务必在**用户同意 App 中的隐私政策后**，再进行 TapADN SDK 的初始化。同意前，避免动态申请涉及用户个人信息的敏感设备权限；避免私自采集和上报个人信息。当你的 App 未向用户提供服务时（例如在后台运行时），请勿请求 TapADN SDK 的相关服务。

**③ 首次运行隐私弹窗（强制）**
- 公示**简版隐私政策 + 完整版链接**
- **必须同时提供「同意」和「拒绝同意」两个按钮**，由用户**主动**选择
- 弹窗位置：登录注册页与首次运行

**④ 隐私政策中的 SDK 披露（官方示例要素，抄这个模板）**
```
SDK 名称：TapADN SDK
涉及个人信息：设备标识符（IMEI、IDFA、AndroidID、OAID、AAID、VAID）、IP 地址、
  精确位置信息、粗略位置信息，设备传感器信息（加速度传感器、陀螺仪传感器、
  线性加速度传感器、磁场传感器、旋转矢量传感器）、设备品牌、型号、软件系统版本、
  屏幕密度、屏幕分辨率、设备语言、设备时区、CPU 信息、可用存储空间大小、
  手机系统重启时间、磁盘总空间、系统总内存空间、运营商信息、Wi-Fi 状态、
  网络信号强度、软件列表、应用包名、运行中的进程信息、版本号、应用前后台状态
合作方主体：上海艾得蒽数字科技有限公司
使用目的：广告投放及监测归因、反作弊、统计分析、减少 App 崩溃、提供可靠稳定的服务
使用场景：向最终用户投放广告时使用
收集方式：SDK 自行采集
官网链接：https://ssp.dirichlet.cn
隐私政策链接：https://ssp.dirichlet.cn/docs/agreement
```

**⑤ Android 权限清单与申请时机（官方表格）**
| 权限 | 必要性 | 用途 | 申请时机 |
|---|---|---|---|
| INTERNET | **必要** | 与服务端广告请求通信 | **SDK 初始化时必须具备** |
| ACCESS_NETWORK_STATE | **必要** | 判断网络类型优化加载策略 | **SDK 初始化时必须具备** |
| READ_PHONE_STATE | 可选 | 读 IMEI 做投放/归因/反作弊 | 调用需该权限的功能时 |
| ACCESS_COARSE_LOCATION | 可选 | 粗略位置定向/反作弊 | 同上 |
| ACCESS_FINE_LOCATION | 可选 | 精确位置定向/反作弊 | 同上 |
| QUERY_ALL_PACKAGES | 可选 | 软件列表投放/反作弊 | 同上 |
| WRITE_EXTERNAL_STORAGE | 可选 | 下载 App 包体/素材存储 | 同上 |
| READ_EXTERNAL_STORAGE | 可选 | 同上 | 同上 |
| REQUEST_INSTALL_PACKAGES | 可选 | 游戏广告包安装 | **媒体发布的时候需要带上此权限** |

**⑥ iOS 权限**
- `NSUserTrackingUsageDescription`（ATT）：可选，获取 IDFA 做投放/反作弊，**SDK 不主动申请，仅在已授权情况下读取**
- `NSLocationWhenInUseUsageDescription`：可选，同上

**⑦ 自渲染广告一键关闭（强制）**
> 开发者使用自渲染方式展示广告时，**务必保证具备广告关闭选项且保证一键关闭**。

**⑧ 程序化购买广告来源标识**
> 通过程序化购买广告方式发布的互联网广告，广告需求方平台经营者应当清晰标明广告来源。

**⑨ 最终用户行使权利**
开发者需提供知情、决定、查阅、复制、补充、更正、撤回同意、删除、注销账号等路径。

### 6.9 Dirichlet 常见问题（FAQ 官方版）

| 问题 | 官方解答 |
|---|---|
| 有展现没收益 / eCPM 波动？ | **Bidding 广告位按 CPM 计不存在此问题**；非 Bidding 可能按曝光/下载计费，有曝光无下载则无收益但长效流量更好；**展现量 5k 以上数据才较可靠**；收益较低可尝试聚合接入 |
| 走第三方聚合为什么没填充？ | **必须回传设备 ID（Oaid-Android / Caid-iOS）**，没有设备 ID TapADN 不参竞、收不到填充 |
| 一天让用户看几次广告？ | 平台未设上限，但 eCPM 有边际递减，**官方建议单用户每日 10 次以内** |
| 怎么拿签名 SHA1？ | `keytool -list -v -keystore <apk的keystore>`（debug.keystore 默认密码 android） |

### 6.10 第三方聚合中接入 TapADN（**不推荐给小游戏**）

在 Taku / ToBid / TradPlus / GroMore 等聚合中接入 TapADN 广告位：
1. Dirichlet 新建媒体时把「其他设置 → 第三方聚合平台竞价」设为**开启**
2. 该媒体下新建推广位时把「用于第三方聚合平台竞价」设为**是**并选对应平台

> ⚠️ **两种方式完全不同**：「使用 TapADN SDK（聚合）」≠「在第三方聚合中接入 TapADN 广告位」。
> ⚠️ **走第三方聚合竞价的无流量扶持** —— 对小游戏来说，等于放弃「每变现 1 元换 4-6 个首页曝光」的核心红利。**小游戏请务必用 TapADN SDK 直接接入。**

### 6.11 原生 App 路线（TapADN SDK，非小游戏）

如果将来要做 APK 包体（而非小游戏），用 TapADN 原生 SDK：

**Unity 环境要求**
- Unity **2019.4 LTS 及以上**（推荐 Unity 2022.3 LTS）
- Android 5.0（API 21）+
- .NET Standard 2.0+
- Gradle 7.x + AGP 4.0.1+

**版本对应**
- 集成资源：`dirichlet_ad_unity_5.3.0.4.unitypackage`，命名空间 `Dirichlet.Ad`
- **5.3.0.4 仅适用 Android**；Unity iOS 工程继续用 **5.3.0.1**

**导入步骤**
1. Assets → Import Package → Custom Package… → 保持全勾选导入
2. 产生 `Assets/DirichletAd`、`Assets/DirichletAd/sample`、`Assets/Plugins/Android/DirichletAd`
3. ⚠️ **发布前务必删除 `sample` 目录**，否则示例代码会被打进线上版本
4. UnityPackage 已含完整 Gradle 依赖、AndroidManifest 权限声明与 ProGuard 规则

**Gradle 配置**
```gradle
flatDir {
    dirs 'libs', 'DirichletAd/libs'
}
dependencies {
    implementation(name: "dirichlet_ad_5.3.0.4", ext: "aar")
    implementation 'com.squareup.okhttp3:okhttp:3.12.1'
}
```
> 使用 EDM4U 可保留 `Assets/DirichletAd/Editor/DirichletAdDependencies.xml` 自动解析依赖。

**初始化**
```csharp
var config = new DirichletAdConfig.Builder()
    .WithMediaId(YourMediaId).WithMediaKey("your-media-key").WithMediaName("YourGame")
    .EnableDebug(false).ShakeEnabled(true).Build();

DirichletAdSdk.Init(config,
  onSuccess: result => Debug.Log($"Dirichlet 初始化成功: {result.Message}"),
  onFailure: error => Debug.LogError($"Dirichlet 初始化失败: {error.Code} / {error.Message}"));

// DirichletAdSdk.IsInitialized  // bool
// DirichletAdSdk.GetVersion()    // string

// 运行时权限
DirichletAdSdk.RequestPermissionIfNecessary();
```

**激励视频（手动，跨平台）**
```csharp
var adNative = DirichletAdManager.CreateAdNative();
adNative.LoadRewardVideoAd(request,
  onLoaded: ad => {
      rewardAd = ad;
      rewardAd.Shown += ...;
      rewardAd.RewardVerified += args => {
          if (args.IsVerified) GrantReward(args.RewardAmount, args.RewardName);
      };
      rewardAd.Closed += () => { rewardAd.Destroy(); rewardAd = null; };
  },
  onFailure: error => { /* 兜底 */ });
// 展示前务必判断：rewardAd != null && rewardAd.IsLoaded，再 rewardAd.Show();
```

**激励视频（自动加载展示，4.2.0.1 新增，Android only）**
```csharp
public class MyRewardVideoAutoAdListener : IDirichletRewardVideoAutoAdListener {
  public void OnError(DirichletError error) {...}
  public void OnAdShow() {...}
  public void OnAdClose() {...}
  public void OnRewardVerify(DirichletRewardVerificationEventArgs args) {
      if (args.IsVerified) { GrantReward(args.RewardAmount, args.RewardName); }
  }
  public void OnAdClick() {...}
}
adNative.ShowRewardVideoAutoAd(request, new MyRewardVideoAutoAdListener());
```

**插屏（自动，4.2.2.0 新增，Android only）**
```csharp
// IDirichletInterstitialAutoAdListener：OnError / OnAdShow / OnAdClick / OnAdClose
adNative.ShowInterstitialAutoAd(request, listener);
// 手动：adNative.LoadInterstitialAd(request, onLoaded: ad => {...}, onFailure: ...)
```

**⚠️ 升级踩坑（官方已知问题）**
> 报错 `resource xml/tapad_ad_file_path not found` 说明工程**残留旧版 Manifest**。
> 解决：全工程搜 `tapad_ad_file_path` → 删掉旧 Provider 的 `<meta-data>` 或整个 `<provider>` 节点 → 确认没有旧版 `dirichlet_ad_*.aar` 共存 → 删 `Library/Bee/Android` 后 Clean Build。
> **不要改 `packaged_manifests`，不要自建同名 XML。**

**推广位可创建类型**（原生）：激励视频、开屏、横幅 Banner、插屏、信息流（信息流当前仅支持自渲染）。

---

## 7. 上架全流程（从开发到上线）

### 7.1 提审流程（官方状态机）

```
包体管理
  → 开发版本，选版本点「提审」
  → 自动创建「未发布版本」
  → 补全商店资料
  → 下一步：选 Android 游戏状态「正式上线」
  → 发布设置：选上线时间
  → 提交审核
```

**状态机（官方）**：
```
未发布 ──提审──▶ 审核中 ──通过──▶ 定时上线 ──到点──▶ 已上线
   ▲                │
   └───撤销──────────┘
                    │
                    ▼
                 审核失败 ──修改后重新提审──▶ 审核中
                    │
              定时上线状态下「撤销」
                    ▼
                 审核失败
已上线 ⇄ 已下架
```
- 定时上线：**仅可改时间为当前之后**，或撤销（撤销后进入审核失败）
- ⚠️ **版本审核通过后会在设置的上线时间对全部用户展示，务必核对时间！**

### 7.2 上线前检查清单（逐项打勾）

**资质类**
- [ ] TapTap 开发者主体已认证（个人/企业）
- [ ] 软著登记号 + 证书扫描件已上传（**原始取得**）
- [ ] 小游戏前置备案已通过（服务核准号可查）
- [ ] ICP / APP 备案已完成（联网游戏）
- [ ] 实名认证 + 防沉迷已接入
- [ ] 适龄范围已标注
- [ ] 游戏名 = 软著名 = 详情页标题 = App 显示名

**广告类**
- [ ] Dirichlet 媒体已建，类型选「小游戏」
- [ ] 4 种推广位（激励视频 / 插屏 / Banner / 原生模板）已建
- [ ] 测试工具验证通过，推广位已提交审核
- [ ] **媒体属性 = 正式，后台开关 = 开启**
- [ ] 首次运行隐私弹窗（含同意 + 拒绝两个按钮）
- [ ] 个性化广告开关已实现并持久化
- [ ] 隐私政策含 TapADN SDK 披露
- [ ] 插屏只在自然断点、间隔 ≥ 180 秒、单次会话有上限
- [ ] Banner 高度 ≤ 屏幕 10%、有「×」、不遮挡操作按钮、显著标「广告」
- [ ] 激励视频只在 `isEnded === true` 时发奖励
- [ ] 后台/暂停时隐藏 Banner

**物料类**
- [ ] 横版宣传图 1920×1080 ≤2MB
- [ ] 方形宣传图 1440×1440 ≤2MB
- [ ] 实机截图 ≥3 张，≥1280×720，单张 ≤2MB
- [ ] 实机录屏（16:9 或 9:16，H.264/HEVC，≤500MB）
- [ ] ICON 无角标/无实物/无「极速版」类词
- [ ] 简介无评价引导/引流/兑换码/群/外链

**运营类**
- [ ] 预约里程碑已配置（「游戏运营 > 内容管理 > 预约里程碑」）
- [ ] 已了解新游戏启计划规则（**仅首次预约与首发各参与一次**）

### 7.3 冷启动与首发节奏（决定成败的关键）

**新游戏启计划规则（官方）**
- 面向 **2024-01-01（含）之后首次上线**平台的小游戏
- **无需申请，机器自动配置**
- 流程：**首次开放预约 & 首发 → 算法曝光倾斜 → 评分转化评比 → 持续加重 → 冷后结束**
- 倾斜程度**依曝光转化率动态调整**；**相同曝光下预约下载人数越多，倾斜越多**
- **扶持时长仅 3 天**，结束转自然推荐
- ⚠️ **仅首次开放预约和首发各参与一次；版本更新或重复发布无法再参与**

**实操推论（很重要）**：
1. **首发当天必须做好承接**：客服响应、崩溃率、加载速度、评分引导都要到位。3 天结束就没倾斜了。
2. **详情页配置丰富度直接影响曝光转化率** → 直接决定倾斜程度。所以物料要认真做。
3. **预约人数是算法输入**，上线前 7~14 天就该开预约并运营。
4. **评分转化评比**意味着初期评分很重要 → 前期用户少时，宁可少给点人也要保证体验；首批用户的评分决定算法权重。

**站内可用资源清单（官方）**
| 资源 | 获取方式 |
|---|---|
| 「今日游戏」栏目曝光 | 官方说明「如何获得『今日游戏』栏目的曝光」 |
| 「预约里程碑」 | 游戏运营 > 内容管理 > 预约里程碑 → 设置并提交审核 |
| 「详情页标签」 | 对接商务/运营或提工单申请 → 审核通过后优化算法推荐 |
| 「运营活动」 | 开启论坛活动 + 签到活动（走 TapTap REP 资源置换平台） |
| 「软著授权」 | 提供软著授权给 TapTap → 审核通过**最高可获 1.2 万元专价流量包** |
| 「活动与公告」 | 整合站内活动、公告、新版本预约页 |
| 站外分享 | 分享游戏卡片到其他媒体平台 |

**标签管理**：合理选择与维护标签能提高可见性、搜索排名与目标受众吸引力。

---

## 8. 可选生态能力（能显著提升留存与指标）

| 能力 | 说明 | 是否必接 |
|---|---|---|
| TapTap 登录 | 接入后可用 TapTap 账号体系 | 建议 |
| 排行榜 | 社交竞争，长留存利器 | 建议 |
| 好友与分享 | 拉新利器 | 建议 |
| 成就 | 提升目标感 | 可选 |
| 多人联机 | **注意：联机需要 ICP 备案，成本高**，简单小游戏建议只做**异步排行/好友分数** | 谨慎 |
| 云存档 | 跨设备续玩 | 建议 |
| 离线游玩 | 无网也能玩 | 建议 |
| **添加到桌面** | ★留存神器，见下 | **强烈建议** |

**「添加到桌面」能力（小程序必备的免费留存杠杆）**
- Android：支持完整的桌面小组件状态检测（创建桌面文件夹小组件，把小游戏放到首位）
- iOS：受系统限制，接口仅作参考；**返回结构不支持 `isPinned` 字段**。iOS 通过跳转 Safari → 分享 → 添加到主屏幕实现

```javascript
tap.hasHomeScreenWidgetAndPinned({
  success: ({ hasWidget, isPinned, isAdded }) => {
    // hasWidget: 用户是否用 Tap App 添加了桌面小组件
    // isPinned: 本小游戏是否在小组件列表首位（iOS 不支持）
    // isAdded:  本小游戏是否在小组件列表中
    if (!hasWidget || !isPinned) {
      tap.createHomeScreenWidget({
        success: () => {
          // 成功 → 给抽奖机会/积分等奖励
        }
      })
    }
  }
})

tap.createHomeScreenWidget({
  success: ({ errMsg, errno }) => {},
  fail: ({ errMsg, errno }) => {},
  complete: ({ errMsg, errno }) => {}
})
```

**最佳实践（官方四步）**：
1. 在 Tap 后台创建小游戏
2. 提交审核并通过（**开发者后台扫码自测的情况下暂无法测试此功能**）
3. 在 Tap App 体验线上版本
4. 测试查询 & 创建 API

> 💡 **变现用法**：添加桌面成功后给一次奖励（可以是**看广告得双倍奖励**）。这条链路同时满足「提升留存」+「制造合理广告交换点」，是本指南推荐的通用设计。

---

## 9. 开发调试与测试

### 9.1 调试方式（官方）
- **自动化测试**：上传后台后可在后台跑
- **自测**：支持 **Chrome / Safari** 测试，以及**扫码真机调试**
- 小游戏研发完成后即可上传后台进行「自动化测试」与「自测」

### 9.2 推荐开发顺序

```
1. 纯 Canvas 玩法跑通（无广告、无云）—— 先确认好玩
2. 接入 tap.* 基础能力（触摸、系统信息、toast）
3. 接入登录 / 云存档 —— 验证数据链路
4. 接 Dirichlet 测试广告位 —— 4 种广告全部跑通并截图留证
5. 性能优化（贴图尺寸、合图、Worker 拆分）
6. 自测：Chrome / Safari + 扫码真机
7. 上传后台跑自动化测试
8. 准备物料 + 前置备案材料
9. 提审
```

### 9.3 Worker 拆分建议（性能）
把重计算（寻路、粒子、物理、帧同步逻辑）放 Worker：
- Worker 里：定时器 + WebAssembly + 纯计算 ✅
- Worker 里：渲染 / `tap.*` / 网络 IO ❌
- 主线程渲染，与 Worker 用 `postMessage` 通信

---

## 10. 常见坑位速查表

| 坑 | 现象 | 解决 |
|---|---|---|
| **软著卡住** | 一直等不到软著，无法提审 | 第 0 天就提交，别拖 |
| **前置备案短信超时** | 收到工信部短信没在 **24 小时**内完成认证 → 自动退回重提 | 设闹钟，负责人手机 24 小时不静音 |
| **主体不一致** | Dirichlet 报错 / 无法结算 | Dirichlet 复用 TapTap 主体，两者必须一致 |
| **没有收益** | 有展示无收益 | 媒体/推广位属性没设「正式」、后台开关没开 |
| **广告不展示** | 无填充 | adUnitId 错 / 没配测试工具 / 高频被限流 / 广告位未审核通过 |
| **eCPM 异常低** | 数据看着低 | 展现量 < 5k 数据不可靠；非 Bidding 计费差异；可尝试聚合接入 |
| **第三方聚合无填充** | TapADN 不参竞 | **必须回传 Oaid / Caid** |
| **Banner 卡死** | onResize 死循环 | 不要在 onResize 里改 width |
| **Banner 泄漏** | 内存涨、卡顿 | 废弃实例必须 `destroy()` |
| **奖励被投诉** | 用户说看了广告没奖励 | 只在 `isEnded === true` 发奖；宣传概率必须与实际一致 |
| **审核被拒（广告）** | 广告相关违规 | 对照 §3.2 的 10 条逐项自检 |
| **审核被拒（同名）** | 与软著/版号不一致 | 详情页标题 = App 显示名 = 软著名 |
| **素材被拒** | 宣传图有问题 | 宣传图只能有 LOGO/游戏名，不能有其他文字 |
| **录屏被拒** | 视频被驳回 | 系统录屏、关通知栏、无第三方水印 |
| **首发没流量** | 冷启动没倾斜 | 新游戏启计划**仅首次预约 + 首发各一次**，版本更新不再参与 |
| **撞名** | 标题提示已存在 | 提前查重，软著名一旦占用很难改 |
| **包体超限** | 提审失败 | 按 §5.5 控贴图尺寸（官方例：降 93.75% 内存） |

---

## 11. 官方文档索引（可直接打开）

### TapTap 开发者中心
- 文档首页：https://developer.taptap.cn/docs/
- 游戏商店：https://developer.taptap.cn/docs/store/
- 游戏服务（TDS）：https://developer.taptap.cn/docs/sdk/
- TDS v3 服务列表：https://developer.taptap.cn/docs/v3/sdk/

### 小游戏文档
- 小游戏文档指引：https://developer.taptap.cn/minigameapidoc/quick-start/document-guide/
- 小游戏介绍：https://developer.taptap.cn/minigameapidoc/quick-start/guide/minigames-intro/
- 开发者注册与登录：https://developer.taptap.cn/minigameapidoc/quick-start/guide/registration-login/
- 创建小游戏：https://developer.taptap.cn/minigameapidoc/quick-start/guide/creation-improvement/
- 小游戏前置备案：https://developer.taptap.cn/minigameapidoc/quick-start/guide/pre-filing/
- 宣传物料要求：https://developer.taptap.cn/minigameapidoc/quick-start/guide/game-publish/material/
- 版本提审：https://developer.taptap.cn/minigameapidoc/quick-start/guide/game-publish/version/
- 小游戏审核规范：https://developer.taptap.cn/minigameapidoc/tap-operation/operation-standards/review-standards/
- 桌面文件夹：https://developer.taptap.cn/minigameapidoc/dev/tutorial/open-capabilities/desktop-folder/
- 广告总览：https://developer.taptap.cn/minigameapidoc/dev/tutorial/open-capabilities/ad/ad/
- Banner 广告：https://developer.taptap.cn/minigameapidoc/dev/tutorial/open-capabilities/ad/banner-ad/
- 激励视频广告：https://developer.taptap.cn/minigameapidoc/dev/tutorial/open-capabilities/ad/rewarded-video-ad/
- 插屏广告：https://developer.taptap.cn/minigameapidoc/dev/tutorial/open-capabilities/ad/interstitial-ad/
- Dirichlet 介绍：https://developer.taptap.cn/minigameapidoc/tap-operation/operation/monetization-operation/IAA/dirichlet-intro/
- 获得曝光：https://developer.taptap.cn/minigameapidoc/tap-operation/operation/basic-operation/exposure/
- 数据看板：https://developer.taptap.cn/minigameapidoc/tap-operation/operation/basic-operation/operation-dashboard/
- 评价与评分：https://developer.taptap.cn/minigameapidoc/tap-operation/operation/basic-operation/review-rating/
- 用户运营：https://developer.taptap.cn/minigameapidoc/tap-operation/operation/basic-operation/user-operations/
- TapTap REP 流量置换：https://developer.taptap.cn/minigameapidoc/tap-operation/operation/monetization-operation/user-acquisition/tap-rep/
- TapADN 推广中心：https://developer.taptap.cn/minigameapidoc/tap-operation/operation/monetization-operation/user-acquisition/tapad/

### TapADN（Dirichlet）文档
- 文档首页：https://ssp.dirichlet.cn/docs/
- 媒体管理平台：https://ssp.dirichlet.cn/
- 接入流程：https://ssp.dirichlet.cn/docs/ssp-guide/
- TapADN SDK 简介：https://ssp.dirichlet.cn/docs/dirichlet-sdk/sdk-guide/
- Unity 接入：https://ssp.dirichlet.cn/docs/dirichlet-sdk/sdk-guide-unity/
- iOS 接入：https://ssp.dirichlet.cn/docs/dirichlet-sdk/sdk-guide-ios/
- 第三方聚合中接入：https://ssp.dirichlet.cn/docs/third-party-mediation/
- 常见问题：https://ssp.dirichlet.cn/docs/faq/
- 合规使用说明：https://ssp.dirichlet.cn/docs/compliance/
- 个性化推荐设置：https://ssp.dirichlet.cn/docs/personalized/
- 小游戏接入广告：https://ssp.dirichlet.cn/docs/mini-program-guide/
- 资源下载：https://ssp.dirichlet.cn/docs/resource-download/
- 平台服务协议：https://ssp.dirichlet.cn/docs/agreement/
- 开发者协议：https://ssp.dirichlet.cn/docs/dev-agreement/
- 穿山甲：https://www.csjplatform.com/
- 优量汇：https://adnet.qq.com/

### 官方求助渠道
- **开发者论坛**（TapTap 论坛 g28 小游戏板块）
- **在线咨询**：开发者管理 → 右上角工单 → 创建工单

---

## 12. 与 10 个游戏方案的对应关系

本目录 `../02-游戏方案/` 中的 10 份方案，全部遵循本指南的：

- **§2 资质与备案**（无版号 + 纯 IAA 的合法落地路径）
- **§3 平台规则：审核红线**（含 §3.2 广告 10 条红线）
- **§6 广告变现：完整接入方案**（tap.* API、频控、失败兜底、合规校验）
- **§7 上架全流程**（提审流程与首发节奏）
- **§8 可选生态能力**（添加到桌面等留存杠杆）

每份游戏方案都固定 12 章，章节顺序完全一致，可横向对照：

| 章 | 标题 | 内容要点 | 对应本指南 |
|---|---|---|---|
| 1 | 概念与目标用户 | 一句话定位、目标人群画像、题材为什么在 TapTap 上成立 | §1 |
| 2 | 玩法设计 | 逐条数值参数、手感容错、新手前 3 分钟节奏 | — |
| 3 | 吸引用户的钩子 | 留存机制、传播设计、冷启动破冰点 | §8 |
| **4** | **广告变现设计 ★重点章★** | 4.0 用户为何自愿看广告 / 4.1 广告位清单 / 4.2 逐位五要素与失败兜底真值表 / 4.3 每日频控预算 / 4.4 经济平衡计算 / 4.5 十条红线自查 | **§3.2 + §6** |
| 5 | 系统架构与数据结构 | 模块划分、状态机、Worker 边界与数据契约 | §5 |
| 6 | 美术与音频需求清单 | 资源张数规格、纹理内存预算、取舍原则 | §5（性能优化） |
| 7 | 开发排期 | 按周拆分的排期表、排期风险与关键路径 | §7 |
| 8 | 宣发物料方案 | 图标/LOGO/宣传图/截图/录屏逐项规格与录制脚本、简介与开发者的话初稿 | §4 |
| 9 | 运营与首发节奏 | 对齐新游戏启 3 天窗口的上线时序、社区触达动作 | §7 + §8 |
| 10 | 风险清单与规避 | 玩法/技术/平台三类风险分级与逐条规避动作 | §2 + §3 |
| 11 | 收益测算 | 三情景推算过程、Dirichlet 配套曝光量、回本周期 | §6 |
| 12 | 立项决策摘要 | 结论（推荐/条件性推荐）+ 三条核心理由 + 前置条件清单 | — |

**十份方案的选题与本指南的匹配点**（按开发风险从低到高排序）：

| 排序 | 方案 | 为什么它适合先做 |
|---|---|---|
| 1 | 05 火柴人·命运齿轮 | 包体目标 1.35 MB、现金成本近乎为零、只有一个玩家动词（切档） |
| 2 | 01 深夜面馆 | 题材差异化最明显，文案可分散工时，广告效率 0.878 口碑最安全 |
| 3 | 08 方寸谜阵 | 全程离线、无网络依赖、包体 6.5 MB、风险结构最清晰 |
| 4 | 09 深蓝渔港 | 竖屏单手天然适配，广告效率 1.49 变现最强，需做对频控与确定性随机 |
| 5 | 07 极速狂飙 | 收入上限最高，但竞速红海，需强美术差异化 |
| — | 02/03/04/06/10 | 均推荐立项附前置条件；03 是唯一条件性推荐（宗教/迷信审核判定需书面验证） |

各方案的完整玩法、广告位、经济平衡与排期细节，请直接读 `../02-游戏方案/` 下的对应文件。

---

*文档版本：v1.1　｜　所有事实与数值均已对照官方文档核实，官方文档直链见第 11 章。*

