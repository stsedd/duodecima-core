#!/usr/bin/env node
/* Aplica scripts/kits/erratas.cjs ao data/kits.json já publicado, sem precisar do export da Oficina.
   Uso: node scripts/kits/aplicar-erratas.cjs
   O build (build.cjs) aplica as mesmas erratas, então uma reconstrução a partir da Oficina não as perde. */
'use strict';
const fs = require('fs');
const path = require('path');
const ERRATAS = require('./erratas.cjs');

const ARQ = path.resolve(__dirname, '..', '..', 'data', 'kits.json');
const kits = JSON.parse(fs.readFileSync(ARQ, 'utf8'));
const usadas = new Set();
for (const d of kits.deities) {
  for (const a of d.abilities) {
    ERRATAS['*'](a);
    const f = ERRATAS[d.id + ':' + a.id];
    if (!f) continue;
    f(a);
    usadas.add(d.id + ':' + a.id);
  }
}
const faltam = Object.keys(ERRATAS).filter(k => k !== '*' && !usadas.has(k));
fs.writeFileSync(ARQ, JSON.stringify(kits) + '\n');
console.log(`erratas aplicadas: ${usadas.size}` + (faltam.length ? `; sem carta correspondente: ${faltam.join(', ')}` : ''));
if (faltam.length) process.exitCode = 1;
