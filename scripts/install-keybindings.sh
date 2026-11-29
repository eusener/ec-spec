#!/usr/bin/env bash
# Junta os atalhos alt+letra de um mod ao ~/.claude/keybindings.json desta
# máquina, sem apagar os que já estão lá. Avisa se uma tecla já estiver
# ligada a outra ação e, nesse caso, mantém a sua.
#
#   scripts/install-keybindings.sh [mod]      (padrão: spec)
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
mod=${1:-spec}
example=$root/mods/$mod/keybindings.example.json
target=${CLAUDE_CONFIG_DIR:-$HOME/.claude}/keybindings.json
[ -f "$example" ] || { echo "Não achei $example" >&2; exit 1; }
command -v jq > /dev/null || { echo "Precisa do jq." >&2; exit 1; }

if [ ! -f "$target" ]; then
  cp "$example" "$target"
  echo "✔ $target criado com os atalhos do $mod."
  exit 0
fi
cp "$target" "$target.bak"

wanted=$(jq '[.bindings[] | select(.context == "Global") | .bindings] | add // {}' "$example")
jq -r --argjson want "$wanted" '
  ([.bindings[]? | select(.context == "Global") | .bindings] | add // {}) as $have
  | $want | to_entries[]
  | select($have[.key] != null and $have[.key] != .value)
  | "  ⚠ \(.key) já faz \($have[.key]); mantido (o \(.value) fica sem tecla)"' "$target"

tmp=$(mktemp)
jq --argjson want "$wanted" '
  if any(.bindings[]?; .context == "Global")
  then .bindings |= map(if .context == "Global" then .bindings = ($want + .bindings) else . end)
  else .bindings = ((.bindings // []) + [{ context: "Global", bindings: $want }])
  end' "$target" > "$tmp" && mv "$tmp" "$target"
echo "✔ Atalhos do $mod juntados em $target (cópia anterior em $target.bak)."
echo "  O Claude Code relê o arquivo sozinho; se não pegar, reinicie."
