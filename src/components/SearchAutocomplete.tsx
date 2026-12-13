import { ArrowRight, History, Search, X } from 'lucide-react';
import { type FormEvent, type KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from 'react';
import { clearRecentSearches, readRecentSearches, saveRecentSearch } from '../lib/recentSearches';
import { buildSearchSuggestions, type SearchSuggestion } from '../lib/search';
import type { Category } from '../types';

interface SearchAutocompleteProps {
  variant: 'hero' | 'catalog' | 'header';
  inputId: string;
  label: string;
  value: string;
  placeholder: string;
  categories: Category[];
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  onSelect: (suggestion: SearchSuggestion) => void;
  onClear?: () => void;
  /**
   * Z-063: sugestoes que so a tela sabe montar (a busca por intencao do catalogo
   * depende dos presets de campanha). O componente so exibe e escolhe; quem
   * calcula jamais sai da carga inicial.
   */
  extraSuggestions?: SearchSuggestion[];
}

const SUGGESTION_LIMIT = 6;

export function SearchAutocomplete({
  variant,
  inputId,
  label,
  value,
  placeholder,
  categories,
  onChange,
  onSubmit,
  onSelect,
  onClear,
  extraSuggestions,
}: SearchAutocompleteProps) {
  const listboxId = useId();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  // N-170: buscas recentes aparecem quando o campo está vazio (ou com uma letra,
  // insuficiente para as sugestões) e some do histórico por um botão próprio.
  // Lida no primeiro render (navegador) para a abertura do campo já conhecer a
  // lista; `open` só controla a exibição — assim abrir não anuncia nada (N-122).
  const [recent, setRecent] = useState<string[]>(readRecentSearches);
  // O valor chega por prop: em `onSubmit` a prop ainda tem o texto anterior.
  const valueRef = useRef(value);
  valueRef.current = value;
  const localSuggestions = useMemo(() => buildSearchSuggestions(value, categories), [categories, value]);
  // O literal ("Buscar ?termo?") continua em primeiro lugar; as intencoes vem
  // antes das ideias e categorias porque descrevem o pedido, nao o produto.
  const suggestions = useMemo(() => {
    if (!extraSuggestions?.length) return localSuggestions;
    const [literal, ...rest] = localSuggestions;
    return [...(literal ? [literal] : []), ...extraSuggestions, ...rest]
      .filter((item, index, all) => all.findIndex((candidate) => candidate.id === item.id) === index)
      .slice(0, SUGGESTION_LIMIT);
  }, [extraSuggestions, localSuggestions]);
  const showRecent = open && value.trim().length < 2 && recent.length > 0;
  const visible = open && (suggestions.length > 0 || showRecent);
  // Anuncia o que está na tela: fechada a lista, nada a anunciar (N-122).
  const statusMessage = !open
    ? ''
    : suggestions.length > 0
    ? `${suggestions.length} ${suggestions.length === 1 ? 'sugestão disponível' : 'sugestões disponíveis'}. Use as setas para escolher.`
    : showRecent
      ? `${recent.length} ${recent.length === 1 ? 'busca recente' : 'buscas recentes'}.`
      : '';

  useEffect(() => setActiveIndex(-1), [value]);

  function submit(event: FormEvent) {
    event.preventDefault();
    setOpen(false);
    setRecent(saveRecentSearch(valueRef.current));
    onSubmit(valueRef.current.trim());
  }

  function chooseRecent(term: string) {
    setOpen(false);
    setActiveIndex(-1);
    setRecent(saveRecentSearch(term));
    onSubmit(term);
  }

  function forgetRecent() {
    clearRecentSearches();
    setRecent([]);
  }

  function choose(suggestion: SearchSuggestion) {
    setOpen(false);
    setActiveIndex(-1);
    onSelect(suggestion);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (event.key === 'ArrowDown' && showRecent) {
      event.preventDefault();
      setOpen(true);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!suggestions.length) return;
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) => {
        if (event.key === 'ArrowDown') return current >= suggestions.length - 1 ? 0 : current + 1;
        return current <= 0 ? suggestions.length - 1 : current - 1;
      });
      return;
    }
    if (event.key === 'Enter' && visible && activeIndex >= 0) {
      event.preventDefault();
      const suggestion = suggestions[activeIndex];
      if (suggestion) choose(suggestion);
    }
  }

  const formClass = variant === 'hero' ? 'hero-search smart-search' : variant === 'catalog' ? 'catalog-search smart-search' : 'header-search smart-search';
  const submitClass = variant === 'catalog' ? 'catalog-search__submit' : undefined;
  const landmarkLabel = variant === 'hero'
    ? 'Busca principal da página inicial'
    : variant === 'catalog'
      ? 'Busca principal do catálogo'
      : 'Busca no cabeçalho';

  return (
    <form
      className={formClass}
      role="search"
      aria-label={landmarkLabel}
      onSubmit={submit}
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
          setActiveIndex(-1);
        }
      }}
    >
      <Search size={21} aria-hidden="true" />
      <label className="sr-only" htmlFor={inputId}>{label}</label>
      <input
        id={inputId}
        type="search"
        enterKeyHint="search"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        value={value}
        onChange={(event) => { onChange(event.target.value); setOpen(true); }}
        onKeyDown={handleKeyDown}
        onClick={() => setOpen(true)}
        placeholder={placeholder}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={visible}
        aria-controls={listboxId}
        aria-activedescendant={visible && activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined}
      />
      {variant === 'catalog' && value && onClear && (
        <button className="catalog-search__clear" type="button" aria-label="Limpar busca" onClick={() => { setOpen(false); onClear(); }}>
          <X size={18} />
        </button>
      )}
      <button className={submitClass} type="submit" aria-label={variant === 'hero' ? 'Explorar produtos' : 'Buscar'}>
        {variant === 'hero' ? <>Explorar <ArrowRight size={17} /></> : variant === 'catalog' ? 'Buscar' : <Search size={16} aria-hidden="true" />}
      </button>
      <div id={listboxId} className={`search-suggestions ${visible ? 'is-open' : ''}`} role="listbox" aria-label="Sugestões de busca">
        {showRecent && (
          <>
            {recent.map((term) => (
              <button
                key={`recent-${term}`}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={false}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => chooseRecent(term)}
              >
                <span><History size={15} aria-hidden="true" /> {term}</span>
                <small>Busca recente</small>
              </button>
            ))}
            <button type="button" tabIndex={-1} className="search-suggestions__clear" onMouseDown={(event) => event.preventDefault()} onClick={forgetRecent}>
              Limpar buscas recentes
            </button>
          </>
        )}
        {suggestions.map((suggestion, index) => (
          <button
            id={`${listboxId}-${index}`}
            key={suggestion.id}
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={activeIndex === index}
            className={activeIndex === index ? 'is-active' : ''}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => setActiveIndex(index)}
            onClick={() => choose(suggestion)}
          >
            <span>{suggestion.label}</span>
            <small>{suggestion.kind === 'category' ? 'Categoria' : suggestion.kind === 'query' ? 'Busca' : suggestion.kind === 'campaign' ? 'Intenção' : 'Ideia'}</small>
          </button>
        ))}
      </div>
      <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{statusMessage}</span>
    </form>
  );
}
