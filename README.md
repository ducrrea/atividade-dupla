# Pequeno Bistrô Sabor Local

MVP de gestão de pedidos para restaurante, desenvolvido com Next.js, TypeScript, MongoDB e Mongoose. O sistema organiza o atendimento do salão, a fila de produção da cozinha, o cardápio e o acompanhamento do faturamento pelo gerente.

## Requisitos

- Node.js compatível com Next.js 15
- MongoDB local ou MongoDB Atlas

## Executar localmente

1. Configure `MONGODB_URI`, `JWT_SECRET` e `JWT_EXPIRES_IN` em `.env.local` usando `.env.example` como referência. Use uma chave JWT própria e forte fora do ambiente local.
2. Inicie o MongoDB localmente ou execute `docker compose up -d`.
3. Instale as dependências com `npm install`.
4. Popule o banco com os dados demonstrativos: `npm run seed`.
5. Inicie a aplicação com `npm run dev` e acesse `http://localhost:3000`.

O comando de seed não apaga dados existentes. A opção de reset remove os registros da base e deve ser usada apenas quando essa ação for intencional: `npm run seed -- --reset`.

## Acessos demonstrativos


| Perfil | E-mail | Senha |
| --- | --- | --- |
| Gerente | `gerente@saborlocal.com` | `123456` |
| Garçom | `garcom@saborlocal.com` | `123456` |
| Cozinha | `cozinha@saborlocal.com` | `123456` |

As credenciais são somente para a demonstração local; altere-as e configure segredos próprios antes de qualquer implantação.

## Funcionalidades

- **Gerente:** indicadores de pedidos e faturamento, itens mais pedidos e CRUD de itens do cardápio, incluindo disponibilidade.
- **Garçom:** criação de pedidos para uma mesa, inclusão de itens em pedidos em aberto, acompanhamento dos pedidos e fechamento da conta da mesa, com taxa de serviço opcional de 10%.
- **Cozinha:** fila de pedidos Recebidos e Em Preparo em ordem de chegada, com avanço do status e atualização automática.
- **Acesso:** sessão autenticada por cookie JWT e autorização por perfil nas rotas de interface e API.

## Verificação

```bash
npm run typecheck
npm test
npm run build
```

O escopo, os critérios de aceite, os riscos e os diagramas do MVP estão em [`docs/planejamento.md`](./docs/planejamento.md).
