---
change: rename-mods-ec
created: 2026-12-03
depends_on: []
---

# Intent: os mods passam a se chamar ec-ide e ec-spec

## Pedido original

> Use a skill openspec-propose para propor uma nova change: altere o nome dos mods para ec-spec e ec-ide

Respostas da pessoa às perguntas de alcance (2026-12-03):

- "Até onde vai a troca de nome?" → **Tudo, até os repositórios**: plugins, títulos dos painéis, skills e também os repositórios e marketplaces do GitHub.
- "Os comandos de barra mudam junto?" → **Ganham o prefixo ec-**: `/ec-spec`, `/ec-projeto` e `/ec-sidebar`.

## Problema

Os mods têm nomes técnicos genéricos (`ide`, `spec`), títulos com o prefixo `claude-` (`claude-ide`, `claude-spec`) e repositórios com nomes que não batem com os mods (`claude-mods` guarda o ide). A pessoa quer uma identidade própria e única, `ec-`, em tudo o que ela vê e instala.

## Objetivo

Em toda parte (plugin instalado, painel, comandos, skills, repositório, marketplace e pastas), os mods se chamam ec-ide e ec-spec, e continuam funcionando como hoje.

## Fora de escopo

- Mudar qualquer comportamento dos painéis, das abas, das teclas ou da coleta do projeto.
- Os atalhos `ctrl+x <dígito>`: são ações do engine e não mudam.
- Reescrever as changes já arquivadas em `openspec/changes/archive/` (são histórico).
- O repositório arquivado claude-project-glance.
- A pasta-mãe `~/Projects/claude-mods/` e a pasta de runtime `$XDG_RUNTIME_DIR/claude-mods/`.
- Apagar as tags antigas (`ide-v*`, `spec-v*`).
- Refazer os prints dos READMEs, que mostram os títulos antigos: ficam para uma change de documentação (só o texto alternativo das imagens muda).

## Critérios de sucesso

- Nesta máquina estão instalados `ec-ide@ec-ide` e `ec-spec@ec-spec`, e não há mais `ide@claude-mods` nem `spec@claude-spec` nem os marketplaces antigos.
- Os painéis mostram `ec-ide` e `ec-spec` no cabeçalho e na linha recolhida.
- `/ec-spec`, `/ec-projeto` e `/ec-sidebar` funcionam, e `/spec`, `/projeto` e `/sidebar` não existem mais.
- As skills e o agente do spec são `ec-spec:intent`, `ec-spec:review` e `ec-spec:goldfish`, e as extensões das skills `openspec-*` citam esses nomes.
- Os repositórios são `eusener/ec-ide` e `eusener/ec-spec`, com clones em `~/Projects/claude-mods/ec-ide` e `~/Projects/claude-mods/ec-spec`.
- Os testes e o `claude plugin validate` dos dois mods passam, e o check do `ui-kit.ts` passa com os caminhos novos.

## Premissas e restrições

- Os nomes novos são os do exemplo da pergunta: repositórios e marketplaces `ec-ide` e `ec-spec`, e plugins com o mesmo nome do marketplace (`ec-ide@ec-ide`, `ec-spec@ec-spec`). O repositório `eusener/claude-mods`, que guarda o ide, vira `eusener/ec-ide`.
- O GitHub redireciona os endereços antigos depois de um rename, mas o nome do marketplace muda; quem tem os plugins antigos instalados precisa reinstalar. Os dois repositórios são privados, então só a pessoa usa.
- Mudar o nome do plugin muda a chave do `$.state`: os valores de sessão guardados sob `ide` e `spec` não são lidos de novo. Os mods não usam `$.store`, então nada entre sessões se perde.
- `ec-` não usa o prefixo `claude-`, que o Claude Code reserva para plugins da Anthropic.
- Para a troca funcionar, entram três coisas que a pessoa não pediu explicitamente, mas sem as quais a troca não se publica nem se instala: o salto de versão (os releases precisam de versão nova), uma mudança no `release.sh` para publicar um mod que já está commitado e cujo marketplace ainda não foi adicionado, e os comandos de passagem dos nomes antigos no README e no `update.sh`.
- A sessão em que a change é implementada começou em `~/Projects/claude-mods/`, a pasta-mãe, que não muda.
- O planejamento mora em `claude-spec/openspec/`, que passa a ser `ec-spec/openspec/` quando a pasta do clone mudar de nome.
