# TapTap CLI AI 能力参考

当前公开文档包含 10 个核心 CLI Skill。完整运行时清单以已安装 CLI 的 `taptap-cli skills list` 为准。

- 网页版: /v3/cli/#skill-reference
- Markdown: /v3/cli/skill-reference.md

| 能力 | Skill ID | 分组 | 作用域 | 主要命令数 | 确认要求 |
| --- | --- | --- | --- | --- | --- |
| [CLI 入口与路由](/v3/cli/skills/taptap-cli.md) | taptap-cli | CLI & discovery | Global → Developer → App | 0 | 无 |
| [身份与上下文定位](/v3/cli/skills/taptap-identity.md) | taptap-identity | CLI & discovery | Global / Developer / App | 7 | 无 |
| [创建游戏](/v3/cli/skills/taptap-publish-game.md) | taptap-publish-game | Application lifecycle | 开发者 | 1 | 有（创建游戏草稿前确认） |
| [资料编辑与版本发布](/v3/cli/skills/taptap-app-edit.md) | taptap-app-edit | Application lifecycle | 应用 | 18 | 有（提审与生命周期写动作） |
| [上架资质](/v3/cli/skills/taptap-qualification.md) | taptap-qualification | Application lifecycle | 应用 | 6 | 有（资质增量提审 / 撤回） |
| [包体管理与自测](/v3/cli/skills/taptap-package-management.md) | taptap-package-management | Application lifecycle | 应用 | 3 | 有（小游戏能力开通需确认） |
| [测试计划](/v3/cli/skills/taptap-test-plan.md) | taptap-test-plan | Testing | 应用 | 17 | 有（创建 / 修改 / 结束 / 批次 / 资格 / 招募等写动作） |
| [数据表现](/v3/cli/skills/taptap-dashboard-stats.md) | taptap-dashboard-stats | Operation | App | 2 | 无 |
| [图片素材库](/v3/cli/skills/taptap-asset-library.md) | taptap-asset-library | Assets | 应用 | 7 | 有（图片收录写入） |
| [玩家评价](/v3/cli/skills/taptap-player-feedback.md) | taptap-player-feedback | Community & feedback | App | 1 | 无 |
