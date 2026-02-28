<a id="readme-top"></a>

# API do Lumi Energy Bill Extractor

[English version (README.en.md)](./README.en.md)

README técnico para a aplicação de API em `apps/api`.

A visão geral da raiz (nível do monorepo) está documentada em:
- [../../README.md](../../README.md)

## Sumário

- [Escopo do Serviço](#escopo-do-serviço)
- [Decisões Técnicas](#decisões-técnicas)
- [Execução e Acesso](#execução-e-acesso)
- [Documentação da API (Swagger)](#documentação-da-api-swagger)
- [Variáveis de Ambiente](#variáveis-de-ambiente)
- [Banco de Dados e Migrações](#banco-de-dados-e-migrações)
- [Endpoints](#endpoints)
- [Logging e Observabilidade](#logging-e-observabilidade)
- [Modelo de Erro](#modelo-de-erro)
- [Comandos Locais](#comandos-locais)
- [Testes e Qualidade](#testes-e-qualidade)

## Escopo do Serviço

Esta API é responsável por:
- receber PDFs de faturas de energia elétrica
- extrair dados normalizados com LLM
- calcular métricas de negócio derivadas
- persistir histórico de faturas e tentativas de LLM
- expor listagem paginada e endpoints de dashboard

O prefixo global da API é `/api`.

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

## Decisões Técnicas

- `Node.js + NestJS (Fastify)`:
  - arquitetura modular com DI e testabilidade
  - adaptador Fastify para menor overhead no runtime HTTP
- `Prisma + PostgreSQL`:
  - migrações baseadas em esquema e consultas tipadas
  - consistência relacional para faturas e histórico de tentativas
- `OpenAI Responses API`:
  - fluxo de extração com restrição de esquema para saída JSON estruturada
- `Pino / nestjs-pino`:
  - logs estruturados com campos consistentes e filtráveis por máquina

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

## Execução e Acesso

- Porta local padrão: `3000`
- URL Base (local): `http://localhost:3000`
- Caminho base da API: `http://localhost:3000/api`
- Documentação Swagger (apenas não-produção): `http://localhost:3000/docs`

Modos de execução:
- Stack de dev completa (containers API + DB) na raiz do repo: `pnpm docker:dev:up`
- Apenas processo da API em `apps/api`: `pnpm start:dev`

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

## Documentação da API (Swagger)

- Desenvolvimento: `http://localhost:3000/docs`
- Produção: `https://lumi-energy-bill-extractor-api.vercel.app/docs`

Comportamento atual:
- O Swagger é habilitado quando `NODE_ENV` não é `production`.
- Em `production`, a documentação está desabilitada por padrão.

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

## Variáveis de Ambiente

Fonte da verdade: [`src/core/config/env/env.schema.ts`](src/core/config/env/env.schema.ts).

| Chave | Obrigatória | Padrão | Propósito | Comportamento se não alterada |
| --- | --- | --- | --- | --- |
| `NODE_ENV` | Não | `development` | Modo de execução (`development`, `test`, `production`). | Executa em modo development por padrão. |
| `APP_VERSION` | Não | `dev` | Versão injetada nos logs. | Logs emitem `version: "dev"`. |
| `REQUEST_SUCCESS_LOG_SAMPLE_RATE` | Não | `1` | Taxa de amostragem (`0..1`) para logs de requisições HTTP bem-sucedidas. | Todas as requisições bem-sucedidas são logadas. |
| `CORS_ORIGINS` | Não | `*` | Origens permitidas para CORS (separadas por vírgula). | API aceita requisições de qualquer origem. |
| `PORT` | Não | `3000` | Porta de escuta da API. | API escuta na `3000`. |
| `MAX_UPLOAD_MB` | Não | `10` | Limite de tamanho de arquivo para uploads. | Uploads acima de 10MB retornam `413 FILE_TOO_LARGE`. |
| `UPLOAD_DIR` | Não | `uploads` | Diretório local de armazenamento de arquivos (adapter local). | Arquivos são persistidos em `uploads`. |
| `DATABASE_URL` | Sim | nenhum | String de conexão Prisma/PostgreSQL. | O app não pode realizar operações de BD sem um valor válido. |
| `DIRECT_URL` | Não | nenhum | Conexão direta para migrations/CLI do Prisma. | Se ausente, Prisma CLI utiliza `DATABASE_URL`. |
| `RETRY_LLM_IF_ERROR` | Não | `true` | Habilita loop de tentativa após falha na extração por LLM. | Loop de tentativa habilitado. |
| `RETRY_LLM_MAX_CHANCES` | Não | `2` | Máximo de tentativas de extração. | Até 2 tentativas são executadas. |
| `OPENAI_API_KEY` | Sim | nenhum | Chave de API para o adaptador de extração OpenAI. | Extração falha se ausente/inválida. |

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

## Banco de Dados e Migrações

A partir de `apps/api`:

```bash
pnpm prisma:generate
pnpm prisma:validate
pnpm prisma:migrate:dev
```

Para CI/deploy:

```bash
pnpm prisma:migrate:deploy
```

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

## Endpoints

### Sistema

- `GET /api/health`: Status básico de saúde.
- `GET /api/health/llm`: Check de saúde do provedor LLM.

### Faturas (Bills)

- `POST /api/bills`: Upload de PDF (`multipart/form-data`, campo `file`).
- `GET /api/bills`: Listagem paginada por cursor com filtros.
- `GET /api/bills/:id/attempts`: Lista tentativas de LLM para uma fatura.
- `POST /api/bills/:id/retry`: Força nova tentativa por ID.

### Dashboards

- `GET /api/dashboards/energy`: Agregados mensais de energia.
- `GET /api/dashboards/finance`: Agregados mensais financeiros.

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

## Comandos Locais

Executados em `apps/api`.

```bash
pnpm start:dev            # API em modo watch
pnpm build                # compila TypeScript para dist/
pnpm test                 # unitários
pnpm test:e2e             # e2e com mocks
pnpm test:e2e:db          # e2e com banco de teste real
```

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

## Testes e Qualidade

Sequência recomendada:
1. Garanta que o banco esteja disponível
2. `pnpm test`
3. `pnpm test:e2e`
4. `pnpm test:e2e:db`
5. `pnpm typecheck`
6. `pnpm biome:check`

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>
