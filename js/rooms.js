// R06. Coordinates inside a room are measured from the corridor centerline.
function equipRooms(api){
  const {keyboard,seating,controls,office,T,id,scene,part,asset,own,surface,glow,photo,metal,dark,trim,black,white,neon,tube,face,label,panel,corporate,site,actor,flags}=api;
  const bays=surface(0xffffff,asset('images/06_props/interiors/facility-bays.png'));
  const kit=surface(0xffffff,asset('images/06_props/interiors/plant-kit.png'));
  kit.alphaTest=.48;kit.side=T.DoubleSide;
  const red=surface(0xda5233,photo('pipes/pipe_red_paint_worn'),.18);
  const iron=surface(0x6f787e,photo('metals/cast_iron_rough'),.45);
  const zinc=surface(0xdee7ee,photo('metals/galvanized_zinc_spangle'),.38);
  const pale=surface(0xf8faff,metal.map);
  const oak=office?.wood||pale;
  const safety=surface(0xffb93d,photo('machinery/crane_safety_yellow_chipped_v05b04'),.2);
  const screens=new Map();
  function terminal(name){
    if(!screens.has(name))screens.set(name,glow(0xd7ecff,asset('images/04_signage/terminals/v03_'+name+'.png')));
    return screens.get(name);
  }
  const crop=new Map(),moving=[];
  function tile(mat,n,x,y,z,w,h,a,rect=[.008,.008,.992,.992]){
    const cols=mat===kit?4:3,k=[cols,n,...rect].join('/');
    if(!crop.has(k)){
      const g=own(new T.PlaneGeometry()),uv=g.attributes.uv;
      for(let j=0;j<4;j++)uv.setXY(j,(n%cols+rect[j%2?2:0])/cols,1-(Math.floor(n/cols)+rect[j<2?1:3])/4);
      crop.set(k,g);
    }
    const m=new T.Mesh(crop.get(k),mat);m.scale.set(w,h,1);m.position.set(x,y,z);m.rotation.y=a;scene.add(m);return m;
  }
  const names={G:['visitor_reception','security',null,'administration',null,null],B:['boiler_room','electrical_room','mechanical_services','maintenance',null,null],L:['research_laboratory','prototype_laboratory','testing_facility','engineering',null,'advanced_computing']};
  const keys={G:['host','guard','records','desk','meeting','aid'],B:['heat','ups','pump','parts','fan','shelter'],L:['scientist','sample','scope','cad','archive','signal']};
  const axis=own(new T.CylinderGeometry(.5,.5,1,16));axis.rotateZ(Math.PI/2);
  let lounge;
  function room(i,c,s,a,title){
    const key=keys[id][i],b=id==='B',lab=id==='L';
    const box=(x,y,d,w,h,l,m,solid=false,g)=>part(c+x,y,s*d,w,h,l,m,solid,g);
    const pic=(n,x,y,d,w,h,rect)=>tile(bays,n,c+x,y,s*d,w,h,a,rect);
    const prop=(n,x,y,d,w,h,rect)=>tile(kit,n,c+x,y,s*d,w,h,a,rect);
    const post=(x,d,y,h,r,m,solid=false)=>box(x,y,d,r,h,r,m,solid,tube);
    const run=(x,y,d,len,r,m)=>box(x,y,d,len,r,r,m,false,axis);
    const screen=(x,y,d,n=8,w=1.12)=>{
      const top=key==='host'?1.17:.943;
      // Mount the neck entirely behind the LCD, clear of its emissive face.
      box(x,top+.017,d+.055,w*.39,.034,.265,dark);
      box(x,(top+y)/2,d+.098,.077,y-top,.064,metal);
      box(x,y,d+.064,.22,.15,.049,dark);
      box(x,y,d,w,.64,.09,black);
      box(x+w*.41,y-.3,d-.048,.027,.009,.006,neon);
      const view=key==='guard'?'security_live_feed':key==='host'?'public_terminal':key==='records'?'contracts':key==='desk'?'district_map':null;
      if(view)face(c+x,y,s*(d-.052),w-.055,.56,terminal(view),a);
      else pic(n,x,y,d-.052,w-.055,.56,n===4?[.22,.14,.78,.53]:n===8?[.1,.32,.65,.6]:undefined);
      box(x,y+.32,d,w-.009,.009,.085,metal);
      box(x,y-.295,d-.046,w*.94,.014,.005,dark);
      box(x,top+.011,d+.055,w*.43,.017,.28,black);
      keyboard(c+x,top,s*(d-.32),a);
    };
    const desk=(x,d,w,mat=oak,l=1.24)=>{
      box(x,.9,d,w,.085,l,mat,true);
      box(x,.871,d,w+.007,.012,l+.007,office?dark:metal);
      box(x,.842,d,w-.065,.035,l-.063,black);
      for(const side of [-1,1]){
        box(x+side*(w/2-.17),.055,d,.17,.091,l*.9,metal);
        box(x+side*(w/2-.17),.019,d,.18,.033,l*.92,black);
      }
      for(const side of [-1,1])box(x+side*(w/2-.17),.445,d,.14,.89,l*.88,dark);
      box(x,.64,d+.15,w-.28,.38,.07,office?.wood||metal);
      if(office){
        box(x,.847,d,w-.02,.018,l-.03,metal);
        seating.shadow(c+x,.013,s*d,w+.51,l+.48);
      }
    };
    function chair(x,d,side){
      const heading=['cad','archive','desk'].includes(key)?0:-side*Math.PI/2;
      seating.chair(c+x,s*d,heading);
    }
    function plant(x,d){
      lounge??=loungeKit(api);
      lounge.planter(c+x,s*d,1.25);
    }
    function bank(n,x,d,w,h=2.8,l=.76){
      box(x,h/2,d,w,h,l,dark,true);
      pic(n,x,h/2,d-l/2-.013,w-.065,h-.065);
    }
    function cabinet(x,d,n=8){
      box(x,1.18,d,1.67,2.36,.68,iron,true);prop(n,x,1.18,d-.36,1.87,2.53);
      for(const dx of [-.42,0,.42])post(x+dx,d,3.1,1.62,.055,zinc);
    }
    function station(x,d,what=title){
      site(key,what,c+x,s*d);
    }
    function npc(col,x,d,span){
      const m=actor(col,c+x,s*d);
      m.userData.route={x:m.position.x,z:m.position.z,span,key};
    }
    const sign=names[id][i];
    if(sign){
      const map=asset('images/04_signage/moonskai_labs/'+(id==='G'&&i<2?'directional_signage/':'building_identification/')+sign+'_clean.png');
      face(c+3.05,2.03,s*2.83,2.53,.54,glow(0xffffff,map),a);
    }
    // Keep the blower gallery clear of the standard service rack.
    if(b&&key!=='fan'){
      for(let j=0;j<5;j++){
        const x=-4+j*.21;
        post(x,11.42,2,4,.084,j===1?red:zinc);
        part(c+x,3.68,s*7.5,.085,9,.085,j===1?red:zinc,false,tube,Math.PI/2);
      }
      for(const d of [4,7,10]){
        box(-3.6,3.59,d,1.42,.09,.11,iron);
        for(const x of [-4.23,-2.97])post(x,d,3.79,.42,.045,zinc);
      }
      for(const y of [.44,2.75,3.36])run(0,y,11.27,10,.115,zinc);
      prop(3,-3.65,1.93,11.16,1.2,1.74);
      for(const side of [-1,1]){
        box(side*4.63,1.61,7.55,.16,3.22,.16,iron);
        for(const y of [1,1.22])part(c+side*4.53,y,s*7.5,.095,9,.095,red,false,tube,Math.PI/2);
      }
    }
    if(office)office.accents(c,s,i);
    if(!b){
      for(const side of [-1,1]){
        if(key==='host'&&side<0)continue;
        const u=c+side*4.84,angle=-side*Math.PI/2;
        if(lab){box(side*4.81,.22,7.52,.13,.44,8.76,dark);
        box(side*4.81,3.57,7.52,.14,.44,8.76,trim);
        box(side*4.76,3.31,7.52,.08,.05,8.72,white);}
        if(lab)panel('vent',u,2.62,s*8.64,2.22,angle);
        else if(i===4||i===0||i===3)panel('blinds',u,1.89,s*7.46,4.35,angle);
        else tile(bays,side<0?2:3,u,1.72,s*8.62,3.81,2.5,angle);
      }
    }
    switch(key){
      case 'host':
        bank(0,0,11.5,8.9,3.7,.44);face(c,2.48,s*11.24,3.8,1.26,corporate,a);
        box(0,.55,7.8,4.5,1.1,1.32,trim,true);box(0,1.12,7.8,4.67,.1,1.44,pale);
        for(let j=-10;j<=10;j++)box(j*.2,.53,7.12,.11,.89,.05,oak);
        box(0,1,7.105,4.24,.04,.03,neon);screen(1.48,1.49,7.85,1);
        plant(-3.46,10.25);plant(3.56,5.46);
        for(const z of [6.75,7.93,9.11])chair(4.03,z,1);
        npc(1,0,9.4,1.08);station(0,7,'Talk to Mara');break;
      case 'guard':
        bank(1,0,11.37,5.75,3.41,.49);cabinet(-3.73,10);
        desk(-.64,7.75,4.46,metal);desk(2.12,8.48,1.13,metal,2.75);
        for(const x of [-2,-1,1])screen(x,1.35,7.8,1,.95);
        prop(9,3.73,1.6,11.53,1.56,1.56);npc(4,0,9.14,.64);station(0,7,'Security • Request emitter');break;
      case 'records':
        for(const x of [-2.72,2.72])for(const d of [6.12,9.32])bank(2,x,d,3.36,2.25);
        controls.mount('badge',c-2.75,1.46,s*5.7,.49,a,()=>flags.badge||flags.pass);
        bank(2,0,11.39,5.22);desk(0,9,1.65);station(0,8.25,'Search dispatch files');break;
      case 'desk':
        bank(3,0,11.42,5,3,.42);
        for(const x of [-2.45,2.45])for(const d of [6.2,9.15]){
          desk(x,d,3);screen(x,1.4,d,4);chair(x,d-.99,Math.sign(x));
          box(x,.72,d+.58,2.98,1.4,.055,trim);
          box(x,1.44,d+.58,2.99,.036,.07,metal);
        }
        plant(0,10.61);station(-2.45,5.5,'Read work orders');break;
      case 'meeting':
        office.boardroom();
        for(const side of [-1,1])plant(side*3.65,10.44);
        pic(4,0,2.12,11.42,4.76,2.38,[.226,.144,.778,.524]);
        station(0,5.1,'Check briefing notes');break;
      case 'aid':
        bank(5,0,11.37,5.72,3.25);box(-3.62,1.16,11.34,1.41,2.32,.96,iron,true);
        prop(12,-3.62,1.16,10.846,1.43,2.32);
        site('vending','Water dispenser',c-3.62,s*10.55);
        for(const x of [-2.6,2.6]){
          post(x,6.64,.4,.8,.15,dark);post(x,6.64,.87,.1,1.53,oak,true);
          for(const q of [-1,1])chair(x+q,6.64,q);
        }
        panel('firstAid',c+3.51,2.08,s*10.61,1.3,a);
        box(3.51,1.53,10.86,1.42,1.71,.47,pale,true);
        station(3.51,10.55,'Open medical cabinet');break;
      case 'heat':
        pic(9,0,1.87,11.05,7.22,3.74);
        for(const x of [-2.54,2.54]){
          post(x,7.83,1.55,3.1,2.72,iron,true);
          for(const y of [.17,.42,2.67,3])post(x,7.83,y,.13,2.81,zinc);
          post(x,7.83,3.55,1,.64,iron);
          for(const y of [.86,2.42]){
            run(x,y,6.35,2.55,.19,red);
            for(const side of [-1,1]){
              run(x+side*1.19,y,6.35,.14,.31,zinc);
              part(c+x+side*1.18,y,s*7.14,.18,1.66,.18,red,false,tube,Math.PI/2);
            }
          }
          post(x,6.23,1.63,1.57,.16,red);
          prop(0,x,1.51,6.19,2.72,1.99);
        }
        station(0,10.27,'Inspect boiler spares');break;
      case 'ups':
        bank(10,.45,10.6,6.36,3.35);
        for(const x of [-3.34,3.34])for(const d of [5.65,8.12])cabinet(x,d);
        // The start station backs onto the switchgear. Its two bottom glands
        // feed separate rigid conduits with collars and a common cable saddle.
        box(0,1.48,9.96,.88,1.38,.5,metal,true);
        box(0,1.48,9.69,.81,1.31,.055,zinc);
        for(const dx of [-.117,.117]){
          post(dx,9.6,.493,.972,.052,zinc);
          for(const y of [.21,.74,.94])post(dx,9.6,y,.056,.079,iron);
        }
        box(0,.46,9.58,.4,.057,.077,metal);
        face(c,2.04,s*9.648,.38,.17,glow(0xffffff,asset('images/04_signage/warnings/v03_high_voltage.png')),a);
        controls.mount('motor',c,1.42,s*9.59,.99,a,()=>flags.power);station(0,9.49,'Restore UPS');break;
      case 'pump':{
        for(const x of [-2.94,2.94]){
          post(x,10.94,1.87,3.74,.36,red,true);
          for(const y of [.5,1.6,3.05])post(x,10.94,y,.14,.49,zinc);
          box(x,.21,6.9,2.73,.42,1.53,iron,true);
          panel('pumpSkid',c+x,.42,s*6.14,2.8,a);
          prop(6,x,2.32,10.55,1.8,2.48);
        }
        run(0,1.5,10.89,6,.34,red);
        for(const x of [-1.86,-.67,.67,1.86])run(x,1.5,10.89,.12,.56,zinc);
        prop(0,0,1.96,10.67,4.87,3.58);
        post(0,10.62,1.48,.63,.58,iron,true);part(c,1.5,s*10.43,.24,.46,.24,zinc,false,tube,Math.PI/2);
        const wheel=new T.Group();scene.add(wheel);wheel.position.set(c,1.51,s*10.21);
        wheel.name='Drainage / handwheel';
        const hand=asset('images/06_props/controls/valve-wheel.png');
        const enamel=surface(0xffffff,hand,.18);
        enamel.alphaTest=.5;enamel.side=T.DoubleSide;enamel.roughness=.44;
        const plate=own(new T.PlaneGeometry(.79,.79));
        for(const depth of [0,-.045]){
          const disc=new T.Mesh(plate,enamel);
          disc.position.z=depth;wheel.add(disc);
        }
        // Use the actual cutout silhouette for the rim and every spoke edge.
        hand.userData.relief=image=>cutoutEdges(T,own,wheel,image,.79,.045,red);
        const stop=Math.PI*1.45;
        wheel.rotation.z=flags.pump?stop:0;
        moving.push(dt=>{if(flags.pump)wheel.rotation.z=Math.min(stop,wheel.rotation.z+dt*3)});
        const bypass=surface(0xffffff,asset('images/08_modular_parts/utilities/v04_pipe_valve.png'),.21);
        bypass.alphaTest=.5;
        run(-1.83,2.62,10.67,2.21,.18,zinc);
        face(c-1.83,2.73,s*10.55,.79,.555,bypass,a);
        post(-.8,10.67,2.07,1.29,.18,zinc);
        box(1.81,1.78,10.44,.6,.78,.24,iron);
        post(1.81,10.44,2.74,1.25,.052,zinc);
        controls.mount('motor',c+1.81,1.78,s*10.3,.74,a,()=>flags.pump);
        station(0,10.07,'Turn drainage valve');break;
      }
      case 'parts':
        desk(-1.53,9.82,4.7,metal);panel('toolChest',c+2.79,.01,s*9.96,2.52,a);
        box(2.79,.75,10.43,2.4,1.5,.85,dark,true);
        prop(4,-2.8,1.26,5.52,3.7,2.82);box(-2.8,.14,5.55,2.8,.28,1.29,iron,true);
        cabinet(3.4,5.88);pic(10,-1.5,2.13,11,4.3,2.93);station(-1.52,9.09,'Search parts drawers');break;
      case 'fan':
        for(const x of [-2.9,0,2.9]){
          box(x,1.78,10.1,2.8,3.56,1.55,zinc,true);
          panel('fan',c+x,2.17,s*9.28,2.56,a);
          // Discharge through rear wall, clear of the intake.
          for(const [d,diameter,len,mat] of [[11.44,1.82,1.2,metal],[10.93,2.03,.14,iron],[11.82,2.12,.16,zinc]]){
            part(c+x,2.17,s*d,diameter,len,diameter,mat,false,tube,Math.PI/2);
          }
          box(x,.13,10.09,2.88,.26,1.73,iron);
          for(const side of [-1,1])box(x+side*1.34,1.86,9.31,.074,3.34,.09,iron);
          controls.mount('fan',c+x,.65,s*9.24,.65,a,()=>flags.power);
        }
        station(0,9.15,'Check blower housing');break;
      case 'shelter':
        for(const x of [-3.1,3.1]){
          box(x,.39,7.09,1.69,.78,4.26,trim,true);
          for(const d of [5.36,8.81])box(x,.85,d,1.74,.11,.09,zinc);
          box(x,.89,8.44,1.34,.24,.7,pale);
        }
        panel('firstAid',c,2.66,s*11,2,a);npc(0,0,9.2,.81);station(0,8.77,'Help stranded mechanic');break;
      case 'scientist':
        bank(6,0,11.38,7.35,3.4);
        for(const x of [-2.55,2.55]){
          desk(x,7,2,pale,4.46);
          for(let j=0;j<7;j++){
            post(x,6+.32*j,1.19,.51,.18,j%2?trim:zinc);
            post(x,6+.32*j,1.47,.08,.19,neon);
          }
        }
        npc(2,0,8.62,.88);station(0,8.4,'Talk to Dr. Lin');break;
      case 'sample':{
        bank(7,0,10.68,7.27,3.78,1.42);
        const vents=surface(0xb1bec5,asset('images/01_materials/industrial_vent_panel.png',9,1),.33);
        post(0,7,.48,.82,1.68,vents,true);
        for(const y of [.085,.86,.96])post(0,7,y,.078,1.8,y===.86?safety:iron);
        post(0,7,.914,.047,1.76,metal);
        post(0,7,1.007,.034,1.52,zinc);
        post(0,7,1.04,.05,.93,black);
        for(let j=0;j<12;j++){
          const r=j*Math.PI/6;
          post(.665*Math.cos(r),7+.665*Math.sin(r),1.032,.026,.047,iron);
        }
        // The portable unit's section radii follow the shoulders of its
        // 162 x 208 source. Reproject the same photo around a solid body.
        const profile=[[0,206],[77,204],[77,198],[72,195],[72,151],[58,144],[57,133],
          [57,118],[46,111],[46,64],[57,59],[62,54],[62,39],[56,34],[56,22],[38,15],[36,5],[0,3]];
        const body=own(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r*.0043,(206-y)*.0043)),40));
        const uv=body.attributes.uv;
        for(let i=0;i<uv.count;i++){
          const [radius,row]=profile[i%profile.length];
          const arc=Math.asin(Math.sin(uv.getX(i)*Math.PI*2))*2/Math.PI;
          uv.setXY(i,(81+arc*radius*.94)/162,1-row/208);
        }
        const map=asset('images/06_props/power_and_ventilation/v04_portable_reactor.png');
        const finish=surface(0xffffff,map,.3);
        finish.emissiveMap=map;finish.emissive.setHex(0x54c9db);finish.roughness=.31;
        const unit=new T.Group();unit.name="Research / recoverable prototype";unit.position.set(c,1.064,s*7);scene.add(unit);
        unit.add(new T.Mesh(body,finish));
        for(let j=0;j<4;j++){
          const r=Math.PI/4+j*Math.PI/2;
          const rod=new T.Mesh(tube,metal);rod.scale.set(.034,.39,.034);
          rod.position.set(.232*Math.cos(r),.49,.232*Math.sin(r));unit.add(rod);
        }
        const update=()=>{
          unit.visible=!flags.sample;
          finish.emissiveIntensity=flags.power?.68:.08;
          finish.color.setScalar(flags.power?1:.41);
        };
        update();moving.push(update);
        for(const x of [-3.28,3.28])cabinet(x,6);
        box(0,.53,6.145,.35,.59,.115,metal);
        controls.mount('fingerprint',c,.53,s*6.075,.57,a,()=>flags.science);
        station(0,5.96,'Inspect prototype');break;
      }
      case 'scope':
        npc(9,2.45,5.15,.44);
        for(const x of [-2.27,2.27]){
          bank(8,x,11,4.28,3.14);
          box(x,.44,7.5,2.68,.88,.94,dark,true);
          panel('testBench',c+x,.02,s*6.99,2.75,a);
        }
        station(-2.27,6.8,'Read scope buffer');break;
      case 'cad':
        pic(4,0,2.03,11.64,7.22,3.53,[.01,.01,.99,.71]);
        desk(-1.54,7.63,5.47,pale);desk(1.91,8.83,1.49,pale,3.84);
        for(const x of [-3,-1.6,-.2])screen(x,1.44,7.63,4,1.33);
        chair(-1.64,6.62,1);station(-1.58,6.94,'Access CAD history');break;
      case 'archive':
        bank(2,-2.4,11.42,4.33);bank(3,2.19,11.42,4.55);
        desk(1.56,8.6,3.77);screen(2.51,1.45,8.58,4);chair(1.41,7.6,-1);
        plant(-3.48,6.39);npc(8,-1.9,7.63,.98);station(1.51,7.9,'Search research notes');break;
      case 'signal':
        for(const x of [-3,3])for(const d of [5.43,7.93,10.43])bank(11,x,d,2.71,3.44,1.22);
        bank(11,0,11.36,3.12,3.5);desk(0,9.41,1.81,metal);screen(0,1.38,9.4);
        controls.mount('badge',c+2.45,1.55,s*4.78,.47,a,()=>flags.signal);
        station(0,8.68,'Reconnect communications');break;
    }
    const light=new T.PointLight(b?0xffbe7c:lab?0xaadfff:0xffdda4,office?34:22,9);
    light.position.set(c,3.39,s*8.9);scene.add(light);
  }
  return {room,moving,tile,kit};
}
