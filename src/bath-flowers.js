import * as T from 'three';

// Local dimensions in millimetres, measured from the centre of the vase foot.
export function placeFlowers({box,ball,cyl,add},x,y,z){
  const pi=Math.PI,gold=0xe3b469;
  const put=(geo,color)=>add(geo.scale(.001,.001,.001),x,y,z,color);
  const profile=[[0,0],[51,0],[55,4],[56,10],[74,18],[85,31],[90,55],[88,74],[80,89],[63,103],[37,113],[27,123],[27,136],[23,137],[22,115],[0,114]];
  const vase=(points,color,start=0,arc=2*pi,segments=28)=>{
    const section=points.map(([r,h])=>new T.Vector2(r,h));
    put(new T.LatheGeometry(section,segments,start,arc).scale(.61,1,1),color);
  };
  vase(profile,0x161822);
  vase([[55.5,5],[56.5,9]],gold);
  vase([[27,133],[29,136],[29,139],[22,139],[22,134]],gold);
  // Slightly lighter glaze on the curved shoulder.
  vase(profile.slice(5,11).map(([r,h])=>[r+.9,h]),0x393e49,pi*1.25,.105,2);
  vase(profile.slice(6,10).map(([r,h])=>[r+.9,h]),0x494d56,pi*1.3,.028,1);
  cyl(x,y+.117,z,.021,.002,0x0c1217);
  box(x-.055,y+.073,z,.003,.021,.002,gold,0,0,.128);
  put(new T.TorusGeometry(10,1.65,5,18).rotateY(pi/2).translate(-56,54,0),gold);
  ball(x-.056,y+.054,z,.004,.005,.004,0xf6d7a2);

  function stem(start,bend,end,r=1.8){
    const curve=new T.QuadraticBezierCurve3(...[start,bend,end].map(p=>new T.Vector3(...p)));
    put(new T.TubeGeometry(curve,7,r,5,false),0x475c39);
    return curve;
  }
  function bud(p,r,color){
    put(new T.IcosahedronGeometry(r,0).translate(...p),color);
  }

  // Folded petals have two faces so the bouquet also reads from the reverse view.
  const leaf=[[0,0],[.28,-.8],[.52,-1],[.8,-.56],[1,0],[.8,.56],[.52,1],[.28,.8]];
  const petal=[[0,0],[.38,-.8],[.72,-1],[.98,-.6],[.94,0],[.98,.6],[.72,1],[.38,.8]];
  function blade([u,h,v],angle,length,width,color,depth=0,shape=petal){
    const c=Math.cos(angle),s=Math.sin(angle);
    const point=(a,b,fold=0)=>[u+depth*a+fold,h+c*length*a-s*width*b,v+s*length*a+c*width*b];
    const center=point(.49,0,shape===leaf?-5:width*.38);
    const rim=shape.map(([a,b])=>point(a,b));
    const vertices=[];
    for(let i=0;i<rim.length;i++){
      const p=rim[i],q=rim[(i+1)%rim.length];
      vertices.push(...center,...q,...p,...center,...p,...q);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2));
    geo.computeVertexNormals();
    put(geo,color);
  }
  const greens=[0x254e41,0x397058,0x537e53,0x1d463c];
  [
    [0,135,0,-1.02,143,22,12],[0,140,0,1.12,144,25,20],
    [4,137,0,-.44,192,19,29],[5,145,0,.25,178,20,28],
    [0,139,0,.73,195,19,39],[0,143,0,-.72,178,25,22],
    [-3,149,0,-1.5,104,22,-41],[-3,150,0,1.62,110,19,-33],
    [-4,148,0,.05,89,18,-49],[-16,201,-73,-1.38,78,20,-16],
    [-9,196,50,1.55,99,22,-15],[4,242,48,1.15,98,18,14]
  ].forEach(([u,h,v,a,l,w,d],i)=>blade([u,h,v],a,l,w,greens[i%4],d,leaf));

  const blue=[0x829ace,0xa1bdec,0x6e86bc,0xb1c4ee];
  const violet=[0xa590cc,0xc0ade7,0x7865a7,0xb29edc];
  function hydrangea(u,h,v,r,palette){
    stem([-4,117,0],[u,h-42,v*.54],[u,h,v],2.3);
    bud([u,h,v],r*.94,palette[2]);
    for(let i=0;i<15;i++){
      const angle=i*2.4,radial=Math.sqrt(i/15);
      const center=[u-r*Math.sqrt(1-radial**2),h+r*radial*Math.cos(angle),v+r*radial*Math.sin(angle)];
      for(let j=0;j<4;j++){
        blade(center,angle+j*pi/2,r*.36,r*.165,palette[(i+j%2)%4],-3);
      }
      bud(center,2.8,0xfce7c4);
    }
  }
  hydrangea(-19,248,-55,54,blue);
  hydrangea(-25,216,48,49,violet);

  const branch=stem([4,117,0],[17,414,-18],[-5,424,96],2.2);
  stem(branch.getPoint(.31).toArray(),[12,361,-25],[0,373,-87]);
  for(const [u,h,v,a,t] of [[-23,310,14,.26,.31],[-13,351,-43,-.22,.41],[-7,383,42,.31,.57],[-9,305,87,-.28,.28]]){
    stem(branch.getPoint(t).toArray(),[6,h-10,v],[u,h,v],1.35);
    const center=[u,h,v];
    for(const b of [0,-2.3,2.3])blade(center,a+b,34,13,0xeda9c3,-6);
    for(const b of [-1.26,1.26])blade(center,a+b,39,21,0xffdce3,-12);
    for(const b of [-.5,.5])blade([u-6,h,v],a+pi+b,17,8,0xc7527d,-9);
    bud([u-9,h,v],5,0xffcb78);
  }
  bud([-5,424,96],6,0xf9c4d2);
  bud([0,373,-87],7,0xe298b9);
  bud(branch.getPoint(.90).toArray(),7,0xffd6dc);
}
