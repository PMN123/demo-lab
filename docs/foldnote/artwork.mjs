// Foldnote paper wardrobe. Each piece shares a coordinate system with the
// figure, so the same cut can be worn open, laid flat or annotated with tape.
const palettes = {
  chore: ['#db492b', '#bb361f', '#812314', '#ff9260', '#ffcf93', '#643720'],
  denim: ['#47769c', '#355f82', '#223c5c', '#9abace', '#ecbb74', '#966439'],
  quilt: ['#697448', '#516139', '#374329', '#bdc785', '#b8c288', '#383926'],
  blazer: ['#283449', '#1d283b', '#11192a', '#617083', '#aaa691', '#17191d'],
  shell: ['#efad28', '#df8416', '#965718', '#ffdf84', '#ffe294', '#171e28']
}
const path = (d, fill, attr = '') => `<path d="${d}" fill="${fill}" ${attr}/>`
const line = (d, ink, w = 1, attr = '') => path(d, 'none', `stroke="${ink}" stroke-width="${w}" ${attr}`)
const dot = (x,y,r,c,attr='') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${attr}/>`
const group = (content, attr = '') => `<g ${attr}>${content}</g>`
const mirror = s => group(s, 'transform="translate(520 0) scale(-1 1)"')
const both = s => s + mirror(s)
const fade = (s,a) => group(s, 'opacity="'+a+'"')
const mono = '#171d21', cream = '#fff5d9', gold = '#ffcf69'
const faint = 'stroke-linecap="round" stroke-linejoin="round"'
const thread = 'stroke-dasharray="2.5 2.5" opacity=".74"'
const paint = (id,name) => 'url(#' + id + name + ')'
let serial = 0

function gradients(id, kind) {
  const [base,shadow,deep,light,stitch] = palettes[kind]
  const grad = (name, stops, xy = '') => `<linearGradient id="${id + name}" ${xy}>${stops.map(
    ([offset,c,o=1]) => `<stop offset="${offset}" stop-color="${c}" stop-opacity="${o}"/>`
  ).join('')}</linearGradient>`
  const pattern = (name,size,content) => `<pattern id="${id + name}" patternUnits="userSpaceOnUse" width="${size}" height="${size}">${content}</pattern>`
  return `<defs>
    ${grad('cloth', [[0,shadow],[.12,base],[.46,base],[.87,shadow],[1,deep]],'x1="0" x2="1" y1="0" y2=".28"')}
    ${grad('placket',[[0,base],[1,shadow]],'x1="0" x2="0" y1="0" y2="1"')}
    ${grad('trouser',[[0,'#242f36'],[.43,'#344048'],[.5,'#1c2931'],[.78,'#353f44'],[1,'#14222c']])}
    ${grad('lens',[[0,'#361d1d'],[.65,'#522426'],[1,'#9f4f2b']],'x1=".2" y1="0" x2=".7" y2="1"')}
    ${pattern('quilt',38,line('M0 19L19 0L38 19L19 38Z',deep,2,'opacity=".6"')+line('M0 20L19 1L38 20L19 39Z',light,1,'opacity=".54"'))}
    ${pattern('blazer',10,line('M5 0V10',stitch,.55,'opacity=".53"'))}
    ${pattern('denim',5,line('M0 5L5 0',light,.8,'opacity=".24"')+line('M-2 3L3 -2M3 7L8 2',deep,.65,'opacity=".3"'))}
    ${pattern('chore',4,line('M0 2H4M2 0V4',light,.6,'opacity=".16"'))}
    ${pattern('shell',9,line('M0 0V9H9',deep,.55,'opacity=".34"'))}
    ${pattern('rib',6,line('M1 0V6','#ac9671',.7,'opacity=".4"'))}
  </defs>`
}

function hairBehind(second) {
  if (second) return path('M148 205Q178 186 183 138Q165 49 238 36Q320 21 336 105Q340 169 375 203Q365 224 297 232L183 228Z','#1f2027') +
    path('M180 135Q171 193 149 206Q169 204 193 176L223 114Z','#36313a')
  const bun = path('M211 104Q181 95 190 73Q174 53 196 48Q185 32 210 30Q215 6 236 19Q255 -1 270 16Q296 6 305 25Q331 21 323 47Q348 55 333 79Q344 105 305 115Z','#231e23') +
    path('M204 65Q182 45 229 40Q213 29 245 21Q267 12 278 27Q238 24 224 61Q216 74 204 65','#443130') +
    path('M266 49Q283 14 302 38Q313 52 293 55Q292 41 266 49','#35272a') +
    line('M204 68Q182 74 178 59T190 48M217 37Q203 25 220 19M277 36Q315 -1 319 27M310 74Q339 91 343 64M198 44Q176 36 173 53', '#2d2221',2) +
    path('M191 91Q243 51 323 78L320 102L192 105Z','#d59150') +
    line('M195 89Q247 54 317 77',cream,2,thread)
  return bun + path('M206 154Q163 130 187 93Q205 61 259 63Q317 62 331 98Q345 131 299 169Z','#221e22') +
    path('M191 129Q175 123 186 102Q171 113 186 139Q205 163 189 179Q207 171 202 151Z','#312225')
}

function head(second) {
  const [skin,shade,dark,light] = second ? ['#e7a574','#c37852','#8a4337','#ffd1a4'] : ['#ac5837','#8a402c','#612c23','#df8955']
  const neck = path('M219 127L223 192L201 209L208 260L264 286L317 221L292 199L293 155Z',skin) +
    path('M220 136L222 194L210 202Q269 257 290 180L293 143Z',shade) +
    path('M222 148L234 191L273 209L293 169Z',dark)
  const ear = path('M204 126C185 113 187 153 210 155L217 142Z',skin) +
    line('M198 132Q205 130 204 143L200 139',dark,2) + dot(204,149,4,gold)
  const face = path('M205 104Q224 58 303 89L315 124L309 160Q298 181 279 192Q269 196 248 184Q225 174 209 147Z',skin) +
    path('M206 104Q214 88 232 91Q209 123 232 144L220 145Q225 170 254 185Q226 178 210 151Z',shade) +
    path('M249 91L294 87L310 113Q282 100 252 105Z',light,'opacity=".48"') +
    path('M272 119L286 144L273 148L279 143Z',light) +
    path('M269 146Q276 150 285 144Q280 152 274 151Z',dark) +
    path('M259 163Q269 156 274 158L277 159L281 157L291 160Q280 174 267 168Z','#74262a') +
    path('M264 163Q277 164 289 160Q280 172 269 167Z','#d54a3d') +
    line('M269 166L279 166', '#ff9c7c', 1.25) +
    path('M233 141L262 142Q254 153 237 149Z',light,'opacity=".44"') +
    path('M291 140L306 134L302 143Z',light,'opacity=".43"') +
    line('M229 111Q243 102 258 110M284 108Q293 99 305 104','#2b2120',3)
  const earrings = line('M304 147C333 145 315 189 299 177Q294 171 299 164','#e29b42',4.5) +
    line('M204 149C179 158 203 201 217 176Q225 160 207 149',gold,5) +
    line('M200 153Q186 165 202 179',cream,1.5)
  return neck + group(ear + face + earrings, 'transform="rotate(3 260 145)"')
}

function features(id,second) {
  if (second) return path('M190 116Q187 36 254 47Q323 43 325 123L310 130L303 95L296 102L291 91L288 101L226 106L223 82L220 106L207 115L211 165L200 149Z','#242229') +
    path('M199 99Q207 49 270 51Q231 56 229 70L226 98L213 100L215 78Z','#393139') +
    line('M232 122Q244 118 254 123M285 122Q295 114 304 118','#221e22',2.7) +
    dot(247,124,3,mono)+dot(297,120,3,mono) +
    line('M225 120Q247 113 262 122M283 120Q297 111 308 117','#612c23',1) +
    dot(245,149,1.5,'#883f31')
  const curls = path('M184 128Q178 98 207 84Q210 64 236 77Q242 57 270 75Q302 59 309 86Q332 91 325 124L311 131Q322 103 296 102Q283 101 273 88Q259 103 236 93Q236 114 212 114L209 139L202 127Z','#221e22') +
    path('M195 103Q207 75 233 82Q209 80 214 103Z M241 85Q263 66 278 86Q263 78 241 85Z','#46302f') +
    line('M219 112C240 140 192 153 220 178M319 103Q340 132 319 149Q309 165 326 169','#271f24',2.4)
  const frame = path('M224 114L257 117Q269 118 271 125Q277 120 281 119Q298 112 324 112L321 121L316 126Q314 147 296 145Q279 146 277 129Q275 124 270 130Q265 151 238 141Q227 139 225 124L211 117L209 112Z','#231d21') +
    path('M230 120Q251 117 266 123Q263 143 245 139Q231 137 230 120M281 124Q295 117 314 117Q314 140 300 141Q285 144 281 124',paint(id,'lens')) +
    path('M240 120L249 120L237 134L234 130ZM295 119L304 118L289 137L286 132Z',cream,'opacity=".23"') +
    dot(225,118,1.5,gold)+dot(319,116,1.4,gold)
  return curls + frame
}


function underlayer(id,second) {
  const [skin, shade, light] = second ? ['#e7a574','#a3573e','#ffbe8b'] : ['#ac5837','#6d3529','#d58350']
  const arm = path('M145 236Q133 240 126 273L97 402L95 426L107 536L107 567L110 583L117 598Q120 603 123 598L117 577L125 604Q128 609 131 606L127 581L134 602Q138 605 139 601L133 575L136 566L142 578Q149 584 147 574L136 544L129 422L163 327L177 271Z',skin) +
    path('M147 316L113 422L127 537L125 563L138 601L133 575L136 560L129 418L171 305Z',shade) +
    path('M105 435L111 532L116 544L116 481Z',light) +
    line('M105 536L134 534M105 543L135 541',gold,4)
  const tank = path('M224 193L181 210L140 232Q124 250 127 286L159 299L176 254Q183 328 193 353L182 431Q256 443 340 429L330 353L342 266L356 296L396 280L382 232L299 194Q263 242 224 193Z','#f7ebce') +
    path('M215 206Q264 263 302 204L332 227L327 431Q258 440 189 431L200 216Z',paint(id,'rib')) +
    path('M186 235L213 265L209 344L249 405L204 421L234 434L182 430L191 361L178 316ZM326 251Q312 321 318 346L279 357L320 355L316 391L268 426L332 410L343 313Z','#d2bda0') +
    line('M212 203Q264 261 305 201M213 199Q262 252 301 197','#d5c299',2.6) +
    line('M225 187Q263 240 293 198M221 193Q257 251 298 201','#d39735',2.4) +
    line('M228 190Q263 235 291 199',cream,1) +
    dot(262,224,6.5,'#bd8732') + dot(261,223,4,gold)
  const slacks = path('M182 438Q154 475 145 528L134 683H387L376 526Q356 460 337 433Z',paint(id,'trouser')) +
    path('M179 463L159 531L229 472L214 583L206 529L153 648L156 553L133 678H254L262 574L271 678L308 679L281 499L356 577L329 517L367 531L337 465Z','#1d2933') +
    line('M260 462L262 569M277 478L272 541Q271 548 262 550M201 471L177 517M326 469L350 502','#59646a',1.35) +
    path('M181 429Q252 448 341 428L347 454Q277 476 173 456Z','#4c291f') +
    line('M182 435Q260 451 338 432M177 452Q252 465 339 451','#aa6843',1.5) +
    path('M233 439L286 438L285 462L233 464Z M238 444V459L280 457L281 442Z',gold,'fill-rule="evenodd"') +
    line('M278 449L262 450',gold,3) + dot(292,449,2,mono)
  return hairBehind(second) + slacks + both(arm) + head(second) + tank + features(id,second)
}

function snaps(xs, ys, kind, scale=1) {
  const [,,deep,,stitch,button] = palettes[kind]
  return ys.map((y,i) => group(
    dot(1.5,2,5,deep,'opacity=".7"') + dot(0,0,5,button) + dot(0,0,4.2,stitch) +
    dot(.6,.8,3.1,button) + line('M-2 -2L2 -2',cream,.9),
    `transform="translate(${Array.isArray(xs)?xs[i]:xs} ${y}) scale(${scale})"`)).join('')
}
function sleeve(id, kind) {
  const [base,shadow,deep,light,stitch] = palettes[kind]
  const shape = 'M134 226Q114 237 111 279L83 385L85 399L74 434L82 451L86 475L95 542L151 532L142 438L157 392L181 292L173 245Z'
  const sleeve = path(shape,paint(id,'cloth')) + path(shape,paint(id,kind)) +
    path('M136 248Q127 287 122 335L112 370L88 386L105 345L119 267Z',light,'opacity=".49"') +
    path('M159 280Q136 316 126 363L96 401L121 391L89 420L109 413L82 448L122 424L139 496L137 422L163 383Z',deep,'opacity=".58"') +
    path('M80 435L101 409L135 408L105 412ZM84 460L114 439L125 450L110 447ZM90 483L97 460L108 455L101 485L99 499Z',light,'opacity=".46"') +
    line('M122 237Q109 262 105 301L85 392L81 424M124 236Q112 258 108 297L88 392L84 424',stitch,.9,thread) +
    line('M136 367L119 388L86 394M137 402L103 406L85 415M113 414L96 432L126 424M93 484L114 476L133 451',deep,1.25,'opacity=".6"')
  const cuff = path('M88 499L148 488L152 531L94 543Z',shadow) +
    path('M89 503L141 495L144 523L96 538Z',base) +
    line('M90 503L144 493M95 537L150 526',stitch,1.35,thread) +
    (kind === 'shell' || kind === 'quilt' ? path('M90 515L148 501L152 529L94 542Z',deep) +
      line('M94 522L149 510M95 527L149 515',stitch,1.5) :
      snaps(128,[513],kind,.84))
  return sleeve + cuff
}

function patch(id, kind, x, y, w, h, flap=false, tilt=0) {
  const [base,shadow,deep,light,stitch] = palettes[kind]
  const bottom = kind === 'denim' ? 18 : 7
  const p = `M0 0H${w}V${h-bottom}L${w*.72} ${h}H${w*.28}L0 ${h-bottom}Z`
  const contents = path(p,deep,'transform="translate(2 3)" opacity=".72"') +
    path(p,paint(id,'placket')) + path(p,paint(id,kind)) +
    line(`M3 1V${h-bottom-1}L${w*.28} ${h-3}H${w*.72}L${w-3} ${h-bottom-1}V1`,stitch,1.2,thread) +
    line(`M1 0H${w}M0 8H${w}`,deep,1.2) +
    line(`M2 4H${w-2}`,stitch,1,thread) +
    (flap ? path(`M-2 -3H${w+2}V13L${w*.5} 24L-2 13Z`,shadow) +
      line(`M0 11L${w*.5} 22L${w} 11`,stitch,1.15,thread) +
      snaps(w*.5,[14],kind,.77) :
      path(`M0 8L6 8L7 ${h-6}L1 ${h-10}Z`,light,'opacity=".28"'))
  return group(contents,`transform="translate(${x} ${y}) rotate(${tilt})"`)
}

function wardrobe(id,kind,flat) {
  const [base,shadow,deep,light,stitch,button] = palettes[kind]
  const blazer = kind === 'blazer', denim = kind === 'denim', quilt = kind === 'quilt', shell = kind === 'shell'
  const hem = blazer ? 538 : denim ? 457 : shell ? 468 : 504
  const open = flat ? 262 : blazer ? 254 : 231
  const top = flat ? 262 : 239
  const bodyD = `M216 191L132 226Q132 262 149 282L158 364L142 ${hem-6}Q184 ${hem+3} ${open} ${hem}L${top} 246Z`
  const body = path(bodyD,paint(id,'cloth')) + path(bodyD,paint(id,kind)) +
    path(`M134 230Q144 310 158 354L147 ${hem-8}L169 ${hem-7}L174 384L204 354L173 364L161 309L183 338L153 287Z`,deep,'opacity=".53"') +
    path('M141 230L207 204L218 224L158 249L167 278Z',light,'opacity=".31"') +
    path(`M175 ${hem-4}L185 ${hem-53}L186 ${hem-17}L205 ${hem}Z`,deep,'opacity=".3"') +
    line('M135 227Q135 255 150 281L161 359',stitch,1.1,thread) +
    line(`M146 ${hem-12}Q174 ${hem-6} ${open} ${hem-8}M145 ${hem-7}L${open} ${hem-4}`,stitch,1.05,thread)
  const pla = path(`M${top-12} 246L${top} 246L${open} ${hem}L${open-14} ${hem-1}Z`,shadow,'opacity=".76"') +
    line(`M${top-12} 246L${open-14} ${hem-1}M${top-1} 246L${open-2} ${hem-2}`,stitch,1,thread)
  const fasteners = shell ? both(line(`M${top-2} 247L${open-1} ${hem}`,mono,4,'stroke-dasharray="2 2"')) :
    blazer ? snaps(flat?259:245,[385,443],kind,1.1) :
    snaps((flat ? [254,254,254,254,254] : [231,230,228,226,224]),
      denim ? [256,302,348,394,441] : [266,319,372,425,478],kind,.96)
  const lapel = path('M214 188L181 242L199 246L175 257L251 385L232 243Z',deep) +
    path('M213 190L184 236L204 241L179 253L247 367L233 264Z',base) +
    line('M209 194L187 234L213 241L182 253L244 361',light,1.2) +
    path('M204 242L228 267L214 190Z',shadow)
  const opening = flat ? 'L261 237' : 'L237 252'
  const collar = path('M215 187L186 204L174 257L215 237'+opening+'Z',deep) +
    path('M215 182L186 199L176 250L215 232'+opening+'Z',base) +
    line('M214 187L190 201L179 246L215 229'+opening,stitch,1,thread) +
    path('M215 184L216 228'+opening+'Z',shadow) +
    path('M214 184L191 203L181 241Z',light,'opacity=".38"')
  const neck = shell ?
    path(`M198 177L${top} 192L${top} 258L189 211Z`,shadow) +
      line(`M199 180L${top} 195M196 187L${top} 202`,stitch,1.4) +
      line(`M${top-3} 197V256`,mono,4) :
    quilt ? line(`M212 191Q212 224 ${top-4} 244L${open-3} ${hem}`,deep,10) +
      line(`M211 191Q211 224 ${top-4} 244L${open-3} ${hem}`,stitch,.9) :
    blazer ? lapel : collar
  let details = ''
  if (kind === 'chore') {
    details = both(patch(id,kind,157,384,54,88,false,2)) + patch(id,kind,164,273,52,59,true,-3) +
      mirror(patch(id,kind,165,272,48,58,false,-2)) +
      path('M308 287L345 286L345 299L308 300Z','#ebdebe') +
      line('M315 294L338 293',mono,2) +
      both(line('M144 264L194 246L217 245',stitch,.9,thread))
  }
  if (denim) details = both(
    line('M150 270L218 257L229 260M151 274L216 262L228 265M175 267L190 428M179 267L195 428',stitch,1.3) +
    line('M146 266L212 256L232 258M171 267L185 425',deep,2.8) +
    patch(id,kind,157,269,58,71,true,-6) +
    path(`M146 422L${open-8} 429L${open-7} 457L142 451Z`,shadow) +
    line(`M146 425L${open-6} 432M143 446L${open-6} 454M155 402L174 356`,stitch,1.55,thread))
  if (quilt) details = both(patch(id,kind,157,369,59,110,false,2) + line('M158 370L216 372',deep,7))
  if (blazer) details = both(path('M153 408L224 415V434L153 427Z',shadow) +
    line('M154 410L224 416',deep,2.8)) + line('M312 306L360 299',deep,7) + line('M313 302L359 296',light,1.4)
  if (shell) details = both(
    path(`M140 259L${top-10} 292V333L151 303Z`,mono) +
    path(`M139 254L${top-10} 288V296L140 264Z`,cream) +
    line('M163 414L193 363',deep,9)+line('M163 414L193 363',stitch,1.5) +
    path(`M145 443L${open} 448L${open} 468L148 462Z`,shadow) +
    line(`M146 450L${open} 456M146 455L${open} 461`,stitch,1.2))
  const lining = flat ? path(`M202 196L216 182H304L326 202L310 ${hem-12}H202Z`,deep) +
    path('M215 184H305L291 199H222Z',shadow) + path('M241 195H279V208H241Z',cream) + line('M249 201H271',button,2) : ''
  return lining + both(sleeve(id,kind)) + both(body) + (!blazer ? both(pla) : '') + details + fasteners + both(neck)
}


function guideBack(id) {
  return both(sleeve(id,'chore')) +
    path('M131 227L209 189L311 189L389 227Q389 272 362 320L378 495Q260 510 142 495L158 320Q132 274 131 227Z',paint(id,'cloth')) +
    path('M131 227L209 189L311 189L389 227Q389 272 362 320L378 495Q260 510 142 495L158 320Q132 274 131 227Z',paint(id,'chore')) +
    path('M199 207L206 182H314L321 207Q261 197 199 207Z','#b1321a') +
    line('M142 275H378M141 270H379M148 489Q260 503 372 489','#ffcf93',1.8,thread) +
    both(line('M133 228Q132 260 161 320L148 493','#ffcf93',1.7,thread))
}
const showTape = axis => {
  const pairs = {
    width: [158,320,362,320],
    shoulder: [133,227,387,227],
    length: [261,201,261,502]
  }
  const [x,y,xx,yy] = pairs[axis]
  const d = `M${x} ${y}L${xx} ${yy}`
  return line(d,mono,13) + line(d,'#ffe387',8) + line(d,mono,3,'stroke-dasharray="1 9"') +
    dot(x,y,11,mono)+dot(x,y,5,cream)+dot(xx,yy,11,mono)+dot(xx,yy,5,cream)
}

export function illustration({ kind = 'chore', view = 'styled', model = 0, tape, background, prefix } = {}) {
  if (!Object.hasOwn(palettes,kind)) throw Error('Unknown jacket style')
  const flat = view === 'flat' || !!tape, headshot = view === 'face'
  const box = flat ? '53 158 414 405' : headshot ? '145 0 230 230' : '0 0 520 655'
  const id = prefix || 'paper' + (++serial)
  const m = model === 1
  const figure = (flat ? '' : underlayer(id, m)) +
    (headshot || view === 'base' ? '' : tape && tape !== 'width' ? guideBack(id) : wardrobe(id,kind,flat)) + (tape ? showTape(tape) : '')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" focusable="false" aria-hidden="true" ${faint}>
  ${gradients(id,kind)}
  ${background ? path('M0 0H520V680H0Z',background) : ''}
  ${group(figure, m && !flat && !headshot ? 'transform="translate(-17 2) scale(1.065 1)"' : '')}</svg>`
}
