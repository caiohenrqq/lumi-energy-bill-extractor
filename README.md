<a id="readme-top"></a>

# Lumi Energy Bill Extractor

![Recording 2026-02-28 at 17 20 37](https://github.com/user-attachments/assets/5ed9ea9a-ff32-4a01-b928-354abf4fea0f)

[English version (README.en.md)](./README.en.md)

<!-- TABLE OF CONTENTS -->
<details>
  <summary>Sumário</summary>
  <ol>
    <li>
      <a href="#sobre-o-projeto">Sobre o Projeto</a>
      <ul>
        <li><a href="#decisões-técnicas">Decisões Técnicas</a></li>
      </ul>
    </li>
    <li><a href="#site-ao-vivo">Site ao Vivo</a></li>
    <li><a href="#documentação-da-api-swagger">Documentação da API (Swagger)</a></li>
    <li>
      <a href="#primeiros-passos">Primeiros Passos</a>
      <ul>
        <li><a href="#pré-requisitos">Pré-requisitos</a></li>
        <li><a href="#instalação">Instalação</a></li>
        <li><a href="#variáveis-de-ambiente-necessárias">Variáveis de Ambiente Necessárias</a></li>
      </ul>
    </li>
    <li><a href="#uso">Uso</a></li>
    <li><a href="#licença">Licença</a></li>
  </ol>
</details>

<!-- ABOUT THE PROJECT -->
## Sobre o Projeto

Este repositório é a visão geral da raiz do monorepo Lumi Energy Bill Extractor.

Em alto nível, o projeto:
- recebe PDFs de faturas de energia elétrica
- extrai campos estruturados usando LLM (IA)
- persiste dados de faturas e tentativas de extração
- expõe APIs para listagem e dashboards (painéis)

O comportamento detalhado da API, endpoints e especificidades operacionais estão documentados em:
- [apps/api/README.md](./apps/api/README.md)
- [apps/web/README.md](./apps/web/README.md)
- [docs/](./docs)

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

### Decisões Técnicas

#### 1. Tecnologias (o que temos hoje)

- **Back-end**: Node.js + NestJS (Fastify) + TypeScript.
  - **Fastify**: é mais leve e rápido que o padrão com Express, ajudando o core (isto é, o que buscamos fazer com esse app) da API a escalar melhor.
  - **NestJS**: estrutura mais opinada e modular (DI, módulos, camadas), facilitando manutenção com padrões consistentes, reduzindo retrabalho e aumentando longevidade do projeto; foi preferido em vez de uma base direta com Express por oferecer essa fundação de arquitetura desde o início.
- **Banco e acesso a dados**: PostgreSQL + Prisma ORM.
- **LLM**: OpenAI Responses API com saída em `json_schema` estrito.
- **Observabilidade**: `nestjs-pino` (Pino) para logs estruturados e `pino-pretty` em desenvolvimento, facilitando leitura e troubleshooting durante implementação local.
- **Qualidade de código**: Biome para lint + formatação com uma única ferramenta, reduzindo divergência de estilo e acelerando checks locais/CI.
- **Documentação de API**: Swagger / OpenAPI.
- **Front-end**: React + Vite + Tailwind CSS + i18n (PT e EN).
- **Testes**: Jest (unitário, integração e e2e).
- **Monorepo + Dev experience**: pnpm workspaces + Docker Compose para stack local. A escolha por monorepo simula melhor um cenário real end-to-end (API + Web + banco + contratos), reduz drift *~~famoso "mas no meu ambiente funciona"~~* entre ambientes e acelera validação integrada.

#### 2. Padrão de Arquitetura (como estruturamos)

- **Arquitetura modular por domínio (separação de responsabilidades)**:
  - Estrutura em `presentation`, `application`, `domain` e `infrastructure`.
  - Reduz acoplamento entre HTTP, casos de uso, regra de negócio e integrações externas.
- **Domínio isolado (regra de negócio protegida)**:
  - Validações, normalizações e cálculos críticos ficam no domínio (ex.: extração e métricas derivadas).
  - Mudanças de framework, provider ou banco não exigem reescrever lógica de negócio.
- **Ports & Adapters (integrações plugáveis)**:
  - A camada de aplicação depende de contratos (ports), não de implementações concretas.
  - Adapters entram por DI, facilitando mock em testes e troca de tecnologia com baixo impacto.
- **Contratos de API estáveis (DTO-first)**:
  - Controllers expõem DTOs explícitos de entrada/saída, reduzindo ambiguidade entre front-end e back-end.
  - Mudanças quebrando contrato devem ser planejadas para preservar compatibilidade entre clientes.
- **Boundary anti-corruption para LLM**:
  - Respostas do provedor externo não entram no domínio sem validação e normalização.
  - O payload do LLM é tratado como dado não confiável até passar por schema e regras de negócio.
- **Extensibilidade prática (exemplo de storage)**:
  - A aplicação consome apenas a port de storage; providers concretos ficam em infraestrutura.
  - Já há implementação local e referências cloud (incluindo `AWS S3`) para evolução.
  - Para adicionar novo provedor:
    - implementar a mesma port (ex.: `BillsStoragePort`);
    - registrar o provider no módulo de infraestrutura;
    - selecionar o adapter ativo por configuração/env.
- **Sustentabilidade de código para time e IA**:
  - Estrutura previsível melhora manutenção, onboarding e revisão técnica.
  - Aumenta velocidade de evolução com menor risco de regressão, inclusive com apoio de agentes de IA.

<img width="3468" height="904" alt="mermaid-diagram(1)" src="https://github.com/user-attachments/assets/1dbaf20d-24b5-4958-9e59-7e4c7e065242" />

#### 3. Regras Definidas (o quê e por quê seguimos)

- **Idempotência de upload (custo + consistência)**:
  - PDFs são tratados por hash (`sha256`) para evitar duplicação e reprocessamento desnecessário.
  - Como cada chamada ao LLM consome tokens, essa regra reduz custo operacional, evita duplicidade de dados e melhora previsibilidade do fluxo.
- **Reprocessamento explícito com confirmação (segurança de custo)**:
  - A rota `POST /api/bills/:id/retry` permanece disponível para casos legítimos de nova extração.
  - O payload exige `confirm: true`, evitando reprocessamentos acidentais e custo involuntário.
- **Política de retries com limite configurável**:
  - O número de tentativas é controlado por configuração (`RETRY_LLM_MAX_CHANCES`).
  - Isso evita loops silenciosos, limita custo com LLM e torna o comportamento operacional previsível.
- **Proteção antiabuso em produção (token/custo)**:
  - Em `production`, a API aplica rate limiting por IP e bloqueio de user-agents de robôs/crawlers.
  - Rotas com maior custo (`POST /api/bills` e `POST /api/bills/:id/retry`) usam limite mais restritivo.
  - Objetivo: reduzir abuso automatizado e proteger consumo de tokens.
- **Validação rigorosa da resposta do LLM (confiabilidade de dados)**:
  - A saída só é aceita se cumprir schema e regras de domínio (ex.: formato de competência, valores válidos).
  - Isso reduz alucinação e protege a consistência dos dados usados em dashboard e análises.
- **Mitigação de prompt injection (segurança)**:
  - Prompt defensivo, sanitização de metadados de entrada e sinalização em log (`llm.injection.suspected`).
  - O objetivo é reduzir risco de manipulação do extrator e manter trilha de auditoria para investigação.
- **Tratamento de erro padronizado (contrato estável de API)**:
  - Erros são normalizados em códigos de domínio (`VALIDATION_ERROR`, `LLM_INVALID_RESPONSE`, etc.).
  - Isso torna o consumo da API mais previsível para front-end e integrações.
- **Logging estruturado por request (operação em produção)**:
  - Logs incluem `requestId`, eventos nomeados e campos normalizados.
- **Estratégia de testes por camada**:
  - Domínio: testes unitários puros para regras e cálculos.
  - Aplicação: testes unitários com mocks de ports (repositório, LLM, storage).
  - API: testes e2e e integração com banco para validar contratos HTTP, fluxo e persistência.
  - Integrações externas de LLM ficam mockadas em automação para manter velocidade e previsibilidade.

#### 4. Operação em Produção (como fazemos deploy)

- **Diferença entre `docker-compose.dev` e `docker-compose.prod`**:
  - `dev`: prioriza velocidade de desenvolvimento (hot reload, bind mount do código, migração `prisma:migrate:dev`, banco local e maior ergonomia para debugging).
  - `prod`: prioriza segurança e estabilidade (container `read_only`, `tmpfs`, `cap_drop`, `no-new-privileges`, healthcheck, logging com rotação e variáveis obrigatórias).
- **Por que manter os dois arquivos de infraestrutura**:
  - Ambientes de desenvolvimento e produção têm objetivos diferentes; otimizar um prejudica o outro.
  - A separação evita improviso em deploy e deixa explícito o que é conveniência local vs. requisito operacional.
- **Serviços usados em produção (stack low-cost/free)**:
  - **Supabase**
  - **Vercel**
  - **Render**
- **Por quê?**
  - O motivo principal é custo: o sistema foi pensado para usar poucos recursos e se manter com tranquilidade nessas plataformas.

#### 5. Proteção em Produção (o que configurar)

Defina no ambiente de produção (`apps/api/.env` ou painel da plataforma):

```bash
NODE_ENV=production
BLOCK_BOT_USER_AGENTS=true
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=120
RATE_LIMIT_BILLS_MUTATION_MAX_REQUESTS=8
```

Checklist recomendado:
- Configure `CORS_ORIGINS` com domínios explícitos (evite `*` em produção).
- Garanta proxy/CDN enviando `x-forwarded-for` corretamente para rate limit por IP.
- Monitore respostas `429 RATE_LIMITED` e ajuste limites conforme tráfego real.
- Se o seu front for acessado por crawlers legítimos, revise `BLOCK_BOT_USER_AGENTS`.

## Site ao Vivo

- Front-end (Vercel): `https://lumi-energy-bill-extractor-api.vercel.app/`
- API base URL (Render): `https://lumi-energy-bill-extractor.onrender.com/api`
- Observação: em plano free, a primeira requisição pode levar ~30-60s enquanto a API "acorda" (cold start).

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

## Documentação da API (Swagger)

- Desenvolvimento: `http://localhost:3000/docs`

O Swagger está habilitado apenas fora de produção.

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

<!-- GETTING STARTED -->
## Primeiros Passos

### Pré-requisitos

- Node.js 22+
- pnpm 10+
- Docker + Docker Compose (para ambiente local de API + banco de dados)

### Instalação

1. Clone o repositório
   ```sh
   git clone https://github.com/henrqq/lumi-energy-bill-extractor.git
   cd lumi-energy-bill-extractor
   ```
2. Instale as dependências
   ```sh
   pnpm install
   ```
3. Prepare os arquivos de ambiente
   ```sh
   cp apps/api/.env.example apps/api/.env
   cp apps/api/.env.example apps/api/.env.test
   ```
4. Inicie a infraestrutura local
   ```sh
   pnpm docker:dev:up
   ```
   Isso inicia os containers `database` e `api` em modo de desenvolvimento.

5. Inicie o Front-end (opcional para testes de API)
   ```sh
   pnpm start:dev:web
   ```

### Variáveis de Ambiente Necessárias

Defina estas chaves em `apps/api/.env`.

| Chave | Obrigatória | Propósito | Se deixada com valor padrão |
| --- | --- | --- | --- |
| `DATABASE_URL` | Sim | String de conexão PostgreSQL usada pelo Prisma. | Sem padrão seguro. O app falha ao iniciar se inválida/ausente. |
| `DIRECT_URL` | Não | Conexão direta usada em operações de migration do Prisma. | Se ausente, operações CLI usam `DATABASE_URL`. |
| `OPENAI_API_KEY` | Sim | Chave de autenticação para extração de faturas com OpenAI. | Sem padrão. As solicitações de extração falharão sem uma chave válida. |
| `NODE_ENV` | Não | Modo de execução (`development`, `test`, `production`). | Padrão: `development`; habilita comportamentos de desenvolvimento. |
| `APP_VERSION` | Não | Versão emitida nos logs estruturados. | Padrão: `dev`. |
| `REQUEST_SUCCESS_LOG_SAMPLE_RATE` | Não | Taxa de amostragem (`0..1`) para logs de sucesso HTTP. | Padrão: `1` (loga todas as requisições bem-sucedidas). |
| `CORS_ORIGINS` | Não | Lista de origens permitidas para CORS (separadas por vírgula). | Padrão: `*`. |
| `PORT` | Não | Porta de escuta da API. | Padrão: `3000`. |
| `MAX_UPLOAD_MB` | Não | Tamanho máximo aceito para upload em MB. | Padrão: `10`; arquivos maiores são rejeitados com 413. |
| `UPLOAD_DIR` | Não | Diretório de armazenamento local para arquivos. | Padrão: `uploads`. |
| `RETRY_LLM_IF_ERROR` | Não | Habilita tentativas de reprocessamento quando a extração falha. | Padrão: `true`. |
| `RETRY_LLM_MAX_CHANCES` | Não | Número máximo de tentativas de LLM. | Padrão: `2`. |
| `RATE_LIMIT_WINDOW_MS` | Não | Janela de tempo (ms) do rate limit em produção. | Padrão: `60000` (60s). |
| `RATE_LIMIT_MAX_REQUESTS` | Não | Máximo de requisições por IP na janela (bucket geral). | Padrão: `120`. |
| `RATE_LIMIT_BILLS_MUTATION_MAX_REQUESTS` | Não | Máximo por IP para `POST /api/bills` e `/retry` na janela. | Padrão: `8`. |
| `BLOCK_BOT_USER_AGENTS` | Não | Bloqueia user-agents de bots/crawlers em produção. | Padrão: `true`. |

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

<!-- USAGE -->
## Uso

A partir da raiz do repositório:

1. Inicie a stack de dev (API + banco de dados via Docker)
   ```sh
   pnpm docker:dev:up
   ```
2. Inicie o Front-end
   ```sh
   pnpm start:dev:web
   ```
3. Execute testes e verificações
   ```sh
   pnpm test
   pnpm test:e2e
   pnpm test:e2e:db
   ```

Comandos úteis (atalhos):

```sh
pnpm api start:dev        # roda só a API
pnpm api prisma:studio    # abre Prisma Studio
pnpm web dev              # roda só o front-end
pnpm biome:fix:all        # corrige lint/format em api + web
pnpm docker:dev:logs      # acompanha logs da stack local
```
<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

<!-- LICENSE -->
## Licença

Distribuído sob a licença ISC. Veja `package.json` para detalhes.

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>
