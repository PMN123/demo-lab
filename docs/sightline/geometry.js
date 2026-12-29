// Port of Sightline Desktop's Engine.kt and Band.kt. Metres, Y up, screen at Z = 0.
'use strict';
const Sightline = (() => {
  const rooms = [
    {name:'Film night', lectern:1.39, camera:1.78, depth:2.83, start:[175,-180,0]},
    {name:'Club talk', lectern:1.67, camera:1.48, depth:2.36, start:[165,-60,120]},
    {name:'Demo day', lectern:1.82, camera:1.62, depth:2.62, start:[155,40,-100]}
  ];
  const levels = [100,115,130,145];
  const stops = [[145,285,10],[-280,280,20],[-280,280,20]];
  const seat = i => 'ABC'[Math.floor(i/4)] + (i%4+1);
  const eye = (i,h) => [(i%4-1.5)*1.38,h/100,3.75+Math.floor(i/4)*1.3];
  const targets = h => Array.from({length:21},(_,i)=>[(i%7-3)*.38,h/100+(Math.floor(i/7)-1)*.16,0]);
  const band = h => [-1.275,1.275,h/100-.25,h/100+.25];
  function obstacles(room,[,l,c]) {
    return [
      {name:'Lectern',low:[l/100-.45,.2,.91],high:[l/100+.45,room.lectern,1.53]},
      {name:'Camera',low:[c/100-.22,0,room.depth-.21],high:[c/100+.22,room.camera,room.depth+.21]}
    ];
  }
  function contact(from,to,{low,high}) {
    let enter=0, exit=1;
    for (let i=0;i<3;i++) {
      const delta=to[i]-from[i];
      if (Math.abs(delta)<1e-12) {
        if (from[i]<low[i]-1e-10 || from[i]>high[i]+1e-10) return null;
      } else {
        const a=(low[i]-from[i])/delta, b=(high[i]-from[i])/delta;
        enter=Math.max(enter,Math.min(a,b));
        exit=Math.min(exit,Math.max(a,b));
        if (enter>exit+1e-10) return null;
      }
    }
    return Math.min(1,Math.max(0,enter));
  }
  // At depth fraction t, rays to the entire caption fill a rectangle. All six
  // closed face inequalities must hold at the same t. Tangency counts.
  function intersects([x,y,z],[l,r,b,u],{low,high}) {
    let lo=0, hi=1;
    function clip(a,c) {
      if(Math.abs(a)<1e-12) return c>=-1e-10;
      if(a>0) hi=Math.min(hi,c/a); else lo=Math.max(lo,c/a);
      return lo<=hi+1e-11;
    }
    return clip(-z,high[2]-z)&&clip(z,z-low[2])&&clip(l-x,high[0]-x)
      &&clip(x-r,x-low[0])&&clip(b-y,high[1]-y)&&clip(y-u,y-low[1]);
  }
  function inspect(room,layout,height,strip=false) {
    const boxes=obstacles(room,layout), points=targets(layout[0]), area=band(layout[0]);
    const views=Array.from({length:12},(_,i)=>{
      const from=eye(i,height);
      const rays=points.map(to=>{
        let hit=null,t=1;
        for(const box of boxes){
          const d=contact(from,to,box);
          if(d!==null && (!hit || d<t)){hit=box.name;t=d;}
        }
        return {to,hit,end:from.map((v,k)=>v+t*(to[k]-v))};
      });
      const blocked=rays.filter(ray=>ray.hit);
      const extra=strip&&!blocked.length ? boxes.find(box=>intersects(from,area,box)) : null;
      const cause=extra ? extra.name : [...new Set(blocked.map(ray=>ray.hit))].join(' + ');
      return {from,rays,blocked:blocked.length,clear:!cause,cause};
    });
    return {boxes,views,clear:views.filter(v=>v.clear).length};
  }
  // Reuse each box's bit mask for all layouts sharing its height and offset.
  function recommend(room,base,height,strip=false) {
    const cache=new Map(), options=[[base,0,0]];
    function masks(layout,id) {
      const key=[id,layout[0],layout[id+1]].join(',');
      if(!cache.has(key)){
        const box=obstacles(room,layout)[id], pts=targets(layout[0]), area=band(layout[0]);
        cache.set(key,Array.from({length:12},(_,i)=>{
          const from=eye(i,height);
          let mask=0;
          pts.forEach((pt,k)=>{if(contact(from,pt,box)!==null)mask|=1<<k});
          if(!mask&&strip&&intersects(from,area,box)) mask=1<<21;
          return mask;
        }));
      }
      return cache.get(key);
    }
    function add(layout,start,count,travel) {
      for(let k=start;k<3;k++){
        const [min,max,step]=stops[k];
        for(let x=min;x<=max;x+=step) if(x!==base[k]){
          const copy=layout.slice(), distance=travel+Math.abs(x-base[k]);
          copy[k]=x; options.push([copy,count+1,distance]);
          if(!count) add(copy,k+1,1,distance);
        }
      }
    }
    add(base,0,0,0);
    options.sort((a,b)=>a[1]-b[1]||a[2]-b[2]);
    let best=base,score=Infinity;
    for(const [layout] of options){
      const a=masks(layout,0),b=masks(layout,1);
      let value=0;
      for(let i=0;i<12;i++){
        let bits=a[i]|b[i];
        if(bits)value+=253; // More than all 252 sample points in the room.
        bits&=(1<<21)-1;
        while(bits){value++;bits&=bits-1;}
      }
      if(value<score){best=layout;score=value;}
      if(!score)break;
    }
    return best;
  }
  return {rooms,levels,stops,seat,contact,intersects,inspect,recommend};
})();
if(typeof module!=='undefined') module.exports=Sightline;
