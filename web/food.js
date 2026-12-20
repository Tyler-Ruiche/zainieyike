// Title, imprint, English, seal, initial gesture, filling colour. Response profiles are in materials.js.
const items=[
['流心咸鸭蛋','咸鸭蛋','SALTED EGG','流心','捏裂青壳，挤出咸蛋黄','ff7513'],
['海盐薄巧','海盐薄巧','SEA SALT','薄脆','按住拖动，或用双指捏','ffeacf'],
['黄油菠萝包','菠萝包','BUTTER BUN','酥皮','轻轻压扁面包，揉开酥皮','ffc851'],
['爆浆荷包蛋','荷包蛋','FRIED EGG','爆浆','按住蛋黄，慢慢推开','ff9b04'],
['开心果甜甜圈','开心果圈','PISTACHIO','脆皮','沿着巧克力圈捏碎','bacc72'],
['蜜糖奶油酥','奶油酥','CREAM PUFF','奶香','按开层层酥皮','ffdc8a'],
['牛乳棒','牛乳棒','MILK BAR','奶香','一根一根压开','fff6df'],
['纯牛奶砖','纯牛奶','PURE MILK','软糯','用两指拉出奶丝','fffcf1'],
['红豆年糕','红豆年糕','RED BEAN','软糯','慢慢拉开年糕','ce797e'],
['椰奶小方','椰奶小方','COCONUT','椰香','一块一块揉开','fff8e2'],
['牛奶蜜橙','牛奶蜜橙','ORANGE MILK','鲜甜','揉出橙子果肉','ffc36c'],
['白玉团子','白玉团子','MOCHI','糯米','把团子揉到一起','eed8b4'],
['爆汁蜜橘','蜜橘','MANDARIN','爆汁','捏破橘皮，挤出橙汁','ff8a02'],
['青苹果片','青苹果片','GREEN APPLE','清甜','从果核向外揉开','b3d865'],
['爆浆烤红薯','烤红薯','SWEET POTATO','糖心','扒开焦皮，挤出糖蜜','ed8316'],
['芒果糯米饭','芒果糯米饭','MANGO RICE','香糯','把芒果揉进糯米饭','ffb708'],
['黄桃罐头','黄桃','PEACH','糖水','双指推开两瓣黄桃','ffb53a'],
['糖炒栗子','糖炒栗子','CHESTNUT','香甜','一颗一颗挤出栗仁','eab864'],
['焦糖珍珠奶茶','珍珠奶茶','MILK TEA','焦糖','把珍珠一颗颗按碎','c28354'],
['桂花酒酿','桂花酒酿','OSMANTHUS','微醺','压开圆子，揉出桂花香','fbc46e'],
['玉米浓汤','玉米浓汤','CORN SOUP','香浓','捏破玉米粒','ffd143'],
['香辣藕片','香辣藕片','LOTUS ROOT','香辣','沿着藕孔压碎','d2440d'],
['草莓猫爪','草莓猫爪','BERRY PAW','软糯','按按粉色肉垫','ff88a0'],
['薄荷生巧','薄荷生巧','MINT CHOCO','薄荷','压开可可，拌入薄荷','61cbb1'],
['爆浆大闸蟹','大闸蟹','GOLDEN ROE','满黄','按住蟹盖','f58628'],
['碳酸雪花','碳酸雪花','SNOW FIZZ','冰爽','按住中间的冰壳','8ddff7'],
['千层蝴蝶酥','蝴蝶酥','PALMIER','千层','两边的酥皮，分开捏','edb165'],
['爆珠奶茶杯','奶茶杯','BOBA TEA','爆珠','一颗一颗，按到爆开','b77449'],
['爆浆蓝莓','蓝莓','BLUEBERRY','爆浆','捏破蓝莓皮','994eae'],
['桂花脆圆盏','桂花脆圆','OSMANTHUS','酥脆','先按中间那颗','f8a142'],
['珍珠扇贝','珍珠扇贝','SCALLOP','珍珠','按住贝壳里的珍珠','eb6893'],
['蜜汁水蜜桃','水蜜桃','WHITE PEACH','蜜汁','挤出蜜桃果浆','f77288'],
['美乃滋炸鸡腿','炸鸡腿','FRIED CHICKEN','爆浆','猜猜哪款最脆？','f4cc4d'],
['冰糖葫芦','冰糖葫芦','TANGHULU','糖衣','从下面这颗开始','d62934'],
['冰镇西瓜','西瓜','WATERMELON','冰壳','先敲掉一小块冰','ec404a'],
['莲花酥','莲花酥','LOTUS PASTRY','纯脆','拆袋，听花瓣裂开','d493a6'],
['鲑鱼籽寿司','鲑鱼籽','IKURA SUSHI','爆珠','鱼籽能一颗颗捏爆','f56b1c'],
['玉米排骨','玉米排骨','CORN & RIB','脆皮','捏一排玉米粒','ebb436'],
['芋泥冰三明治','芋泥三明治','TARO WAFFLE','拉丝','捏住两头，拉开芋泥','a984d9'],
['弹珠汽水','弹珠汽水','RAMUNE','碳酸','按压弹珠，听气泡响','7fd8f5'],
['猫耳相机','猫耳相机','CAT CAMERA','纯脆','按一下镜头','b8a4eb'],
['果冻水母','果冻水母','GLOW JELLY','夜光','把这团光拉开','7af3f7']
];
const wave2Tags = { 24:'爆浆', 25:'碳酸', 26:'纯脆', 27:'爆珠', 28:'爆浆', 29:'脆皮', 30:'纯脆', 31:'爆浆', 32:'爆浆', 33:'糖衣', 34:'冰壳', 35:'纯脆', 36:'爆珠', 37:'脆皮', 38:'拉丝', 39:'碳酸', 40:'纯脆', 41:'夜光' };
const noPouch = new Set([26, 32, 33, 36, 38, 40, 41]);
const unbaggable = new Set([35]);
const darkItems = new Set([41]);
const wave2Order = [32,33,34,35,36,37,38,39,40,41, 24,25,26,27,28,29,30,31];
const tanghuluBerries = [
 [158,120],[158,214],[158,308],
 [274,120],[274,214],[274,308]
];
const melonIceCubes = [
 [94,296,26,23,-.34],[138,342,24,21,.22],[196,364,22,19,-.15],
 [264,356,25,21,.36],[326,318,27,23,-.26],[344,264,22,20,.42]
];
const ikuraPearls = (()=>{
 let pts=[[216,214]];
 for(let i=0;i<6;i++){let a=i*TAU/6-.25;pts.push([216+cos(a)*36,214+sin(a)*34])}
 for(let i=0;i<12;i++){let a=i*TAU/12+.05;pts.push([216+cos(a)*71,214+sin(a)*67])}
 for(let i=0;i<6;i++){let a=i*TAU/6+.26;pts.push([216+cos(a)*99,214+sin(a)*92])}
 return pts;
})();
const cornribZones = [
 [152,150,42,36],[172,216,44,38],[194,274,40,34],
 [266,158,44,38],[284,224,48,40],[266,288,44,34]
];
const cameraZones = [
 {x:216,y:236,r:74,rY:74,kind:'lens'},
 {x:138,y:112,r:40,rY:36,kind:'ear'},
 {x:294,y:112,r:40,rY:36,kind:'ear'}
];
const cream=['#fffcf2','#fffdf5','#e7e0d1','#b4a596','#6b5643'],gold=['#fff1a7','#ffbf34','#db7809','#82420c','#482708'],brown=['#b9826b','#733820','#462016','#250e09','#170908'],milk=['#fffefa','#f5f4ed','#e1dcd3','#a49b93','#706556'];
function ball(c,x,y,rx,ry,colors,spec=.25,t=0){
 local(c,x,y,t,()=>{
 c.scale(rx,ry);let g=grad(c.createRadialGradient(-.39,-.48,0,-.14,-.23,1.29),colors);
 shadow(c,min(11,rx*.21),min(10,rx*.19),min(4,rx*.085));
 oval(c,0,0,1,1,g);clearSh(c);
 shine(c,-.37,-.51,.39,.145,spec);shine(c,.71,-.22,.12,.29,spec*.6,.3)
 })
}
function block(c,x,y,w,h,r,col){
 shadow(c,7,8,3);rect(c,x,y,w,h,r,lin(c,x,y,x+w*.18,y+h,...col));clearSh(c);
 for(let i=0;i<12;i++)rect(c,x+i*.5,y+i*.5,w-i,h-i,r*.8,null,lin(c,x,y,x+w*.6,y+h,'#ffffff24','#ffffff03','#30150018'),1.3)
}
function ring(c,x,y,r,n,fn){for(let i=0;i<n;i++){let a=TAU*i/n;fn(x+sin(a)*r,y-cos(a)*r,a,i)}}
function leaf(c,x,y,a){
 local(c,x,y,a,()=>{
 shadow(c,7,6,2);shape(c,[0,0,'Q',38,-32,92,0,'Q',46,32,0,0],lin(c,34,-14,42,16,'#37481b','#92af46','#375714','#152911'));clearSh(c);
 shape(c,[0,1,'Q',49,-4,90,0],null,'#e4ec918a',1.5)
 })
}
function dust(c,x,y,r,n,colors,size=4){
 c.save();shadow(c,2,2,1);
 for(let j=0;j<n;j++){let t=range(0,TAU),d=r*sqrt(rand());chip(c,x+d*cos(t),y+d*sin(t),range(.6,size),pick(colors))}
 c.restore()
}
function star(c,x,y,r,n,f,s){
 let p=[];ring(c,x,y,r,n*2,(u,v,a,i)=>p.push(x+(u-x)*(i%2?.48:1),y+(v-y)*(i%2?.48:1)));p.push('Z');shape(c,p,f,s,2)
}
function pastry(c,x,y,r,dir){
 ball(c,x,y,r,r,['#ffefad','#ebb567','#b97226','#844111','#411c00']);
 let p=[];
 for(let i=0;i<650;i++){let a=i*.065,d=r*(.013+i/680);p.push(x+dir*sin(a)*d,y+cos(a)*d+max(0,cos(a))**4*d*.35)}
 for(let [w,col] of [[12,'#723615'],[10,'#ca802f'],[7,'#efb967'],[4,'#ba7227'],[1.5,'#ffe79c']])shape(c,p,null,col,w);
 dust(c,x,y,r,340,['#823905','#fff2bc','#e09631'],2.3)
}
function crab(c){
 for(let s of [-1,1])local(c,216,212,0,()=>{
 c.scale(s,1);c.lineJoin='round';c.lineCap='round';
 for(let i=0;i<5;i++){
 let y=-39+i*32,x=144-5*abs(1-i)**2;
 let p=i===4?[47,54,116,107,'Q',109,135,62,139,'Q',113,148,133,110,60,40]:i===0?[40,-32,84,-88,98,-120]:[58,y-23,x-15,y-40,'Q',x+21,y-12,x-5,y+6];
 shadow(c,7,9,3);shape(c,p,null,'#702407',20);clearSh(c);
 for(let [w,color] of [[18,'#b2350e'],[13,'#f66524'],[8,'#ffac64'],[3,'#ffe5ae']]){c.translate(0,-1.7);shape(c,p,null,color,w)}c.translate(0,6.8)
 }
 shadow(c,7,7,3);shape(c,[78,-95,'Q',51,-119,65,-142,89,-133,125,-153,'Q',139,-106,94,-89,'Z'],lin(c,94,-151,102,-94,'#ffb37e','#fd5622','#8c2902'));clearSh(c);shine(c,96,-126,29,6)
 });
 ball(c,216,214,91,81,['#ffa370','#eb542b','#b73808','#762205','#431807']);
 dust(c,217,199,52,89,['#f9db7e','#663021','#1c611a'],2.9);
 for(let x of [193,239])ball(c,x,142,6,7,brown,1)
}
function drawFood(c,b,id){
 let texture=12;
 switch(id){
 case 0:{
 crystals(b);
 local(c,215,225,-.19,()=>{
 let p=[-151,-2,'C',-149,-74,-60,-119,22,-117,'C',105,-116,156,-64,153,5,'C',149,77,90,123,14,118,'C',-62,114,-151,67,-151,-2,'Z'];
 let g=grad(c.createRadialGradient(-68,-59,3,4,-27,181),['#d5fff0','#b3e4d0','#95c5b7','#627f76','#354d46']);
 shadow(c,13,12,5);shape(c,p,g);clearSh(c);path(c,p);c.clip();
 c.fillStyle=lin(c,0,-92,4,120,'#ddfff600','#fffefd00','#21362c5c');c.fillRect(-155,-120,310,247);
 shine(c,-90,-43,80,39,.23,-.19);
 for(let i=0;i<365;i++)oval(c,range(-154,155),range(-118,118),range(.16,1.2),range(.2,.9),'#28504d23')
 });texture=7;break}
 case 1:local(c,216,218,.069,()=>{
 local(b,216,218,.069,()=>block(b,-130,-136,260,273,15,['#bbeafa','#7ab9d4','#598fa3']));
 for(let j=0;j<3;j++)for(let i=0;i<2;i++)local(c,-117+i*122,-119+j*84,0,()=>{
 block(c,0,0,111,74,7,['#603628','#502a1f','#472419','#29110b']);
 shine(c,38,5,35,4,.31,.01);
 for(let k=0;k<7;k++)chip(c,range(10,97),range(8,61),range(.9,2.3),'#ffefcd')
 })});break;
 case 2:ball(c,216,218,150,135,gold);c.save();oval(c,216,218,148,134);c.clip();
 for(let a of [-.62,.95])local(c,216,217,a,()=>{for(let i=-4;i<=4;i++)for(let [w,col] of [[10,'#69351155'],[7,'#f9e5b7'],[3,'#fff7d4']])shape(c,[-154,i*43,'Q',-60,28+i*41,158,i*40],null,col,w)});
 dust(c,216,218,159,490,['#fff5c4','#a25411'],1.8);c.restore();texture=24;break;
 case 3:{
 let p=[];ring(c,216,225,147,90,(x,y,a)=>p.push(x+6*sin(7*a),225+(y-225)*.77+9*cos(5*a)));
 shadow(c);shape(c,p,radial(c,171,162,210,'#fffef5','#fbfaf3','#c6b9aa'),'#95522a',3);clearSh(c);
 ball(c,213,211,66,55,['#fff085','#ffbd14','#fa9201','#bf6200','#8f3e01'],.99);break}
 case 4:case 21:{
 let donut=id===4;
 ball(c,216,218,151,145,donut?brown:['#ffc677','#fc8a3c','#c44112','#7d2108','#380f03']);
 c.save();c.globalCompositeOperation='destination-out';
 if(donut)oval(c,216,218,48,50,'#fff');else{oval(c,216,218,21,24,'#fff');ring(c,216,218,84,8,(x,y,a)=>oval(c,x,y,23,47,'#fff',null,1,a))}
 c.restore();
 if(donut){
 c.save();c.globalCompositeOperation='source-atop';
 for(let j=-4;j<=5;j++)shape(c,[58,148+j*34,'Q',202,181+j*33,370,274+j*32],null,'#ffbf7080',3);
 dust(c,245,115,51,100,['#baac4c','#8c9a34','#fcdfa3'],5);c.restore()
 }else dust(c,216,218,165,116,['#75150a','#ef4a05','#af1f00'],4);break}
 case 5:pastry(c,216,202,132,1);dust(c,216,198,42,55,brown,3);texture=23;break;
 case 6:case 9:local(c,216,218,id===6?-.055:.04,()=>{for(let i=0;i<3;i++)for(let j=0;j<(id===6?1:3);j++)block(c,-137+i*93,-132+j*91,87,id===6?265:86,17,milk)});break;
 case 7:case 8:case 10:local(c,216,216,id===7?.09:-.06,()=>{
 block(c,-137,-131,274,262,31,id===8?['#fff3d5','#f6dab7','#ba986e']:cream);
 if(id===8)for(let i=0;i<82;i++)oval(c,range(-124,124),range(-120,120),range(2,7),range(3,7),pick(brown));
 if(id===10)for(let i=0;i<38;i++)chip(c,range(-123,123),range(-118,118),range(6,18),'#ffbd35ad')
 });break;
 case 11:case 28:{
 let blue=id===28,r=blue?54:51;
 if(blue){leaf(b,128,131,-2.88);leaf(b,277,295,.48);leaf(b,288,302,-.21)}
 function fruit(x,y){zone(x,y,r,r*.93);ball(c,x,y,r,r*.93,blue?['#a4accf','#6872a2','#3e4772','#24233c','#0e0f20']:cream,.2);
 if(blue){star(c,x-3,y-8,18,6,'#232238','#8582a4');oval(c,x-3,y-8,6,6,'#13162b')}}
 ring(c,216,217,r*1.99,6,(x,y,a)=>fruit(216+sin(a+.524)*r*1.99,217-cos(a+.524)*r*1.99));fruit(216,217);texture=blue?27:10;break}
 case 12:ball(c,216,220,150,141,['#ffc254','#fb8a10','#e46003','#9e3b00','#6f2600']);
 ring(c,216,216,141,11,(x,y)=>shape(c,[216,216,'Q',x*.63+86,y*.63+82,x,y],null,lin(c,216,216,x,y,'#7e300965','#74310000'),7));star(c,216,216,23,6,'#587022');texture=20;break;
 case 13:ball(c,216,216,150,138,['#d5fd69','#9eeb39','#68a92d','#395c0c']);ball(c,216,211,135,123,['#fffde9','#f8f8d9','#e7e7c6','#b5c383']);ring(c,216,211,20,5,(x,y,a)=>oval(c,x,y,5,10,'#50281a',null,1,a));break;
 case 14:local(c,216,219,-.62,()=>{
 let p=[-148,-62,'C',-91,-98,104,-81,165,-22,'Q',202,16,137,43,'C',58,80,-42,72,-146,72,'Z'];
 shadow(c);shape(c,p,lin(c,3,-82,-13,72,'#643124','#a75644','#76302a','#411910','#2a1009'));clearSh(c);
 c.save();path(c,p);c.clip();for(let i=0;i<355;i++){let x=range(-150,165),y=range(-78,78);oval(c,x,y,range(.3,3.8),range(.4,1.9),pick(['#ffc69c66','#240b0880']))}c.restore();
 oval(c,-143,6,26,68,lin(c,-153,-44,-118,74,'#ffcc51','#ed9722','#925009'));dust(c,-139,10,24,46,['#e89a01','#904017','#ffeb8d'],3)
 });texture=26;break;
 case 15:ball(c,166,232,106,112,cream);
 for(let i=0;i<730;i++){let a=range(0,TAU),r=sqrt(rand())*102;oval(c,166+r*sin(a),226+r*cos(a),3,6,pick(cream.slice(0,3)),'#97836e72',.5,a)}
 local(c,282,203,-.23,()=>{ball(c,0,0,80,125,gold);for(let j=-2;j<=2;j++)for(let i=-1;i<=1;i++)if(abs(j)+abs(i)<3)block(c,i*51-23,j*48-21,48,43,9,gold)});break;
 case 16:dust(b,216,232,159,147,['#c19356','#fff0cc']);for(let x of [140,292]){ball(c,x,217,79,113,gold,.5,-.2);shine(c,x+5,212,7,96,.6,-.14)}break;
 case 17:dust(b,216,224,157,89,['#f1c772','#ffe9ab'],5);
 for(let [x,y] of [[216,141],[144,280],[288,280]])local(c,x,y,.046,()=>{
 let p=[0,-64,'C',58,-53,96,57,16,61,-23,61,'C',-94,55,-50,-56,0,-64];
 shadow(c);shape(c,p,radial(c,-26,-39,119,'#c68b73','#793222','#36140a'));clearSh(c);
 shape(c,[-50,-30,'Q',0,-102,50,-29,'Q',0,-36,-50,-30],lin(c,-30,-53,29,-20,'#ffe593','#c79344'));shine(c,-37,-19,24,8,.3)
 });break;
 case 18:case 19:case 20:{
 let tea=id===18;dust(b,216,220,156,80,['#ffcf58','#fff2c9'],6);ball(c,216,219,149,131,tea?['#ffd791','#d7925b','#ac5e2d','#6d3518']:['#fff9cd','#ffe695','#ffcf5d','#915121']);
 if(tea)for(let i=0;i<23;i++){let a=range(-1.28,1.13),r=range(54,107);zone(216+r*sin(a),219+r*cos(a),14);ball(c,216+r*sin(a),219+r*cos(a),14,14,brown,.88)}
 if(id===19){dust(c,216,210,113,175,['#c67e13','#fff6b1']);ring(c,216,216,79,5,(x,y)=>{zone(x,y,31);ball(c,x,y,31,30,milk)})}
 break}
 case 22:for(let i=0;i<4;i++){let x=98+i*78,y=(i===0||i===3)?164:122;ball(c,x,y,37,54,milk,.35,(i-1.5)*.29);ball(c,x,y-8,25,38,['#ffc3cf','#ff7898','#a32a4b'],.68,(i-1.5)*.29)}
 for(let k of [1,.68])local(c,216,272,0,()=>{c.scale(k,k);shadow(c);shape(c,[-123,18,'C',-101,-22,-64,-88,0,-80,'C',59,-88,102,-22,123,18,'Q',159,119,0,75,'Q',-158,119,-123,18],radial(c,-32,-39,157,...(k===1?milk:['#ffceda','#fa8197','#a8334a']))) });break;
 case 23:dust(b,216,223,166,87,['#523533','#78d2ba','#408f74'],12);
 ball(c,216,222,132,132,['#835655','#563330','#301715','#190a07'],.12);
 for(let j=0;j<6;j++)shine(c,124+j*29,190,15,97,.11,.29);
 dust(c,156,143,56,10,['#7ddfc8'],10);break;
 case 24:crab(c);texture=23;break;
 case 25:snowflake(c);texture=22;break;
 case 26:dust(b,216,213,168,202,['#834712','#eebd70','#ffe1a7'],6);
 for(let i of [-1,1])local(c,216,193,i*.32,()=>pastry(c,i*64,12,84,i));
 texture=23;break;
 case 27:shape(c,[245,159,296,57],null,'#277167',19);for(let i=0;i<6;i++)shape(c,[287-i*8,58+i*16,302-i*8,68+i*16],null,'#f2ffe9',6);
 shadow(c);shape(c,[116,148,316,148,290,339,143,339,'Z'],lin(c,124,244,300,245,'#663219','#ffe9be','#bb8045','#ebbd86','#844d24'),'#fff7d5',5);clearSh(c);
 ball(c,216,149,110,41,['#fff5cb','#deaf7a','#a36632','#fff4d6']);
 function pearl(x,y){zone(x,y,14);ball(c,x,y,14,13,brown,.95)}
 ring(c,216,147,87,9,(x,y)=>pearl(x,147+(y-147)*.38));for(let i=0;i<10;i++)pearl(156+i%5*31,278+floor(i/5)*31+range(-9,9));
 pearl(216,147);break;
 case 29:star(c,216,222,153,14,'#daaf60','#fff5dc');ball(c,216,222,133,122,['#fffadc','#ffde90','#ae6517','#efc785']);dust(c,216,219,118,476,['#fff8cc','#e59816','#c5872d'],3);
 ring(c,216,214,76,7,(x,y)=>{zone(x,y,24);ball(c,x,y,24,23,milk)});zone(216,214,28);ball(c,216,214,28,27,milk);break;
 case 30:ball(c,216,265,134,71,['#ace3eb','#fdf6e9','#d96b61','#65221c']);for(let i=-6;i<=6;i++){let a=i*.235;local(c,216,244,a,()=>{shadow(c,3,3,2);shape(c,[0,3,'Q',-45,-183,0,-166,'Q',45,-183,0,3],lin(c,-23,-47,24,-149,'#85becd','#ba5571','#ffcecb','#fff7ca'))})}ring(c,216,250,102,21,(x,y)=>ball(c,x,252+(y-250)*.38,9,9,['#fffff1','#b3dfea','#6789a0'],.9));ball(c,216,242,46,44,['#fffdfb','#fff3d9','#debbb2','#8a5c52'],.6);star(c,121,251,31,5,'#df7045','#ffe8bd');break;
 case 31:shadow(c);shape(c,[214,95,'C',129,18,18,154,103,274,'Q',211,424,328,275,'C',409,164,289,21,214,95],radial(c,164,145,230,'#ffa0a7','#f17979','#e4ab8c','#a26a50','#573529'));clearSh(c);
 shape(c,[211,118,'Q',222,74,260,74],null,'#673821',9);leaf(c,224,94,-.32);shine(c,174,152,37,77,.4,.38);texture=20;break
 case 32:{
  // 美乃滋炸鸡腿 (Default Hero): angled plump crispy drumstick + silver bone + thick glossy zigzag mayo
  local(c,212,212,.56,()=>{
   // Bone shaft & double-knuckle condyle protruding bottom-right
   shadow(c,14,12,5,'rgba(44,18,6,.48)');
   let bp=[62,-17,'C',98,-15,132,-17,154,-28,'C',174,-38,194,-24,188,-6,'C',186,0,188,6,188,12,'C',191,31,170,40,151,29,'C',131,16,96,17,62,19,'Z'];
   shape(c,bp,lin(c,124,-34,128,34,'#f8f9fb','#e3e5ea','#b6b7be','#7d7d84'));clearSh(c);
   c.save();path(c,bp);c.clip();
   shine(c,122,-11,54,8,.85,-.04);
   shine(c,166,-19,17,10,.72,.28);
   shine(c,166,10,16,10,.55,-.25);
   oval(c,174,2,10,18,'#7c7c8555');
   oval(c,76,2,18,24,'#a87a4e66');
   c.restore();
   path(c,bp);paint(c,null,'#7b777966',1.5);
   // Subtle crispy cartilage collar around bone root
   oval(c,62,0,19,29,radial(c,58,-8,34,'#ffe496','#d68a2c','#7e3e0b','#4a2104'));
   // Plump ruffled crispy fried chicken body
   let mp=[];
   for(let i=0;i<=68;i++){
    let a=TAU*i/68,ca=cos(a),sa=sin(a);
    let rx=ca<0?128:92;
    let ry=(sa*96)*(ca<0?1.08:(.64+.26*max(0,-ca)));
    let bump=1+.065*sin(a*9+1.1)+.045*cos(a*15-.4)+.032*sin(a*23+.7);
    let px=-34+ca*rx*bump,py=ry*bump;
    mp.push(px,py);
   }
   mp.push('Z');
   shadow(c,18,16,7,'rgba(44,17,5,.56)');
   shape(c,mp,radial(c,-86,-42,212,'#fff0a8','#f5b742','#d47c18','#94480b','#4f2104'));clearSh(c);
   c.save();path(c,mp);c.clip();
   // Layered crunchy batter flakes & toasted golden ridges
   for(let i=0;i<58;i++){
    let fx=range(-156,56),fy=range(-94,94),fr=range(8,25);
    oval(c,fx,fy,fr*range(.9,1.5),fr*range(.55,.95),
     pick(['#7e3b0988','#c9731988','#f7c54e88','#4d200577','#ffe59c66']),
     '#50220444',.8,range(0,TAU));
   }
   // Crispy crevices & panko crumbs
   dust(c,-44,0,126,340,['#4a1f05','#8c420b','#de8f24','#ffcf63','#fff3be'],3.4);
   // Subtle warm top-left studio rim glow & deep lower underside occlusion
   c.fillStyle=lin(c,-120,-90,40,104,'#fff4be2e','#ffffff00','#2c100270');c.fillRect(-175,-120,275,240);
   c.restore();
   // Crispy jagged edge highlights
   for(let i=0;i<36;i++){
    let a=range(0,TAU),ca=cos(a),sa=sin(a);
    let rx=ca<0?128:90,ry=(sa*95)*(ca<0?1.08:(.64+.26*max(0,-ca)));
    chip(c,-34+ca*rx*.97,ry*.97,range(2.6,6.8),pick(['#c8741c','#f5be4c','#8c420a','#ffe394']));
   }
   // Glossy thick zigzag white mayonnaise drizzle
   let mz=[-116,14,'C',-92,-46,-70,-54,-54,-6,'C',-38,44,-14,44,4,-20,'C',18,-62,38,-56,36,-8,'C',34,26,48,28,60,4];
   c.save();c.lineCap='round';c.lineJoin='round';
   c.translate(4,6);shape(c,mz,null,'rgba(56,22,4,.48)',24);c.translate(-4,-6);
   shape(c,mz,null,'#c9b89c',24);
   shape(c,mz,null,'#efe7d5',20);
   c.translate(-1.5,-1.5);shape(c,mz,null,'#fffdf4',13);
   c.translate(-1.8,-2.2);shape(c,mz,null,'rgba(255,255,255,.92)',4.2);
   c.restore();
  });
  texture=21;break;
 }
 case 33:{
  // 冰糖葫芦: two vertical bamboo skewers, 6 glossy cut ruby hawthorn berries under glassy amber sugar glaze
  const drawSkewer=x=>{
   shadow(c,7,6,3,'rgba(44,16,8,.42)');
   shape(c,[x-3.5,62,x+3.5,62,x+4.2,398,x-4.2,398,'Z'],lin(c,x-4,0,x+4,0,'#7a4e26','#ebd09b','#c29356','#69401d'));clearSh(c);
   shape(c,[x-3.5,62,x,42,x+3.5,62,'Z'],lin(c,x-3,44,x+3,62,'#8d5d30','#f1d8aa','#9b6b3a'));
   // Translucent vertical sugar drips connecting berries
   for(let y of [166,260]){
    oval(c,x+range(-5,5),y,8,18,'#ffcf8575','#fff6d288',.8);
   }
  };
  drawSkewer(158);drawSkewer(274);
  const drawBerry=(bx,by)=>{
   local(c,bx,by,range(-.06,.06),()=>{
    // Thick caramelized amber glass glaze halo with subtle bottom drip
    shadow(c,12,11,4,'rgba(72,12,16,.46)');
    let gp=[-50,-4,'C',-51,-46,51,-46,50,-4,'C',51,28,28,48,11,46,'Q',0,57,-11,45,'C',-34,46,-51,26,-50,-4,'Z'];
    shape(c,gp,radial(c,-18,-20,70,'#fff3cc88','#ffcb6b77','#e86c2c66','#b32a1866'));clearSh(c);
    // Plump ruby hawthorn berry skin
    ball(c,0,0,46,43,['#ff7a7b','#dc2030','#a30e1e','#5e0610'],.36);
    // Cut translucent berry flesh top showing rosy radial pulp & seeds
    oval(c,0,-2,37,34,radial(c,-8,-10,44,'#ffd6ce','#f07d82','#ca2d3c','#941422'));
    c.save();oval(c,0,-2,36,33);c.clip();
    for(let i=0;i<16;i++){
     let a=TAU*i/16;
     shape(c,[0,-2,cos(a)*36,-2+sin(a)*33],null,i%2?'#fff0ea3a':'#8e0d1a38',2.2);
    }
    oval(c,0,-2,13,12,radial(c,-3,-4,14,'#fff4d8','#efc2b4','#d67b7e'));
    // Pale cream hawthorn seeds
    for(let i=0;i<5;i++){
     let a=TAU*i/5-.3;
     oval(c,cos(a)*7.5,-2+sin(a)*7,3.1,4.6,'#fff3c4','#b37039',.6,a+1.57);
    }
    c.restore();
    // Crisp glassy sugar glaze specular highlights & bottom bounce
    shine(c,-18,-21,21,8.5,.92,-.48);
    shine(c,20,17,12,5.5,.42,-.52);
    shape(c,[-31,-14,'C',-24,-33,4,-38,24,-30],null,'#fffef59e',2.4);
    shape(c,[-22,30,'Q',0,40,24,29],null,'#ffd8838a',2.2);
    // Tiny toasted sesame seeds
    for(let i=0;i<6;i++){
     let a=range(0,TAU),rr=range(14,35);
     oval(c,cos(a)*rr,sin(a)*rr*.9,2.1,1.1,'#fff2c6cc',null,0,range(0,TAU));
    }
   });
  };
  for(let [bx,by] of tanghuluBerries)drawBerry(bx,by);
  texture=5;break;
 }
 case 34:{
  // 冰镇西瓜: triangular watermelon slice + green striped rind + mint leaves + 6 translucent ice cubes
  const drawMint=(x,y,a,sc)=>{
   local(c,x,y,a,()=>{
    c.scale(sc,sc);
    shadow(c,5,5,2,'rgba(24,52,20,.38)');
    shape(c,[0,0,'Q',22,-22,56,0,'Q',26,22,0,0,'Z'],lin(c,18,-10,24,12,'#2d4a1b','#84b846','#3c721f','#183814'));clearSh(c);
    shape(c,[2,0,'Q',27,-2,52,0],null,'#e2f4a8aa',1.3);
    for(let i=1;i<=3;i++)shape(c,[i*13,0,i*13+9,-7,'M',i*13,0,i*13+9,7],null,'#d5eea066',.9);
   });
  };
  drawMint(148,184,-2.65,1.02);drawMint(158,214,-2.12,.76);
  // Watermelon slice pointing up
  const outerRind=[216,90,'C',222,90,322,226,348,284,'Q',216,386,84,284,'C',110,226,210,90,216,90,'Z'];
  shadow(c,16,15,5,'rgba(52,22,12,.45)');
  shape(c,outerRind,radial(c,186,256,220,'#76c440','#438c25','#1f5217'));clearSh(c);
  // Dark wavy tiger stripes on outer green rind
  c.save();path(c,outerRind);c.clip();
  for(let i=-4;i<=4;i++){
   let sx=216+i*32;
   shape(c,[sx-9,264,'Q',sx+5,310,sx-6,368],null,'#173e1399',11);
  }
  c.restore();
  // Crisp white/pale-lime inner rind pith band
  shape(c,[216,94,'C',222,94,316,224,340,278,'Q',216,366,92,278,'C',116,224,210,94,216,94,'Z'],
   lin(c,216,260,216,336,'#f6f8df','#ddefb2','#98cd5f'));
  // Lush crimson juicy flesh
  const flesh=[216,98,'C',222,98,308,218,330,270,'Q',216,347,102,270,'C',124,218,210,98,216,98,'Z'];
  shape(c,flesh,radial(c,194,166,225,'#ff7f82','#f23c46','#ce1f2d','#92121d'));
  c.save();path(c,flesh);c.clip();
  // Subtle juicy fibrous grain & chilled sheen
  for(let i=0;i<180;i++){
   let fy=range(108,306),hw=(fy-98)*.54,fx=216+range(-hw,hw);
   oval(c,fx,fy,range(1.2,4.2),range(.5,1.4),pick(['#ffb8bc33','#7e0b1428','#fff5f538']),null,0,Math.atan2(fy-98,fx-216));
  }
  shine(c,184,182,38,76,.22,.44);
  // Natural teardrop black watermelon seeds
  const seeds=[
   [216,156,0],[194,192,-.26],[238,192,.26],[172,226,-.4],[216,220,0],[260,226,.4],
   [146,258,-.52],[184,254,-.22],[216,260,0],[248,254,.22],[286,258,.52],
   [164,284,-.35],[200,289,-.1],[232,289,.1],[268,284,.35]
  ];
  for(let [sx,sy,ang] of seeds){
   local(c,sx,sy,ang,()=>{
    oval(c,0,1,6.4,9.8,'#7c0e1855');
    shape(c,[0,-8,'C',5.4,-2,5.6,6.8,0,8.2,'C',-5.6,6.8,-5.4,-2,0,-8,'Z'],radial(c,-1.5,-2,10,'#5d423b','#241310','#0e0605'));
    oval(c,-1.6,-1.6,1.5,3.2,'#ffffff8a');
   });
  }
  c.restore();
  // Glossy icy bevel along top-left cut edge
  shape(c,[216,101,'C',190,142,140,212,108,266],null,'rgba(255,255,255,.46)',3);
  // 6 translucent faceted cyan ice cubes nestled around base
  for(let [ix,iy,iw,ih,ia] of melonIceCubes){
   local(c,ix,iy,ia,()=>{
    shadow(c,7,6,3,'rgba(32,76,102,.32)');
    let cube=[-iw*.82,-ih*.7,iw*.24,-ih,iw,-ih*.42,iw*.78,ih*.76,-iw*.22,ih,-iw*.96,ih*.36,'Z'];
    shape(c,cube,lin(c,-iw,-ih,iw,ih,'#f4fdffdd','#bceeffcc','#75c3e0bb','#5ca8cbcc'),'#ffffffbb',1.4);clearSh(c);
    shape(c,[-iw*.82,-ih*.7,iw*.24,-ih,iw*.1,-ih*.05,-iw*.88,ih*.12,'Z'],'#ffffff5e');
    shape(c,[iw*.24,-ih,iw,-ih*.42,iw*.78,ih*.76,iw*.1,-ih*.05,'Z'],'#66b4d650');
    shape(c,[-iw*.48,-ih*.48,iw*.08,-ih*.65],null,'#ffffffee',2.2);
   });
  }
  texture=10;break;
 }
 case 35:{
  // 莲花酥: delicate 3-tier dusty-pink puff pastry lotus flower + golden chrysanthemum stamen center
  const drawPetal=(ang,len,wid,cDark,cMid,cEdge,tier)=>{
   local(c,216,218,ang,()=>{
    shadow(c,tier===0?10:7,tier===0?9:6,3,'rgba(72,34,48,.38)');
    let p=[0,0,'C',-wid*1.05,-len*.32,-wid*.92,-len*.76,0,-len,'C',wid*.92,-len*.76,wid*1.05,-len*.32,0,0,'Z'];
    shape(c,p,lin(c,0,0,0,-len,cDark,cMid,cEdge),'#faeef0b0',1.1);clearSh(c);
    c.save();path(c,p);c.clip();
    // Delicate flaky puff-pastry lamination arcs
    for(let k=1;k<=4;k++){
     let t=k*.21;
     shape(c,[-wid*.82,-len*t,'Q',0,-len*(t+.17),wid*.82,-len*t],null,k===4?'#fff7f8a0':'#80425c36',k===4?2.1:1.3);
    }
    shape(c,[0,-len*.08,0,-len*.92],null,'#7b3e582e',1.2);
    shine(c,-wid*.22,-len*.62,wid*.26,len*.22,.28,-.2);
    c.restore();
    // Crisp pale cream-pink curled lip at petal tip
    shape(c,[-wid*.44,-len*.84,'Q',0,-len*1.01,wid*.44,-len*.84],null,'#fff3f5cc',1.8);
   });
  };
  dust(c,216,222,158,110,['#f5e4e9','#c78ea3','#e8c5d1'],4.2);
  // Outer ring (10 petals)
  for(let i=0;i<10;i++)drawPetal(i*TAU/10,148,43,'#783d54','#bf7c96','#f4dce4',0);
  // Middle ring (8 petals, rotated)
  for(let i=0;i<8;i++)drawPetal(i*TAU/8+.39,108,35,'#87475f','#d092aa','#fae6ec',1);
  // Inner cupped ring (6 petals)
  for(let i=0;i<6;i++)drawPetal(i*TAU/6+.15,72,27,'#98556e','#dfa8bd','#fff0f4',2);
  // Fluffy golden-yellow chrysanthemum stamen center
  ball(c,216,218,37,37,['#fff6b3','#ffd447','#d48b17','#8a5108'],.2);
  for(let i=0;i<42;i++){
   let a=TAU*i/42+range(-.08,.08),rr=range(11,35);
   shape(c,[216+cos(a)*6,218+sin(a)*6,216+cos(a)*rr,218+sin(a)*rr],null,pick(['#ffe77a','#f5b726','#fff8cc']),1.9);
   oval(c,216+cos(a)*rr,218+sin(a)*rr,2.4,2.4,pick(['#fffce0','#ffde59','#c97c10']));
  }
  dust(c,216,218,24,48,['#fff8d6','#db9018','#fff08c'],2.1);
  texture=17;break;
 }
 case 36:{
  // 鲑鱼籽寿司: circular overhead nori-wrapped cup + white sushi rice + 25 glowing orange ikura pearls
  // Loose cooked rice grains resting on wood tabletop
  c.save();shadow(c,2,2,1,'rgba(52,30,14,.25)');
  for(let i=0;i<36;i++){
   let a=range(0,TAU),rr=range(136,166);
   oval(b,216+cos(a)*rr,224+sin(a)*rr*.92,6.2,3.1,pick(['#fffefa','#f4f0e6','#e3ddd0']),'#b8b0a144',.5,range(0,TAU));
  }
  c.restore();
  // Dark green-black crinkled nori cylindrical side depth
  shadow(c,18,16,4,'rgba(24,18,10,.52)');
  let side=[81,214,'C',81,316,132,348,216,348,'C',300,348,351,316,351,214,'Z'];
  shape(c,side,lin(c,82,276,350,276,'#09120e','#22382c','#122019','#2f4938','#0a120e'));clearSh(c);
  // Nori crinkled top rim
  let rim=[];
  for(let i=0;i<60;i++){
   let a=TAU*i/60,wob=1+.018*sin(a*9)+.012*cos(a*17);
   rim.push(216+cos(a)*136*wob,214+sin(a)*126*wob);
  }
  rim.push('Z');
  shape(c,rim,radial(c,188,162,190,'#304b3b','#1a2c22','#0c1711'));
  // Subtle roasted nori sheen lines along front wall
  for(let i=0;i<16;i++){
   let rx=104+i*15;
   shape(c,[rx,292,'Q',rx+range(-4,4),318,rx,336],null,i%2?'#42634e38':'#050a0766',3);
  }
  // Fluffy white sushi rice bed
  oval(c,216,214,120,111,radial(c,192,188,140,'#fffefc','#f5f1e6','#d8d0c1','#aaa293'));
  c.save();oval(c,216,214,119,110);c.clip();
  for(let i=0;i<145;i++){
   let a=range(0,TAU),rr=sqrt(rand())*112;
   oval(c,216+cos(a)*rr,214+sin(a)*rr*.92,6.8,3.6,pick(['#fffefa','#f2ede1','#e1d9c9']),'#a59a8a44',.5,range(0,TAU));
  }
  c.restore();
  // 25 plump translucent orange-amber salmon roe pearls
  for(let [px,py] of ikuraPearls){
   local(c,px,py,0,()=>{
    shadow(c,5,5,2,'rgba(92,28,4,.48)');
    let pr=17.2;
    oval(c,0,0,pr,pr*.95,radial(c,-5.5,-6,pr*1.32,'#ffe496','#ff9929','#ef500b','#b22603','#731502'));clearSh(c);
    // Warm translucent caustic glow lower-right
    oval(c,4.5,5.5,7.2,5.6,'#ffbb5288',null,0,-.45);
    // Tiny ruby nucleus dot inside roe pearl
    oval(c,3.5,2.5,4.2,3.9,radial(c,2.5,1.5,5,'#ff5822','#9e1204'));
    // Crisp glossy wet highlights
    shine(c,-5.6,-6.2,6.6,3.4,.95,-.58);
    oval(c,-1.5,-9.2,1.9,1.5,'#ffffffdd');
   });
  }
  texture=6;break;
 }
 case 37:{
  // 玉米排骨: golden roasted sweet corn cob + caramelized mahogany BBQ pork rib
  // Left: sweet golden roasted corn cob section
  local(c,168,214,-.42,()=>{
   // Hint of pale green roasted husk leaf tucked behind top
   shape(c,[-34,-86,'Q',-12,-142,16,-94,'Q',-8,-88,-34,-86,'Z'],lin(c,-16,-126,12,-86,'#92c44d','#558224','#2c4e12'));
   shadow(c,14,13,4,'rgba(56,24,6,.48)');
   rect(c,-58,-98,116,196,42,lin(c,-58,0,58,0,'#a65d09','#f5b72a','#ffe46e','#cf8012','#6e3806'));clearSh(c);
   c.save();rect(c,-56,-96,112,192,40,'#d48617');c.clip();
   for(let r=-4;r<=4;r++){
    for(let k=-2;k<=2;k++){
     let kx=k*22+(r%2)*9,ky=r*21;
     let sear=abs(k)<2&&rand()<.38;
     oval(c,kx,ky,11.6,10.2,radial(c,kx-3,ky-3,15,sear?'#ffe175':'#fffbd1','#ffd43d','#e09112','#8c4a07'));
     if(sear)oval(c,kx+1,ky+1,5.2,3.6,'#8a3c0666');
     shine(c,kx-3,ky-4,4.2,2.1,.78,-.35);
    }
   }
   c.restore();
  });
  // Right: caramelized mahogany BBQ pork rib
  local(c,268,224,.36,()=>{
   // Exposed curved ivory bone tips protruding at bottom & top
   for(let bx of [-30,18]){
    shadow(c,6,6,2,'rgba(44,18,8,.42)');
    rect(c,bx-9,66,18,46,7,lin(c,bx-9,88,bx+9,88,'#cfc3b2','#fffcf2','#b59e86'));
    oval(c,bx,108,8.5,5,'#a87c5b');
    rect(c,bx-8,-102,16,32,7,lin(c,bx-8,-86,bx+8,-86,'#c6b8a5','#fffaf0','#a38e77'));
   }
   clearSh(c);
   // Succulent arched glazed BBQ rib meat
   shadow(c,15,14,5,'rgba(48,14,4,.55)');
   let rib=[-58,-54,'C',-62,-88,46,-88,52,-46,'C',66,6,62,48,46,76,'C',24,90,-38,90,-52,64,'C',-64,34,-54,-20,-58,-54,'Z'];
   shape(c,rib,radial(c,-18,-26,122,'#ffba6b','#ca4d1a','#83240a','#451004'));clearSh(c);
   c.save();path(c,rib);c.clip();
   // Caramelized grill char ridges
   for(let i=-2;i<=2;i++)shape(c,[-60,i*28,'Q',0,i*28-14,62,i*28+6],null,'#2c090366',9);
   shine(c,-16,-32,32,12,.68,-.3);
   shine(c,18,18,22,9,.52,.25);
   shine(c,-26,24,18,7,.48,-.5);
   // Glossy honey-soy glaze dots, sesame seeds & fresh green scallions
   dust(c,0,0,76,26,['#fff3c9','#f0d090'],2.1);
   for(let i=0;i<8;i++){
    let sx=range(-38,38),sy=range(-52,58);
    oval(c,sx,sy,5.8,3.6,'#6ba82f','#b8e86a',1.1,range(0,TAU));
   }
   c.restore();
  });
  texture=16;break;
 }
 case 38:{
  // 芋泥冰三明治: diagonal triangular crispy golden waffle sandwich overflowing with pastel-purple taro paste & mochi chunks
  c.save();shadow(c,2,2,1,'rgba(52,26,48,.22)');
  dust(b,216,252,158,64,['#d4b4ed','#b57845','#f5e6cf','#8c52bd'],3.8);
  c.restore();
  const topTri=[120,108,342,156,184,334,'Z'];
  // Bottom wafer triangle visible underneath
  shadow(c,17,15,5,'rgba(48,22,38,.48)');
  shape(c,[128,128,350,176,192,354,'Z'],lin(c,136,136,280,342,'#a86e33','#76431c','#472309'));clearSh(c);
  // Generous overflowing purple taro cream & paste bulge along lower flanks
  let paste=[122,124,'C',108,196,120,282,172,340,'C',204,368,266,348,308,302,'C',346,262,366,204,344,166,'C',284,186,198,176,122,124,'Z'];
  shadow(c,12,11,4,'rgba(64,32,88,.45)');
  shape(c,paste,radial(c,194,256,185,'#f3e6ff','#c59ce8','#8e5dc4','#553185'));clearSh(c);
  c.save();path(c,paste);c.clip();
  // Rich taro swirls & sheen
  for(let i=0;i<6;i++){
   shape(c,[126+i*28,224+i*12,'Q',218,264+i*11,338,194+i*16],null,i%2?'#fff6ff5e':'#5e349466',11);
  }
  shine(c,196,262,48,18,.48,-.32);
  c.restore();
  // Top crispy toasted golden waffle cookie crust (partially bitten/dripped with purple taro)
  shape(c,topTri,lin(c,130,118,292,286,'#f6d692','#d99c4e','#a86826'),'#734014',3);
  c.save();path(c,topTri);c.clip();
  // Waffle lattice dimples
  local(c,216,198,-.45,()=>{
   for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
    rect(c,i*30-10,j*30-10,20,20,4,'#8a521b88','#fce7b077',1.3);
   }
  });
  // Lush taro paste spilling boldly onto lower two-thirds of the triangle
  let spill=[132,208,'Q',186,232,248,198,'Q',296,174,344,186,356,356,112,356,'Z'];
  shape(c,spill,radial(c,206,254,148,'#f2e6ff','#c296e8','#8958bf','#543082'));
  c.save();path(c,spill);c.clip();
  for(let i=0;i<5;i++)shape(c,[130,248+i*20,'Q',224,228+i*22,318,214+i*18],null,i%2?'#f8edff75':'#5d35915e',9);
  c.restore();
  // Chunky purple taro cubes & pale white mochi chunks nestled in filling
  const chunks=[
   [176,264,18,16,'#7d4cb0',.2],[226,288,20,17,'#fffcf8',-.3],[274,242,16,15,'#9b6ad1',.4],
   [242,226,15,14,'#fff8ff',.15],[198,312,15,13,'#6b3c9e',-.25],[304,210,14,13,'#f6f0ff',.5],
   [164,174,17,15,'#d5b2f2',-.2],[152,226,15,14,'#fffdf8',.28]
  ];
  for(let [cx,cy,cw,ch,cc,ca] of chunks){
   local(c,cx,cy,ca,()=>{
    shadow(c,4,4,2,'rgba(44,22,68,.35)');
    rect(c,-cw*.5,-ch*.5,cw,ch,3.5,cc,'#ffffff99',1);
    clearSh(c);
   });
  }
  // Tiny crispy wafer crumbs & cute pale lavender blossom accent top-left
  dust(c,224,242,115,90,['#fff5ff','#8d52be','#d99c4e','#5b3085'],3.2);
  local(c,156,144,.3,()=>{
   star(c,0,0,15,5,'#e9d9ff','#8e60c4');oval(c,0,0,4,4,'#fff8c4');
  });
  c.restore();
  // Toasted golden crust border highlight along top edge
  shape(c,[122,110,340,158],null,'#ffe8adbb',4);
  texture=13;break;
 }
 case 39:{
  // 弹珠汽水: translucent sky-aqua carbonated soda liquid filling pouch + caustics + ~92 sparkling bubbles
  let liq=[54,60,'C',138,52,294,52,378,60,'C',386,142,386,292,378,376,'C',294,384,138,384,54,376,'C',46,292,46,142,54,60,'Z'];
  shape(c,liq,radial(c,196,178,242,'#f2feffdf','#aaeaffcc','#5bc8edd1','#369bc4cc'));
  c.save();path(c,liq);c.clip();
  // Delicate wavy caustic light ribbons
  for(let i=0;i<6;i++){
   let y=82+i*56;
   shape(c,[30,y,'C',130,y-22,220,y+24,404,y-14],null,i%2?'rgba(255,255,255,.32)':'rgba(196,246,255,.28)',14+i*1.5);
  }
  shine(c,152,136,104,48,.34,-.28);
  // Subtle translucent glass-marble glow shadow near upper-center
  oval(c,216,196,34,34,radial(c,206,186,38,'#eaffff99','#7adff755','#308eb500'));
  // ~92 sparkling tiny white/aqua carbonated micro-bubbles
  for(let i=0;i<92;i++){
   let bx=range(56,376),by=range(64,368),br=range(1.4,7.8);
   oval(c,bx,by,br,br,radial(c,bx-br*.3,by-br*.3,br*1.2,'#ffffffcc','#c8f6ff55','#6cd5f733'),'#ffffff99',.8);
   if(br>3.4)oval(c,bx-br*.32,by-br*.32,br*.28,br*.22,'#ffffffff');
  }
  c.restore();
  texture=4;break;
 }
 case 40:{
  // 猫耳相机: retro pastel-pink & cream toy camera + cat ears + strap loop + big iridescent lens
  // Right strap loop with real transparent cutout slot
  shadow(c,8,8,3,'rgba(64,32,42,.42)');
  rect(c,338,186,34,54,9,lin(c,338,186,372,240,'#e8b8a4','#b07168','#6e3d3a'));clearSh(c);
  c.save();c.globalCompositeOperation='destination-out';rect(c,349,198,12,30,5,'#fff');c.restore();
  rect(c,349,198,12,30,5,null,'#78484066',1.2);
  // Two cute triangular cat ears on top
  for(let [ex,s] of [[144,-1],[288,1]]){
   local(c,ex,142,s*.08,()=>{
    shadow(c,10,9,3,'rgba(64,32,42,.38)');
    let ear=[-46,6,'Q',-32,-56,-6,-72,'Q',2,-77,10,-70,'Q',34,-50,46,6,'Z'];
    shape(c,ear,lin(c,-36,-64,36,4,'#fffcf5','#ece0d2','#bfa998'),'#a88e80',1.6);clearSh(c);
    let inner=[-24,2,'Q',-16,-36,-1,-49,'Q',12,-38,24,2,'Z'];
    shape(c,inner,radial(c,-4,-22,42,'#ffd9e4','#ed8faa','#c25978'));
    shine(c,-12,-34,10,5,.48,-.6);
   });
  }
  // Top-left gold shutter button
  shadow(c,6,5,2,'rgba(64,32,12,.38)');
  rect(c,104,120,42,20,7,lin(c,104,120,146,140,'#fff5c4','#ebb342','#9c600e'));clearSh(c);
  // Main retro rounded camera body
  shadow(c,18,16,5,'rgba(56,24,38,.48)');
  rect(c,86,136,260,194,32,lin(c,86,136,86,330,'#fffbf4','#f0e5d9','#e89ab5','#c96486'));clearSh(c);
  c.save();rect(c,86,136,260,194,32,'#ffffff00');c.clip();
  // Cream upper deck vs pastel-pink textured lower body
  c.fillStyle=lin(c,86,136,86,198,'#fffdf7','#f3ebe0','#d7c6b6');c.fillRect(84,134,264,66);
  c.fillStyle=lin(c,86,200,86,332,'#ffcbd9','#ea90ae','#c25b7e');c.fillRect(84,200,264,136);
  // Subtle leatherette grain on pink lower half
  for(let i=0;i<260;i++)oval(c,range(90,342),range(204,326),range(.8,2.2),range(.8,1.8),pick(['#ffdbe633','#963b5a2e']));
  // Delicate stitched trim line
  shape(c,[86,200,346,200],null,'#8b435a55',2.2);
  shape(c,[86,203,346,203],null,'#ffffff88',1.5);
  shine(c,132,148,74,10,.62,0);
  c.restore();
  rect(c,86,136,260,194,32,null,'#ffffffaa',1.8);
  // Top-right sky-blue flash viewfinder window
  rect(c,284,151,44,32,7,lin(c,284,151,328,183,'#e8e2e8','#998fa0','#5e5366'));
  rect(c,289,156,34,22,4,lin(c,289,156,323,178,'#e5f9ff','#74beeb','#2e5585'));
  shine(c,300,162,9,4,.85,-.3);
  // Raised pink cat-paw emblem bottom-right
  local(c,304,282,0,()=>{
   oval(c,0,0,26,25,'#fff5f8cc','#c97c9866',1.1);
   oval(c,0,5,10,8,'#ef8eab');
   for(let [tx,ty] of [[-10,-5],[-4,-10],[4,-10],[10,-5]])oval(c,tx,ty,3.6,4.2,'#ef8eab');
  });
  // Big centerpiece multi-ring metallic camera lens with iridescent cyan-purple-magenta glass
  local(c,216,236,0,()=>{
   shadow(c,14,12,4,'rgba(44,18,34,.5)');
   oval(c,0,0,79,79,radial(c,-22,-26,112,'#fffefc','#d4ccd6','#7e7286','#4b4156','#c9bec9'));clearSh(c);
   oval(c,0,0,69,69,'#262230','#e8dfe8',1.8);
   // Subtle focus ring knurl ticks
   ring(c,0,0,64,32,(x,y,a)=>shape(c,[cos(a)*59,sin(a)*59,cos(a)*68,sin(a)*68],null,'#59526688',2));
   oval(c,0,0,58,58,radial(c,-16,-18,80,'#f4dce6','#9c8ea3','#4b3f57'));
   // Deep cosmic dark glass lens cavity
   oval(c,0,0,51,51,radial(c,-10,-12,56,'#2d2459','#12122d','#05060f'));
   c.save();oval(c,0,0,50,50);c.clip();
   // Iridescent cyan-purple-magenta lens reflection arcs
   shape(c,[-36,-8,'C',-24,-40,18,-42,36,-16],null,'#7cf6ffbb',9);
   shape(c,[-30,12,'C',-14,38,24,36,34,8],null,'#ff80cf99',8);
   shape(c,[-40,2,'Q',0,-24,42,4],null,'#b888ff88',6);
   oval(c,0,0,22,22,radial(c,-5,-6,26,'#1f2448','#060712'));
   oval(c,0,0,10,10,'#7ef6ff44');
   // Studio catchlight crescents
   shine(c,-18,-19,17,8,.92,-.62);
   oval(c,18,16,5.5,5.5,'#b8ffffcc');
   oval(c,-6,-24,3.2,2.4,'#ffffffff');
   c.restore();
  });
  texture=9;break;
 }
 case 41:{
  // 果冻水母: glowing translucent cyan-lavender-periwinkle jelly bell dome + sleepy eyes + 6 flowing wavy tentacles
  // Soft ambient bioluminescent aura behind bell
  oval(c,216,204,158,148,radial(c,216,196,158,'#7cf7fa52','#9a88ff36','#4050b800'));
  // 6 flowing wavy translucent jelly tentacles hanging beneath (drawn on c so mesh stretches them!)
  const tent=[[146,-46,162,.6],[168,-26,174,-.5],[196,-12,184,.4],[236,12,184,-.4],[264,26,174,.5],[286,46,162,-.6]];
  c.save();c.lineCap='round';c.lineJoin='round';
  for(let [tx,dx,len,ph] of tent){
   let p=[tx,232,'C',tx+dx*.4+sin(ph)*16,232+len*.34,tx+dx*.8-sin(ph)*20,232+len*.68,tx+dx*.55+sin(ph)*10,232+len];
   shape(c,p,null,'#6c5ee055',18);
   shape(c,p,null,lin(c,tx,232,tx+dx*.55,232+len,'#88fff8cc','#a492ffaa','#78d8ff66','#c294ff22'),12);
   shape(c,p,null,'#e8ffffb8',4.2);
   // Tiny glowing bead along each tentacle
   oval(c,tx+dx*.4+sin(ph)*8,232+len*.5,3.5,3.5,'#efffffcc');
  }
  c.restore();
  // Translucent scalloped glowing jellyfish bell dome
  let dome=[102,226,'C',98,128,148,92,216,92,'C',284,92,334,128,330,226,
   'Q',302,248,274,230,'Q',245,252,216,232,'Q',187,252,158,230,'Q',130,248,102,226,'Z'];
  shape(c,dome,radial(c,184,142,175,'#f0fffff0','#8cfaf5e0','#7bb6ffdb','#a478f5d6','#604cb8c8'),'#c8ffffaa',2.2);
  c.save();path(c,dome);c.clip();
  // Crystal-jelly internal iridescent facet shimmers
  shape(c,[138,146,192,118,228,158,176,184,'Z'],'#d6ffff38');
  shape(c,[224,116,288,152,258,202,214,174,'Z'],'#e8b8ff38');
  shape(c,[146,204,202,178,242,226,162,238,'Z'],'#90fff230');
  // Soft inner glowing lower rim
  shape(c,[104,224,'Q',162,244,216,228,'Q',270,244,328,224],null,'#c0fff8cc',8);
  // Shimmering internal stardust dots & tiny 4-point sparkles
  for(let i=0;i<26;i++){
   let sx=range(128,304),sy=range(112,224),sr=range(1.2,3.4);
   oval(c,sx,sy,sr,sr,pick(['#ffffffdd','#a6ffffcc','#f4c8ffbb']));
  }
  for(let [kx,ky,kr] of [[168,142,7],[266,154,6],[208,124,5],[252,196,5.5]]){
   star(c,kx,ky,kr,4,'#ffffffea');
  }
  // Adorable sleepy dark eyes & soft rosy blush cheeks
  c.lineCap='round';
  shape(c,[174,188,'Q',185,198,196,188],null,'#251b4fdd',4.2);
  shape(c,[236,188,'Q',247,198,258,188],null,'#251b4fdd',4.2);
  oval(c,168,204,13,7,'#ff9ed478');
  oval(c,264,204,13,7,'#ff9ed478');
  // Subtle cute tiny smile
  shape(c,[210,196,'Q',216,203,222,196],null,'#2d235e99',2.4);
  // Glossy jelly top-left dome reflection crescent
  shine(c,164,132,46,20,.65,-.45);
  c.restore();
  texture=5;break;
 }
 }
 return texture
}
