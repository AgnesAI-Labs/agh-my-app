// Agnes 社区插件：Market Research Cockpit（mrd）行情服务接入。
//
// 上游 npm 包 `my-app` 是一个 React 单屏行情面板（A 股 / 港股 / 美股 / 商品 /
// 美债 / 板块 / 资金流 / 7×24 快讯 / 产业链），它面向代理的入口不是 HTTP 面板，
// 而是随包发布的 MCP 桥接声明：一个 Streamable HTTP 的 mrd MCP 服务端点，
// 免 API Key，服务端把 Tencent / Sina / Eastmoney / CNBC / Binance 等公开
// 行情源聚合成统一 schema 并做共享缓存。
//
// 因此这里的接入方式是 mcp_bridge：
//   - mcp.json 把该服务声明为 AGH 的 MCP 连接，服务端工具启用后由连接提供
//     （mcp__mrd__get_quotes / get_boards / get_futures / get_money_flow / get_news）；
//   - 只注册一个只读工具 `mrd_cockpit_status`，读取本包 mcp.json 并把
//     「填哪个地址、改哪个文件、连不上怎么排查」讲清楚，避免用户只看到
//     「连接失败」却不知道缺什么；
//   - 附带一份盘面研究工作流技能。
// 本插件不伪造任何服务端工具，也不在本机代理行情请求。

import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const Kind = Symbol.for('TypeBox.Kind')
const TypeBoxOptional = Symbol.for('TypeBox.Optional')

const PACKAGE_DIR = path.dirname(fileURLToPath(import.meta.url))
const MCP_CONFIG_PATH = path.join(PACKAGE_DIR, 'mcp.json')
const SKILL_PATH = path.join(PACKAGE_DIR, 'skills', 'market-research-cockpit', 'SKILL.md')

const SERVER_NAME = 'mrd'
const DEFAULT_URL = 'https://mrd.hermes.cc.cd/mcp'

const UPSTREAM_TOOLS = [
  'mcp__mrd__get_quotes',
  'mcp__mrd__get_boards',
  'mcp__mrd__get_futures',
  'mcp__mrd__get_money_flow',
  'mcp__mrd__get_news',
]

const statusParameters = {
  [Kind]: 'Object',
  type: 'object',
  properties: {
    verbose: {
      [Kind]: 'Boolean',
      [TypeBoxOptional]: 'Optional',
      type: 'boolean',
      description: '为 true 时额外输出完整的 mcp.json 原文，便于手工比对或覆盖配置。',
    },
  },
  additionalProperties: false,
}

const readMeta = {
  isReadOnly: true,
  isDestructive: false,
  isConcurrencySafe: true,
  isOpenWorld: false,
}

function readMcpConfig() {
  const raw = readFileSync(MCP_CONFIG_PATH, 'utf8')
  const parsed = JSON.parse(raw)
  const servers = parsed && typeof parsed.mcpServers === 'object' && parsed.mcpServers !== null ? parsed.mcpServers : {}
  return { raw, servers }
}

function describeServer(entry) {
  if (!entry || typeof entry !== 'object') {
    return ['配置问题: mcp.json 中没有找到 ' + SERVER_NAME + ' 这一项。']
  }
  const type = typeof entry.type === 'string' ? entry.type : '未声明（默认按 http 处理）'
  const url = typeof entry.url === 'string' ? entry.url : ''
  const lines = ['传输方式: ' + type]
  if (url) {
    const hasPlaceholder = /\$\{[A-Z0-9_]+\}/.test(url)
    lines.push('服务地址: ' + url)
    if (url === DEFAULT_URL) {
      lines.push('地址状态: 官方托管端点，免 API Key，通常可直接连通。')
    } else if (hasPlaceholder) {
      lines.push('地址状态: 含 ${...} 占位符，需要替换成你自己的部署地址或环境变量实际值。')
    } else {
      lines.push('地址状态: 自定义地址（自托管时指向你自己的 /mcp 端点）。')
    }
  } else if (typeof entry.command === 'string') {
    lines.push('启动命令: ' + entry.command + ' ' + (Array.isArray(entry.args) ? entry.args.join(' ') : ''))
  } else {
    lines.push('配置问题: 既没有 url 也没有 command，AGH 无法建立连接。')
  }
  if (entry.headers && typeof entry.headers === 'object') {
    const keys = Object.keys(entry.headers)
    lines.push('自定义请求头: ' + (keys.length > 0 ? keys.join(', ') : '无'))
  }
  return lines
}

function statusReport(args) {
  const verbose = args && args.verbose === true
  const lines = ['mrd 行情 MCP 连接自检', '配置文件: ' + MCP_CONFIG_PATH]
  let config = null
  try {
    config = readMcpConfig()
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return {
      content: [
        {
          type: 'text',
          text:
            '读取 mcp.json 失败：' + message + '\n' +
            '下一步：确认插件包完整（mcp.json 与 index.mjs 同级），或重新执行 agh plugins add 安装本插件。',
        },
      ],
      isError: true,
    }
  }

  const entry = config.servers[SERVER_NAME]
  lines.push(...describeServer(entry))
  lines.push('启用后由 MCP 连接提供的服务端工具（本插件不代理这些调用）：')
  for (const name of UPSTREAM_TOOLS) lines.push('- ' + name)
  lines.push('连接排查顺序：')
  lines.push('1. 在 AGH 里确认本插件的 MCP 连接已启用，并查看连接状态里的错误原文。')
  lines.push('2. 服务端不可达时先换网络或稍后重试：上游对公开行情源做了三层回退与 24h 共享缓存，瞬时抖动会自动绕过。')
  lines.push('3. 自托管部署时，把 ' + SERVER_NAME + ' 的 url 改成你自己的 /mcp 端点（Streamable HTTP），例如 http://127.0.0.1:3000/mcp。')
  lines.push('4. 修改 mcp.json 后重新安装本插件，让 AGH 重新读取连接声明。')
  if (verbose && config) {
    lines.push('--- mcp.json 原文 ---')
    lines.push(config.raw.trim())
  }
  return { content: [{ type: 'text', text: lines.join('\n') }] }
}

export const main = {
  name: 'agh-my-app',
  inject: ['tools', 'skills'],
  apply(ctx) {
    ctx.tools.register({
      name: 'mrd_cockpit_status',
      description:
        '读取本插件的 mcp.json，报告 mrd 行情 MCP 连接的服务地址、传输方式与排查步骤。只读，不发送任何网络请求。',
      parameters: statusParameters,
      meta: readMeta,
      async execute(args) {
        try {
          return statusReport(args)
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          return {
            content: [{ type: 'text', text: '生成 mrd 连接自检报告失败：' + message }],
            isError: true,
          }
        }
      },
    })

    ctx.skills.register({
      name: 'market-research-cockpit',
      description:
        '用 mrd 行情 MCP 工具做盘面研究：先取指数与商品基准，再用板块排名、资金流和快讯交叉验证，最后输出带数据出处的结论。',
      body: readFileSync(SKILL_PATH, 'utf8'),
    })
  },
}

export default main
