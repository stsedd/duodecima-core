#!/usr/bin/env node
/* Builds data/kits.json (the new divine kits: skill trees H1–H10) from the
   "Oficina de Kits Divinos" artifact.

   Usage:
     node scripts/kits/build.cjs --oficina <dir with index.json, system.json, deities/> \
                                 --export <oficina export JSON (schema duodecima-kit-workbench)>

   Two layers, both required (see the Oficina handoff):
     - the artifact files (data/deities/<id>.json) are the base;
     - the export's overlay (the artifact database) wins: an abilities/<uid> doc replaces the
       whole ability with the same uid, and a deities/<id> board replaces the file's board.

   Only cards that players may see go out: status "aprovada", plus "original" cards that were not
   superseded (Core cards still in force). Staff-only fields (pending, balanceNotes, proposal,
   versions, flags, hist, profile) never leave this script.

   Player-facing text: the polished texts in scripts/kits/texto/<deity>.cjs replace the workshop
   text when the source hash still matches; everything is converted from "a prole" to "você".
   Then limpa.cjs strips workshop leftovers (pasted Discord messages, emoji codes, change history)
   and correcoes.cjs applies one-off fixes per card. Line breaks of the workshop text are kept.
   Last, erratas.cjs applies staff rule errata per card (whole fields; also applied to the published
   kits.json by aplicar-erratas.cjs). */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const voce = require('./voce.cjs');
const limpa = require('./limpa.cjs');
const CORRECOES = require('./correcoes.cjs');
const ERRATAS = require('./erratas.cjs');

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, v, i, a) => (v.startsWith('--') ? acc.concat([[v.slice(2), a[i + 1]]]) : acc), []));
if (!args.oficina || !args.export) { console.error('usage: build.cjs --oficina <dir> --export <file>'); process.exit(1); }
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'data', 'kits.json');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));

const index = read(path.join(args.oficina, 'index.json'));
const system = read(path.join(args.oficina, 'system.json'));
const exp = read(args.export);
if (exp.schema !== 'duodecima-kit-workbench') throw new Error('export: unexpected schema ' + exp.schema);
const overlay = exp.overlay || {};

/* ---------- Decisions that are not in the Oficina data ---------- */
// Levels confirmed by the Staff on 08/12/2026 (Árvore de Habilidades page).
const LEVELS = [1, 5, 10, 20, 25, 35, 45, 60, 70, 80];
// Energy cost per slot (H1–H10) confirmed by Edd on 09/12/2026; the Oficina still lists the older costs.
const COSTS = [10, 20, 30, 40, 60, 75, 90, 105, 115, 130];
// Access per the upload handoff (08/12/2026) and Edd (09/12: Vênus is VIP); everything else is free.
const ACCESS = {
  teste: ['iuppiter', 'netuno', 'plutao', 'summanus', 'marte', 'bellona', 'juno', 'proserpina', 'juventas', 'jano'],
  vip: ['febo', 'vesta', 'aeolos', 'fortuna', 'venus']
};
const SKIP = { minerva: 'sem kit', fama: 'retirada' };
const CLOSED = { fobetor: 'Fechada para novos personagens; o kit segue valendo para os filhos que já existem.' };

/* ---------- Helpers ---------- */
const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
// Keeps the line breaks (lists, headings) of the workshop text; only for output, never for the hash.
const cleanML = s => String(s || '').replace(/\r/g, '').split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
const capML = s => s.replace(/^([a-zà-ÿ])/, c => c.toUpperCase());
const cap =s => (s ? s[0].toUpperCase() + s.slice(1) : s);
const hash = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 10);
const shortId = uid => String(uid).split(':')[1];
const deityOf = uid => String(uid).split(':')[0];
const PUBLIC = a => a.status === 'aprovada' || (a.status === 'original' && !a.superseded);

// Same source text and hash as the preview build, so polished texts keep matching.
function sourceText(a, cl = clean) {
  const t = a.training || {};
  const note = cl(a.doc && a.doc.note);
  if (t.mode === 'tres' && (t.t1 || t.t2 || t.t3)) return { mode: 'tres', e: cl(t.t1), e2: cl(t.t2), e3: cl(t.t3), note };
  return { mode: 'fixo', e: cl(t.base) || note, e2: '', e3: '', note: t.base ? note : '' };
}

/* ---------- Player text: cleanup, "você", one-off fixes ---------- */
const texto = s => voce.condicaoNeutra(voce(limpa(s || '')));
const usadas = new Set();
function corrige(deus, id, campos) {
  for (const chave of [deus + ':' + id, '*:' + id]) {
    for (const [de, para] of CORRECOES[chave] || []) {
      let achou = false;
      for (const k of Object.keys(campos)) if (campos[k] && campos[k].includes(de)) { campos[k] = campos[k].split(de).join(para); achou = true; }
      if (achou) usadas.add(chave + ' ' + de);
    }
  }
  return campos;
}

const progression = system.progression.current.map((p, i) => ({ slot: p.slot, level: LEVELS[i], cost: COSTS[i] }));
const progBySlot = new Map(progression.map(p => [p.slot, p]));
// An ability's own cost follows the slot table unless it is an exception (e.g. 200 at H10): a cost equal to the
// Oficina's older slot cost, or already equal to the new one, becomes the new slot cost.
const custoAntigo = new Map(system.progression.current.map(p => [p.slot, p.cost]));
const custoDe = (a, p) => {
  const proprio = a.prog && a.prog.cost;
  if (!p) return proprio || null;
  return !proprio || proprio === custoAntigo.get(p.slot) || proprio === p.cost ? p.cost : proprio;
};

/* ---------- Merge files + database overlay ---------- */
const deities = {};
for (const ent of index.deities) {
  const f = path.join(args.oficina, 'deities', ent.id + '.json');
  if (fs.existsSync(f)) deities[ent.id] = read(f);
}
for (const [uid, doc] of Object.entries(overlay.abilities || {})) {
  const d = deities[doc.deityId || deityOf(uid)];
  if (!d) continue;
  const i = d.abilities.findIndex(x => x.uid === uid);
  if (i >= 0) d.abilities[i] = doc; else d.abilities.push(doc);
}
for (const [id, doc] of Object.entries(overlay.deities || {})) {
  const d = deities[id];
  if (!d) continue;
  for (const [k, v] of Object.entries(doc)) {
    if (k === 'board') d.board = Object.assign({}, d.board, v);
    else d[k] = v;
  }
}

/* ---------- Build ---------- */
const log = { dropped: [], counts: [], accessDiff: [] };
const out = {
  schemaVersion: 1,
  updatedAt: new Date().toISOString().slice(0, 10),
  source: {
    oficina: 'Oficina de Kits Divinos',
    oficinaGeneratedAt: index.generatedAt || null,
    exportedAt: exp.exportedAt || null
  },
  rules: {
    actives: 10,
    passives: 7,
    fixedTrainingSlots: system.progression.fixedTrainingSlots || 4,
    stakes: ['0–15', '16–29', '30+'],
    authoredAbilityLevels: [50, 100],
    exceptionalCostMax: system.progression.exceptionalMax || 200
  },
  progression,
  groups: index.groups.slice().sort((a, b) => a.order - b.order).map(g => ({ id: g.id, name: g.name })),
  deities: []
};

for (const ent of index.deities) {
  const d = deities[ent.id];
  if (!d || SKIP[ent.id]) continue;
  const all = d.abilities;
  // Superseded/based-on links: a prerequisite that names an old card points to the card in force.
  const successor = {};
  for (const a of all) {
    if (a.superseded && a.supersededBy) successor[a.uid] = a.supersededBy;
    if (a.basedOn && PUBLIC(a)) successor[a.basedOn] = successor[a.basedOn] || a.uid;
  }
  const visible = all.filter(PUBLIC);
  const visibleUids = new Set(visible.map(a => a.uid));
  const resolve = uid => { let u = uid, n = 0; while (successor[u] && !visibleUids.has(u) && n++ < 5) u = successor[u]; return u; };

  let lap = {};
  const lf = path.join(__dirname, 'texto', ent.id + '.cjs');
  if (fs.existsSync(lf)) lap = require(lf);

  const convPrereq = (g, owner) => {
    if (!g || !Array.isArray(g.items)) return null;
    const items = [];
    for (const it of g.items) {
      if (it.items) { const sub = convPrereq(it, owner); if (sub) items.push(sub); continue; }
      if (it.type === 'domainCount') {
        if (it.domain && it.count) items.push({ domain: it.domain, count: Number(it.count) });
        else log.dropped.push(`${owner}: domainCount incompleto`);
        continue;
      }
      if (it.uid) {
        const u = resolve(it.uid);
        // Prerequisites are always kept (Edd, 09/12). One that names a card outside the public kit (still in
        // review, or archived) keeps its name, so the Guia and the Ficha can show it; it can't be met until the card is in.
        if (deityOf(u) === ent.id && !visibleUids.has(u)) {
          const alvo = all.find(x => x.uid === u);
          log.dropped.push(`${owner}: pede ${u}${alvo ? ` (${alvo.name}, ${alvo.status})` : ' (não existe na Oficina)'}`);
          items.push(alvo ? { ability: shortId(u), name: alvo.name } : { ability: shortId(u) });
          continue;
        }
        items.push(deityOf(u) === ent.id ? { ability: shortId(u) } : { ability: shortId(u), deity: deityOf(u) });
        continue;
      }
      log.dropped.push(`${owner}: item de pré-requisito desconhecido ${JSON.stringify(it)}`);
    }
    if (!items.length) return null;
    return { op: g.op === 'AND' ? 'E' : 'OU', items };
  };

  const abilities = visible.map(a => {
    const id = shortId(a.uid);
    const src = sourceText(a);
    const ml = sourceText(a, cleanML);
    const desc = clean(a.doc && a.doc.summary);
    const h = hash([desc, src.e, src.e2, src.e3, src.note].join('|'));
    const L = lap[id];
    let tx, polished = false;
    if (L && L.h === h) { tx = { d: L.d, e: L.e, e2: L.e2 || '', e3: L.e3 || '' }; polished = true; }
    else {
      // The workshop "nota" mostly holds rules (limits, interactions, tables), so it stays; staff commentary in it
      // is cut per card in correcoes.cjs.
      tx = { d: cleanML(a.doc && a.doc.summary), e: capML(ml.e), e2: capML(ml.e2), e3: capML(ml.e3) };
      if (ml.note) tx.e = tx.e ? tx.e + (/\n/.test(ml.note) ? '\n' : ' ') + ml.note : ml.note;
    }
    for (const k of Object.keys(tx)) tx[k] = texto(tx[k]);
    const active = a.kind !== 'passive';
    const slot = active ? (a.prog && a.prog.slot) || null : null;
    const p = slot ? progBySlot.get(slot) : null;
    // The overcharge condition always falls on the player: its name stays masculine, as in the Core.
    const oc = a.overcharge && a.overcharge.cost ? { cost: a.overcharge.cost, effect: texto(cleanML(a.overcharge.effect)), condition: texto(cleanML(a.overcharge.condition)).replace(/^[A-ZÁÉÍÓÚ][a-zà-ÿ]+/, voce.masc) } : null;
    const fx = corrige(ent.id, id, { d: tx.d, e: tx.e, e2: tx.e2, e3: tx.e3, oe: oc && oc.effect, oc: oc && oc.condition });
    Object.assign(tx, { d: fx.d, e: fx.e, e2: fx.e2, e3: fx.e3 });
    if (oc) Object.assign(oc, { effect: fx.oe, condition: fx.oc });
    const incompatible = ((a.prog && a.prog.incompatible) || []).map(resolve).filter(u => visibleUids.has(u)).map(shortId);
    const ab = {
      id,
      name: a.name,
      kind: active ? 'active' : 'passive',
      slot,
      level: p ? p.level : null,
      cost: active ? custoDe(a, p) : null,
      domain: a.domain || 'geral',
      origin: a.origin || null,
      mode: src.mode === 'tres' ? 'tres' : 'fixo',
      summary: tx.d || '',
      effect: src.mode === 'tres' ? null : tx.e || '',
      stakes: src.mode === 'tres' ? [tx.e, tx.e2, tx.e3] : null,
      prereq: convPrereq(a.prog && a.prog.prereq, ent.id + ':' + id),
      incompatible: incompatible.length ? incompatible : null,
      minLevel: (a.prog && a.prog.minLevel) || null,
      overcharge: oc,
      polished
    };
    for (const k of Object.keys(ab)) if (ab[k] === null) delete ab[k];
    return ab;
  });

  // Exclusivity is mutual even when the Oficina wrote it on one side only.
  const byId = new Map(abilities.map(a => [a.id, a]));
  for (const a of abilities) for (const x of a.incompatible || []) {
    const o = byId.get(x);
    if (o && !(o.incompatible || []).includes(a.id)) (o.incompatible = o.incompatible || []).push(a.id);
  }

  const used = new Set(abilities.map(a => a.domain));
  // "Habilidades sem domínio detectado." is the Oficina's own placeholder for the catch-all trail, not a description.
  const trilha = x => (/^Habilidades sem domínio detectado\.?$/.test(clean(x.note)) ? '' : corrige(ent.id, '#' + x.id, { n: texto(clean(x.note)) }).n);
  // Trails only the deity's own children build: never taken through a Legacy (the direct Legacy swaps, or either
  // side of a compound Legacy). The Oficina states it in prose only (Juventas forbids "transferir a exclusividade a
  // outras proles"; confirmed by Edd on 09/12/2026), so it is listed here.
  const PROLE_ONLY = { juventas: ['ambrosia'] };
  const soProle = x => (PROLE_ONLY[ent.id] || []).includes(x.id);
  const domains = ((d.board && d.board.domains) || []).filter(x => used.has(x.id)).map(x => ({ id: x.id, label: x.label, note: trilha(x), ...(soProle(x) ? { noLegacy: true } : {}) }));
  for (const u of used) if (!domains.some(x => x.id === u)) domains.push({ id: u, label: u === 'geral' ? 'Geral' : cap(u), note: '' });
  const order = new Map(domains.map((x, i) => [x.id, i]));
  abilities.sort((a, b) => (a.slot || 0) - (b.slot || 0) || order.get(a.domain) - order.get(b.domain) || a.name.localeCompare(b.name, 'pt'));
  // Erratas de regra da staff (scripts/kits/erratas.cjs), por cima do texto da Oficina.
  for (const a of abilities) { const f = ERRATAS[ent.id + ':' + a.id]; if (f) f(a); ERRATAS['*'](a); }

  const access = CLOSED[ent.id] ? 'fechado' : ACCESS.teste.includes(ent.id) ? 'teste' : ACCESS.vip.includes(ent.id) ? 'vip' : 'livre';
  if ((d.access || 'livre') !== access && !CLOSED[ent.id]) log.accessDiff.push(`${ent.id}: Oficina=${d.access} handoff=${access}`);

  out.deities.push({
    id: ent.id,
    name: d.name,
    aliases: d.aliases || [],
    group: d.group,
    groupLabel: d.groupLabel || '',
    access,
    accessNote: CLOSED[ent.id] || '',
    castingAttribute: d.castingAttribute || '',
    passiveLimit: d.passiveLimit || 7,
    resources: (d.resources || []).map(r => (typeof r === 'string' ? r : r.name || r.label || '')).filter(Boolean),
    about: corrige(ent.id, '@about', { n: texto(clean(d.board && d.board.duodecima)) }).n || '',
    domains,
    abilities
  });
  log.counts.push(`${ent.id}: ${abilities.filter(a => a.kind === 'active').length} ativas, ${abilities.filter(a => a.kind === 'passive').length} passivas, ${abilities.filter(a => a.polished).length} lapidadas, trilhas ${domains.length}`);
}

fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
fs.writeFileSync(path.join(__dirname, 'build-log.txt'), [
  `kits.json · ${out.deities.length} deuses · ${out.deities.reduce((n, d) => n + d.abilities.length, 0)} habilidades`,
  '', '## Por deus', ...log.counts, '', '## Acesso diferente da Oficina', ...log.accessDiff, '', '## Pré-requisitos mantidos com habilidade fora do kit público', ...log.dropped,
  '', '## Correções de texto que não acharam o trecho (a Oficina mudou o texto?)',
  ...Object.entries(CORRECOES).flatMap(([k, l]) => l.filter(([de]) => !usadas.has(k + ' ' + de)).map(([de]) => `${k}: «${de.slice(0, 60)}»`))
].join('\n') + '\n');
console.log(`kits.json: ${out.deities.length} deuses, ${out.deities.reduce((n, d) => n + d.abilities.length, 0)} habilidades, ${fs.statSync(OUT).size} B · log em scripts/kits/build-log.txt`);
