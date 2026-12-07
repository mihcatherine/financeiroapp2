# Roteiro de validação manual no Appwrite

1. Confirme endpoint, Project ID e Database ID no console e na plataforma Web cadastrada no Appwrite.
2. Confirme que as tabelas e colunas correspondem exatamente a `appwrite_schema.md`.
3. Ative Row Security nas tabelas privadas. Confirme permissões de criação na tabela e permissões de leitura/atualização/exclusão nas linhas para `Role.user(userId)`.
4. Cadastre um usuário de teste pelo aplicativo e entre novamente.
5. Crie um lançamento, atualize a página e confirme a leitura da linha no console Appwrite. O documento deve possuir `$id`, `userId` e `createdAt`.
6. Repita o teste com um volume superior a 100 linhas para confirmar paginação.
7. Salve as configurações em `user_settings`, atualize a página e confirme que o mesmo `$id` foi atualizado, sem criar uma segunda linha.
8. Teste exclusão com um usuário diferente e confirme que as permissões impedem acesso cruzado.
9. Teste cartões, parcelas e investimentos somente após conferir a compatibilidade de cada payload com as colunas reais.
10. Faça o build local e publique pelo workflow. Confira a URL base do repositório GitHub Pages e cadastre o domínio/host como plataforma Web no Appwrite.

## O que não foi possível certificar nesta entrega

- Escrita/leitura real no Appwrite: requer sessão e permissões da conta do usuário.
- Build de produção: `npm install` não terminou dentro do tempo disponível neste ambiente; portanto `tsc` e `vite build` não puderam ser executados.
- Fluxos completos de edição/exclusão em todos os módulos: ainda não implementados pela base recebida.
