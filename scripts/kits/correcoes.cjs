// Correções pontuais do texto do jogador, aplicadas depois da limpeza e do "você".
// Chave: "<deus>:<habilidade>" ("*:<habilidade>" vale para todo deus que tem a carta),
// "<deus>:#<trilha>" para a descrição de uma trilha e "<deus>:@about" para o texto sobre o kit.
// Cada par é [trecho, troca]. Quando a Oficina muda o texto e o trecho some, a correção
// deixa de valer e aparece no build-log.txt para ser revista.
'use strict';
module.exports = {
  // Potestas, Metus, Somnos e a Coroa de Proserpina foram corrigidos na própria Oficina (export de 09/12/2026).
  // Imperium: a mesma carta em Potestas, Vis, Victoria e Aemulatio.
  '*:r-imperium-rev': [
    ['4 pontos, conforme você —', '4 pontos, um efeito para cada prole —'],
    [' — sem que a soma vire uma segunda reserva de Energia', ''],
    [' Traço de origem: todo Alatus tem o Imperium sem gastar uma escolha de passiva.', '']
  ],

  /* Texto da Oficina com o "você" trocado de lugar */
  'silvano:companheiro-do-bosque': [['possui metade do HP máximo igual seu ao.', 'tem metade do seu HP máximo.']],
  'fobetor:caminhos-pesadelo': [['são teleportados seu junto', 'são teleportados junto com você']],
  'letum:acumulo-ruina': [['aos ataques e habilidades suas físicas', 'aos seus ataques e habilidades físicas']],
  'letum:r-fim-inevitavel': [['os ataques corpo a sua corpo', 'os seus ataques corpo a corpo']],

  /* Comentário de bastidor no meio da regra */
  'fobetor:desesperanca-crescente': [
    [' Isso faz com que o estilo de jogo exija que o jogador preze o quanto é melhor manter a desesperança em campo e o quanto é melhor gastá-la; a ideia, de qualquer forma, é que os pontos de desesperança venham e vão conforme os turnos se passamDesesperança desaparece', '\nA Desesperança desaparece'],
    [' Uso de Desesperança Você pode gastar', '\nUso de Desesperança: você pode gastar'],
    ['Filhos de Phobetor', 'Filhos de Fobetor']
  ],
  'cloacina:purificacao': [['• Acúmulo\n', 'Acúmulo\n'], ['• Limites\n', 'Limites\n']],

  /* Notas da Oficina: a regra fica, o comentário da staff sai (Edd, 09/12/2026) */
  // Repete o efeito ("o dano é dividido igualmente entre você e o aliado").
  'mercurio:r-resgate-relampago': [[' Arriscada para uma prole de pouco HP: na falha, você fica com metade do dano.', '']],
  // Descrição de trilha: chave "<deus>:#<trilha>".
  'letum:#furia': [['Caça e fúria, no espírito do bárbaro do D&D.', 'Caça e fúria.']],

  /* Export de 09/12/2026 */
  // A Oficina diz "A prole de Cupido Inanis funcionam"; o resto do texto segue no plural ("são bons", "brilham").
  'cupido-inanis:@about': [['Você funcionam como arqueiros', 'As proles de Cupido Inanis funcionam como arqueiros']],
  'vulcano:v-automato': [['Ela pode emitir apenas 1 Comando Mecânico', 'Você pode emitir apenas 1 Comando Mecânico']],
  'somnos:consciencia-adormecida': [['Filhos de Somnus têm visão às cegas', 'Você tem visão às cegas']]
};

/* "ela" que sobrou apontando para o jogador depois da troca para "você" */
Object.assign(module.exports, {
  'trivia:r-hecate-triformis': [['no início de cada turno dela, escolhe uma', 'no início de cada turno seu, escolhe uma'], ['Chave (ela e um aliado', 'Chave (você e um aliado']],
  'laverna:r-senhora-das-passagens': [
    ['você teleporta-se até 15 m como parte de cada movimento, ataques dela recebem +2 e causam +2d8 quando ela teleportou no mesmo turno; aliados a até 9 m podem usar os portais dela',
     'você se teleporta até 15 m como parte de cada movimento, seus ataques recebem +2 e causam +2d8 quando você se teleportou no mesmo turno; aliados a até 9 m podem usar os seus portais']
  ],
  'bellona:r-rito-bellonarii': [[', e ela tem vantagem nas Resistências', ', e você tem vantagem nas Resistências']],
  'bellona:r-investida-guerra': [['atravessado por ela.', 'atravessado por você.']],
  'vis:r-ancora-viva': [['Você não é derrubada; ela decide se vai ao chão.', 'Ninguém derruba você: é você quem decide se vai ao chão.']],
  'aeolos:r-senhor-dos-quatro-ventos': [['no início de cada turno dela um vento', 'no início de cada turno seu um vento']],
  'favonio:v-passos-brisa': [['Você quase não pisa: ela desliza.', 'Você quase não pisa: desliza.']],
  'libitina:v-veu-entre-mundos': [['o mundo perde a certeza de onde ela está', 'o mundo perde a certeza de onde você está'], ['Libitina puxa sua filha para perto', 'Libitina puxa você para perto']],
  'somnos:v-calma-sonhar': [['Significa que ela demora mais', 'Significa que você demora mais']]
});
