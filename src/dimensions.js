import {axes,balconyEnd,utility,zones} from './plan.js';

// The utility balcony projects beyond the left end of the 8.40 m bottom chain.
const leftEdge=utility.left,rightEdge=axes.bottom.at(-1);

// Keep all dimensions tied to wall axes. The projecting terrace is
// deliberately outside the drawing's 11.80 m dimension.
export function topScale(w,h){
  const top=w<720?106:96, bottom=64;
  const depth=balconyEnd-axes.left[0],width=rightEdge-leftEdge;
  const scale=Math.max(1,Math.min((w-96)/width,(h-top-bottom)/depth));
  return {scale,centerX:(leftEdge+rightEdge)/2,centerZ:balconyEnd-depth/2-(top-bottom)/2/scale};
}

export function dimensions(svg,w,h,x,z,scale){
  const X=t=>w/2+(t-x)*scale,Z=t=>h/2+(t-z)*scale;
  const left=X(leftEdge),right=X(rightEdge);
  const top=Z(axes.left[0]),bottom=Z(balconyEnd);
  const chain=w>620 && scale>=34 && bottom<h-54 && top>88 && left>88 && right<w-88;
  const reserved=[];
  let paths='',labels='';
  function measure(values,vertical,offset,total=false){
    const points=values.map(vertical?Z:X);
    const p=points[0],q=points.at(-1);
    const xy=(u,v)=>vertical?v+' '+u:u+' '+v;
    if(p<6||q>(vertical?h:w)-6||offset<14||offset>(vertical?w:h)-14)return;
    paths+='M'+xy(p,offset)+'L'+xy(q,offset);
    for(const u of points) paths+='M'+xy(u-3,offset+4)+'L'+xy(u+3,offset-4);
    for(let i=1;i<points.length;i++){
      const u=(points[i-1]+points[i])/2;
      const number=(values[i]-values[i-1]).toFixed(2)+(total?' m':'');
      const tx=vertical?offset:u,ty=vertical?u:offset;
      labels+='<text transform="translate('+tx+' '+ty+') rotate('+(vertical?-90:0)+')" class="'+(total?'total':'segment')+'">'+number+'</text>';
    }
    reserved.push(vertical?{left:offset-11,right:offset+11,top:p-5,bottom:q+5}:
      {left:p-5,right:q+5,top:offset-11,bottom:offset+11});
  }
  if(chain){
    measure([utility.left,...axes.top],false,top-17);
    measure(axes.bottom,false,bottom+16);
    measure(axes.left,true,left-24);
    measure(axes.right,true,right+24);
  }
  measure([axes.left[0],axes.left.at(-1)],true,left-(chain?54:21),true);
  measure([axes.bottom[0],axes.bottom.at(-1)],false,bottom+(chain?40:18),true);
  svg.innerHTML='<path d="'+paths+'"/>'+labels;
  return reserved;
}

// Fit the irregular footprint to the available viewport. In camera space a
// point at depth k fills a half-width of (distance - k) * tan(fov/2) * aspect.
// Intersect the bounds from both sides to find the closest uncropped view.
export function wholePose(w,h,low=false){
  const rad=Math.PI/180;
  const a=(w<h*.9?15:24)*rad,b=(low?24:w<h*.9?55:46)*rad;
  const sa=Math.sin(a),ca=Math.cos(a),sb=Math.sin(b),cb=Math.cos(b);
  const tan=Math.tan(17*rad);
  const top=Math.min(h*.22,w<720?97:74),bottom=Math.min(h*.14,w<720?60:42);
  const pad=Math.min(w*.075,50);
  const horizontal=tan*(w-2*pad)/h,upper=tan*(1-2*top/h),lower=tan*(1-2*bottom/h);
  let left=Infinity,right=-Infinity,high=-Infinity,base=Infinity;
  for(const [,x0,z0,x1,z1] of zones){
    for(const x of [x0,x1])for(const z of [z0,z1])for(const y of [-.24,2.1]){
      const r=x*sa+(z-1)*ca;
      const u=x*ca-(z-1)*sa,v=(y-.84)*cb-r*sb,k=(y-.84)*sb+r*cb;
      left=Math.min(left,u-horizontal*k);right=Math.max(right,u+horizontal*k);
      high=Math.max(high,v+upper*k);base=Math.min(base,v-lower*k);
    }
  }
  const d=Math.max((right-left)/(2*horizontal),(high-base)/(upper+lower));
  const x=(right+left)/2,y=(high+base+(lower-upper)*d)/2;
  return [x*ca-y*sa*sb,.84+y*cb,1-x*sa-y*ca*sb,a,b,d];
}
