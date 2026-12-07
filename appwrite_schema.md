# Appwrite — contrato de dados utilizado pelo aplicativo

Este documento foi alinhado ao briefing fornecido para esta entrega. Os IDs das tabelas não são declarados aqui porque devem permanecer os já existentes no console Appwrite.

Database ID: `6b01e350001ca47807e5`

Endpoint: `https://nyc.cloud.appwrite.io/v1`

Project ID: `6b01e299000b19ac36ce`

## Tabelas e campos

As tabelas devem manter exatamente os nomes e colunas já existentes no console Appwrite:

- `cards`: userId, name, brand, limit, closingDay, dueDay, currentBill, previousBill, active, createdAt
- `accounts`: userId, name, type, balance, active, createdAt
- `transactions`: userId, description, amount, type, category, date, account, notes, installment, totalInstallments, installmentId, cardId, createdAt
- `categories`: userId, name, type, active, createdAt
- `investments`: userId, name, type, initialAmount, currentAmount, monthlyContribution, annualRate, percentageCdi, projectionMonths, goalAmount, createdAt
- `goals`: userId, name, targetAmount, currentAmount, deadline, category, active, createdAt
- `recurringExpenses`: userId, description, amount, category, account, frequency, nextDate, active, createdAt
- `salary`: userId, grossSalary, inssPercentage, foodAllowance, lifeInsurance, otherDiscounts, advancePercentage, paymentDay, createdAt
- `settings`: userId, monthlySavingsGoal, defaultAccount, defaultCategory, currency, createdAt, updatedAt
- `user_settings`: userId, salaryGross, inssPct, payrollOtherDiscounts, firstPaymentPct, firstPaymentDay, secondPaymentBusinessDays, otherMonthlyIncome, variableBudget, cdiAnnualPct, currency
- `installments`: userId, transactionId, installmentNumber, totalInstallments, amount, dueDate, cardId, status
- `investment_transactions`: userId, investmentId, date, type, amount, notes

A tabela `user` foi mencionada no briefing, mas suas colunas não foram fornecidas. O aplicativo não deve presumir nem escrever nessa tabela até que seu contrato real seja inspecionado.

## Observações de compatibilidade

1. O SDK retorna o identificador da linha em `$id`. Não utilizar `id` nem `settings.id` como identificador de origem.
2. Todas as consultas por usuário devem filtrar `userId` com o ID da sessão autenticada.
3. O serviço de criação acrescenta `createdAt` e `userId`. Não envie propriedades que não existam na tabela de destino.
4. `transactions.account` é uma coluna varchar de 100 caracteres. O contrato fornecido não contém `paymentMethod`, `accountId` ou `firstInstallmentDate`. A interface antiga usa esses conceitos; a persistência desses dados exige uma decisão de modelagem compatível com as colunas existentes, não uma gravação de campos extras.
5. `categories` não contém limite mensal nem ícone. Não persistir essas propriedades nessa tabela.
6. `salary`, `settings` e `user_settings` são tabelas distintas. Não misturar seus campos.
7. `installments` e `investment_transactions` precisam de operações próprias; não são criadas automaticamente pelo cadastro de transação/investimento nesta versão corrigida.

## Segurança

A aplicação cliente utiliza sessão do Appwrite Account API e permissões por linha para leitura, atualização e exclusão do usuário. A criação também depende de permissão CREATE na tabela conforme a configuração do projeto Appwrite. Não há chave de API administrativa no frontend.

**Atenção:** a existência de `userId` no payload não substitui Row Security e as permissões do Appwrite. Confirmar no console que as tabelas têm Row Security habilitado e que o usuário autenticado só possui acesso às próprias linhas.
