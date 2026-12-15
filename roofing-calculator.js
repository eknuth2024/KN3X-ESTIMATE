/* Roofing takeoff: pure geometry and product coverage, never inferred image dimensions. */
(function(root){
  'use strict';
  const number=(v,name,positive=false)=>{if(v===''||v==null||!Number.isFinite(Number(v))||Number(v)<0||(positive&&Number(v)<=0))throw new Error(name);return Number(v);};
  function polygonArea(points){return Math.abs(points.reduce((sum,p,i)=>{const q=points[(i+1)%points.length];return sum+p[0]*q[1]-q[0]*p[1];},0))/2;}
  function simplePolygon(points){
    if(points.length<3)return false;
    const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    const on=(a,b,p)=>Math.abs(cross(a,b,p))<1e-9&&p[0]>=Math.min(a[0],b[0])&&p[0]<=Math.max(a[0],b[0])&&p[1]>=Math.min(a[1],b[1])&&p[1]<=Math.max(a[1],b[1]);
    for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
      if(j===i+1||(i===0&&j===points.length-1))continue;
      const a=points[i],b=points[(i+1)%points.length],c=points[j],d=points[(j+1)%points.length];
      if((cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b))return false;
    }
    return polygonArea(points)>1e-8;
  }
  function calculate(s){
    if(!s.facets?.length)throw new Error('facets');
    const waste=number(s.waste,'waste');if(waste>100)throw new Error('waste');
    const facets=s.facets.map(f=>{
      const pitch=number(f.pitch,'pitch');if(pitch>36)throw new Error('pitch');
      let ground;
      if(f.points?.length){
        if(!simplePolygon(f.points))throw new Error('polygon');
        number(s.imageWidth,'scale',true);number(s.imageHeight,'scale',true);
        const a=s.scale?.points;if(a?.length!==2)throw new Error('scale');
        const pixels=Math.hypot((a[1][0]-a[0][0])*s.imageWidth,(a[1][1]-a[0][1])*s.imageHeight);
        if(pixels<2)throw new Error('scale');
        const ftPerPixel=number(s.scale.feet,'scale',true)/pixels;
        ground=polygonArea(f.points.map(p=>[p[0]*s.imageWidth,p[1]*s.imageHeight]))*ftPerPixel*ftPerPixel;
      }else ground=number(f.length,'dimensions',true)*number(f.width,'dimensions',true);
      const area=ground*Math.hypot(1,pitch/12);
      if(!Number.isFinite(area)||area<=0)throw new Error('dimensions');
      return {...f,ground,area};
    });
    const area=facets.reduce((v,f)=>v+f.area,0),orderArea=area*(1+waste/100);
    const coverage=number(s.coverage,'coverage',true),underlay=number(s.underlay,'underlay',true);
    const round=v=>Math.round(v*10000)/10000;
    const lines=[{key:s.material==='metal'?'metal':'shingle',qty:s.material==='metal'?round(orderArea):Math.ceil(orderArea/coverage),unit:s.material==='metal'?'sqft':'bundle'},
      {key:'underlay',qty:Math.ceil(orderArea/underlay),unit:'roll'},
      {key:'labor',qty:round(area/100),unit:'square'}];
    if(s.layers!==''&&Number(s.layers)>0)lines.push({key:'tearoff',qty:round(area/100*number(s.layers,'layers')),unit:'square'});
    for(const key of ['starter','drip','ridge','valley','flashing','barrier']){const qty=s[key]===''||s[key]==null?0:number(s[key],key);if(qty)lines.push({key,qty,unit:'linft'});}
    for(const key of ['boots','vents','decking','disposal']){const qty=s[key]===''||s[key]==null?0:number(s[key],key);if(qty)lines.push({key,qty,unit:key==='decking'?'sqft':'each'});}
    const panelWidth=s.material==='metal'?coverage/12:null;
    const panels=s.material==='metal'?facets.filter(f=>!f.points?.length).map(f=>({name:f.name,count:Math.ceil(Number(f.width)/panelWidth),length:Number(f.length)*Math.hypot(1,Number(f.pitch)/12)})):[];
    return {area,orderArea,squares:area/100,facets,lines,panels};
  }
  const api={calculate,polygonArea,simplePolygon};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.KN3XRoofMath=api;
})(typeof window!=='undefined'?window:globalThis);