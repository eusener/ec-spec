# mod-pane-layout Specification

## Purpose

Define a linguagem visual e a distribuição das informações nos painéis do claude-ide e do claude-spec, alinhadas à faixa do project-glance, e como esses painéis comunicam estados vazios e erros.

## Requirements

### Requirement: Cores do glance
Os painéis e as status lines dos mods SHALL pintar só com os nomes de cor do tema do Claude Code usados pelo glance (`claude`, `subtle`, `text`, `inverseText`, `success`, `warning`, `error`) e com os três acentos do glance (roxo `#c084fc`, azul `#60a5fa`, âmbar `#f59e0b`). Nenhuma cor lida do tema Omarchy MUST ser pintada direto num painel.

#### Scenario: Troca de tema do Claude Code
- **WHEN** a pessoa troca o tema do Claude Code de escuro para claro
- **THEN** os painéis acompanham a troca, como a faixa do glance, sem reiniciar a sessão

#### Scenario: Tema Omarchy continua global
- **WHEN** o Omarchy troca de tema
- **THEN** o tema do Claude Code continua seguindo o Omarchy, e os painéis mudam só pelo que o tema do Claude Code mudou

### Requirement: Papéis fixos das cores
Cada cor SHALL ter um único papel nos três mods: `claude` para identidade, cursor e aba ativa; `subtle` para réguas, metadados e texto secundário; `success`, `warning` e `error` para estado (pronto, pendente, falha); roxo para git e branch; azul para commits, links e dependências; âmbar para stack, revisão e avisos neutros.

#### Scenario: Estado de artefato
- **WHEN** a aba Changes mostra artefatos pronto, pronto para escrever e bloqueado
- **THEN** os chips usam `success`, `warning` e `error`, nessa ordem

### Requirement: Cabeçalho em régua
O cabeçalho de cada painel SHALL ocupar uma linha no formato da régua do glance: `──`, o nome do mod em `claude`, a versão em `subtle` e a régua até a borda. Na ponta direita ficam a etiqueta de modo e o botão de atualizar. O nome da pasta e o branch MUST NOT aparecer no cabeçalho.

#### Scenario: Cabeçalho do spec
- **WHEN** o painel do spec abre em NORMAL numa pasta com OpenSpec
- **THEN** a primeira linha é `── claude-spec v<versão do plugin.json> ───…` seguida só do botão de atualizar

### Requirement: Abas numeradas
A linha das abas SHALL mostrar cada aba com o número da sua posição e o rótulo (`1 Arquivos  2 Diffs  3 Trees  4 Git`; `1 Changes  2 Detalhe  3 Arquivos  4 Deps`). A aba ativa usa `inverseText` sobre `claude`. Nenhum atalho do prompt ou letra MUST aparecer nos rótulos das abas. Em CODE, quando as teclas `1`–`4` estão armadas, o próprio engine desenha o número como `1: ` antes do rótulo, e o painel não repete o número.

#### Scenario: Aba Arquivos do spec
- **WHEN** o painel do spec mostra a aba Arquivos
- **THEN** a linha das abas mostra `3 Arquivos` em destaque (em CODE, `3: Arquivos`), sem o prefixo `a:`

### Requirement: Legenda contextual de uma linha
O rodapé de cada painel SHALL ser uma régua `subtle` mais uma linha de teclas, sempre presa ao fim do painel. Em NORMAL, mostra o atalho de entrar no CODE e os das abas. Em CODE, mostra só as teclas que agem na aba e na linha atuais, as da aba primeiro, depois as comuns e `- recolher`, e termina com `0 ajuda` preso à direita. Uma tecla que não cabe na largura MUST sumir inteira, sem quebrar linha nem aparecer pela metade.

#### Scenario: Legenda em NORMAL
- **WHEN** o painel do ide está em NORMAL
- **THEN** a linha de teclas é exatamente `ctrl+x 0 entrar · ctrl+x 1-4 abas` (no spec, `ctrl+x 9 entrar · ctrl+x 5-7 abas`)

#### Scenario: Legenda em CODE na aba Git
- **WHEN** o ide está em CODE na aba Git, com arquivos em stage
- **THEN** o rodapé mostra as teclas da aba (como `c commit`, `m mensagem`, `s push`) antes das comuns e termina com `0 ajuda`

#### Scenario: Painel estreito
- **WHEN** o painel tem 30 colunas
- **THEN** o rodapé continua com uma linha de teclas, cortada no fim, e o cabeçalho e as abas não quebram linha

### Requirement: Estados de erro com causa e ação
Quando um comando de que o painel depende falha (`openspec`, `git`), o painel SHALL dizer o que falhou, a causa provável (comando ausente ou saída com erro, com a primeira linha do stderr) e a ação sugerida. "Rode `openspec init`" MUST aparecer só quando o `openspec` rodou e respondeu que a pasta não tem raiz.

#### Scenario: openspec sai com erro
- **WHEN** `openspec list --json` sai com código diferente de zero e stderr "mise ERROR openspec is not provided by the active node"
- **THEN** o painel mostra que o `openspec` falhou, a primeira linha do stderr e a ação de conferir a instalação do CLI, sem sugerir `openspec init`

#### Scenario: openspec ausente
- **WHEN** não há `openspec` no PATH
- **THEN** o painel diz que o CLI não foi encontrado e como instalá-lo

#### Scenario: Pasta sem OpenSpec
- **WHEN** `openspec list --json` responde com `root: null`
- **THEN** o painel diz que a pasta não usa OpenSpec e sugere `openspec init`

### Requirement: Estados vazios com próximo passo
Uma lista vazia SHALL dizer por que está vazia e mostrar a tecla do próximo passo, quando houver: sem changes ativas (`n nova change`), pasta vazia, nenhum diff, nenhuma worktree além da principal (`n nova worktree`) e pasta sem git.

#### Scenario: Nenhuma change ativa
- **WHEN** o projeto tem OpenSpec e nenhuma change ativa
- **THEN** a aba Changes diz "Nenhuma change ativa" e mostra `n nova change`

### Requirement: Recursos preservados
Todos os recursos que os painéis do ide e do spec oferecem antes desta mudança SHALL continuar acessíveis pelo clique e pelo teclado no CODE, com o mesmo comportamento: navegação de arquivos, diffs, worktrees, stage, mensagem, commit, push, fetch, pull, merge, operações interrompidas, conflitos, changes, detalhe, arquivos de planejamento, edição rápida, Helix, deps, executar, revisar, validar, arquivar, reconciliar e nova change.

#### Scenario: Validar ganha tecla
- **WHEN** a pessoa pressiona `y` na aba Changes do spec em CODE
- **THEN** o painel roda `openspec validate` na change selecionada e mostra o resultado num aviso, como o botão validar fazia

#### Scenario: Merge pelo cursor
- **WHEN** a pessoa leva o cursor a um branch da lista de merge na aba Git e pressiona `l` duas vezes
- **THEN** o branch é mesclado na branch atual, como antes

### Requirement: Recolher o painel
O cabeçalho de cada painel SHALL ter um `[-]` na ponta direita, e a tecla `-` em CODE MUST fazer o mesmo: fechar o painel, para a conversa ganhar a largura da doca.

#### Scenario: Recolher pela tecla
- **WHEN** o spec está em CODE na aba Detalhe e a pessoa pressiona `-`
- **THEN** o painel fecha

### Requirement: Linha do painel recolhido
Enquanto o painel estiver recolhido (pelo `[-]`, pelo `-` ou pelo `/spec` ou `/sidebar`), a faixa acima do prompt SHALL mostrar uma linha `── claude-spec [+] ctrl+x 9 abre` (no ide, `── claude-ide [+] ctrl+x 0 abre`). Um clique nela ou o atalho reabre o painel em CODE na mesma aba, com o mesmo cursor e filtro. Com o painel aberto, a linha MUST NOT aparecer.

#### Scenario: Linha depois de recolher
- **WHEN** a pessoa recolhe o spec com `-`
- **THEN** a faixa acima do prompt mostra `── claude-spec [+] ctrl+x 9 abre`

#### Scenario: Reabrir pelo atalho
- **WHEN** o spec está recolhido e a pessoa pressiona `ctrl+x 9`
- **THEN** o painel volta em CODE na aba Detalhe e a linha de recolhido some
