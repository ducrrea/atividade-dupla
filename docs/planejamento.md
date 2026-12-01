# Planejamento do MVP — Pequeno Bistrô Sabor Local

## 1. Problema e objetivo

Pedidos anotados em papel podem se perder, ficar ilegíveis ou chegar fora de ordem à cozinha. O MVP centraliza o cardápio e os pedidos em uma aplicação web com acesso por perfil. O objetivo é que o salão registre pedidos identificados por mesa, a cozinha trabalhe em uma fila cronológica e o gerente acompanhe a operação e o faturamento.

## 2. Público e perfis

| Perfil | Responsabilidades no MVP |
| --- | --- |
| Gerente | Consultar faturamento e indicadores; criar, editar, remover e pausar itens do cardápio; acompanhar os pedidos. |
| Garçom | Criar pedidos para uma mesa; adicionar itens enquanto a conta estiver aberta; acompanhar pedidos e fechar a conta da mesa. |
| Cozinha | Consultar pedidos recebidos em ordem de chegada; iniciar o preparo e marcar pedidos como entregues. |

## 3. Escopo e critérios de aceite

### Incluído

- Autenticação com senha protegida por hash e sessão JWT em cookie.
- CRUD do cardápio com nome, preço e categoria; disponibilidade controla o que pode ser pedido.
- Pedidos associados à mesa e ao garçom, com vários itens, quantidades e observações.
- Cálculo do subtotal e do total; taxa de serviço de 10% opcional no fechamento da conta.
- Estados do pedido: Recebido, Em Preparo e Entregue.
- Fila da cozinha ordenada pela hora de recebimento, com atualização automática.
- Painel do gerente com contagem por status, faturamento, contas abertas/fechadas, ticket médio e itens mais pedidos.
- Interface responsiva para as telas de login, gerente, salão e cozinha.

### Critérios verificáveis

1. Usuário não autenticado é encaminhado ao login e o perfil inadequado não acessa a área restrita.
2. Gerente consegue cadastrar, editar, ativar/pausar e remover um item; item indisponível não pode ser incluído em pedido.
3. Garçom consegue selecionar mesa, adicionar um ou mais itens e enviar o pedido, que aparece no início da fila como Recebido.
4. Cozinha visualiza os pedidos Recebidos do mais antigo para o mais recente e pode avançá-los para Em Preparo e Entregue.
5. Garçom consegue adicionar item a pedido de conta aberta e fechar todos os pedidos em aberto da mesa, com ou sem taxa de serviço.
6. O painel gerente apresenta valores calculados a partir dos pedidos persistidos.

### Fora do escopo desta entrega

Pagamento integrado, controle de estoque, impressão de comandas, múltiplas unidades, notificações em tempo real via WebSocket e relatórios por período. A cozinha atualiza a fila por consulta periódica.

## 4. Análise de riscos

| Risco | Impacto | Mitigação / acompanhamento |
| --- | --- | --- |
| MongoDB indisponível ou URI incorreta | Não é possível autenticar ou persistir pedidos | Configurar `MONGODB_URI`, verificar o serviço e exibir erros da API sem confirmar operações não concluídas. |
| Segredo JWT de desenvolvimento em ambiente publicado | Sessões podem ser forjadas | Configurar `JWT_SECRET` forte e exclusivo no ambiente; não publicar segredos locais. |
| Pedidos duplicados ou fora de ordem em horários concorridos | Retrabalho e inconsistência operacional | Ordenar a fila por `recebidoEm`; em produção, considerar contador atômico para a numeração e idempotência no envio. |
| Atualização simultânea da conta/status | Total ou estado divergente | Validar transições e conta aberta no backend; revisar uso transacional/concorrência antes de ampliar o volume. |
| Cozinha não notar novo pedido imediatamente | Atraso no preparo | Atualização automática periódica e atualização manual disponíveis na tela. |
| Exclusão de item já usado em pedidos antigos | Perda de contexto histórico do cardápio | Os itens são copiados para os detalhes do pedido; em produção, preferir inativar em vez de excluir. |

## 5. Modelagem — diagrama de classes

```mermaid
classDiagram
  class User {
    +ObjectId id
    +string nome
    +string email
    +string senhaHash
    +UserRole role
    +boolean ativo
  }
  class MenuItem {
    +ObjectId id
    +string nome
    +number preco
    +MenuCategory categoria
    +string descricao
    +boolean disponivel
  }
  class Order {
    +ObjectId id
    +number numeroPedido
    +number mesa
    +string garcomNome
    +OrderStatus status
    +number subtotal
    +number taxaServico
    +number valorTotal
    +boolean contaFechada
    +Date recebidoEm
  }
  class OrderItem {
    +ObjectId menuItemId
    +string nome
    +number precoUnitario
    +number quantidade
    +string observacao
  }
  User "1" --> "0..*" Order : registra
  Order "1" *-- "1..*" OrderItem : contém
  MenuItem "1" ..> "0..*" OrderItem : origem do item
```

`OrderItem` guarda uma cópia do nome e do preço unitário no momento do pedido; alterações futuras do cardápio não reescrevem o histórico da venda.

## 6. Modelagem — casos de uso

```mermaid
flowchart LR
  Gerente([Gerente])
  Garcom([Garçom])
  Cozinha([Cozinha])
  Login((Autenticar))
  Cardapio((Gerenciar cardápio))
  Relatorio((Consultar faturamento))
  Pedido((Criar pedido da mesa))
  Adicionar((Adicionar item à conta))
  Fechar((Fechar conta da mesa))
  Fila((Consultar fila por chegada))
  Status((Atualizar status do pedido))
  Gerente --> Login
  Gerente --> Cardapio
  Gerente --> Relatorio
  Gerente --> Pedido
  Gerente --> Fechar
  Garcom --> Login
  Garcom --> Pedido
  Garcom --> Adicionar
  Garcom --> Fechar
  Cozinha --> Login
  Cozinha --> Fila
  Cozinha --> Status
```

## 7. Fluxo principal do pedido

```mermaid
flowchart TD
  A[Garçom autentica] --> B[Seleciona mesa e itens disponíveis]
  B --> C{Pedido válido?}
  C -- Não --> D[Exibe validação e mantém o formulário]
  D --> B
  C -- Sim --> E[API calcula total e grava como Recebido]
  E --> F[Cozinha recebe na fila por ordem de chegada]
  F --> G[Iniciar preparo]
  G --> H[Em Preparo]
  H --> I[Marcar entregue]
  I --> J[Entregue]
  J --> K{Conta da mesa será fechada?}
  K -- Não --> L[Conta permanece em aberto]
  K -- Sim --> M[Escolher taxa opcional e fechar conta]
```

## 8. Protótipo funcional (mapa de telas)

```text
LOGIN
┌─────────────────────────────────────────────┐
│ Pequeno Bistrô Sabor Local                  │
│ E-mail [____________________________]       │
│ Senha  [____________________________]       │
│                 [ Entrar no sistema ]       │
└─────────────────────────────────────────────┘

SALÃO — NOVO PEDIDO                 CONTAS EM ABERTO
┌───────────────────────────────┐  ┌──────────────────────────┐
│ Mesa [ 05 ]  Observação [...] │  │ Mesa 05       [Fechar]   │
│ Prato      preço     [-] 1 [+]│  │ #Pedido · status · itens │
│ Bebida     preço     [-] 0 [+]│  │ Total parcial            │
│ Total R$ ... [Enviar pedido]  │  └──────────────────────────┘
└───────────────────────────────┘

COZINHA — FILA (ordem de chegada)
┌───────────────────┐ ┌───────────────────┐
│ #101 · Mesa 02    │ │ #102 · Mesa 05    │
│ Recebido · 6 min  │ │ Em preparo · 9 min│
│ itens / observação│ │ itens / observação│
│ [Iniciar preparo] │ │ [Marcar entregue] │
└───────────────────┘ └───────────────────┘

GERENTE
┌───────────────┐ ┌───────────────┐ ┌────────────────┐
│ Faturamento   │ │ Pedidos       │ │ Contas abertas │
└───────────────┘ └───────────────┘ └────────────────┘
│ Pedidos por status          │ Itens mais pedidos │
│ Cardápio: lista + formulário de cadastro/edição  │
└───────────────────────────────────────────────────┘
```

## 9. Arquitetura e responsabilidades

- **Interface:** Next.js App Router, páginas por área e componentes React com SCSS Modules.
- **API:** rotas REST sob `src/app/api`; sessão e papéis validados nas requisições protegidas.
- **Persistência:** modelos Mongoose para usuário, cardápio e pedidos.
- **Regras de negócio:** validação de estados e cálculo de totais em `src/lib/orderUtils.ts`; histórico dos itens é armazenado no pedido.
- **Autorização:** middleware protege as áreas; endpoints também validam autenticação e papel para não depender somente da interface.

## 10. Execução da demonstração

1. Iniciar MongoDB e configurar o ambiente conforme o [`README.md`](../README.md).
2. Executar `npm run seed` e `npm run dev`.
3. Entrar como gerente, revisar o cardápio e mostrar o painel de indicadores.
4. Em outra sessão/navegador, entrar como garçom, criar pedidos em mesas diferentes e fechar uma conta demonstrando a opção da taxa.
5. Entrar como cozinha e avançar os pedidos da fila, verificando a ordem de chegada e os estados.
6. Validar o tipo de conta e o faturamento atualizado no painel gerente.
