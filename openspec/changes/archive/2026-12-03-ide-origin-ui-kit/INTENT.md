---
change: ide-origin-ui-kit
created: 2026-12-03
depends_on: []
---

# Intent: o ide vira a origem do ui-kit

## Pedido original

> prepara a change para o ide virar origem do ui-kit

Contexto da conversa (2026-12-03): depois da change `merge-glance-into-ide`, perguntei "agora os mods dependem de quais repos ?". A resposta foi que, para usar, bastam o claude-mods e o claude-spec; para publicar, o clone do claude-project-glance ainda precisa estar na máquina, porque o `check-ui-kit.sh` dos dois compara o `ui-kit.ts` com a cópia do glance. Foi sugerido fazer o ide virar a origem para cortar essa dependência.

## Problema

O plugin project-glance foi desinstalado e não é mais mantido, mas o `ui-kit.ts` dele continua sendo a origem que o release do ide e o do spec conferem. Para publicar qualquer um dos dois, o clone do claude-project-glance precisa ficar em `~/Projects/claude-mods/`. Mudar o `ui-kit.ts` exige editar um repositório aposentado, e o comentário do próprio arquivo aponta para lá.

## Objetivo

O `ui-kit.ts` do claude-ide passa a ser a origem, o spec confere a cópia dele contra o ide, e nenhum dos dois precisa mais do clone do claude-project-glance para publicar.

## Fora de escopo

- Mudar cores, glifos ou qualquer função do `ui-kit.ts` que os mods usam.
- Os arquivos de modo (`ide.mode`, `spec.mode`) e o código das funções do `ui-kit.ts` que só o glance lia (`parseMode`, `activeMode`, `MODE_MODS`, `MODE_STALE_MS`). Hoje ninguém lê esses arquivos; decidir se os painéis param de gravá-los fica para outra change. Só o comentário da seção muda, para não citar mais o glance.
- Apagar o repositório claude-project-glance ou a pasta `mods/` dele (fica para o rollback do ide 0.6.0).
- Juntar o spec ao ide.

## Critérios de sucesso

- O `ui-kit.ts` do claude-ide diz que é a origem, e o do claude-spec é uma cópia idêntica byte a byte.
- O release do spec falha quando a cópia diverge do `ui-kit.ts` do claude-ide e avisa (sem falhar) quando o claude-ide não está na máquina.
- O release do ide e o do spec funcionam com o clone do claude-project-glance fora da máquina.
- Os READMEs dos dois repositórios e a spec de origem dos tokens não citam mais o glance como origem.
- Os testes e o `claude plugin validate` do ide e do spec continuam passando.

## Premissas e restrições

- Agora mexer no spec está liberado: a pessoa pediu esta change sabendo que ela muda o check e a cópia do spec.
- A constante `GLANCE_FILE` não é usada por nenhum mod desde o ide 0.7.0 e sai do `ui-kit.ts`, junto com os comentários sobre a faixa do glance. Isso muda o arquivo nos dois mods, então os dois ganham um release patch (ide 0.7.1, spec 0.6.5), sem mudança de comportamento.
- O claude-ide e o claude-spec continuam clonados lado a lado em `~/Projects/claude-mods/`, como hoje.
- O planejamento mora em `claude-spec/openspec/`, a única raiz OpenSpec.
- Decisão da pessoa em 2026-12-03, depois da revisão: com a change publicada, o repositório claude-project-glance é arquivado no GitHub (só leitura, rollback preservado) e o clone local é apagado. O repositório não é apagado.
