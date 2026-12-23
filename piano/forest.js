'use strict';

// Draw the scenery at the screen resolution so the meadow reaches both edges.
function brush(canvas, width, height) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  ctx.clearRect(0,0,width,height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  function paint(shape, fill, stroke, weight) {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(shape);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = weight;
      ctx.stroke(shape);
    }
  }
  function path(d, fill, stroke, weight = 3) {
    paint(new Path2D(d),fill,stroke,weight);
  }
  function ellipse(x,y,rx,ry,fill,angle = 0,stroke,weight = 3) {
    const dot = new Path2D();
    dot.ellipse(x,y,rx,ry,angle,0,Math.PI * 2);
    paint(dot,fill,stroke,weight);
  }
  function gradient(y1,y2,...colors) {
    const shade = ctx.createLinearGradient(0,y1,0,y2);
    colors.forEach((color,i) => shade.addColorStop(i / (colors.length - 1),color));
    return shade;
  }
  return {ctx,path,ellipse,gradient};
}

function drawLandscape() {
  const canvas = document.getElementById('forest');
  const w = innerWidth, h = innerHeight, ratio = Math.min(devicePixelRatio || 1,2);
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  const {ctx,path,ellipse,gradient} = brush(canvas,w,h);
  const unit = Math.min(w / 1250, h / 810);
  let seed = 28;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  ctx.fillStyle = gradient(0,h * .68,'#98d9f5','#c4ecfb','#ecf8d8');
  ctx.fillRect(0,0,w,h);
  function cloud(x,y,s) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(s,s);
    path('M-134 12 Q-161 -4 -132 -15 Q-119 -23 -94 -17 C-97 -49 -64 -63 -44 -53 C-25 -118 64 -91 62 -42 Q101 -54 114 -18 Q151 -18 147 2 Q145 15 112 16 L-111 17Z','#fffef3db');
    path('M-103 15 Q-70 1 -37 7 Q-8 -21 31 -4 Q68 -20 82 4 Q114 0 134 11 Q110 18 76 17Z','#e3f5f9b0');
    ellipse(164,12,11,5,'#fffef3da');
    ctx.restore();
  }
  cloud(w * .14,h * .245,unit * 1.12);
  cloud(w * .80,h * .18,unit * .76);
  cloud(w * .98,h * .335,unit * 1.12);
  cloud(w * .395,h * .26,unit * .6);
  cloud(w * .02,h * .45,unit * .85);
  ctx.save();
  ctx.scale(w/1400,h/900);
  path('M0 510 Q100 380 215 427 Q325 332 510 428 Q695 554 950 394 Q1074 320 1190 420 Q1320 337 1400 401 V900 H0Z','#8bcfc0');
  path('M0 411 Q138 422 325 538 L750 560 Q1200 489 1400 477 V900 H0Z','#7dbca4');
  path('M0 530 Q195 405 448 524 Q830 568 1030 510 Q1300 378 1400 484 V900 H0Z',gradient(460,730,'#badb71','#94ca68'));
  path('M0 604 Q419 461 750 634 Q1100 696 1400 532 V900 H0Z','#92c960');
  path('M0 679 Q435 568 763 660 Q1190 547 1400 662 V900 H0Z',gradient(623,940,'#cde77a','#b7db66','#84c154'));
  ctx.restore();
  function tree(x,y,s) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(s,s);
    path('M-11 0 L-7 -93 L-31 -117 L-27 -120 L-5 -105 L-1 -159 L5 -159 L8 -84 L32 -106 L37 -102 L8 -70 L14 0Z','#976539');
    ellipse(0,-149,58,77,'#4da56a');
    ellipse(-28,-129,45,48,'#4da56a');
    ellipse(27,-131,47,42,'#4da56a');
    ellipse(-2,-170,54,63,'#89c451');
    ellipse(-30,-152,34,37,'#89c451');
    ellipse(35,-155,28,40,'#73b948');
    ellipse(-19,-194,23,28,'#b6d958',.42);
    for (let i=0;i<16;i++) ellipse(random()*75-40,random()*80-205,3,6,'#dcf57a88',random()*2);
    ctx.restore();
  }
  tree(0,h*.72,unit*1.34);
  tree(w*.067,h*.675,unit*.7);
  tree(w*.94,h*.639,unit*.8);
  tree(w*1.015,h*.73,unit*1.55);
  function sprig(x,y,scale,angle,color) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(scale,scale);
    path('M0 0 Q-5 -24 1 -49',null,color,2.6);
    for (let i=0;i<3;i++) {
      ellipse(-9,-10-i*13,10,4.6,color,.5);
      ellipse(7,-16-i*13,10,4.4,color,-.62);
    }
    ctx.restore();
  }
  function flower(x,y,size,color) {
    for(let i=0;i<5;i++) {
      const angle = i * Math.PI * .4;
      ellipse(x+Math.cos(angle)*size,y+Math.sin(angle)*size,size*.93,size*.66,color,angle);
    }
    ellipse(x,y,size*.64,size*.64,'#efa92b');
  }
  for(let i=0;i<410;i++) {
    const x = w*random(), y = h*(.65+random()*.37);
    const s = (.3+random())*Math.max(unit,.55);
    ellipse(x,y,6*s,2*s,i%2 ? '#f3f99b88' : '#609c3c64',-.1);
    if(i%6===0) flower(x,y,s*3.7,i%12===0 ? '#fffce6' : '#ffe761');
  }
  for(const side of [0,1]) {
    ctx.save();
    if(side) { ctx.translate(w,0); ctx.scale(-1,1); }
    const u = Math.max(.55,unit);
    for(let i=0;i<16;i++) {
      const x=i*21*u, y=h-(105-i*9+random()*30)*u;
      ellipse(x,y,41*u,42*u,i%3 ? '#62ae56' : '#74b949');
      ellipse(x,y+35*u,51*u,53*u,'#448f52');
      sprig(x,y+8*u,u*(.7+random()*.6),random()*1.3-.7,'#9fd75b');
    }
    for(let i=0;i<24;i++) {
      const x=random()*330*u;
      const y=h-random()*Math.max(24,113-x/u*.29)*u;
      sprig(x,y+24*u,.72*u,random()*1.6-.8,'#326f49');
      if(i%2) flower(x,y,u*(5+random()*6),['#fffef1','#ffda50','#ff9973'][i%3]);
    }
    ctx.restore();
  }
  // A touch of grain unifies the solid, painted layers.
  const grain = document.createElement('canvas');
  grain.width = grain.height = 120;
  const g = grain.getContext('2d');
  const dots = g.createImageData(120,120);
  for (let i=0; i<dots.data.length; i+=4) {
    const value = random() < .5 ? 0 : 255;
    dots.data.set([value,value,value,random()*10],i);
  }
  g.putImageData(dots,0,0);
  ctx.fillStyle = ctx.createPattern(grain,'repeat');
  ctx.fillRect(0,0,w,h);
}

function drawFox() {
  const {path,ellipse,gradient} = brush(document.getElementById('fox'),300,305);
  const brown = '#673a24', cream = '#fff2d5', orange = '#f78a39';
  const fur = gradient(85,214,'#ffa343','#f67826');
  path('M88 293 Q13 297 13 212 Q13 184 30 162 Q35 202 58 207 Q87 216 96 242Z',orange,brown,4);
  path('M15 223 Q10 195 30 167 Q35 201 60 211 L46 209 L50 224 L36 218 L30 231Z',cream);
  path('M76 304 Q67 224 114 198 L173 203 Q198 226 208 304Z',orange,brown,4);
  ellipse(149,287,43,57,cream);
  path('M174 227 Q211 231 221 200 Q231 187 243 202 Q256 226 205 260 L181 258Z',orange,brown,4);
  path('M97 240 Q93 269 59 281 L73 256 L53 255 Q80 241 83 219Z','#277f70',brown,4);
  path('M78 201 Q137 222 190 197 Q208 202 200 228 Q150 254 85 230 Q68 226 78 201Z','#45ac99',brown,4);
  path('M94 226 Q130 240 181 224',null,'#75d1ad',5);
  path('M53 144 Q22 91 45 36 Q52 18 66 25 Q97 34 120 69 Q141 65 161 69 Q185 29 213 22 Q225 20 229 38 Q245 89 219 141Z',fur,brown,4);
  path('M57 104 Q43 66 56 44 Q78 54 96 80Z','#9b4b30');
  path('M184 79 Q192 55 215 40 Q224 67 211 102Z','#9b4b30');
  path('M61 93 Q57 74 61 61 Q81 68 87 89Z','#fa9c74');
  path('M192 83 Q201 63 212 58 L210 100Z','#fa9c74');
  path('M42 151 Q48 89 106 72 L100 61 Q113 60 126 68 Q130 54 147 53 L143 65 Q202 63 230 133 L247 151 L236 155 L249 170 Q224 214 150 219 Q75 222 33 181 L23 166 L39 163 L27 151Z',fur,brown,4);
  path('M31 167 Q56 130 103 157 Q129 174 146 158 Q187 128 233 157 L245 170 Q219 208 154 216 Q80 222 31 167Z',cream);
  path('M71 139 Q84 115 101 137 M172 134 Q183 113 199 133',null,brown,6);
  ellipse(73,158,14,8,'#fd997a',.22);
  ellipse(204,153,13,8,'#fd997a',-.22);
  path('M127 147 Q142 142 153 147 Q157 154 140 161 Q127 157 127 147Z','#4c2a22');
  path('M122 170 Q143 178 163 166 Q162 192 145 193 Q128 194 122 170Z',brown,brown,3);
  path('M132 185 Q143 176 157 182 Q146 200 132 185Z','#ff8f84');
  path('M228 230 L275 80',null,brown,6);
  path('M248 166 L275 80',null,'#ffe9b9',3);
  ellipse(276,79,5,5,'#fece54',0,brown,2);
  ellipse(231,216,17,20,orange,.48,brown,4);
  path('M100 272 Q85 259 66 273 Q55 282 58 301 L113 301 Q120 286 100 272Z',orange,brown,4);
  path('M75 289 L74 300 M90 287 L89 301',null,brown,3);
  path('M256 38 L263 14 L283 19 L278 40',null,'#328874',5);
  ellipse(249,39,10,7,'#328874',-.3);
  ellipse(271,41,10,7,'#328874',-.3);
}

function drawBird() {
  const {path,ellipse,gradient} = brush(document.getElementById('bird'),220,210);
  const ink = '#304b57';
  path('M117 174 L117 202 L104 205 M149 167 L151 201 L138 205',null,'#885335',5);
  path('M174 131 Q202 115 211 119 Q218 126 201 139 Q233 146 185 156Z','#4698bd',ink,3);
  path('M80 90 Q90 64 113 62 Q93 49 107 45 Q123 44 131 62 Q145 40 153 47 Q160 52 144 66 Q176 70 184 114 Q189 137 198 148 Q178 183 132 185 Q70 186 67 137 Q64 113 80 90Z',gradient(75,174,'#89daed','#4ba7dc'),ink,3.5);
  path('M77 117 Q106 105 131 136 Q143 152 156 178 Q98 193 77 156 Q67 138 77 117Z','#fff9e4');
  path('M134 122 Q155 107 184 140 Q178 159 153 156 Q134 150 134 122Z','#448ec8',ink,3);
  path('M151 136 Q161 145 174 142 M145 144 Q154 151 166 150',null,'#79c8e6',3);
  path('M81 110 Q96 94 106 111',null,ink,5);
  path('M78 118 L49 125 L72 139 L84 129Z','#ffc343','#845723',3);
  ellipse(111,127,12,7,'#f79992',-.1);
  path('M36 76 Q31 51 29 31 L53 35 L58 66',null,'#e78936',6);
  ellipse(27,76,11,8,'#e78936',-.35);
  ellipse(49,67,11,8,'#e78936',-.35);
  path('M83 45 L88 12 Q99 29 106 23',null,'#4a9d87',5);
  ellipse(75,46,11,7,'#4a9d87',-.25);
}

function drawSong(canvas,id) {
  const {ctx,path,ellipse,gradient} = brush(canvas,100,100);
  const ink = '#774519';
  if (id === 'star') {
    path('M45 9 Q50 1 55 9 L67 32 L91 36 Q100 37 94 46 L76 64 L80 88 Q81 96 71 92 L50 81 L28 92 Q20 97 21 87 L24 64 L6 46 Q0 38 10 36 L34 32Z',gradient(13,94,'#ffe569','#ffc235'),'#dc8c1d',4);
    ellipse(36,52,3.6,5.7,ink);
    ellipse(64,52,3.6,5.7,ink);
    path('M44 60 Q50 68 56 60',null,ink,3.5);
    ellipse(27,61,6,4,'#ff9665');
    ellipse(73,61,6,4,'#ff9665');
  } else {
    ctx.font = '74px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const icons = {
      tiger:'🐯', lamb:'🐑', bridge:'🌉', joy:'🌞',
      golden:'🏆', soda:'🥤', apt:'🏠', done:'⚡', zoo:'🦊', snow:'❄️',
      friday:'🎉', dora:'🔔', totoro:'🌳', pokemon:'🧢', slam:'🏀'
    };
    ctx.fillText(icons[id],50,53,95);
  }
}

drawLandscape();
drawFox();
drawBird();
window.addEventListener('resize',drawLandscape);
