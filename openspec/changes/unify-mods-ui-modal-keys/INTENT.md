---
change: unify-mods-ui-modal-keys
created: 2026-12-02
depends_on: []
---

# Intent: UI profissional e teclado modal nos mods claude-ide, claude-spec e project-glance

## Pedido original

> analise os lplugins da pasta e proponha uma atualização onde o layout, funcionaliddes, informaçoes , e recursos sejam melhor distribuidos na interface , sobre as cores deve seguir o as cores do glance [Image #1], quero um UI profissional que mantenha os recursos existentes e melhore a forma de utilizalos
>
> Desejavel:
> melhor navegaçao dentro dos mods com o teclado
> estilo vim , onde tem o modo normal e modo code onde interajo com o mod e as teclas de atalho ficam presa nesse modo
>
> me entreviste com o AskQuestionUser tool para clarificar

A imagem anexada mostra o claude-spec aberto ao lado do claude-ide. O cabeçalho tem abas com prefixos `5:` `6:` `a:` `7:`, a mensagem de erro do `openspec list --json` não traz ação útil e a legenda fixa ocupa três linhas de `alt+`. Embaixo fica a faixa do project-glance (régua `── projeto ──`, tons `claude`/`subtle`, acentos roxo, azul e âmbar).

Decisões tomadas na entrevista (2026-12-02):

- Escopo: os três mods (claude-ide, claude-spec, project-glance).
- A change mora em `claude-spec/openspec`.
- Cores: os tokens semânticos do tema do Claude Code, como o glance usa (`claude`, `subtle`, `success`, `warning`, `error`), mais os três acentos fixos do glance. O tema global do Claude Code continua seguindo o Omarchy, separado dos painéis.
- Modos: NORMAL é o prompt; CODE é o painel com o foco. No CODE, as teclas soltas ficam presas no mod até `esc`.
- Atalhos `alt+` reduzidos ao mínimo: um por mod para entrar no CODE, mais os de troca de aba. As demais ações ficam só no CODE.
- Teclas do CODE no estilo vim unificado: `j`/`k`/`h`/`l`, `g` alterna entre topo e fim, `1`–`9` trocam de aba, `0` mostra a ajuda, `f` filtra, `r` atualiza, e as ações por letra mnemônica são iguais nos mods sempre que possível.
- Interface: cabeçalho e abas limpos, legenda contextual, estados vazios e de erro úteis, e indicador de modo no painel e na status line.
- Glance: um chip com o mod em CODE, a paleta e os ícones exportados como fonte comum, e a remoção da informação que ide e glance mostram em duplicidade.

## Problema

Os dois painéis (claude-ide e claude-spec) cresceram cada um no seu ritmo. Eles usam paletas diferentes da faixa do glance (ciano e rosa do Omarchy contra os tokens do Claude Code), cabeçalhos com prefixos de tecla misturados aos rótulos e legendas fixas de várias linhas cheias de `alt+letra`. São mais de 25 atalhos espalhados no `keybindings.json`, e as letras mudam de um mod para outro (`j`/`k` no ide, `i`/`k` no spec). Navegar pelo teclado exige decorar atalhos que roubam ações do engine. Erros como "não consegui rodar `openspec list --json`" não dizem a causa nem o que fazer. Branch e "limpo" aparecem três vezes (glance, status line do ide, cabeçalho do ide).

## Objetivo

Os três mods com uma linguagem visual única, a do glance, e um jeito de usar só pelo teclado, previsível e modal no estilo vim, sem perder nenhum recurso que existe hoje.

## Fora de escopo

- Recursos novos de domínio: nenhuma operação git ou OpenSpec que não exista hoje. A única exceção é o filtro (`f`), que só melhora o uso.
- Mudar o tema global do Claude Code ou o vínculo dele com o Omarchy.
- Um modo de teclado que capture teclas fora do que a API de mods permite (shift, símbolos, captura total por `Client`).
- Juntar os três mods num plugin só ou mudar a forma de distribuir e publicar cada um.
- O app desktop e o mobile além do que já funciona hoje.

## Critérios de sucesso

- Cada recurso que existe hoje nos três mods continua acessível; o inventário de recursos antes e depois bate.
- Painéis e faixa usam só os tokens semânticos e os três acentos do glance; nenhuma cor da paleta Omarchy é pintada direto nos painéis.
- Um `alt+` por mod entra no modo CODE desse mod. No CODE, `j`/`k`/`h`/`l`, `g`, `1`–`9`, `0`, `f` e `r` fazem a mesma coisa nos dois painéis, e `esc` volta ao prompt (NORMAL).
- O modo atual (NORMAL ou CODE, e de qual mod) aparece no painel, na status line e no chip do glance.
- O `keybindings.example.json` de cada mod fica só com os `alt+` de entrar no modo e de trocar de aba.
- O rodapé mostra só as teclas válidas no modo e na aba atuais, e `0` abre a lista completa.
- Estados de erro (openspec ausente ou falhando, pasta sem git, sem changes) dizem a causa provável e a ação.
- Branch e estado limpo/sujo aparecem num lugar só.
- Os testes existentes dos mods passam, ajustados ao novo layout, e cobrem os modos.

## Premissas e restrições

- Pela API de mods, uma `hotkey` só pode ser um dígito ou uma letra minúscula, e só vale com o painel focado (shift+g chega como `g`). Do prompt, só se chega ao mod pelo `action` de um `Button`, que pega emprestada uma ação do engine ligada a um `alt+` no `keybindings.json`.
- Um `Client` com `onKey` só recebe o foco por clique, então não serve de base para o modo CODE via teclado.
- O glance não vê os panes de outros plugins (`$.ui.panes()` lista só os próprios). Para saber qual mod está em CODE, ele depende de ouvir `ui.focus` com `{ plugin: '*' }` ou de outro sinal: a verificar no design.
- Os três mods são repositórios separados. A change mora em claude-spec, mas a implementação edita claude-ide e claude-project-glance também.
- A paleta e os ícones comuns são copiados para cada mod e mantidos iguais, como já acontece com `omarchy-theme.ts`. Não há pacote compartilhado.
- O texto da interface continua em pt-BR.
- A implementação roda com os três repositórios acessíveis (a partir de `~/Projects/claude-mods/` ou com `/add-dir`). Se a edição de um deles for recusada, o trabalho para naquele mod e o usuário é avisado.
