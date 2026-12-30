const T=THREE,{sin,cos,PI,exp,abs,pow}=Math,cl=t=>Math.max(0,Math.min(1,t)),e=t=>cl(t)**2*(3-2*cl(t)),mix=(a,b,t)=>a+(b-a)*t
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),S=new T.Scene,C=new T.PerspectiveCamera(37,9/16,.05,65)
R.setSize(1080,1920)
let seed=35,rnd=()=>((seed=seed*16807%2147483647)/2147483647)
let bg,plates=[],img=new Image();img.src=source
let ready=img.decode().then(()=>{
 for(let k=0;k<4;k++){
 let cv=document.createElement('canvas');cv.width=cv.height=900
 let b=cv.getContext('2d');b.filter='blur('+[5,2,1,3][k]+'px) brightness('+[.63,.74,.7,.88][k]+')'
 b.drawImage(img,(k%2)*img.width/2+5,Math.floor(k/2)*img.height/2+5,img.width/2-10,img.height/2-10,-18,-18,936,936)
 let tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;plates.push(tex)
 }
 bg=plates[0]
})
function tube(p,c,arr,r){return m(p,new T.TubeGeometry(new T.CatmullRomCurve3(arr.map(v=>new T.Vector3(...v))),20,r,8,false),c,0,0,0)}
function add(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
function g(p,x=0,y=0,z=0){return add(p,new T.Group,x,y,z)}
const lightCam=new T.OrthographicCamera(-5.6,5.6,5.6,-5.6,.1,35)
lightCam.position.set(-7,11,6);lightCam.lookAt(0,1.3,0);lightCam.updateMatrixWorld()
const depthRT=new T.WebGLRenderTarget(1536,1536)
depthRT.depthTexture=new T.DepthTexture(1536,1536,T.UnsignedIntType)
depthRT.depthTexture.compareFunction=T.LessEqualCompare
depthRT.depthTexture.magFilter=depthRT.depthTexture.minFilter=T.LinearFilter
const depthMat=new T.MeshDepthMaterial({side:T.DoubleSide})
depthMat.colorWrite=false
const mirror=new T.WebGLRenderTarget(450,800),mc=new T.PerspectiveCamera()
const uni={lightVP:{value:new T.Matrix4().multiplyMatrices(lightCam.projectionMatrix,lightCam.matrixWorldInverse)},depthMap:{value:depthRT.depthTexture},blink:{value:.22},panel:{value:0},env:{value:null},reflectTex:{value:null},resolution:{value:R.getSize(new T.Vector2())}}
let mat=Array.from({length:9},(_,i)=>new T.ShaderMaterial({uniforms:{...uni,id:{value:i}},vertexShader:`
varying vec3 n,p,localP;
void main(){localP=position;vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;n=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`
varying vec3 n,p,localP;uniform int id;
uniform float blink,panel;
uniform highp sampler2DShadow depthMap;uniform mat4 lightVP;
uniform sampler2D env,reflectTex;uniform vec2 resolution;
float sat(float x){return clamp(x,0.,1.);}
float soft(vec3 v,vec3 l,float a){return pow(sat(dot(v,normalize(l))),a);}
float lightAt(vec3 norm){
 vec3 uv=(lightVP*vec4(p+norm*.012,1.)).xyz*.5+.5;
 float v=0.;
 float radius=id==5?.005:.00145;
 for(int j=0;j<7;j++){float a=float(j)*2.39996;
 v+=texture(depthMap,uv+vec3(vec2(cos(a),sin(a))*radius*sqrt((float(j)+.5)/12.),-.00023));}
 return v/7.;
}
void main(){
vec3 N=normalize(n),V=normalize(cameraPosition-p),r=reflect(-V,N);
vec3 sun=vec3(1.,.58,.22),ice=vec3(.52,.7,1.);
float edge=pow(1.-sat(dot(V,N)),3.);
float shade=mix(.64,lightAt(N),smoothstep(-.15,.14,dot(N,normalize(vec3(-7.,11.,6.)))));
float k=soft(N,vec3(-7.,11.,6.),1.3)*shade,h=soft(N,vec3(.84,.83,-.63),3.);
float l=soft(N,vec3(-1.,.52,-.76),4.);
float rim=soft(r,vec3(-.72,.4,-.69),12.);
float stripe=exp(-pow(abs(r.x+.74)*9.,2.))*smoothstep(-.6,.05,r.y);
vec3 c=vec3(.034,.036,.047)+vec3(.20,.17,.135)*k+.059*ice*max(N.y,0.)+ice*h*.73+sun*(l*1.58+.56*rim)+edge*mix(sun,ice,smoothstep(-.12,.16,N.x))*.37;
c+=shade*vec3(.145,.12,.105)*soft(r,vec3(-7.,11.,6.),18.);
c*=.63+.37*shade;
if(id==1||id==8)c*=.8;
if(id==0||id==1||id==8)c+=vec3(.18,.27,.42)*panel*soft(N,vec3(.0,-.9,.7),4.)*exp(-pow(length(p-vec3(0.,2.,1.28)),2.)) ;
if(id==8 && localP.z>.44){
 vec2 xy=vec2(abs(localP.x)-.46,localP.y+.085);
 float ds=length(xy/vec2(.118,blink));
 float a=max(.001,fwidth(ds)*.56);
 float emission=1.-smoothstep(1.-a,1.+a,ds);
 float fall=length(vec2(xy.x,max(abs(xy.y)-blink*.55,0.)));
 c+=vec3(.56,.253,.038)*exp(-fall*7.9)*smoothstep(.01,.19,blink);
 c=mix(c,vec3(1.,.905,.478)+.14*max(0.,1.-ds),emission);
}
if(id==2||id==4){
 vec2 uv=vec2(.5+atan(r.x,r.z)*.15915,.5+asin(clamp(r.y,-1.,1.))*.3183);
 vec3 scene=sqrt(texture2D(env,uv).rgb);
 float top=soft(r,vec3(.17,.92,.43),22.);
 float side=exp(-pow(abs(r.x-.74)*16.,2.))*smoothstep(-.5,.4,r.y);
 vec3 highlights=vec3(1.,.87,.6)*(stripe+rim)+vec3(.75,.86,1.)*(side+top)+vec3(.85,.73,.61)*soft(r,vec3(-7.,11.,6.),30.)*shade;
 c=vec3(1.,.64,.22)*(.23+.13*N.y+.195*k+.27*abs(r.y)+.115*sin(8.*r.y)+.32*edge)+scene*vec3(1.,.68,.28)+highlights*.62;
 if(id==4)c=vec3(.028,.036,.056)+scene*.56+ice*(.14*abs(r.y)+.52*edge)+highlights*.44;
 c*=.54+.46*shade;
}
if(id==5){
 vec2 coord=gl_FragCoord.xy/resolution;
 vec2 uv=vec2(1.-coord.x,coord.y);
 float blur=.0006+.006*max(0.,.87-coord.y);
 vec4 refl=vec4(0.);
 for(int j=0;j<6;j++){float a=float(j)*2.39996;refl+=texture2D(reflectTex,uv+vec2(cos(a),sin(a))*blur*sqrt(float(j)));}refl/=6.;
 float f=(1.-smoothstep(3.3,8.,length(p.xz)));
 float a=(1.-shade)*.69*f;
 float b=.74*f*refl.a;
 float opacity=a+b*(1.-a);
 gl_FragColor=vec4((refl.rgb*.74*f*(1.-a)+vec3(.009,.008,.014)*a)/max(.001,opacity),opacity);return;
}
if(id==6)c=vec3(.99,.97,.87);
if(id==7)c=c*.5+vec3(.34,.12,.04)*(.6+k);
c*=.69+.31*smoothstep(0.,.41,p.y);
gl_FragColor=vec4(c,1.);
}`}))
mat[5].transparent=true;mat[5].depthWrite=false
function renderScene(){
 S.children.forEach(o=>{if(o.isGroup)o.traverseVisible(m=>{if(m.material?.transparent)m.layers.set(1)})})
 uni.env.value=bg;uni.panel.value=phone.visible&&M.visible?1:0;uni.blink.value=eyes[0].scale.y
 floor.visible=false;S.background=null
 S.overrideMaterial=depthMat
 R.setRenderTarget(depthRT);R.render(S,lightCam);S.overrideMaterial=null
 S.children.forEach(o=>{if(o.isGroup)o.traverseVisible(m=>{if(m.material?.transparent)m.layers.set(1)})})
 mc.copy(C);mc.position.y*=-1;mc.up.set(0,-1,0)
 let dir=C.getWorldDirection(new T.Vector3());dir.y*=-1;mc.lookAt(mc.position.clone().add(dir))
 uni.reflectTex.value=null
 R.setClearColor(0,0);R.setRenderTarget(mirror);R.render(S,mc)
 uni.reflectTex.value=mirror.texture;floor.visible=true;S.background=bg
 S.children.forEach(o=>{if(o.isGroup)o.traverseVisible(m=>{if(m.material?.transparent)m.layers.set(0)})})
 R.setRenderTarget(null);R.render(S,C)
}
const sphere=new T.SphereGeometry(1,56,36)
function m(p,geo,c,x,y,z){return add(p,new T.Mesh(geo,mat[c]),x,y,z)}
function B(p,c,x,y,z,a,h=a,w=a){let o=m(p,sphere,c,x,y,z);o.scale.set(a,h,w);return o}
function Q(p,c,x,y,z,a,h,w,r=.05){return m(p,new RoundedBoxGeometry(a,h,w,r>.8?18:r>.14?7:3,r),c,x,y,z)}
function D(p,c,x,y,z,a,h){return m(p,new T.CylinderGeometry(a,a,h,88),c,x,y,z)}
function ring(p,c,x,y,z,r,a){return m(p,new T.TorusGeometry(r,a,14,96),c,x,y,z)}
function shadow(p,x,y,z,w,h,alpha){let o=add(p,new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.005,.004,.007,'+alpha+'*pow(max(0.,1.-length(v-.5)*2.),2.));}'})),x,y,z);o.rotation.x=-PI/2;return o}
let floor=m(S,new T.PlaneGeometry(60,24),5,0,0,4);floor.rotation.x=-PI/2;floor.renderOrder=-1
let M=g(S),body=g(M,0,1.52),head=g(body,0,1.52)
shadow(M,0,.012,0,6,3.6,1.4);shadow(M,.9,.01,.68,6,2,.71).rotation.z=-.45
B(body,0,0,0,0,.79,.82,.61)
B(body,1,0,.65,-.18,.98,.54,.86)
Q(head,8,0,.11,0,2.41,2.16,1.98,.975)
Q(body,2,0,.01,.60,.033,1.02,.044)
Q(body,2,0,.44,.655,.105,.18,.04)
let arms=[],eyes=[],brows=[],legs=[]
for(let s of [-1,1]){
 let eye=B(head,3,s*.46,.025,.997,.118,.226,.045);eye.visible=false;eyes.push(eye)
 let brow=Q(head,2,s*.46,.48,.983,.33,.079,.073,.039);brows.push(brow)
 let leg=g(M,s*.39,.97);legs.push(leg)
 Q(leg,1,0,-.33,0,.61,.97,.6,.24)
 Q(leg,0,0,-.7,.12,.73,.51,1,.22)
 Q(leg,2,0,-.876,.12,.742,.088,1.02,.044)
 Q(leg,1,0,-.92,.12,.74,.1,1.01,.048)
 shadow(M,s*.39,.018,.1,2.4,2.5,1.6)
 let arm=g(body,s*.68,.38,0);arms.push(arm)
 B(arm,0,0,-.44,0,.294,.68,.3)
 D(arm,1,0,-.88,0,.27,.18);D(arm,2,0,-.935,0,.272,.02)
 B(arm,1,0,-1.17,0,.291,.32,.29);B(arm,1,-s*.2,-1.1,.16,.122,.16,.126)
 D(body,1,s*.29,.31,.6,.039,.58);D(body,2,s*.29,.05,.6,.043,.14)
}
let phone=g(body,0,.18,1.25)
Q(phone,2,0,0,0,.90,1.48,.135,.065);Q(phone,1,0,0,.058,.75,1.28,.07,.034)
for(let j=0;j<2;j++)D(phone,4,.21,.464-.23*j,.115,.103,.05).rotation.x=PI/2
floor.visible=false
// Stitched hood, cuffs, laces, badge and curved eyebrows.
for(let j=0;j<2;j++){
 let s=j*2-1
 let old=brows[j];old.visible=false
 let q=g(head,s*.46,.46,.929);q.rotation.y=s*.26;q.rotation.x=-.26;brows[j]=q
 tube(q,2,[[-.161,0,-.003],[0,-.026,.012],[.161,0,-.003]],.037)
 for(let a of [-1,1])B(q,2,a*.161,0,-.003,.037)
 let L=legs[j]
 for(let k=0;k<4;k++)Q(L,1,0,-.47-k*.036,.32+k*.066,.37,.03,.042,.015).rotation.z=s*.09
 Q(L,2,s*.226,-.58,.531,.054,.13,.027).rotation.z=-s*.43
 tube(body,0,[[s*.83,.63,-.45],[s*.87,.54,.12],[s*.63,.47,.5],[s*.19,.54,.633]],.13)
 tube(body,1,[[s*.18,-.51,.432],[s*.38,-.35,.475],[s*.54,-.26,.397]],.024)
 for(let k=0;k<4;k++)D(arms[j],1,0,-.829-k*.035,0,.277,.013)
}
for(let j=0;j<14;j++)Q(body,2,0,-.42+j*.056,.609,.063,.013,.017,.006)
Q(phone,2,0,-.04,.1,.15,.15,.016).rotation.z=.785
// Reflections of the phone and warm light on hands.
let screenLight=new T.Sprite()
function glow(p,x,y,z,r,col){
 let cv=document.createElement('canvas');cv.width=cv.height=128;let d=cv.getContext('2d'),h=d.createRadialGradient(64,64,0,64,64,64)
 h.addColorStop(0,'#ffffffad');h.addColorStop(.32,'#ffffff51');h.addColorStop(1,'#ffffff00');d.fillStyle=h;d.fillRect(0,0,128,128)
 let o=add(p,new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cv),transparent:true,color:col,blending:T.AdditiveBlending,depthWrite:false})),x,y,z);o.scale.set(r,r,1)
}
function cam(x,y,z,a,h,w=0){C.position.set(x,y,z);C.lookAt(a,h,w);}
let props=[],stage=()=>{let o=g(S);props.push(o);return o}
let car=stage(),apt=stage(),watch=stage(),money=stage(),food=stage(),vault=stage()
function coin(p,x,y,z,r=.55){
 let a=g(p,x,y,z)
 D(a,2,0,0,0,r,.13);ring(a,2,0,.067,0,r*.86,.018).rotation.x=PI/2
 for(let s of [-1,1])Q(a,2,s*.083,.084,0,.09,.039,.35,.018).rotation.y=.4
 return a
}
let cash=Array.from({length:36},()=>coin(money,0,0,0))
shadow(money,0,.01,0,8,4,.99)
let wheels=[]
shadow(car,0,.012,0,9,5,1.5)
function hull(c,sections){
 let a=[],index=[]
 for(let [x,y,h,w] of sections){
 for(let j=0;j<48;j++){
 let t=j*PI/24,round=v=>Math.sign(v)*abs(v)**.57
 a.push(x,y+h*round(cos(t)),w*round(sin(t)))
 let k=a.length/3-1,n=j==47?k-47:k+1
 if(k>=48)index.push(k-48,n-48,k,k,n-48,n)
 }}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.setIndex(index);geo.computeVertexNormals();m(car,geo,c,0,0,0)
}
hull(2,[[-2.69,.68,.01,.01],[-2.64,.71,.32,.91],[-2.38,.69,.42,1.11],[-1.71,.76,.51,1.15],[-.83,.67,.433,1.1],[.44,.655,.404,1.08],[1.66,.68,.48,1.16],[2.39,.581,.333,1.095],[2.71,.504,.303,.9],[2.72,.51,0,0]])
hull(4,[[-2.02,1,.01,.01],[-1.71,1.03,.195,.88],[-1.05,1.16,.478,.91],[-.68,1.21,.538,.896],[.06,1.23,.525,.88],[.43,1.19,.428,.885],[1.32,1,.035,.86],[1.35,1,0,0]])
Q(car,1,2.694,.454,0,.096,.415,1.78,.047)
for(let k=0;k<5;k++)Q(car,4,2.758,.311+.069*k,0,.035,.026,1.43,.01)
Q(car,1,0,.186,0,5.35,.115,2.12,.05)
for(let s of [-1,1]){
 tube(car,2,[[-1.93,1.11,.95*s],[-.75,1.731,.65*s],[.24,1.697,.63*s],[1.37,1.08,.894*s]],.041)
 Q(car,1,-.72,1.343,.891*s,.064,.573,.08,.03).rotation.z=-.24
 B(car,1,.76,1.165,1.115*s,.184,.088,.13)
 tube(car,6,[[2.25,.929,1.002*s],[2.51,.827,.87*s],[2.64,.813,.47*s]],.042)
 glow(car,2.6,.859,.797*s,1.54,0x94d7ff)
 tube(car,1,[[-1,.47,1.062*s],[-.55,.45,1.088*s],[1.13,.61,1.108*s]],.044)
 Q(car,1,-.51,.965,s*1.036,.26,.038,.053)
 for(let j of [-1,1]){
 let wheel=g(car,j*1.64,.52,s*1.073)
 let rotor=g(wheel);rotor.rotation.y=s<0?PI:0
 wheel.scale.setScalar(.885);wheels.push(wheel)
 for(let [r,z,c] of [[.6,0,1],[.447,.114,0],[.39,.126,1],[.1,.164,2]])D(rotor,c,0,0,z,r,.16).rotation.x=PI/2
 ring(rotor,2,0,0,.219,.416,.017)
 for(let k=0;k<10;k++){let spoke=g(rotor);spoke.rotation.z=k*PI/5;Q(spoke,2,.028,.219,.223,.035,.373,.026,.011).rotation.z=-.22}
 shadow(car,j*1.64,.016,s*1.13,2.7,1.6,1.4)
 }}
shadow(apt,0,.01,0,8,4,1.4)
let levels=[]
for(let j=0;j<6;j++){
 let level=g(apt);levels.push(level)
 Q(level,1,0,.35,0,2.55,.69,1.76)
 Q(level,2,0,.68,0,2.75,.055,1.96)
 for(let k=0;k<4;k++)Q(level,rnd()>.38?3:4,k*.58-.87,.34,.886,.36,.42,.025)
 for(let s of [-1,1])Q(level,3,s*1.28,.34,0,.04,.44,1.22)
}
shadow(watch,0,.01,0,6,3,1.28)
for(let [c,r,z] of [[2,1.45,0],[1,1.351,.04]])D(watch,c,0,1.47,z,r,.34).rotation.x=PI/2
for(let j=0;j<12;j++){let t=j*PI/6;Q(watch,2,1.16*sin(t),1.47+1.16*cos(t),.23,.049,.19,.03).rotation.z=-t}
let hands=[g(watch,0,1.47,.26),g(watch,0,1.47,.3)]
Q(hands[0],6,0,.48,0,.045,1.1,.04);Q(hands[1],2,0,.31,0,.083,.77,.04);B(watch,2,0,1.47,.36,.09)
let bag=[]
for(let j=0;j<3;j++){
 let z=g(food,1.5*(j-1),0,j==1?.56:0);bag.push(z);shadow(z,0,.01,0,3,2,.99)
 Q(z,j==1?2:1,0,.91,0,1.46,1.82,.85,.08)
 for(let s of [-1,1])ring(z,j==1?1:2,0,1.83,s*.23,.39,.045)
 Q(z,j==1?1:2,0,.87,.44,.43,.43,.034).rotation.z=.785
}
shadow(vault,0,.01,0,7,4,1.2)
Q(vault,0,0,1.32,0,2.92,2.64,2.1,.22)
Q(vault,1,0,1.32,1.04,2.52,2.24,.15,.075)
Q(vault,1,0,2.644,0,1.26,.04,.21)
let knob=g(vault,0,1.32,1.17)
ring(knob,2,0,0,0,.72,.068);B(knob,2,0,0,0,.18)
for(let j=0;j<3;j++)Q(knob,2,0,0,0,.098,1.54,.08).rotation.z=j*PI/3
let saved=coin(vault,0,4,0,.46)
let key=stage()
let bow=ring(key,2,0,.81,0,.554,.126)
Q(key,2,0,-.583,0,.224,1.83,.199,.05)
for(let j=0;j<3;j++)Q(key,2,.148,-1.405+j*.23,0,j==1?.29:.46,.135,.179,.02)
let tag=g(key,.57,1.03,.01);ring(tag,2,0,0,.03,.31,.041).rotation.y=1.06
let leather=g(tag,.224,0,.188)
Q(leather,1,0,-.754,0,.747,1.63,.16,.08);Q(leather,2,0,-.89,.095,.28,.28,.025,.015).rotation.z=.785
ring(leather,2,0,-.1,.08,.078,.015)
for(let j=0;j<60;j++){
 let tick=g(watch,0,1.47,.216);tick.rotation.z=PI*j/30
 Q(tick,2,0,1.279,0,.011,.043,.012,.005)
}
ring(watch,2,0,1.47,.224,1.31,.018)
ring(watch,2,0,1.47,.224,.91,.006)
let second=g(watch,0,1.47,.357);Q(second,2,0,.422,0,.017,1.42,.016,.005)
for(let i=0;i<3;i++){
 let h=bag[i];Q(h,1,0,1.83,0,1.32,.013,.67)
 for(let s of [-1,1]){Q(h,i==1?1:2,0,.126,s*.429,1.33,.017,.012);for(let k of [-1,1])D(h,2,k*.37,1.646,.434,.043,.023).rotation.x=PI/2}
}
for(let j=0;j<8;j++)D(vault,2,1.063*(j%2?1:-1),.45+.47*Math.floor(j/2),1.16,.046,.033).rotation.x=PI/2
ring(vault,2,0,1.32,1.129,.871,.028)

function draw(t){
 let i=[3.55,6.94,9.35,12.7,15.7,19.6,22.5,26.4,28.55,30.93,33.52,35.35,37.67,40,41.43,44.01,47,49.55,53.7,55.18,57.92,61.1].findIndex(x=>x>t)
 let start=[0,3.55,6.94,9.35,12.7,15.7,19.6,22.5,26.4,28.55,30.93,33.52,35.35,37.67,40,41.43,44.01,47,49.55,53.7,55.18,57.92][i],u=t-start
 for(let p of props)p.visible=false
 M.visible=[0,1,2,3,5,11,14,15,16,21].includes(i)
 let sad=i<=2||i==11||i==16,look=i<=2||i==15||i==16
 phone.visible=look
 let down=i==0?1-e((u-2.83)*1.36):i==1?.15:i==2?e(u*1.4):i==15?.67:i==16?.93:0
 let breath=.049*sin(t*3.3),lift=i==5?e(u*1.2):0
 M.position.set(0,0,0);M.rotation.y=.16*sin(t*1.84)+(i==21?.6*e(u*.58):0)
 body.position.y=1.52+breath
 head.rotation.set(.38*down-.06+.042*cos(t*3),.15*sin(t*2)+lift*.39,(sad?.105:-.07)*cos(t*2.33))
 phone.position.y=.02+down*.18+.037*sin(t*4);phone.rotation.x=-.12*down
 for(let j=0;j<2;j++){
 let s=2*j-1
 arms[j].rotation.set(look?-1.24-.16*down:-.19+.12*cos(t*3+s),look?s*.155:0,look?0:s*(.24+.12*sin(t*3)+lift*(j?1.78:.22)+(i==11||i==14?.75*e(u*2):0)))
 eyes[j].scale.y=(sad?.228:.18)*(.07+.93*cl(abs(sin(t*1.13+.42))*12))
 brows[j].rotation.z=s*(sad?-.48:.06)+.14*sin(t*3);brows[j].position.y=.47+.056*sin(t*4+s)
 }
 if(i==0)cam(3.1-u*.69,3.27,8.68-.56*u,0,2.56)
 if(i==1)cam(-1.64+.33*u,3.44,6.95-.37*u,0,3.1)
 if(i==2)cam(.72+u*.69,4.7,9.57+u*.8,0,2.39)
 if(i==3||i==5||i==11||i==14||i==21)cam(-2.65+u*.87,2.13+u*.24,(i==21?9.97+u*.48:10.8-u*.35),0,i==21?2.63:2.49)
 if(i==15||i==16)cam((i==16?-1:1)*(2.45-u*.5),3.62,8.2-.47*u,0,2.51)
 if([4,12,19,20].includes(i)){
 money.visible=true
 let loss=i==12, count=i==4?18:i==19?12:36
 cash.forEach((o,j)=>{
 o.visible=j<count
 let row=Math.floor(j/3),s=j%3-1, q=e((u-.048*j)*3.34)
 if(loss)q=1-e((u-(35-j)*.046)*2.3)
 o.position.set(s*1.19+.034*sin(j),.082+row*.151+(1-q)*6.6,s==0?.6:0)
 o.rotation.set((1-q)*2.8,j*.28+t*.1,0)
 })
 cam(2.46-u*1.05,3.48-u*.38,10.9-u*.47,0,1.4)
 }
 if(i==6||i==7||i==17){
 car.visible=true;let travel=i==7?0:1-e(u*.78)
 car.position.x=-6*travel;car.rotation.y=i==17?-.25:-.47
 wheels.forEach(o=>o.rotation.z=travel*11)
 if(i==7)cam(6.75-u*.62,1.71+u*.2,6.9+u*1.09,.98,1.25)
 else cam(6.27-u*.72,2.33-.27*u,15.2-u*.46,0,2.36)
 }
 if(i==8||i==10){
 apt.visible=true;levels.forEach((l,j)=>l.position.y=.704*j-(i==8?(1-e((u-.12*j)*1.75))*5:0))
 cam(-4+u*1.63,i==8?2.56:5.31,11.86-u*.38,0,2.35)
 }
 if(i==9){watch.visible=true;hands[0].rotation.z=-2*PI*e(u/2.26);hands[1].rotation.z=-1.1+hands[0].rotation.z/12;cam(2.6-u*1.52,2.73,9.72-u*.48,0,1.73)}
 if(i==13){food.visible=true;bag.forEach((o,j)=>{o.position.y=4*(1-e((u-j*.41)*2.2));o.rotation.y=.38*sin(u*3+j)});cam(-2+u*1.35,3.64,13.35,0,1.61)}
 if(i==18){watch.visible=false;vault.visible=true;saved.position.y=5.12-3.37*((u*.94)%1)**2;saved.rotation.set(PI/2,t*3,0);knob.rotation.z=u*2;cam(3.5-u*1.37,5.83-u*.44,10.96-u*.36,0,2.37)}
 if(i==3||i==5||i==11||i==14||i==21){
 let walk=i==21?0:1-e(u/1.2)
 M.position.x=-1.26*(1-e(u/1.2))*(i==21?0:1)
 M.position.y=.087*abs(sin(u*7.3))*walk
 M.rotation.y+=walk*.92
 legs.forEach((o,j)=>o.rotation.x=walk*(2*j-1)*.56*sin(u*7.3))
 arms.forEach((o,j)=>o.rotation.x+=walk*(1-2*j)*.5*sin(u*7.3))
 if(i==21){M.rotation.y=-1.46*e(u/2.2);head.rotation.x=-.24*e(u);head.rotation.y=-.47*sin(u)}
 }else legs.forEach(o=>o.rotation.x=0)
 if(i==8||i==10){
 apt.visible=false;key.visible=true;key.position.set(.16,1.97+sin(u*3)*.146,.1);key.rotation.set(.1,.84*sin(u*1.8),.3*sin(u*3.61));leather.rotation.z=.18+.36*sin(u*4.7)
 cam(i==8?-1.6+u:2.92-u,2.47,i==8?10-u:8+u,0,2.48)}
 second.rotation.z=-t*3
 let idx=([6,7,17].includes(i)?1:[8,9,10].includes(i)?2:i>=19?3:0)
 bg=plates[idx];S.background=bg
 let span=idx==3?.83:.935
 bg.repeat.set(span*.5625,span);bg.offset.set([.105,.185,.215,.018][idx]+.042*C.position.x/C.position.z+.021*sin(t*.77),idx==3?.165:idx==0?.058:.035)
 renderScene()}
function shot(t){draw(t);return R.domElement.toDataURL('image/jpeg',.97)}
