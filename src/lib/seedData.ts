import { hashPassword } from "@/lib/auth";
import { calculateOrderTotals } from "@/lib/orderUtils";
import { MenuItem } from "@/models/MenuItem";
import { Order } from "@/models/Order";
import { User } from "@/models/User";
import { MenuCategory } from "@/types";

export interface SeedResult {
  usersCreated: number;
  menuItemsCreated: number;
  ordersCreated: number;
  message: string;
}

const DEFAULT_USERS = [
  {
    nome: "Helena Vasconcelos (Gerente)",
    email: "gerente@saborlocal.com",
    senha: "123456",
    role: "gerente" as const,
  },
  {
    nome: "Lucas Andrade (Garçom)",
    email: "garcom@saborlocal.com",
    senha: "123456",
    role: "garcom" as const,
  },
  {
    nome: "Chef Mateus Lima (Cozinha)",
    email: "cozinha@saborlocal.com",
    senha: "123456",
    role: "cozinha" as const,
  },
];

const DEFAULT_MENU: Array<{
  nome: string;
  preco: number;
  categoria: MenuCategory;
  descricao: string;
}> = [
  {
    nome: "Bruschetta de Tomate Confit",
    preco: 24.0,
    categoria: "Entradas",
    descricao: "Pão italiano tostado com tomate cereja confitado, manjericão e azeite extravirgem.",
  },
  {
    nome: "Bolinho de Costela da Casa (6 un.)",
    preco: 32.0,
    categoria: "Entradas",
    descricao: "Massa cremosa recheada com costela desfiada e aioli de ervas.",
  },
  {
    nome: "Caldinho de Feijão com Bacon",
    preco: 19.5,
    categoria: "Entradas",
    descricao: "Servido bem quente com cheiro-verde, torresmo crocante e pimenta da casa.",
  },
  {
    nome: "Risoto de Cogumelos Frescos",
    preco: 58.0,
    categoria: "Pratos Principais",
    descricao: "Arroz arbóreo cremoso com mix de shimeji, shiitake e parmesão maturado.",
  },
  {
    nome: "Filé Mignon ao Molho Poivre",
    preco: 74.0,
    categoria: "Pratos Principais",
    descricao: "Medalhão grelhado acompanhado de purê rústico de batata e legumes salteados.",
  },
  {
    nome: "Moqueca Baiana do Bistrô",
    preco: 68.0,
    categoria: "Pratos Principais",
    descricao: "Postas de peixe fresco no leite de coco, dendê suave, arroz branco e farofa.",
  },
  {
    nome: "Nhoque Artesanal ao Sugo",
    preco: 49.0,
    categoria: "Pratos Principais",
    descricao: "Nhoque de batata feito diariamente com molho de tomates pelati e burrata.",
  },
  {
    nome: "Petit Gâteau de Chocolate 70%",
    preco: 28.0,
    categoria: "Sobremesas",
    descricao: "Bolinho quente com centro cremoso e sorvete artesanal de baunilha.",
  },
  {
    nome: "Pudim de Leite Condensado",
    preco: 18.0,
    categoria: "Sobremesas",
    descricao: "Receita clássica de bistrô com calda de caramelo âmbar.",
  },
  {
    nome: "Limonada Suíça com Hortelã",
    preco: 14.0,
    categoria: "Bebidas",
    descricao: "Preparada na hora com limão tahiti e folhas frescas de hortelã (400 ml).",
  },
  {
    nome: "Suco Natural de Laranja",
    preco: 13.0,
    categoria: "Bebidas",
    descricao: "100% fruta espremida na hora, sem adição de açúcar (400 ml).",
  },
  {
    nome: "Água Mineral com Gás",
    preco: 7.5,
    categoria: "Bebidas",
    descricao: "Garrafa 350 ml servida com gelo e rodela de limão.",
  },
  {
    nome: "Café Espresso Duplo",
    preco: 9.0,
    categoria: "Bebidas",
    descricao: "Grãos selecionados torra média da Serra da Mantiqueira.",
  },
];

export async function runDatabaseSeed(forceReset = false): Promise<SeedResult> {
  if (forceReset) {
    await Promise.all([
      Order.deleteMany({}),
      MenuItem.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  let usersCreated = 0;
  for (const u of DEFAULT_USERS) {
    const existing = await User.findOne({ email: u.email });
    if (!existing) {
      const senhaHash = await hashPassword(u.senha);
      await User.create({
        nome: u.nome,
        email: u.email,
        senhaHash,
        role: u.role,
        ativo: true,
      });
      usersCreated += 1;
    }
  }

  let menuItemsCreated = 0;
  const existingMenuCount = await MenuItem.countDocuments();
  if (existingMenuCount === 0) {
    await MenuItem.insertMany(
      DEFAULT_MENU.map((item) => ({ ...item, disponivel: true }))
    );
    menuItemsCreated = DEFAULT_MENU.length;
  }

  let ordersCreated = 0;
  const existingOrderCount = await Order.countDocuments();
  if (existingOrderCount === 0) {
    const garcom = await User.findOne({ role: "garcom" });
    const menuItems = await MenuItem.find().lean();

    if (garcom && menuItems.length >= 6) {
      const now = Date.now();
      const findItem = (namePart: string) =>
        menuItems.find((m) =>
          m.nome.toLowerCase().includes(namePart.toLowerCase())
        ) ?? menuItems[0];

      const risoto = findItem("Risoto");
      const limonada = findItem("Limonada");
      const bruschetta = findItem("Bruschetta");
      const file = findItem("Filé Mignon");
      const suco = findItem("Laranja");
      const pudim = findItem("Pudim");
      const nhoque = findItem("Nhoque");

      const sampleOrders = [
        {
          numeroPedido: 101,
          mesa: 2,
          garcomId: garcom._id,
          garcomNome: garcom.nome,
          itens: [
            {
              menuItemId: bruschetta._id,
              nome: bruschetta.nome,
              precoUnitario: bruschetta.preco,
              quantidade: 1,
              observacao: "",
            },
            {
              menuItemId: risoto._id,
              nome: risoto.nome,
              precoUnitario: risoto.preco,
              quantidade: 2,
              observacao: "Sem cebolinha em 1 prato",
            },
            {
              menuItemId: limonada._id,
              nome: limonada.nome,
              precoUnitario: limonada.preco,
              quantidade: 2,
              observacao: "Pouco gelo",
            },
          ],
          observacaoGeral: "Cliente com pressa no almoço",
          status: "Entregue" as const,
          contaFechada: true,
          fechadaEm: new Date(now - 35 * 60000),
          recebidoEm: new Date(now - 75 * 60000),
          preparoEm: new Date(now - 68 * 60000),
          entregueEm: new Date(now - 50 * 60000),
          incluirTaxa: true,
        },
        {
          numeroPedido: 102,
          mesa: 5,
          garcomId: garcom._id,
          garcomNome: garcom.nome,
          itens: [
            {
              menuItemId: file._id,
              nome: file.nome,
              precoUnitario: file.preco,
              quantidade: 2,
              observacao: "Ponto da casa (ao ponto)",
            },
            {
              menuItemId: suco._id,
              nome: suco.nome,
              precoUnitario: suco.preco,
              quantidade: 2,
              observacao: "",
            },
          ],
          observacaoGeral: "",
          status: "Em Preparo" as const,
          contaFechada: false,
          fechadaEm: null,
          recebidoEm: new Date(now - 14 * 60000),
          preparoEm: new Date(now - 9 * 60000),
          entregueEm: null,
          incluirTaxa: false,
        },
        {
          numeroPedido: 103,
          mesa: 3,
          garcomId: garcom._id,
          garcomNome: garcom.nome,
          itens: [
            {
              menuItemId: nhoque._id,
              nome: nhoque.nome,
              precoUnitario: nhoque.preco,
              quantidade: 1,
              observacao: "Extra manjericão",
            },
            {
              menuItemId: pudim._id,
              nome: pudim.nome,
              precoUnitario: pudim.preco,
              quantidade: 1,
              observacao: "Servir após o prato principal",
            },
          ],
          observacaoGeral: "Mesa próxima à janela",
          status: "Recebido" as const,
          contaFechada: false,
          fechadaEm: null,
          recebidoEm: new Date(now - 6 * 60000),
          preparoEm: null,
          entregueEm: null,
          incluirTaxa: false,
        },
        {
          numeroPedido: 104,
          mesa: 7,
          garcomId: garcom._id,
          garcomNome: garcom.nome,
          itens: [
            {
              menuItemId: bruschetta._id,
              nome: bruschetta.nome,
              precoUnitario: bruschetta.preco,
              quantidade: 2,
              observacao: "",
            },
            {
              menuItemId: limonada._id,
              nome: limonada.nome,
              precoUnitario: limonada.preco,
              quantidade: 3,
              observacao: "",
            },
          ],
          observacaoGeral: "",
          status: "Recebido" as const,
          contaFechada: false,
          fechadaEm: null,
          recebidoEm: new Date(now - 2 * 60000),
          preparoEm: null,
          entregueEm: null,
          incluirTaxa: false,
        },
      ];

      for (const order of sampleOrders) {
        const totals = calculateOrderTotals(order.itens, order.incluirTaxa);
        await Order.create({
          numeroPedido: order.numeroPedido,
          mesa: order.mesa,
          garcomId: order.garcomId,
          garcomNome: order.garcomNome,
          itens: order.itens,
          observacaoGeral: order.observacaoGeral,
          status: order.status,
          subtotal: totals.subtotal,
          taxaServico: totals.taxaServico,
          valorTotal: totals.valorTotal,
          contaFechada: order.contaFechada,
          fechadaEm: order.fechadaEm,
          recebidoEm: order.recebidoEm,
          preparoEm: order.preparoEm,
          entregueEm: order.entregueEm,
        });
        ordersCreated += 1;
      }
    }
  }

  return {
    usersCreated,
    menuItemsCreated,
    ordersCreated,
    message:
      usersCreated + menuItemsCreated + ordersCreated > 0
        ? "Dados iniciais carregados com sucesso!"
        : "O banco de dados já possui registros populados.",
  };
}
