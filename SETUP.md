# mrd 行情 MCP 接入配置

本插件通过 `mcp.json` 把 **Market Research Cockpit（mrd）** 的行情服务声明为 AGH 的 MCP 连接。
该服务用 **Streamable HTTP** 协议通信，**不需要 API Key**：上游把 Tencent / Sina / Eastmoney / CNBC / Binance
等公开行情源聚合成统一 schema，并做共享缓存与三层回退。

## 1. 要填的是什么

默认已经指向官方托管端点，**无需改动即可使用**：

```json
{
  "mcpServers": {
    "mrd": {
      "type": "http",
      "url": "https://mrd.hermes.cc.cd/mcp"
    }
  }
}
```

只有一个字段可能需要你填：`mcpServers.mrd.url`。

- 用官方托管端点：保持 `https://mrd.hermes.cc.cd/mcp` 不变。
- 自托管：先按上游 README 起服务（`node server/index.cjs`，默认 3000 端口），再把 url 改成你自己的
  Streamable HTTP 端点，例如 `http://127.0.0.1:3000/mcp`。
- 需要请求头时（例如放在带鉴权的反向代理后面），在该项下加 `headers` 对象，值写 `${YOUR_ENV_VAR}` 形式的
  环境变量占位符，不要把真实密钥写进文件。

## 2. 在哪里改

改**已安装插件包内的 `mcp.json`**（与本文件的 `SETUP.md`、`index.mjs` 同级），改完重新执行一次插件安装，
让 AGH 重新读取连接声明。不要改上游源码快照。

## 3. 密钥

本服务**没有 API Key**，因此不需要申请、也不需要填充任何 secret。若你的自托管部署在网关层加了鉴权，
请在网关侧生成密钥，并只以 `${ENV_NAME}` 占位符的形式写进 `mcp.json` 的 `headers`。

## 4. 启用后能用到什么

MCP 连接建立后，服务端工具在 `mrd` 命名空间下提供：

- `mcp__mrd__get_quotes`：指数 / 个股 / 商品 / 加密实时报价
- `mcp__mrd__get_boards`：行业与概念板块排名、成分股
- `mcp__mrd__get_futures`：期货主力合约与现货基差
- `mcp__mrd__get_money_flow`：主力资金净流入与板块资金曲线
- `mcp__mrd__get_news`：7×24 全球财经快讯

这些工具由 MCP 连接提供，本插件不代理、不转发、不伪造它们的返回。

## 5. 连不上怎么排查

1. 先跑本插件的只读工具 `mrd_cockpit_status`：它会打印当前生效的服务地址与排查顺序，且不发送网络请求。
2. 在 AGH 的 MCP 连接状态里看错误原文：`401` / `403` 多为网关鉴权，`404` 多为 url 少了 `/mcp` 后缀。
3. 上游对公开行情源做了三层回退与 24h 共享缓存，单源抖动通常会自动绕过；仍然失败再换网络重试。
4. 自托管时确认服务进程确实在监听，且 url 指向的是 Streamable HTTP 端点而不是面板首页。
