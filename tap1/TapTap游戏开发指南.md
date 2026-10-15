# TapTap 游戏开发指南（上传发布 × 广告变现 × 发行运营）

> 面向：个人/小团队开发者，目标是「做简单休闲游戏上架 TapTap，靠广告变现」。
> 事实来源：developer.taptap.cn 官方文档与 ssp.dirichlet.cn（TapADN/Dirichlet 广告联盟）官方文档，2026-10 调研。所有标注「未能确认」的条目需在后台以后台页面/客服为准。
> 本指南是方案书，不含代码实现。

---

## 0. TL;DR 决策卡

| 决策项 | 推荐 | 一句话理由 |
|---|---|---|
| 变现模式 | 免费 + 无内购 + 激励视频为主 | 无版号即不得有任何内购；广告变现是唯一无版号可行路径 |
| 发布形态 | 首选 **Android APK 常规发布**；次选 TapTap 小游戏 | APK 路径资质最轻（纯单机离线可免版号免备案），广告 SDK 支持最完整 |
| 引擎 | Cocos Creator 3.x（主）/ Unity（备） | Cocos 轻、免费、中文生态好、可同时出 APK 和小游戏包；Unity 有 TapADN 官方 unitypackage |
| 广告源 | TapADN（Dirichlet）直连起步 | 与 TapTap 同生态、个人可签约、复用 TapTap 资质；后期可上聚合 |
| 上线形态 | 「正式上线 试玩版」（无版号） | 无版号不允许内购，试玩版即可承载广告变现 |
| 首发策略 | 内部测试 → 开放式测试攒评分 → 正式首发 | 首发与首次开预约各享 3 天算法流量倾斜 |

---

## 1. 为什么选 TapTap

- **不联运、不分成、零分成**：商店本身不抽你的收入（TapTap 主打卖点，见 developer.taptap.cn/docs/store/standardies-operation/）。你的收入=广告联盟结算款。
- **对独立/小开发者友好**：编辑推荐为人工挑选、不竞价买量，明确偏好中小型独立/单机开发者（docs/store/exposure/editorschoice/）。
- **新用户冷启动扶持**：首次开放预约与首发各享 3 天算法流量倾斜；C 级（最低信用级）新游有专属流量池验证（docs/store/teaser/reserve-handbook/、docs/store/developer-credit/）。
- **测试体系完善**：内部测试→封闭测试→开放测试→正式上线 全链路，天然适配「小步快跑、边测边改」的休闲游戏打法。

代价：TapTap 用户偏核心、爱评价、评分残酷——游戏质量不够会被 6 分以下评分埋没。方案书中每个游戏的「吸引力设计」都是针对这一点。

## 2. 开发者账号与主体

来源：https://developer.taptap.cn/docs/store/ 、https://developer.taptap.cn/docs/store/standardies-operation/

- 入口 developer.taptap.cn，登录即有「**注册开发者**」（厂商名+邮箱+手机号，免审核，功能受限，仅能用创意工坊等）。
- 正式发布需「**认证开发者**」：
  - **个人主体**：厂商名称（建议「XX 工作室」）、开发者姓名、常用地址、**身份证正反面扫描件**、邮箱/手机号验证。
  - **企业主体**：另需统一社会信用代码、营业执照扫描件、认证公函（平台模板+红章，不支持电子公章，有效期 1 年需年更）。
- 认证后不可退回注册身份；认证审核约 **5–7 天**。
- 费用：官方文档未列任何入驻/认证/上架收费条款（未见「免费」字样，未能确认，实操按免费理解）。

**结论：个人身份证即可起步。** 广告结算协议明确「自然人」可为签约主体（见 §7）。

## 3. 资质与合规矩阵（中国大陆）

来源：docs/store/release/publish/agree/、docs/store/release/policy/policy-guide/、docs/store/release/policy/filing-faq/

| 游戏形态 | 版号 ISBN | ICP/APP 备案 | 防沉迷实名 | 隐私政策 |
|---|---|---|---|---|
| 不联网 + 无内购 | 不需要 | 不需要 | 需要 | 需要 |
| 联网 + 无内购 | 不需要 | **需要**（管局审核约 20 工作日） | 需要 | 需要 |
| 有内购（任意） | **必须** | 需要 | 需要 | 需要 |

要点：
- **无版号不得有任何形式内购**；无版号只能以「开放试玩 / 正式上线 试玩版」形态存在（docs/store/release/publish/create-game/）。
- **纯单机离线玩法可免版号免备案**——这是简单休闲游戏最省事的合规路径。但注意：接广告 SDK 后 App 会发起网络请求，「广告联网是否触发 APP 备案义务」官方未明说（未能确认），保守做法是本地存档+排行榜弱联网，或干脆办备案（个人可办）。
- 防沉迷/实名：接 TapTap 提供的防沉迷组件或自行接入；审核要求提供录屏证明。
- 隐私政策：必须有独立链接（不接受论坛帖承载），内容与 App 内一致、主体一致；必须披露广告 SDK（见 §8）。
- 无版号但想提前测试：可申请《测试游戏核准辅助证明》办备案，要求包名 `game.taptap.XXX`、名称「XXX（TapTap 测试版）」+独家测试协议+软著（docs/store/release/policy/filing-certificate/）。

## 4. 发布路径（两条主路径 + 一条 iOS 说明）

### 路径 A：Android APK 常规发布（主推）
来源：docs/store/release/publish/create-game/、docs/sdk/apk-upload/guide/、docs/store/release/publish/bundle/

1. 开发者后台「创建游戏」→ 常规发布 → 游玩方式「手机」→ 完善商店资料 + 资质 → 提交审核。「未发布」游戏上限 20 个。
2. 上传 **APK**（仅 APK，AAB 未见支持，未能确认）；必须 **ARM 64 位**。上传通道 `https://cloud.tapapis.cn/apk/v1/upload-params`。
3. 版本号规则：不得为 0、不得低于当前线上版本；包名不得含渠道标识/默认包名；不得使用公用证书签名；**包名上线后不可自行变更**（需工单，可能丢存档）。
4. 有版号→选「正式上线」；无版号→选「正式上线 试玩版」。
5. 首次新建版本只能选「内部测试」，过审后才解锁封闭/开放测试。
6. 审核时长：新建版本约 **1–3 天**，「+」增量更新约 **1 天**。定时发布首次须设当前时间 6 小时后。

### 路径 B：TapTap 小游戏（轻量备选）
来源：https://developer.taptap.cn/minigameapidoc/quick-start/guide/creation-improvement/

- 打包为 **zip**，首包 ≤ 60M，版本号 V x.y.z；需包内接入 TapTap 登录；小游戏有前置备案要求。
- 广告直接走 JS API：`tap.createRewardedVideoAd` / `tap.createInterstitialAd` / `tap.createBannerAd`（见 §7）。
- 优点：即点即玩、转化率高；缺点：备案/主体要求更重、能力受限。适合第二阶段复制爆款时用。

### iOS 说明
TapTap 不是 iOS 分发渠道：封闭式测试可发 TestFlight 资格（公开链接上限 1 万人），开放式测试不支持 iOS（docs/store/.../test-skills/closedbetatest/）。iOS 版要另走 App Store + 其他广告联盟（AdMob 等），不在本方案范围。

### 测试体系速查
来源：docs/store/.../test-skills/support/ 及子页

| 阶段 | 人数 | 说明 |
|---|---|---|
| 内部测试 | ≤100 | 仅名单内，不提供公开下载 |
| 早期玩法测试（篝火） | 保密投放 | 仅首页推荐+站内投放，赠 2000 元流量包 |
| 封闭式测试 | 按信用等级 S/A/B/C/D = 50万/10万/5万/1万/不支持 | 可开报名问卷、裂变邀请 |
| 开放式测试 | 不限量（Android） | 事实上就是公测首发前最后一步 |

## 5. 商店物料规格与驳回雷区

来源：docs/store/release/publish/material/、docs/store/release/publish/agree/

**物料规格（*为必填）**
- 图标*：≥512×512 px，直角 png/jpg
- 截图*：≥3 张，横屏 1280×720+ / 竖屏 720×1280+，单张 ≤4MB，方向一致，实机画面 ≥50%
- 实机录屏*（下载/试玩必填）：MP4/MOV，H.264/HEVC，≤5GB，>15s，**前 5 秒必须展示核心玩法**
- 宣传图*：16:9 ≥1920×1080；1:1 ≥1440×1440；不得缺游戏名、不得加额外文字/IP 标/极限词/时效词
- 简介*、更新日志* 必填；宣传片 16:9 可选
- 预约里程碑素材：200×200 透明 PNG ≤100KB，最多 3 档

**驳回高发点（照单自查）**
1. 无版号却有内购/计费入口（含隐藏金币商店）
2. 隐私政策链接缺失/内容或主体不一致/用论坛帖代替
3. 未接防沉迷或无录屏证明
4. 版本号=0 或倒退；包名含渠道标识；公用证书
5. 截图 <3 张、摆拍图占比>50%、以充值/抽卡画面为主
6. 录屏 <15s 或前 5s 没进核心玩法
7. 物料含第三方平台 logo/水印/导流文案
8. 广告合规问题：不得纯为展示广告做 App、不得诱导点击、广告不得无法关闭（agree 细则 1.2/1.3）

## 6. 上线节奏与 TapTap 运营打法

- **信用体系 S/A/B/C/D**（docs/store/developer-credit/）决定：测试人数上限、推送频次、评价保护 CD、流量池。新号从 C/D 起步，靠按时更新和好评养级。
- **首发三部曲**：开预约（首开享 3 天流量倾斜）→ 篝火/封闭测试攒种子用户与评价 → 首发（再享 3 天倾斜）。预约页做好 TapTap SDK「预约弹窗」唤回。
- **编辑推荐**：人工挑选不竞价；偏好中小型独立单机；提交前把详情页（图集+录屏+简介）打磨到「编辑愿意转」的水准，通过后台「申请推荐」通道（docs/store/exposure/editorschoice/）。
- **今日游戏/版更曝光**：预约、测试、首发、版更等运营节点自动获得基础曝光（docs/store/exposure/today/）——**保持 2–4 周一次的版更节奏**，每次版更都是一次免费曝光。
- 运营 SDK 组件：TapTap 登录、评价功能（禁止诱导好评！）、内嵌动态（论坛/攻略/运营位）、TapSDK 唤起更新（仅安卓）、礼包码、签到。
- 评价运营：评分 <7 分要当 bug 修；投诉需 60 分钟内响应；「游戏故障处理」通道每 60 天可用 1 次。

## 7. 广告变现接入：TapADN（Dirichlet 广告联盟）

来源：https://ssp.dirichlet.cn/docs/ 系列 + TapTap 小游戏文档。TapADN = 上海艾得蒽数字科技（TapTap 系）的广告 SDK，请求 Dirichlet 联盟广告。

### 7.1 支持的形态与场景映射
| 形态 | 适用场景 | 本方案使用度 |
|---|---|---|
| 激励视频 Reward Video | 复活/双倍奖励/额外道具/续命 | ★★★ 核心收入 |
| 插屏 Interstitial | 关卡结算后、自然断点 | ★★ 辅助 |
| 开屏 Splash | 冷启动 | ★ 小游戏/首发期用 |
| Banner | 主界面/结算页底部 | ★（伤体验，默认不用） |
| 信息流/原生 | 内容流产品 | 不使用 |
| 可玩广告 Playable | 作为联盟素材被展示 | 被动收益 |

eCPM：官方未公开数值（未能确认）；FAQ 仅说明 Bidding 按 CPM 计费、5k+ 展现数据才可靠、聚合白名单媒体 eCPM 提升可超 200%。收入估算用 §9 的公式自行标定。

### 7.2 平台与版本要求
- Android SDK：最低 **Android 5.0 (API 21)**，AAR `dirichlet_ad_5.3.0.4`
- iOS：iOS 11+，`pod 'DirichletAdSDK','~> 5.3.0.1'`
- Unity：**2019.4 LTS+（推荐 2022.3 LTS）**，`dirichlet_ad_unity_5.3.0.4.unitypackage`
- Cocos Creator：**无官方 wrapper（未能确认）**→ APK 路径需自写 Android 插件桥接，或走第三方聚合（Taku/ToBid/GroMore，见 7.5），小游戏路径直接 JS API
- TapTap 小游戏 JS：`tap.createRewardedVideoAd` 等

### 7.3 开户与接入流程（来源 ssp.dirichlet.cn/docs/ssp-guide/）
1. **确定签约主体**：复用 TapTap 开发者中心的主体资质认证信息，**两边主体必须一致**（个人对个人、企业对个人不行）。
2. 登录 Dirichlet 媒体平台（ssp.dirichlet.cn）创建账户、签开发者协议。
3. 新建「媒体」（=你的 App，填包名）。
4. 新建「推广位」（每种广告形态一个 ID：激励视频位、插屏位……测试期推广位为测试状态）。
5. 开发接入 → 后台「流量管理→测试工具」预览调试 → 媒体/推广位设「正式」+开关「开启」→ 正式投放。
6. 财务结算（见 7.6）。
- 未在商店上架的 App 也可「自助创建空白流量主」先行接入调试（FAQ 4）。

### 7.4 关键调用（伪代码级）
初始化（Android）——**必须在用户同意隐私政策之后**：
```java
TapAdConfig cfg = new TapAdConfig.Builder()
    .withMediaId(id).withMediaName(name).withMediaKey(key)
    .enableDebug(false)
    .withCustomController(customController) // 11 个隐私布尔开关，默认 true，须按授权覆盖
    .build();
TapAdSdk.init(context, cfg);
```
激励视频：
```java
tapAdNative.loadRewardVideoAd(adRequest, listener);
// onRewardVideoAdLoad → onRewardVideoCached → 展示
rewardAd.setRewardAdInteractionListener(...); // onRewardVerify 回调发奖
rewardAd.showRewardVideoAd(activity);
// 奖励校验：<30s 广告需看完 90%；>30s 广告在第 27s 回调；支持 S2S 服务端校验
```
插屏：`loadInterstitialAd → onInterstitialAdLoad → setInteractionListener → show()`。
Unity：`DirichletAdSdk.Init(config, ...)`；`LoadRewardVideoAd`；`ShowRewardVideoAutoAd`（4.2.0.1+，仅安卓）。
小游戏：`tap.createRewardedVideoAd({adUnitId}).show()`。

### 7.5 聚合（Mediation）
- TapADN 自家聚合 SDK：**Bidding + Waterfall 混合**；已支持**穿山甲、优量汇** adapter（可选爱奇艺、百青藤）；需联系 Dirichlet 商务开白名单+签授权协议。AdMob/Mintegral 未列入（未支持）。
- 反向聚合：可站在 **Taku、ToBid、TradPlus、GroMore** 里把 TapADN 当一个广告源（需开「第三方聚合平台竞价」并回传 OAID/CAID，否则不参竞）。
- 起步建议：单 TapADN 直连 → 日活 >5k 或填充率不佳时再上聚合。

### 7.6 分成与结算（ssp.dirichlet.cn/docs/dev-agreement/）
- 分成比例：协议未公开具体比例（未能确认），以媒体平台后台数据为准。
- **个人开发者可直接签约收款**（协议主体含「自然人」）。
- 周期：每自然月一周期。**起结门槛：个人累计 ≥1000 元（含税）；企业 ≥5000 元**（或连续 6 个月未达门槛统一结算）。
- 流程：每月 20 日前后台确认数据 → 寄出盖章/自然人签字结算单 + 等额**增值税专用发票**（类目「广告发布费」）→ 平台收票后 **30 个工作日**内网汇。个人无法自开增值税专票时需到税务局代开——这是个人路线最麻烦的一环，量大了建议注册个体户/个独。

### 7.7 广告合规红线（ssp.dirichlet.cn/docs/compliance/、/faq/）
1. **用户同意隐私政策后才能 init SDK**；同意前不采集、不上报、不申请敏感权限；App 在后台时不要请求广告。
2. App 隐私政策必须逐条披露：SDK 名称、运营主体、采集信息种类/目的/方式、SDK 隐私政策链接。
3. 个性化广告开关 `personal_ads_type`（0/1，Android 4.2.7.3+），需自行持久化用户选择。
4. iOS 14.5+ 拉广告前弹 ATT（`NSUserTrackingUsageDescription`）。
5. 频次：平台无硬性上限；**建议激励视频单用户每日 ≤10 次、插屏间隔 ≥2–3 分钟**。
6. 禁止：诱导点击、强制下载、虚空关闭按钮、超高灵敏摇一摇、改删素材、伪造数据刷量（违者扣款）。
7. 未成年人/教育类投放受限。

## 8. 广告点位设计通用方法论（10 个游戏方案共用）

**原则：广告必须是玩家主动发起的「价值交换」，不是打断。**
- 每个激励视频点位回答一个问题：**玩家用 30 秒换什么？** 换的东西必须在游戏内有明确价格锚点（复活=这条命的全部投入、双倍=白送一局的产出）。
- 优先级排序（休闲品类经验值，静态推断）：结算翻倍 > 复活 > 稀有奖励抽取 > 跳过/提示 > 加速挂机。
- **插屏只放在玩家情绪落袋之后**（结算页停留≥3 秒再出），绝不打断操作心流。
- 渗透率目标：激励视频日渗透 ≥25% 玩家、人均观看 2–4 次/日（超出 10 次/日边际递减且触发投诉）。
- 频控实现：本地记录每点位当日观看数与全局冷却；服务端配置表可热调（弱联网即可）。
- 冷启动期（日活 <1k）关掉所有 Banner 和开屏，保评分；评分 >7.5 后再逐步加点位。

**收入估算公式（上线后用真实数据标定）：**
`日收入 = DAU × 人均激励视频观看次数 × eCPM / 1000 × 分成比例`
休闲小游戏在国内联盟的保守假设：人均 1.5–3 次/日、eCPM ¥20–60、分成按 70–90% 估（未能确认具体比例）→ **ARPDAU ≈ ¥0.02–0.15**。10 款游戏组合、单款日活 500–5000 时，组合月收入量级约 ¥300–20000/款，用于验证「哪款值得加投」。

## 9. 引擎与发行形态决策树

```
游戏复杂度？
├─ 极简 2D（本方案 10 款全部属于此类）
│   ├─ 走 APK 常规发布 → Cocos Creator 3.x 出 Android
│   │     广告：自写 TapADN Android 插件桥（一次性投入 2–4 人日，10 款复用）
│   │     或：Cocos 社区适配的 Taku/ToBid 聚合，内含 TapADN 源
│   └─ 走 TapTap 小游戏 → Cocos Creator 小游戏构建
│         广告：tap.createRewardedVideoAd 直接可用，零桥接
├─ 稍重 3D / 需要物理手感 → Unity 2022.3 LTS
│     广告：TapADN 官方 unitypackage，最省事
└─ 两者皆可 → 默认 Cocos Creator（包体小、免费、可同出 APK+小游戏两份发行）
```
一次性基建（10 款共用）：TapADN 桥接插件、频控组件、隐私弹窗模板、防沉迷接入模板、本地存档+云备份、设置页（个性化广告开关）。

## 10. 组合策略与 90 天行动计划

**为什么做 10 款而不是 1 款**：休闲品类单款爆率是彩票，广告变现收入=Σ(小 DAU×稳定 ARPDAU)。10 款矩阵摊薄风险，且共用一套广告桥/存档/隐私模板后，每款增量成本只剩玩法本身。

- **Day 0–14**：注册 TapTap 个人认证（5–7 天审核）；同步注册 Dirichlet 媒体账户；搭好 Cocos 工程模板+TapADN 桥+隐私弹窗。
- **Day 15–35**：做第 1–2 款（选方案 01/03，玩法最收敛）。内部测试→开放式测试收 50+ 评价。
- **Day 36–60**：两款正式首发（「正式上线 试玩版」）；每 2 周版更一次蹭「今日游戏」节点曝光；申请编辑推荐。
- **Day 61–90**：按数据（D1 留存、人均广告次数、评分）砍掉尾部、给头部加内容；用已验证的桥开工第 3–5 款。
- **持续**：每款的详情页物料规格照 §5 清单交付；每款保持 4–6 周一大版本节奏。
- **合规提醒**：未上架商店前 Dirichlet 可用「空白流量主」调试；无版号阶段所有游戏严禁出现内购入口。

## 11. 风险与未确认事项清单

| # | 风险/未确认项 | 影响 | 缓解 |
|---|---|---|---|
| 1 | 「免费+仅广告」能否直接「正式上线」而非试玩版，官方未正面确认 | 低（试玩版同样可变现） | 首发统一选试玩版 |
| 2 | 接广告 SDK 的单机游戏是否触发 APP 备案 | 中 | 先咨询 TapTap 工单；保守按「需备案」预留 20 工作日 |
| 3 | TapADN 分成比例未公开 | 中 | 上线后以真实后台数据标定 §8 公式 |
| 4 | 个人收 1000 元起结+增值税专票代开麻烦 | 低 | 量大后注册个体户 |
| 5 | Cocos 无官方 TapADN 包装 | 低 | 自写一次桥全项目复用，或小游戏 JS API |
| 6 | AAB 是否支持（未见文档） | 低 | 直接传 APK |
| 7 | TapADN 填充率/eCPM 对小游戏类目实际水平 | 高 | 前两款当探针，2 周出数据再定投放 |
| 8 | TapTap 未检索到「聚光灯/创作者计划」现行文档 | 无 | 不依赖，走编辑推荐+篝火 |

## 12. 来源清单

- 开发者中心/认证：https://developer.taptap.cn/docs/store/ 、/docs/store/standardies-operation/
- 创建与上传：/docs/store/release/publish/create-game/ 、/docs/sdk/apk-upload/guide/ 、/docs/store/release/publish/bundle/
- 审核细则/物料：/docs/store/release/publish/agree/ 、/docs/store/release/publish/material/
- 资质/备案：/docs/store/release/policy/policy-guide/ 、/filing-faq/ 、/filing-certificate/
- 测试体系：/docs/store/.../test-skills/support/（含 closedbetatest、openbetatest、internaltest、gameplaytest）
- 曝光/运营：/docs/store/exposure/editorschoice/ 、/exposure/today/ 、/teaser/reserve-handbook/ 、/developer-credit/ 、/advanced-guide/review/review-management/
- 小游戏：https://developer.taptap.cn/minigameapidoc/quick-start/guide/creation-improvement/ 、dev/tutorial/open-capabilities/ad/ad/
- TapADN/Dirichlet：https://ssp.dirichlet.cn/docs/ 、/docs/dirichlet-sdk/sdk-guide/ 、/sdk-guide-ios/ 、/sdk-guide-unity/ 、/docs/dirichlet/ 、/docs/dirichlet-mediation-sdk/dirichlet-sdk-guide/ 、/docs/ssp-guide/ 、/docs/dev-agreement/ 、/docs/compliance/ 、/docs/personalized/ 、/docs/faq/ 、/docs/third-party-mediation/

*调研日期：2026-10-14。规则以平台后台实时页面为准。*
