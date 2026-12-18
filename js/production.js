// Q1 module line. Each carrier indexes through six bays. The two covered
// ends conceal the return. Pickup and seating share one continuous clock.
function carrierPose(t,slot){
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  const cycle=t/7,station=(Math.floor(cycle)+slot)%6,f=cycle%1;
  const advance=smooth((f-.59)/.41);
  const seat=smooth((f-.09)/.27);
  const lift=1-seat+smooth((f-.42)/.17);
  const dock=smooth((f-.035)/.14)*(1-smooth((f-.405)/.145));
  const scan=smooth((f-.055)/.19)-2*smooth((f-.245)/.18)+smooth((f-.425)/.15);
  return {station,x:-40+4*(station+advance),advance,seat,lift,
    dock,scan,
    feed:smooth((f-.59)/.38),withdraw:1-smooth(f/.22),
    shell:station>=1,scanner:station>=2,visible:station!==5||advance===0};
}

function createModuleLine(T,root,{box,batch,pipeZ,cylinder,steel,dark,edge,beam,paint,light,
  assembly,obstacle,shade,sign,label,shellAsset,lean}){
  const z=-74,base=.85,bank=new T.Group();
  bank.name='Q1 / Autonomous chassis line';root.add(bank);
  obstacle('q1-rover-line',-30,z,24.2,4.6);
  shade(-30,z,27,6.2);
  box(dark,-30,.21,z,24,.42,4.46);
  box(steel,-30,.444,z,23.98,.075,4.46);
  for(const s of [-1,1]){
    box(beam,-30,.61,z+s*1.12,23.97,.31,.19);
    box(paint,-30,.73,z+s*1.12,23.98,.052,.207);
    box(beam,-30,4.04,z+s*1.65,24,.32,.22);
    box(edge,-30,3.866,z+s*1.65,24,.054,.38);
    box(beam,-30,4.26,z+s*.7,24,.25,.2);
    for(let i=0;i<7;i++){
      const x=-41.83+i*3.94;
      box(beam,x,2.2,z+s*1.65,.18,3.55,.18);
      box(paint,x,.984,z+s*1.65,.218,1.02,.218);
      box(steel,x,.554,z+s*1.65,.37,.152,.37);
      if(i===6)continue;
      box(light,x+1.97,3.807,z+s*1.65,3.47,.055,.135);
      box(paint,x+1.97,1.34,z+s*2.04,3.95,.084,.087);
      box(steel,x+1.97,.877,z+s*2.04,3.92,.065,.066);
      for(const end of [0,1.97])box(paint,x+end,.93,z+s*2.04,.081,.92,.081);
    }
  }
  for(let i=0;i<72;i++){
    const x=-41.85+i*.333;
    batch(pipeZ,steel,x,.677,z,.215,.215,2.14);
    batch(pipeZ,dark,x,.652,z+1.221,.105,.105,.071);
  }
  for(const x of [-40,-20]){
    box(steel,x,3.865,z,3.64,.38,3.24);
    for(const side of [-1,1]){
      box(dark,x,2.13,z+side*1.56,3.6,3.23,.116);
      for(let i=0;i<9;i++)box(steel,x-1.56+.39*i,2.25,z+side*1.633,.351,2.83,.078);
    }
    box(beam,x+(x<-30?-1.78:1.78),2.14,z,.13,3.28,3.11);
    sign(label(x<-30?'01  /  CHASSIS':'06  /  DISPATCH','AUTONOMOUS SYSTEMS','#6ce3ec'),x,2.49,z+1.69,2.94,.66,0);
  }
  for(const [x,name] of [[-36,'DRIVE'],[-32,'BODY'],[-28,'OPTICS'],[-24,'TEST']]){
    box(steel,x,4.03,z,.4,.39,3.26);
    box(dark,x,4.19,z+1.824,3.56,.55,.133);
    sign(label(name,'ROVER  /  07','#52d2dc'),x,4.19,z+1.899,2.93,.49,0);
  }
  // Tooling and workpieces share meshes. Only the model at the first
  // station is authored here. The remaining five reuse the same buffers.
  const on=(parent)=>{const group=new T.Group();parent.add(group);return group};
  const black=0x17222d,silver=0xb5c3c9,blue=0x328c9c,yellow=0xe8a029;
  const jig=on(bank),lower=assembly(jig);
  lower.box(black,0,-.03,0,2.45,.09,2.16);
  lower.box(silver,0,.296,0,1.04,.161,1.54);
  for(const s of [-1,1]){
    lower.box(black,s*.36,.448,0,.102,.181,1.71);
    lower.box(blue,s*.32,.532,0,.06,.012,1.43);
    for(const end of [-1,1]){
      lower.box(black,s*.433,.524,end*.793,.178,.19,.12);
      lower.add(new T.CylinderGeometry(.074,.074,.046,12),silver,s*.433,.563,end*.85,Math.PI/2);
      lower.add(new T.CylinderGeometry(.054,.054,.016,12),blue,s*.433,.563,end*.877,Math.PI/2);
    }
    lower.add(new T.CylinderGeometry(.091,.091,1.54,10),silver,0,.392,.575*s,0,0,Math.PI/2);
    lower.box(yellow,0,-.026,s*1.082,1.9,.056,.016);
    for(const t of [-1,1]){
      const x=s*.753,d=t*.575;
      lower.add(new T.CylinderGeometry(.386,.386,.286,24),black,x,.389,d,0,0,Math.PI/2);
      lower.add(new T.CylinderGeometry(.183,.183,.302,16),silver,x,.389,d,0,0,Math.PI/2);
      lower.add(new T.CylinderGeometry(.117,.117,.326,12),black,x,.389,d,0,0,Math.PI/2);
      for(let i=0;i<14;i++){
        const a=i*Math.PI/7;
        lower.add(new T.BoxGeometry(.262,.031,.085),0x2b3037,x,.389+.373*Math.cos(a),d+.373*Math.sin(a),a);
      }
    }
  }
  lower.done();
  const shells=on(bank),simple=assembly(shells);
  simple.box(0xdde4e9,0,.69,0,1.063,.46,1.74,.103);
  simple.box(0xa0b8c4,0,1.02,0,.823,.34,1.1,.095);
  simple.done();
  const scanner=on(bank),optics=assembly(scanner);
  optics.add(new T.CylinderGeometry(.138,.217,.132,16),black,0,1.279,-.12);
  optics.add(new T.SphereGeometry(.164,16,10),silver,0,1.41,-.12);
  optics.add(new T.CylinderGeometry(.088,.107,.126,16),black,0,1.41,.031,Math.PI/2);
  optics.add(new T.CylinderGeometry(.062,.062,.014,16),blue,0,1.41,.102,Math.PI/2);
  optics.done();
  const units=Array.from({length:6},(_,i)=>{
    const copy=o=>{if(!i)return o;const c=o.clone();bank.add(c);return c};
    return {jig:copy(jig),shell:copy(shells),scanner:copy(scanner)};
  });
  const heads=[];
  // Drive station. Mate both axle test plugs while the pallet is locked.
  // Retract before indexing so the carrier never passes through the probes.
  const probes=[];
  for(const end of [-1,1]){
    box(beam,-36,.888,z+end*1.57,1.38,.816,.424);
    box(steel,-36,1.274,z+end*1.57,1.44,.097,.557);
    box(paint,-36,1.023,z+end*1.79,1.17,.099,.027);
    const sled=on(bank),tool=assembly(sled);
    tool.box(black,0,0,0,1.22,.189,.273,.028);
    for(const side of [-1,1]){
      const x=side*.433;
      tool.box(yellow,x,0,0,.28,.245,.27,.033);
      for(const [d,r,len,color] of [[.174,.102,.11,black],[.27,.071,.153,silver],[.365,.056,.071,blue]]){
        tool.add(new T.CylinderGeometry(r,r,len,12),color,x,0,-end*d,Math.PI/2);
      }
    }
    tool.done();probes.push({end,sled});
  }
  // Optics checkout. Three physical calibration targets on the far rail
  // correspond to the left, centre and right limits of the sensor sweep.
  for(const dx of [-.95,0,.95]){
    const x=-24+dx;
    box(beam,x,1.85,z-1.58,.076,1.8,.092);
    box(dark,x,2.26,z-1.53,.62,.63,.128);
    box(steel,x,2.26,z-1.456,.541,.541,.031);
    for(const s of [-1,1])box(dark,x+.12*s,2.26+.12*s,z-1.435,.24,.24,.024);
    batch(pipeZ,light,x,2.26,z-1.413,.088,.088,.034);
  }
  obstacle('q1-parts-magazines',-30,z-3.37,6.4,2.1);
  for(const [x,h] of [[-32,1.23],[-28,1.56]]){
    // Rear magazines feed each head while the previous carrier indexes out.
    box(steel,x,1.15,z-3.37,2.32,2.3,2.07);
    box(dark,x,3.24,z-4.34,2.32,1.88,.12);
    box(beam,x,4.18,z-3.36,2.32,.19,2.08);
    for(const s of [-1,1]){
      box(steel,x+s*1.05,3.18,z-3.37,.22,1.82,2.07);
      box(paint,x+s*1.05,3.18,z-2.323,.16,1.73,.04);
      box(edge,x+s*.69,3.69,z-1.94,.105,.132,4.03);
      box(light,x+s*.69,3.612,z-1.94,.05,.018,3.96);
    }
    const holder=on(bank),grab=assembly(holder);
    grab.box(yellow,0,.118,0,1.08,.21,.66,.036);
    for(const s of [-1,1]){
      grab.box(black,.334*s,.026,0,.118,.097,.61);
      grab.add(new T.CylinderGeometry(.068,.068,1.32,12),silver,s*.277,.843,0);
      batch(cylinder,dark,x+s*.277,3.645,z,.19,1.594,.19);
    }
    grab.done();
    const slide=on(bank),pusher=assembly(slide);
    const rear=h===1.23?-.91:-.31,y=h===1.23?3.01:3.31;
    pusher.box(steel,0,3.696,rear,1.54,.185,.18);
    pusher.box(black,0,(3.68+y)/2,rear,.134,3.68-y,.154);
    pusher.box(yellow,0,y,rear,h===1.23?.87:.28,.146,.16);
    pusher.done();
    heads.push({x,h,holder,slide});
  }
  let clock=0,last=null,requested=false;
  const center=new T.Vector3(-30,2,z);
  return (eye,time,powered)=>{
    const dt=last==null?0:Math.min(.12,Math.max(0,time-last));last=time;
    const d=eye.distanceToSquared(center);
    bank.visible=d<(lean?40:71)**2;
    if(!bank.visible)return;
    if(powered)clock+=dt;
    if(!requested&&d<(lean?17:34)**2){
      requested=true;
      shellAsset().then(({g,mat})=>{
        for(const unit of units){
          unit.detail=new T.Mesh(g,mat);unit.shell.add(unit.detail);
        }
      }).catch(e=>console.warn('Using lightweight conveyor housings',e));
    }
    for(let i=0;i<units.length;i++){
      const {jig,shell,scanner,detail}=units[i],p=carrierPose(clock,i);
      jig.visible=p.visible;shell.visible=p.visible&&p.shell;scanner.visible=p.visible&&p.scanner;
      if(!p.visible)continue;
      if(p.station===1){
        for(const {sled,end} of probes)
          sled.position.set(-36,base+.563,z+end*(1.697-.411*p.dock));
      }
      // The lens is offset from the carrier origin. Pivot around the mast,
      // then home it before dispatch, including after an invisible return.
      const angle=p.station===3?Math.PI*p.advance:
        p.station===4?Math.PI*(1-p.advance)+.62*p.scan:0;
      scanner.rotation.y=angle;
      jig.position.set(p.x,base,z);
      if(p.station===1)shell.position.set(-32,base+1.47,z-3.37*(1-p.feed));
      else shell.position.set(p.x,base+(p.station===2?1.47*(1-p.seat):0),z);
      if(p.station===2)scanner.position.set(-28,base+1.14,z-3.37*(1-p.feed));
      else scanner.position.set(p.x,base+(p.station===3?1.14*(1-p.seat):0),z);
      scanner.position.x+=.12*Math.sin(angle);
      scanner.position.z+=.12*(Math.cos(angle)-1);
      if(detail){
        detail.visible=eye.distanceToSquared(jig.position)<(lean?12:24)**2;
        shell.children[0].visible=!detail.visible;
      }
      if(p.station===2||p.station===3){
        const {x,h,holder,slide}=heads[p.station-2];
        slide.position.set(x,0,z-3.37*(1-p.feed-p.withdraw));
        holder.position.set(x,base+h+(2.7-h)*p.lift,z);
      }
    }
  };
}

function fitReserveRotors(T,root,centers,material){
  const count=12,fan=new T.InstancedMesh(new T.BoxGeometry(.096,.89,.222),material,count*centers.length);
  fan.name='Q3 / Alternator cooling fans';
  fan.instanceMatrix.setUsage(T.DynamicDrawUsage);
  fan.frustumCulled=false;
  root.add(fan);
  const pose=new T.Matrix4();
  let phase=0,last;
  root.userData.cooling=(eye,t,power)=>{
    if(power&&last!=null)phase=(phase+Math.min(.1,Math.max(0,t-last))*2.15)%(2*Math.PI);
    last=t;
    let n=0;
    for(const p of centers){
      if(eye.distanceToSquared(p)>42*42)continue;
      for(let i=0;i<count;i++){
        const a=phase+i*Math.PI*2/count;
        pose.makeRotationX(a+.18).setPosition(p.x,p.y+.791*Math.cos(a),p.z+.791*Math.sin(a));
        fan.setMatrixAt(n++,pose);
      }
    }
    fan.count=n;fan.visible=n>0;
    if(n)fan.instanceMatrix.needsUpdate=true;
  };
}

// Factory assistants walk a clear line between two work bays, pause to
// inspect a station and yield to people and vehicles. They carry no weapons.
function serviceWalkers(T,root,actors,assembly,shadow){
  const white=0xd4dbdb,black=0x15212b,joint=0x455967,amber=0xeaa53a;
  const template=new T.Group();
  function part(name,parent,x,y,z,build){
    const group=new T.Group();group.name=name;parent.add(group);group.position.set(x,y,z);
    const kit=assembly(group,.32,.48);
    build(kit);kit.done();return group;
  }
  const hub=new T.CylinderGeometry(.079,.079,.148,12);
  part('shell',template,0,1.265,0,k=>{
    k.box(black,0,-.19,0,.231,.37,.204,.065);
    k.box(joint,0,-.326,0,.34,.159,.218,.048);
    k.box(white,0,.039,0,.417,.36,.271,.09);
    k.box(black,0,.074,.135,.239,.14,.031,.025);
    k.box(0x57e4f2,0,.085,.153,.161,.022,.012,.003);
    k.box(amber,0,-.053,.135,.211,.024,.013,.004);
    k.box(black,0,.23,0,.122,.163,.12,.018);
    k.box(joint,0,.03,-.157,.299,.321,.111,.038);
    for(let j=0;j<4;j++)k.box(black,0,.102-.04*j,-.216,.195,.017,.022,.005);
    for(let j=0;j<3;j++)k.box(joint,0,-.19+j*.039,.1,.239,.021,.044,.005);
  });
  part('scanner',template,0,1.655,0,k=>{
    k.box(white,0,0,0,.263,.257,.229,.063);
    k.box(black,0,.014,.082,.269,.122,.106,.047);
    for(const s of [-1,1]){
      k.add(new T.CylinderGeometry(.047,.047,.022,16),joint,.13*s,0,0,0,0,Math.PI/2);
      k.add(new T.CylinderGeometry(.029,.029,.025,12),amber,.133*s,0,0,0,0,Math.PI/2);
      k.add(new T.CylinderGeometry(.015,.015,.03,10),black,.136*s,0,0,0,0,Math.PI/2);
      k.box(0x65faff,.056*s,.014,.137,.068,.021,.012,.006);
      for(let i=0;i<3;i++)k.box(joint,.043*s,-.066+i*.012,.113,.037,.005,.006);
    }
  });
  for(const s of [-1,1]){
    const arm=part('arm'+s,template,s*.255,1.386,0,k=>{
      k.add(hub,joint,0,0,0,0,0,Math.PI/2);
      k.box(black,0,-.158,0,.097,.32,.097);
      k.box(white,s*.016,-.122,0,.126,.237,.166,.042);
      k.box(amber,s*.016,-.148,0,.128,.038,.169);
      k.add(hub,joint,0,-.313,0,0,0,Math.PI/2);
      k.add(new T.CylinderGeometry(.05,.05,.022,12),black,s*.078,-.313,0,0,0,Math.PI/2);
    });
    part('elbow'+s,arm,0,-.313,0,k=>{
      k.box(white,0,-.148,0,.126,.245,.133,.035);
      k.box(joint,0,-.183,.065,.08,.078,.014,.005);
      k.box(0x71cedb,0,-.183,.074,.058,.046,.007);
      k.box(black,0,-.313,0,.084,.115,.103,.021);
      for(const v of [-1,1])k.box(joint,0,-.387,v*.041,.069,.084,.026,.007);
    });
    arm.rotation.z=s*.085;
    const thigh=part('thigh'+s,template,s*.107,.915,0,k=>{
      k.box(black,0,-.193,0,.103,.42,.121);
      k.box(white,0,-.182,0,.161,.282,.169,.045);
      k.box(joint,0,-.186,.085,.077,.176,.019);
      k.add(hub,joint,0,-.408,0,0,0,Math.PI/2);
    });
    const shin=part('shin'+s,thigh,0,-.408,0,k=>{
      k.box(black,0,-.2,0,.091,.405,.086);
      k.box(white,0,-.153,.018,.126,.229,.152,.034);
      k.box(amber,0,-.139,.097,.093,.043,.014);
      for(const v of [-1,1])k.add(new T.CylinderGeometry(.015,.015,.182,8),joint,.05*v,-.303,0);
    });
    part('boot'+s,shin,0,-.408,0,k=>{
      k.box(black,0,-.024,.037,.166,.099,.295,.029);
      k.box(joint,0,.011,.054,.156,.089,.226,.031);
    });
  }
  const foot=new T.Mesh(new T.PlaneGeometry(1.28,1.09),shadow);
  foot.rotation.x=-Math.PI/2;foot.position.y=.042;template.add(foot);
  for(const [i,[lo,hi,z]] of [[-41,-21,-68.07],[-42,-22,-51.95],[21,43,-65.2],[-57,-39,48]].entries()){
    const mesh=template.clone();root.add(mesh);
    mesh.name='Autonomous technician '+(i+1);
    const pos=mesh.position,probe=new T.Vector3(),head=mesh.getObjectByName('scanner');
    const legs=[-1,1].map(s=>['arm','thigh','shin','boot','elbow'].map(name=>mesh.getObjectByName(name+s)));
    const actor={id:'service-'+i,mesh,pos,radius:.35,kind:'assistant',
      reset(){
        pos.set(lo+3+i*2,0,z);this.dir=i%2?-1:1;
        mesh.rotation.y=this.dir*Math.PI/2;this.wait=this.phase=this.weight=0;
      },
      step(dt,clear){
        this.wait=Math.max(0,this.wait-dt);
        const dx=dt*1.14*this.dir;
        probe.copy(pos);probe.x+=dx;
        let moving=false;
        if(!this.wait){
          if(probe.x<lo||probe.x>hi||!clear(pos,probe,this)){
            this.wait=1.83;this.dir*=-1;
          }else{
            pos.copy(probe);this.phase+=Math.abs(dx)*Math.PI/.626;moving=true;
          }
        }
        this.weight+=((moving?1:0)-this.weight)*(1-Math.exp(-dt*14));
        const turn=this.dir*Math.PI/2-mesh.rotation.y;
        mesh.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*5));
        head.rotation.y=this.wait?.58*Math.sin(this.wait*2.6):.094*Math.cos(this.phase);
        for(let n=0;n<2;n++){
          const [arm,thigh,shin,boot,elbow]=legs[n],a=this.phase+n*Math.PI;
          // Track the floor at conveyor-aisle walking speed during stance.
          // Both links measure .408 m. Solve the ankle target in the hip plane.
          const phase=(a/Math.PI)%2,t=phase-1;
          const swing=(phase<1?1-2*phase:2*t*t*(3-2*t)-1)*this.weight;
          const reach=.313*swing,lift=phase<1?0:.096*Math.sin(Math.PI*t)**2*this.weight;
          const drop=.802-.056*(Math.cos(this.phase)*this.weight)**2-lift;
          thigh.position.y=drop+lift+.074;
          const flex=2*Math.acos(Math.min(1,Math.hypot(drop,reach)/.816));
          const inspect=this.wait&&n===0?Math.sin(this.wait*Math.PI/1.83):0;
          arm.rotation.x=.36*swing-.11-.46*inspect;
          elbow.rotation.x=-.39+.16*swing-.88*inspect;
          thigh.rotation.x=-Math.atan2(reach,drop)-flex*.5;
          shin.rotation.x=flex;boot.rotation.x=-thigh.rotation.x-flex;
        }
      }};
    actor.reset();actors.push(actor);
  }
}
