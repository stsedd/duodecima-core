// Converte "a prole" (o personagem do jogador) para "você", como em D&D.
const L='A-Za-zÀ-ÿ';
const POS={o:'seu',no:'seu',do:'seu',ao:'seu',pelo:'seu',num:'seu',a:'sua',na:'sua',da:'sua','à':'sua',pela:'sua',os:'seus',nos:'seus',dos:'seus',aos:'seus',pelos:'seus',as:'suas',nas:'suas',das:'suas','às':'suas',pelas:'suas'};
const B=`(?<![${L}])`, E=`(?![${L}])`;
const R=(p,f='g')=>new RegExp(p,f);
// Gênero do substantivo: terminação, mais as exceções comuns nos kits.
const FEM=/^(voz|ordem|vez|mão|cor|dor|luz|fé|cd|mente|morte|sorte|parte|noite|fome|sede|pele|carne|frente|rede|lei|paz|raiz|chave|arte|fonte|ponte|febre|neve|base|fase|crise|classe|imagem|linhagem|tribo)s?$/i;
const MASC=/^(coração|corações|dia|dias|clima|sistema|problema|mapa|poema|tema|idioma|planeta|cometa|drama|programa|aroma|carisma|dilema|enigma|fantasma|prisma|chão|irmão|bastão|cidadão)$/i;
const fem=n=>!MASC.test(n)&&(FEM.test(n)||/(a|as|ade|ades|ção|ções|são|sões|gem|gens|dão)$/i.test(n));
const pl=n=>/s$/i.test(n);
const pos=n=>fem(n)?(pl(n)?'suas':'sua'):(pl(n)?'seus':'seu');
// Adjetivos que vêm depois do substantivo ("as habilidades físicas da prole").
const ADJ=`(?:[${L}]+(?:ic[oa]s?|iv[oa]s?|ais)|inteir[oa]s?|tod[oa]s?)`;
// Condições ditas de "você": o nome da condição fica no masculino, como no Core.
const COND=/^[A-ZÁÉÍÓÚ][a-zà-ÿ]*(ad|id|íd|st|eg|ent|asm|us|urd)a$/;
const masc=w=>COND.test(w)?w.slice(0,-1)+'o':w;
function condicaoNeutra(s){
 if(typeof s!=='string')return s;
 s=s.replace(R(`${B}([Vv]ocê(?: mesm[oa])?) (fica|ficar|ficará|ficaria|estiver|está|esteja|termina) ([A-ZÁÉÍÓÚ][${L}]+)${E}`),(m,v,verb,w)=>`${v.replace('mesma','mesmo')} ${verb} ${masc(w)}`);
 // Particípio no feminino ditos de "você" ("você for atingida") → masculino, como o resto do texto.
 s=s.replace(R(`${B}([Vv]ocê) (é|for|seja|fica|ficar|estiver|está|esteja|continua) ([a-zà-ÿ]+(?:ad|id|íd))a${E}`),'$1 $2 $3o');
 return s;
}
function voce(s){
 if(typeof s!=='string'||!/prole/i.test(s))return s;
 s=s.replace(R(`${B}([Aa]) própria prole${E}`),(m,a)=>a==='A'?'Você mesmo':'você mesmo').replace(R(`${B}pela própria prole${E}`),'por você mesmo').replace(R(`${B}Na prole${E}`),'Em você');
 // "a prole de Marte" / "a prole do Sol" → você
 s=s.replace(R(`${B}([Aa]) prole d(?:e|o|a|os|as) [A-ZÁÉÍÓÚÂÊÔ][${L}]+(?: [A-Z][${L}]+)?`),(m,a)=>a==='A'?'Você':'você');
 // "a respiração da prole de Netuno" → "a respiração da prole" (o deus é o do próprio kit).
 s=s.replace(R(`${B}(da|na|pela|à|com a) prole d(?:e|o|a|os|as) [A-ZÁÉÍÓÚÂÊÔ][${L}]+(?: [A-Z][${L}]+)?`),'$1 prole');
 // Locuções que não aceitam o possessivo antes.
 s=s.replace(R(`${B}junto d[ae] prole${E}`,'gi'),'junto com você')
  .replace(R(`${B}(igual|idêntic[oa]|semelhante) ao da prole${E}`,'gi'),'$1 ao seu')
  .replace(R(`${B}(igual|idêntic[oa]|semelhante) à da prole${E}`,'gi'),'$1 à sua')
  .replace(R(`${B}([${L}-]+) corpo a corpo da prole${E}`,'gi'),(m,n)=>`${pos(n)} ${n} corpo a corpo`);
 // "o turno da prole" → "o seu turno"
 s=s.replace(R(`${B}(o|a|os|as|no|na|nos|nas|do|da|dos|das|ao|à|aos|às|pelo|pela|pelos|pelas) ((?:próxim[oa]s?|primeir[oa]s?|últim[oa]s?|própri[oa]s?) )?([${L}-]+) da prole${E}`,'gi'),(m,art,adj,n)=>{const p=POS[art.toLowerCase()];return p?`${art} ${p} ${adj||''}${n}`:m;});
 // "uma ordem da prole" → "uma ordem sua"
 s=s.replace(R(`${B}(um|uma|uns|umas|algum|alguma|qualquer|outr[oa]s?) ([${L}-]+) da prole${E}`,'gi'),(m,det,n)=>`${det} ${n} ${pos(n)}`);
 s=s.replace(R(`${B}cada ([${L}-]+) da prole${E}`),(m,n)=>'cada '+n+' '+pos(n));
 // "o turno inteiro da prole" → "o seu turno inteiro"; "habilidades físicas da prole" → "suas habilidades físicas"
 s=s.replace(R(`${B}([${L}-]{3,}) (${ADJ}) da prole${E}`),(m,n,a)=>`${pos(n)} ${n} ${a}`);
 s=s.replace(R(`${B}([${L}-]{2,}) da prole${E}`),(m,n,off,str)=>/^(perto|antes|depois|longe|além|através|dentro|fora|acima|abaixo|diante|cerca|ao|à|aos|às)$/i.test(n)?m:(/^(contra|sobre|entre|para|sem|com|até|após|de|que|e|ou)$/i.test(n)?m:(/^[A-ZÁÉÍÓÚ]/.test(n)&&/[a-zà-ÿ]/.test(n.slice(1))?(!(off===0||/[.!?:•—(]\s*$/.test(str.slice(0,off))))?n+" "+pos(n):(p=>p[0].toUpperCase()+p.slice(1))(pos(n))+' '+n[0].toLowerCase()+n.slice(1):pos(n)+' '+n)));
 s=s.replace(R(`${B}da prole${E}`),'de você').replace(R(`${B}à prole${E}`),'a você').replace(R(`${B}pela prole${E}`),'por você').replace(R(`${B}na prole${E}`),'em você').replace(R(`${B}com a prole${E}`),'com você');
 s=s.replace(R(`${B}A prole${E}`),'Você').replace(R(`${B}a prole${E}`),'você');
 s=s.replace(/(^|[.!?•—]\s+|\(\s*)você/gm,(m,p)=>p+'Você');
 return s;
}
module.exports=voce;
module.exports.condicaoNeutra=condicaoNeutra;
module.exports.masc=masc;
if(require.main===module){for(const t of ['A prole de Vulcano constrói Autômatos.','até o fim do próximo turno da prole; aliados da prole recebem +1.','Criaturas Fascinadas pela prole sofrem −2. A prole pode mover-se.','ataques contra a prole sofrem −2 e ela não pode','No início de cada turno da prole, escolha.','Uma prole de Marte e outra prole alati.','Ordens e habilidades de voz da prole alcançam aliados.','Quando um aliado cumpre uma ordem da prole, ela ganha 1 ponto.','os ataques corpo a corpo da prole causam +2d8','metade do HP máximo igual ao da prole.','são teleportados junto da prole.','A invocação consome o turno inteiro da prole.','aos ataques e habilidades físicas da prole.','quando uma criatura causar dano a um aliado da prole'])console.log(voce(t));for(const t of ['Ao final, você fica Fatigada.','você fica Imobilizada e Caída'])console.log(condicaoNeutra(t));}
