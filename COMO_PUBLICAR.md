# RESTAURAÇÃO DO SISTEMA ORIGINAL NA VERCEL

Este pacote preserva todos os arquivos que já estavam no repositório. A única
configuração funcional alterada é `vercel.json`.

O projeto anterior era somente uma reprodução estática e guardava dados no
`localStorage` de cada aparelho. A configuração nova encaminha todas as rotas do
domínio da Vercel ao sistema original v362, que contém o servidor, o login e o
banco de dados D1.

## Publicação pelo GitHub

1. Extraia este ZIP.
2. Abra o repositório `impedidos-barbearia` no GitHub.
3. Use **Add file > Upload files**.
4. Arraste todos os arquivos e a pasta `icons` desta versão.
5. Confirme que `vercel.json` será substituído.
6. Clique em **Commit changes**.
7. Aguarde a Vercel concluir o novo deploy.
8. Abra o domínio em uma guia anônima e teste `/admin` e `/equipe`.

## Importante

- Não exclua o projeto original enquanto esta integração estiver em uso.
- Os dados continuam armazenados no banco do sistema original.
- Esta restauração não copia o banco para a Vercel; ela mantém o sistema original
  como servidor para preservar imediatamente todas as funções e registros.
- Para uma migração independente no futuro, exporte o **Backup Completo do
  Sistema** em JSON e configure um banco PostgreSQL/Supabase/Neon na Vercel.

Regra permanente: não apagar, ocultar ou desativar funções existentes e não
alterar áreas fora do pedido expresso.
