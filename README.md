# ENSINA+

Plataforma web para apoiar o ensino bíblico e o planejamento de atividades da igreja.

## Primeira versão
- Autenticação por e-mail e senha via Supabase Auth.
- Perfis de usuário e permissões por função.
- Cadastro e consulta de aulas, dinâmicas, registros de ministração, trilhas, observações coletivas, turmas e materiais.
- Planejamento de cultos reservado à liderança.
- Interface responsiva em português.

## Configuração
O frontend está em `index.html` e usa o Supabase do projeto ENSINA+.

A integração de IA ainda não está ativada. Não coloque chaves secretas no frontend; a geração deve ser feita por função de servidor com aprovação humana.

## Publicação
O workflow em `.github/workflows/pages.yml` prepara a publicação no GitHub Pages após push na branch `main`.

Deploy automático configurado via GitHub Actions e GitHub Pages.
