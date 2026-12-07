# Arquitetura

## Princípio

A planilha é fonte de requisitos funcionais, não fonte de dados em runtime.

## Camadas

1. UI React
2. domínio financeiro
3. serviços Appwrite
4. TablesDB

O domínio contém regras como parcelamento, cálculo mensal, metas e projeção. O frontend não deve armazenar segredos.

## Persistência

Todas as entidades de negócio recebem `userId`. O usuário autenticado pelo Appwrite Account API é a identidade usada nas permissões.

## Isolamento

Row Security + permissões por usuário. O Appwrite trabalha com permissões em nível de tabela e linha; para dados privados, a recomendação é restringir acesso às linhas do próprio usuário. citeturn688048search0turn688048search13

## Realtime e offline

A primeira versão usa persistência centralizada. O TablesDB possui suporte a realtime e recursos de offline sync, que podem ser adicionados em uma segunda etapa sem mudar o modelo conceitual. citeturn688048search4

## Cálculos

Não armazenar indicadores derivados quando puderem ser calculados a partir das transações. Armazenar fatos financeiros; derivar saldo, totais, percentuais e gráficos.

## Parcelamento

Uma compra de R$ 1.200 em 12 vezes guarda o fato da compra e seus metadados de parcelamento. O domínio calcula a parcela mensal de R$ 100 e sua janela temporal. Isso evita registrar R$ 1.200 como despesa mensal.

## Transferências

Transferência e pagamento de cartão são eventos de movimentação, mas não devem duplicar despesa. A despesa nasce na compra/saída; o pagamento do cartão é tratado como liquidação.

## Fonte única

Appwrite é a fonte de dados. Excel é exportação/importação opcional.
