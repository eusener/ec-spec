# mod-naming Specification

## Purpose

Define os nomes com que os mods ec-ide e ec-spec aparecem para a pessoa e para o Claude Code: plugin, marketplace, repositório, título do painel, comandos, skills e agente, e como uma instalação com os nomes antigos passa para os novos.

## Requirements

### Requirement: Nomes dos plugins, marketplaces e repositórios
O mod de IDE SHALL se chamar `ec-ide`, publicado pelo marketplace `ec-ide` a partir do repositório `eusener/ec-ide`, e instalado como `ec-ide@ec-ide`. O mod de OpenSpec SHALL se chamar `ec-spec`, publicado pelo marketplace `ec-spec` a partir do repositório `eusener/ec-spec`, e instalado como `ec-spec@ec-spec`. Cada repositório MUST guardar o mod na pasta `mods/<nome do mod>/`, e as tags de release MUST ser `<nome do mod>-v<versão>`.

#### Scenario: Lista de plugins
- **WHEN** a pessoa roda `claude plugin list` numa máquina com os dois mods instalados
- **THEN** aparecem `ec-ide@ec-ide` e `ec-spec@ec-spec`, e não aparecem `ide@claude-mods` nem `spec@claude-spec`

#### Scenario: Instalação nova
- **WHEN** a pessoa segue o README de um dos repositórios numa máquina sem os mods
- **THEN** os comandos do README instalam `ec-ide@ec-ide` ou `ec-spec@ec-spec`

### Requirement: Títulos dos painéis
Os painéis SHALL usar os títulos `ec-ide` e `ec-spec` em todo lugar em que mostram o próprio nome: a régua do cabeçalho, a linha do painel recolhido e a aba da doca.

#### Scenario: Doca com os dois painéis
- **WHEN** os dois painéis estão abertos na mesma doca
- **THEN** as abas da doca mostram `ec-ide` e `ec-spec`

### Requirement: Comandos com prefixo ec-
Os comandos de barra dos mods SHALL ser `/ec-spec` (abre ou fecha o painel do spec), `/ec-sidebar` (abre ou fecha o painel do ide) e `/ec-projeto` (resumo do projeto). Os comandos `/spec`, `/sidebar` e `/projeto` MUST NOT ser registrados pelos mods.

#### Scenario: Menu de comandos
- **WHEN** a pessoa digita `/ec-` no prompt
- **THEN** o menu mostra `/ec-spec`, `/ec-sidebar` e `/ec-projeto`

#### Scenario: Comando antigo
- **WHEN** a pessoa digita `/` no prompt com os dois mods carregados
- **THEN** o menu não oferece `/spec`, `/sidebar` nem `/projeto`, e os testes dos mods confirmam que esses nomes não são registrados

### Requirement: Skills e agente do spec
As skills do spec SHALL ser `ec-spec:intent` e `ec-spec:review`, e o agente revisor SHALL ser `ec-spec:goldfish`. Os textos que o spec acrescenta às skills `openspec-*`, as próprias skills, o painel e a ajuda do painel (a tela da tecla `0`) MUST citar só esses nomes.

#### Scenario: Extensão do propose
- **WHEN** a pessoa invoca a skill `openspec-propose` com o ec-spec instalado
- **THEN** a extensão manda escrever o INTENT.md com a skill `ec-spec:intent` e revisar com a skill `ec-spec:review`

#### Scenario: Revisão
- **WHEN** a skill `ec-spec:review` solta os revisores
- **THEN** ela usa o agente `ec-spec:goldfish`

### Requirement: Passagem dos nomes antigos para os novos
Uma máquina com `ide@claude-mods` ou `spec@claude-spec` instalados SHALL passar para os nomes novos desinstalando os plugins antigos, removendo os marketplaces `claude-mods` e `claude-spec`, adicionando `eusener/ec-ide` e `eusener/ec-spec` e instalando `ec-ide@ec-ide` e `ec-spec@ec-spec`. O plugin novo MUST ser instalado antes de o antigo ser desinstalado. O README de cada repositório MUST trazer esses comandos, nessa ordem.

#### Scenario: Máquina com os nomes antigos
- **WHEN** a pessoa roda os comandos de passagem do README e depois `/reload-plugins`
- **THEN** só os mods novos estão carregados, e o menu `/` não mostra `/spec`, `/sidebar` nem `/projeto`

#### Scenario: Marketplace antigo já atualizado
- **WHEN** o marketplace `claude-mods` ainda está adicionado e foi atualizado depois do rename do repositório
- **THEN** os comandos de passagem funcionam igual, porque instalam a partir do marketplace novo `ec-ide` e só depois removem o antigo

#### Scenario: README com a passagem
- **WHEN** a pessoa abre o README de um dos repositórios
- **THEN** ele tem uma seção "Vindo dos nomes antigos" com os comandos de passagem, na ordem do requisito

### Requirement: Chaves de estado com os nomes novos
Os mods SHALL guardar o estado de sessão só sob as chaves `ec-ide` e `ec-spec`, e os arquivos de modo SHALL ser `ec-ide.mode` e `ec-spec.mode`. Valores guardados sob `ide` e `spec` por versões antigas não são lidos.

#### Scenario: Chaves de estado
- **WHEN** a pessoa roda `claude plugin validate` num dos mods
- **THEN** as chaves de estado listadas começam com `ec-ide.` ou `ec-spec.`, e nenhuma com `ide.` ou `spec.`
