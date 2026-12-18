// Register finite vertical panels. A single low-resolution image is shared
// across visible coplanar panels, irrespective of the number of mullions.
function registerPane(parent,x,y,z,w,h,yaw,metal=false){
  const nx=Math.sin(yaw),nz=Math.cos(yaw);
  (parent.userData.panes??=[]).push({x,y,z,w,h,yaw,nx,nz,metal,plane:nx*x+nz*z});
}

function createSurfacePass(T,renderer,lean){
  const virtual=new T.PerspectiveCamera(),projection=new T.Matrix4(),view=new T.Frustum();
  const visibleMatrix=new T.Matrix4(),bounds=new T.Sphere(),pool=[],quad=new T.PlaneGeometry(),direction=new T.Vector3();
  let target,lastWall,lastTime=0,disabled=false;
  const materials=[false,true].map(metal=>new T.ShaderMaterial({
    uniforms:{image:{value:null},project:{value:projection},metal:{value:metal?1:0},fade:{value:1}},
    transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      uniform mat4 project;
      varying vec3 vWorld,paneNormal;
      varying vec4 ref;
      varying vec2 tex;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        vWorld=p.xyz;
        paneNormal=normalize(modelMatrix[2].xyz);
        ref=project*p;
        tex=uv;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D image;
      varying vec3 vWorld,paneNormal;
      uniform float metal,fade;
      varying vec4 ref;
      varying vec2 tex;
      void main(){
        if(ref.w<=0.)discard;
        vec2 q=.5+.5*ref.xy/ref.w;
        vec2 fringe=min(q,1.-q);
        float border=smoothstep(0.,.035,min(fringe.x,fringe.y));
        float grime=.5+.22*sin(39.*tex.x+sin(tex.y*15.))+.16*cos(tex.y*54.+tex.x*19.);
        vec2 blur=mix(vec2(.0016,.003),vec2(.008,.006),metal)*(.7+grime);
        vec3 c=texture2D(image,q).rgb*.32;
        c+=.17*(texture2D(image,q+blur).rgb+texture2D(image,q-blur).rgb+
          texture2D(image,q+vec2(blur.x,-blur.y)).rgb+texture2D(image,q+vec2(-blur.x,blur.y)).rgb);
        c=mix(c,vec3(dot(c,vec3(.21,.72,.07))),metal*.68);
        float grazing=1.-clamp(abs(dot(normalize(cameraPosition-vWorld),paneNormal)),0.,1.);
        gl_FragColor=vec4(c,border*fade*mix(.095+.19*grazing*grazing,.035,metal)*(.98-.28*grime));
        #include <colorspace_fragment>
      }`
  }));
  function hide(){for(const mesh of pool)mesh.visible=false}
  function render(parent,world,cam,prepare,restore){
    hide();
    const panes=parent.userData.panes;
    if(!panes?.length||disabled)return;
    cam.updateMatrixWorld();cam.getWorldDirection(direction);
    view.setFromProjectionMatrix(visibleMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    const eye=cam.position;
    let best=Infinity,wall;
    for(const p of panes){
      const d=eye.x*p.nx+eye.z*p.nz-p.plane;
      if(d<.09||d>16||direction.x*p.nx+direction.z*p.nz>-.05)continue;
      const side=Math.max(0,Math.abs((eye.x-p.x)*p.nz-(eye.z-p.z)*p.nx)-p.w*.5);
      const score=d+side*1.5;
      if(score>=best||score>16)continue;
      bounds.center.set(p.x,p.y,p.z);bounds.radius=Math.hypot(p.w,p.h)*.5;
      if(!view.intersectsSphere(bounds))continue;
      best=score;wall=p;
    }
    if(!wall)return;
    const {nx,nz,plane}=wall,d=eye.x*nx+eye.z*nz-plane;
    if(d<=.45)return;
    const now=performance.now();
    if(lastWall!==wall||now-lastTime>(lean?66:33)){
      if(!target){
        target=new T.WebGLRenderTarget(lean?320:512,lean?160:256,{stencilBuffer:false});
        for(const mat of materials)mat.uniforms.image.value=target.texture;
      }
      const near=d+.018,r=Math.max(2.65,Math.min(23,d*1.55))*near/d;
      virtual.position.set(eye.x-2*d*nx,eye.y,eye.z-2*d*nz);
      virtual.lookAt(virtual.position.x+nx,eye.y,virtual.position.z+nz);
      virtual.near=near;virtual.far=d+65;
      virtual.projectionMatrix.makePerspective(-r,r,r*.5,-r*.5,near,virtual.far);
      virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert();
      virtual.updateMatrixWorld();
      projection.multiplyMatrices(virtual.projectionMatrix,virtual.matrixWorldInverse);
      const old=renderer.getRenderTarget(),shadow=renderer.shadowMap.autoUpdate;
      try{
        renderer.shadowMap.autoUpdate=false;
        renderer.setRenderTarget(target);
        prepare(virtual);
        renderer.render(world,virtual);
        lastWall=wall;lastTime=now;
      }catch(e){disabled=true;console.warn('Surface reflection unavailable',e);return}
      finally{renderer.setRenderTarget(old);renderer.shadowMap.autoUpdate=shadow;restore()}
    }
    let count=0;
    for(const p of panes){
      if(Math.abs(p.plane-plane)>.012||nx*p.nx+nz*p.nz<.999)continue;
      if(Math.abs((eye.x-p.x)*nz-(eye.z-p.z)*nx)>p.w/2+24)continue;
      const mat=materials[Number(p.metal)];
      mat.uniforms.fade.value=Math.min(1,(16-best)/4)*T.MathUtils.smoothstep(d,.35,2.2);
      if(!pool[count]){
        const mesh=new T.Mesh(quad,mat);mesh.raycast=()=>{};mesh.name='Surface reflection';
        pool.push(mesh);
      }
      const mesh=pool[count++];
      if(mesh.parent!==parent)parent.add(mesh);
      mesh.material=mat;mesh.visible=true;mesh.position.set(p.x+nx*.009,p.y,p.z+nz*.009);
      mesh.rotation.y=p.yaw;mesh.scale.set(p.w,p.h,1);
    }
  }
  function dispose(){
    target?.dispose();quad.dispose();for(const m of materials)m.dispose();
    for(const mesh of pool)mesh.removeFromParent();
  }
  return {render,hide,dispose};
}
