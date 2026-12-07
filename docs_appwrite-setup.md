# Manual Appwrite

## 1. Projeto

Crie um projeto no Appwrite Console.

## 2. Plataforma Web

Adicione uma Web platform.
- desenvolvimento: `localhost`
- produção: seu domínio

O domínio precisa estar cadastrado para evitar problemas de CORS. citeturn688048search1

## 3. Authentication

Ative:
- Email/Password
- recuperação de senha

Configure a política de senha conforme sua preferência. O Appwrite permite controlar comprimento mínimo e requisitos de caracteres. citeturn688048search2

## 4. Database

Crie um database chamado `finance`.

## 5. Tables

Crie:
- user_settings
- accounts
- cards
- categories
- transactions
- installments
- recurring_expenses
- investments
- investment_transactions
- goals

Os nomes e tipos estão em `appwrite/schema.md`.

## 6. Columns

Crie cada coluna exatamente como descrito no schema.

## 7. Indexes

Crie os índices indicados no schema. Índices por usuário e data são importantes porque quase todas as telas filtram por proprietário e período.

## 8. Row Security

Ative Row Security nas tabelas privadas.

## 9. Permissions

Para cada row criada pelo frontend:
- READ → usuário proprietário
- UPDATE → usuário proprietário
- DELETE → usuário proprietário

CREATE pode ser concedido no nível da tabela aos usuários autenticados, conforme o desenho de permissões escolhido. O Appwrite exige permissão de criação para criar rows. citeturn688048search7

## 10. IDs

Copie:
- Project ID
- Database ID
- Table IDs

Coloque-os no `.env`.

## 11. Execução

```bash
npm install
cp .env.example .env
npm run dev
```

## 12. Deploy

```bash
npm run build
```

Publique a pasta `dist/` em um host compatível ou use Appwrite Sites. Em produção, adicione o domínio como Web platform no Appwrite.

## 13. Evolução

Depois da primeira versão, adicionar:
- Realtime
- offline sync
- importação da planilha
- exportação CSV/XLSX
- Functions para tarefas automáticas
- testes E2E
