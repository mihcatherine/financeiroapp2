# Organização Financeira

Aplicação web responsiva/PWA-ready para organização financeira pessoal. A planilha `central_financeira_pessoal_v4_painel_corrigido.xlsx` é a referência funcional; o app não depende do Excel em execução.

## Stack

- React + TypeScript + Vite
- Appwrite Cloud: Account + TablesDB
- Recharts
- Lucide React

O Appwrite recomenda o Web SDK para aplicações web e o `TablesDB` para dados estruturados com colunas, índices, relacionamentos e permissões. citeturn688048search1turn688048search4

## Funcionalidades

- cadastro, login e sessão
- recuperação de senha
- lançamentos
- compras parceladas
- cartões
- investimentos e projeções
- metas
- despesas recorrentes
- configurações salariais
- dashboard mensal
- dados vinculados ao usuário
- persistência no Appwrite
- arquitetura preparada para múltiplos usuários

## Instalação

```bash
npm install
cp .env.example .env
npm run dev
```

## Variáveis de ambiente

Preencha `.env` com o endpoint, project ID, database ID e table IDs criados no Appwrite.

Não coloque API keys de servidor no frontend. O navegador usa o Account API e as permissões da sessão do usuário. O Appwrite informa que o Account API é o caminho indicado para autenticação em aplicações cliente. citeturn688048search5

## Segurança

Cada linha de dados deve possuir `userId` e permissões de leitura/alteração/exclusão para `Role.user(<USER_ID>)`. Para isolamento por linha, ative Row Security e aplique permissões por usuário. citeturn688048search0turn688048search13

## Build

```bash
npm run typecheck
npm run build
npm run preview
```

## Deploy

Pode ser publicado em qualquer host estático compatível com Vite ou no Appwrite Sites. Em produção, adicione o domínio do site como plataforma Web no Appwrite para evitar problemas de CORS. citeturn688048search1

## Estrutura

```text
src/
  components/
  domain/
  lib/
  pages/
  services/
  App.tsx
  main.tsx
  styles.css
appwrite/
  schema.md
docs/
  architecture.md
  business-rules.md
  spreadsheet-to-app.md
```

## Próximas evoluções

- PWA offline + sincronização
- realtime
- exportação CSV/XLSX
- importação da planilha
- recorrências que geram lançamentos automaticamente
- cálculo de fechamento/vencimento de cartão por ciclo
- impostos de investimentos por produto
- testes automatizados
- Appwrite Functions para rotinas server-side


## Correções desta revisão

- Corrigido o Database ID utilizado no workflow do GitHub Pages para `6b01e350001ca47807e5`.
- Corrigida a variável da tabela `settings`, que não deve apontar para `user_settings`.
- Adicionados valores padrão de endpoint e Project ID informados no briefing.
- Consultas do serviço Appwrite agora percorrem páginas de 100 linhas, evitando truncar usuários com mais de 100 registros.
- Atualização e exclusão recusam IDs vazios; o identificador persistido é `$id`.
- Novas linhas recebem `createdAt`.
- Mapeamento de leitura do `user_settings` foi explicitado para evitar espalhar campos internos do Appwrite na interface.
- Adicionado manifesto, service worker e símbolo SVG para a PWA.
- Corrigida a documentação de esquema, removendo o contrato antigo incompatível com as tabelas reais descritas no briefing.

## Limitações ainda pendentes

Esta entrega é uma correção parcial do projeto existente, não uma certificação de que todos os módulos descritos no briefing estejam concluídos. A versão recebida ainda não implementa telas/operações completas para contas, categorias, histórico de parcelas, movimentações de investimento, nem CRUD de edição para todos os módulos. O contrato de `transactions` também não possui colunas para alguns campos atualmente exibidos pela interface (por exemplo `paymentMethod` e `firstInstallmentDate`). Esses dados não podem ser gravados como colunas adicionais sem alterar o esquema existente.

O acesso real ao banco Appwrite não foi testado nesta execução. Para validar, configure as permissões CREATE/READ/UPDATE/DELETE e Row Security no console, cadastre um usuário de teste e execute o roteiro de validação entregue junto ao projeto.


## ZIP sem subpastas

Os arquivos deste pacote estão todos na raiz do ZIP. Os recursos PWA (`logo.svg`, `manifest.webmanifest` e `sw.js`) também ficam na raiz e são incluídos no build pelo Vite.

**GitHub Actions:** o arquivo `deploy.yml` está na raiz para respeitar o formato solicitado sem subpastas. Para que o GitHub reconheça a automação de deploy, depois de extrair o ZIP, mova esse arquivo para `.github/workflows/deploy.yml` no repositório. O GitHub exige esse caminho específico para detectar workflows; não é possível manter o deploy automático por Actions com o YAML somente na raiz.
