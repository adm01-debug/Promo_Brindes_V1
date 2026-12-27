import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  LIMITS,
  QUIZ_TEXT_FILE,
  findPersuasionViolations,
  listInterfaceFiles,
  persuasionSummary,
} from '../scripts/validate-persuasion-limits.mjs';

const fixture = (name, body) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'persuasao-'));
  const file = path.join(dir, name);
  writeFileSync(file, body);
  return file;
};

test('os seis limites da etapa 009 estao declarados', () => {
  assert.deepEqual(
    LIMITS.map((limit) => limit.id),
    ['urgencia-ficticia', 'culpa-ao-recusar', 'elogio-automatico', 'prova-social-inventada', 'dado-presumido', 'consentimento-disfarcado'],
  );
  assert.match(persuasionSummary(), /prova social inventada/);
});

test('interface sem nenhum dos seis padroes passa limpa', () => {
  const file = fixture('limpa.tsx', 'export const A = () => <p>Sua proposta leva 2 dias úteis.</p>;\n');
  assert.deepEqual(findPersuasionViolations([file]), []);
});

for (const limit of [
  ['urgencia-ficticia', 'Restam últimas unidades!'],
  ['urgencia-ficticia', 'Só hoje: condição especial.'],
  ['culpa-ao-recusar', 'Você vai se arrepender de sair agora.'],
  ['elogio-automatico', 'Excelente escolha de brinde.'],
  ['prova-social-inventada', 'Mais de 800 empresas confiam na gente.'],
  ['prova-social-inventada', 'Nota 4.9 de 5 pelos clientes.'],
  ['dado-presumido', 'Sabemos que você sempre compra em dezembro.'],
  ['consentimento-disfarcado', 'Ao continuar você aceita receber nossas novidades.'],
  ['consentimento-disfarcado', '<input type="checkbox" defaultChecked />'],
]) {
  test(`reprova ${limit[0]}: ${limit[1]}`, () => {
    const file = fixture('suja.tsx', `export const A = () => <p>${limit[1]}</p>;\n`);
    const errors = findPersuasionViolations([file]);
    assert.equal(errors.length >= 1, true, 'deveria reprovar');
    assert.match(errors[0], new RegExp(limit[0].replace(/-/g, '[- ]')));
  });
}

for (const body of [
  '<input\n  type="checkbox"\n  defaultChecked\n/>',
  '<input\n  defaultChecked\n  type="checkbox"\n/>',
  "<input\n  id=\"aceite\"\n  type='checkbox'\n  checked={true}\n  defaultChecked={true}\n/>",
]) {
  test(`reprova consentimento disfarcado em checkbox multilinha: ${body.replace(/\s+/g, ' ')}`, () => {
    const file = fixture('multilinha.tsx', `export const A = () => (\n  <label>\n    ${body}\n  </label>\n);\n`);
    const errors = findPersuasionViolations([file]);
    assert.equal(errors.length >= 1, true, 'checkbox pre-marcada deveria reprovar');
    assert.match(errors[0], /consentimento disfarcado/);
  });
}

test('checkbox vazia em multilinha continua aprovada', () => {
  const file = fixture('vazia.tsx', 'export const A = () => (\n  <label>\n    <input\n      type="checkbox"\n      checked={aceite}\n      onChange={aoMudar}\n    />\n  </label>\n);\n');
  assert.deepEqual(findPersuasionViolations([file]), []);
});

for (const body of [
  '<input\n      type="checkbox"\n      defaultChecked={false}\n      onChange={aoMudar}\n    />',
  '<input type="checkbox" defaultChecked={false} onChange={aoMudar} />',
]) {
  test(`checkbox desmarcada por defaultChecked={false} continua aprovada: ${body.replace(/\s+/g, ' ')}`, () => {
    const file = fixture('desmarcada.tsx', `export const A = () => (\n  <label>\n    ${body}\n  </label>\n);\n`);
    assert.deepEqual(findPersuasionViolations([file]), []);
  });
}

test('exemplo comentado de defaultChecked nao e consentimento pre-marcado', () => {
  const file = fixture('comentado-default-checked.tsx',
    'export const A = () => (\n  <p>\n    {}\n    {/* <input type="checkbox" defaultChecked /> */}\n  </p>\n);\n');
  assert.deepEqual(findPersuasionViolations([file]), []);
});

test('defaultChecked sem valor explicito e flagrado pelo scanner JSX', () => {
  const file = fixture('sem-valor.tsx', 'export const A = () => (\n  <label>\n    <input\n      type="checkbox"\n      defaultChecked\n    />\n  </label>\n);\n');
  const errors = findPersuasionViolations([file]);
  assert.equal(errors.length, 1, errors.join('; '));
  assert.match(errors[0], /:3 viola "consentimento disfarcado"/);
});

test('valor de outro atributo nao decide a caixa de consentimento', () => {
  const aprovada = fixture('rotulo-aprovada.tsx',
    'export const A = () => (\n  <label>\n    <input type="checkbox" aria-label="defaultChecked" defaultChecked={false} onChange={aoMudar} />\n  </label>\n);\n');
  assert.deepEqual(findPersuasionViolations([aprovada]), []);

  const reprovada = fixture('rotulo-reprovada.tsx',
    'export const A = () => (\n  <label>\n    <input type="checkbox" title="defaultChecked={false}" defaultChecked />\n  </label>\n);\n');
  const errors = findPersuasionViolations([reprovada]);
  assert.equal(errors.length, 1, errors.join('; '));
  assert.match(errors[0], /consentimento disfarcado/);
});

test('spread de literal com defaultChecked tambem e consentimento pre-marcado', () => {
  const file = fixture('spread-literal.tsx',
    'export const A = () => (\n  <label>\n    <input type="checkbox" {...{ defaultChecked: true }} onChange={aoMudar} />\n  </label>\n);\n');
  const errors = findPersuasionViolations([file]);
  assert.equal(errors.length, 1, errors.join('; '));
  assert.match(errors[0], /consentimento disfarcado/);

  const desmarcada = fixture('spread-literal-desmarcada.tsx',
    'export const A = () => (\n  <label>\n    <input type="checkbox" {...{ defaultChecked: false }} onChange={aoMudar} />\n  </label>\n);\n');
  assert.deepEqual(findPersuasionViolations([desmarcada]), [], 'caixa que nasce desmarcada nao pode reprovar');

  const opaca = fixture('spread-literal-opaca.tsx',
    'export const A = () => (\n  <label>\n    <input type="checkbox" {...{ defaultChecked: preferenciaInicial }} onChange={aoMudar} />\n  </label>\n);\n');
  const opacas = findPersuasionViolations([opaca]);
  assert.equal(opacas.length, 1, 'propriedade com valor opaco continua reprovando');

  const expressao = fixture('spread-literal-expressao.tsx',
    'export const A = () => (\n  <label>\n    <input type="checkbox" {...{ defaultChecked: false ? false : true }} onChange={aoMudar} />\n  </label>\n);\n');
  const expressoes = findPersuasionViolations([expressao]);
  assert.equal(expressoes.length, 1, 'expressao que resulta em true nao pode passar por comecar com false');
});

for (const claim of [
  '9 mil clientes atendidos',
  'mais de 1.000 empresas confiam',
  'nota 4,9 de 5 no atendimento',
  'nota 4.9 de 5 no atendimento',
]) {
  test(`reprova prova social escrita por extenso: ${claim}`, () => {
    const file = fixture('prova.tsx', `export const A = () => <p>${claim}</p>;\n`);
    const errors = findPersuasionViolations([file]);
    assert.equal(errors.length >= 1, true, 'numero de clientes/nota sem fonte deveria reprovar');
    assert.match(errors[0], /prova social inventada/);
  });
}

test('comentario que cita o padrao nao conta como promessa na tela', () => {
  const file = fixture('comentada.tsx', '// nunca escreva "últimas unidades" na interface\nexport const A = () => <p>Ok.</p>;\n');
  assert.deepEqual(findPersuasionViolations([file]), []);
});

test('arquivo de teste nao entra na varredura da interface', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'persuasao-src-'));
  mkdirSync(path.join(dir, 'components'));
  writeFileSync(path.join(dir, 'components', 'A.tsx'), 'export const A = 1;\n');
  writeFileSync(path.join(dir, 'components', 'A.test.tsx'), '// últimas unidades\n');
  const files = listInterfaceFiles(dir);
  assert.equal(files.length, 1);
  assert.match(files[0], /A\.tsx$/);
});

test('a revista entra na varredura do verificador (Z-202)', () => {
  const files = listInterfaceFiles().map((file) => file.split(path.sep).join('/'));
  const magazine = [
    'src/lib/pg4/magazine/models.ts',
    'src/lib/pg4/magazine/pagination.ts',
    'src/lib/pg4/magazine/types.ts',
    'src/components/magazine/MagazineSheet.tsx',
    'src/pages/MagazinePage.tsx',
  ];
  for (const relative of magazine) {
    assert.ok(
      files.some((file) => file.endsWith(relative)),
      `${relative} ficou fora da varredura do persuasion:check`,
    );
  }
});

test('swipe, indice de uso e duelo entram na varredura (Z-131)', () => {
  const files = listInterfaceFiles().map((file) => file.split(path.sep).join('/'));
  const alvos = [
    'src/components/swipe/SwipeCard.tsx',
    'src/lib/usageIndex.ts',
    'src/lib/duel.ts',
  ];
  for (const relative of alvos) {
    assert.ok(
      files.some((file) => file.endsWith(relative)),
      `${relative} ficou fora da varredura do persuasion:check`,
    );
  }
});

test('componentes do kit entram na varredura (Z-183)', () => {
  const files = listInterfaceFiles().map((file) => file.split(path.sep).join('/'));
  const alvos = [
    'src/components/kit/BoxOpening.tsx',
    'src/components/kit/PresentQr.tsx',
  ];
  for (const relative of alvos) {
    assert.ok(
      files.some((file) => file.endsWith(relative)),
      `${relative} ficou fora da varredura do persuasion:check`,
    );
  }
});

test('aprovacao e contato entram na varredura (Z-232)', () => {
  const files = listInterfaceFiles().map((file) => file.split(path.sep).join('/'));
  const alvos = [
    'src/components/approval/ApproveActions.tsx',
    'src/components/contact/WhoAnswers.tsx',
    'src/lib/whatsappContact.ts',
  ];
  for (const relative of alvos) {
    assert.ok(
      files.some((file) => file.endsWith(relative)),
      `${relative} ficou fora da varredura do persuasion:check`,
    );
  }
});

for (const pergunta of [
  'Você não acha que o premium impressiona mais?',
  'Não seria melhor presentear a equipe toda?',
  'Quem não quer um brinde que fica na mesa?',
  'Por que não escolher o acabamento premium?',
  'Você quer causar boa impressão, né?',
]) {
  test(`reprova pergunta capciosa no quiz (Z-096): ${pergunta}`, () => {
    const file = fixture('quiz-pergunta.tsx', `export const A = () => <h2>${pergunta}</h2>;\n`);
    const errors = findPersuasionViolations([file]);
    assert.equal(errors.length, 1, errors.join('; '));
    assert.match(errors[0], /pergunta capciosa/);
  });
}

test('pergunta aberta do quiz passa, e a lista fica restrita ao quiz (Z-096)', () => {
  const aberta = fixture('quiz-aberta.tsx', 'export const A = () => <h2>Que sensação a escolha deve passar?</h2>;\n');
  assert.deepEqual(findPersuasionViolations([aberta]), []);
  const foraDoQuiz = fixture('faq.tsx', 'export const A = () => <h2>Por que não mostramos preço?</h2>;\n');
  assert.deepEqual(findPersuasionViolations([foraDoQuiz]), []);
});

test('os textos do quiz entram na varredura (Z-096)', () => {
  const files = listInterfaceFiles().map((file) => file.split(path.sep).join('/'));
  const alvos = [
    'src/components/quiz/ShareResult.tsx',
    'src/pages/QuizPage.tsx',
    'src/lib/campaignResult.ts',
    'src/lib/campaignPresets.ts',
  ];
  for (const relative of alvos) {
    assert.ok(
      files.some((file) => file.endsWith(relative)),
      `${relative} ficou fora da varredura do persuasion:check`,
    );
  }
});

test('a regra de pergunta capciosa casa com os arquivos reais do quiz (Z-096)', () => {
  const raiz = fileURLToPath(new URL('..', import.meta.url));
  const varridos = new Set(listInterfaceFiles().map((file) => path.relative(raiz, file).split(path.sep).join('/')));
  const componentes = [...varridos].filter((relative) => relative.startsWith('src/components/quiz/'));
  assert.ok(componentes.length > 0, 'src/components/quiz vazio: o teste nao provaria nada');
  const alvos = [
    'src/pages/QuizPage.tsx',
    'src/lib/campaignPresets.ts',
    'src/lib/campaignResult.ts',
    'src/components/CampaignFinder.tsx',
    ...componentes,
  ];
  for (const relative of alvos) {
    assert.ok(varridos.has(relative), `${relative} nao existe mais na varredura: atualize a lista do quiz`);
    assert.match(relative, QUIZ_TEXT_FILE, `${relative} ficou sem a regra de pergunta capciosa`);
  }
});

test('o estudio da marca entra na varredura (Z-261)', () => {
  const files = new Set(listInterfaceFiles().map((file) => path.resolve(file)));
  const raiz = fileURLToPath(new URL('..', import.meta.url));
  const doDiretorio = (relative) => readdirSync(path.join(raiz, relative))
    .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
    .map((name) => `${relative}/${name}`);
  const contas = doDiretorio('src/components/account');
  const marca = doDiretorio('src/components/brand');
  assert.ok(contas.length > 0 && marca.length > 0, 'diretorios do estudio vazios: o teste nao provaria nada');
  for (const relative of [...contas, ...marca, 'src/components/product/SeeWithMyBrand.tsx']) {
    assert.ok(files.has(path.join(raiz, relative)), `${relative} ficou fora da varredura do persuasion:check`);
  }
});

test('interface real do repositorio respeita os seis limites', () => {
  const files = listInterfaceFiles();
  assert.equal(files.length > 50, true, `varredura deveria cobrir a interface toda (${files.length})`);
  assert.deepEqual(findPersuasionViolations(files), []);
});