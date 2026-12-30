#!/usr/bin/env node
/**
 * Encadeia `scripts/liberar-preview-e2e.sh` a partir do Node, para o registro
 * de automacao (helper com caller explicito) e para quem estiver no Windows.
 * Uso: node scripts/liberar-preview-e2e.mjs [porta]
 */
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const alvo = join(aqui, 'liberar-preview-e2e.sh');
const porta = process.argv[2] ?? '4175';
const r = spawnSync('bash', [alvo, porta], { stdio: 'inherit' });
process.exit(r.status ?? 1);
