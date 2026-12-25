import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const page = readFileSync(join(process.cwd(), 'src/pages/QuotePage.tsx'), 'utf8');
const css = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');

/** N-139 · rascunho recuperado precisa dizer quando foi salvo e como sair. */
describe('N-139 · aviso de rascunho recuperado com data e saída', () => {
  it('anuncia o rascunho recuperado com papel amigável e nome próprio', () => {
    expect(page).toContain('<aside className="quote-draft-resume" role="status" aria-label="Rascunho recuperado">');
  });

  it('mostra a data no formato brasileiro e a retenção', () => {
    expect(page).toContain("toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })");
    expect(page).toContain('Recuperamos o que você preencheu em');
    expect(page).toContain('{QUOTE_DRAFT_RETENTION_LABEL}');
  });

  it('dá uma saída explícita sem apagar o formulário', () => {
    expect(page).toContain('onClick={dismissDraftNotice}>Descartar aviso</button>');
    expect(page).toContain('const showDraftResume = Boolean(draftResumeLabel) && !draftDismissed;');
    expect(page).toContain('setDraftDismissed(true);');
  });

  it('tem estilo próprio e visível', () => {
    expect(css).toContain('.quote-draft-resume { display: flex;');
  });
});

/** N-140 · a barra de etapas precisa ser legível em texto e no leitor de tela. */
describe('N-140 · progresso textual e etapa atual', () => {
  it('diz o passo em texto antes da lista', () => {
    expect(page).toContain('<p className="quote-steps__count">Passo 2 de 3 · Briefing</p>');
  });

  it('marca a etapa corrente e trata os ícones como decoração', () => {
    expect(page).toContain('<li className="is-current" aria-current="step">');
    expect(page).toContain('<span aria-hidden="true"><CheckCircle2 /></span>');
    expect(page).toContain('<small>Etapa atual</small>');
  });

  it('o rótulo extra não herda o círculo numerado', () => {
    expect(css).toContain('.quote-steps li > .quote-steps__label { width: auto;');
  });
});

/**
 * N-142 · o mesmo padrão vale para o montador de kit: o recado da composição
 * retomada aparece uma vez por sessão e tem saída que não apaga nada. Os dois
 * ajudantes (`markKitDraftNoticeSeen`/`hasSeenKitDraftNotice`) existiam em
 * `src/lib/kitDraft.ts` e nenhuma tela os importava — o aviso voltava a cada
 * visita e a única saída era "Começar do zero", que apaga a composição.
 */
describe('N-142 · aviso de composição retomada no montador de kit', () => {
  const kitPage = readFileSync(join(process.cwd(), 'src/pages/KitBuilderPage.tsx'), 'utf8');

  it('importa e usa os dois ajudantes do aviso', () => {
    expect(kitPage).toContain('hasSeenKitDraftNotice');
    expect(kitPage).toContain('markKitDraftNoticeSeen');
  });

  it('não mostra o recado já visto nesta sessão', () => {
    expect(kitPage).toContain('useState(hasSeenKitDraftNotice() ? undefined : restoredDraft?.updatedAt)');
  });

  it('marca como visto na mesma condição em que o recado aparece', () => {
    expect(kitPage).toContain('if (draftRestoredAt && Object.keys(selected).length > 0) markKitDraftNoticeSeen();');
  });

  it('dá uma saída que não apaga a composição, como no orçamento', () => {
    expect(kitPage).toContain('markKitDraftNoticeSeen(); setDraftRestoredAt(undefined); }}>Descartar aviso</button>');
  });
});
