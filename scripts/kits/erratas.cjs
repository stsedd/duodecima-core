// Erratas de regra (decisões da staff depois do export da Oficina), aplicadas no fim do build e,
// para o kits.json já publicado, por scripts/kits/aplicar-erratas.cjs. Diferente de correcoes.cjs
// (que só troca trechos de texto), aqui cada entrada pode reescrever campos inteiros da carta.
// Chave: "<deus>:<habilidade>". Valor: função que recebe a carta e a altera no lugar. Cada função
// é idempotente (rodar duas vezes dá o mesmo resultado). Quando a Oficina for atualizada com a
// mesma decisão, a entrada pode sair daqui.
'use strict';

const troca = (a, campo, de, para) => {
  if (typeof a[campo] === 'string' && a[campo].includes(de)) a[campo] = a[campo].split(de).join(para);
};

// Regras que valem para todas as cartas (chave "*"), aplicadas depois das erratas por carta.
// 20/12/2026 · Enganação saiu do sistema e foi incorporada a Manipulação.
const PARA_TODAS = a => {
  for (const campo of Object.keys(a)) {
    if (typeof a[campo] === 'string') troca(a, campo, 'Enganação', 'Manipulação');
    else if (Array.isArray(a[campo])) a[campo] = a[campo].map(t => (typeof t === 'string' ? t.split('Enganação').join('Manipulação') : t));
  }
};

module.exports = {
  '*': PARA_TODAS,
  // 13/12/2026 · Persistência Brutal: a marca de Ruína por dano vale uma vez por rodada.
  'letum:persistencia-brutal': a => {
    troca(a, 'effect', 'Sempre que sofrer dano, recebe 1 marca de Ruína.', 'Uma vez por rodada, quando sofrer dano, recebe 1 marca de Ruína.');
  },

  // 14/12/2026 · Criação Fantástica (Fântaso): além de causar dano psíquico ou de Sanidade, o objeto pode
  // curar a mesma quantidade de Sanidade de um aliado (quem usa escolhe).
  'fantaso:v-criacao-fantastica': a => {
    const novo = 'ataca (1d6 + Carisma de dano psíquico ou de Sanidade) ou cura 1d6 + Carisma de Sanidade de um aliado, bloqueia';
    troca(a, 'effect', 'ataca (1d6 + Carisma de dano psíquico ou de Sanidade), bloqueia', novo);
    troca(a, 'effect', 'ataca (1d6 + Carisma de dano psíquico), cura 1d6 + Carisma de Sanidade de um aliado, bloqueia', novo);
  },

  // 15/12/2026 · Carro do Sol (Febo): o aliado levado no carro precisa estar adjacente a você.
  'febo:r-carro-do-sol': a => {
    if (!Array.isArray(a.stakes)) return;
    a.stakes = a.stakes.map(t => t
      .replace('Você e um aliado voam', 'Você e um aliado adjacente voam')
      .replace(/^Dois aliados\.$/, 'Dois aliados adjacentes.'));
  },

  // 13/12/2026 · O Lobo de Marte: deixar claro que não acumula.
  'marte:r-lobo-de-marte': a => {
    a.effect = 'Quando uma criatura lhe causar dano, o seu próximo ataque com arma, até o fim do seu próximo turno, causa +2 de dano. Não acumula: mesmo que várias criaturas causem dano a você antes do ataque, o bônus continua +2 (nunca +4, +6 e assim por diante).';
  },

  // 13/12/2026 · Câmara Mortuária: ganhar tempo. HP temporário grande e resistência em troca das ações
  // (inspirada no Túmulo de Levistus).
  'libitina:r-camara-mortuaria': a => {
    a.stakes = [
      '1 ação. Uma criatura voluntária que você tocar fica selada por 2 rodadas: recebe HP temporário igual ao dobro do seu nível e resistência a dano físico e necrótico, mas não pode agir nem se mover. No início de um turno dela, ela pode encerrar o efeito. Quando o efeito acaba, o HP temporário que sobrou some.',
      'O HP temporário passa a ser o triplo do seu nível. Também recebe resistência a dano de Sanidade.',
      'Até 2 criaturas a até 10 m.'
    ];
  },

  // 13/12/2026 · Presságio Celeste: a regra estava toda na introdução, sem a parte de efeito (no site
  // aparecia só o texto de abertura, sem como abrir a carta).
  'tempestas:pressagio-celeste': a => {
    if (a.effect || !a.summary || !a.summary.includes('\n')) return;
    const [intro, ...resto] = a.summary.split('\n');
    a.summary = intro.trim();
    a.effect = resto.join('\n').trim();
  },

  // 13/12/2026 · O Último Aprendiz (Ensinamentos de Febo): a ficha passa a oferecer a escolha.
  // 14/12/2026 · …e pode ser escolhida de novo na H4 (cópia com um segundo Ensinamento, diferente do primeiro).
  'febo:v-ultimo-aprendiz': a => {
    troca(a, 'effect', 'Pode ser escolhida de novo em slots posteriores para aprender outro Ensinamento.', 'Pode ser escolhida de novo na H4 para aprender outro Ensinamento.');
    a.repeatSlots = [4];
    a.choices = [{
      id: 'ensinamento', label: 'Ensinamento aprendido', mode: 'persistent', choose: 1, allowReplace: true,
      options: [
        { id: 'acrobacia', label: 'Acrobacia' },
        { id: 'combate-armado', label: 'Combate Armado' },
        { id: 'estancar-feridas', label: 'Estancar Feridas' },
        { id: 'boxe', label: 'Boxe' },
        { id: 'evocacao', label: 'Evocação' },
        { id: 'caca', label: 'Caça' },
        { id: 'tatica-imprudente', label: 'Tática Imprudente' }
      ]
    }];
  }
};
