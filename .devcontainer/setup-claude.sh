set -e

mkdir -p "$HOME/.claude"

cat > "$HOME/.claude/api-key-helper.sh" << 'EOF'
#!/bin/bash
echo "$MYAI168_API_KEY"
EOF
chmod +x "$HOME/.claude/api-key-helper.sh"

cat > "$HOME/.claude/settings.json" << EOF
{
  "apiKeyHelper": "$HOME/.claude/api-key-helper.sh",
  "env": {
    "ANTHROPIC_BASE_URL": "https://www.myai168.com/nccu/api/anthropic",
    "ANTHROPIC_MODEL": "claude-sonnet-5-5",
    "ANTHROPIC_DEFAULT_OPUS_MODEL": "claude-opus-5-5",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "claude-sonnet-5-5",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "claude-haiku-4-5",
    "ANTHROPIC_DEFAULT_FABLE_MODEL": "claude-fable-5-1",
    "CLAUDE_CODE_SUBAGENT_MODEL": "claude-haiku-4-5",
    "CLAUDE_CODE_DISABLE_ADVISOR_TOOL": "1"
  }
}
EOF