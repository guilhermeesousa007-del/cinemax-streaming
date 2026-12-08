# CINEMAX — Plataforma de Streaming (HTML5, CSS3 & Vanilla JavaScript)

Plataforma completa de streaming de filmes e séries inspirada na interface da Netflix, construída exclusivamente com **HTML5**, **CSS3** e **JavaScript puro (Vanilla JS)**, sem frameworks ou dependências de build.

---

## Estrutura do Projeto

```text
cinemax/
├── index.html      # Página inicial (Banner destaque, carrosséis, pesquisa, filtros e modal)
├── style.css       # Estilização completa dark mode (#0a0a0a) com detalhes em vermelho (#e50914)
├── script.js       # Lógica do catálogo, IndexedDB, Player HTML5/HLS e Painel Admin
├── admin.html      # Painel administrativo protegido por senha inicial
├── player.html     # Player de vídeo interno com suporte a MP4, WebM, HLS (.m3u8) e legendas (.vtt)
└── README.md       # Documentação e guia de deploy no GitHub Pages e evolução para Backend
```

---

## Funcionalidades Implementadas

- **Catálogo Dinâmico**: Banner em destaque, carrosséis horizontais por categoria, filtro por Filmes/Séries, "Minha Lista" (favoritos) e busca instantânea por título, gênero, ano ou descrição.
- **Player Interno Avançado (`player.html`)**:
  - Reprodução nativa de `.mp4`, `.webm` e transmissões `.m3u8` via **HLS.js**.
  - Controles de Play/Pause, retroceder/avançar 10s, volume, barra de progresso interativa, legendas WebVTT (`.vtt`), tela cheia e atalhos de teclado (`Espaço`, `Setas`, `F`).
  - Salvamento automático do minuto exato para a fileira **Continuar Assistindo**.
- **Painel Administrativo (`admin.html`)**:
  - Senha inicial: `84507062`
  - Cadastro e edição de filmes e séries com múltiplas temporadas e episódios.
  - Upload local de vídeos, capas, banners e legendas armazenados via **IndexedDB** (evitando o limite de 5MB do `localStorage`), além de suporte a links externos.
  - Criação/exclusão de categorias e seleção do filme/série destaque na página inicial.

---

## Como Publicar no GitHub Pages

1. Crie um novo repositório no GitHub (ex: `cinemax-streaming`).
2. Envie todos os 6 arquivos (`index.html`, `style.css`, `script.js`, `admin.html`, `player.html`, `README.md`) para a branch `main`.
3. Acesse **Settings > Pages** no repositório.
4. Em **Build and deployment > Source**, selecione **Deploy from a branch**, escolha a branch `main` e a pasta `/ (root)`, depois clique em **Save**.
5. Em poucos segundos, o site estará online no endereço `https://seu-usuario.github.io/cinemax-streaming/`.

---

## Arquitetura de Segurança e Migração para Produção (Backend)

Como esta versão roda 100% no navegador do cliente (GitHub Pages):
- Os dados ficam salvos localmente no dispositivo do usuário (`localStorage` + `IndexedDB`).
- A verificação da senha `84507062` ocorre no frontend apenas para controle inicial de interface.

### Passos para Conectar um Backend Real em Produção:
1. **Autenticação Segura**: Substitua a validação local em `initAdminPage()` (`script.js`) por uma requisição `POST /api/login` retornando um token **JWT** ou cookie `HttpOnly` validado no servidor (Node.js, Python FastAPI, Go ou Supabase Auth).
2. **Banco de Dados em Nuvem**: Substitua os métodos `Store.getCatalog()` e `Store.saveCatalog()` por chamadas `fetch()` para uma API REST/PostgreSQL/MongoDB para que todos os usuários vejam os mesmos filmes cadastrados pelo administrador.
3. **Armazenamento de Vídeos (Object Storage + CDN)**: Para streaming público em escala, envie os arquivos de vídeo para **Cloudflare R2**, **AWS S3** ou **Bunny Stream** (com transcodificação HLS `.m3u8`) e salve apenas as URLs públicas no banco de dados.

---

## Direitos Autorais

O catálogo inicial utiliza exclusivamente obras licenciadas sob **Creative Commons** da *Blender Foundation* (*Tears of Steel*, *Sintel*, *Big Buck Bunny* e *Elephants Dream*). Ao personalizar sua plataforma, utilize somente mídias com autorização legal de distribuição.
