import { useEffect, useRef } from 'react'
import './SolarSystem3D.css'

/* ── NASA textures ─────────────────────────────────────────── */
const TEX = {
  earthDiff: 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_atmos_2048.jpg',
  earthNorm: 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_normal_2048.jpg',
  earthSpec: 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_specular_2048.jpg',
  clouds:    'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_clouds_1024.png',
  moon:      'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/moon_1024.jpg',
}

/* ══════════════════════════════════════════════════════════════
   GLSL — shared noise library (hash-based FBM)
══════════════════════════════════════════════════════════════ */
const GLSL_NOISE = `
float hash(vec3 p){p=fract(p*0.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float v=0.0,a=0.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.0+vec3(5.4,1.7,3.2);a*=0.5;}return v;}
`

/* ── Sun surface shader ──────────────────────────────────── */
const SUN_VERT = `
  varying vec3 vNormal; varying vec3 vWorldPos;
  void main(){vNormal=normalize(normalMatrix*normal);vWorldPos=(modelMatrix*vec4(position,1.0)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`

const SUN_FRAG = `
  uniform float uTime; varying vec3 vNormal; varying vec3 vWorldPos;
  ${GLSL_NOISE}
  void main(){
    vec3 dir=normalize(vNormal);
    float mu=clamp(dot(dir,vec3(0,0,1)),0.0,1.0);
    float limb=0.38+0.62*mu;
    float gran =fbm(dir*7.0  +vec3(uTime*0.06,0.0,uTime*0.03));
    float turb =fbm(dir*3.2  -vec3(uTime*0.018,uTime*0.012,0.0));
    float filig=fbm(dir*14.0 +vec3(uTime*0.11,uTime*0.07,0.0));
    float spot =smoothstep(0.68,0.88,fbm(dir*4.5+vec3(80.0,40.0,0.0)));
    vec3 hotC =vec3(1.00,0.97,0.88);
    vec3 midC =vec3(1.00,0.76,0.22);
    vec3 limbC=vec3(0.92,0.32,0.04);
    vec3 col=mix(limbC,midC,limb);col=mix(col,hotC,limb*limb);
    col+=gran *0.18*vec3(1.0,0.55,0.10);
    col-=turb *0.09*vec3(0.9,0.35,0.00);
    col+=filig*0.10*vec3(1.0,0.90,0.60);
    col*=1.0-spot*0.40;col*=limb*1.25;col=clamp(col,0.0,1.0);
    gl_FragColor=vec4(col,1.0);}`

/* ── Fresnel corona shader (BackSide gives rim glow from outside) ── */
const COR_VERT = `varying vec3 vN,vVP;
  void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.0);vVP=-mv.xyz;gl_Position=projectionMatrix*mv;}`

const COR_FRAG = `
  uniform float uOpacity; uniform vec3 uColor; uniform float uTime;
  varying vec3 vN,vVP;
  ${GLSL_NOISE}
  void main(){
    float f=1.0-abs(dot(normalize(vN),normalize(vVP)));
    f=pow(f,1.8);
    float flick=0.92+0.08*noise(vN*5.0+vec3(uTime*0.3));
    gl_FragColor=vec4(uColor,f*uOpacity*flick);}`

/* ── Canvas radial glow for corona sprites ─────────────────── */
function makeGlowCanvas(r, g, b) {
  const S=512, c=document.createElement('canvas'); c.width=c.height=S
  const ctx=c.getContext('2d')
  const grd=ctx.createRadialGradient(S/2,S/2,S*0.04,S/2,S/2,S/2)
  grd.addColorStop(0,   `rgba(${r},${g},${b},0.92)`)
  grd.addColorStop(0.12,`rgba(${r},${g},${b},0.62)`)
  grd.addColorStop(0.35,`rgba(${r},${g},${b},0.25)`)
  grd.addColorStop(0.65,`rgba(${r},${g},${b},0.08)`)
  grd.addColorStop(1,   `rgba(0,0,0,0)`)
  ctx.fillStyle=grd; ctx.fillRect(0,0,S,S); return c
}

export default function SolarSystem3D({ bz = 0, isLive = false }) {
  const containerRef = useRef(null)
  const bzRef        = useRef(bz)
  useEffect(() => { bzRef.current = bz }, [bz])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    let cancelled = false, disposeAll = null

    ;(async () => {
      let THREE, OrbitControls
      try {
        THREE = await import('three')
        try { const m=await import('three/addons/controls/OrbitControls.js'); OrbitControls=m.OrbitControls }
        catch { const m=await import('three/examples/jsm/controls/OrbitControls.js'); OrbitControls=m.OrbitControls }
      } catch {
        if(!cancelled&&el) el.innerHTML=`<div class="solar3d-missing"><p>Three.js not found.</p></div>`; return
      }
      if(cancelled) return

      /* ── Scene / Camera / Renderer ─────────────────────── */
      const W=el.clientWidth, H=500
      const scene =new THREE.Scene()
      const camera=new THREE.PerspectiveCamera(60,W/H,0.1,1000)
      camera.position.set(0,0.5,2.8)

      const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})
      renderer.setSize(W,H); renderer.setPixelRatio(Math.min(devicePixelRatio,2))
      renderer.outputColorSpace    =THREE.SRGBColorSpace
      renderer.toneMapping         =THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure =1.8
      el.appendChild(renderer.domElement)

      const controls=new OrbitControls(camera,renderer.domElement)
      controls.enableDamping=true; controls.dampingFactor=0.05
      controls.rotateSpeed=0.55;   controls.zoomSpeed=0.8
      controls.minDistance=1.5;    controls.maxDistance=35
      controls.enablePan=false

      /* ── Texture loader ────────────────────────────────── */
      const loader=new THREE.TextureLoader()
      const loadT=url=>new Promise(res=>loader.load(url,t=>{t.colorSpace=THREE.SRGBColorSpace;res(t)},undefined,()=>res(null)))

      /* ── Lights ────────────────────────────────────────── */
      scene.add(new THREE.AmbientLight(0x606060,2.5))
      const sunDir=new THREE.DirectionalLight(0xfffde7,4.5)
      sunDir.position.set(-14,2,-7); scene.add(sunDir)
      const fillL=new THREE.DirectionalLight(0x2244aa,1.2)
      fillL.position.set(8,4,8); scene.add(fillL)
      const rim=new THREE.SpotLight(0x4f46e5,5.0)
      rim.position.set(-5,5,-2); rim.angle=Math.PI/5; rim.penumbra=0.4
      rim.target.position.set(0,0,0); scene.add(rim); scene.add(rim.target)

      /* ── Stars ─────────────────────────────────────────── */
      {
        const N=2000,pos=new Float32Array(N*3);let i=0
        while(i<N){const x=(Math.random()-.5)*240,y=(Math.random()-.5)*240,z=(Math.random()-.5)*240;if(Math.hypot(x,y,z)>5){pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z;i++}}
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3))
        scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:0.1,sizeAttenuation:true,transparent:true,opacity:0.85})))
      }

      /* ══════════════════════════════════════════════════════
         ☀  PHOTOREALISTIC SUN
      ══════════════════════════════════════════════════════ */
      const SX=-14, SY=2, SZ=-7
      const sunUniforms={uTime:{value:0}}

      /* 1. Animated surface — FBM granulation + limb darkening */
      const sunSurf=new THREE.Mesh(new THREE.SphereGeometry(2.8,64,64),
        new THREE.ShaderMaterial({uniforms:sunUniforms,vertexShader:SUN_VERT,fragmentShader:SUN_FRAG}))
      sunSurf.position.set(SX,SY,SZ); scene.add(sunSurf)

      /* 2–4. Fresnel atmosphere layers (BackSide = correct rim glow from outside) */
      const addFresnelLayer=(color,opacity,radius)=>{
        const mat=new THREE.ShaderMaterial({
          uniforms:{uOpacity:{value:opacity},uColor:{value:new THREE.Color(color)},uTime:sunUniforms.uTime},
          vertexShader:COR_VERT,fragmentShader:COR_FRAG,
          transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.BackSide})
        const m=new THREE.Mesh(new THREE.SphereGeometry(radius,48,48),mat)
        m.position.set(SX,SY,SZ); scene.add(m); return m
      }
      const chromoMesh   =addFresnelLayer(0xff5500,0.55,3.05)
      const innerCorMesh =addFresnelLayer(0xfffde7,0.72,3.5)
      const midCorMesh   =addFresnelLayer(0xff9900,0.45,4.8)

      /* 5. Outer corona — billboard SPRITES (always face camera, no BackSide ring artifact) */
      const coronaData=[
        {rgb:[255,220,100],size:10,op:0.55},
        {rgb:[255,160, 40],size:15,op:0.35},
        {rgb:[220, 90, 10],size:22,op:0.18},
        {rgb:[160, 40,  0],size:32,op:0.07},
      ]
      const coronaSprites=coronaData.map(d=>{
        const tex=new THREE.CanvasTexture(makeGlowCanvas(...d.rgb))
        const mat=new THREE.SpriteMaterial({map:tex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:d.op})
        const spr=new THREE.Sprite(mat)
        spr.position.set(SX,SY,SZ); spr.scale.setScalar(d.size); scene.add(spr); return spr
      })

      /* 6. Solar prominences — CatmullRomCurve3 tube loops */
      const promMat=new THREE.MeshBasicMaterial({color:0xff3300,transparent:true,opacity:0.75,blending:THREE.AdditiveBlending,depthWrite:false})
      function makeProm(baseAngle,height,tilt,spread){
        const pts=[],steps=24
        for(let t=0;t<=steps;t++){const u=t/steps,h=Math.sin(u*Math.PI)*height,th=baseAngle+(u-.5)*spread,r=2.82+h;pts.push(new THREE.Vector3(Math.cos(th)*r+SX,Math.sin(th)*r*tilt+SY,Math.sin(u*Math.PI*1.4)*0.6+SZ))}
        return new THREE.CatmullRomCurve3(pts)
      }
      const promMeshes=[{angle:0.8,height:1.4,tilt:0.95,spread:0.9},{angle:2.6,height:0.9,tilt:1.10,spread:0.7},{angle:4.8,height:1.1,tilt:0.88,spread:1.1}]
        .map(p=>{const m=new THREE.Mesh(new THREE.TubeGeometry(makeProm(p.angle,p.height,p.tilt,p.spread),32,0.055,8,false),promMat.clone());scene.add(m);return m})

      /* 7. Sun point light */
      const sunPoint=new THREE.PointLight(0xfff0cc,3.0,120)
      sunPoint.position.set(SX,SY,SZ); scene.add(sunPoint)

      /* ══ EARTH ════════════════════════════════════════════ */
      const earthMat=new THREE.MeshPhongMaterial({color:0x2255bb,specular:0x333333,shininess:15})
      const earthMesh=new THREE.Mesh(new THREE.SphereGeometry(1,64,64),earthMat)
      earthMesh.rotation.z=THREE.MathUtils.degToRad(23.5); scene.add(earthMesh)

      scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.016,48,48),
        new THREE.MeshPhongMaterial({color:0x4fc3f7,transparent:true,opacity:0.12,blending:THREE.AdditiveBlending,depthWrite:false})))
      scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.10,48,48),
        new THREE.ShaderMaterial({
          vertexShader:`varying vec3 vN,vP;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vP=-mv.xyz;gl_Position=projectionMatrix*mv;}`,
          fragmentShader:`varying vec3 vN,vP;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vP))),2.8);gl_FragColor=vec4(.22,.58,1.,f*.55);}`,
          transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.BackSide})))

      const cloudsMat=new THREE.MeshPhongMaterial({transparent:true,opacity:0.0,depthWrite:false,side:THREE.DoubleSide})
      const cloudsMesh=new THREE.Mesh(new THREE.SphereGeometry(1.022,64,64),cloudsMat)
      cloudsMesh.rotation.z=THREE.MathUtils.degToRad(23.5); scene.add(cloudsMesh)

      Promise.all([loadT(TEX.earthDiff),loadT(TEX.earthNorm),loadT(TEX.earthSpec),loadT(TEX.clouds)]).then(([dT,nT,sT,cT])=>{
        if(cancelled)return
        if(dT){earthMat.map=dT;earthMat.color.set(0xffffff);earthMat.needsUpdate=true}
        if(nT){earthMat.bumpMap=nT;earthMat.bumpScale=0.05;earthMat.needsUpdate=true}
        if(sT){earthMat.specularMap=sT;earthMat.needsUpdate=true}
        if(cT){cloudsMat.map=cT;cloudsMat.opacity=0.80;cloudsMat.needsUpdate=true}
      })

      /* ══ MAGNETOSPHERE ════════════════════════════════════ */
      const magGroup=new THREE.Group(); scene.add(magGroup)
      function updateMag(){
        magGroup.clear();const bv=bzRef.current,cmp=bv<0?Math.max(0.58,1+bv*0.022):1.0
        const col=bv<-50?0xef4444:bv<-20?0xfb923c:0x60a5fa
        for(let p=0;p<8;p++){const phi=(p/8)*Math.PI*2,pts=[]
          for(let lat=-Math.PI*0.48;lat<=Math.PI*0.48;lat+=0.04){const sh=1.45+(p%3)*0.28,r=sh*Math.cos(lat)*Math.cos(lat);pts.push(new THREE.Vector3(Math.cos(lat)*r*Math.sin(phi)*(Math.cos(phi)<0?cmp:1.06),Math.sin(lat)*r*1.42,Math.cos(lat)*r*Math.cos(phi)*(Math.cos(phi)<0?cmp:1.06)))}
          magGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:col,transparent:true,opacity:0.08+(p%3)*0.03,depthWrite:false})))}
        for(let ring=0;ring<4;ring++){const pts=[];for(let a=0;a<=Math.PI*2;a+=0.055)pts.push(new THREE.Vector3(Math.cos(a)*(Math.cos(a)<0?1.82*cmp:2.05),Math.sin(a)*1.65,0));const bow=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x3b82f6,transparent:true,opacity:0.06,depthWrite:false}));bow.rotation.y=(ring/4)*Math.PI;magGroup.add(bow)}
      }
      updateMag()

      /* ══════════════════════════════════════════════════════
         🛰  ACE / DSCOVR-STYLE REALISTIC SATELLITE
      ══════════════════════════════════════════════════════ */
      const satGroup=new THREE.Group()
      satGroup.position.set(-3.4,0.18,0.1); scene.add(satGroup)

      /* Drum body — octagonal like ACE */
      const bodyMat=new THREE.MeshPhongMaterial({color:0xd0d8e4,shininess:120,specular:0xaabbcc})
      satGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.085,0.085,0.10,8),bodyMat))

      /* Gold MLI thermal blanket wrapping the side */
      const mliMat=new THREE.MeshPhongMaterial({color:0xc8920a,shininess:200,specular:0xffd060,emissive:new THREE.Color(0x3a2200),emissiveIntensity:0.3})
      satGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.089,0.089,0.092,8),mliMat))

      /* Top / bottom caps — white painted */
      const capMat=new THREE.MeshPhongMaterial({color:0xf5f5f5,shininess:60})
      const topCap=new THREE.Mesh(new THREE.CylinderGeometry(0.085,0.085,0.008,8),capMat)
      topCap.position.y=0.054; satGroup.add(topCap)
      const botCap=topCap.clone(); botCap.position.y=-0.054; satGroup.add(botCap)

      /* Sunshade / star-tracker baffle (cylinder above body) */
      const baffMesh=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.05,0.04,16),new THREE.MeshPhongMaterial({color:0x1a1a1a,shininess:40}))
      baffMesh.position.y=0.075; satGroup.add(baffMesh)

      /* 4 Solar panel wings (90° intervals, ACE-style radial array) */
      const panelMat=new THREE.MeshPhongMaterial({color:0x0d1f3c,shininess:220,specular:new THREE.Color(0x4488cc),emissive:new THREE.Color(0x061020),emissiveIntensity:0.5})
      const cellLineMat=new THREE.LineBasicMaterial({color:0x2255aa,transparent:true,opacity:0.45})
      const edgeMat=new THREE.MeshPhongMaterial({color:0xb87a0a,shininess:150,specular:0xffcc44})

      ;[0,Math.PI/2,Math.PI,-Math.PI/2].forEach(angle=>{
        const wing=new THREE.Group(); wing.rotation.y=angle

        /* Yoke arm */
        const yoke=new THREE.Mesh(new THREE.BoxGeometry(0.008,0.005,0.055),new THREE.MeshPhongMaterial({color:0xcccccc,shininess:80}))
        yoke.position.z=0.068; wing.add(yoke)

        /* Panel PCB */
        const panel=new THREE.Mesh(new THREE.BoxGeometry(0.007,0.155,0.24),panelMat)
        panel.position.z=0.215; wing.add(panel)

        /* Frame edges */
        const fH=new THREE.Mesh(new THREE.BoxGeometry(0.009,0.008,0.24),edgeMat)
        fH.position.set(0,0.079,0.215); wing.add(fH)
        const fH2=fH.clone(); fH2.position.y=-0.079; wing.add(fH2)
        const fV=new THREE.Mesh(new THREE.BoxGeometry(0.009,0.155,0.008),edgeMat)
        fV.position.set(0,0,0.095); wing.add(fV)
        const fV2=fV.clone(); fV2.position.z=0.335; wing.add(fV2)

        /* Cell grid lines */
        for(let row=-3;row<=3;row++){
          wing.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.005,row*0.022,0.105),new THREE.Vector3(0.005,row*0.022,0.325)]),cellLineMat))}
        for(let col=0;col<=5;col++){
          wing.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.005,-0.079,0.105+col*0.044),new THREE.Vector3(0.005,0.079,0.105+col*0.044)]),cellLineMat))}

        satGroup.add(wing)
      })

      /* Magnetometer boom + sensor head */
      const boomMat=new THREE.MeshPhongMaterial({color:0xcccccc,shininess:60})
      const boom=new THREE.Mesh(new THREE.CylinderGeometry(0.004,0.004,0.38),boomMat)
      boom.rotation.z=Math.PI/2; boom.position.x=0.28; satGroup.add(boom)
      const sensor=new THREE.Mesh(new THREE.SphereGeometry(0.016,8,8),new THREE.MeshPhongMaterial({color:0x333344,shininess:40}))
      sensor.position.x=0.475; satGroup.add(sensor)

      /* Thermal radiator fins */
      const radMat=new THREE.MeshPhongMaterial({color:0xeeeeee,shininess:40,side:THREE.DoubleSide})
      for(let i=0;i<4;i++){
        const fin=new THREE.Mesh(new THREE.PlaneGeometry(0.055,0.065),radMat)
        const a=(i/4)*Math.PI*2; fin.position.set(Math.cos(a)*0.08,0,Math.sin(a)*0.08); fin.rotation.y=a; satGroup.add(fin)}

      /* High-gain antenna dish */
      const dish=new THREE.Mesh(new THREE.SphereGeometry(0.048,16,8,0,Math.PI*2,0,Math.PI/2.5),new THREE.MeshPhongMaterial({color:0xdddddd,shininess:80,side:THREE.DoubleSide}))
      dish.rotation.x=Math.PI; dish.position.y=-0.065; satGroup.add(dish)
      const feed=new THREE.Mesh(new THREE.CylinderGeometry(0.004,0.004,0.055),boomMat)
      feed.position.y=-0.09; satGroup.add(feed)

      /* Blinking status LED */
      const blinkMat=new THREE.MeshBasicMaterial({color:0x22ff66})
      const blinkMesh=new THREE.Mesh(new THREE.SphereGeometry(0.009,6,6),blinkMat)
      blinkMesh.position.set(0.092,0.048,-0.04); satGroup.add(blinkMesh)

      /* ══ REALISTIC MOON ════════════════════════════════════ */
      const moonPivot=new THREE.Group(); scene.add(moonPivot)

      const moonMat=new THREE.MeshPhongMaterial({color:0x9aacbb,shininess:2,specular:0x111122})
      const moonMesh=new THREE.Mesh(new THREE.SphereGeometry(0.27,48,48),moonMat)
      moonMesh.position.set(1.82,0.1,0); moonPivot.add(moonMesh)

      /* Procedural crater overlay — adds dark spots before real texture arrives */
      const craterMesh=new THREE.Mesh(new THREE.SphereGeometry(0.273,48,48),
        new THREE.ShaderMaterial({
          vertexShader:`varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
          fragmentShader:`varying vec3 vN;
            float hash(vec3 p){p=fract(p*0.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
            float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
            void main(){
              vec3 d=normalize(vN);
              float c=step(0.82,noise(d*9.0))*0.28+step(0.85,noise(d*18.0+vec3(5.0)))*0.18+step(0.88,noise(d*32.0+vec3(11.0)))*0.10;
              gl_FragColor=vec4(0.0,0.0,0.0,c);}`,
          transparent:true,depthWrite:false}))
      craterMesh.position.set(1.82,0.1,0); moonPivot.add(craterMesh)

      /* Load NASA moon texture non-blocking */
      loadT(TEX.moon).then(mT=>{
        if(cancelled||!mT)return
        moonMat.map=mT; moonMat.bumpMap=mT; moonMat.bumpScale=0.012
        moonMat.color.set(0xffffff); moonMat.needsUpdate=true
      })

      /* ══ SOLAR WIND ═══════════════════════════════════════ */
      const PC=800,pBuf=new THREE.BufferGeometry()
      const pPos=new Float32Array(PC*3),pVel=new Float32Array(PC)
      for(let i=0;i<PC;i++){pPos[i*3]=-20+Math.random()*18;pPos[i*3+1]=(Math.random()-.5)*5.5;pPos[i*3+2]=(Math.random()-.5)*5.5;pVel[i]=0.012+Math.random()*0.012}
      pBuf.setAttribute('position',new THREE.BufferAttribute(pPos,3))
      scene.add(new THREE.Points(pBuf,new THREE.PointsMaterial({color:0xaaccff,size:0.05,transparent:true,opacity:0.38,sizeAttenuation:true,blending:THREE.AdditiveBlending,depthWrite:false})))

      /* ── Resize ─────────────────────────────────────────── */
      const onResize=()=>{if(cancelled||!el)return;camera.aspect=el.clientWidth/H;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,H)}
      const ro=new ResizeObserver(onResize); ro.observe(el)

      /* ── Animation loop ─────────────────────────────────── */
      const clock=new THREE.Clock(); let magTimer=0, animId

      function animate(){
        if(cancelled)return; animId=requestAnimationFrame(animate)
        const dt=clock.getDelta(), elapsed=clock.getElapsedTime()

        /* Sun */
        sunUniforms.uTime.value=elapsed
        sunSurf.rotation.y+=dt*0.018
        innerCorMesh.scale.setScalar(1+Math.sin(elapsed*0.8)*0.018)
        midCorMesh.scale.setScalar(1+Math.sin(elapsed*0.5)*0.025)
        coronaSprites.forEach((s,i)=>{ s.material.opacity=coronaData[i].op*(0.9+Math.sin(elapsed*0.4+i*0.7)*0.1) })
        promMeshes.forEach((m,i)=>{ m.material.opacity=0.55+Math.sin(elapsed*1.2+i*2.1)*0.20 })

        /* Earth + clouds */
        earthMesh.rotation.y+=dt*0.065
        cloudsMesh.rotation.y+=dt*0.065*1.1

        /* Moon */
        moonPivot.rotation.y+=dt*0.18

        /* Satellite — drift + panel tracking */
        satGroup.rotation.y=Math.sin(elapsed*0.22)*0.04
        satGroup.position.y=0.18+Math.sin(elapsed*0.55)*0.016
        satGroup.rotation.z=Math.sin(elapsed*0.08)*0.06
        blinkMesh.material.opacity=Math.sin(elapsed*2.8)>0.4?1:0

        /* Solar wind */
        const attr=pBuf.attributes.position
        for(let i=0;i<PC;i++){attr.array[i*3]+=pVel[i];if(attr.array[i*3]>2.5){attr.array[i*3]=-20+Math.random()*3;attr.array[i*3+1]=(Math.random()-.5)*5.5;attr.array[i*3+2]=(Math.random()-.5)*5.5}}
        attr.needsUpdate=true

        magTimer+=dt; if(magTimer>2.5){updateMag();magTimer=0}
        controls.update(); renderer.render(scene,camera)
      }
      animate()

      disposeAll=()=>{cancelled=true;cancelAnimationFrame(animId);ro.disconnect();controls.dispose();renderer.dispose();if(el.contains(renderer.domElement))el.removeChild(renderer.domElement)}
    })()

    return ()=>{cancelled=true;disposeAll?.()}
  }, [])

  const bzNeg = bz < -5

  return (
    <div className="solar3d-wrap">
      <div className="diagram-header">
        <span className="section-title">Solar Wind – Magnetosphere System · Interactive 3D</span>
        <span className="diagram-note">Drag · Scroll to zoom · Zoom out to see the Sun</span>
      </div>

      <div className="solar3d-canvas" ref={containerRef} />

      <div className="edu-panel">
        <div className="edu-col">
          <div className="edu-block">
            <span className="edu-dot" style={{background:'#fbbf24'}}/>
            <div>
              <div className="edu-title">The Sun — Photorealistic</div>
              <div className="edu-desc">FBM-noise granulation, Eddington limb darkening, animated convection, sunspot darkening, chromosphere, Fresnel inner corona, billboard sprite outer corona, 3 solar prominences.</div>
            </div>
          </div>
          <div className="edu-block">
            <span className="edu-dot" style={{background:'#c8920a'}}/>
            <div>
              <div className="edu-title">ACE/DSCOVR Satellite — L1</div>
              <div className="edu-desc">Octagonal drum body, gold MLI thermal blanket, 4-wing solar array with cell grid, magnetometer boom + sensor, antenna dish, star tracker baffle.</div>
            </div>
          </div>
        </div>
        <div className="edu-col">
          <div className="edu-block">
            <span className="edu-dot" style={{background:'#aaccff'}}/>
            <div>
              <div className="edu-title">Earth's Magnetosphere</div>
              <div className="edu-desc">Dipole field lines compress on the sunward side when Bz is southward.{' '}
                <strong style={{color:bzNeg?'#f87171':'#60a5fa'}}>{bzNeg?'Bz southward — reconnection active.':'Bz northward — stable.'}</strong></div>
            </div>
          </div>
          <div className="edu-block">
            <span className="edu-dot" style={{background:'#c0c0dd'}}/>
            <div>
              <div className="edu-title">The Moon — NASA Texture</div>
              <div className="edu-desc">Real NASA moon diffuse + bump map with procedural crater shading. Orbits Earth in real-time.</div>
            </div>
          </div>
        </div>
      </div>

      <div className="solar3d-legend">
        <span className="leg-item"><span className="leg-dot" style={{background:'#fff5cc'}}/>Sun surface</span>
        <span className="leg-item"><span className="leg-dot" style={{background:'#ff9900'}}/>Corona</span>
        <span className="leg-item"><span className="leg-dot" style={{background:'#ff3300'}}/>Prominences</span>
        <span className="leg-item"><span className="leg-dot" style={{background:'#c8920a'}}/>Satellite (L1)</span>
        <span className="leg-item"><span className="leg-dot" style={{background:'#aaccff'}}/>Solar wind</span>
        <span className="leg-item"><span className="leg-dot" style={{background:'#c0c0dd'}}/>Moon</span>
      </div>
    </div>
  )
}
