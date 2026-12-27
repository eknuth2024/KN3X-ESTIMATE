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
  function measureFacets(s){
    if(!s.facets?.length)throw new Error('facets');
    return s.facets.map(f=>{
      const pitch=number(f.pitch,'pitch');if(pitch>36)throw new Error('pitch');
      const factor=Math.hypot(1,pitch/12);let ground,area;
      if(f.modelPoints?.length){
        if(!simplePolygon(f.modelPoints)||f.modelPoints.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>!Number.isFinite(v))))throw new Error('polygon');
        ground=polygonArea(f.modelPoints);area=ground*factor;
      }else if(f.points?.length){
        if(!simplePolygon(f.points))throw new Error('polygon');
        number(s.imageWidth,'scale',true);number(s.imageHeight,'scale',true);
        const a=s.scale?.points;if(a?.length!==2)throw new Error('scale');
        const pixels=Math.hypot((a[1][0]-a[0][0])*s.imageWidth,(a[1][1]-a[0][1])*s.imageHeight);
        if(pixels<2)throw new Error('scale');
        const ftPerPixel=number(s.scale.feet,'scale',true)/pixels;
        ground=polygonArea(f.points.map(p=>[p[0]*s.imageWidth,p[1]*s.imageHeight]))*ftPerPixel*ftPerPixel;
        area=ground*factor;
      }else {
        const length=number(f.length,'dimensions',true),width=number(f.width,'dimensions',true);
        const flat=f.shape==='triangle'?length*width/2:f.shape==='trapezoid'?length*(width+number(f.topWidth,'dimensions'))/2:length*width;
        area=f.basis==='surface'?flat:flat*factor;ground=f.basis==='surface'?flat/factor:flat;
      }
      if(!Number.isFinite(area)||area<=0)throw new Error('dimensions');
      return {...f,ground,area};
    });
  }
  function createTee(b,length,width,pitch){
    const branchWidth=number(b.branchWidth,'tee-width',true),depth=number(b.branchDepth,'tee-depth',true),q=branchWidth/2,half=width/2;
    const offset=b.branchOffset===''||b.branchOffset==null?(length-branchWidth)/2:number(b.branchOffset,'tee-offset');
    const equalRidge=b.teeEqualRidge!=='0',rise=half*pitch/12;
    const branchPitch=equalRidge?rise*12/q:pitch,branchRise=q*branchPitch/12;
    if(branchPitch>36)throw new Error('branch-pitch');
    if((!equalRidge&&branchWidth>width)||branchWidth>=length)throw new Error('tee-width');
    if(depth<q)throw new Error('tee-depth');
    if(offset<=0||offset+branchWidth>=length)throw new Error('tee-offset');
    const left=offset,right=offset+branchWidth,center=offset+q,outer=width+depth,join=equalRidge?half:width-q,hipPeak=outer-q;
    const factor=Math.hypot(1,pitch/12),diagonal=Math.hypot(q,q,branchRise);
    const clean=points=>points.filter((p,i)=>{const prev=points[(i+points.length-1)%points.length];return p[0]!==prev[0]||p[1]!==prev[1];});
    const north=[[0,0],[length,0],[length,half],[0,half]];
    const southLeft=clean([[0,half],[center,half],[center,join],[left,width],[0,width]]);
    const southRight=clean([[center,half],[length,half],[length,width],[right,width],[center,join]]);
    const south=clean([[0,half],[length,half],[length,width],[right,width],[center,join],[left,width],[0,width]]);
    const wingLeft=[[left,width],[center,join],[center,hipPeak],[left,outer]];
    const wingRight=[[center,join],[right,width],[right,outer],[center,hipPeak]];
    const endHip=[[left,outer],[center,hipPeak],[right,outer]];
    const planes=[{plan:north,slopeX:false,pitch},...((equalRidge||q===half)?[{plan:southLeft,slopeX:false,pitch},{plan:southRight,slopeX:false,pitch}]:[{plan:south,slopeX:false,pitch}]),{plan:wingLeft,slopeX:true,pitch:branchPitch},{plan:wingRight,slopeX:true,pitch:branchPitch},{plan:endHip,slopeX:false,pitch:branchPitch}];
    const facets=planes.map((f,i)=>({name:'F'+(i+1),shape:'polygon',length:'',width:'',topWidth:'',pitch:String(f.pitch),basis:'horizontal',modelPoints:f.plan,plan:f.plan,slopeX:f.slopeX}));
    const edge=(a,b,type='eave',slope=1)=>({points:[a,b],type,factor:slope});
    const sides=[edge([0,0],[length,0]),edge([0,width],[left,width]),edge([right,width],[length,width]),edge([left,width],[left,outer]),edge([left,outer],[right,outer]),edge([right,outer],[right,width])];
    for(const x of [0,length])for(const [y1,y2] of [[0,half],[half,width]])sides.push(edge([x,y1],[x,y2],'rake',factor));
    const boundary=[[0,0],[length,0],[length,width],[right,width],[right,outer],[left,outer],[left,width],[0,width]];
    const valleys=[[[left,width],[center,join]],[[right,width],[center,join]]];
    const ridges=[[[0,half],[length,half]],[[center,join],[center,hipPeak]]],hipLines=[[[left,outer],[center,hipPeak]],[[right,outer],[center,hipPeak]]];
    const ground=length*width+branchWidth*depth,area=equalRidge?measureFacets({facets}).reduce((sum,f)=>sum+f.area,0):ground*factor,eaves=2*length+2*depth,rakes=2*width*factor,ridge=length+hipPeak-join,hips=2*diagonal;
    const dripRuns=sides.map(s=>Math.hypot(s.points[1][0]-s.points[0][0],s.points[1][1]-s.points[0][1])*s.factor);
    const surfaceParts=[{plan:north,slopeX:false,pitch},{plan:southLeft,slopeX:false,pitch},{plan:southRight,slopeX:false,pitch},{plan:wingLeft,slopeX:true,pitch:branchPitch},{plan:wingRight,slopeX:true,pitch:branchPitch},{plan:endHip,slopeX:false,pitch:branchPitch}];
    return {kind:'tee',length,width:outer,mainWidth:width,pitch,...(equalRidge?{branchPitch,branchRise}:{}),facets,surfaceParts,boundary,sides,footprints:[{x:0,y:0,w:length,h:width},{x:left,y:width,w:branchWidth,h:depth}],area,ground,ridge,hips,eaves,rakes,valley:2*Math.hypot(q,width-join,branchRise),valleys,ridges,hipLines,edges:{ridge:ridge+hips,starter:eaves+rakes,drip:eaves+rakes,dripRuns},rise};
  }
  function createCrossGable(b,length,width,pitch){
    const branchWidth=number(b.branchWidth,'tee-width',true),depth=number(b.branchDepth,'tee-depth',true),q=branchWidth/2,half=width/2;
    const branchPitch=number(b.branchPitch??b.pitch,'branch-pitch',true);
    if(branchPitch>36)throw new Error('branch-pitch');
    const offset=b.branchOffset===''||b.branchOffset==null?(length-branchWidth)/2:number(b.branchOffset,'tee-offset');
    if(branchWidth>=length)throw new Error('tee-width');
    if(offset<=0||offset+branchWidth>=length)throw new Error('tee-offset');
    const wingRise=q*branchPitch/12,penetration=wingRise/(pitch/12);
    if(penetration>half+1e-8)throw new Error('ridge-crossing');
    const left=offset,right=offset+branchWidth,center=offset+q,outer=width+depth,join=width-Math.min(half,penetration);
    const factor=Math.hypot(1,pitch/12),wingFactor=Math.hypot(1,branchPitch/12);
    const clean=points=>points.filter((p,i)=>{const prev=points[(i+points.length-1)%points.length];return p[0]!==prev[0]||p[1]!==prev[1];});
    const north=[[0,0],[length,0],[length,half],[0,half]],southLeft=clean([[0,half],[center,half],[center,join],[left,width],[0,width]]),southRight=clean([[center,half],[length,half],[length,width],[right,width],[center,join]]);
    const south=clean([[0,half],[length,half],[length,width],[right,width],[center,join],[left,width],[0,width]]);
    const wingLeft=[[left,width],[center,join],[center,outer],[left,outer]],wingRight=[[center,join],[right,width],[right,outer],[center,outer]];
    const meetingRidge=Math.abs(join-half)<1e-8;
    const planes=[{plan:north,slopeX:false,pitch},...(meetingRidge?[{plan:southLeft,slopeX:false,pitch},{plan:southRight,slopeX:false,pitch}]:[{plan:south,slopeX:false,pitch}]),{plan:wingLeft,slopeX:true,pitch:branchPitch},{plan:wingRight,slopeX:true,pitch:branchPitch}];
    const facets=planes.map((f,i)=>({name:'F'+(i+1),shape:'polygon',length:'',width:'',topWidth:'',pitch:String(f.pitch),basis:'horizontal',modelPoints:f.plan,plan:f.plan,slopeX:f.slopeX}));
    const edge=(a,b,type='eave',f=1)=>({points:[a,b],type,factor:f});
    const sides=[edge([0,0],[length,0]),edge([0,width],[left,width]),edge([right,width],[length,width]),edge([left,width],[left,outer]),edge([right,width],[right,outer]),edge([left,outer],[center,outer],'rake',wingFactor),edge([center,outer],[right,outer],'rake',wingFactor)];
    for(const x of [0,length])for(const [y1,y2] of [[0,half],[half,width]])sides.push(edge([x,y1],[x,y2],'rake',factor));
    const boundary=[[0,0],[length,0],[length,width],[right,width],[right,outer],[left,outer],[left,width],[0,width]];
    const valleys=[[[left,width],[center,join]],[[right,width],[center,join]]],ridges=[[[0,half],[length,half]],[[center,join],[center,outer]]];
    const ground=length*width+branchWidth*depth,area=measureFacets({facets}).reduce((n,f)=>n+f.area,0),eaves=2*length-branchWidth+2*depth,rakes=2*width*factor+branchWidth*wingFactor,ridge=length+outer-join;
    const valley=2*Math.hypot(q,width-join,wingRise),dripRuns=sides.map(s=>Math.hypot(s.points[1][0]-s.points[0][0],s.points[1][1]-s.points[0][1])*s.factor);
    const surfaceParts=[{plan:north,slopeX:false,pitch},{plan:southLeft,slopeX:false,pitch},{plan:southRight,slopeX:false,pitch},{plan:wingLeft,slopeX:true,pitch:branchPitch},{plan:wingRight,slopeX:true,pitch:branchPitch}];
    return {kind:'cross',length,width:outer,mainWidth:width,pitch,branchPitch,branchRise:wingRise,facets,surfaceParts,boundary,sides,footprints:[{x:0,y:0,w:length,h:width},{x:left,y:width,w:branchWidth,h:depth}],area,ground,ridge,hips:0,eaves,rakes,valley,valleys,ridges,edges:{ridge,starter:eaves+rakes,drip:eaves+rakes,dripRuns},rise:half*pitch/12};
  }
  function createTemplate(b){
    const kind=b.kind||'gable';if(!['gable','shed','hip','three','flat','tee','cross'].includes(kind))throw new Error('template');
    const house=b.basis!=='roof'&&!['tee','cross'].includes(kind);let length=number(b.length,'dimensions',true),width=number(b.width,'dimensions',true);
    const over=house?['north','south','east','west'].map(k=>number(b[k]??0,'overhang')):[0,0,0,0];
    length+=over[2]+over[3];width+=over[0]+over[1];
    const pitch=kind==='flat'?0:number(b.pitch,'pitch',true);if(pitch>36)throw new Error('pitch');
    if(kind==='tee')return createTee(b,length,width,pitch);
    if(kind==='cross')return createCrossGable(b,length,width,pitch);
    if(kind==='hip'&&width>length)[length,width]=[width,length];
    const half=width/2,factor=Math.hypot(1,pitch/12),facets=[];
    const face=(shape,run,base,topWidth,plan)=>facets.push({name:'F'+(facets.length+1),shape,length:String(run),width:String(base),topWidth:String(topWidth),pitch:String(pitch),basis:'horizontal',plan:kind==='three'&&b.hipEnd==='left'?plan.map(([x,y])=>[length-x,y]):plan});
    let ridge=0,hips=0,eaves=0,rakes=0;
    if(kind==='gable'){
      face('rectangle',half,length,0,[[0,0],[length,0],[length,half],[0,half]]);
      face('rectangle',half,length,0,[[0,half],[length,half],[length,width],[0,width]]);
      ridge=length;eaves=2*length;rakes=2*width*factor;
    }else if(kind==='three'){
      ridge=length-half;if(ridge<=0)throw new Error('three-width');
      face('trapezoid',half,length,ridge,[[0,0],[length,0],[ridge,half],[0,half]]);
      face('triangle',half,width,0,[[length,0],[length,width],[ridge,half]]);
      face('trapezoid',half,length,ridge,[[length,width],[0,width],[0,half],[ridge,half]]);
      hips=2*Math.hypot(half,half,half*pitch/12);eaves=2*length+width;rakes=width*factor;
    }else if(kind==='hip'){
      ridge=length-width;const left=half,right=length-half;
      face(ridge===0?'triangle':'trapezoid',half,length,ridge,[[0,0],[length,0],[right,half],[left,half]].filter((p,i,a)=>!i||p[0]!==a[i-1][0]||p[1]!==a[i-1][1]));
      face('triangle',half,width,0,[[length,0],[length,width],[right,half]]);
      face(ridge===0?'triangle':'trapezoid',half,length,ridge,[[length,width],[0,width],[left,half],[right,half]].filter((p,i,a)=>!i||p[0]!==a[i-1][0]||p[1]!==a[i-1][1]));
      face('triangle',half,width,0,[[0,width],[0,0],[left,half]]);
      hips=4*Math.hypot(half,half,half*pitch/12);eaves=2*(length+width);
    }else{
      face('rectangle',width,length,0,[[0,0],[length,0],[length,width],[0,width]]);
      eaves=kind==='flat'?2*(length+width):length;rakes=kind==='flat'?0:2*width*factor;
    }
    const measured=measureFacets({facets}),area=measured.reduce((n,f)=>n+f.area,0);
    const dripRuns=kind==='hip'||kind==='flat'?[length,length,width,width]:kind==='three'?[length,length,width,half*factor,half*factor]:[length,length,width*factor,width*factor];
    return {kind,length,width,pitch,facets,area,ground:length*width,ridge,hips,eaves,rakes,edges:{ridge:ridge+hips,starter:kind==='flat'?0:eaves+rakes,drip:kind==='shed'?2*length+rakes:eaves+rakes,dripRuns},rise:(kind==='shed'?width:half)*pitch/12};
  }
  const levelOf=block=>String(block.level)==='2'?'2':'1';
  const eaveOf=block=>Number(block.eave)||0;
  const worldHeight=(part,point)=>eaveOf(part.block)+roofElevation(part.model,part.block,point);
  // A perpendicular pair of shed roofs shares a corner and a rectangular
  // intersection. Each plane owns one side of the equal-elevation diagonal.
  function shedJoint(a,b){
    if(a.model.kind!=='shed'||b.model.kind!=='shed'||levelOf(a.block)!==levelOf(b.block)
      ||(a.block.turn||0)%2===(b.block.turn||0)%2)return null;
    const near=(x,y)=>Math.abs(x-y)<1e-6;
    const left=Math.max(a.x,b.x),right=Math.min(a.x+a.w,b.x+b.w);
    const top=Math.max(a.y,b.y),bottom=Math.min(a.y+a.h,b.y+b.h);
    if(right-left<1e-7||bottom-top<1e-7)return null;
    const horizontal=(a.block.turn||0)%2===0?a:b,vertical=horizontal===a?b:a;
    if(!near(bottom-top,horizontal.h)||!near(right-left,vertical.w))return null;
    const x=near(horizontal.x,vertical.x)?left:near(horizontal.x+horizontal.w,vertical.x+vertical.w)?right:null;
    const y=near(horizontal.y,vertical.y)?top:near(horizontal.y+horizontal.h,vertical.y+vertical.h)?bottom:null;
    if(x===null||y===null)return null;
    const start=[x,y],end=[x===left?right:left,y===top?bottom:top];
    const localA=roofLocal(a,start),localB=roofLocal(b,start);
    if(!near(eaveOf(a.block),eaveOf(b.block))||!near(a.model.rise,b.model.rise))return {error:'rise'};
    if(near(localA[1],0)!==near(localB[1],0))return {error:'direction'};
    const high=near(localA[1],a.model.width);
    return {start,end,kind:high?'valley':'hip',length:Math.hypot(right-left,bottom-top,a.model.rise)};
  }
  // Keep the shared corner fixed while a shed is resized. A continuous
  // diagonal requires the same rise on both planes, even at different runs.
  function fitShed(block,reference,corner){
    if(block.kind!=='shed'||reference.kind!=='shed'||levelOf(block)!==levelOf(reference))return null;
    const model=createTemplate(block),other=createTemplate(reference);
    const width=block.turn%2?model.width:model.length,height=block.turn%2?model.length:model.width;
    const pitch=other.rise*12/model.width;
    if(pitch<=0||pitch>36)return null;
    const fixed={...block,pitch:String(pitch)};
    if(corner){
      const [x,y]=corner;
      fixed.x=x-(Math.abs(x-block.x)<1e-6?0:width);
      fixed.y=y-(Math.abs(y-block.y)<1e-6?0:height);
    }
    let plan=layoutPlan([reference,fixed]);
    if(plan.shedErrors[0]?.error==='direction'){
      fixed.turn=(fixed.turn+2)%4;
      plan=layoutPlan([reference,fixed]);
    }
    return plan.connections[0]?.kind?fixed:null;
  }
  // Preserve each shared corner when a connected shed changes size. The
  // first corner stays fixed and the other end carries its attached roofs.
  function resizeShed(before,index,changes){
    const original=before.parts[index];
    const joints=before.connections.filter(c=>c.kind);
    const anchor=joints.find(c=>c.main===index||c.wing===index);
    if(!anchor)return null;
    const neighbor=anchor.main===index?anchor.wing:anchor.main;
    const fixed=fitShed({...original.block,...changes},before.parts[neighbor].block,anchor.start);
    if(!fixed)return null;
    const blocks=before.parts.map(p=>({...p.block}));
    blocks[index]=fixed;
    const resized=layoutPlan([fixed]).parts[0];
    const queue=[index],visited=new Set(queue);
    for(const i of queue){
      const part=before.parts[i];
      for(const joint of joints){
        if(joint.main!==i&&joint.wing!==i)continue;
        const j=joint.main===i?joint.wing:joint.main;
        if(visited.has(j))continue;
        const [x,y]=joint.start;
        const dx=i===index
          ?resized.x+(Math.abs(x-part.x)<1e-6?0:resized.w)-x
          :blocks[i].x-part.x;
        const dy=i===index
          ?resized.y+(Math.abs(y-part.y)<1e-6?0:resized.h)-y
          :blocks[i].y-part.y;
        blocks[j].x+=dx;
        blocks[j].y+=dy;
        visited.add(j);
        queue.push(j);
      }
    }
    const after=layoutPlan(blocks);
    if(after.overlaps.size||after.heightConflict||before.connections.some(c=>
      !after.connections.some(n=>n.main===c.main&&n.wing===c.wing&&n.kind===c.kind)))return null;
    return blocks;
  }
  function shedOutline(part,joints){
    const {model}=part,{length:l,width:w}=model;
    // Each end can meet a different roof. Cut both ends on the original
    // plane, then measure the remaining face once.
    const left=[0,0],right=[l,l];
    for(const joint of joints){
      const start=roofLocal(part,joint.start),end=roofLocal(part,joint.end);
      const side=start[0]<l/2?left:right;
      const row=start[1]<w/2?1:0;
      side[row]=Math.max(0,Math.min(l,end[0]));
    }
    const plan=[[left[0],0],[right[0],0],[right[1],w],[left[1],w]]
      .filter((point,i,points)=>Math.hypot(...point.map((v,k)=>v-points[(i+3)%4][k]))>1e-7);
    return plan;
  }
  function cutShed(model,plan){
    const facet={...model.facets[0],shape:'polygon',length:'',width:'',topWidth:'',modelPoints:plan,plan};
    const measured=measureFacets({facets:[facet]})[0];
    model.facets=[facet];model.ground=measured.ground;model.area=measured.area;
    model.boundary=plan;
    model.shedJoint=true;
  }
  function layoutPlan(blocks){
    const parts=blocks.map(block=>{
      const model=createTemplate(block),turn=block.turn||0,{length:l,width:w}=model;
      const point=([x,y])=>[[x,y],[w-y,x],[l-x,w-y],[y,l-x]][turn].map((v,i)=>v+(i?block.y:block.x));
      const footprints=(model.footprints||[{x:0,y:0,w:l,h:w}]).map(r=>{
        const points=[[r.x,r.y],[r.x+r.w,r.y+r.h]].map(point);
        return {x:Math.min(points[0][0],points[1][0]),y:Math.min(points[0][1],points[1][1]),w:Math.abs(points[0][0]-points[1][0]),h:Math.abs(points[0][1]-points[1][1])};
      });
      return {block,model,x:block.x,y:block.y,w:turn%2?w:l,h:turn%2?l:w,point,footprints};
    });
    const overlaps=new Set();
    const contacts=new Set(),stacked=[],shedPairs=[],shedErrors=[];
    const shedEnds=parts.map(()=>new Set());
    let touching=false;
    for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
      for(const a of parts[i].footprints)for(const b of parts[j].footprints){
        const dx=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),dy=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
        if(levelOf(parts[i].block)!==levelOf(parts[j].block)){
          if(dx>1e-7&&dy>1e-7)stacked.push([i,j]);
          continue;
        }
        if(dx>1e-7&&dy>1e-7){
          const joint=shedJoint(parts[i],parts[j]);
          const ends=joint&&!joint.error?[i,j].map(k=>roofLocal(parts[k],joint.start)[0]<parts[k].model.length/2?0:1):null;
          if(ends&&!shedEnds[i].has(ends[0])&&!shedEnds[j].has(ends[1])){
            shedPairs.push({main:i,wing:j,...joint});
            shedEnds[i].add(ends[0]);shedEnds[j].add(ends[1]);
          }else{
            if(joint?.error)shedErrors.push({main:i,wing:j,error:joint.error});
            overlaps.add(i);overlaps.add(j);
          }
        }
        if((Math.abs(dx)<=1e-7&&dy>1e-7)||(Math.abs(dy)<=1e-7&&dx>1e-7)){touching=true;contacts.add(`${i}:${j}`);}
      }
    }
    const connections=overlaps.size?[]:coupleRoofs(parts,contacts);
    const joinedContacts=connections.length;
    const cuts=parts.map(()=>[]);
    for(const pair of shedPairs){
      cuts[pair.main].push(pair);cuts[pair.wing].push(pair);
    }
    // A short middle roof can make the two diagonal cuts cross. Reject
    // the entire set of cuts on that roof before changing any face.
    const outlines=cuts.map((joints,i)=>joints.length?shedOutline(parts[i],joints):null);
    const invalid=new Set();
    outlines.forEach((outline,i)=>{
      if(outline&&!simplePolygon(outline)){
        for(const joint of cuts[i]){
          invalid.add(joint);
          overlaps.add(joint.main);overlaps.add(joint.wing);
        }
      }
    });
    for(const pair of shedPairs){
      if(invalid.has(pair))continue;
      const a=parts[pair.main];
      if(pair.kind==='hip')a.model.hips+=pair.length;
      else{
        a.model.valley=(a.model.valley||0)+pair.length;
        (a.model.valleys??=[]).push([pair.start,pair.end].map(p=>roofLocal(a,p)));
      }
      connections.push(pair);
    }
    cuts.forEach((joints,i)=>{
      const active=joints.filter(j=>!invalid.has(j));
      if(active.length)cutShed(parts[i].model,active.length===joints.length?outlines[i]:shedOutline(parts[i],active));
    });
    const heightConflict=stacked.some(([i,j])=>{
      const [lower,upper]=levelOf(parts[i].block)==='1'?[parts[i],parts[j]]:[parts[j],parts[i]];
      if(eaveOf(lower.block)+lower.model.rise<eaveOf(upper.block))return false;
      return lower.model.facets.some(f=>upper.model.facets.some(g=>{
        const top=g.plan.map(upper.point),base=f.plan.map(lower.point);
        const intersection=splitRoofPolygon(base,top);
        return intersection.removed>1e-7&&intersection.intersection.some(p=>worldHeight(lower,roofLocal(lower,p))>=worldHeight(upper,roofLocal(upper,p))-1e-7);
      }));
    });
    return {parts,overlaps,stacked,heightConflict,shedErrors,touching:touching&&contacts.size>joinedContacts,connections,area:parts.reduce((sum,p)=>sum+p.model.area,0)};
  }
  // Subtract a convex roof intersection, retaining the exposed planar pieces.
  function splitRoofPolygon(points,triangle){
    const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
    const orientation=Math.sign(triangle.reduce((sum,p,i)=>sum+cross(triangle[0],p,triangle[(i+1)%triangle.length]),0)),pieces=[];
    const clean=poly=>poly.filter((p,i)=>Math.hypot(p[0]-poly[(i+poly.length-1)%poly.length][0],p[1]-poly[(i+poly.length-1)%poly.length][1])>1e-8);
    const clip=(poly,a,b,sign)=>{
      const next=[];
      for(let i=0;i<poly.length;i++){
        const p=poly[i],q=poly[(i+1)%poly.length],d=sign*cross(a,b,p),e=sign*cross(a,b,q);
        if(d>=-1e-9)next.push(p);
        if((d>1e-9&&e< -1e-9)||(d< -1e-9&&e>1e-9)){const f=d/(d-e);next.push([p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])]);}
      }
      return clean(next);
    };
    let remaining=points;
    for(let i=0;i<triangle.length&&remaining.length;i++){
      const a=triangle[i],b=triangle[(i+1)%triangle.length],outside=clip(remaining,a,b,-orientation);
      if(outside.length>=3&&polygonArea(outside)>1e-7)pieces.push(outside);
      remaining=clip(remaining,a,b,orientation);
    }
    return {pieces,intersection:remaining,removed:remaining.length>=3?polygonArea(remaining):0};
  }
  const roofLocal=(p,[x,y])=>{
      const a=x-p.x,b=y-p.y,L=p.model.length,W=p.model.width;
      return [[a,b],[b,W-a],[L-a,W-b],[L-b,a]][p.block.turn||0];
    };
  // Keep the actual drawing intact. Only the takeoff is cut at upper footprints.
  function quoteLayout(layout,coverage){
    if(!layout.stacked?.length||coverage!=='exposed')return layout;
    const upper=layout.parts.filter(p=>levelOf(p.block)==='2').flatMap(p=>p.footprints);
    const parts=layout.parts.map(part=>{
      if(levelOf(part.block)==='2')return part;
      const model={...part.model},original=model.facets;
      let facets=original.map((f,i)=>({...f,slopeX:f.slopeX??((model.kind==='hip'&&(i===1||i===3))||(model.kind==='three'&&i===1))}));
      for(const r of upper){
        const box=[[r.x,r.y],[r.x+r.w,r.y],[r.x+r.w,r.y+r.h],[r.x,r.y+r.h]].map(p=>roofLocal(part,p));
        facets=facets.flatMap(f=>{
          const cut=splitRoofPolygon(f.plan,box);
          if(cut.removed<1e-7)return [f];
          return cut.pieces.map(plan=>({...f,shape:'polygon',length:'',width:'',topWidth:'',modelPoints:plan,plan}));
        });
      }
      if(facets.length===original.length&&facets.every((f,i)=>f.plan===original[i].plan))return part;
      model.facets=facets.map((f,i)=>({...f,name:'F'+(i+1)}));
      model.surfaceParts=model.facets;
      const measured=facets.length?measureFacets({facets}):[];
      model.area=measured.reduce((a,f)=>a+f.area,0);
      model.ground=measured.reduce((a,f)=>a+f.ground,0);
      return {...part,model,trimmed:true};
    });
    return {...layout,parts,area:parts.reduce((total,p)=>total+p.model.area,0),original:layout};
  }
  function coupleRoofs(parts,contacts){
    const connected=[],usedWings=new Set(),near=(a,b)=>Math.abs(a-b)<1e-6;
    const polygonFacet=(f,plan,i)=>({...f,name:'F'+(i+1),shape:'polygon',length:'',width:'',topWidth:'',modelPoints:plan,plan});
    const update=(model,facets)=>{
      model.facets=facets.map((f,i)=>({...f,name:'F'+(i+1)}));
      model.surfaceParts=model.facets;
      const measured=measureFacets({facets:model.facets});
      model.area=measured.reduce((n,f)=>n+f.area,0);
      model.ground=measured.reduce((n,f)=>n+f.ground,0);
    };
    for(let i=0;i<parts.length;i++)for(let j=0;j<parts.length;j++){
      if(i===j||!contacts.has([Math.min(i,j),Math.max(i,j)].join(':'))||usedWings.has(j))continue;
      const main=parts[i],wing=parts[j],m=main.model,w=wing.model;
      if(main.block.autoJoin!=='1'&&wing.block.autoJoin!=='1')continue;
      if(!['gable','three','hip','tee','cross'].includes(m.kind)||!['gable','three'].includes(w.kind))continue;
      const W=m.mainWidth||m.width,L=m.length;
      const ends=w.kind==='gable'?[0,w.length]:[wing.block.hipEnd==='left'?w.length:0];
      for(const end of ends){
        const [a,b]=[[end,0],[end,w.width]].map(p=>roofLocal(main,wing.point(p)));
        // A hip roof can receive a wing on any of its four eaves.
        const sideX=m.kind==='hip'&&near(a[0],b[0]);
        const axis=sideX?0:1,along=1-axis,span=sideX?W:L,depth=sideX?L:W;
        const start=near(a[axis],0)&&near(b[axis],0),finish=near(a[axis],depth)&&near(b[axis],depth);
        if(!start&&!finish)continue;
        const left=Math.min(a[along],b[along]),right=Math.max(a[along],b[along]);
        const edge=start?0:depth,penetration=w.rise/(m.pitch/12);
        if(left< -1e-6||right>span+1e-6||penetration>depth/2+1e-7)continue;
        const flushLeft=near(left,0),flushRight=near(right,span);
        if((flushLeft||flushRight)&&(m.kind!=='hip'||!near(m.pitch,w.pitch)))continue;
        const point=(s,d)=>sideX?[d,s]:[s,d];
        const middle=point((left+right)/2,edge+(start?1:-1)*penetration);
        const tip=roofLocal(wing,main.point(middle));
        if(end===0?tip[0]>=0:tip[0]<=w.length)continue;
        const triangle=[point(left,edge),point(right,edge),middle],target=polygonArea(triangle);
        let removed=0;
        const mainFaces=[];
        for(const [index,f] of m.facets.entries()){
          const slopeX=f.slopeX??((m.kind==='hip'&&(index===1||index===3))||(m.kind==='three'&&index===1));
          const split=splitRoofPolygon(f.plan,triangle);
          removed+=split.removed;
          if(split.removed<1e-7){mainFaces.push({...f,slopeX});continue;}
          if(slopeX!==sideX||Number(f.pitch)!==m.pitch){removed=NaN;break;}
          for(const plan of split.pieces)mainFaces.push(polygonFacet({...f,slopeX},plan,mainFaces.length));
        }
        if(Math.abs(removed-target)>Math.max(1e-6,target*1e-7)||!Number.isFinite(removed))continue;
        // The wing's open gable end extends inward to meet the main slope.
        let extensions=0;
        const wingFaces=w.facets.map(f=>{
          const plan=f.plan.map(p=>{
            if(near(p[0],end)&&near(p[1],w.width/2)){extensions++;return tip;}
            return p;
          });
          return plan.some((p,k)=>p!==f.plan[k])?polygonFacet(f,plan,0):f;
        });
        if(extensions!==2)continue;
        // Verify the valley endpoints and apex actually lie on the receiving plane.
        if(!near(roofElevation(m,main.block,middle),w.rise)||triangle.slice(0,2).some(p=>!near(roofElevation(m,main.block,p),0)))continue;
        try{measureFacets({facets:mainFaces});measureFacets({facets:wingFaces});}catch{continue;}
        update(m,mainFaces);update(w,wingFaces);
        // At a flush corner the wing and the adjoining hip are coplanar.
        const valleyEnds=triangle.slice(0,2).filter((_,i)=>!(i===0?flushLeft:flushRight));
        const valleys=valleyEnds.map(p=>[p,middle].map(q=>roofLocal(wing,main.point(q))));
        const seamLength=Math.hypot((right-left)/2,penetration,w.rise);
        w.valleys=[...(w.valleys||[]),...valleys];
        w.valley=(w.valley||0)+valleys.length*seamLength;
        m.hips=Math.max(0,m.hips-(2-valleys.length)*seamLength);
        m.edges={...m.edges,ridge:m.ridge+m.hips};
        w.ridge+=penetration;
        w.edges={...w.edges,ridge:w.ridge+w.hips};
        usedWings.add(j);connected.push({main:i,wing:j});
        break;
      }
    }
    return connected;
  }
  function gableJunctions(layout,selected=-1){
    const joins=[],near=(a,b)=>Math.abs(a-b)<1e-6;
    for(let i=0;i<layout.parts.length;i++)for(let j=0;j<layout.parts.length;j++){
      if(i===j||(selected>=0&&i!==selected&&j!==selected)||layout.connections?.some(c=>c.main===i&&c.wing===j))continue;
      const main=layout.parts[i],wing=layout.parts[j],turn=main.block.turn||0;
      if(levelOf(main.block)!==levelOf(wing.block))continue;
      if(main.model.kind!=='gable'||wing.model.kind!=='gable'||turn%2===(wing.block.turn||0)%2)continue;
      const L=main.model.length,W=main.model.width;
      function local(x,y){const a=x-main.x,b=y-main.y;return [[a,b],[b,W-a],[L-a,W-b],[L-b,a]][turn];}
      const corners=[[wing.x,wing.y],[wing.x+wing.w,wing.y],[wing.x,wing.y+wing.h],[wing.x+wing.w,wing.y+wing.h]].map(p=>local(...p));
      const left=Math.min(...corners.map(p=>p[0])),right=Math.max(...corners.map(p=>p[0])),bottom=Math.min(...corners.map(p=>p[1])),top=Math.max(...corners.map(p=>p[1]));
      const north=near(top,0)&&bottom<0,south=near(bottom,W)&&top>W;
      if(!north&&!south||left<=0||right>=L)continue;
      const block={level:levelOf(main.block),eave:eaveOf(main.block),kind:'cross',basis:'roof',hipEnd:'right',length:String(L),width:String(W),branchWidth:String(right-left),branchDepth:String(top-bottom),branchOffset:String(north?L-right:left),pitch:String(main.model.pitch),branchPitch:String(wing.model.pitch),north:'0',south:'0',east:'0',west:'0',x:Math.min(main.x,wing.x),y:Math.min(main.y,wing.y),turn:(turn+(north?2:0))%4};
      let error='';try{createTemplate(block);}catch(e){error=e.message;}
      joins.push({main:i,wing:j,block,error});
    }
    return joins;
  }
  const inside=(polygon,[x,y])=>{
    let pos=false,neg=false;
    for(let i=0;i<polygon.length;i++){
      const a=polygon[i],b=polygon[(i+1)%polygon.length],v=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
      if(v>1e-7)pos=true;if(v< -1e-7)neg=true;
    }
    return !(pos&&neg);
  };
  function clipRectangle(points,m){
    let polygon=points;
    for(const [axis,bound,sign] of [[0,m.x,1],[0,m.x+m.w,-1],[1,m.y,1],[1,m.y+m.h,-1]]){
      const next=[];
      for(let i=0;i<polygon.length;i++){
        const p=polygon[i],q=polygon[(i+1)%polygon.length];
        const inP=sign*(p[axis]-bound)>=-1e-8,inQ=sign*(q[axis]-bound)>=-1e-8;
        if(inP)next.push(p);
        if(inP!==inQ){const f=(bound-p[axis])/(q[axis]-p[axis]);next.push([p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])]);}
      }
      polygon=next;if(!polygon.length)return [];
    }
    return polygon;
  }
  function splitSurfaceLine(surfaces,a,b){
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
    if(length<1e-8)return [];
    const cuts=[0,1],cross=(x,y,u,v)=>x*v-y*u;
    for(const s of surfaces)for(let i=0;i<s.points.length;i++){
      const p=s.points[i],q=s.points[(i+1)%s.points.length],ex=q[0]-p[0],ey=q[1]-p[1],px=p[0]-a[0],py=p[1]-a[1],den=cross(dx,dy,ex,ey);
      if(Math.abs(den)>1e-9){
        const t=cross(px,py,ex,ey)/den,u=cross(px,py,dx,dy)/den;
        if(t>0&&t<1&&u>=-1e-7&&u<=1+1e-7)cuts.push(t);
      }else if(Math.abs(cross(px,py,dx,dy))<1e-7){
        for(const end of [p,q]){const t=((end[0]-a[0])*dx+(end[1]-a[1])*dy)/(length*length);if(t>0&&t<1)cuts.push(t);}
      }
    }
    cuts.sort((a,b)=>a-b);const segments=[];
    for(let i=1;i<cuts.length;i++){
      const dt=cuts[i]-cuts[i-1];if(dt<1e-8)continue;
      const mid=(cuts[i]+cuts[i-1])/2,s=surfaces.find(s=>inside(s.points,[a[0]+mid*dx,a[1]+mid*dy]));
      if(!s)return null;
      segments.push({surface:s,points:[cuts[i-1],cuts[i]].map(t=>[a[0]+t*dx,a[1]+t*dy])});
    }
    return segments;
  }
  function layoutAccessories(layout,markers=[]){
    if(!layout.parts.length||layout.overlaps.size)return null;
    const levels=[...new Set(layout.parts.map(p=>levelOf(p.block)))];
    if(levels.length>1){
      const result={ridge:0,hips:0,eaves:0,starter:0,drip:0,flashing:0,wall:0,valley:0,boots:0,vents:0,decking:0,dripRuns:[],unplaced:[],crosses:[],overlapping:[],details:[]};
      for(const level of levels){
        const indices=markers.map((m,i)=>levelOf(m)===level?i:-1).filter(i=>i>=0);
        const parts=layout.parts.filter(p=>levelOf(p.block)===level);
        const row=layoutAccessories({...layout,parts},indices.map(i=>markers[i]));
        for(const key of ['ridge','hips','eaves','starter','drip','flashing','wall','valley','boots','vents','decking'])result[key]+=row[key];
        result.dripRuns.push(...row.dripRuns);
        for(const key of ['unplaced','crosses','overlapping'])result[key].push(...row[key].map(i=>indices[i-1]+1));
        indices.forEach((i,j)=>result.details[i]=row.details[j]);
      }
      markers.forEach((m,i)=>{if(!levels.includes(levelOf(m)))result.unplaced.push(i+1);});
      return result;
    }
    const near=(a,b)=>Math.abs(a-b)<1e-7;
    const trimmed=layout.parts.some(p=>p.trimmed);
    const sum=key=>layout.parts.reduce((n,p)=>n+(p.model[key]||0),0);
    let eaves=0,starter=0;
    const dripRuns=[],surfaces=[];
    layout.parts.forEach(p=>{
      const {model,block,point}=p,{length:l,width:w,kind}=model;
      const half=w/2,factor=Math.hypot(1,model.pitch/12);
      const sides=model.sides||[
        {points:[[0,0],[l,0]],type:kind==='flat'?'flat':'eave',factor:1},
        {points:[[0,w],[l,w]],type:kind==='flat'?'flat':kind==='shed'?'upper':'eave',factor:1}
      ];
      if(!model.sides)for(const end of [0,l]){
        const hipped=kind==='hip'||(kind==='three'&&(block.hipEnd==='left'?end===0:end===l));
        if(kind==='flat'||hipped)sides.push({points:[[end,0],[end,w]],type:kind==='flat'?'flat':'eave',factor:1});
        else if(kind==='shed')sides.push({points:[[end,0],[end,w]],type:'rake',factor});
        else for(const [low,high] of [[0,half],[half,w]])sides.push({points:[[end,low],[end,high]],type:'rake',factor});
      }
      for(const side of sides){
        const [a,b]=side.points.map(point),h=near(a[1],b[1]),fixed=h?a[1]:a[0],d=h?0:1;
        const low=Math.min(a[d],b[d]),high=Math.max(a[d],b[d]);
        const joins=layout.parts.filter(q=>q!==p&&levelOf(q.block)===levelOf(p.block)).flatMap(q=>q.footprints||[q]).filter(q=>(h?(near(q.y,fixed)||near(q.y+q.h,fixed)):(near(q.x,fixed)||near(q.x+q.w,fixed))))
          .map(q=>[Math.max(low,h?q.x:q.y),Math.min(high,h?q.x+q.w:q.y+q.h)])
          .filter(([start,end])=>end>start).sort((a,b)=>a[0]-b[0]);
        const runs=[];let cursor=low;
        for(const [start,end] of joins){if(start>cursor)runs.push(start-cursor);cursor=Math.max(cursor,end);}
        if(high>cursor)runs.push(high-cursor);
        for(const run of runs){
          const length=run*side.factor;if(length<1e-7)continue;
          dripRuns.push(length);
          if(side.type==='eave')eaves+=length;
          if(side.type==='eave'||side.type==='rake')starter+=length;
        }
      }
      (model.surfaceParts||model.facets).forEach((f,i)=>{
        const xSlope=f.slopeX??((kind==='hip'&&(i===1||i===3))||(kind==='three'&&i===1));
        surfaces.push({points:f.plan.map(point),slopeX:xSlope!==Boolean(block.turn%2),pitch:Number(f.pitch??model.pitch)/12});
      });
    });
    function measureRectangle(m){
      const cover=surfaces.map(s=>({surface:s,area:polygonArea(clipRectangle(s.points,m))})).filter(p=>p.area>1e-8);
      const horizontal=cover.reduce((n,p)=>n+p.area,0);
      if(Math.abs(horizontal-m.w*m.h)>Math.max(1e-5,m.w*m.h*1e-6))return null;
      return {area:cover.reduce((n,p)=>n+p.area*Math.hypot(1,p.surface.pitch),0),crosses:cover.length>1};
    }
    function measureLine(a,b){
      const segments=splitSurfaceLine(surfaces,a,b);
      if(!segments)return null;
      return segments.reduce((total,{surface,points:[p,q]})=>{
        const dx=q[0]-p[0],dy=q[1]-p[1];
        return total+Math.hypot(dx,dy,(surface.slopeX?dx:dy)*surface.pitch);
      },0);
    }
    let ridge=sum('ridge'),hips=sum('hips'),valley=sum('valley');
    if(trimmed||layout.parts.some(p=>p.model.shedJoint)){
      // Use physical edges for a mitered joint, including two coincident squares.
      const exposed=planAnnotations(layout,true).lines;
      const original=trimmed?planAnnotations({parts:layout.original.parts.filter(p=>levelOf(p.block)===levels[0])},true).lines:null;
      const matches=(edge,p)=>{
        const [a,b]=edge.a[0]===edge.b[0]?[edge.a[1],edge.b[1]]:[edge.a[0],edge.b[0]];
        const axis=edge.a[0]===edge.b[0]?1:0;
        return near(p[1-axis],edge.a[1-axis])&&p[axis]>=Math.min(a,b)-1e-7&&p[axis]<=Math.max(a,b)+1e-7;
      };
      ridge=hips=valley=eaves=starter=0;dripRuns.length=0;
      for(const line of exposed){
        if(line.kind==='ridge'){ridge+=line.length;continue;}
        if(line.kind==='hip'){hips+=line.length;continue;}
        if(line.kind==='valley'){valley+=line.length;continue;}
        if(original&&!original.some(o=>o.kind==='edge'&&matches(o,line.a)&&matches(o,line.b)))continue;
        dripRuns.push(line.length);
        const part=layout.parts[line.blocks[0]],kind=part.model.kind;
        const eave=line.world.every(p=>near(p[2],eaveOf(part.block)));
        if(eave&&kind!=='flat')eaves+=line.length;
        if(kind!=='flat'&&!(kind==='shed'&&!eave&&near(line.world[0][2],line.world[1][2])))starter+=line.length;
      }
    }
    const crosses=[],overlapping=[],validDecks=[];
    const details=markers.map((m,i)=>{
      const kind=m.kind||'chimney';
      if(levelOf(m)!==levels[0])return null;
      if(kind==='wall'||kind==='valley')return measureLine([m.x,m.y+(m.flip?m.h:0)],[m.x+m.w,m.y+(m.flip?0:m.h)]);
      const roof=measureRectangle(m);if(!roof)return null;
      if(roof.crosses)crosses.push(i+1);
      if(kind==='decking'){validDecks.push(m);return roof.area;}
      if(markers.some((q,j)=>j!==i&&!['decking','valley','wall'].includes(q.kind)&&m.x<q.x+q.w&&q.x<m.x+m.w&&m.y<q.y+q.h&&q.y<m.y+m.h))overlapping.push(i+1);
      if(kind==='pipe'||kind==='vent')return 1;
      const corners=[[m.x,m.y],[m.x+m.w,m.y],[m.x+m.w,m.y+m.h],[m.x,m.y+m.h]];
      const edges=corners.map((p,j)=>measureLine(p,corners[(j+1)%4]));
      return edges.some(v=>v===null)?null:edges.reduce((n,v)=>n+v,0);
    });
    const byKind=(kinds)=>details.reduce((total,v,i)=>total+(v!==null&&kinds.includes(markers[i].kind||'chimney')?v:0),0);
    // Count overlapping decking patches once, clipped to all modeled faces.
    let decking=0;
    const xs=[...new Set(validDecks.flatMap(m=>[m.x,m.x+m.w]))].sort((a,b)=>a-b),ys=[...new Set(validDecks.flatMap(m=>[m.y,m.y+m.h]))].sort((a,b)=>a-b);
    for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
      const cell={x:xs[i-1],y:ys[j-1],w:xs[i]-xs[i-1],h:ys[j]-ys[j-1]};
      if(validDecks.some(m=>cell.x>=m.x&&cell.x+cell.w<=m.x+m.w&&cell.y>=m.y&&cell.y+cell.h<=m.y+m.h))decking+=measureRectangle(cell)?.area||0;
    }
    const vents=details.filter((v,i)=>v!==null&&['duct','vent'].includes(markers[i].kind)).length;
    return {ridge,hips,eaves,starter,drip:dripRuns.reduce((n,v)=>n+v,0),dripRuns,
      flashing:byKind(['duct','chimney']),wall:byKind(['wall']),valley:valley+byKind(['valley']),boots:byKind(['pipe']),vents,decking,
      unplaced:details.map((v,i)=>v===null?i+1:0).filter(Boolean),crosses,overlapping,details};
  }

  function disposalLoads(s,area){
    if(s.disposalMode!=='auto')return s.disposal===''||s.disposal==null?0:number(s.disposal,'disposal');
    const layers=s.layers===''||s.layers==null?0:number(s.layers,'layers');
    if(!Number.isInteger(layers))throw new Error('layers');
    if(!layers)return 0;
    const capacity=number(s.visual?.disposalCapacity??'2000','disposalCapacity',true);
    return Math.max(1,Math.ceil(area*layers/capacity-1e-10));
  }
  function calculate(s){
    if(s.visual?.layoutDirty&&s.facets?.some(f=>f.layout))throw new Error('layout-dirty');
    const waste=number(s.waste,'waste');if(waste>100)throw new Error('waste');
    const facets=measureFacets(s);
    const area=facets.reduce((v,f)=>v+f.area,0),orderArea=area*(1+waste/100);
    const coverage=number(s.coverage,'coverage',true),underlay=number(s.underlay,'underlay',true);
    // HDZ nominal 33.33 SqFt is exactly three bundles per 100 SqFt.
    const shingleCoverage=Math.abs(coverage-33.33)<1e-7?100/3:coverage;
    const round=v=>Math.round(v*10000)/10000;
    const p=s.products||{},optional=k=>p[k]!==''&&p[k]!=null,trimWaste=optional('trimWaste')?number(p.trimWaste,'products'):0;
    const underlayWaste=optional('underlayWaste')?number(p.underlayWaste,'products'):waste;
    if(trimWaste>100||underlayWaste>100)throw new Error('products');
    const underlayArea=area*(1+underlayWaste/100);
    const lines=[{key:s.material==='metal'?'metal':'shingle',qty:s.material==='metal'?round(orderArea):Math.ceil(orderArea/shingleCoverage-1e-10),unit:s.material==='metal'?'sqft':'bundle',required:orderArea,measureUnit:'sqft',coverage:s.material==='metal'?1:shingleCoverage},
      {key:'underlay',qty:Math.ceil(underlayArea/underlay),unit:'roll',required:underlayArea,measureUnit:'sqft',coverage:underlay},
      {key:'labor',qty:round(area/100),unit:'square'}];
    if(s.layers!==''&&s.layers!=null){const layers=number(s.layers,'layers');if(!Number.isInteger(layers))throw new Error('layers');if(layers>0)lines.push({key:'tearoff',qty:round(area/100*layers),unit:'square'});}
    const packs={starter:['starterCoverage','starter_bundle','bundle'],ridge:['ridgeCoverage','ridge_bundle','bundle'],barrier:['barrierCoverage','barrier_roll','roll'],valley:['valleyCoverage','valley_roll','roll']};
    for(const key of ['starter','drip','ridge','valley','flashing','barrier']){
      const qty=s[key]===''||s[key]==null?0:number(s[key],key);if(!qty)continue;
      if(s.material==='metal'&&key==='starter')continue;
      const required=qty*(1+trimWaste/100),pack=s.material==='metal'&&key==='ridge'?null:packs[key];
      if(pack&&optional(pack[0])){const cover=number(p[pack[0]],'products',true);lines.push({key:pack[1],qty:Math.ceil(required/cover),unit:pack[2],required,measureUnit:'linft',coverage:cover});}
      else if(key==='drip'&&optional('dripLength')){
        const length=number(p.dripLength,'products',true),overlap=optional('dripOverlap')?number(p.dripOverlap,'products')/12:0;
        if(overlap>=length)throw new Error('products');
        const runs=optional('dripRuns')?String(p.dripRuns).split(/[,;\n]+/).map(v=>number(v.trim(),'dripRuns',true)):[qty];
        if(Math.abs(runs.reduce((a,b)=>a+b,0)-qty)>.05)throw new Error('dripRuns');
        const count=runs.reduce((sum,run)=>sum+Math.max(1,Math.ceil((run-overlap)/(length-overlap)-1e-10)),0);
        const reserve=Math.ceil(qty*trimWaste/100/length-1e-10);
        lines.push({key:'drip_piece',qty:count+reserve,unit:'each',required,measureUnit:'linft',coverage:length,overlapIn:overlap*12,runCount:runs.length});
      }else lines.push({key,qty:round(required),unit:'linft',required,measureUnit:'linft',coverage:1});
    }
    for(const key of ['boots','vents','decking','disposal']){const qty=key==='disposal'?disposalLoads(s,area):s[key]===''||s[key]==null?0:number(s[key],key);if(!qty)continue;
      if(key==='decking'&&optional('sheetCoverage')){const cover=number(p.sheetCoverage,'products',true),required=qty*(1+trimWaste/100);lines.push({key:'decking_sheet',qty:Math.ceil(required/cover),unit:'sheet',required,measureUnit:'sqft',coverage:cover});}
      else lines.push({key,qty,unit:key==='decking'?'sqft':'each'});
    }
    for(const [rateKey,boxKey,key,base] of s.material==='metal'?[['screwsPerSqft','screwsPerBox','screws_box',area]]:[['nailsPerSquare','nailsPerBox','nails_box',area/100]]){
      if(!optional(rateKey)&&!optional(boxKey))continue;
      const rate=number(p[rateKey],'products',true),box=number(p[boxKey],'products',true),required=Math.ceil(base*rate*(1+trimWaste/100));
      lines.push({key,qty:Math.ceil(required/box),unit:'box',required,measureUnit:'each',coverage:box});
    }
    const panelWidth=s.material==='metal'?coverage/12:null;
    const panels=s.material==='metal'?facets.filter(f=>!f.points?.length&&(!f.shape||f.shape==='rectangle')).map(f=>({name:f.name,count:Math.ceil(Number(f.width)/panelWidth),length:Number(f.length)*(f.basis==='surface'?1:Math.hypot(1,Number(f.pitch)/12))})):[];
    return {area,orderArea,squares:area/100,facets,lines,panels};
  }
  function roofElevation(model,block,[x,y]){
    const pitch=model.pitch/12;
    if(model.kind==='flat')return 0;
    if(model.kind==='shed')return y*pitch;
    if(model.kind==='hip')return Math.max(0,Math.min(x,model.length-x,y,model.width-y))*pitch;
    if(model.kind==='three')return Math.max(0,Math.min(y,model.width-y,block.hipEnd==='left'?x:model.length-x))*pitch;
    if(model.kind==='tee'||model.kind==='cross'){
      const main=Math.max(0,Math.min(y,model.mainWidth-y))*pitch,wing=model.footprints[1];
      const branchPitch=(model.branchPitch??model.pitch)/12;
      const branch=y>=model.mainWidth/2&&x>=wing.x-1e-8&&x<=wing.x+wing.w+1e-8?Math.max(0,Math.min(x-wing.x,wing.x+wing.w-x,...(model.kind==='tee'?[wing.y+wing.h-y]:[])))*branchPitch:0;
      return Math.max(main,branch);
    }
    return Math.max(0,Math.min(y,model.width-y))*pitch;
  }
  // Architectural plan notes are derived from the same measured surfaces used for takeoff.
  function planAnnotations(layout,includeWorld=false){
    const faces=[],edges=new Map(),vertices=[];
    const eps=1e-6,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    const cross=(a,b)=>a[0]*b[1]-a[1]*b[0],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
    layout.parts.forEach((part,block)=>part.model.facets.forEach((f,index)=>{
      const points=f.plan.map(p=>[...part.point(p),worldHeight(part,p)]);
      const a=points[0];let gradient=[0,0];
      for(let i=1;i<points.length-1;i++){
        const b=points[i].map((n,j)=>n-a[j]),c=points[i+1].map((n,j)=>n-a[j]),det=cross(b,c);
        if(Math.abs(det)>eps){gradient=[(b[2]*c[1]-c[2]*b[1])/det,(b[0]*c[2]-c[0]*b[2])/det];break;}
      }
      const orientation=Math.sign(points.reduce((sum,p,i)=>{const q=points[(i+1)%points.length];return sum+cross([p[0]-a[0],p[1]-a[1]],[q[0]-a[0],q[1]-a[1]]);},0));
      faces.push({id:faces.length,points,gradient,orientation,block,index,pitch:Number(f.pitch??part.model.pitch)});
      vertices.push(...points);
    }));
    const key=p=>p.slice(0,2).map(x=>Math.round(x/eps)).join(',');
    for(const face of faces)for(let i=0;i<face.points.length;i++){
      const a=face.points[i],b=face.points[(i+1)%face.points.length],d=b.map((v,k)=>v-a[k]),len=dist(a,b);
      if(len<eps)continue;
      const cuts=[0,1];
      for(const p of vertices){
        const offset=[p[0]-a[0],p[1]-a[1]],t=dot(offset,d)/(len*len);
        if(t>eps&&t<1-eps&&Math.abs(cross(offset,d))/len<eps)cuts.push(t);
      }
      cuts.sort((a,b)=>a-b);
      for(let j=1;j<cuts.length;j++){
        if(cuts[j]-cuts[j-1]<eps)continue;
        const p=a.map((v,k)=>v+d[k]*cuts[j-1]),q=a.map((v,k)=>v+d[k]*cuts[j]);
        const id=levelOf(layout.parts[face.block].block)+':'+[key(p),key(q)].sort().join('|');
        if(!edges.has(id))edges.set(id,[]);
        edges.get(id).push({a:p,b:q,face,inward:[-d[1]/len*face.orientation,d[0]/len*face.orientation]});
      }
    }
    const groups=faces.map(f=>f.id);
    const find=i=>{while(groups[i]!==i)i=groups[i];return i;};
    const lines=[];
    for(const owners of edges.values()){
      const first=owners[0],{a,b,face}=first;
      const others=owners.slice(1).filter(o=>{
        const aligned=dist(a,o.a)<eps;
        return Math.abs(a[2]-(aligned?o.a[2]:o.b[2]))<eps&&Math.abs(b[2]-(aligned?o.b[2]:o.a[2]))<eps;
      });
      if(others.length&&others.every(o=>dist(face.gradient,o.face.gradient)<eps)){
        for(const o of others)groups[find(o.face.id)]=find(face.id);
        continue;
      }
      const kind=!others.length?'edge':dot(face.gradient,first.inward)>eps&&others.every(o=>dot(o.face.gradient,o.inward)>eps)?'valley':Math.abs(a[2]-b[2])<eps?'ridge':'hip';
      lines.push({a:a.slice(0,2),b:b.slice(0,2),length:Math.hypot(...a.map((v,i)=>v-b[i])),kind,blocks:[...new Set(owners.map(o=>o.face.block))],...(includeWorld?{world:[a,b]}:{})});
    }
    const slopes=[],combined=new Map();
    for(const f of faces){
      const id=find(f.id);
      if(!combined.has(id))combined.set(id,[]);
      combined.get(id).push(f);
    }
    for(const group of combined.values()){
      const f=group[0],magnitude=Math.hypot(...f.gradient);
      if(magnitude<eps)continue;
      const d=f.gradient.map(x=>-x/magnitude),normal=[-d[1],d[0]],all=group.flatMap(f=>f.points);
      const origin=all.reduce((a,p)=>[a[0]+p[0]/all.length,a[1]+p[1]/all.length],[0,0]);
      const intervals=[];
      for(const member of group){
        const local=member.points.map(p=>{const q=[p[0]-origin[0],p[1]-origin[1]];return [dot(q,d),dot(q,normal)];});
        const hits=[];
        for(let i=0;i<local.length;i++){
          const [x,y]=local[i],[u,v]=local[(i+1)%local.length];
          if((y<=0&&v>0)||(v<=0&&y>0))hits.push(x+(u-x)*(-y)/(v-y));
        }
        hits.sort((a,b)=>a-b);
        for(let i=0;i+1<hits.length;i+=2)intervals.push([hits[i],hits[i+1]]);
      }
      intervals.sort((a,b)=>a[0]-b[0]);
      const merged=[];
      for(const [a,b] of intervals){
        const last=merged[merged.length-1];
        if(last&&a<=last[1]+eps)last[1]=Math.max(last[1],b);
        else merged.push([a,b]);
      }
      const [lo,hi]=merged.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0]||[0,0];
      if(hi-lo<eps)continue;
      const point=t=>[origin[0]+t*d[0],origin[1]+t*d[1]];
      slopes.push({a:point(lo),b:point(hi),length:(hi-lo)*Math.hypot(1,magnitude),pitch:f.pitch,block:f.block,face:f.index});
    }
    return {lines,slopes};
  }
  // Markers use the same footprint as the takeoff. Heights only illustrate the fittings.
  function projectRoofMarkers(layout,markers,project){
    if(!markers.length||layout.overlaps.size)return [];
    const surfaces=layout.parts.flatMap(part=>part.model.facets.map(f=>({part,points:f.plan.map(part.point)})));
    const lift=({part},p)=>[...p,worldHeight(part,roofLocal(part,p))];
    const objects=[];
    for(const [index,m] of markers.entries()){
      const {kind,x,y,w,h}=m;
      const roof=surfaces.filter(s=>levelOf(s.part.block)===levelOf(m));
      const add=(points,color)=>objects.push({index,kind,color,points:points.map(project)});
      if(kind==='valley'||kind==='wall'){
        const segments=splitSurfaceLine(roof,[x,y+(m.flip?h:0)],[x+w,y+(m.flip?0:h)]);
        for(const {surface,points} of segments||[])add(points.map(p=>lift(surface,p)),kind==='wall'?'#ffce45':'#ff6247');
        continue;
      }
      const patches=roof.map(surface=>({surface,points:clipRectangle(surface.points,m)})).filter(p=>polygonArea(p.points)>1e-8);
      if(Math.abs(patches.reduce((sum,p)=>sum+polygonArea(p.points),0)-w*h)>Math.max(1e-5,w*h*1e-6))continue;
      const bases=patches.map(({surface,points})=>points.map(p=>lift(surface,p)));
      if(kind==='decking'||kind==='pipe'){
        for(const base of bases)add(base,kind==='decking'?'#e9ae59':'#b8d5e6');
        if(kind==='decking')continue;
      }
      const cx=x+w/2,cy=y+h/2,r=Math.min(w,h);
      const perimeter=kind==='pipe'?Array.from({length:12},(_,i)=>[cx+r*.3*Math.cos(i*Math.PI/6),cy+r*.3*Math.sin(i*Math.PI/6)]):[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
      const height=Math.max(...bases.flat().map(p=>p[2]))+r*({chimney:1.6,duct:.9,pipe:1.1,vent:.35}[kind]||.5);
      const cap=perimeter.map(p=>[...p,height]);
      const sides=[];
      perimeter.forEach((a,i)=>{
        const segments=splitSurfaceLine(roof,a,perimeter[(i+1)%perimeter.length])||[];
        for(const {surface,points} of segments){
          const base=points.map(p=>lift(surface,p));
          const side=[...base,...points.slice().reverse().map(p=>[...p,height])];
          const depth=side.reduce((sum,p)=>sum+project(p)[2],0)/4;
          sides.push({side,depth,color:kind==='chimney'?(i%2?'#a04b35':'#c87653'):(i%2?'#748fa4':'#a4bfce')});
        }
      });
      for(const {side,color} of sides.sort((a,b)=>a.depth-b.depth))add(side,color);
      add(cap,kind==='chimney'?'#f1b58c':'#dbe9f2');
      if(kind==='vent'){
        for(const k of [.25,.5,.75])add([[x+w*.12,y+k*h,height],[x+w*.88,y+k*h,height]],'#2b4459');
      }else{
        const opening=cap.map(([px,py,z])=>[cx+(px-cx)*.72,cy+(py-cy)*.72,z]);
        add(opening,kind==='duct'?'#567084':'#263849');
      }
    }
    // Draw surface markings first, then fittings from back to front.
    const depth=objects.map(o=>o.points.reduce((sum,p)=>sum+p[2],0)/o.points.length);
    const order=markers.map((m,index)=>({index,depth:0,count:0,surface:['decking','valley'].includes(m.kind)}));
    objects.forEach((o,i)=>{order[o.index].depth+=depth[i];order[o.index].count++;});
    order.sort((a,b)=>Number(b.surface)-Number(a.surface)||a.depth/Math.max(a.count,1)-b.depth/Math.max(b.count,1));
    return order.flatMap(({index})=>objects.filter(o=>o.index===index));
  }
  function isometricRoof(layout,angle=45,mode='isometric',elevation=35.264389682754654,includeDimensions=false,markers=[]){
    if(!layout.parts.length)return null;
    const radians=angle*Math.PI/180,cos=Math.cos(radians),sin=Math.sin(radians),elev=Math.max(4,Math.min(89,Number.isFinite(elevation)?elevation:35.264389682754654))*Math.PI/180;
    const centerX=(Math.min(...layout.parts.map(p=>p.x))+Math.max(...layout.parts.map(p=>p.x+p.w)))/2;
    const centerY=(Math.min(...layout.parts.map(p=>p.y))+Math.max(...layout.parts.map(p=>p.y+p.h)))/2;
    const extent=Math.max(...layout.parts.map(p=>Math.hypot(Math.abs(p.x-centerX)+p.w,Math.abs(p.y-centerY)+p.h,p.model.rise+eaveOf(p.block))),1),distance=extent*3.1;
    const project=([x,y,z])=>{
      const u=cos*(x-centerX)-sin*(y-centerY),v=sin*(x-centerX)+cos*(y-centerY),depth=v*Math.cos(elev)+z*Math.sin(elev);
      const perspective=mode==='perspective'?distance/Math.max(distance-depth,distance/4):1;
      return [u*perspective,(v*Math.sin(elev)-z*Math.cos(elev))*perspective,depth];
    };
    const light=[-.38,-.46,.8],faces=[],valleys=[];
    let maxRise=0;
    const normalize=v=>{const length=Math.hypot(...v)||1;return v.map(n=>n/length);};
    function shade(points){
      const a=points[0],b=points[1],u=b.map((v,i)=>v-a[i]);
      let normal=[0,0,1];
      for(const c of points.slice(2)){
        const v=c.map((n,i)=>n-a[i]),cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
        if(Math.hypot(...cross)>1e-8){normal=normalize(cross);if(normal[2]<0)normal=normal.map(n=>-n);break;}
      }
      const intensity=Math.max(0,normal.reduce((n,v,i)=>n+v*light[i],0));
      return Math.round(35+intensity*33);
    }
    layout.parts.forEach((p,index)=>{
      const world=point=>{const [x,y]=p.point(point),z=worldHeight(p,point);maxRise=Math.max(maxRise,z-eaveOf(p.block));return [x,y,z];};
      p.model.facets.forEach(f=>{
        const vertices=f.plan.map(world),points=vertices.map(project);
        faces.push({points,depth:points.reduce((n,v)=>n+v[2],0)/points.length,shade:shade(vertices),block:index,overlap:layout.overlaps.has(index)});
      });
      for(const line of p.model.valleys||[])valleys.push(line.map(v=>project(world(v))));
    });
    faces.sort((a,b)=>a.depth-b.depth);
    const objects=projectRoofMarkers(layout,markers,project);
    const points=[...faces,...objects].flatMap(f=>f.points),minX=Math.min(...points.map(p=>p[0])),maxX=Math.max(...points.map(p=>p[0])),minY=Math.min(...points.map(p=>p[1])),maxY=Math.max(...points.map(p=>p[1]));
    const dimensions=[];
    // Face depth at a projected point, for suppressing dimensions of hidden roof edges.
    function depthAt(face,point){
      const polygon=face.points;let inside=false;
      for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
        const a=polygon[i],b=polygon[j];
        if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
      }
      if(!inside)return -Infinity;
      const a=polygon[0];
      for(let i=1;i<polygon.length-1;i++){
        const b=polygon[i],c=polygon[i+1],ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-uy*vx;
        if(Math.abs(det)<1e-8)continue;
        const x=point[0]-a[0],y=point[1]-a[1],s=(x*vy-y*vx)/det,t=(ux*y-uy*x)/det;
        if(mode==='perspective'){
          const inverse=(1-s-t)/(distance-a[2])+s/(distance-b[2])+t/(distance-c[2]);
          return distance-1/inverse;
        }
        return a[2]+s*(b[2]-a[2])+t*(c[2]-a[2]);
      }
      return -Infinity;
    }
    if(objects.length){
      // Hide pieces behind a higher roof plane when the viewer orbits the model.
      for(let i=objects.length-1;i>=0;i--){
        const shape=objects[i],center=shape.points.reduce((p,q)=>p.map((n,j)=>n+q[j]/shape.points.length),[0,0,0]);
        // Screen-space averages need reciprocal depth for perspective projection.
        if(mode==='perspective'){
          const inverse=shape.points.reduce((sum,p)=>sum+1/(distance-p[2]),0)/shape.points.length;
          center[2]=distance-1/inverse;
        }
        if(faces.some(face=>depthAt(face,center)>center[2]+1e-5))objects.splice(i,1);
      }
    }
    const outlines=[],joined=new Set((layout.connections||[]).flatMap(({main,wing})=>[main,wing]));
    if(includeDimensions||joined.size){
      for(const line of planAnnotations(layout,true).lines){
        const [a,b]=line.world,mid=project(a.map((x,i)=>(x+b[i])/2));
        if(faces.some(face=>depthAt(face,mid)>mid[2]+1e-5))continue;
        if(line.kind!=='valley'&&line.blocks.some(i=>joined.has(i)))outlines.push([project(a),project(b)]);
        if(includeDimensions)dimensions.push({a:project(a).slice(0,2),b:project(b).slice(0,2),length:line.length,kind:line.kind});
      }
    }
    return {faces,valleys,objects,outlines,maxRise,bounds:{minX,maxX,minY,maxY},...(includeDimensions?{dimensions}:{})};
  }
  const api={levelOf,fitShed,resizeShed,quoteLayout,calculate,disposalLoads,measureFacets,createTemplate,layoutPlan,gableJunctions,layoutAccessories,roofElevation,isometricRoof,planAnnotations,polygonArea,simplePolygon};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.KN3XRoofMath=api;
})(typeof window!=='undefined'?window:globalThis);
