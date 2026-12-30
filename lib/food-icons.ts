/**
 * Ready-made pictures for dishes and goods, drawn as SVG and bundled with the app, so they work offline.
 * An item stores 'icon:<key>' in place of a photo's file name: keep published keys, or items lose their picture.
 */
export const ICON='icon:';
const P=(fill:string,d:string)=>`<path fill="${fill}" d="${d}"/>`;
const C=(fill:string,x:number,y:number,r:number)=>`<circle fill="${fill}" cx="${x}" cy="${y}" r="${r}"/>`;
const E=(fill:string,x:number,y:number,rx:number,ry:number,turn=0)=>`<ellipse fill="${fill}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${turn?` transform="rotate(${turn} ${x} ${y})"`:''}/>`;
const R=(fill:string,x:number,y:number,w:number,h:number,r=0)=>`<rect fill="${fill}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
/** Line without a fill. */
const L=(d:string,color='',w=2)=>`<path fill="none" d="${d}"${color?` stroke="${color}"`:''}${w!==2?` stroke-width="${w}"`:''}/>`;
/** Parts without an outline: shine, spots, fillings. */
const N=(...parts:string[])=>`<g stroke="none">${parts.join('')}</g>`;
const T=(move:string,...parts:string[])=>`<g transform="${move}">${parts.join('')}</g>`;

const steam=L('M24 17c-3-4 3-5 0-9M32 15c-3-4 3-5 0-9M40 17c-3-4 3-5 0-9','#9aa5a0');
const plate=(...food:string[])=>E('#fff',32,42,27,13)+N(E('#e3ebee',32,41,20,8))+food.join('');
/** Food is drawn behind the front wall of the bowl. */
const bowl=(color:string,soup:string,...food:string[])=>E('#fff',32,32,25,9)+N(E(soup,32,32,21,6.5))+food.join('')+P(color,'M7 32c0 15 9 25 25 25s25-10 25-25c-3 6-13 9-25 9S10 38 7 32z')+N(P('#ffffff66','M13 42c2 6 5 9 9 11-6-1-10-5-11-12z'));
const chopsticks=L('M38 28 56 7M43 29 60 11','#a5623a',3);
const can=(color:string,band:string)=>P('#dfe5e8','M19 13l4-5h18l4 5z')+R(color,18,13,28,40,3)+P('#dfe5e8','M18 52h28l-4 5H22z')+N(P(band,'M18 25h28v15H18z'),R('#ffffff77',22,15,4,36,2));
const glass=(liquid:string,...inside:string[])=>P('#f4fbfd','M16 10h32l-4 47H20z')+N(P(liquid,'M18.2 20h27.6L43 55.500H21z'))+inside.join('')+L('M16 10h32l-4 47H20z');
const ice=N(T('rotate(12 27 29)',R('#ffffffb0',22,24,10,10,2)),T('rotate(-14 37 36)',R('#ffffffa0',32,31,10,10,2)));
const straw=(color:string)=>L('M35 40 42 6h7',color,3.5);
const bottle=(color:string,cap:string,label:string)=>R(cap,27,5,10,8,2)+P(color,'M28 13h8v7c0 5 9 6 9 14v20c0 3-2 5-5 5H24c-3 0-5-2-5-5V34c0-8 9-9 9-14z')+N(R(label,19.500,36,25,14),R('#ffffff70',23,31,3,24,1.5));
const bag=(color:string,...mark:string[])=>P(color,'M14 10l4 3 4-3 5 3 5-3 5 3 5-3 4 3 4-3c-3 14-3 30 0 44l-4-3-4 3-5-3-5 3-5-3-5 3-4-3-4 3c3-14 3-30 0-44z')+mark.join('');
const leaf=(color:string,x:number,y:number,turn:number,size=1)=>T(`translate(${x} ${y}) rotate(${turn}) scale(${size})`,P(color,'M0 0C-9-6-9-19 0-26 9-19 9-6 0 0z'),L('M0 0v-17','#2f6b34',1.5));
const herbs=N(C('#4c9a3f',26,31,2),C('#6bb84f',38,33,2),C('#4c9a3f',32,29,1.700),C('#6bb84f',20,33,1.500));
const noodles=(color:string)=>L('M15 33c4-5 8 4 12-1s8 4 12 0 6 3 10 0M18 36c4-4 7 3 11 0s7 3 11 0 4 1 6-1',color,2.500);
const drop=(color:string,x:number,y:number,k=1)=>T(`translate(${x} ${y}) scale(${k})`,P(color,'M0-9C5-3 6 0 6 3a6 6 0 0 1-12 0c0-3 1-6 6-12z'));

type Entry=[key:string,name:string,words:string,art:string];
const meat:Entry[]=[
 ['beef','Thịt bò','bit tet steak trau be',P('#f8dcc6','M8 35C6 19 21 10 37 12s22 13 19 24-14 8-21 13S10 51 8 35z')+N(P('#cf4640','M13 34c-1-13 10-19 23-17s17 10 15 17-12 6-19 11-18 1-19-11z'))+C('#fff',26,30,5)+L('M37 23c4 1 7 4 7 8M33 38c3-3 6-3 9-4','#f3a59b',2.500)],
 ['pork','Thịt lợn','heo ba chi ba roi',P('#f7c5b5','M9 22c12-7 33-9 46-4v25c-14-4-33-3-46 4z')+N(P('#d9605a','M10 27c14-6 30-8 44-4v6c-15-4-30-2-44 4z'),P('#d9605a','M10 38c14-6 30-7 44-4v4c-15-3-30-2-44 4z'))+L('M9 22c12-7 33-9 46-4v25c-14-4-33-3-46 4z')],
 ['ribs','Sườn','suon heo nuong bbq',P('#b9512f','M9 21c14-7 32-7 46 0v23c-14 6-32 6-46 0z')+[15,26,38,49].map(x=>R('#fff3df',x-3,10,6,44,3)).join('')+L('M9 32c14 4 32 4 46 0','#8e3a20',3)],
 ['chicken-leg','Đùi gà','ga ran canh ga chien',T('rotate(45 32 32)',R('#fff4e4',28,38,8,17,3),C('#fff4e4',28,56,4.500),C('#fff4e4',36,56,4.500),P('#dd8a3c','M32 3c13 0 17 12 15 22-2 9-8 17-15 17s-13-8-15-17C15 15 19 3 32 3z'),N(P('#f3b566','M24 12c-4 5-4 11-2 16 1-7 3-11 7-17z')))],
 ['chicken','Gà nguyên con','ga luoc ga quay thit ga',plate(P('#e9a03f','M14 36c0-13 9-20 21-19 10 1 17 8 16 18-1 8-8 11-19 11s-18-3-18-10z'),P('#d9862c','M37 34c6-6 14-5 17-9 2-3 6 1 3 4-4 5-6 13-15 13-5 0-8-4-5-8z'),P('#d9862c','M18 34c5-4 11-3 12 1s-5 6-10 5z'),N(P('#f9cd80','M20 27c4-5 9-7 15-6-6 2-10 4-14 8z')))],
 ['duck','Vịt','vit quay vit luoc ngan ngong',P('#fff','M9 38c8 3 14 2 19-4-6-5-7-10-5-15 3-9 17-10 21-1 2 5 0 9-3 13 9 1 14 6 13 13-1 8-10 12-22 12S10 50 9 38z')+P('#f2a33a','M44 17c5 0 9 1 13 4-4 4-8 5-13 4z')+C('#3d2b24',37,18,1.500)+P('#e6eef0','M25 41c7-4 15-3 20 2-5 7-15 8-20-2z')],
 ['fish','Cá','ca ran ca kho ca nuong ca loc',P('#5fa8c9','M6 33c8-14 26-18 40-4l11-9c-2 8-2 16 0 25l-11-8C33 51 14 48 6 33z')+N(P('#cfe8f0','M9 36c9 8 23 9 34 0-10 14-26 13-34 0z'))+C('#fff',17,30,3.500)+N(C('#3d2b24',17,30,1.600))+L('M25 24c4 6 4 12 0 18M33 27c2 3 2 7 0 10')],
 ['shrimp','Tôm','tom hap tom nuong tep',P('#f58a5e','M47 13C27 8 10 19 11 35c1 13 14 20 26 16l-2-8c-7 2-14-1-14-8 0-9 10-14 24-12z')+P('#f9b48e','M36 43l15-1-5 7 6 6-15-4z')+L('M31 11l5 13M20 17l8 11M12 30l10 5M17 45l7-6')+C('#3d2b24',42,17,1.500)+L('M47 13c5-4 8-4 11-3M47 18c4 0 7 1 9 4','#d9603a')],
 ['crab','Cua, ghẹ','cua ghe hai san',L('M14 40 5 45M15 45l-7 8M50 40l9 5M49 45l7 8M20 27c-7-1-9-6-9-9M44 27c7-1 9-6 9-9','#c23b2a',4)+P('#e8553d','M11 20c-6-3-7-10-2-14 0 4 2 5 4 5s3-2 3-5c5 4 4 11-2 14zM53 20c6-3 7-10 2-14 0 4-2 5-4 5s-3-2-3-5c-5 4-4 11 2 14z')+E('#e8553d',32,40,20,14)+C('#fff',25,28,3.500)+C('#fff',39,28,3.500)+N(C('#3d2b24',25,28,1.500),C('#3d2b24',39,28,1.500))+L('M26 42c4 4 8 4 12 0')],
 ['squid','Mực','muc nuong muc hap bach tuoc',L('M24 38c-2 7-8 8-9 16M29 40c0 7-4 10-3 18M35 40c0 7 4 10 3 18M40 38c2 7 8 8 9 16','#c9719a',4)+P('#eba3c0','M32 4c12 9 13 24 9 36H23C19 28 20 13 32 4z')+P('#d987ab','M23 13 12 24l10 2zM41 13l11 11-10 2z')+C('#fff',27,33,3)+C('#fff',37,33,3)+N(C('#3d2b24',27,33,1.400),C('#3d2b24',37,33,1.400))],
 ['snail','Ốc','oc luoc oc xao',P('#efd3a6','M6 50c6-2 9-7 9-14l3-9m-3 9c3 8 8 10 14 10h24c4 0 5 5 1 5H10c-3 0-5-1-4-1z')+C('#c78443',35,31,17)+L('M35 31c0-5 7-4 7 1s-8 8-13 3-2-15 6-15 14 7 12 15','#7b4621',2.500)+L('M17 30l-4-7M21 29l0-8')],
 ['clam','Nghêu, sò','ngheu so hen ngao hau',P('#f3c9a5','M32 53C17 51 6 41 7 29 9 17 20 11 32 11s23 6 25 18c1 12-10 22-25 24z')+L('M32 52V12M31 52C24 41 20 28 20 15M33 52c7-11 11-24 11-37M29 52C18 44 11 35 9 25M35 52c11-8 18-17 20-27','#a8623d')+P('#e2a578','M25 50h14l-3 6h-8z')],
 ['egg','Trứng','trung ga trung vit op la',P('#fff','M9 33c-2-11 8-15 15-17s14-6 22 0 5 12 9 20-5 14-14 13-13 5-20 3-11-9-12-19z')+C('#f8b52c',31,33,10)+N(E('#ffe08a',28,29,3.500,2.500,-30))],
 ['sausage','Xúc xích','xuc xich lap xuong hotdog',T('rotate(-30 32 32)',R('#d0503a',8,16,48,14,7),R('#d0503a',8,35,48,14,7),L('M18 19l4 8M28 19l4 8M38 19l4 8M18 38l4 8M28 38l4 8M38 38l4 8','#8f2d1d',2.500))],
 ['gio-cha','Giò chả','gio lua cha lua cha que nem chua',P('#5d9a48','M8 25h31v24H8z')+E('#5d9a48',8,37,5,12)+L('M17 25v24M28 25v24','#e8d9a0',2.500)+E('#f7d9c4',39,37,6,12)+E('#f7d9c4',51,45,8,8)+N(C('#e0ae95',39,33,1.200),C('#e0ae95',40,41,1.200),C('#e0ae95',49,43,1.200),C('#e0ae95',53,47,1.200))],
];
const greens:Entry[]=[
 ['greens','Rau xanh','rau muong rau cai luoc rau song',leaf('#5fae4a',24,46,-28,1.300)+leaf('#5fae4a',40,46,28,1.300)+leaf('#7cc653',32,46,0,1.500)+P('#e9f3d2','M25 44h14l-3 15h-8z')+R('#d9534a',24,46,16,5,2)],
 ['cabbage','Bắp cải','bap cai su cai thao',C('#a5d46a',32,33,24)+P('#c5e68f','M32 56c-14-4-18-18-13-31 8 3 13 14 13 31zM32 56c14-4 18-18 13-31-8 3-13 14-13 31z')+P('#dff3b5','M32 56c-8-9-8-26 0-38 8 12 8 29 0 38z')+L('M32 54V28','#7fb04a')],
 ['tomato','Cà chua','ca chua',E('#e5483a',32,36,23,20)+N(E('#f58d7f',22,30,5,3,-35))+P('#4c9a3f','M32 22l-11-6 9-1 2-8 3 8 9 1z')],
 ['potato','Khoai tây','khoai tay khoai lang',P('#d8a561','M8 37c-1-13 12-22 26-22s23 9 22 20-12 17-26 17S9 47 8 37z')+N(E('#a87436',22,30,2.500,1.500),E('#a87436',37,26,2.500,1.500),E('#a87436',44,38,2.500,1.500),E('#a87436',27,42,2.500,1.500))],
 ['mushroom','Nấm','nam rom nam huong nam kim cham',P('#f8ead2','M24 34h16c-1 8 0 13 3 19-6 4-16 4-22 0 3-6 4-11 3-19z')+P('#c0693f','M6 35C7 19 18 9 32 9s25 10 26 26c-15 4-37 4-52 0z')+N(E('#f3d3b2',22,22,4,3),E('#f3d3b2',37,17,4,2.500),E('#f3d3b2',45,28,3.500,2.500))],
 ['onion','Hành tây','hanh tay cu hanh',P('#b5587f','M32 9c2 8 23 12 23 29 0 11-10 18-23 18S9 49 9 38C9 21 30 17 32 9z')+L('M32 12c-9 14-10 30-3 43M32 12c9 14 10 30 3 43M30 15C18 25 15 40 20 51M34 15c12 10 15 25 10 36','#f0b8cd')],
 ['scallion','Hành lá','hanh la ngo gai rau thom he',L('M29 43C27 30 19 20 13 8M32 43V6M35 43c2-13 10-23 16-35','#4f9d3d',5)+P('#f7faec','M27 40h10l2 13c-3 4-11 4-14 0z')+L('M28 56l-2 5M32 56v6M36 56l2 5','#b8a981')],
 ['garlic','Tỏi','toi gia vi',P('#fbf6ee','M32 6c1 11 22 15 22 33 0 11-10 17-22 17s-22-6-22-17C10 21 31 17 32 6z')+L('M32 17c-7 12-8 28-2 38M32 17c7 12 8 28 2 38','#b99fb0')],
 ['chili','Ớt','ot cay ot chuong sa te',P('#e03b2e','M42 17c9 2 10 9 5 18C40 48 24 56 8 54c12-4 19-12 23-24 2-8 5-14 11-13z')+N(P('#f58275','M41 23c-3 9-7 17-14 23 10-4 16-13 18-22z'))+P('#4c9a3f','M37 19c1-5 6-7 10-4s4 7 1 8c-4-3-7-4-11-4z')+L('M45 14c0-4 2-7 6-8','#4c9a3f',4)],
 ['corn','Ngô','bap ngo luoc ngo nuong',T('rotate(25 32 32)',P('#f8c933','M32 5c9 6 11 28 7 46H25C21 33 23 11 32 5z'),L('M32 7v42M26 14v34M38 14v34M24 20h16M23 28h18M23 36h18','#d69a16',1.500),P('#69ae48','M32 58c-13-3-18-14-17-28 9 5 14 15 17 28zM32 58c13-3 18-14 17-28-9 5-14 15-17 28z'))],
 ['tofu','Đậu phụ','dau phu dau hu tau hu',P('#fffaf0','M8 27 32 16l24 11-24 11z')+P('#f1e2c4','M8 27v14l24 12V38z')+P('#fbefd6','M56 27v14L32 53V38z')+N(E('#e0b978',24,26,4,1.500,-20),E('#e0b978',38,28,5,1.500,18))],
 ['peanut','Lạc','lac dau phong dau phung hat',T('rotate(35 32 32)',P('#d9a35b','M32 5c10 0 13 8 11 15-1 4-1 6 1 11 4 12-2 27-12 27S16 43 20 31c2-5 2-7 1-11C19 13 22 5 32 5z'),L('M27 12v8M35 11v9M25 37v10M32 34v16M39 37v10M32 23v3','#9a6a2c'))],
 ['carrot','Cà rốt','ca rot cu cai',leaf('#5fae4a',42,20,10,.7)+leaf('#5fae4a',44,21,50,.7)+leaf('#7cc653',43,20,85,.7)+P('#f08a34','M35 18c7-3 14 4 11 11C40 42 25 53 9 56c3-16 13-32 26-38z')+L('M29 27l6 5M23 36l6 5M34 42l-4-4','#b85d17')],
 ['cucumber','Dưa chuột','dua chuot dua leo dua chua',T('rotate(-35 32 32)',R('#4f9d46',4,22,46,18,9),L('M12 28h7M24 34h8M34 27h7','#b9e09a'))+C('#4f9d46',46,45,12)+N(C('#d9f0b8',46,45,9),...[0,60,120,180,240,300].map(a=>T(`rotate(${a} 46 45)`,E('#8cbf5e',46,40,1.200,2.200))))],
 ['eggplant','Cà tím','ca tim ca phao',P('#7a3f91','M37 17c10 0 14 9 10 19C42 49 28 58 17 54S7 39 15 32s13-14 22-15z')+N(P('#b07cc4','M18 38c-5 4-5 9-3 12 1-5 3-8 8-12z'))+P('#5fae4a','M33 20c0-6 5-10 9-9l6-6 3 3-5 7c3 4 2 9-1 11-3-4-7-6-12-6z')],
 ['pumpkin','Bí đỏ','bi do bi ngo bi xanh',E('#ec8a2f',17,38,11,17)+E('#ec8a2f',47,38,11,17)+E('#f39d45',25,38,11,19)+E('#f39d45',39,38,11,19)+E('#f8b05e',32,38,9,20)+P('#5d8c3d','M29 20c0-6-1-9-4-12h8c3 3 3 7 3 12z')],
 ['lime','Chanh','chanh tuoi quat tac me',C('#6cb23f',32,32,24)+N(C('#eaf6c4',32,32,20),...[0,60,120,180,240,300].map(a=>T(`rotate(${a} 32 32)`,P('#a6d451','M32 29l-7-13c4-3 10-3 14 0z'))))],
 ['ginger','Gừng, sả','gung sa rieng nghe',P('#ddb36c','M9 39c-4-8 4-13 10-10 1-9 10-14 15-8 4 4 2 8 0 10 5-3 9-8 15-6 8 3 7 13 0 15 3 6-2 13-9 11-4 0-6-4-8-7-6 6-18 5-23-5z')+L('M19 29c2 1 3 3 3 5M34 31c-2 1-3 3-3 5M49 40c-3 0-5 0-7-2M15 40l4-2M26 25l4 2','#a3762f')],
];
const dishes:Entry[]=[
 ['rice','Đĩa cơm','com trang com suon com tam com rang',plate(P('#fff','M13 39c0-11 8-18 19-18s18 7 18 18c-7 5-30 5-37 0z'),N(...[[22,31],[29,26],[36,30],[27,35],[42,34],[34,37]].map(([x,y])=>E('#d5dadb',x,y,2,1,30))),E('#e08a3c',46,39,8,5,-15),leaf('#6bb84f',18,43,-60,.500))],
 ['fried-rice','Cơm rang','com rang com chien duong chau',plate(P('#f3cd63','M13 39c0-11 8-18 19-18s18 7 18 18c-7 5-30 5-37 0z'),N(C('#e5533f',24,30,2.200),C('#4c9a3f',32,25,2.200),C('#e5533f',39,33,2.200),C('#4c9a3f',28,36,2.200),C('#fff2b8',35,29,2),C('#4c9a3f',43,29,2),C('#fff2b8',20,35,2)))],
 ['pho','Phở','pho bo pho ga banh da',chopsticks+bowl('#3f7fb0','#f0c987',noodles('#fffdf4'),N(E('#b5645a',24,29,6,2.500,-10),E('#b5645a',37,31,6,2.500,12)),herbs)],
 ['bun','Bún','bun bo bun rieu bun cha bun ca hu tieu',chopsticks+bowl('#c94f3d','#ef9a55',noodles('#fff'),N(C('#e5483a',23,30,3.500),C('#e5483a',40,32,3)),herbs)],
 ['noodles','Mì xào','mi xao mien banh da lon',plate(P('#eebc4b','M12 39c1-12 10-17 20-17s19 5 20 17c-8 5-32 5-40 0z'),L('M17 36c4-7 9 3 14-4s9 3 15 1M21 30c4-4 7 2 11-2s6 1 10 1M20 40c5-3 9 1 13-1s7 0 10-1','#b97d18'),N(C('#e5533f',26,27,2.500),C('#4c9a3f',38,35,2.500),C('#4c9a3f',22,33,2)))],
 ['hotpot','Nồi lẩu','lau thai lau ga lau hai san',steam+P('#c7d0d3','M5 30h7v7H8c-2 0-3-1-3-3zM59 30h-7v7h4c2 0 3-1 3-3z')+E('#c7d0d3',32,29,23,8)+N(E('#e2552f',32,29,19,5.500),C('#fff0d8',24,28,3),C('#5fae4a',33,30,3),C('#f7b592',41,28,3))+P('#dfe5e8','M9 29c0 13 6 20 23 20s23-7 23-20c-2 5-10 8-23 8S11 34 9 29z')+P('#f39a2b','M22 58c-3-5 3-6 3-9 4 2 4 4 7 0 3 4 4 2 7 0 0 3 6 4 3 9z')],
 ['grill','Đồ nướng','nuong bbq than hoa vi nuong',steam+R('#4b4f55',7,27,50,7,3)+P('#5d636b','M11 34h42c-2 10-9 15-21 15s-19-5-21-15z')+L('M22 48l-6 12M42 48l6 12')+E('#b9512f',20,24,8,4)+E('#d9853b',35,24,6,4)+E('#5fae4a',47,24,4,3.500)+N(C('#f5762a',24,40,3),C('#fbb13c',33,42,3),C('#f5762a',41,39,3))],
 ['skewer','Xiên nướng','xien que thit xien nem lui sate',T('rotate(45 32 32)',L('M22 2v60M42 2v60','#c08a4a',3),...[22,42].map((x,i)=>R('#a94a2a',x-7,9+i*4,14,10,4)+R(i?'#f0b33c':'#69ae48',x-6,20+i*4,12,6,2)+R('#c4602f',x-7,27+i*4,14,10,4)+R('#a94a2a',x-7,38+i*4,14,10,4)))],
 ['stir-fry','Đĩa xào','xao rau xao bo xao long xao',steam+plate(P('#6bb84f','M12 40c0-10 8-10 10-15 6 4 9 1 14-1 3 4 9 4 11 8 4 3 5 5 5 8-8 5-32 5-40 0z'),E('#a94a2a',23,34,7,4,-20),E('#a94a2a',40,34,7,4,20),E('#f08a34',32,38,5,3),E('#f7dfa8',32,29,5,3))],
 ['soup','Canh, súp','canh sup canh chua canh rau rieu',steam+bowl('#e8b04a','#bcd977',N(E('#5fae4a',22,31,5,2.500,-15),E('#e5483a',35,30,4,2.500),E('#5fae4a',44,32,4,2,15),E('#fff6d6',28,34,4,2)))],
 ['porridge','Cháo','chao long chao ga chao suon',steam+bowl('#f4f0e6','#fbf4df',N(E('#dd8a3c',26,31,5,2.500),E('#dd8a3c',37,33,5,2.500)),herbs)],
 ['bread','Bánh mì','banh mi pate kep',T('rotate(-25 32 32)',P('#c9883f','M5 37c0 11 6 13 27 13s27-2 27-13z'),P('#6bb84f','M4 37c4-5 8 1 12-3s8 3 13 0 9 3 14 0 9 3 17 3l-3 4H7z'),R('#e5685a',10,34,44,4,2),P('#e2a552','M5 34c0-13 8-18 27-18s27 5 27 18z'),L('M19 20l5 8M30 18l5 8M41 19l5 8','#fbe3b0',3))],
 ['nem','Nem rán','nem ran cha gio cha ram',plate(...[0,1,2].map(i=>T(`translate(0 ${i*2}) rotate(-22 ${20+i*12} 35)`,R('#d98b34',14+i*12,20,12,28,6),N(R('#f2bd6d',17+i*12,24,3,17,1.5)))))],
 ['goi-cuon','Gỏi cuốn','goi cuon nem cuon phở cuon banh cuon',plate(...[0,1].map(i=>T(`translate(${i*18-9} ${i*3}) rotate(-20 32 34)`,R('#f1f6ec',22,20,18,27,8),N(R('#8ccc6c',26,24,4,19,2),R('#f58a5e',31,25,5,16,2.500)),L('M22 28h18M22 39h18','#c3d3bd',1.500))))],
 ['salad','Nộm, gỏi','nom goi salad dua gop',bowl('#a5623a','#8ccc6c',C('#6bb84f',19,27,7),C('#8ccc6c',31,23,8),C('#6bb84f',44,27,7),C('#e5483a',25,29,4),C('#e5483a',40,30,4),E('#f08a34',33,31,6,2,20))],
 ['fries','Khoai chiên','khoai tay chien do an vat ngo chien',[17,23,29,35,41].map((x,i)=>T(`rotate(${(i-2)*5} ${x+3} 40)`,R('#f9cb45',x,[14,8,11,7,15][i],6.5,34,1.5))).join('')+P('#e0463a','M12 30c12 6 28 6 40 0l-5 28H17z')+N(C('#fff',32,46,6))],
 ['xoi','Xôi','xoi gac xoi ga xoi thit nep',P('#5d9a48','M4 45c10-9 46-9 56 0-10 12-46 12-56 0z')+P('#f6d35e','M13 43c0-14 8-23 19-23s19 9 19 23c-8 6-30 6-38 0z')+N(...[[22,34],[30,28],[38,33],[27,40],[36,41],[44,39]].map(([x,y])=>E('#d9a521',x,y,2.200,1.200,35)))+P('#b5562f','M25 24c4-5 11-5 14 0-3 5-11 5-14 0z')],
 ['banh-bao','Bánh bao','banh bao ha cao bao tu dimsum',steam+P('#fff','M8 47c0-16 10-26 24-26s24 10 24 26c0 6-48 6-48 0z')+L('M32 22c-1 5-5 8-9 10M32 22c1 5 5 8 9 10M32 22v12','#c4b9ad')+P('#c89454','M7 50h50l-4 8H11z')],
];
const drinks:Entry[]=[
 ['beer-can','Bia lon','bia ha noi heineken tiger sai gon',can('#2f8a4e','#f6e7b4')+N(R('#f7b52e',26,28,10,10,1.500),P('#fff','M25 29c-1-4 4-5 6-3 3-2 7 0 6 3z'))+L('M36 30c4 0 4 5 0 5','#f7b52e')],
 ['beer','Cốc bia','bia hoi bia tuoi coc bia',L('M45 27h6c5 0 6 3 6 7v5c0 5-2 8-7 8h-5','',4)+R('#f7b52e',13,20,32,38,4)+L('M22 32v18M29 32v18M36 32v18','#fde0a0',3)+P('#fff','M11 25c-5-5-1-12 5-11 2-7 12-9 16-4 6-4 13 0 12 5 5 2 5 9 0 11-3 2-6-1-8 1-3 4-7 3-8 0-4 3-14 2-17-2z')],
 ['soda','Nước ngọt lon','coca pepsi 7up fanta nuoc ngot co ga',can('#d8322b','#b81f1a')+L('M20 35c7-6 13 4 24-3','#fff',3)],
 ['soda-bottle','Nước ngọt chai','coca pepsi chai nuoc ngot',bottle('#7a3b26','#d8322b','#d8322b')+L('M21 44c7-5 13 3 22-2','#fff')],
 ['energy','Nước tăng lực','bo huc redbull sting tang luc',can('#f2b620','#2a4fa3')+N(P('#ffe25a','M35 25l-9 9h5l-3 7 9-9h-5z'))],
 ['iced-tea','Trà đá','tra da nhan tran nuoc voi',glass('#dba04b',ice)],
 ['lemon-tea','Trà chanh','tra chanh tra dao tra quat',glass('#eec155',ice)+straw('#4c9a3f')+C('#9ccb3f',17,16,9)+N(C('#eaf6c4',17,16,6.5))+L('M17 10v12M11 16h12','#9ccb3f',1.500)],
 ['hot-tea','Trà nóng','tra nong che xanh am tra',steam+L('M46 32h5c6 0 6 11-1 11h-5','',4)+P('#fff','M12 26h35c0 16-5 25-17 25S12 42 12 26z')+N(E('#a9c052',29.500,28,14,3))+E('#dfe8ea',30,54,22,4)],
 ['coffee','Cà phê','ca phe den ca phe nong nau',steam+L('M46 32h5c6 0 6 11-1 11h-5','',4)+P('#d9705a','M12 26h35c0 16-5 25-17 25S12 42 12 26z')+N(E('#5a3423',29.500,28,14.500,3))+E('#f0d9cf',30,54,22,4)],
 ['iced-coffee','Cà phê sữa đá','ca phe sua da bac xiu nau da',glass('#a9693f',N(P('#4b2a1b','M18.200 20h27.600l-1.400 15c-8 4-17-4-25 0z')),ice)+straw('#d8322b')],
 ['water','Nước suối','nuoc suoi nuoc loc lavie aquafina khoang',bottle('#bfe4f5','#2d7fc1','#2d7fc1')+N(P('#fff','M24 45c4-6 7 2 16-4v3c-8 5-12-2-16 4z'))],
 ['smoothie','Sinh tố','sinh to bo xoai dau da xay',glass('#f28fa5')+P('#fff','M14 17c0-9 8-12 18-12s18 3 18 12z')+straw('#8a56b0')+N(C('#e5483a',26,34,3),C('#f9c0cc',37,42,3),C('#f9c0cc',28,47,2.500))],
 ['juice','Nước ép','nuoc ep cam vat nuoc cam nuoc mia',glass('#f8a52f',ice)+straw('#4c9a3f')+C('#f39323',16,15,10)+N(C('#ffd58a',16,15,7))+L('M16 8v14M10 12l12 7M22 12l-12 7','#f39323',1.500)],
 ['bubble-tea','Trà sữa','tra sua tran chau',P('#f4fbfd','M15 16h34l-5 42H20z')+N(P('#d9ab7d','M16.500 22h31l-4 34.500h-23z'),...[[24,52],[31,53],[38,52],[27,46],[35,46],[41,46]].map(([x,y])=>C('#4a2a20',x,y,3)))+L('M15 16h34l-5 42H20z')+R('#fff',12,11,40,6,3)+L('M34 40 39 3','#e2608a',4.500)],
 ['milk','Sữa','sua tuoi sua dac sua chua uong',P('#fff','M16 24 23 11h18l7 13v34H16z')+N(P('#3f8fd0','M17 36h30v13H17z'))+R('#3f8fd0',23,6,18,6,1)+L('M16 24h32M23 11l5 13')+N(drop('#fff',32,43,.65))],
 ['wine','Rượu','ruou nep ruou vang vodka',bottle('#44663d','#b23a48','#f6ecd2')+N(C('#b23a48',32,43,4))],
 ['coconut','Dừa tươi','dua xiem nuoc dua',C('#69ae48',31,37,21)+E('#f8f4ea',31,22,13,6)+N(E('#dcefee',31,22,9,3.500))+L('M33 23 40 4h8','#e0463a',3.500)],
 ['yogurt','Sữa chua','sua chua kem yaourt caramen',P('#fff','M15 25h34l-5 32H20z')+N(P('#ef7fa0','M17 34h30l-2 13H19z'))+E('#f3f7f8',32,24,19,6)+N(C('#8a56b0',26,23,2.500),C('#e5483a',34,25,2.500),C('#8a56b0',40,23,2))],
 ['che','Chè, tráng miệng','che dau thach rau cau trang mieng',P('#f4fbfd','M14 14h36c0 16-6 26-15 27v10h9v6H20v-6h9V41c-9-1-15-11-15-27z')+N(P('#8a4b3b','M20 32h24c-3 5-7 8-12 8s-9-3-12-8z'),P('#f3cf5b','M17 24h30l-3 8H20z'),P('#8ccc6c','M16 18h32l-1 6H17z'))+P('#fff','M19 15c0-8 26-8 26 0z')],
 ['ice-cream','Kem','kem oc que kem ly',P('#e2a552','M20 32h24L32 60z')+L('M26 34l9 17M38 34l-9 17','#b0752b',1.500)+C('#f7b3c4',23,27,9)+C('#fff1cf',41,27,9)+C('#9b6242',32,17,10)+C('#e0463a',32,7,3)],
 ['watermelon','Dưa hấu','dua hau hoa qua trai cay',P('#4c9a3f','M4 26h56c0 17-12 29-28 29S4 43 4 26z')+N(P('#eaf6c4','M8 27h48c-1 14-11 24-24 24S9 41 8 27z'),P('#ec4f4b','M12 27h40c-1 12-9 20-20 20s-19-8-20-20z'),...[[21,33],[32,32],[43,33],[27,40],[37,40]].map(([x,y])=>E('#3d2b24',x,y,1.300,2.200)))+L('M4 26h56')],
 ['fruit','Hoa quả','hoa qua trai cay dia trai cay tao cam nho',C('#f39323',18,40,13)+C('#8a56b0',45,30,5.500)+C('#8a56b0',53,36,5.500)+C('#8a56b0',46,40,5.500)+C('#8a56b0',54,46,5.500)+C('#8a56b0',47,51,5.500)+P('#e0463a','M33 27c7-5 14 1 13 11S38 55 33 53c-5 2-12-5-13-15s6-16 13-11z')+L('M33 27c0-5 1-8 4-11')+leaf('#6bb84f',35,22,-55,.550)],
 ['banana','Chuối','chuoi chuoi ngot',P('#f8d13f','M14 9c2-2 6-2 7 1 2 17 12 28 33 29 3 2 3 6 0 8C31 56 9 40 14 9z')+L('M19 14c1 17 13 30 34 30','#c99a1a')+P('#6b4a24','M14 9l1-5h5l1 6zM53 39l5 1v5l-4 2z')],
];
const goods:Entry[]=[
 ['candy','Bánh kẹo','keo mut keo cao su banh keo',P('#f7a8bd','M19 25 5 17c2 6 1 9-1 13 4 3 5 6 4 12l13-6zM45 39l14 8c-2-6-1-9 1-13-4-3-5-6-4-12l-13 6z')+C('#ec5f86',32,32,15)+L('M24 20c10 5 13 14 12 26M34 17c8 6 11 13 11 21','#fff',3)],
 ['snack','Bim bim','bim bim snack khoai tay chien goi oishi',bag('#f2b620',N(P('#d8322b','M18 20h28l-1 10H17z')),E('#f9dd8b',27,43,8,5,-20),E('#f9dd8b',38,44,8,5,20))],
 ['biscuit','Bánh quy','banh quy cosy bong lan',C('#dca35c',26,28,18)+C('#e8b872',40,41,17)+N(...[[35,34],[45,36],[40,43],[33,46],[47,47],[41,52],[18,22],[27,18],[17,32]].map(([x,y])=>C('#6b3b22',x,y,2.300)))],
 ['chocolate','Sô cô la','so co la socola',T('rotate(15 32 32)',R('#6e3d26',15,5,34,40,2),L('M26 5v30M38 5v30M15 16h34M15 27h34','#a2674a'),P('#d8322b','M13 31l6 3 6-3 7 3 7-3 6 3 6-3v27H13z'),N(R('#ffe9b8',19,42,26,8,2)))],
 ['instant-noodles','Mì gói, mì tôm','goi mi hao hao an lien',bag('#e0463a',N(R('#fff2c9',18,17,28,9,3)),L('M20 36c4-5 8 4 12 0s8 4 12 0M20 42c4-5 8 4 12 0s8 4 12 0','#ffd766',3))],
 ['cigarettes','Thuốc lá','thuoc la bao thuoc vinataba thang long',[22,29,36].map((x,i)=>R('#fff',x,[8,5,9][i],6,22,1)+N(R('#e2a552',x+1,[9,6,10][i],4,7))).join('')+R('#fff',15,22,34,37,2)+N(R('#3f8fd0',16,30,32,12),R('#e8c766',16,42,32,3))+C('#fff',32,36,3.500)],
 ['lighter','Bật lửa','bat lua hop quet',P('#f39a2b','M32 3c7 8 7 12 0 16-7-4-7-8 0-16z')+R('#c7d0d3',22,19,17,11,2)+R('#6b7379',37,19,7,7,2)+R('#3f8fd0',20,29,24,30,4)+N(R('#ffffff77',24,33,4,22,2))],
 ['tissue','Khăn giấy','khan giay giay an giay ve sinh',P('#fff','M20 27c2-8-3-13 4-20 5 4 9-1 15 1 6 3 2 10 5 19z')+P('#6fb7dc','M8 27h48v28H8z')+N(P('#a9d8ee','M8.500 28h47v8h-47z'),C('#fff',32,46,5))+E('#4b93b9',32,28,15,3)],
 ['toilet-roll','Giấy cuộn','giay ve sinh giay cuon',P('#fff','M21 12h23c6 0 11 9 11 20s-5 20-11 20H21z')+E('#f3f6f7',21,32,11,20)+E('#c9a77c',21,32,4,7)+P('#fff','M32 34v24l6-3 6 3V52')],
 ['wet-wipes','Khăn ướt','khan uot khan lanh',R('#8fd0c4',7,19,50,32,7)+R('#fff',19,25,26,15,4)+P('#e6f5f2','M24 36c2-9 5-14 9-14s6 6 8 14z')+N(drop('#fff',50,43,.5),drop('#fff',14,43,.5))],
 ['fish-sauce','Nước mắm','nuoc mam nuoc tuong xi dau gia vi chai',bottle('#9a4a1f','#d8322b','#f8d667')+N(P('#d8322b','M23 43c5-5 11-5 14 0l4-3v6l-4-3c-3 5-9 5-14 0z'))],
 ['chili-sauce','Tương ớt','tuong ot tuong ca chinsu sot',P('#4c9a3f','M29 13l2-10h2l2 10z')+R('#4c9a3f',24,12,16,8,2)+P('#e0463a','M21 20h22c4 4 4 9 3 14l1 20c0 3-2 5-5 5H22c-3 0-5-2-5-5l1-20c-1-5-1-10 3-14z')+N(R('#fff',19,33,26,15,2),P('#e0463a','M38 36c3 5-6 10-14 9 5-2 7-5 9-8 1-2 3-3 5-1z'))],
 ['oil','Dầu ăn','dau an mo tuong an neptune',R('#e0463a',27,4,10,8,2)+P('#f8c933','M25 12h14l7 13v29c0 3-2 5-5 5H23c-3 0-5-2-5-5V25z')+N(R('#fff',18.500,32,27,16),drop('#f3a81f',32,42,.8),R('#ffffff80',22,24,3,30,1.500))],
 ['salt','Muối, đường','muoi duong bot ngot mi chinh hat nem gia vi',bag('#eef4f6',N(R('#3f8fd0',17,18,30,10,2)),P('#fff','M19 47c3-9 8-13 13-13s10 4 13 13z'),N(C('#b7c6cc',28,43,1.200),C('#b7c6cc',35,41,1.200),C('#b7c6cc',33,45,1.200)))],
 ['pepper','Tiêu, gia vị lọ','hat tieu bot canh lo gia vi ngu vi huong',R('#4b4f55',21,6,22,12,4)+N(C('#fff',27,11,1.200),C('#fff',32,11,1.200),C('#fff',37,11,1.200))+P('#f4fbfd','M20 18h24l4 36c0 3-2 5-5 5H21c-3 0-5-2-5-5z')+N(P('#6d4a34','M18.500 34h27l2 20c0 2-2 4-4 4h-23c-2 0-4-2-4-4z'),R('#fff',23,38,18,12,2))],
 ['rice-bag','Gạo','gao bao gao nep dau xanh',P('#efe0bd','M17 15c-9 14-11 28-6 41 12 4 30 4 42 0 5-13 3-27-6-41z')+P('#e2cc9b','M17 15c-3-4-3-7-1-10 9 3 23 3 32 0 2 3 2 6-1 10-9 3-21 3-30 0z')+L('M17 15c9 3 21 3 30 0','#c0463a',3)+N(...[[26,36],[33,32],[38,38],[29,43],[36,46]].map(([x,y])=>E('#fff',x,y,2.200,4,30)))],
 ['soap','Xà phòng','xa phong bot giat nuoc rua bat dau goi',L('M32 16V8h11','',4)+R('#fff',25,14,14,8,2)+P('#7cc7a5','M22 22h20c5 3 7 7 7 12v20c0 3-2 5-5 5H20c-3 0-5-2-5-5V34c0-5 2-9 7-12z')+N(C('#ffffffcc',27,42,6),C('#ffffffcc',37,37,4),C('#ffffffcc',37,48,4.500))],
 ['bag','Túi, hàng khác','tui nilon do dung khac tap hoa',L('M22 24v-7c0-13 20-13 20 0v7','',3)+P('#e08a4c','M12 21h40l4 37H8z')+N(P('#ffffff55','M15 25h5l-3 30h-5z'))+C('#3d2b24',22,27,1.500)+C('#3d2b24',42,27,1.500)],
];
export const ICON_GROUPS=[{name:'Thịt & Hải sản',tint:'#fdeee8',icons:meat},{name:'Rau củ & Gia vị',tint:'#edf6e4',icons:greens},{name:'Món chế biến',tint:'#fdf3dc',icons:dishes},{name:'Đồ uống & Tráng miệng',tint:'#e6f3f7',icons:drinks},{name:'Tạp hóa & Khác',tint:'#f1edf8',icons:goods}]
 .map(({name,tint,icons})=>({name,icons:icons.map(([key,label,words,art])=>({key,name:label,words,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="${tint}" d="M0 0h64v64H0z"/><g transform="translate(3.200 3.200) scale(.9)" stroke="#3d2b24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${art}</g></svg>`}))}));
const all=new Map(ICON_GROUPS.flatMap(g=>g.icons).map(i=>[i.key,i])),urls=new Map<string,string>();
export const isIcon=(name?:string|null)=>!!name&&name.startsWith(ICON)&&all.has(name.slice(ICON.length));
/** Address for an <img>; '' for a key this version does not have. */
export function iconUrl(name:string){let url=urls.get(name);if(url===undefined){const icon=all.get(name.slice(ICON.length));url=icon?'data:image/svg+xml,'+encodeURIComponent(icon.svg):'';urls.set(name,url)}return url}
const plain=(s:string)=>s.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
/** Whole words come first, so that "ca" offers fish before coffee. Accents typed by the user must match those of the name. */
export function findIcons(text:string){
 const typed=text.trim().toLocaleLowerCase('vi').normalize('NFC'),want=plain(typed);if(!want)return [];
 const score=(i:{name:string;words:string})=>{const name=i.name.toLocaleLowerCase('vi').normalize('NFC'),names=name.split(/[\s,]+/);if(typed!==want){if(names.includes(typed)||name.startsWith(typed))return 5;if(name.includes(typed))return 4}
  const flat=plain(name),words=plain(i.words);if(typed===want||!name.includes(typed)){if(flat.split(/[\s,]+/).includes(want)||flat.startsWith(want))return 3;if((' '+words+' ').includes(' '+want+' '))return 2;if(typed===want&&(' '+flat+' '+words).includes(' '+want))return 1}return 0};
 return [...all.values()].map((i,n)=>({i,n,s:score(i)})).filter(x=>x.s).sort((a,b)=>b.s-a.s||a.n-b.n).map(x=>x.i);
}
