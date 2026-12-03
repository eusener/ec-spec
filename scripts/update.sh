#!/usr/bin/env bash
# Em qualquer máquina: traz a última versão de todos os mods deste
# repositório que estão instalados nela.
set -euo pipefail

MARKETPLACE=ec-spec
# Passagem dos nomes antigos (spec@claude-spec, até a 0.6.5): instala o novo
# antes de tirar o antigo, para a máquina nunca ficar sem o mod.
if claude plugin list --json | jq -e '.[] | select(.id == "spec@claude-spec")' > /dev/null; then
  claude plugin marketplace list --json | jq -e --arg m "$MARKETPLACE" '.[] | select(.name == $m)' > /dev/null \
    || claude plugin marketplace add "eusener/$MARKETPLACE"
  claude plugin install "ec-spec@$MARKETPLACE"
  claude plugin uninstall spec@claude-spec
  echo "✔ spec@claude-spec trocado por ec-spec@$MARKETPLACE."
fi
if claude plugin marketplace list --json | jq -e '.[] | select(.name == "claude-spec")' > /dev/null; then
  claude plugin marketplace remove claude-spec
fi
claude plugin marketplace update "$MARKETPLACE"
claude plugin list --json \
  | jq -r --arg m "@$MARKETPLACE" '.[] | select(.id | endswith($m)) | .id' \
  | while read -r plugin; do claude plugin update "$plugin"; done
echo "✔ Reinicie o Claude Code (ou rode /reload-plugins) para usar."
