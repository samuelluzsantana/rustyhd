<div align="center">
  <img src="docs/memorycardps2.png" alt="RustyHD — PS2 500GB Memory Card" width="200" />

  <h1>RustyHD</h1>

  <p>
    <strong>Explorador e catálogo visual portátil para HD externo</strong><br />
    Construído com <strong>Rust</strong>, <strong>Tauri v2</strong> e <strong>React 19</strong>, com vidro nativo do Windows (Acrylic/Mica), <strong>Modo Cinema (IMDb PT-BR)</strong>, miniaturas em cache local e <strong>18 temas completos</strong> — incluindo <strong>Frutiger Aero (Aero Glass)</strong> com 3 presets, <strong>PlayStation 2 (OSDSYS 2.00)</strong> e a galeria estilo <strong>WinRust</strong>.
  </p>

  <p>
    <img src="https://img.shields.io/badge/version-1.3.0-0a84ff?style=flat-square" alt="Versão 1.3.0" />
    <img src="https://img.shields.io/badge/Tauri-v2-24C8DB?style=flat-square&logo=tauri&logoColor=white" alt="Tauri v2" />
    <img src="https://img.shields.io/badge/Rust-2021-orange?style=flat-square&logo=rust&logoColor=white" alt="Rust" />
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/Frutiger_Aero-7.css-00c4ff?style=flat-square" alt="Frutiger Aero 7.css" />
    <img src="https://img.shields.io/badge/platform-Windows-0078D4?style=flat-square&logo=windows&logoColor=white" alt="Windows" />
  </p>
</div>

---

## Download

Baixe o executável portátil **`RustyHD.exe`** diretamente na aba de Releases:

👉 **[Baixar a última versão (Releases)](https://github.com/samuelluzsantana/rustyhd/releases/latest)**

Basta colocar o `RustyHD.exe` na raiz do seu HD externo (ou em qualquer pasta) e executar — sem instalador.

---

## Novidades da v1.3.0 — Tema Frutiger Aero (Aero Glass)

O **Frutiger Aero** foi adicionado como o **18º tema** do RustyHD — totalmente isolado via `data-style-kind="frutiger-aero"` e `7.css/dist/7.scoped.css`, preservando 100% dos outros 17 temas (incluindo o **PS2** com OSDSYS, intro 3D, CRT e Memory Card 3D Easter Egg).

### Início do HD — Céu Aero
<div align="center">
  <img src="docs/aero-home.png" alt="RustyHD v1.3.0 — Tema Frutiger Aero (Céu Aero)" width="100%" />
</div>

### Início do HD — Aqua Cristal (com alternância instantânea e toast)
<div align="center">
  <img src="docs/aero-aqua-home.png" alt="RustyHD v1.3.0 — Tema Frutiger Aero (Aqua Cristal)" width="100%" />
</div>

### Presets de Vidro, Quick Look e Lista Detalhada

| Aurora Lima (Lista + Prévia) | Aqua Cristal (Quick Look) |
| :---: | :---: |
| ![Tema Frutiger Aero Aurora Lima](docs/aero-lima.png) | ![Tema Frutiger Aero Aqua Cristal](docs/aero-aqua.png) |

### Painel de Controle & Galeria com Todos os 18 Temas
<div align="center">
  <img src="docs/aero-settings.png" alt="Configurações & Temas — todos os 18 temas incluindo PS2 e Frutiger Aero" width="100%" />
</div>

#### 3 Tonalidades do Tema Frutiger Aero

| Tonalidade | Descrição |
| :--- | :--- |
| **Céu Aero** (`ceu`) | Azul-celeste luminoso com brisa verde-água e brilho cristalino clássico do Windows Vista/7. |
| **Aqua Cristal** (`aqua`) | Oceano profundo translúcido com ondas turquesa, menta elétrica e reflexos glaciais. |
| **Aurora Lima** (`lima`) | Verde-esmeralda solar inspirado na natureza e vidro botânico luminoso. |

---

## Tema PlayStation 2 (OSDSYS 2.00)

Todos os recursos do tema **PS2** permanecem intactos: logo geométrica, Memory Card interativo, intro 3D, linhas CRT alternáveis e **Memory Card 3D transparente (Three.js)** (`Ctrl + Shift + M`, 3 cliques na logo ou botão direito no Memory Card).

<div align="center">
  <img src="docs/ps2-home.png" alt="RustyHD — Tema PlayStation 2 (OSDSYS 2.00) preservado" width="100%" />
</div>

---

## Preview Clássico & Galeria de Temas (WinRust)

### Início do HD
<div align="center">
  <img src="docs/screenshot.png" alt="RustyHD em execução — Início do HD" width="100%" />
</div>

### Modo Cinema (Stremio)
<div align="center">
  <img src="docs/cinema.png" alt="RustyHD em execução — Modo Cinema com metadados do IMDb" width="100%" />
</div>

<div align="center">
  <img src="docs/themes-gallery.png" alt="Galeria de temas estilo WinRust no RustyHD" width="100%" />
</div>

<br />

| Terminal | Windows 98 | Sakura |
| :---: | :---: | :---: |
| ![Tema Terminal](docs/theme-terminal.png) | ![Tema Windows 98](docs/theme-win98.png) | ![Tema Sakura](docs/theme-sakura.png) |

---

## Recursos

- **Portátil para HD externo:** detecta automaticamente a unidade e o rótulo do disco onde o `RustyHD.exe` está localizado e salva favoritos, tags, preferências e cache de miniaturas em `tools/hd-viewer/.rustyhd-data/`.
- **Visão inicial em catálogo:** exibe uso de espaço do HD, contagem por categoria (filmes, episódios, imagens, pastas e total indexado), pastas na raiz e grades visuais de **Filmes**, **Séries** e **Imagens**.
- **Modo Cinema (IMDb PT-BR):** biblioteca visual de Filmes e Séries com busca automática de metadados no IMDb e tradução para PT-BR (pôsteres, logos PNG, sinopses, notas, gêneros, temporadas e episódios), **Coleções & Sagas**, carrossel Hero com autoplay (`Embla Carousel`), **Surpreenda-me**, **Modo TV (`F11`)** com suporte a Gamepad e marcação/histórico de assistidos.
- **Navegação multi-abas:** abas independentes arrastáveis (drag-and-drop), histórico (voltar/avançar/subir), barra de endereço editável e barra lateral retrátil com acesso rápido, unidades conectadas e marcadores.
- **3 modos de visualização:** **Catálogo**, **Grade** e **Lista**, com filtros rápidos (`Todos`, `Filmes`, `Séries`, `Imagens`, `Pastas`, `Outros`) e ordenação por nome, data, tamanho ou tipo.
- **Busca rápida e recursiva:** filtra instantaneamente a pasta atual ou alterna para busca recursiva em todo o HD (até 250 resultados retornados via Rust).
- **Quick Look (`Espaço`):** pré-visualização rápida de imagens, vídeos (reprodução inline para `mp4`, `webm`, `m4v` e `mov`), arquivos de texto/código e metadados técnicos (`ffprobe`), com navegação entre itens (`←` / `→`).
- **Painel Inspetor retrátil:**
  - Miniaturas cacheadas em disco (chave SHA-256 por caminho, data de modificação e tamanho).
  - Metadados de vídeo persistentes via `ffprobe` (duração, resolução, codecs, faixas de áudio e legendas) e dimensões de imagem.
  - Cálculo de tamanho recursivo de pastas sob demanda.
  - Cálculo de hashes **MD5** e **SHA-256** com cópia rápida.
  - **7 tags coloridas** persistentes (`Vermelho`, `Laranja`, `Amarelo`, `Verde`, `Azul`, `Roxo` e `Cinza`).
- **Gerenciamento de arquivos:** criar pasta, renomear, copiar, recortar, colar, mover para a Lixeira (`trash`) e revelar no Windows Explorer.
- **18 temas integrados + paleta customizável:** 14 temas estilo WinRust, **Geist Dark / Light**, **PS2 (OSDSYS 2.00)** e **Frutiger Aero (Aero Glass)** com 3 presets (*Céu Aero*, *Aqua Cristal* e *Aurora Lima*), ícones 3D glossy, fundo animado de aurora/bokeh/bolhas (opcional), barras *liquid-glass* e slider de opacidade do vidro nativo (Acrylic/Mica).

---

## Temas Disponíveis (18)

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
| **Geist Dark** | Vercel Geist | Escuro |
| **Geist Light** | Vercel Geist | Claro |
| **PS2** | OSDSYS 2.00 + Intro 3D + MC 3D | Escuro |
| **Frutiger Aero** | Aero Glass + `7.css` + 3 presets | Claro luminoso |

---

## Atalhos de Teclado

| Atalho | Ação |
| :--- | :--- |
| `Ctrl + F` | Focar na barra de busca |
| `Ctrl + T` | Abrir nova aba no local atual |
| `Ctrl + W` | Fechar aba ativa |
| `Ctrl + B` | Mostrar/ocultar painel lateral esquerdo |
| `Ctrl + I` / `Alt + P` | Mostrar/ocultar painel de informações/prévia |
| `Ctrl + 1` / `2` / `3` | Alternar entre **Catálogo**, **Grade** e **Lista** |
| `Espaço` | Abrir/fechar **Quick Look** do item selecionado |
| `F11` | Entrar/sair do **Modo TV (Big Picture)** |
| `Enter` | Abrir pasta ou arquivo selecionado |
| `Backspace` | Subir para a pasta pai |
| `Alt + ←` / `→` / `↑` | Voltar, avançar ou subir um nível |
| `F2` | Renomear item selecionado (em modo pasta) |
| `F5` | Atualizar listagem e unidades |
| `Ctrl + C` / `X` / `V` | Copiar, recortar e colar itens |
| `Delete` | Mover itens selecionados para a Lixeira |
| `Ctrl + Shift + M` | Abrir **Memory Card 3D** (exclusivo no tema **PS2**) |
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
- React 19 + TypeScript 5.8 + Vite 6
- `7.css` (`7.scoped.css` — isolado exclusivamente no tema Frutiger Aero)
- `embla-carousel-react` & `embla-carousel-autoplay` (carrossel Hero do Cinema)
- `three` (Memory Card 3D transparente no tema PS2, carregado sob demanda)
- `lucide-react` & `@fontsource-variable/geist` / `geist-mono`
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
│   ├── aero-home.png        # Frutiger Aero — Céu Aero (Início do HD)
│   ├── aero-aqua-home.png   # Frutiger Aero — Aqua Cristal (Início do HD + Toast)
│   ├── aero-aqua.png        # Frutiger Aero — Aqua Cristal (Quick Look)
│   ├── aero-lima.png        # Frutiger Aero — Aurora Lima (Lista + Prévia)
│   ├── aero-settings.png    # Configurações com todos os 18 temas
│   ├── ps2-home.png         # Tema PlayStation 2 (OSDSYS 2.00)
│   ├── memorycardps2.png    # Logo / identidade visual do projeto
│   ├── screenshot.png       # Captura clássica — Início do HD
│   ├── cinema.png           # Captura clássica — Modo Cinema
│   ├── themes-gallery.png   # Galeria de temas WinRust
│   ├── theme-terminal.png   # Tema Terminal aplicado
│   ├── theme-win98.png      # Tema Windows 98 aplicado
│   └── theme-sakura.png     # Tema Sakura aplicado
├── src/
│   ├── components/
│   │   ├── AeroBackdrop.tsx # Papel de parede procedural Aero (aurora, bokeh, bolhas)
│   │   ├── AeroIcons.tsx    # Ícones vetoriais 3D glossy estilo Frutiger Aero
│   │   ├── geist/           # Componentes Geist Design System
│   │   ├── ps2/             # OSDSYS, intro 3D e Memory Card 3D (Three.js)
│   │   └── ...              # TitleBar, NavBar, Sidebar, Toolbar, HomeOverview, CinemaView, Grid/List, Inspector, QuickLook, SettingsModal
│   ├── styles/
│   │   ├── aero-theme.css   # Tema Frutiger Aero 100% escopado
│   │   ├── ps2-theme.css    # Tema PlayStation 2
│   │   ├── geist.css        # Tokens Vercel Geist
│   │   └── theme.css        # Estilos base, Modo Cinema e temas WinRust
│   ├── App.tsx              # Estado principal, navegação, abas e atalhos
│   ├── api.ts               # Ponte tipada com comandos Tauri + cache
│   ├── themes.ts            # 18 presets (WinRust, Geist, PS2, Frutiger Aero)
│   ├── types.ts             # Tipos compartilhados e definições de tags
│   └── utils.ts             # Formatação e helpers de ordenação/filtro
├── src-tauri/
│   ├── icons/
│   ├── src/
│   │   ├── main.rs
│   │   ├── lib.rs
│   │   ├── commands.rs
│   │   ├── media_meta.rs
│   │   ├── models.rs
│   │   ├── state.rs
│   │   └── thumbs.rs
│   ├── Cargo.toml
│   └── tauri.conf.json
├── build.ps1
├── package.json
└── README.md
```

---

## Créditos e Inspirações

- **[`khang-nd/7.css`](https://github.com/khang-nd/7.css)** — base CSS semântica Windows 7 Aero (`7.scoped.css`).
- **[`skeuoss/frutiger-aero-icons`](https://github.com/skeuoss/frutiger-aero-icons)** — referência de direção de arte para ícones 3D glossy Frutiger Aero.
- **[`osama2kabdullah/win-7`](https://github.com/osama2kabdullah/win-7)** — referência de janelas, seleção e interação desktop Windows 7.
- **[`gelogonza/frutiger-obsidian-theme`](https://github.com/gelogonza/frutiger-obsidian-theme)** — referência de camadas de vidro líquido e transparência Aero.
- **[`t1mdurden/ps2ui`](https://github.com/t1mdurden/ps2ui)** & **[`Kevin-Do/Playstation2Intro`](https://github.com/Kevin-Do/Playstation2Intro)** — referências de estética OSDSYS e intro 3D do tema PS2.
- **[`gelenmedya/rustyfiles`](https://github.com/gelenmedya/rustyfiles)** — inspiração principal para o conceito de explorador rápido em Rust, Quick Look, abas e painel inspetor.
- **[`HuhDept/WinRust`](https://github.com/HuhDept/WinRust)** — inspiração para a galeria de personalização e paletas dos temas estilo WinRust.
