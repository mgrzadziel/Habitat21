// The same indexed triangles used by Three are packed for secondary rays.
// Self-contained so it can also run in a Blob worker from a file: page.
export function buildHierarchy(parts, stride=20) {
  let nv=0, nt=0
  for(const p of parts){
    nv+=p.vertices.length/stride
    nt+=p.indices.length/3
  }
  const pos=new Float32Array(4*nv), tex=new Float32Array(4*nv)
  const tris=new Uint32Array(4*nt), order=new Uint32Array(nt)
  const bounds=new Float32Array(nt*6),mat=[]
  let v0=0,t0=0
  for(const {vertices:v,indices:idx} of parts){
    let last=-1
    const id=new Uint32Array(v.length/stride)
    for(let i=0,k=0;i<v.length;i+=stride,k++){
      const index=(v0+k)*4
      // An octahedral unit normal fits in an exactly representable 24-bit integer.
      const x=v[i+3],y=v[i+4],z=v[i+5]
      const inv=1/Math.max(1e-12,Math.abs(x)+Math.abs(y)+Math.abs(z))
      const qx=z>=0?x*inv:(1-Math.abs(y)*inv)*(x<0?-1:1)
      const qy=z>=0?y*inv:(1-Math.abs(x)*inv)*(y<0?-1:1)
      pos[index]=v[i]
      pos[index+1]=v[i+1]
      pos[index+2]=v[i+2]
      pos[index+3]=Math.round((qx+1)*2047.5)+Math.round((qy+1)*2047.5)*4096
      tex[index]=v[i+16]
      tex[index+1]=v[i+17]
      tex[index+2]=v[i+14]
      tex[index+3]=v[i+15]
      if(last!==v[i+13]){
        last=v[i+13]
        for(let j=6;j<14;j++)mat.push(v[i+j])
      }
      id[k]=mat.length/4-2
    }
    for(let i=0;i<idx.length;i+=3,t0++){
      const a=v0+idx[i],b=v0+idx[i+1],c=v0+idx[i+2]
      tris[4*t0]=a;tris[4*t0+1]=b;tris[4*t0+2]=c;tris[4*t0+3]=id[idx[i]]
      order[t0]=t0
      for(let j=0;j<3;j++){
        const x=pos[4*a+j],y=pos[4*b+j],z=pos[4*c+j]
        bounds[t0*6+j]=Math.min(x,y,z)
        bounds[t0*6+3+j]=Math.max(x,y,z)
      }
    }
    v0+=v.length/stride
  }
  const bins=12
  const binsLo=new Float32Array(9*bins),binsHi=new Float32Array(9*bins)
  const lo=new Float32Array(3),hi=new Float32Array(3)
  const n=new Uint32Array(3*bins),scale=new Float64Array(3)
  const costs=new Float64Array(bins)
  let nodes=new Float32Array(8*nt),used=0,depth=0
  const area=(x,y,z)=>x*y+y*z+z*x
  function split(begin,end,level){
    if(used===nodes.length){
      const resized=new Float32Array(nodes.length*2)
      resized.set(nodes);nodes=resized
    }
    const root=used
    used+=8
    if(level>depth)depth=level
    lo.fill(Infinity)
    hi.fill(-Infinity)
    const size=end-begin
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
    for(let i=begin;i<end;i++){
      const m=order[i]*6
      x0=Math.min(x0,bounds[m]);x1=Math.max(x1,bounds[m+3])
      y0=Math.min(y0,bounds[m+1]);y1=Math.max(y1,bounds[m+4])
      z0=Math.min(z0,bounds[m+2]);z1=Math.max(z1,bounds[m+5])
      for(let k=0;k<3;k++){
        const c=bounds[m+k]+bounds[m+3+k]
        lo[k]=Math.min(lo[k],c)
        hi[k]=Math.max(hi[k],c)
      }
    }
    const epsilon=.000004
    nodes[root]=x0-epsilon;nodes[root+1]=y0-epsilon;nodes[root+2]=z0-epsilon
    nodes[root+4]=x1+epsilon;nodes[root+5]=y1+epsilon;nodes[root+6]=z1+epsilon
    let mid=-1,axis=-1
    if(size>4&&level<31){
      // Three-axis binned surface area heuristic. Small leaves containing
      // coplanar faces are kept intact if traversal costs more than a test.
      binsLo.fill(Infinity);binsHi.fill(-Infinity);n.fill(0)
      for(let k=0;k<3;k++)scale[k]=(bins-.0001)/Math.max(1e-12,hi[k]-lo[k])
      for(let i=begin;i<end;i++){
        const m=order[i]*6
        for(let k=0;k<3;k++){
          const bin=k*bins+Math.min(bins-1,Math.max(0,((bounds[m+k]+bounds[m+k+3]-lo[k])*scale[k])|0))
          n[bin]++
          for(let l=0;l<3;l++){
            const t=bin*3+l
            binsLo[t]=Math.min(binsLo[t],bounds[m+l])
            binsHi[t]=Math.max(binsHi[t],bounds[m+l+3])
          }
        }
      }
      let best=size<=9?(size-1.6)*area(x1-x0,y1-y0,z1-z0):Infinity
      let cut=0
      for(let k=0;k<3;k++){
        if(hi[k]-lo[k]<1e-9)continue
        let a=Infinity,b=Infinity,c=Infinity,d=-Infinity,e=-Infinity,f=-Infinity,count=0
        for(let j=bins-1;j>=1;j--){
          const box=k*bins+j,m=box*3
          count+=n[box]
          a=Math.min(a,binsLo[m]);b=Math.min(b,binsLo[m+1]);c=Math.min(c,binsLo[m+2])
          d=Math.max(d,binsHi[m]);e=Math.max(e,binsHi[m+1]);f=Math.max(f,binsHi[m+2])
          costs[j]=count?count*area(d-a,e-b,f-c):Infinity
        }
        a=b=c=Infinity;d=e=f=-Infinity;count=0
        for(let j=0;j<bins-1;j++){
          const box=k*bins+j,m=box*3
          count+=n[box]
          a=Math.min(a,binsLo[m]);b=Math.min(b,binsLo[m+1]);c=Math.min(c,binsLo[m+2])
          d=Math.max(d,binsHi[m]);e=Math.max(e,binsHi[m+1]);f=Math.max(f,binsHi[m+2])
          const cost=count*area(d-a,e-b,f-c)+costs[j+1]
          if(count&&count<size&&cost<best){
            best=cost;axis=k;cut=j+1
          }
        }
      }
      if(axis>=0){
        mid=begin
        const l=lo[axis],s=scale[axis]
        for(let j=begin;j<end;j++){
          const v=order[j],p=v*6+axis
          if((bounds[p]+bounds[p+3]-l)*s<cut){
            order[j]=order[mid];order[mid++]=v
          }
        }
      }
      if((mid<=begin||mid>=end)&&size>9){mid=(begin+end)>>1;axis=0}
    }
    if(mid>begin&&mid<end){
      const left=split(begin,mid,level+1)
      const right=split(mid,end,level+1)
      nodes[root+3]=left/4+axis*.25
      nodes[root+7]=right/4
    }else{
      nodes[root+3]=-begin-1
      nodes[root+7]=size
    }
    return root
  }
  split(0,nt,0)
  const start=used/4,vertex=start+nt,materials=vertex+nv*2
  const height=Math.ceil((materials+mat.length/4)/2048)
  const data=new Float32Array(height*2048*4)
  data.set(nodes.subarray(0,used))
  for(let i=0;i<used;i+=8){
    if(data[i+3]<0)data[i+3]+=1-start
  }
  for(let i=0;i<nt;i++){
    const j=order[i]*4,p=used+4*i
    data[p]=tris[j]+vertex
    data[p+1]=tris[j+1]+vertex
    data[p+2]=tris[j+2]+vertex
    data[p+3]=tris[j+3]+materials
  }
  data.set(pos,vertex*4)
  data.set(tex,(vertex+nv)*4)
  data.set(mat,materials*4)
  return {data,height,vertices:nv,triangles:nt,nodes:used/8,depth}
}

export async function collectGeometry(meshes){
  const parts=meshes.map(mesh=>({
    vertices:mesh.geometry.getAttribute('position').data.array,
    indices:mesh.geometry.index.array
  }))
  const code='const build='+buildHierarchy.toString()+';onmessage=({data})=>{const out=build(data);postMessage(out,[out.data.buffer])}'
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
  let worker
  try{
    worker=new Worker(url)
    return await new Promise((resolve,reject)=>{
      worker.onmessage=e=>resolve(e.data)
      worker.onerror=e=>reject(new Error(e.message||'Worker unavailable'))
      worker.postMessage(parts)
    })
  }finally{
    worker?.terminate()
    URL.revokeObjectURL(url)
  }
}
