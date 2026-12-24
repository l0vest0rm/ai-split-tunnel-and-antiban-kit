# GitHub 上线与 Topics 配置说明

确认本地文件无误后，选择要发布到的 GitHub 账号（例如 `l0vest0rm` 或 `aczure-ops`）执行以下命令推送并配置 SEO Topics：

```bash
cd /Users/mavin/Documents/ChatGPT/R2D/ai-split-tunnel-and-antiban-kit

# 1. 创建公开仓库并推送 main 分支（将 l0vest0rm 替换为目标账号或组织名）
gh repo create l0vest0rm/ai-split-tunnel-and-antiban-kit \
  --public \
  --source=. \
  --remote=origin \
  --push \
  --description "AI 双层分流规则（Clash/Mihomo/Surge/Sing-box）、Claude Code 出口守卫脚本与 55+ ChatGPT/Claude/Gemini/中转站报错码速查库"

# 2. 设置 Homepage 与高意图搜索 Topics
gh repo edit l0vest0rm/ai-split-tunnel-and-antiban-kit \
  --homepage "https://ping4u.cc/errors" \
  --add-topic clash-rules \
  --add-topic sing-box \
  --add-topic surge-rules \
  --add-topic claude-code \
  --add-topic chatgpt \
  --add-topic gemini \
  --add-topic split-tunnel \
  --add-topic ping4u

# 3. 记得把 README.md 示例中的 l0vest0rm 替换为你实际推送的账号名，并运行一次 Actions 验证
```
