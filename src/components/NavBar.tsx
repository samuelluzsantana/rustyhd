import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  Clapperboard,
  Home,
  PanelLeft,
  PanelRight,
  RefreshCw,
  Search,
  Tag,
  X,
} from "lucide-react";
import { splitBreadcrumbs } from "../utils";
import type { TabTarget } from "../types";
import { TAG_DEFS } from "../types";
import { AeroCinemaIcon, AeroHomeIcon, AeroTagOrb } from "./AeroIcons";

interface Props {
  target: TabTarget;
  canBack: boolean;
  canForward: boolean;
  canUp: boolean;
  searchQuery: string;
  searchAllHd: boolean;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  sidebarOpen: boolean;
  inspectorOpen: boolean;
  inspectorAvailable: boolean;
  isPs2?: boolean;
  isAero?: boolean;
  onBack: () => void;
  onForward: () => void;
  onUp: () => void;
  onRefresh: () => void;
  onNavigateHome: () => void;
  onNavigatePath: (path: string) => void;
  onSearchChange: (q: string) => void;
  onToggleSearchScope: () => void;
  onToggleSidebar: () => void;
  onToggleInspector: () => void;
}

export const NavBar: React.FC<Props> = ({
  target,
  canBack,
  canForward,
  canUp,
  searchQuery,
  searchAllHd,
  searchInputRef,
  sidebarOpen,
  inspectorOpen,
  inspectorAvailable,
  isPs2 = false,
  isAero = false,
  onBack,
  onForward,
  onUp,
  onRefresh,
  onNavigateHome,
  onNavigatePath,
  onSearchChange,
  onToggleSearchScope,
  onToggleSidebar,
  onToggleInspector,
}) => {
  const [editing, setEditing] = useState(false);
  const [pathDraft, setPathDraft] = useState("");
  const editRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      setTimeout(() => {
        editRef.current?.focus();
        editRef.current?.select();
      }, 10);
    }
  }, [editing]);

  const startEditing = () => {
    setPathDraft(target.kind === "folder" ? target.path : "");
    setEditing(true);
  };

  const commitEdit = () => {
    const trimmed = pathDraft.trim();
    setEditing(false);
    if (trimmed) {
      onNavigatePath(trimmed);
    }
  };

  const crumbs = target.kind === "folder" ? splitBreadcrumbs(target.path) : [];
  const tagInfo =
    target.kind === "tag" ? TAG_DEFS.find((t) => t.id === target.tag) : undefined;

  return (
    <div className="navbar">
      <div className="nav-arrows">
        {isAero ? (
          <div className="aero-orb-capsule" role="group" aria-label="Histórico de navegação">
            <button
              type="button"
              className="aero-orb-btn back"
              disabled={!canBack}
              onClick={onBack}
              title="Voltar (Alt+←)"
            >
              <ArrowLeft size={16} strokeWidth={2.7} />
            </button>
            <button
              type="button"
              className="aero-orb-btn forward"
              disabled={!canForward}
              onClick={onForward}
              title="Avançar (Alt+→)"
            >
              <ArrowRight size={14} strokeWidth={2.6} />
            </button>
          </div>
        ) : (
          <>
            <button
              className="icon-btn"
              disabled={!canBack}
              onClick={onBack}
              title="Voltar (Alt+←)"
            >
              <ArrowLeft size={15} />
            </button>
            <button
              className="icon-btn"
              disabled={!canForward}
              onClick={onForward}
              title="Avançar (Alt+→)"
            >
              <ArrowRight size={15} />
            </button>
          </>
        )}
        <button
          className="icon-btn"
          disabled={!canUp}
          onClick={onUp}
          title="Pasta acima (Alt+↑)"
        >
          <ArrowUp size={15} />
        </button>
        <button className="icon-btn" onClick={onRefresh} title="Atualizar (F5)">
          <RefreshCw size={14} />
        </button>
      </div>

      <div
        className={`breadcrumb-pill ${editing ? "editing" : ""}`}
        onClick={(e) => {
          if (e.target === e.currentTarget && !editing) startEditing();
        }}
        title="Clique no espaço vazio para digitar um caminho"
      >
        {editing ? (
          <input
            ref={editRef}
            className="path-input"
            value={pathDraft}
            placeholder="Ex: H:\Filmes"
            onChange={(e) => setPathDraft(e.target.value)}
            onBlur={() => setEditing(false)}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitEdit();
              if (e.key === "Escape") setEditing(false);
            }}
          />
        ) : (
          <>
            <button className="crumb-btn home-crumb" onClick={onNavigateHome} title="Início">
              {isAero ? <AeroHomeIcon size={15} /> : <Home size={13} />}
            </button>
            {target.kind === "home" && (
              <>
                <ChevronRight size={13} className="crumb-sep" />
                <span className="crumb-btn last">
                  <span className="crumb-text">Início do HD</span>
                </span>
              </>
            )}
            {target.kind === "cinema" && (
              <>
                <ChevronRight size={13} className="crumb-sep" />
                <span className="crumb-btn last">
                  {isAero ? (
                    <AeroCinemaIcon size={14} />
                  ) : (
                    <Clapperboard size={12} color="#f5c518" />
                  )}
                  <span className="crumb-text">Cinema · Filmes &amp; Séries</span>
                </span>
              </>
            )}
            {target.kind === "tag" && (
              <>
                <ChevronRight size={13} className="crumb-sep" />
                <span className="crumb-btn last">
                  {isAero ? (
                    <AeroTagOrb color={tagInfo?.color ?? "#38bdf8"} size={10} />
                  ) : (
                    <Tag size={12} color={tagInfo?.color} />
                  )}
                  <span className="crumb-text">Tag: {tagInfo?.label ?? target.tag}</span>
                </span>
              </>
            )}
            {crumbs.map((c, idx) => (
              <React.Fragment key={c.path}>
                <ChevronRight size={13} className="crumb-sep" />
                <button
                  className={`crumb-btn ${idx === crumbs.length - 1 ? "last" : ""}`}
                  onClick={() => onNavigatePath(c.path)}
                  title={c.path}
                >
                  <span className="crumb-text">{c.label}</span>
                </button>
              </React.Fragment>
            ))}
          </>
        )}
      </div>

      <div className={`search-box ${target.kind === "cinema" ? "cinema-wide" : ""}`}>
        <Search size={14} color="var(--text-dim)" />
        <input
          ref={searchInputRef}
          className="search-input"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={
            target.kind === "cinema"
              ? "Buscar filme, série, ator, diretor ou ano (ex: 2008)..."
              : searchAllHd
                ? "Buscar no HD inteiro..."
                : "Filtrar pasta..."
          }
        />
        {searchQuery && (
          <button
            className="icon-btn"
            style={{ width: 20, height: 20 }}
            onClick={() => onSearchChange("")}
            title="Limpar busca"
          >
            <X size={12} />
          </button>
        )}
        {target.kind === "cinema" ? (
          <span
            className="scope-toggle hd"
            style={{ cursor: "default" }}
            title="Busca inteligente em título, ano, elenco, direção, gênero e episódios"
          >
            Catálogo
          </span>
        ) : (
          <button
            className={`scope-toggle ${searchAllHd ? "hd" : ""}`}
            onClick={onToggleSearchScope}
            title="Alternar entre filtrar esta pasta ou buscar recursivamente em todo o HD"
          >
            {searchAllHd ? "HD todo" : "Pasta"}
          </button>
        )}
      </div>

      <div className="panel-toggles">
        <button
          type="button"
          className={`panel-toggle-btn ${sidebarOpen ? "active" : "inactive"}`}
          aria-pressed={sidebarOpen}
          aria-label={sidebarOpen ? "Ocultar barra lateral" : "Mostrar barra lateral"}
          title={
            sidebarOpen
              ? "Ocultar barra lateral (Ctrl+B)"
              : "Mostrar barra lateral (Ctrl+B)"
          }
          onClick={onToggleSidebar}
        >
          {isPs2 && <span className={`ps2-led-dot ${sidebarOpen ? "cyan" : ""}`} />}
          {isAero && <span className="panel-led" aria-hidden="true" />}
          <PanelLeft size={isAero ? 14 : 15} />
          {isAero && <span>Painel</span>}
        </button>

        <button
          type="button"
          className={`panel-toggle-btn ${inspectorAvailable && inspectorOpen ? "active" : "inactive"}`}
          disabled={!inspectorAvailable}
          aria-pressed={inspectorAvailable && inspectorOpen}
          aria-label={
            inspectorOpen
              ? "Ocultar painel de informações"
              : "Mostrar painel de informações"
          }
          title={
            !inspectorAvailable
              ? "Painel de informações indisponível no modo Cinema"
              : inspectorOpen
                ? "Ocultar painel de informações (Ctrl+I)"
                : "Mostrar painel de informações (Ctrl+I)"
          }
          onClick={onToggleInspector}
        >
          {isPs2 && (
            <span
              className={`ps2-led-dot ${inspectorAvailable && inspectorOpen ? "cyan" : ""}`}
            />
          )}
          {isAero && <span className="panel-led" aria-hidden="true" />}
          <PanelRight size={isAero ? 14 : 15} />
          {isAero && <span>Prévia</span>}
        </button>
      </div>
    </div>
  );
};
