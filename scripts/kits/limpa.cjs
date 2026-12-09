// Limpa do texto do jogador o que é bastidor da Oficina: mensagens coladas do Discord, códigos de
// emoji, histórico de ajustes ("Ajuste 08/12", "Absorveu a antiga trilha…") e notas internas.
// Correções pontuais de um cartão ficam em correcoes.cjs.
'use strict';
const REGRAS = [
  // Mensagem do Discord colada no meio do texto (nome, insígnias, data e hora).
  [/[ \t]*ৎ[^\n]*?(?:\d{1,2}\/\d{1,2}\/\d{4} \d{1,2}:\d{2}|(?:Ontem|Hoje) às \d{1,2}:\d{2}|— \d{1,2}:\d{2})/g, ''],
  [/[ \t]*⏝[^\n]*/g, ''],
  // Códigos de emoji do Discord.
  [/:2white_exclamationmarkbubble:/g, '⚠️'],
  [/[ \t]*:setinha~\d+:[ \t]*/g, '\n• '],
  [/:[a-z0-9_]+~\d+:|:[a-z0-9]+_[a-z0-9_]+:/gi, ''],
  // Notas de bastidor.
  [/[ \t]*Compartilhada com [A-ZÀ-Ú][A-Za-zÀ-ÿ]*: mesmo texto(?: e mesma H)?\./g, ''],
  // Histórico de ajustes nas notas das trilhas e no "sobre" do deus.
  // Datas da Oficina têm mês com dois dígitos (08/12); frações como (1/2) ficam.
  [/[ \t]*\((?:[^()\n]*?[ \t])?(?:em[ \t])?\d{1,2}\/\d{2}\)/g, ''],
  [/(^|[.!?][ \t]+)Absorveu a antiga trilha [^.\n]*\.?/gm, '$1'],
  [/(^|[.!?][ \t]+)Ajuste \d{1,2}\/\d{1,2}[^:\n]*:[ \t]*/gm, '$1'],
  [/Herdada de [^.:\n]+? em \d{1,2}\/\d{1,2}:[ \t]*/g, ''],
  [/\.[ \t]+Domínio reduzido na revisão de \d{1,2}\/\d{1,2}: sobram /g, ': '],
  [/(^|[.!?][ \t]+)Domínio reduzido na revisão de \d{1,2}\/\d{1,2}:[ \t]*/gm, '$1'],
  [/(^|[.!?][ \t]+)Vertente nova\.[ \t]*/gm, '$1'],
  // Qualquer outra frase de histórico com data: "Herdado de Fobetor em 07/12; volta a ser trilha própria em 08/12."
  [/(?<=^|[.;!?])[^.;!?\n]*\b(?:[Hh]erdad[oa]|[Cc]riad[oa]|[Rr]enomead[oa]|[Aa]ntig[oa]|[Vv]olta a ser)\b[^.;!?\n]*\bem \d{1,2}\/\d{2}\b[^.;!?\n]*[.;]?/gm, ''],
  // Separador "·" do Discord depois de uma frase vira quebra de linha.
  [/([.!?:])[ \t]*·[ \t]+/g, '$1\n'],
  [/^[ \t]*·[ \t]+/gm, ''],
  [/\bDesde \d{1,2}\/\d{1,2}, /g, ''],
  // "uma sua habilidade" → "uma habilidade sua" (o possessivo antes soa lusitano demais).
  [/(?<![A-Za-zÀ-ÿ])([Uu]ma?) (seu|sua|seus|suas) ([a-zà-ÿ]+)/g, '$1 $3 $2']
];
const cap = (m, p, c) => p + c.toUpperCase();
function limpa(s) {
  if (typeof s !== 'string' || !s) return s;
  for (const [re, to] of REGRAS) s = s.replace(re, to);
  return s.split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).filter(l => l && l !== '•').join('\n')
    .replace(/^(\s*)([a-zà-ÿ])/, cap)
    .replace(/([.!?:]\n|[.!?] )([a-zà-ÿ])/g, cap);
}
module.exports = limpa;
if (require.main === module) {
  for (const t of [
    'Encarna um arquétipo. ৎ🤍౨ ꒰ cherry bow 17y. ◝ [SPQR], Ícone de cargo, ꒰﹒🍒﹒ㄑ﹒copão de 600﹒✦ — 12/07/2026 02:41',
    '⚠️ Habilidade com limite de uso. ⏝ ﹐ \' HABILIDADE EXTRA﹐:',
    'Mesmo texto. Compartilhada com Mercúrio: mesmo texto e mesma H.',
    'Abrir passagens e atravessá-las. Absorveu a antiga trilha Travessia (08/12).',
    'Ajuste 08/12: vertente de invocação. Você mantém só uma.',
    'Herdada de Fântaso em 08/12: criação, fábula e o impossível.',
    'O pacto que prende. Domínio reduzido na revisão de 08/12: sobram a Semente e a Romã.',
    'Venenos (antigos domínios Alquimia e Ervas e Venenos, unificados em 08/12).',
    'Fim. :2white_exclamationmarkbubble: Habilidade com limite de uso.',
    ':setinha~1: Acúmulo :setinha~1: Remover uma condição: +1 carga.',
    'Herdado de Fobetor em 07/12; volta a ser trilha própria em 08/12.',
    'Debuff: torpor e sonolência. Criada em 08/12 com cartas vindas de Sono e Repouso.',
    'Sono Reparador (mecânica exclusiva). Antiga Sono e Repouso, renomeada em 08/12.',
    'Fim. ৎ💔౨ ꒰ Cherry Mae 19y. ◝ [SPQR], Ícone de cargo AP — Ontem às 23:22',
    'Recebe metade (1/2) do dano. O antigo dono perde o vínculo.'
  ]) console.log(JSON.stringify(limpa(t)));
}
