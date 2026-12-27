/* The surface is swept around a three-dimensional trefoil.
   Projection of each circular cross-section is an ellipse. */
(() => {
  const canvas = document.querySelector('#knot');
  if (!canvas?.getContext) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const stage = canvas.parentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const { sin, cos, PI, atan2, abs, min, max, hypot } = Math;
  const tau = PI * 2;
  const ringCount = 506;
  const tube = .363;
  const rings = Array.from({length:ringCount}, (_,i) => {
    const t = tau * i / ringCount;
    const dx = .49*cos(t) + 2*cos(2*t);
    const dy = -.49*sin(t) + 2*sin(2*t);
    const dz = -1.71*cos(3*t);
    const length = hypot(dx,dy,dz);
    return {
      x:.49*sin(t)+sin(2*t), y:.49*cos(t)-cos(2*t), z:-.57*sin(3*t),
      nx:dx/length, ny:dy/length, nz:dz/length,
      orange:t>2.47 && t<3.96
    };
  });
  let rx=.185, ry=.05, rz=.72;
  let targetX=rx, targetY=ry, targetZ=rz;
  let frame=0, drag=null, lastTime=0;
  const rgb = getComputedStyle(document.body).getPropertyValue('--paper').trim();
  const accent = getComputedStyle(document.body).getPropertyValue('--hot').trim();
  function draw(){
    const width=canvas.width, height=canvas.height;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,width,height);
    let xMin=Infinity,xMax=-Infinity,yMin=Infinity,yMax=-Infinity;
    const ca=cos(rx),sa=sin(rx),cb=cos(ry),sb=sin(ry),cc=cos(rz),sc=sin(rz);
    const project = (x,y,z) => {
      const v=ca*y+sa*z,w=-sa*y+ca*z,u=cb*x+sb*w;
      return [cc*u-sc*v,sc*u+cc*v,cb*w-sb*x];
    };
    for(const r of rings){
      [r.u,r.v,r.depth]=project(r.x,r.y,r.z);
      const [i,j,k]=project(r.nx,r.ny,r.nz);
      r.tilt=atan2(i,-j);
      r.ratio=abs(k);
      xMin=min(xMin, r.u); xMax=max(xMax,r.u);
      yMin=min(yMin, r.v); yMax=max(yMax,r.v);
    }
    const scale=.965*min(width/(xMax-xMin+tube*2),height/(yMax-yMin+tube*2));
    ctx.translate(width/2-scale*(xMax+xMin)/2,height/2-scale*(yMax+yMin)/2);
    rings.sort((a,b)=>a.depth-b.depth);
    for(const r of rings){
      ctx.beginPath();
      ctx.ellipse(scale*r.u,scale*r.v,scale*tube,scale*tube*r.ratio,r.tilt,0,tau);
      ctx.closePath();
      ctx.globalAlpha=.168;
      ctx.fillStyle=rgb;
      ctx.fill();
      ctx.globalAlpha=1;
      ctx.strokeStyle=r.orange?accent:'#151616';
      ctx.lineWidth=(2.26+.46*r.depth)*scale/225;
      ctx.stroke();
    }
    ctx.setTransform(1,0,0,1,0,0);
  }
  function size(){
    const width=Math.round(canvas.clientWidth*min(3,max(devicePixelRatio,2.1)));
    if(width<1)return;
    canvas.width=width;
    canvas.height=Math.round(width*canvas.clientHeight/canvas.clientWidth);
    draw();
  }
  function tick(time){
    frame=0;
    const blend=reduce.matches?1:1-Math.exp(-min(50,time-lastTime)/(drag?36:120));
    lastTime=time;
    rx+=(targetX-rx)*blend;ry+=(targetY-ry)*blend;rz+=(targetZ-rz)*blend;
    const more=abs(targetX-rx)+abs(targetY-ry)+abs(targetZ-rz)>.0009;
    if(!more){rx=targetX;ry=targetY;rz=targetZ}
    draw();
    if(more)frame=requestAnimationFrame(tick);
  }
  function update(){
    if(!frame)frame=requestAnimationFrame(tick);
  }
  const limit=(v,b)=>min(b,max(-b,v));
  function reset(){
    targetX=.185;targetY=.05;targetZ=.72; update();
  }
  function turn(){
    targetZ+=tau/3;
    targetX=.185;targetY=.05;update();
  }
  stage.addEventListener('pointerdown',e=>{
    if(e.button!==0 || drag)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:targetZ,moved:false};
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('dragging');
  });
  stage.addEventListener('pointermove',e=>{
    if(drag&&e.pointerId===drag.id){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(hypot(dx,dy)>5)drag.moved=true;
      if(!drag.moved)return;
      targetZ=drag.angle+dx*5/stage.clientWidth;
      targetX=.185+limit(dy/stage.clientHeight,.36);
      targetY=.05+limit(dx/stage.clientWidth,.29);
      update();
    }else if(!drag && e.pointerType==='mouse' && !reduce.matches){
      const box=stage.getBoundingClientRect();
      targetX=.185+.20*((e.clientY-box.top)/box.height-.5);
      targetY=.05+.24*((e.clientX-box.left)/box.width-.5);
      update();
    }
  });
  stage.addEventListener('pointerleave',()=>{
    if(!drag){targetX=.185;targetY=.05;update()}
  });
  function stop(e){
    if(!drag||e.pointerId!==drag.id)return;
    const wasDrag=drag.moved;
    drag=null;
    stage.classList.remove('dragging');
    if(wasDrag){targetX=.185;targetY=.05;update()}
    if(e.type==='pointerup'&&!wasDrag)turn();
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,stop);
  stage.addEventListener('click',e=>{if(e.detail===0)turn()});
  stage.addEventListener('keydown',e=>{
    if(e.key==='Home'){e.preventDefault();reset()}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      targetZ+=e.key==='ArrowLeft'?-.32:.32;update();
    }
  });
  new ResizeObserver(size).observe(canvas);
  size();
  stage.classList.add('ready');
})();

