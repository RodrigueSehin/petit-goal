import {kitFor} from './kits.ts'
import { member, sideOf, onSquads, squads, tone, type Member } from './squads.ts'
// Portraits de Petit Poto. Les tracés sont dans le repère du visage de face.
// L’ordre des huit études suit les racines P0 à P7 du modèle Blender.
const ink='#1a1423', hair='#271f31', sheen='#504158', gloss='#896370'
const gold='#ffb520',sun='#ffed83',cream='#fff6e2'
const path=(d:string,fill=ink,width=0,stroke=ink)=>
  '<path d="'+d+'" fill="'+fill+'"'+(width?' stroke="'+stroke+'" stroke-width="'+width+'"':'')+'/>'
const line=(d:string,width=1.5,color=ink)=>path(d,'none',width,color)
const spot=(x:number,y:number,r:number,color=ink,ry=r)=>
  '<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+ry+'" fill="'+color+'"/>'
const group=(transform:string,shapes:string)=>'<g transform="'+transform+'">'+shapes+'</g>'
const flip='translate(200 0) scale(-1 1)'
const people=[
  // Peau, demi-teinte, ombre, reflet, coton, pli et lumière du maillot.
  ['#bd623e','#98412f','#692835','#ffac68','#03988f','#045168','#44e6cd'],
  ['#884532','#6d2f2b','#482033','#dc8050','#15c6b1','#037581','#83ffe1'],
  ['#d77b48','#ab4b2e','#7c3330','#ffbd73','#059db6','#145276','#56e8ff'],
  ['#a04b33','#7e332b','#532330','#ed8653','#ec3d3b','#95223b','#ff9061'],
  ['#7e3e32','#61292b','#431d30','#c57452','#df2858','#841c43','#ff788d'],
  ['#dd8055','#be5538','#813134','#ffc182','#ff5b38','#b12e3a','#ffb25e'],
  ['#743e30','#622b2c','#411d29','#c77350','#0aa99d','#024959','#62ffda'],
  ['#b96742','#8c412f','#592438','#ffb169','#ef394a','#8b143a','#ff8266'],
]

function shoulders(i:number){
  const [skin,mid,dark,light,tee,fold,shine]=people[i]
  const stretch=[1,.96,.96,1.05,.94,1.02,1.04,.97][i]
  const angle=[4,-5,-2,3,4,-4,-3,3][i]
  const folds=[
    path('M149 172L169 176L153 176L121 197Z',tee)+
      path('M42 170L57 169L48 173L61 182L44 178L32 181Z',shine),
    path('M36 174L52 168L45 176L54 177L35 187L41 180L21 190Z',shine)+
      path('M121 192L149 166L166 172L140 174L150 176Z',tee)+
      line('M64 167Q68 187 95 194',1.3,shine),
    path('M55 167L49 174L63 189L43 177L45 185L31 180Z',fold)+
      path('M48 168L35 176L48 175L58 185L54 173Z',shine)+
      line('M142 166Q141 184 108 194',1.6,shine),
    path('M15 184L28 181L30 185L46 175L25 179L54 166L27 176Z',shine)+
      path('M136 169L165 173L138 176L145 178L120 191Z',tee)+
      line('M52 168L64 178M55 168L62 175',1.4,fold),
    path('M39 172L58 165L54 171L71 184L48 174L52 180Z',shine)+
      path('M135 189L151 169L159 171L149 179L163 175Z',tee)+
      line('M72 166Q80 188 103 186',1.2,shine),
    path('M38 170L43 176L57 182L45 180L51 184L26 178Z',fold)+
      path('M123 193L141 179L143 167L149 171L146 179Z',tee)+
      path('M144 166L163 172L158 175L146 170Z',shine),
    line('M66 162Q84 203 115 188Q133 179 137 162',2.3,cream)+
      path('M18 183L48 171L34 182L39 182L22 190M140 173L168 176L158 180Z',shine),
    line('M64 160Q78 196 104 192Q133 184 139 161',2.8,gold)+
      path('M26 183L52 172L46 179L62 180L31 194M145 170L170 180L158 178L165 189Z',shine)
  ][i]
  return group('translate(100 157) skewY('+angle+') scale('+stretch+' 1.16) translate(-100 -157)',
    path('M4 203Q7 186 15 180L39 169L66 161L74 153L129 154L136 162Q154 165 180 178Q191 182 196 204Z',tee,3.3)+
    path('M4 201L20 182L43 171L67 162L75 157L87 170L72 178L66 173L36 184L45 177L21 187L8 201Z',shine)+
    path('M56 166L72 189L57 180L80 199L68 195L73 202H145L177 189L170 203H196L190 188L170 174L144 171L155 174L123 178L135 160L118 154L70 160Z',fold)+
    path('M69 197Q96 211 133 182L148 179Q140 187 117 198L111 202H69Z',tee)+
    path('M26 196L49 181L29 190L36 184ZM152 191L165 179L155 182L146 195Z',fold)+
    path('M172 201Q183 191 172 178Q188 188 172 201M27 176Q35 175 38 186L34 182Q39 194 35 203Q36 183 27 176')+
    path('M65 158Q64 184 98 193Q137 186 139 160L126 155L73 153Z',fold,2.2)+
    path('M73 163Q81 149 75 128L128 133L126 155L132 162Q128 174 101 184Q81 179 73 163Z',skin,2.6)+
    path('M76 132L126 138L125 156L130 163L100 181L104 174L94 173L86 163L79 160Z',dark)+
    path('M123 164L126 158L130 163L116 174L118 167Z',mid)+
    path('M75 164L79 155L89 172L80 169L92 177Z',light)+
    path('M67 164Q75 183 97 189Q76 188 67 164',shine)+
    line('M71 160Q78 181 101 185Q119 181 131 166',1.4)+
    path('M92 198L105 196L98 201L127 191L119 200Z',fold)+folds)
}

function ears(i:number){
  const [skin,mid,dark,light]=people[i]
  const ear=path('M51 101C36 85 23 93 30 112Q35 132 50 129L57 120Z',skin,2.9)+
    path('M48 105Q38 94 34 102Q33 112 45 121L44 114L50 115Z',dark)+
    path('M35 107L41 104L46 110L42 112L45 115Z',mid)+
    path('M32 105Q30 92 41 97Q33 97 32 105M37 118L42 122L44 126Q39 124 37 118',light)
  return ear+group('translate(201 0) scale(-1 1)',ear)
}

function face(i:number){
  const [skin,mid,dark,light]=people[i]
  const chin=[165,163,164,166,163,164,165,163][i]
  const jaw=[143,153,147,138,154,140,140,151][i]
  const outline='M42 79Q40 43 95 39Q151 35 157 77L154 106Q154 126 145 136Q132 '+jaw+' 115 '+chin+'Q108 '+(chin+3)+' 100 '+(chin-1)+'Q65 '+jaw+' 53 132L45 110Z'
  const freckles=[1,2,5].includes(i)
    ? [[61,117,1.3],[72,120,1.1],[66,123,1.35],[78,116,.85],[136,118,1.1],[143,116,1.3],[140,122,.85]]
        .map(([x,y,r])=>spot(x,y,r,dark)).join('') : ''
  return ears(i)+path(outline,skin,3)+
    path('M48 109L59 122L70 121L65 132L88 150L81 140Q99 154 117 150L128 145L124 150L142 132L144 113L141 93L126 80L98 71L64 71L46 93L43 73L65 51L128 46L155 68L154 102Q154 127 145 136Q132 '+jaw+' 115 '+chin+'Q108 '+(chin+3)+' 100 '+(chin-1)+'Q65 '+jaw+' 53 132Z',mid)+
    path('M47 105L52 85L72 71L88 77L106 71L144 88L147 109L152 101L156 78L127 49L64 54L44 77Z',dark)+
    path('M55 119L61 130L79 147L66 137L56 128M146 131Q139 145 114 163L104 163L123 154Z',dark)+
    path('M48 98L53 106L54 115L63 130L51 117ZM94 154Q105 159 113 158L108 161Z',light)+
    path('M51 108L57 110L69 115L56 115ZM150 103L145 111L146 119L150 113Z',light)+
    path('M67 86Q84 80 98 99L98 105L85 96L62 98L55 92L68 93ZM118 103L117 98L134 86L144 92Z',mid)+
    path(outline,'none',2.6)+
    ([0,3].includes(i)?line('M57 120L61 117M60 123L66 118M141 119L145 116',1.05,dark):'')+
    (i===4?line('M62 120L66 116M67 121L71 117M72 122L76 118M131 117L133 114M135 117L137 114',1.6,'#d16052'):'')+freckles
}

// Une paupière taillée en biseau. Les masses d’encre se terminent en pointe.
// Le reflet principal reste large pour le portrait du joueur à 48 pixels.
function eye(i:number,far:boolean){
  const girl=i===1||i===4||i===7
  const brow=[
    'M-3 -5L8 -12Q16 -14 38 0L42 5L13 -5Z',
    'M-2 -5Q14 -21 39 -1L40 2Q14 -10 -2 -5',
    'M-3 -6L4 -15L17 -15L38 -4L40 0L14 -10Z',
    'M-5 -7L7 -10L35 1L43 8L32 6L12 -2Z',
    'M-4 -9Q14 -22 38 -4L40 0L20 -8Q9 -12 -4 -9',
    'M-2 -7L13 -14L36 -3L40 2L14 -6Z',
    'M-4 -5L8 -16Q16 -18 38 -1L42 6L13 -5L2 -4Z',
    'M-3 -4Q9 -19 20 -15Q33 -10 41 -2L39 0Q17 -13 -3 -4Z'
  ][i]
  if(i===4&&far)return path(brow)+path('M-3 5L5 8Q24 -2 40 16Q21 8 4 16L8 13L-6 12L3 11Z')+
    line('M10 19Q15 16 20 17',1.2)
  const iris=['#954424','#a55732','#ac5622','#793522','#a55831','#b96125','#904421','#a7471e'][i]
  const offset=(far?[-2,-1,-1,-2,-2,1,0,-1]:[1,.5,-1,2,1,-1,-2,1])[i]
  const transform='translate('+offset+' 0)'
  return path('M1 3Q20 -5 40 12L40 19Q27 25 12 20Q4 15 1 3',cream,1.6)+
    path('M2 4Q24 -2 39 13Q22 6 7 10Z','#d6bfd0')+
    group(transform,
      path('M15 2Q25 .5 33 7Q38 21 26 22Q12 22 15 2')+
      path('M17 10Q23 13 33 11Q32 21 25 20Q17 19 17 10',iris)+
      path('M18 14Q24 21 32 14L28 19L24 19L20 18Z','#f6a24c')+
      spot(24.8,10,5.6,ink,7)+spot(20.1,7.2,3.2,'#fff')+spot(30,14,1.35,'#fff'))+
    path('M-4 0L4 1Q20 -8 41 13Q17 -1 5 6L8 14L1 7Z')+
    path('M23 22L40 18Q36 22 23 22')+
    (girl?path('M8 3L-3 -3L2 3L-7 1L5 10Z'):'')+
    group(i===2&&!far?'translate(0 -2)':i===5&&far?'translate(0 -3)':'translate(0 0)',path(brow))+
    (i===5&&!far?path('M9 -13L13 -15L17 -3L14 -4Z',people[i][0]):'')
}

function gaze(i:number){
  const s=[.94,1.12,.98,.88,1.12,1.07,.89,1.09][i]
  const tilt=[3,-8,-4,11,-7,-2,5,-6][i]
  const y=[93,93,93,94,93,93,95,92][i]
  return group('translate(55 '+y+') rotate('+tilt+' 21 12) scale(1 '+s+')',eye(i,false))+
    group('translate(149 '+y+') scale(-.81 '+s+') rotate('+(tilt-2)+' 21 12)',eye(i,true))
}

function features(i:number){
  const [,mid,dark,light]=people[i]
  const mouth=[
    // Sourire en coin, une seule rangée de dents.
    path('M85 133Q102 141 129 132Q106 156 85 133',cream,2.4)+
      path('M83 130L90 136L86 136ZM125 135L132 129L130 134'),
    path('M84 131Q103 139 130 131Q114 169 91 144Z','#47152a',2.6)+
      path('M89 135Q107 139 126 134L122 139Q108 143 93 139Z',cream)+
      path('M97 145Q108 139 119 146Q110 155 97 145','#ff7770'),
    path('M83 130Q95 139 127 135Q94 145 83 130M81 135L82 130L86 128')+
      path('M92 137Q106 141 121 137Q106 148 96 141Z','#f88b67'),
    path('M87 139Q106 132 127 139Q103 137 87 139M122 137L128 139L129 142Z')+
      line('M94 135L89 136',1.3,dark),
    path('M85 130Q106 141 130 132Q113 161 95 145Z','#41152c',2.4)+
      path('M88 133Q109 140 127 134L122 140Q110 143 93 138Z',cream)+
      path('M99 145Q109 140 118 145Q110 151 99 145','#ff7368'),
    path('M88 135Q107 138 130 129Q117 148 104 145Q96 144 88 135',cream,2.2)+
      path('M125 132L131 126L130 131M108 135L110 134L109 138Z'),
    path('M88 132Q101 138 125 131L129 127Q123 142 101 138Z')+
      line('M96 141L106 142',1.3,light),
    path('M85 131Q106 140 129 129Q115 159 94 144Z','#491129',2.4)+
      path('M88 134Q106 141 126 132L121 138Q106 144 92 138Z',cream)+
      path('M97 144Q107 140 116 145Q106 151 97 144','#f57571')
  ][i]
  const expression=[
    line('M85 131L88 132',1.5,dark),
    path('M77 121L85 119L78 122ZM126 121L133 121L127 123Z',light),
    path('M79 133L81 128L86 126L82 129L82 131Z',mid),
    path('M98 91L103 100L100 99ZM114 99L117 92L117 97ZM76 116L89 114L83 117ZM130 114L140 112L138 115Z',mid)+
      line('M99 95L102 99M113 99L115 95',1.2,dark),
    path('M88 138Q104 150 122 141Q110 158 97 149Z','#c64b58'),
    line('M129 127L132 129',1.4,dark),
    line('M118 117L125 115M126 129L132 127',1.4,dark),
    line('M66 118L69 114M71 118L74 114M131 116L134 112M136 116L139 112',2.5,'#de7357')
  ][i]
  return gaze(i)+expression+
    path('M105 102L110 109L109 117L117 123L110 128L101 125L105 121Z',mid)+
    path('M105 109L108 117L103 121L101 120Z',light)+
    path('M100 124L104 125L108 128L102 127ZM110 127L115 123L117 124L114 126Z',dark)+
    line('M104 127L108 128L112 126',1.2)+
    path('M94 144Q104 151 116 146L110 152L101 151Z',mid)+mouth+
    path(i===3?'M102 142L113 142L107 144Z':'M102 148Q107 150 113 148L109 151Z',light)
}

const fade=path('M45 108L39 96Q31 77 40 57Q54 19 104 25Q158 26 161 72L158 96L152 103L149 91L145 90L141 70L116 66L78 65L58 70L53 85L48 88Z',hair,3)+
  path('M43 95L39 77Q44 69 54 65L49 77L43 82L51 80L46 89Z',sheen)+
  path('M151 83L157 77L158 89L153 95Z',sheen)

// Les deux profils se recouvrent en alternance pour dessiner une torsade.
function twist(x:number,y:number,angle:number,w:number,h:number,amber=false){
  return group('translate('+x+' '+y+') rotate('+angle+') scale('+w+' '+h+')',
    path('M-2 0Q-15 -4 -15 -19Q-24 -23 -22 -32Q-26 -45 -39 -47Q-25 -57 -14 -49Q-4 -49 -1 -38Q12 -31 8 -19Q14 -8 -2 0Z',hair,2.4)+
    path('M-34 -47Q-18 -50 -14 -41L-18 -42L-12 -34L-17 -35Q-22 -46 -34 -47M-10 -45Q-3 -40 -5 -33Q3 -32 4 -24Q-6 -30 -10 -45M-15 -30Q-13 -23 -7 -22Q-7 -14 2 -9Q-2 -10 -7 -15L-6 -11Q-14 -16 -12 -21Z',sheen)+
    path('M-16 -28Q-3 -26 1 -15L0 -20L7 -15L8 -24Q6 -29 -5 -33L1 -27L-3 -28L0 -24Z')+
    path('M-29 -49L-19 -47L-14 -42L-21 -45M-10 -32L-6 -28L-9 -29Z',gloss)+
    (amber?path('M-37 -47Q-27 -55 -15 -48L-8 -41L-15 -43L-15 -33L-19 -35L-16 -27L-21 -31Q-25 -44 -37 -47Z','#c86532')+
        path('M-37 -47Q-27 -53 -18 -47L-13 -44L-20 -45L-18 -40L-23 -42L-21 -36Q-29 -48 -37 -47Z','#ffb640')+
        path('M-34 -48Q-28 -51 -21 -47L-26 -48L-25 -45Z',sun):''))
}

const ln=fade+
  path('M36 79L53 73L50 78L37 85ZM35 90L46 85L37 93Z','#cf7851')+
  twist(60,65,-28,.73,.7)+twist(83,53,-4,.76,.88)+twist(102,55,16,.68,.87)+
  twist(151,73,57,.94,.68)+twist(141,66,44,.85,.84)+twist(126,62,34,.91,.89)+
  twist(112,62,25,.98,.94)+twist(95,63,10,1.08,1.08)+twist(76,65,-5,.97,1.04)+
  twist(59,73,-18,.85,.73)+
  path('M62 11Q74 6 80 14L72 11L75 13L68 12L71 16ZM36 23L45 19L51 20L47 21L50 23L42 22L45 24Z','#bc8270')+
  line('M25 44Q23 32 33 28M52 15Q63 9 69 13M132 12Q137 15 138 19',1.7)

const yvan=fade+
  path('M50 47Q51 28 68 27Q75 16 88 19Q99 10 110 18Q132 11 140 27Q153 26 158 43',hair,3)+
  twist(78,29,-94,.72,.72)+twist(115,17,151,.98,.91)+twist(141,36,152,.85,.83)+
  twist(142,42,183,.96,.96,true)+twist(60,47,-108,.73,.91,true)+
  twist(66,44,-130,1.03,.78)+twist(86,35,-96,1.01,.88)+
  twist(98,21,135,.85,.71)+twist(124,29,181,.93,.93)+
  twist(79,28,-153,.92,.91,true)+twist(105,24,-161,1.03,1.08)+
  twist(92,23,-120,.86,.81)+twist(111,22,-138,.79,.98,true)+
  path('M78 23Q94 4 112 22L104 21L103 28Q94 24 92 33L84 24L83 29Z',hair,2.3)+
  path('M38 50L44 39L49 36L44 43L47 45ZM63 32Q67 22 77 24L69 26L70 29Z','#c6896c')+
  path('M82 21Q94 9 104 20L96 18L97 21L89 19L86 24Z',sheen)+
  line('M24 66Q23 71 26 75M171 54Q175 60 172 64M68 20Q74 13 83 19',1.5)

// Deux contours de boucles dessinés à la main. Leurs reflets chauds restent
// sur les crêtes pour que la masse sombre de la coiffure se lise de loin.
function curl(x:number,y:number,r:number,angle:number,dyed=false){
  return group('translate('+x+' '+y+') rotate('+angle+') scale('+r+')',
    path('M-13 4Q-20 -3 -12 -9Q-10 -17 -2 -14Q6 -18 11 -10Q20 -9 16 1Q17 8 8 9Q3 16 -6 10Q-13 12 -13 4Z',dyed?'#86372a':hair,2.3)+
    path('M-13 2Q-17 -6 -9 -7Q-8 -15 -1 -11Q8 -15 10 -7L5 -8L6 -4Q-1 -10 -4 -4Q-9 -7 -11 3Z',dyed?'#e87936':sheen)+
    path('M-8 -8L-3 -12L-5 -9L2 -11L-2 -7ZM6 -8L11 -5L8 -3Z',dyed?'#ffbe5a':gloss)+
    (y<38&&x<110?path('M-10 -8Q-8 -14 -2 -12L-5 -11L-9 -7Z',dyed?sun:'#c78a75'):'')+
    path('M-7 6Q-11 0 -5 -2Q-1 -4 1 0Q-7 -2 -4 4Q1 8 7 1Q4 8 -1 7Q-6 9 -7 6',dyed?'#512531':ink))
}
const puff=[
  [48,67,.83,-50],[41,52,1,-44],[52,39,.96,-32],[65,34,1.03,-9],
  [79,25,.94,-23],[95,26,1.06,4],[111,24,.96,7],[126,34,1.12,6],
  [139,38,1.1,29],[153,52,1.17,22],[151,68,.98,45],
  [62,56,1.22,-7],[79,42,1,17],[95,46,1.25,-35],[117,45,1.14,19],
  [134,58,1.14,19],[108,60,1.1,-12],[80,58,1.16,22]
]
const cloud=(dyed=false)=>puff.map(([x,y,r,a])=>curl(x,y,r,a,dyed)).join('')

const loic=fade+cloud()+
  path('M40 55Q47 68 63 57Q70 51 77 61Q86 67 88 59Q104 49 110 59Q117 65 125 59Q143 54 155 66L149 78L139 74Q131 83 121 73Q112 81 104 72Q92 77 84 72Q76 79 70 70Q58 73 52 68L44 81Z',hair,2.3)+
  curl(46,67,.83,-25)+curl(144,63,1.05,27)+curl(91,61,.89,29)+
  path('M74 53Q83 60 69 69Q60 77 75 83Q53 88 54 74Q52 65 65 60',hair,2.3)+
  path('M132 58Q147 78 131 85Q125 88 122 81Q135 81 129 72Q117 66 121 59',hair,2.2)+
  path('M101 47Q118 56 105 72Q95 81 109 84Q99 91 93 81Q90 75 96 67Q101 61 94 54',hair,2.3)+
  path('M57 76Q56 66 69 63Q62 66 57 76M99 70Q107 62 103 54Q110 59 99 70M134 66L139 74L136 81Z',sheen)+
  line('M20 59Q18 48 27 45M58 19L65 15M132 14Q141 15 144 23M173 46Q177 50 176 55',1.7)

const brice=fade+
  path('M37 76L51 71L48 76L37 82ZM38 85L47 81L39 90Z','#f69967')+
  group('translate(10 11) scale(.9 .77)',cloud(true))+
  path('M72 62L80 58Q86 66 95 60Q101 68 116 61Q127 66 135 60Q135 69 122 68Q108 72 99 66Q83 73 72 62','#592934')+
  curl(57,54,.75,4,true)+curl(110,53,.89,-15,true)+curl(141,53,.68,19,true)+
  line('M67 20Q77 16 82 20M138 26Q148 28 151 34',2.2,'#a34f2c')

const cap=path('M44 106Q33 89 37 64Q45 25 96 22Q139 20 156 57Q166 81 155 99L150 91L142 70Q99 66 64 72L56 85L54 79Z',hair,3)+
  path('M39 79Q34 37 86 25L74 40L90 34L108 39L98 49L71 59Q64 54 39 79Z',sheen)+
  path('M43 83Q48 50 82 26Q57 51 55 72ZM61 68Q71 37 93 24Q74 43 68 67ZM84 68Q85 36 97 24Q91 42 92 66ZM107 68Q108 34 102 25Q116 39 114 70ZM131 72Q128 39 109 25Q135 41 137 75Z')+
  path('M45 56L61 40L52 51L57 49L48 57L45 64L42 64ZM69 48L83 34L74 46L75 49L70 53ZM90 38L93 36L91 48Z',gloss)

const bun=group('translate(14 -19) scale(.69 .72)',cloud())+
  line('M38 15Q37 6 45 6M96 -10Q110 -12 112 0',1.8)+
  path('M55 29Q77 10 108 16L116 27L67 40Z',gold,2.7)+
  path('M60 27Q73 13 102 17L74 21Z',sun)
const aicha=cap+
  path('M53 72Q42 94 46 112Q53 134 32 137Q17 138 23 125Q24 136 34 129Q41 123 35 108Q29 90 40 70Z',hair,2.3)+
  path('M145 66Q156 93 154 114Q151 132 165 133Q174 133 174 123Q164 134 162 116Q166 86 155 65Z',hair,2.3)+
  path('M37 92L42 85L38 104L41 120L35 110ZM154 81L159 91L160 103Z',sheen)+
  path('M35 62Q75 54 157 54L162 72Q98 66 35 83Q31 72 35 62Z',gold,3)+
  path('M34 68Q79 57 127 58L147 63L95 63L61 66L36 76Z',sun)+
  path('M36 76L58 72L53 76L99 68L133 64L156 56L159 70Q102 67 36 81Z','#df641b')+
  path('M145 61Q158 40 180 35L174 45L178 49L154 66Z',gold,2.4)+
  path('M150 63Q169 49 184 60L177 64L184 73Q171 72 149 68Z',gold,2.4)+
  path('M154 58L166 46L175 39L163 51L167 50L156 58ZM157 64L173 57L177 60Z',sun)+
  path('M140 57Q147 51 154 59Q161 69 152 74Q141 78 138 67Z',gold,2.4)+
  path('M141 62Q146 54 152 60L147 59L144 65Z',sun)+
  path('M149 72L154 61L155 69Z','#de6814')+
  spot(39,126,4)+spot(39,126,3,gold)+spot(38,125,1,cream)+
  spot(158,125,4)+spot(158,125,3,gold)+spot(157,124,1,cream)

function bead(x:number,y:number,angle:number,size=1){
  return group('translate('+x+' '+y+') rotate('+angle+') scale('+size+')',
    path('M-5 -6Q0 -8 5 -6L6 5Q1 10 -6 6Z',gold,2.1)+
    path('M2 -6L5 -5L5 5L1 7Z','#d65d23')+
    path('M-4 -4L0 -5L-2 4L-4 3Z',cream)+
    line('M-5 1L5 -1',1.2,'#8d3219'))
}
const pony=path('M126 42Q112 -8 72 -6Q24 -11 20 38Q11 64 26 82Q8 108 24 124Q23 148 55 159L52 147Q67 165 73 152Q57 126 77 85Z',hair,3)+
  path('M18 132Q5 128 11 104Q12 81 23 77M42 146Q17 129 29 110L36 52Q37 16 68 1M45 64Q44 7 81 3M22 79Q16 4 60 3M41 11Q72 -18 98 24',hair,3)+
  path('M26 61Q20 36 44 15Q30 33 30 37L35 35L30 45L33 46L27 61M40 37Q55 1 78 4L62 11L65 13L52 18L55 20Z',sheen)+
  path('M22 97C-1 68 17 47 18 35Q42 -21 82 -2Q44 -4 36 40L39 63L26 83L32 123Q39 144 26 151Q33 139 23 132Q14 124 22 97Z',hair,2.8)+
  path('M75 -4Q48 -6 43 8L29 16L24 34L19 39L16 62L27 70L23 55L26 42L34 36L37 23L42 22L52 10Z',sheen)+
  path('M18 42L22 37L18 30L25 35L32 36L18 46ZM26 19L34 14L32 10L42 10L36 17L36 25Z')+
  path('M48 5Q30 15 22 35Q22 52 19 61M70 0Q36 2 31 45Q26 56 31 62M17 74Q18 84 24 86L21 95L19 106L25 112L20 120', 'none',2.4)+
  path('M70 -1Q56 4 54 11Q46 10 43 22L34 28L35 22L40 20Q41 14 48 11Q57 1 70 -1Z',gloss)+
  path('M26 82L27 90L22 97L27 101L22 106L24 112L20 114L18 104L21 99L20 93Z',sheen)+
  path('M72 25Q78 7 109 12L117 30L81 40Z','#f63862',2.6)+
  path('M80 19L98 13L110 21L96 18Z','#ff9677')+
  bead(20,117,8,.82)+bead(26,130,-24,.79)+bead(20,69,-5,.84)

function sideBraid(){
  return path('M58 56Q40 72 46 86Q40 95 46 102Q41 111 48 117Q44 130 54 138L53 148L60 140Q61 132 56 121Q60 113 54 107Q58 99 52 94Q57 85 52 82L62 63Z',hair,2.3)+
    path('M51 67L54 78L50 86L46 78ZM46 94L49 88L52 96L49 95L53 101L49 105ZM48 106L53 112L51 118L47 112Z',sheen)+
    path('M49 60Q31 74 33 92Q27 98 32 107Q27 115 34 123Q30 137 41 143Q41 154 49 155Q48 143 45 138Q46 125 41 120Q44 111 39 106Q44 98 39 93Q43 82 41 81L54 66Z',hair,2.4)+
    path('M43 70L38 93L34 87ZM35 96L38 102L35 108L32 100ZM35 114L39 121L36 127L33 118Z',sheen)+
    bead(40,137,-17,.87)+bead(53,125,-9,1)
}
const melissa=cap+
  path('M54 70Q60 37 87 29Q67 39 64 65L69 67L76 68Q79 43 96 28Q84 46 87 68L100 66Q99 39 102 28Q107 41 109 66L123 64Q122 47 112 31Q125 40 131 67L148 69L147 73Q130 70 111 74L92 71L70 74L58 72Z')+
  sideBraid()+group(flip,sideBraid())

// Les pointes décolorées forment une bande étroite au-dessus des tempes.
const nono=fade+
  path('M39 66Q54 47 67 49L63 60L50 77L44 90ZM136 51Q154 58 161 73L153 91L147 82Z','#463046')+
  path('M35 78L62 63L57 70L36 83ZM37 87L55 77L51 83L38 92Z','#b66e52')+
  [[85,52,-6,.74],[97,47,9,.79],[112,45,34,.7],[125,55,52,.85],[75,60,-18,.94],[94,59,18,1.02],[111,62,51,1.03],[122,61,86,.74],[103,58,-4,.85],[99,64,142,.77]].map(([x,y,a,k])=>
    twist(x,y,a,k,k,true).replaceAll('#c86532','#057e82').replaceAll('#ffb640','#1fe5be').replaceAll(sun,'#b3ffec')).join('')+
  path('M64 48L74 60L82 56Q91 67 103 62L108 65L120 58L132 61L144 72L122 69L112 73L109 70L87 75L74 68L63 71Z',hair)+
  line('M60 29Q48 36 50 44M124 15L135 18',1.9)
const doubleBun=[0,1].map(index=>group(index?flip:'',group('translate(-14 0) scale(.61 .69)',cloud())+
    path('M28 52Q39 33 67 26L79 39L43 67Z',gold,2.2)+
    path('M30 47Q41 32 65 29L54 35L56 39L37 50Z',sun))).join('')
function temple(){
  return path('M52 66Q38 84 46 93Q41 98 46 106Q42 116 50 122L52 132Q62 117 55 106Q59 98 54 94Q58 80 65 72Z',hair,2)+
    path('M50 76L51 86L46 91L45 85ZM49 95L54 98L48 104L46 101ZM48 107L54 111L52 117Z',sheen)+
    bead(51,122,-8,.7)+spot(35,124,5,ink)+spot(35,124,3.7,gold)+spot(34,123,1.5,cream)
}
const grace=cap+group('translate(14 3) scale(.87 .96)',path('M32 76Q58 46 92 33Q72 44 63 61L72 64Q77 43 101 29Q93 48 87 60Q108 39 115 39L105 61L121 64L126 45L137 63L143 54L160 75Q90 58 32 76Z'))+
  temple()+group(flip,temple())+
  line('M65 67Q71 47 86 39M91 63Q98 44 99 32M123 64L116 49',2.2,sheen)
const cuts=[ln,aicha,yvan,loic,melissa,brice,nono,grace]
const poses=[
  'rotate(-2 100 105)','translate(9 17) scale(.91) rotate(6 100 100)',
  'rotate(-6 100 100)','rotate(3 100 105)',
  'translate(10 17) scale(.91) rotate(2 100 100)','translate(-2 -3) scale(1.03) rotate(-5 100 100)',
  'translate(2 4) scale(.98) rotate(5 100 100)','translate(5 5) scale(.95) rotate(-4 100 100)'
]

const rows=cap+Array.from({length:9},(_,j)=>line(
  'M'+(44+j*14)+' 73 Q'+(47+j*13)+' 42 '+(81+j*5)+' 28',3.5,j%2?sheen:ink
)).join('')
const newCuts={cornrows:rows,court:cap,taper:ln,boucles:brice,vanilles:yvan,
  chignon:aicha,afro:loic,tresses:melissa,queue:cap,crête:nono,couettes:grace,
  locks:ln+sideBraid()+group(flip,sideBraid())}
// Couleur provisoire du bandeau, remplacée après la recoloration du portrait.
const BAND='#a1b2c3'
function draw(id:number,keeper=false) {
  return paint(member(id),kitFor(id,keeper).shirt,sideOf(id))
}

/** Portrait d'un joueur quelconque, de face, dans le maillot donné (aperçu de l'apparence). */
export const portraitOf=(m:Member,shirt:string)=>paint(m,shirt,0)

function paint(m:Member,shirt:string,side:number) {
  // Lors d’un échange, conserver le même dessin pour les huit de Biyem.
  const source=[0,1,2,6,3,4,5,7].find(i=>squads[sideOf(i)].players[i>=6?3:i%3]===m)
  const base=source!==undefined
  const i=source??(m.gender==='F'?(m.hair==='tresses'?4:m.hair==='couettes'?7:1):[0,2,3,5,6][Math.floor((m.face.jaw+1)*2.49)])

  const turn=(shapes:string)=>side===0?shapes:group(flip,shapes)
  const back=m.hair==='chignon'?bun:m.hair==='queue'||m.hair==='tresses'?pony:m.hair==='couettes'?doubleBun:''
  const width=base?[1,.97,.99,1.03,.97,.99,1.04,.98][i]:1+m.face.skull*.062
  // Bandeau choisi (Maracana) : posé sur le front, dans le repère du visage pour suivre la pose.
  const headband=m.accessory==='headband'||m.accessory==='both'?
    '<path d="M50 72Q100 52 152 72L151 85Q100 65 51 85Z" fill="'+BAND+'" stroke="#1a1020" stroke-width="2.6"/>':''
  const portrait=group(poses[i],group('translate(100 0) scale('+width+' 1) translate(-100 0)',face(i)+features(i)+(base?cuts[i]:newCuts[m.hair])+headband))
  // Le style sur la racine neutralise les réglages des icônes du jeu.
  // Aucun identifiant ou lien externe lors des insertions multiples.
  let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" aria-hidden="true" focusable="false" style="display:block;width:100%;height:100%;overflow:hidden;fill:none;stroke:none;stroke-width:0;stroke-linecap:round;stroke-linejoin:round">'+
    turn((back?group(poses[i],back):'')+shoulders(i)+portrait)+'</svg>'
  // Le changement de maillot ne doit pas recolorer le visage d'origine.
  if(base){
    for(const [j,color] of [shirt,tone(shirt,.57),tone(shirt,1.43)].entries())svg=svg.replaceAll(people[i][j+4],color)
    return svg.replaceAll(BAND,m.band)
  }
  const palette=[m.skin,tone(m.skin,.8),tone(m.skin,.58),tone(m.skin,1.36),shirt,tone(shirt,.57),tone(shirt,1.43)]
  for(const [j,color] of people[i].entries())svg=svg.replaceAll(color,palette[j])
  return svg.replaceAll(hair,m.dye).replaceAll(sheen,tone(m.dye,1.67)).replaceAll(BAND,m.band)
}

export const portraits: string[] = people.map((_,i)=>draw(i))
const keepers=new Map<number,string>()
export function portraitFor(id:number,keeper:boolean){
  if(!keeper||!portraits[id])return portraits[id]
  if(!keepers.has(id))keepers.set(id,draw(id,true))
  return keepers.get(id)!
}
onSquads(()=>{
  keepers.clear()
  portraits.forEach((_,i)=>portraits[i]=draw(i))
})
