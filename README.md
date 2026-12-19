# agh-my-app

AGH 社区插件：把 **Market Research Cockpit（mrd）** 的实时行情服务接入 AGH。

上游 `my-app` 是一个单屏行情面板（A 股 / 港股 / 美股 / 商品 / 美债 / 板块 / 资金流 / 7×24 快讯 / 产业链），
它面向代理的入口是一个 **Streamable HTTP、免 API Key** 的 MCP 服务。本插件用 `mcp.json` 声明该连接，
并附带一份盘面研究工作流技能。

## 内容

| 文件 | 作用 |
| --- | --- |
| `mcp.json` | 声明 `mrd` MCP 连接（`type: http`，默认指向官方托管端点） |
| `index.mjs` | 注册只读工具 `mrd_cockpit_status` 与技能 `market-research-cockpit` |
| `SETUP.md` | 中文配置说明：改哪个字段、在哪改、怎么排查 |
| `skills/market-research-cockpit/SKILL.md` | 取数顺序与输出要求 |

## 安装与配置

见 [SETUP.md](SETUP.md)。默认配置无需填写任何密钥即可使用。

## 提供的 AGH 表面

- 工具：`mrd_cockpit_status`（只读、无网络请求，读取 `mcp.json` 并给出排查步骤）
- 技能：`market-research-cockpit`
- MCP 连接 `mrd` 启用后，服务端工具在 `mcp__mrd__*` 命名空间下可用

## 许可

MIT，见 [LICENSE](LICENSE)。上游项目同样以 MIT 发布。
