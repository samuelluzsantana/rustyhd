<div align="center">
  <img src="docs/memorycardps2.png" alt="RustyHD — PS2 500GB Memory Card" width="200" />

  <h1>RustyHD</h1>

  <p>
    <strong>Explorador e catálogo visual portátil para HD externo</strong><br />
    Construído com <strong>Rust</strong>, <strong>Tauri v2</strong> e <strong>React 19</strong>, com vidro nativo do Windows (Acrylic/Mica), <strong>Modo Cinema (Stremio)</strong> integrado ao IMDb, miniaturas em cache local e galeria de 14 temas estilo WinRust.
  </p>

  <p>
    <img src="https://img.shields.io/badge/version-1.0.0-0a84ff?style=flat-square" alt="Versão 1.0.0" />
    <img src="https://img.shields.io/badge/Tauri-v2-24C8DB?style=flat-square&logo=tauri&logoColor=white" alt="Tauri v2" />
    <img src="https://img.shields.io/badge/Rust-2021-orange?style=flat-square&logo=rust&logoColor=white" alt="Rust" />
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/platform-Windows-0078D4?style=flat-square&logo=windows&logoColor=white" alt="Windows" />
  </p>
</div>

---

## Download

Baixe o executável portátil **`RustyHD.exe`** diretamente na aba de Releases:

👉 **[Baixar a última versão (Releases)](https://github.com/samuelluzsantana/rustyhd/releases/latest)**

Basta colocar o `RustyHD.exe` na raiz do seu HD externo (ou em qualquer pasta) e executar — sem instalador.

---

## Preview

### Início do HD
<div align="center">
  <img src="docs/screenshot.png" alt="RustyHD em execução — Início do HD" width="100%" />
</div>

### Modo Cinema (Stremio)
<div align="center">
  <img src="docs/cinema.png" alt="RustyHD em execução — Modo Cinema com metadados do IMDb" width="100%" />
</div>

---

## Galeria de Temas (WinRust)

<div align="center">
  <img src="docs/themes-gallery.png" alt="Galeria de 14 temas estilo WinRust no RustyHD" width="100%" />
</div>

<br />

| Terminal | Windows 98 | Sakura |
| :---: | :---: | :---: |
| ![Tema Terminal](docs/theme-terminal.png) | ![Tema Windows 98](docs/theme-win98.png) | ![Tema Sakura](docs/theme-sakura.png) |

---

## Recursos

- **Portátil para HD externo:** detecta automaticamente a unidade e o rótulo do disco onde o `RustyHD.exe` está localizado e salva favoritos, tags, preferências e cache de miniaturas em `tools/hd-viewer/.rustyhd-data/`.
- **Visão inicial em catálogo:** exibe uso de espaço do HD, contagem por categoria (filmes, episódios, imagens, pastas e total indexado), pastas na raiz e grades visuais de **Filmes**, **Séries** e **Imagens**.
- **Modo Cinema (Stremio):** biblioteca visual de Filmes e Séries com busca automática de metadados no IMDb (pôsteres, logos, sinopses, notas, gêneros, temporadas e episódios), hero banner interativo, filtro por gênero, correção manual de IMDb ID e marcação/histórico de assistidos.
- **Navegação multi-abas:** abas independentes com histórico (voltar/avançar/subir), barra de endereço navegável e barra lateral com favoritos fixados, unidades conectadas e filtro por tags.
- **3 modos de visualização:** **Catálogo**, **Grade** e **Lista**, com filtros rápidos (`Todos`, `Filmes`, `Séries`, `Imagens`, `Pastas`, `Outros`) e ordenação por nome, data, tamanho ou tipo.
- **Busca rápida e recursiva:** filtra instantaneamente a pasta atual ou alterna para busca recursiva em todo o HD (com até 250 resultados retornados via Rust).
- **Quick Look (`Espaço`):** pré-visualização rápida de imagens, vídeos (reprodução inline para `mp4`, `webm`, `m4v` e `mov`), arquivos de texto/código e metadados, com navegação entre itens (`←` / `→`).
- **Painel Inspetor:**
  - Miniaturas cacheadas em disco (chave SHA-256 por caminho, data de modificação e tamanho).
  - Metadados de vídeo via `ffprobe` (duração, resolução, codecs de vídeo/áudio, faixas de áudio e legendas) e dimensões de imagem.
  - Cálculo de tamanho recursivo de pastas sob demanda.
  - Cálculo de hashes **MD5** e **SHA-256** com cópia rápida.
  - **7 tags coloridas** persistentes (`Vermelho`, `Laranja`, `Amarelo`, `Verde`, `Azul`, `Roxo` e `Cinza`).
- **Gerenciamento de arquivos:** criar pasta, renomear, copiar, recortar, colar, mover para a Lixeira (`trash`) e revelar no Windows Explorer.
- **Galeria de temas estilo WinRust + paleta customizável:** 14 temas prontos, edição em tempo real das 7 cores base (`Fundo`, `Linhas`, `Hover`, `Ativo`, `Destaque`, `Texto` e `Legendas`) e slider de opacidade do efeito vidro nativo (Acrylic/Mica via `window-vibrancy`).

---

## Temas Disponíveis

O RustyHD inclui 14 temas inspirados no WinRust, com suporte a personalização completa de cores e transparência nativa da janela:

| Tema | Estilo | Aparência |
| :--- | :--- | :--- |
| **Normal** | Padrão | Escuro |
| **Terminal** | Monoespaçado | Escuro |
| **Floating dock** | Bordas arredondadas | Escuro |
| **Tiling** | Compacto | Escuro |
| **White road** | Padrão | Claro |
| **Ruby** | Padrão | Escuro |
| **Windows 98** | Retrô sólido | Claro |
| **Windows 7** | Aero | Escuro |
| **Windows 11 Light** | Padrão | Claro |
| **Windows 11 Dark** | Padrão | Escuro |
| **Oxid** | Padrão | Escuro |
| **Sakura** | Padrão | Claro |
| **Lagoon** | Padrão | Escuro |
| **RustyFiles** | Padrão (violeta original) | Escuro |

---

## Atalhos de Teclado

| Atalho | Ação |
| :--- | :--- |
| `Ctrl + F` | Focar na barra de busca |
| `Ctrl + T` | Abrir nova aba no local atual |
| `Ctrl + W` | Fechar aba ativa |
| `Ctrl + 1` / `2` / `3` | Alternar entre **Catálogo**, **Grade** e **Lista** |
| `Espaço` | Abrir/fechar **Quick Look** do item selecionado |
| `Enter` | Abrir pasta ou arquivo selecionado |
| `Backspace` | Subir para a pasta pai |
| `Alt + ←` / `→` / `↑` | Voltar, avançar ou subir um nível |
| `F2` | Renomear item selecionado (em modo pasta) |
| `F5` | Atualizar listagem e unidades |
| `Ctrl + C` / `X` / `V` | Copiar, recortar e colar itens |
| `Delete` | Mover itens selecionados para a Lixeira |
| `Esc` | Limpar seleção / fechar menu ou modal |

---

## Tecnologias

**Backend (Rust / Tauri v2)**
- `tauri` (v2 com `protocol-asset`)
- `window-vibrancy` (Acrylic/Mica no Windows)
- `reqwest` (TLS `rustls`) & `urlencoding` (integração de metadados IMDb)
- `sysinfo` (listagem de discos e espaço)
- `walkdir` (busca recursiva e tamanho de pastas)
- `image` (geração de miniaturas de imagem)
- `trash` & `open` (Lixeira e abertura no aplicativo padrão)
- `md-5`, `sha2`, `hex`, `chrono`, `serde`, `tokio`
- `ffmpeg` e `ffprobe` *(opcionais, no `PATH`)* para miniaturas de vídeo e leitura de faixas/codecs

**Frontend**
- React 19 + TypeScript 5.8
- Vite 6
- `lucide-react`
- `@tauri-apps/api`

---

## Como Rodar e Compilar

### Pré-requisitos
- **Windows 10/11** com WebView2 Runtime
- **Node.js** (com `npm`)
- **Rust / Cargo** (toolchain MSVC no Windows)
- *(Opcional)* **FFmpeg** e **FFprobe** no `PATH` para extração de frames e metadados detalhados de vídeo

### Desenvolvimento

```powershell
cd tools\hd-viewer
npm install
npx tauri dev
```

### Build portátil (`RustyHD.exe`)

O script [`build.ps1`](build.ps1) compila o projeto usando um diretório de build em NTFS (`%LOCALAPPDATA%\rustyhd-target` — ideal para evitar lentidão em HDs externos exFAT), encerra qualquer instância em execução e copia o binário final para a raiz do drive (`<DRIVE>:\RustyHD.exe`):

```powershell
cd tools\hd-viewer
.\build.ps1
```

---

## Estrutura do Projeto

```text
hd-viewer/
├── docs/
│   ├── memorycardps2.png    # Logo / identidade visual do projeto
│   ├── screenshot.png       # Captura da tela Início do HD
│   ├── cinema.png           # Captura do Modo Cinema (Stremio)
│   ├── themes-gallery.png   # Galeria de temas WinRust
│   ├── theme-terminal.png   # Tema Terminal aplicado
│   ├── theme-win98.png      # Tema Windows 98 aplicado
│   └── theme-sakura.png     # Tema Sakura aplicado
├── src/
│   ├── components/          # TitleBar, NavBar, Sidebar, Toolbar, HomeOverview, CinemaView, MediaDetailView, Grid/List, Inspector, QuickLook, SettingsModal
│   ├── styles/theme.css     # Estilos, Modo Cinema e adaptações por tema (Win98, Aero, Terminal, etc.)
│   ├── App.tsx              # Estado principal, navegação, abas e atalhos
│   ├── api.ts               # Ponte tipada com os comandos Tauri + cache em memória de miniaturas
│   ├── themes.ts            # Presets WinRust e resolução de variáveis CSS
│   ├── types.ts             # Tipos compartilhados e definições de tags
│   └── utils.ts             # Formatação e helpers de ordenação/filtro
├── src-tauri/
│   ├── icons/               # Ícones da aplicação
│   ├── src/
│   │   ├── main.rs          # Ponto de entrada binário
│   │   ├── lib.rs           # Setup Tauri, Acrylic/Mica e registro de comandos
│   │   ├── commands.rs      # Comandos de filesystem, busca, hash, tags, preferências, backdrop e Cinema
│   │   ├── media_meta.rs    # Busca e cache de metadados do IMDb para o Modo Cinema
│   │   ├── models.rs        # Structs serializadas (serde)
│   │   ├── state.rs         # Detecção do drive portátil e persistência em state.json
│   │   └── thumbs.rs        # Geração de miniaturas e inspeção via ffprobe
│   ├── Cargo.toml
│   └── tauri.conf.json
├── build.ps1                # Script de build e deploy do executável portátil
├── package.json
└── README.md
```

---

## Créditos e Inspirações

- **[`gelenmedya/rustyfiles`](https://github.com/gelenmedya/rustyfiles)** — inspiração principal para a estética dark-glass, conceito de explorador rápido em Rust, Quick Look, abas e painel inspetor do RustyHD (incluindo o tema **RustyFiles**).
- **[`HuhDept/WinRust`](https://github.com/HuhDept/WinRust)** — inspiração para a galeria de personalização e origem das paletas de cores (`common/src/style/palette.rs`) usadas nos 14 temas estilo WinRust.
