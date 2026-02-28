<a id="readme-top"></a>

# Lumi Energy Bill Extractor

[English version (README.en.md)](./README.en.md)

<!-- PROJECT SHIELDS -->
[![Contributors][contributors-shield]][contributors-url]
[![Forks][forks-shield]][forks-url]
[![Stargazers][stars-shield]][stars-url]
[![Issues][issues-shield]][issues-url]
[![License][license-shield]][license-url]

<!-- TABLE OF CONTENTS -->
<details>
  <summary>Sumário</summary>
  <ol>
    <li>
      <a href="#sobre-o-projeto">Sobre o Projeto</a>
      <ul>
        <li><a href="#tecnologias">Tecnologias</a></li>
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
- extrai campos estruturados usando LLM (Inteligência Artificial)
- persiste dados de faturas e tentativas de extração
- expõe APIs para listagem e dashboards (painéis)

O comportamento detalhado da API, endpoints e especificidades operacionais estão documentados em:
- [apps/api/README.md](./apps/api/README.md)

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

### Tecnologias

- TypeScript
- NestJS (Fastify)
- Prisma
- PostgreSQL
- Docker Compose
- pnpm workspaces
- React (Vite)
- Tailwind CSS

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

### Decisões Técnicas

- **Node.js + NestJS (Fastify adapter)**: escolhido para um backend tipado e modular com fortes padrões de DI/testes e bom desempenho para fluxos de trabalho de PDF + LLM pesados em I/O.
- **Prisma ORM**: escolhido para acesso seguro ao banco de dados por tipos, migrações orientadas por esquema e código de repositório previsível em uma base de código TypeScript.
- **PostgreSQL**: escolhido para consistência relacional, indexação/consulta madura e comportamento de produção estável para dados históricos de faturas/tentativas.
- **OpenAI (Responses API)**: escolhido como o primeiro provedor de LLM devido à alta confiabilidade de extração JSON com saídas restritas por esquema.
- **Docker Compose (dev)**: escolhido para padronizar o ambiente local (API + DB) e reduzir a deriva de ambiente entre máquinas.

## Site ao Vivo

- `TBD` (adicionar URL de produção/staging aqui quando disponível)

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

## Documentação da API (Swagger)

- Desenvolvimento: `http://localhost:3000/docs`
- Produção: `https://<prod-api-domain>/docs` (espaço reservado para implantação futura)

O Swagger está habilitado apenas fora de produção no código atual.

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

5. Inicie o Frontend (opcional para testes de API)
   ```sh
   pnpm start:dev:web
   ```

### Variáveis de Ambiente Necessárias

Defina estas chaves em `apps/api/.env`.

| Chave | Obrigatória | Propósito | Se deixada com valor padrão |
| --- | --- | --- | --- |
| `DATABASE_URL` | Sim | String de conexão PostgreSQL usada pelo Prisma. | Sem padrão seguro. O app falha ao iniciar se inválida/ausente. |
| `OPENAI_API_KEY` | Sim | Chave de autenticação para extração de faturas com OpenAI. | Sem padrão. As solicitações de extração falharão sem uma chave válida. |
| `NODE_ENV` | Não | Modo de execução (`development`, `test`, `production`). | Padrão: `development`; habilita comportamentos de desenvolvimento. |
| `PORT` | Não | Porta de escuta da API. | Padrão: `3000`. |
| `MAX_UPLOAD_MB` | Não | Tamanho máximo aceito para upload em MB. | Padrão: `10`; arquivos maiores são rejeitados com 413. |
| `RETRY_LLM_IF_ERROR` | Não | Habilita tentativas de reprocessamento quando a extração falha. | Padrão: `true`. |
| `RETRY_LLM_MAX_CHANCES` | Não | Número máximo de tentativas de LLM. | Padrão: `2`. |

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

<!-- USAGE -->
## Uso

A partir da raiz do repositório:

1. Inicie a stack de dev (API + banco de dados via Docker)
   ```sh
   pnpm docker:dev:up
   ```
2. Inicie o Frontend
   ```sh
   pnpm start:dev:web
   ```
3. Execute testes e verificações
   ```sh
   pnpm test
   pnpm test:e2e
   pnpm test:e2e:db
   ```
<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

<!-- LICENSE -->
## Licença

Distribuído sob a licença ISC. Veja `package.json` para detalhes.

<p align="right">(<a href="#readme-top">voltar ao topo</a>)</p>

<!-- MARKDOWN LINKS & IMAGES -->
[contributors-shield]: https://img.shields.io/github/contributors/henrqq/lumi-energy-bill-extractor.svg?style=for-the-badge
[contributors-url]: https://github.com/henrqq/lumi-energy-bill-extractor/graphs/contributors
[forks-shield]: https://img.shields.io/github/forks/henrqq/lumi-energy-bill-extractor.svg?style=for-the-badge
[forks-url]: https://github.com/henrqq/lumi-energy-bill-extractor/network/members
[stars-shield]: https://img.shields.io/github/stars/henrqq/lumi-energy-bill-extractor.svg?style=for-the-badge
[stars-url]: https://github.com/henrqq/lumi-energy-bill-extractor/stargazers
[issues-shield]: https://img.shields.io/github/issues/henrqq/lumi-energy-bill-extractor.svg?style=for-the-badge
[issues-url]: https://github.com/henrqq/lumi-energy-bill-extractor/issues
[license-shield]: https://img.shields.io/github/license/henrqq/lumi-energy-bill-extractor.svg?style=for-the-badge
[license-url]: https://github.com/henrqq/lumi-energy-bill-extractor/blob/main/LICENSE
