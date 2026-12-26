import * as T from 'three';

const colors=[0xfff2d9,0xe6c8b2,0xedb6b0,0x984c45,0xffede1,0x9bb7a4,
  0xc4d9df,0x63829b,0x36455e,0xeee3d1,0xc89366,0x89756d,0x56505e];

// Cross-sections run down from the rail. Each row describes the drop,
// half-thickness, half-width across the shoulders and offset along Z.
function fabric(rows,sides,phase,folds=0){
  const vertices=[],indices=[];
  for(const [i,[drop,rx,rz,z=0]] of rows.entries()){
    const t=i/(rows.length-1);
    for(let j=0;j<sides;j++){
      const a=j*2*Math.PI/sides, u=Math.cos(a), v=Math.sin(a);
      const pleat=Math.sin(v*10+phase+t*.8);
      const edge=folds*t*t*(.007*pleat+.005*Math.cos(4*a+phase));
      const x=rx*(Math.sign(u)*Math.abs(u)**.65+folds*t*(.23*pleat+.16*Math.sin(phase)));
      vertices.push(x,-drop+edge,z+rz*v);
      if(i){
        const p=i*sides+j, q=i*sides+(j+1)%sides;
        indices.push(p-sides,q-sides,p, p,q-sides,q);
      }
    }
  }
  const end=(rows.length-1)*sides;
  for(let j=1;j<sides-1;j++)indices.push(0,j+1,j,end,end+j,end+j+1);
  const geo=new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(vertices.length/3*2),2));
  geo.computeVertexNormals();
  return geo;
}

// A small hook curls over the 24 mm rail and descends to the hanger.
function hook(){
  const points=[];
  for(let i=0;i<=10;i++){
    const a=Math.PI*(1.12-1.62*i/10);
    points.push(new T.Vector3(0,.015*Math.sin(a),.015*Math.cos(a)));
  }
  points.push(new T.Vector3(0,-.031,0),new T.Vector3(0,-.06,0));
  return new T.TubeGeometry(new T.CatmullRomCurve3(points),15,.003,5);
}

export function hangClothes({add},x,railY,width,length,seed=0){
  const count=Math.max(1,Math.round(width*11.5)), pitch=width/count;
  const long=length>.9, wire=hook();
  for(let i=0;i<count;i++){
    const n=i+seed*5, phase=n*2.4;
    const center=x+(i+.5)*pitch-width/2;
    const color=colors[n%colors.length], striped=n%5===2, dress=long&&n%3!==0;
    const hem=length-(.024+.054*(1+Math.sin(phase)));
    const shoulder=.167+.008*Math.sin(n*1.35);
    const thickness=.022+.004*Math.cos(phase);
    function piece(geo,tone=color){
      // A small twist keeps the hems from lining up like rigid panels.
      geo.rotateY(.21+.038*Math.sin(n*1.7));
      if(pitch<.082)geo.scale(pitch/.082,1,1);
      add(geo,center,railY,0,tone);
    }
    piece(wire.clone(),0x968776);
    piece(fabric([[.05,.008,.009],[.061,.009,.029],[.104,.006,.145]],8,phase),0xc69c70);
    piece(fabric([[.077,.017,.052],[.092,.021,.078],[.129,.024,shoulder],
      [.159,.025,shoulder+.009],[.27,thickness,shoulder-.006],
      [dress?.41:hem*.68,thickness,dress?.123:.151],
      [hem-.02,thickness,dress?.206:shoulder],[hem,thickness*.88,dress?.206:shoulder]
    ],16,phase,1));
    const trim=striped?0xfff3dd:color;
    piece(fabric([[.065,.02,.051],[.084,.023,.062]],10,phase),trim);
    if(dress)piece(fabric([[.393,.031,.136],[.424,.032,.134]],12,phase),0xb28b62);
    for(const side of [-1,1]){
      const cuff=n%3===0?Math.min(hem-.03,.648):.302+.028*Math.sin(phase);
      const reach=side*(shoulder+.012);
      piece(fabric([[.114,.013,.023,side*(shoulder-.024)],
        [.155,.022,.042,side*(shoulder+.002)],
        [cuff*.5+.082,.021,.038,reach],[cuff,.018,.033,reach]
      ],8,phase,.38));
      piece(fabric([[cuff-.024,.021,.036,reach],[cuff+.003,.02,.035,reach]],8,phase),trim);
      if(striped)piece(fabric([[cuff-.062,.023,.04,reach],[cuff-.052,.023,.04,reach]],8,phase),trim);
    }
  }
  wire.dispose();
}
