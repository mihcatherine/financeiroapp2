# Mapa planilha → aplicativo

| Planilha | Aplicativo |
|---|---|
| Painel | Dashboard |
| Lançamentos | transactions |
| Cartões | cards |
| Investimentos | investments + investment_transactions |
| Metas | goals |
| Resumo Mensal | dashboard / agregações por período |
| Configurações | user_settings + recurring_expenses |
| Listas | categories + opções de domínio |

## Campos principais

`Lançamentos`:
- Data → `transactions.date`
- Descrição → `transactions.description`
- Categoria → `transactions.category`
- Valor total → `transactions.amount`
- Forma de pagamento → `transactions.paymentMethod`
- Cartão → `transactions.cardId`
- Tipo → `transactions.type`
- Parcela atual → `transactions.currentInstallment`
- Nº parcelas → `transactions.totalInstallments`
- Data 1ª parcela → `transactions.firstInstallmentDate`

`Cartões`:
- Cartão → `cards.name`
- Limite → `cards.limit`
- Fechamento → `cards.closingDay`
- Vencimento → `cards.dueDay`

`Investimentos`:
- Investimento → `investments.name`
- Instituição → `investments.institution`
- Tipo → `investments.type`
- Valor inicial → `investments.initialAmount`
- Aporte mensal → `investments.monthlyContribution`
- % CDI → `investments.cdiPct`
- Prazo → `investments.termMonths`

`Metas`:
- Meta → `goals.name`
- Valor necessário → `goals.targetAmount`
- Valor acumulado → `goals.currentAmount`
- Aporte mensal → `goals.monthlyContribution`
- Prazo → `goals.deadline`

## Divergência intencional

A planilha usa fórmulas em células. O app não copia essas fórmulas: implementa as regras no domínio TypeScript para que os cálculos funcionem independentemente do Excel.
