GP Trainer - PWA (Enhanced)

Conteúdo do pacote:
- index.html
- style.css
- app.js (main logic)
- db.js (indexedDB helpers)
- manifest.json
- service-worker.js
- icons/icon-192.png
- icons/icon-512.png

Como publicar no GitHub Pages:
1. Crie um repositório público chamado 'gp-trainer-pwa' em sua conta.
2. Faça upload do conteúdo deste ZIP (envie o conteúdo, não a pasta) usando 'Add file -> Upload files'.
3. Vá em Settings -> Pages. Em 'Source' escolha 'main' branch e folder 'root'. Salve.
4. Aguarde ~1 minuto e acesse: https://SEU-USUARIO.github.io/gp-trainer-pwa/

Funcionalidades implementadas:
- Tela de cadastro/login local (cria usuário no IndexedDB)
- Upload de foto do usuário (salva em IndexedDB)
- Dashboard com treino do dia (adicionar/editar/remover exercícios)
- Salva automaticamente as edições no IndexedDB
- Ranking (ordem por pontos computados automaticamente)
- Desafios (criar e participar)
- Gráfico simples de evolução (canvas)
- Service worker para cache offline básico
- Ícones GP incluídos

Notas:
- GIFs 3D anatômicos não foram incorporados (placeholders). Você pode substituir imagens/gifs na pasta 'media' posteriormente.
- Para integrar login via Google/Apple e backend real, será necessário um servidor/Firebase (posso ajudar com isso em seguida).
