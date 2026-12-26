import * as T from 'three'

// Past failures as a landscape of light. Each ridge is one test record, and the search lights up the closest five.
export type Ridge={values:number[],rank:number}
const fine=4
export function makeRidges(width:number,height:number){
  const material=new T.ShaderMaterial({
    uniforms:{found:{value:0},time:{value:0},rows:{value:1}},side:T.DoubleSide,
    vertexShader:`attribute vec4 data;uniform float found,time,rows;varying float below,row,rank;varying vec2 at;
      void main(){
        // data: height of the ridge, distance below its crest, row, rank among the matches (-1 for none).
        row=data.z;rank=data.w;below=data.y;
        vec3 p=position;float arrive=smoothstep(0.,.35,found*1.6-row/rows*.5);
        p.y+=data.x*arrive*(data.y>0.?0.:1.);
        at=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`uniform float found,time,rows;varying float below,row,rank;varying vec2 at;
      void main(){
        float px=below/max(fwidth(below),1e-5),line=1.-smoothstep(.9,2.1,px);
        // The search sweeps from the new failure in front to the oldest record at the back.
        float front=(found-.3)/.6*rows,passed=smoothstep(0.,1.,front-row),sweep=exp(-abs(front-row)*.55)*step(.31,found)*step(found,.93);
        float idle=.75+.25*sin(time*.9-row*.35);
        vec3 c=vec3(.17,.27,.45)*idle*(1.-.45*row/rows);
        c+=vec3(.25,.55,1.)*sweep*2.4;
        if(rank>=0.)c=mix(c,vec3(1.,.3,.06)*(2.5-.2*rank),passed);
        if(row<.5)c=vec3(1.,.84,.66)*1.9;
        vec3 fill=vec3(.0025,.004,.009)+c*.16*exp(-below*9.);
        // From the street the lines are too thin to tell apart, and would add up to a bright sheet.
        gl_FragColor=vec4(fill+c*line*(1.-.95*smoothstep(.012,.024,fwidth(below))),1.);
      }`
  })
  const mesh=new T.Mesh(new T.BufferGeometry(),material)
  mesh.frustumCulled=false
  return {mesh,
    /** The first ridge is the new failure. */
    set(ridges:Ridge[]){
      const position:number[]=[],data:number[]=[],index:number[]=[],n=(ridges[0].values.length-1)*fine
      ridges.forEach(({values,rank},row)=>{
        const base=-height/2+(row?.12+row/ridges.length*(height*.8):0),z=(row?-.12-row*.011:.0)
        const curve=new T.SplineCurve(values.map((value,i)=>new T.Vector2(i,value)))
        const first=position.length/3
        for(let i=0;i<=n;i++){
          const x=(i/n-.5)*width,top=Math.max(-.1,curve.getPoint(i/n).y*(row?.042:.056))
          position.push(x,base,z,x,base-.13,z)
          data.push(top,0,row,rank,top,top+.13,row,rank)
          if(i){const k=first+i*2;index.push(k-2,k-1,k,k,k-1,k+1)}
        }
      })
      mesh.geometry.dispose()
      const g=mesh.geometry=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(position,3))
      g.setAttribute('data',new T.Float32BufferAttribute(data,4))
      g.setIndex(index)
      material.uniforms.rows.value=ridges.length
    },
    update(time:number,found:number){material.uniforms.time.value=time;material.uniforms.found.value=found}
  }
}
