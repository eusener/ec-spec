# Spec Delta

## MODIFIED Requirements

### Requirement: Alcançar a aba Arquivos
A aba Arquivos SHALL ser alcançável pelo botão da aba no cabeçalho, pelas linhas de artefato do Detalhe e, com o painel em CODE, pela tecla `3`, a posição dela na linha das abas. Ela não tem atalho `alt+<tecla>` próprio.

#### Scenario: Tocar na aba
- **WHEN** a pessoa toca no botão Arquivos do cabeçalho
- **THEN** o painel mostra a aba Arquivos da change selecionada

#### Scenario: Tecla 3 no CODE
- **WHEN** o painel do spec está em CODE e a pessoa pressiona `3`
- **THEN** o painel mostra a aba Arquivos da change selecionada

#### Scenario: Tecla a deixa de abrir a aba
- **WHEN** o painel do spec está em CODE e a pessoa pressiona `a`
- **THEN** a aba atual não muda

### Requirement: Edição em curso protege a navegação
Enquanto a edição rápida estiver aberta, trocar de change, de arquivo ou de aba SHALL ser recusado com um aviso para gravar ou cancelar antes, venha o pedido de uma tecla do CODE (`j`, `k`, `1`–`9`), de um atalho `ctrl+x` do prompt ou de um clique, e as teclas de letra do painel MUST NOT capturar o que a pessoa digita no campo. `esc` no campo devolve o teclado ao prompt sem fechar a edição: o texto fica e a navegação continua bloqueada até gravar ou cancelar.

#### Scenario: alt+k durante a edição
- **WHEN** a pessoa está na edição rápida e pressiona alt+k, que o painel não usa mais
- **THEN** a seleção não muda e o campo continua com o texto digitado

#### Scenario: j durante a edição
- **WHEN** a pessoa está na edição rápida, com o foco no campo, e pressiona `j`
- **THEN** `j` entra no texto do campo e a seleção não muda

#### Scenario: Troca de aba durante a edição
- **WHEN** a edição rápida está aberta, o foco fora do campo, e a pessoa pressiona `1` em CODE ou `ctrl+x 5` no prompt
- **THEN** a aba não muda, o painel avisa para gravar ou cancelar e o campo continua com o texto digitado

#### Scenario: esc na edição rápida
- **WHEN** a pessoa está na edição rápida e pressiona `esc`
- **THEN** o teclado volta ao prompt, o texto digitado continua no campo e a edição segue aberta

#### Scenario: Cancelar com a navegação bloqueada
- **WHEN** a pessoa está na edição rápida e aciona "cancelar" pelo clique ou pelo anel de foco
- **THEN** o painel volta à leitura sem gravar
