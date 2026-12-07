# Regras de negócio

1. Entrada aumenta disponibilidade.
2. Saída reduz disponibilidade.
3. Investimento aumenta patrimônio, mas não é tratado como despesa de consumo.
4. Transferência interna não é despesa.
5. Pagamento de cartão não deve duplicar a compra já registrada.
6. Compra parcelada divide o valor pelo número de parcelas.
7. Parcelas futuras entram no mês correspondente à data da primeira parcela.
8. Limite disponível = limite total - valor comprometido no ciclo.
9. Meta: progresso = valor acumulado / valor alvo, limitado a 100%.
10. Valor faltante = máximo(valor alvo - acumulado, 0).
11. Projeção de investimento é estimativa; taxa é configurável e não representa garantia de rentabilidade.
12. Salário líquido estimado = bruto - INSS - outros descontos.
13. Primeiro pagamento = bruto × percentual configurado.
14. Segundo pagamento = líquido estimado - primeiro pagamento.
15. Cada registro financeiro pertence a um usuário.
16. Alterações e exclusões devem refletir imediatamente nos indicadores derivados.

### Observação sobre despesas recorrentes

A planilha de referência cadastra despesas recorrentes em `Configurações`. No app elas recebem uma entidade própria (`recurring_expenses`) para permitir ativação/desativação, frequência e vencimento sem duplicar registros históricos.
