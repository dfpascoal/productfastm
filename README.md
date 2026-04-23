# ProductFastM — Sistema de Gerenciamento de Produtos

Aplicação full-stack de gerenciamento de produtos construída com **NestJS**, **Prisma**, **React** e **Docker**.

---

## Início Rápido

### Opção A — Local (sem Docker)

**Pré-requisitos:** Node.js v20+

```bash
# Backend
cd backend
npm install
cp .env.example .env          # SQLite configurado por padrão
npx prisma migrate dev --name init
npx prisma db seed             # dados de exemplo (opcional)
npm run start:dev              # http://localhost:3000

# Frontend (novo terminal)
cd frontend
npm install
npm run dev                    # http://localhost:5173
```

### Opção B — Docker (PostgreSQL)

```bash
docker compose up --build
# API:      http://localhost:3000
# Frontend: http://localhost:80
```

---

## Executando os Testes

```bash
cd backend
npm test              # todos os testes unitários
npm run test:cov      # com relatório de cobertura
```

---

## Referência da API

| Método | Endpoint           | Descrição                         |
|--------|--------------------|-----------------------------------|
| GET    | /category          | Listar todas as categorias        |
| GET    | /category/:id      | Buscar categoria por ID           |
| POST   | /category          | Criar categoria                   |
| GET    | /product           | Listar produtos (filtro: `?name=`) |
| GET    | /product/:id       | Buscar produto por ID             |
| POST   | /product           | Criar produto                     |
| PATCH  | /product/:id       | Atualizar produto                 |
| DELETE | /product/:id       | Excluir produto                   |

### Exemplos de Requisição

```bash
# Criar categoria
curl -X POST http://localhost:3000/category \
  -H "Content-Type: application/json" \
  -d '{"name": "Eletrônicos"}'

# Criar produto
curl -X POST http://localhost:3000/product \
  -H "Content-Type: application/json" \
  -d '{"name": "Notebook", "price": 999.99, "categoryIds": [1]}'

# Filtrar produtos por nome
curl "http://localhost:3000/product?name=note"

# Atualizar produto
curl -X PATCH http://localhost:3000/product/1 \
  -H "Content-Type: application/json" \
  -d '{"price": 899.99}'
```

---

## Arquitetura

### Diagrama do Sistema

```
┌─────────────────────────────────────────────────────────────────┐
│                         Docker Compose                          │
│                                                                 │
│  ┌─────────────────┐     ┌─────────────────┐     ┌──────────┐  │
│  │   Frontend      │     │    Backend       │     │PostgreSQL│  │
│  │  React + Vite   │────▶│  NestJS + Prisma │────▶│ Port 5432│  │
│  │  Nginx :80      │/api │  Port 3000       │     │          │  │
│  └─────────────────┘     └─────────────────┘     └──────────┘  │
└─────────────────────────────────────────────────────────────────┘

Desenvolvimento Local:
┌───────────┐  proxy /api  ┌───────────┐  Prisma ORM  ┌────────┐
│  Vite :5173│────────────▶│NestJS :3000│─────────────▶│ SQLite │
└───────────┘              └───────────┘               └────────┘
```

### Estrutura de Módulos do Backend

```
src/
├── main.ts                  # Bootstrap: CORS, ValidationPipe, porta
├── app.module.ts            # Módulo raiz — importa todos os módulos
│
├── prisma/
│   ├── prisma.service.ts    # Wrapper do PrismaClient (singleton global)
│   └── prisma.module.ts     # @Global() — disponível em toda a aplicação
│
├── category/
│   ├── category.module.ts
│   ├── category.controller.ts   # GET /category, POST /category
│   ├── category.service.ts      # Regras de negócio + detecção de loop
│   ├── dto/create-category.dto.ts
│   └── category.service.spec.ts # Testes unitários
│
└── product/
    ├── product.module.ts
    ├── product.controller.ts    # Endpoints CRUD
    ├── product.service.ts       # Regras de negócio + validações
    ├── dto/
    │   ├── create-product.dto.ts
    │   ├── update-product.dto.ts
    │   └── filter-product.dto.ts
    └── product.service.spec.ts  # Testes unitários
```

### Estrutura do Frontend

```
src/
├── App.tsx                        # Configuração do roteador
├── main.tsx                       # Ponto de entrada + Toaster
├── types/index.ts                 # Interfaces TypeScript compartilhadas
├── services/api.ts                # Cliente Axios + funções de API
│
├── hooks/
│   ├── useProducts.ts             # Lista de produtos com refetch
│   ├── useCategories.ts           # Lista de categorias
│   └── useDebounce.ts             # Debounce para a busca
│
├── pages/products/
│   ├── ProductListPage.tsx        # Listagem + filtro + exclusão
│   └── ProductFormPage.tsx        # Formulário de criação/edição
│
└── components/
    ├── ui/
    │   ├── Button.tsx             # Variantes: primary / danger / ghost
    │   ├── Input.tsx              # Input com label e estado de erro
    │   ├── Skeleton.tsx           # Skeleton de carregamento
    │   └── ConfirmDialog.tsx      # Modal de confirmação de exclusão
    └── product/
        ├── ProductCard.tsx        # Card do produto (responsivo)
        └── CategoryMultiSelect.tsx # Multi-seleção por botões toggle
```

### Fluxo de Requisição

```
Navegador
  │
  ▼
React Router (roteamento client-side)
  │
  ▼
Componente de Página
  │  chama hook
  ▼
Hook Customizado (useProducts / useCategories)
  │  chama serviço
  ▼
api.ts (Axios)
  │  requisição HTTP → /api/*
  ▼
Proxy do Vite (dev) / Proxy do Nginx (prod) → remove prefixo /api
  │
  ▼
Controller NestJS (@Get / @Post / @Patch / @Delete)
  │
  ▼
Service NestJS (regras de negócio, acesso ao banco)
  │
  ▼
Prisma ORM
  │
  ▼
SQLite (dev) / PostgreSQL (Docker)
```

---

## Regras de Negócio

| Regra | Como é aplicada |
|-------|----------------|
| Produto deve ter ≥ 1 categoria | `@ArrayMinSize(1)` no DTO + `validateCategories()` no service |
| Preço não pode ser negativo | `@Min(0)` no DTO |
| Hierarquia de categoria não pode ter loop | `wouldCreateLoop()` percorre a cadeia de ancestrais |

### Algoritmo de Detecção de Loop

```typescript
async wouldCreateLoop(categoryId: number, newParentId: number): Promise<boolean> {
  let currentId: number | null = newParentId;
  while (currentId !== null) {
    if (currentId === categoryId) return true; // loop encontrado
    const cat = await prisma.category.findUnique({ where: { id: currentId } });
    if (!cat) break;
    currentId = cat.parentId;
  }
  return false;
}
```

Complexidade: O(profundidade) — percorre a cadeia de ancestrais até a raiz ou até detectar um loop.

---

## Decisões Técnicas

### ORM: Prisma vs TypeORM

| Critério | Prisma | TypeORM |
|----------|--------|---------|
| Integração com TypeScript | Nativa, tipos gerados automaticamente | Baseado em decorators, erros em runtime |
| Workflow de migrations | Arquivos SQL versionados | Pode ser imprevisível |
| Segurança nas queries | Client totalmente tipado | Risco com queries brutas |
| Curva de aprendizado | Menor | Maior |

O Prisma foi escolhido porque o client gerado torna impossível consultar um campo inexistente — erros de tipo são detectados em tempo de compilação, não em produção.

### Banco de Dados: SQLite (dev) + PostgreSQL (Docker)

O SQLite não requer nenhuma configuração externa, sendo ideal para avaliação e revisão de código. Migrar para PostgreSQL exige apenas alterar `DATABASE_URL` — o Prisma abstrai o restante. O schema usa somente tipos SQL padrão compatíveis com ambos os bancos.

### Tratamento de Erros

Todos os erros seguem as convenções do NestJS:
- `BadRequestException` (400) — entrada inválida, violação de restrições
- `NotFoundException` (404) — recurso não encontrado
- `ConflictException` (409) — loop hierárquico detectado

O `ValidationPipe` com `whitelist: true` valida os DTOs automaticamente e remove campos desconhecidos — sem necessidade de sanitização manual.

### Considerações de Escalabilidade

- **Paginação**: as queries `findAll` suportam `skip`/`take` sem alterar o contrato do service
- **Índices**: o campo `name` em produtos se beneficiaria de um índice full-text em produção (`CREATE INDEX`)
- **Detecção de loop**: atualmente O(profundidade) por atualização; para árvores profundas, o padrão de caminho materializado seria O(1)
- **CORS**: configurado por origem via variável de ambiente — fácil de restringir por ambiente

### Melhorias para Produção

1. **Camada de autenticação** — middleware JWT para proteção de rotas
2. **Rate limiting** — `@nestjs/throttler` para prevenir abuso
3. **Logging estruturado** — logs JSON (Pino/Winston) + rastreamento de requisições
4. **Paginação** — baseada em cursor para catálogos grandes
5. **Upload de imagens** — S3/Cloudflare R2 para imagens dos produtos
6. **CI/CD** — GitHub Actions: lint → test → build → deploy
7. **Validação de ambiente** — `@nestjs/config` + schema Joi

---

## Uso de Inteligência Artificial

**IA utilizada:** ChatGPT
**Design:** Figma (referências visuais de layout, paleta de cores e componentes)

---

### Em quais partes foi utilizada

---

**Parte:** Design do schema Prisma
**Prompt:**
> "Crie um schema Prisma para produtos com categorias que suportem hierarquia pai-filho e uma relação many-to-many entre produto e categoria"

**O que foi adaptado:**
Adicionado `onDelete: Restrict` em `ProductCategory` para evitar que uma categoria seja deletada enquanto ainda possui produtos vinculados. Removidas constraints `unique` que a IA inseriu desnecessariamente, pois a chave composta `@@id([productId, categoryId])` já garante unicidade.

---

**Parte:** Algoritmo de detecção de loop hierárquico
**Prompt:**
> "Escreva uma função que detecte se definir o parentId de uma categoria criaria um ciclo na hierarquia"

**O que foi adaptado:**
A IA gerou uma versão recursiva que estouraria a stack em árvores profundas. Converti para iterativo com `while`, e adicionei um guard de `null` para categorias inexistentes no meio da cadeia.

---

**Parte:** Estrutura dos testes unitários
**Prompt:**
> "Gere testes unitários com Jest para um service NestJS que valida: preço não negativo, pelo menos uma categoria obrigatória, exceção de não encontrado"

**O que foi adaptado:**
Reescrevi a estrutura de mocks para usar `jest.clearAllMocks()` no `beforeEach` (a IA fazia reset manual de cada mock individualmente). Adicionei o caso de teste de loop indireto que a IA não cobriu, pois testava apenas self-reference.

---

**Parte:** Layout do Dashboard e componentes de UI
**Prompt:**
> "Crie um dashboard de produtos com cards de estatísticas, gráfico de barras por categoria e lista de cadastros recentes usando React e Tailwind"

**O que foi adaptado:**
A IA gerou cards com cores diferentes para cada stat (verde, amarelo, vermelho). Unifiquei para uma paleta monocromática azul, mais coerente com a identidade visual. Adicionei skeleton loading em cada card individualmente e formatação de valores com `Intl.NumberFormat` em BRL.

---

**Parte:** Input de preço com formatação de moeda
**Prompt:**
> "Crie um input de preço em React que formate o valor como moeda brasileira (BRL) ao perder o foco e mostre o valor bruto para edição ao focar"

**O que foi adaptado:**
A IA usou uma biblioteca de máscara externa (`react-number-format`). Reimplementei do zero com `useState` + `toLocaleString('pt-BR')` + `parseFloat` para não adicionar dependência desnecessária. Também adicionei suporte a ambos os formatos de entrada (`1.299,90` e `1299.90`).

---

**Parte:** Navegação mobile com Bottom Nav
**Prompt:**
> "Crie uma bottom navigation bar para React com 4 itens primários e um botão 'Mais' que abre um sheet com todos os itens, usando Radix UI Dialog"

**O que foi adaptado:**
A IA gerou usando `@radix-ui/react-sheet` que não estava no projeto. Adaptei para usar `@radix-ui/react-dialog` já instalado, reposicionando o `Dialog.Content` com `fixed bottom-0` para simular o comportamento de sheet. Adicionei o pill indicador de ativo no topo do ícone e `strokeWidth` dinâmico.

---

**Parte:** Upload de imagem com compressão
**Prompt:**
> "Crie um componente de upload de imagem com drag and drop que comprime a imagem para JPEG antes de enviar"

**O que foi adaptado:**
A IA usou `FileReader` com `canvas` corretamente, mas não considerou a proporção da imagem (gerava imagens distorcidas). Corrigi o cálculo de ratio para `Math.min(MAX/width, MAX/height, 1)` mantendo o aspecto original.

---

### O que foi corrigido

- **Detecção de loop:** a IA injetou o `PrismaService` como variável local em vez de usar `this.prisma` (injeção de dependência). Corrigido para respeitar o padrão do NestJS.
- **Validação de categorias:** a IA sugeriu `Promise.all` para validar IDs. O `findMany({ where: { id: { in: [...] } } })` do Prisma já é uma única query, então o `Promise.all` era overhead desnecessário.
- **Teste do service de update:** o mock de `$transaction` não passava `include` no `tx.product.update`, fazendo os testes passarem com um shape diferente do que a API retorna em produção. Corrigido para refletir o retorno real.
- **Input de preço:** a solução da IA aceitava entrada negativa sem bloqueio visual imediato. Adicionado `Math.max(0, num)` no parse e validação Zod com `.min(0)` alinhada à regra de negócio do backend.

---

> **Obs.:** Todo o código gerado pela IA foi revisado, testado e adaptado. Nenhum trecho foi aplicado diretamente sem análise crítica — seja por questões de arquitetura (injeção de dependência, padrões NestJS), performance (queries desnecessárias) ou coerência visual (paleta, responsividade).

---

## Variáveis de Ambiente

| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `DATABASE_URL` | `file:./dev.db` | String de conexão do Prisma |
| `PORT` | `3000` | Porta do servidor da API |
| `FRONTEND_URL` | `http://localhost:5173` | Origem permitida pelo CORS |

---

## Possíveis Melhorias e Continuidades

### Curto prazo (próximos sprints)

| Melhoria | Impacto | Esforço |
|----------|---------|---------|
| **Autenticação JWT** — login/logout, rotas protegidas, roles (admin/viewer) | Alto | Médio |
| **Upload de imagens em nuvem** — substituir base64 por S3/Cloudflare R2 com presigned URLs | Alto | Médio |
| **Paginação** — cursor-based no backend, scroll infinito ou paginação no frontend | Alto | Baixo |
| **Filtros avançados** — filtrar por categoria, faixa de preço, data de cadastro | Médio | Baixo |
| **Testes E2E** — Playwright ou Cypress cobrindo os fluxos de CRUD completo | Alto | Médio |

### Médio prazo (features de produto)

| Melhoria | Descrição |
|----------|-----------|
| **Controle de estoque** | Adicionar campo `stock: Int` ao produto; alertas de estoque baixo |
| **Histórico de preços** | Tabela `PriceHistory` para auditar alterações de preço ao longo do tempo |
| **Importação em massa** | Endpoint `POST /product/import` aceitando CSV/XLSX via multipart |
| **Exportação de relatório** | `GET /product/export?format=csv` gerando relatório do catálogo |
| **Soft delete** | Campo `deletedAt DateTime?` em vez de `DELETE` físico; rota de restauração |
| **Tags livres** | Tabela `Tag` many-to-many com produtos para buscas mais flexíveis |

### Longo prazo (escalabilidade e produção)

| Área | Ação |
|------|------|
| **Observabilidade** | Integrar Pino para logs estruturados JSON + OpenTelemetry para traces distribuídos |
| **Cache** | Redis para cachear `GET /product` e `GET /category`; invalidar no PATCH/DELETE |
| **Busca full-text** | Migrar para PostgreSQL com `tsvector`/`tsquery` ou Meilisearch para busca por nome mais robusta |
| **Rate limiting** | `@nestjs/throttler` com limites por IP e por usuário autenticado |
| **CI/CD** | GitHub Actions: lint → test → build → deploy automático no merge para main |
| **Monorepo** | Organizar backend e frontend em um Turborepo/Nx com tipos compartilhados |
| **Multi-tenant** | Campo `tenantId` em produtos/categorias para suportar múltiplas lojas na mesma instância |
| **API versioning** | Prefixo `/v1/` e estratégia de versionamento para não quebrar clientes existentes |

### Experiência do usuário

- **Modo escuro** — CSS variables já preparadas no `theme.css`; basta adicionar a classe `.dark`
- **Ordenação de colunas** — ordenar lista de produtos por nome, preço, data de cadastro
- **Arrastar para reordenar** — reordenação manual do catálogo via drag-and-drop (react-dnd)
- **Preview de produto** — página pública `/p/:id` para compartilhar produto com cliente
- **Atalhos de teclado** — `N` para novo produto, `/` para focar na busca, `Esc` para fechar modais
