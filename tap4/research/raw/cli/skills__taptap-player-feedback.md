# TapTap CLI Skill: 玩家评价

查询玩家留在评价里的内容：评分、正文、配图、作者，以及每条评价下的回复，可按评分、时间、关键字和是否已互动筛选。

- 网页版: /v3/cli/#skill-taptap-player-feedback
- Markdown: /v3/cli/skills/taptap-player-feedback.md

## 摘要

| Skill ID | 分组 | 类型 | 作用域 | 主要命令数 | 确认要求 |
| --- | --- | --- | --- | --- | --- |
| taptap-player-feedback | Community & feedback | 只读数据 | App | 1 | 无 |

## 行为与边界

`player-feedback list-player-reviews` 每次查询一页评价，返回正文、配图、作者和该评价下的回复，可按评分、时间范围、关键字和是否已互动筛选；关键字只匹配正文，不匹配作者昵称。该能力只读，回复、处理或删除评价需要到开发者中心操作；评分趋势、好评率和评分分布属于「数据表现」，不在这个能力里。

三点容易误解的地方
- 默认只覆盖最近 1 个月更新过的评价：要看更早的评价，先说明时间范围。
- 「好评」的口径不同：筛选项里的好评指 3 星及以上，和开发者后台的统计口径不一致，想要 4–5 星直接说星级。
- 评价数量多时会分段查询再汇总：会说明本次覆盖的范围，不会把「这一页没有」当成「没有评价」。

## 能力摘要

- 评分、正文、配图、作者、评价时间。

- 评价下的回复、回复条数、官方是否回复。

- 按评分 / 时间 / 关键字 / 是否已互动筛选，关键字只匹配正文。

## 你可以这样问

- 这个游戏最近的玩家评价都在说什么？

- 我想看看差评，玩家主要反馈了哪些问题？

- 有玩家在评价里提到某个具体问题吗？

## 示例

```bash
taptap-cli skills read taptap-player-feedback
taptap-cli schema player-feedback list-player-reviews
taptap-cli player-feedback list-player-reviews --dev-id <developerId> --app-id <appId> \
  --data '{"score":"negative","page":1,"page_size":20}'
taptap-cli player-feedback list-player-reviews --dev-id <developerId> --app-id <appId> \
  --data '{"keyword":"卡顿","examined":false,"page":1,"page_size":20}'
```

## 用户可见输出边界

说明覆盖的时间范围、本次条数、评分与正文要点、是否已互动、官方是否回复；不展示评价编号、用户编号等内部标识，也不把游戏时长和设备信息当成统计结论。配图只给链接。

## 主要命令

| 命令 | 类型 | 说明 | 输入 | 输出 | 注意事项 |
| --- | --- | --- | --- | --- | --- |
| player-feedback list-player-reviews | 只读 | 查询玩家评价正文、配图、作者与回复 | 评分、时间范围、关键字、是否已互动、排序（都可选） | 评价列表、评价总数、每条评价的回复 | 默认只覆盖最近 1 个月更新过的评价；「好评」指 3 星及以上 |

## 相关能力

- 数据表现 — 评分趋势、好评率与评分分布属于运营指标。

- 回复、处理或删除评价 — CLI 不支持写，需到开发者中心操作。
