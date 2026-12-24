# AI Split-Tunnel & Anti-Ban Kit · AI 精准分流规则（Clash / Surge / Sing-box）与 55+ 报错码速查

> 面向 **Claude / Claude Code / ChatGPT / Codex / Gemini / Antigravity / Cursor** 用户的最小必要分流规则库、终端出发前 IP 守卫脚本，以及按报错原串分类的防封排障速查表。
>
> **配完分流规则后第一步**：打开 **[Ping4U 零后端 IP 纯净度与分流体检](https://ping4u.cc/ip)**，用 5 秒并发实测 `ChatGPT 出口`、`Claude 出口`、`IPv6 抢跑（Happy Eyeballs）`、`WebRTC` 与 `DNS 递归归属`，确认四路一致落在支持区后再开号、登录或绑卡。

---

## 一、双层分流规则设计（为什么绝不把 Stripe / Google / Cloudflare 全塞进常驻规则？）

很多开源「全家桶规则」把 `stripe.com`、`cloudflare.com`、`google.com`、`x.com` 统统绑死在 AI 代理组上，结果导致日常付款风控冲突、普通网站异常弹盾或无谓消耗独享节点流量。本仓库采用 **严格双层隔离**：

| 规则层 | 适用时机 | 涵盖范围 | 刻意排除（防副作用） | 规则文件 |
| :--- | :--- | :--- | :--- | :--- |
| **`ai-core`（常驻必开）** | 24×7 常驻 | Anthropic / Claude（含 `s-cdn.anthropic.com`）、OpenAI / ChatGPT / Codex / Sora、Google Gemini / AI Studio / NotebookLM / Antigravity、xAI / Grok、Cursor | 严禁包含 `stripe.com`、`challenges.cloudflare.com`、`google.com`、`x.com` | [Clash/Mihomo YAML](./rules/ai-core.yaml) · [Surge/Shadowrocket `.list`](./rules/ai-core.list) · [Sing-box JSON](./rules/ai-core.sing-box.json) |
| **`ai-billing-strict`（按需临时开）** | 仅绑卡、结账、过盾或申诉期间开启 | `stripe.com`、`stripe.network`、`arkoselabs.com`、`funcaptcha.com`、`challenges.cloudflare.com` | 平时关闭，避免影响其他网站支付与验证 | [Clash/Mihomo YAML](./rules/ai-billing-strict.yaml) · [Surge/Shadowrocket `.list`](./rules/ai-billing-strict.list) · [Sing-box JSON](./rules/ai-billing-strict.sing-box.json) |

### 1. Mihomo / Clash Verge Rev（必须声明 `behavior: classical`）

```yaml
rule-providers:
  ping4u-ai-core:
    type: http
    behavior: classical
    format: yaml
    path: ./ruleset/ping4u-ai-core.yaml
    url: https://raw.githubusercontent.com/l0vest0rm/ai-split-tunnel-and-antiban-kit/main/rules/ai-core.yaml
    interval: 86400

  # 仅在绑卡、付款或过人机验证时临时启用
  ping4u-ai-billing-strict:
    type: http
    behavior: classical
    format: yaml
    path: ./ruleset/ping4u-ai-billing-strict.yaml
    url: https://raw.githubusercontent.com/l0vest0rm/ai-split-tunnel-and-antiban-kit/main/rules/ai-billing-strict.yaml
    interval: 86400

rules:
  - RULE-SET,ping4u-ai-core,AI-US-STATIC
  # - RULE-SET,ping4u-ai-billing-strict,AI-US-STATIC
```

> **终端子进程必读**：Claude Code、Codex、Antigravity 的后台 `language_server` 子进程常常不读取系统 HTTP 代理，务必开启代理客户端的 **TUN 模式** 并在本机**关闭直连 IPv6**，随后打开 **[https://ping4u.cc/ip](https://ping4u.cc/ip)** 验证无国内运营商 DNS / IPv6 泄露。

### 2. Surge / Shadowrocket / Loon

```ini
[Rule]
RULE-SET,https://raw.githubusercontent.com/l0vest0rm/ai-split-tunnel-and-antiban-kit/main/rules/ai-core.list,AI-US-STATIC
# 仅绑卡/结账/申诉时取消注释：
# RULE-SET,https://raw.githubusercontent.com/l0vest0rm/ai-split-tunnel-and-antiban-kit/main/rules/ai-billing-strict.list,AI-US-STATIC
```

### 3. Sing-box（`rule_set` v2 源码格式）

```json
{
  "route": {
    "rule_set": [
      {
        "tag": "ping4u-ai-core",
        "type": "remote",
        "format": "source",
        "url": "https://raw.githubusercontent.com/l0vest0rm/ai-split-tunnel-and-antiban-kit/main/rules/ai-core.sing-box.json",
        "download_detour": "AI-US-STATIC"
      }
    ],
    "rules": [
      { "rule_set": "ping4u-ai-core", "outbound": "AI-US-STATIC" }
    ]
  }
}
```

---

## 二、Claude Code / CLI 启动前出口 IP 守卫脚本（`hooks/claude-ip-guard.sh`）

防止笔记本切 Wi-Fi、旁路由重启或未开 TUN 导致 CLI 直接用香港/大陆 IP 裸连 Claude / OpenAI：

```bash
chmod +x hooks/claude-ip-guard.sh

# 启动 Claude Code / Codex 前做一次 2 秒快速出口校验
./hooks/claude-ip-guard.sh && claude

# 可自定义允许的出口国家（默认拦截 CN/HK/MO/RU/BY/KP/IR/SY/CU）
ALLOWED_COUNTRIES="US,JP,SG,GB,CA" ./hooks/claude-ip-guard.sh
```

脚本会检查当前终端的 IPv4（及可选 IPv6）公网落地国家，一旦命中受限地区或双栈地区不一致立即中止并输出排查指引。

---

## 三、AI 高频报错码速查表（自动同步自 Ping4U 报错词典）

> 粘贴完整英文报错日志实现 1 秒本地匹配诊断，请直接使用 **[Ping4U AI 报错码速查大全（`https://ping4u.cc/errors`）](https://ping4u.cc/errors)**。下表由 `scripts/refresh.mjs` 自动同步自 `https://ping4u.cc/errors/index.json`：

<!-- AUTO-ERRORS:START -->
> 共收录 **58 条** 高频 AI 报错（更新时间：`2026-12-24`），支持粘贴完整英文日志 1 秒在线诊断：**[打开 Ping4U AI 报错速查工具 →](https://ping4u.cc/errors)**

### 额度、限流与降智（10 条）

| 报错原串 / 代码 | 适用产品 | 是否封号 | 一句话定性与速修 | 详细排障页 |
| :--- | :--- | :--- | :--- | :--- |
| `Subscription Sharing usage limit` | ChatGPT / Codex | 非封号 · 共享额度耗尽 | 通过 ChatGPT 订阅 OAuth 接入第三方工具/CLI 的共享额度池耗尽，等重置或切 API Key | [查看实操 SOP →](https://ping4u.cc/article/error-chatgpt-subscription-sharing-usage-limit) |
| `429 insufficient_quota` | OpenAI API / Codex | 非封号 · API 预付余额或月限额归零 | API 账户预付 Credits 用完、未绑卡或触发组织月预算硬顶，与 ChatGPT Plus 订阅不互通 | [查看实操 SOP →](https://ping4u.cc/article/codex-credits-balance) |
| `429 rate_limit_error / concurrency limit exceeded` | OpenAI / Claude / 中转站 | 非封号 · RPM / TPM / 并发速率上限 | 单分钟请求数（RPM）、Token 吞吐（TPM）或并发数触达当前 Tier / 中转分组上限，需降并发或退避重试 | [查看实操 SOP →](https://ping4u.cc/article/error-429-rate-limit-concurrency-exceeded) |
| `529 overloaded_error` | Claude / Claude Code | 非封号 · Anthropic 服务端瞬时过载 | Anthropic 官方推理集群瞬时过载，等待 1–3 分钟自动重试或暂切备用模型 | [查看实操 SOP →](https://ping4u.cc/article/error-claude-529-overloaded) |
| `Your credit balance is too low` | Claude / Claude Code | 非封号 · 误走 API 计费或 Console 余额不足 | Anthropic Console 预付余额不足，或已买 Pro/Max 却因残留 ANTHROPIC_API_KEY 误走按量计费 | [查看实操 SOP →](https://ping4u.cc/article/claude-code-subscription-login) |
| `Claude usage limit reached (5-hour / Weekly)` | Claude / Claude Code | 非封号 · 订阅周期配额耗尽 | Claude Pro / Max 5 小时窗口或每周总配额耗尽，检查缓存失效、切档或备用按量通道 | [查看实操 SOP →](https://ping4u.cc/article/claude-code-usage-limit) |
| `400 'disabled' is not supported with 'gpt-6.3-astra'` | Codex / ChatGPT | 风控标记 · 账号可能已被静默路由至降级池 | Codex 实测探针返回 400 或拒收原生音频，提示请求已被 OpenAI 风控静默路由至降级模型池 | [查看实操 SOP →](https://ping4u.cc/article/chatgpt-rate-limit-downgrade-fix-2026) |
| `429 RESOURCE_EXHAUSTED` | Gemini / Antigravity | 非封号 · 配额池或免费层限速触顶 | Gemini API 免费层 RPM/RPD 触顶，或 Google AI Pro/Ultra 单一池高频耗尽 | [查看实操 SOP →](https://ping4u.cc/article/setup-gemini-and-antigravity) |
| `Selected model is at capacity` | ChatGPT | 非封号 · 疑似账号临时限流标记 | 账号被标记限流或算力拥挤，建议清理异地活跃会话并重开 2FA | [查看实操 SOP →](https://ping4u.cc/article/error-chatgpt-selected-model-at-capacity) |
| `5 小时额度缩水 / 明显降智` | ChatGPT / Codex | 非封号 · 脏 IP / 异常会话触发降级路由 | 共享脏 IP 或多端异常会话触发风控降级，排查活跃设备与固定出口 | [查看实操 SOP →](https://ping4u.cc/article/chatgpt-rate-limit-downgrade-fix-2026) |

### CLI、OAuth 与中转站（14 条）

| 报错原串 / 代码 | 适用产品 | 是否封号 | 一句话定性与速修 | 详细排障页 |
| :--- | :--- | :--- | :--- | :--- |
| `403 TOS_VIOLATION` | Antigravity / Gemini CLI | 高危 · 单产品/服务违规停用 | 使用第三方反代、Magpie 或非官方桥接调用触发服务停用 | [查看实操 SOP →](https://ping4u.cc/article/error-403-tos-violation-antigravity) |
| `403 Client not allowed` | Claude Code / 中转站 | 非封号 · 中转网关请求头拦截 | 客户端升级后中转网关校验请求头或 UA 拦截，非个人号封禁，附四维模型验真 | [查看实操 SOP →](https://ping4u.cc/article/error-claude-code-relay-403-client-not-allowed) |
| `401 invalid_api_key / authentication_error` | OpenAI / Claude / 中转站 | 非封号 · 密钥或鉴权头配置不匹配 | 环境变量写错、Key 与 Base URL 不配套，或 Anthropic/OpenAI 鉴权头格式搞混 | [查看实操 SOP →](https://ping4u.cc/article/error-relay-401-invalid-api-key-conflict) |
| `400 context_length_exceeded / prompt is too long / Unterminated string` | ChatGPT / Claude Code / Codex / 中转站 | 非封号 · 单次请求上下文超限或响应截断 | 对话历史、工具输出超出模型窗口上限，或中转网关截断长 JSON 响应导致解析失败 | [查看实操 SOP →](https://ping4u.cc/article/error-400-context-length-exceeded-truncated) |
| `refresh_token_reused / OAuth token expired` | Codex CLI / Claude Code | 非封号 · 本地 OAuth 刷新令牌冲突或过期 | 多终端/多机器复制同一份 auth.json 触发令牌轮换冲突，或本地会话过期需重新授权 | [查看实操 SOP →](https://ping4u.cc/article/claude-code-subscription-login) |
| `502 / 503 / 504 Upstream / Gateway Timeout` | API 中转站 / 代理链路 | 非封号 · 上游渠道或网关超时 | 中转站上游池断流、无可用渠道，或长推理流式输出超过代理/网关读取超时 | [查看实操 SOP →](https://ping4u.cc/article/ai-api-relay-rate-benchmark-and-subscription-price-guide) |
| `model_not_found / model_not_allowed` | OpenAI / Claude / 中转站 | 非封号 · 模型 ID 拼写或渠道分组权限不匹配 | 请求的模型名称已下线/拼错、OpenAI 组织未完成验证，或中转站 Key 分组未勾选该模型 | [查看实操 SOP →](https://ping4u.cc/article/error-claude-code-relay-403-client-not-allowed) |
| `Claude Code 仍在消耗 API 余额` | Claude Code | 非封号 · 本地环境变量优先级覆盖订阅 | 环境变量残留 ANTHROPIC_API_KEY，需清理后执行 /logout 与 /login | [查看实操 SOP →](https://ping4u.cc/article/claude-code-subscription-login) |
| `400 Invalid signature in thinking block` | Claude Code / 中转站 | 非封号 · Extended Thinking 签名被中转篡改或跨模型混传 | 会话中途切模型/切上游池，或中转站清洗/改写了 Anthropic 思考块签名字段，/clear 重开即可脱困 | [查看实操 SOP →](https://ping4u.cc/article/error-claude-400-invalid-signature-thinking-block) |
| `Connection failed / sslv3 alert handshake failure (Cursor HTTP/2)` | Cursor / IDE 代理 | 非封号 · HTTP/2 长连接与代理/中转网关兼容性故障 | Cursor 默认走 HTTP/2 遇透明代理或部分中转网关握手失败，设置中开启 Disable HTTP/2 即可秒修 | [查看实操 SOP →](https://ping4u.cc/article/error-cursor-connection-failed-disable-http2) |
| `OAuth error: Invalid code / macOS Keychain 凭证不可写` | Claude Code | 非封号 · OAuth 回调超时、代理不一致或系统钥匙串锁定 | SSH/无头终端钥匙串锁定、浏览器与终端代理出口不一致，或粘贴授权码超时失效 | [查看实操 SOP →](https://ping4u.cc/article/error-claude-code-oauth-invalid-code-keychain) |
| `Agent Terminated due to error (Trajectory ID)` | Google Antigravity | 非封号 · 子进程代理断流、上下文超限或旧版缓存异常 | Antigravity 执行中途抛出 Agent Terminated，多为 language_server 未走 TUN、长会话超限或上游瞬时抖动 | [查看实操 SOP →](https://ping4u.cc/article/error-antigravity-agent-terminated) |
| `stream disconnected before completion / ETIMEDOUT / ECONNRESET` | Codex / Claude Code / 中转站 | 非封号 · 长连接 SSE 流式传输中途中断 | 长思考等待首字超时、代理节点丢包重置连接，或中转站 Nginx/CDN 读取超时掐断 SSE 流 | [查看实操 SOP →](https://ping4u.cc/article/error-stream-disconnected-timeout) |
| `402 insufficient_balance / insufficient_user_quota` | API 中转站 | 非封号 · 单枚令牌额度封顶、预扣倍率门槛或分组池枯竭 | 中转站账户总余额明明还有钱却报 402/额度不足，排查单 Key 限额、长上下文预扣与分组倍率 | [查看实操 SOP →](https://ping4u.cc/article/error-relay-402-insufficient-balance-token-quota) |

### 封号、停用与申诉（10 条）

| 报错原串 / 代码 | 适用产品 | 是否封号 | 一句话定性与速修 | 详细排障页 |
| :--- | :--- | :--- | :--- | :--- |
| `account_deactivated / 账户已停用` | ChatGPT / Codex | 高危 · 需区分永久停用与 24h 临时停权 | 区分临时环境异常、24h 临时停权与正式停用，正式停用走 OpenAI 帮助中心申诉表 | [查看实操 SOP →](https://ping4u.cc/article/error-chatgpt-account-deactivated-appeal) |
| `This service has been disabled` | Antigravity | 高危 · 单产品禁用（未封 Google 主号） | 单产品权限被停用（未封 Google 主号），可填专用申诉表恢复 | [查看实操 SOP →](https://ping4u.cc/article/error-antigravity-service-disabled-appeal) |
| `Verification Portal / Claude 弹 KYC` | Claude | 高危 · 身份核验，中国护照通过后极易秒封 | 高风险 IP 或虚拟卡触发身份核验，使用中国护照通过后极易秒封 | [查看实操 SOP →](https://ping4u.cc/article/error-claude-verification-portal-kyc) |
| `Your account has been disabled` | Claude | 高危 · 自动风控封禁，可申请人工复核 | 触发 Sift / 指纹或 IP 暴露自动封禁，可申请人工日志复核 | [查看实操 SOP →](https://ping4u.cc/article/claude-account-appeal) |
| `We've made a final decision` | Claude / ChatGPT | 终局封禁 · 务必立刻手动取消商店自动续费 | 申诉终审维持封禁，若走 App Store 订阅需手动取消续费并申请退款 | [查看实操 SOP →](https://ping4u.cc/article/error-claude-final-decision-cancel-refund) |
| `疑似跟多个账号一起创建` | Google | 高危 · 灰产批量号/学生认证连坐停用 | 灰产批量学生认证或同节点批量起号引发连坐封禁 | [查看实操 SOP →](https://ping4u.cc/article/error-google-created-with-multiple-accounts) |
| `Claude Code 换新号仍两天被封` | Claude Code | 高危 · 本地残留身份信号连坐新号 | 本地残留旧账号身份配置信号，上新号前需清理本地认证缓存 | [查看实操 SOP →](https://ping4u.cc/article/error-claude-code-new-account-banned-cleanup) |
| `Unable to load conversation / 无法加载对话` | ChatGPT | 预警前兆 · 趁会话尚存立刻导出备份 | 会话尚存时立即前往 Settings → Data controls → Export data 导出备份 | [查看实操 SOP →](https://ping4u.cc/article/error-chatgpt-unable-to-load-conversation-export) |
| `Your workspace has been deactivated` | ChatGPT Business (原 Team) / Codex | 工作区停用 · 个人账号通常未封但易被白屏锁住 | 低价 Team/Business 拼车工作区翻车停用导致登录白屏卡死，区分个人号存亡与 Codex 解绑脱困 | [查看实操 SOP →](https://ping4u.cc/article/error-chatgpt-workspace-deactivated) |
| `Your organization has been disabled / OAuth subscription disabled` | Claude Code | 分场景 · 管理员策略禁连或组织账号被封禁 | Claude Code OAuth 登录时提示组织已停用或禁用订阅接入，需区分团队管理员策略与组织封禁 | [查看实操 SOP →](https://ping4u.cc/article/error-claude-code-oauth-organization-disabled) |

### 网络、地区与定位（8 条）

| 报错原串 / 代码 | 适用产品 | 是否封号 | 一句话定性与速修 | 详细排障页 |
| :--- | :--- | :--- | :--- | :--- |
| `403 unsupported_country_region_territory` | ChatGPT / Claude / CLI | 非封号 · 实际请求出口落在受限地区 | 节点落在香港/大陆/俄罗斯等非支持区，或终端子进程未走系统代理导致真实 IP 漏出 | [查看实操 SOP →](https://ping4u.cc/article/ai-region-not-supported-split-tunneling-ip-guide) |
| `Cloudflare 403 / Error 1010 / Blocked` | ChatGPT / Claude / 中转站 | 非封号 · 边缘 WAF 拦截当前节点或指纹 | 接口返回 HTML 而不是 JSON，多为共享机场脏 IP 或异常 UA 触发 Cloudflare 边缘拦截 | [查看实操 SOP →](https://ping4u.cc/article/chatgpt-claude-ip-purity-dns-webrtc-leak-check) |
| `Google 地区不可用 / Unsupported country` | Gemini / Antigravity | 非封号 · Google 账号归属地区锁死 | 挂美区节点仍提示不可用，多为 Google 账号关联地区锁在中国区 | [查看实操 SOP →](https://ping4u.cc/article/error-google-account-region-not-available) |
| `DNS 泄露返回国内运营商` | Claude / ChatGPT | 高危环境隐患 · 直接暴露真实归属地 | 分流未接管 DNS 或旁路由重启断连裸奔，直接暴露真实电信/联通 IP | [查看实操 SOP →](https://ping4u.cc/article/chatgpt-claude-ip-purity-dns-webrtc-leak-check) |
| `客户端位置权限暴露国内定位` | ChatGPT / Codex | 环境隐患 · 易诱发降智与地区风控 | 客户端更新后默认开启位置服务，需在设置→数据管理中手动关闭 | [查看实操 SOP →](https://ping4u.cc/article/error-chatgpt-client-location-leak) |
| `This account isn't eligible to use Google AI` | Gemini / Google AI Pro | 非封号 · 账号类型 / 年龄 / 归属国资格未满足 | Workspace 企业/教育号、未成年年龄设置、家庭组冲突或账号归属国不在支持列表 | [查看实操 SOP →](https://ping4u.cc/article/error-google-ai-account-not-eligible) |
| `App unavailable in your region / Claude isn't available` | Claude / Claude Code | 非封号 · 出口 IP / IPv6 / 子进程落入受限地区 | Claude 网页、App 或 CLI 检测到香港/大陆/受限区出口，或 IPv6/DNS 旁路漏出真实来源 | [查看实操 SOP →](https://ping4u.cc/article/error-claude-unavailable-in-your-region) |
| `Unusual activity has been detected from your device` | ChatGPT / Codex | 多为假封号 · 脏 IP / 浏览器指纹 / 扩展触发软拦截 | 共享脏 IP、高频切换节点、浏览器魔改扩展或 PoW 校验失败触发临时软拦截，并非永久封号 | [查看实操 SOP →](https://ping4u.cc/article/error-chatgpt-unusual-activity-detected) |

### 登录、验证与 2FA（8 条）

| 报错原串 / 代码 | 适用产品 | 是否封号 | 一句话定性与速修 | 详细排障页 |
| :--- | :--- | :--- | :--- | :--- |
| `Claude 短信 2FA 无法发码 / 登录锁死` | Claude / Claude Code | 高危 · 短信通道故障导致账号锁死 | 开启纯短信 2FA 后登录提示无法发码，网页端与 Claude Code 同时卡死，客服文档写明不能代关 | [查看实操 SOP →](https://ping4u.cc/article/wiki-04-login-access) |
| `invalid_grant / OAuth access restricted` | Gemini / Antigravity | 非主号封禁 · 授权已撤销或本机时间/地区异常 | Google OAuth 令牌过期/被撤销、系统时钟偏移，或账号地区受限导致客户端授权回调失败 | [查看实操 SOP →](https://ping4u.cc/article/error-google-account-region-not-available) |
| `phone_suspended` | ChatGPT | 高危 · 接码号段连坐拦截 | 接码平台的号码曾关联被封账户，需换干净号码或改用 2FA | [查看实操 SOP →](https://ping4u.cc/article/error-chatgpt-phone-suspended) |
| `244444 / 96831 海外短号短信` | Google / Gemini | 高危 · +86 无法上行发送易死循环 | 异常登录触发反向国际短信验证，+86 手机号默认拦截导致死循环 | [查看实操 SOP →](https://ping4u.cc/article/error-google-sms-244444-96831) |
| `Google 强制扫码安全验证` | Google / Gemini | 非封号 · 设备与出口一致性核验 | 新设备或节点跳变触发手机扫码，需保持电脑与手机公网出口一致 | [查看实操 SOP →](https://ping4u.cc/article/error-google-qr-code-verification) |
| `手机端 ChatGPT 一直白屏卡 Logo` | ChatGPT App | 多为假封号 · 客户端缓存或节点握手异常 | 多为客户端缓存或节点握手卡死（假封号），网页版能登即说明账号正常 | [查看实操 SOP →](https://ping4u.cc/article/error-chatgpt-app-white-screen-stuck-logo) |
| `There was an error logging you in` | Claude | 分场景 · 浏览器缓存/脏 IP 拦截或登录前风控拒入 | Claude 网页端邮件魔链或 Google 快捷登录循环失败，先排 Cookie/扩展/脏 IP，再核对是否已被停用 | [查看实操 SOP →](https://ping4u.cc/article/error-claude-there-was-an-error-logging-you-in) |
| `Your account cannot be created at this time` | Apple ID / App Store | 非封号 · Apple 注册环境/邮箱/手机号频控拦截 | 注册美区/外区 Apple ID 网页被拦截，多为脏代理、高风险邮箱或手机号绑定超限，可走实操绕过路径 | [查看实操 SOP →](https://ping4u.cc/article/error-apple-id-cannot-be-created-at-this-time) |

### 支付、内购与家庭组（8 条）

| 报错原串 / 代码 | 适用产品 | 是否封号 | 一句话定性与速修 | 详细排障页 |
| :--- | :--- | :--- | :--- | :--- |
| `Your card has been declined` | ChatGPT / Claude | 非封号 · 支付风控拒付（连试多次易连坐账号） | 卡段风控或账单地址与出口 IP 不一致，可改走美区 Apple 礼品卡内购 | [查看实操 SOP →](https://ping4u.cc/article/chatgpt-claude-payment-guide) |
| `已扣款但仍显示 Free 免费版` | ChatGPT / Claude | 非封号 · 账号错绑或商店回执未同步 | 核对购买邮箱与登录账号是否一致，iOS 内购可在客户端点恢复购买 | [查看实操 SOP →](https://ping4u.cc/article/chatgpt-plus-missing) |
| `Apple ID 72 小时安全审核 / 账号锁定` | App Store 内购 | 高危支付风控 · 审核期强登会直接封 Apple ID | 跨区礼品卡充值审核期切忌用指纹浏览器强登，否则直接触发苹果封号 | [查看实操 SOP →](https://ping4u.cc/article/error-apple-id-72-hour-security-review) |
| `无法加入 Google 家庭组 / 国家不一致` | Google AI Pro / Ultra | 非封号 · 付款资料国家与 12 月换组硬限制 | 主号与成员支付资料国家不匹配，且 12 个月内仅允许切换一次家庭组 | [查看实操 SOP →](https://ping4u.cc/article/error-google-family-group-country-mismatch) |
| `非土区账号订土区 Ultra 权益不到账` | Gemini / Antigravity | 非封号 · 账号区与内购区跨区冲突 | Google 账号地区与 Apple 内购区不一致触发限制，Antigravity 仍显示初始套餐 | [查看实操 SOP →](https://ping4u.cc/article/error-google-ai-ultra-cross-region-not-synced) |
| `OR-CCSEH-21 / OR-HDT-01 / OR-FGEMF-20` | Google Play / Gemini | 非封号 · Google 付款资料风控锁死（切忌连刷） | Google Play 跨区锁卡或付款资料国家与 IP 冲突，需清多国付款资料并静置 24–72h | [查看实操 SOP →](https://ping4u.cc/article/error-google-play-or-ccseh-21-hdt-01) |
| `Your Purchase Could Not Be Completed` | App Store 内购 | 非封号 · App Store 账户交易保护拦截 | 美区/外区 Apple ID 礼品卡内购被风控拦截，检查免税州税差与账户养号状态，联系苹果客服放行 | [查看实操 SOP →](https://ping4u.cc/article/error-app-store-purchase-could-not-be-completed) |
| `We are unable to authenticate your payment method` | ChatGPT / Claude (Stripe) | 非封号 · Stripe 3DS 挑战或 Radar 风险拦截 | Stripe 3DS 验证弹窗被拦截、无痕/插件阻断校验脚本，或发卡行/代理 IP 命中 Radar 高分 | [查看实操 SOP →](https://ping4u.cc/article/error-stripe-unable-to-authenticate-payment-method) |
<!-- AUTO-ERRORS:END -->

---

## 四、防封避坑与跨端工作流延伸资源

- **[Ping4U 零后端 IP 纯净度与分流体检](https://ping4u.cc/ip)**：5 秒核对 ChatGPT / Claude / Cloudflare / IPv6 / WebRTC / DNS 六路一致性（不存储用户 IP）。
- **[海外 AI 防封避坑指南（11 章体系）](https://ping4u.cc/article)**：覆盖网络环境、注册改区、美区礼品卡、登录防锁死、账号安全、降智恢复、中转站与申诉退款。
- **[Ping4U（R2D Code 客户端）](https://ping4u.cc/ping4u/)**：免费 Rust + GPUI 原生跨端 Coding Agent 工作空间，手机端到端加密续接电脑本机 Claude Code / Codex / OpenCode，避免跨设备切 IP 与拷贝 `auth.json` 触发风控。

---

## 本地校验与刷新

```bash
# 从 Ping4U 报错库刷新 README 速查表并校验 6 份分流规则文件
node scripts/refresh.mjs

# 运行完整规则与词典单测
node --test scripts/refresh.test.mjs

# 校验 Shell 守卫脚本语法
bash -n hooks/claude-ip-guard.sh
```

---

## License

[MIT](./LICENSE)
