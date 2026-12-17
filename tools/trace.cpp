// Diffuse path tracer. CPU build tool only. The browser has no native dependencies.
#include <algorithm>
#include <array>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <thread>
#include <vector>
#include <cassert>
using namespace std;
struct Vec {
    float x,y,z;
    Vec operator*(Vec b)const{return {x*b.x,y*b.y,z*b.z};}
    Vec operator*(float f)const{return {x*f,y*f,z*f};}
    Vec operator+(Vec b)const{return {x+b.x,y+b.y,z+b.z};}
    Vec operator-(Vec b)const{return {x-b.x,y-b.y,z-b.z};}
    Vec& operator+=(Vec b){return *this=*this+b;}
    float maxc()const{return max(x,max(y,z));}
    float dot(Vec b)const{return x*b.x+y*b.y+z*b.z;}
    float norm()const{return dot(*this);}
    Vec unit()const{return *this*(1.f/sqrtf(max(1.e-24f,norm())));}
    Vec cross(Vec b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
};
// Embree 4 single-ray C ABI. An oversized instance stack is harmless for this
// non-instanced triangle scene. This also works with the dylib shipped by Blender.
struct alignas(16) Ray {
    Vec pos; float nearT=.00013f;
    Vec d; float time=0;
    float farT=100; unsigned mask=~0u,id=0,flags=0;
};
struct alignas(16) Hit {
    Vec normal; float u,v;
    unsigned primID,geomID,stack[64];
};
struct alignas(16) RayHit{Ray ray; Hit hit;};
extern "C" {
    void* rtcNewDevice(const char* config);
    int rtcGetDeviceError(void*);
    void* rtcNewScene(void*);
    void* rtcNewGeometry(void*,unsigned);
    void rtcSetSharedGeometryBuffer(void*,unsigned,unsigned,unsigned,const void*,size_t,size_t,size_t);
    void rtcCommitGeometry(void*);
    unsigned rtcAttachGeometry(void*,void*);
    void rtcReleaseGeometry(void*);
    void rtcCommitScene(void*);
    void rtcReleaseScene(void*);
    void rtcReleaseDevice(void*);
    void rtcIntersect1(void*,RayHit*,const void*);
    void rtcOccluded1(void*,Ray*,const void*);
}
struct Sample {Vec p,n;};
struct Material {Vec alb,light;float group;};
struct Light {Vec p,color;float radius,group;Vec axis;float inner,outer;};
static_assert(sizeof(Material)==28 && sizeof(Light)==52);
struct Tri {unsigned a,b,c;};
struct Result {
    Vec sky,sunA,sunB,sunC,art,bio,lab;
    float openness;
    Vec& emit(float group){return group==1?bio:group==2?lab:art;}
    Result operator*(float f)const{return {sky*f,sunA*f,sunB*f,sunC*f,art*f,bio*f,lab*f,openness*f};}
    Result& operator+=(const Result& b){
        sky+=b.sky;sunA+=b.sunA;sunB+=b.sunB;sunC+=b.sunC;art+=b.art;bio+=b.bio;lab+=b.lab;openness+=b.openness;
        return *this;
    }
};
static_assert(sizeof(Ray)==48 && sizeof(Vec)==12 && sizeof(Sample)==24);
void* scene;
vector<Vec> vertices;
vector<Tri> triangles;
vector<Material> materials;
vector<Sample> samples;
vector<Result> irradiance;
vector<Light> lights;
Vec sunA,sunB,sunC;
void* forest;
vector<Vec> plants,coords;
vector<Tri> canopy;
vector<unsigned char> fronds;
int atlasW,atlasH;
struct Plant {
    Vec diffuse;  // Mean sky + canopy lighting.
    Vec bounce;   // Three visibility terms towards the sun.
};
vector<Plant> leafLight;
// Continue past the alpha cut-outs of individual fronds. This avoids
// baking shadows of the carrier ribbons into surfaces inside the habitat.
int plantHit(Vec p,Vec d){
    RayHit q;
    q.ray={p,.0002f,d,0,49.f};
    for(int k=0;k<30;k++){
        q.hit.geomID=~0u;
        rtcIntersect1(forest,&q,nullptr);
        if(q.hit.geomID==~0u)return -1;
        auto h=p+d*q.ray.farT;
        unsigned id=q.hit.primID;
        if(!(h.x>-2.45f&&h.x<2.31f&&h.z>-11.321f&&h.z<5.761f&&h.y<3.115f&&h.y>-.324f)){
            auto t=canopy[id];
            int kind=int(coords[t.a].z);
            if(kind<0||kind>3)return id;
            Vec st=coords[t.a]*(1-q.hit.u-q.hit.v)+coords[t.b]*q.hit.u+coords[t.c]*q.hit.v;
            int u=clamp(int((kind%2+.007f+st.x*.986f)*atlasW*.5f),0,atlasW-1);
            int v=clamp(int((kind/2+.993f-st.y*.986f)*atlasH*.5f),0,atlasH-1);
            if(fronds[4*(u+atlasW*v)+3]>(kind?139:128))return id;
        }
        q.ray.nearT=q.ray.farT+.0001f;
        q.ray.farT=49.f;
    }
    return -1;
}
Vec transmission(Vec p,Vec d){
    int id=plantHit(p,d);
    if(id<0)return {1,1,1};
    return coords[canopy[id].a].z<0?Vec{}:Vec{.016f,.046f,.008f};
}
// One more diffuse bounce at the actual forest surface, with two-sided
// transmission through the thinner fronds. The clear sky stays a separate
// basis function so it can be relit independently of direct sun.
void lightLeaf(unsigned i){
    const auto t=canopy[i];
    Vec a=plants[t.a],b=plants[t.b],c=plants[t.c];
    Vec n=(b-a).cross(c-a).unit();
    int kind=int(coords[t.a].z);
    Vec albedo=kind==-1?Vec{.072f,.095f,.042f}:kind<0?Vec{.054f,.087f,.028f}:
        kind==5?Vec{.363f,.067f,.018f}:kind==6?Vec{.359f,.238f,.022f}:Vec{.096f,.209f,.052f};
    Vec p=(a+b+c)*(1.f/3);
    auto measure=[&](Vec sun){
        float nl=abs(n.dot(sun));
        if(nl<.01f)return 0.f;
        auto w=transmission(p+sun*.00022f,sun);
        if(w.y<.5f)return .0f;
        return nl*(kind<0?.58f:.693f);
    };
    leafLight[i]={albedo,{measure(sunA),measure(sunB),measure(sunC)}};
}
int rays=16, depth=3, threads=6;
inline bool unoccluded(Vec p,Vec d,float reach=60.f){
    Ray ray{p,.00016f,d,0,reach};
    rtcOccluded1(scene,&ray,nullptr);
    return ray.farT>=0.f;
}
unsigned hashID(unsigned x) {
    x^=x>>16; x*=0x7feb352du; x^=x>>15; x*=0x846ca68bu; return x^(x>>16);
}
struct Sampler {
    unsigned state;
    float random(){
        state^=state<<13;state^=state>>17;state^=state<<5;
        return (state>>8)*(1.f/16777216.f);
    }
};
struct Basis {
    Vec a,b,n;
    Basis(Vec dir):n(dir){
        a=n.cross(abs(n.y)>.96f?Vec{1,0,0}:Vec{0,1,0}).unit();
        b=n.cross(a);
    }
    Vec hemi(float u,float v)const {
        float r=sqrtf(u),angle=v*(2.f*3.14159265359f);
        return (a*cosf(angle)+b*sinf(angle))*r+n*sqrtf(max(0.f,1.f-u));
    }
};
// Practical luminaires are sampled as finite sources. Their emitting geometry
// remains visible for indirect bounces and for highlights in the renderer.
void directLights(Vec start, Vec n, Sampler& rng, Result& out) {
    for(auto& lamp:lights) {
        Vec delta=lamp.p-start;
        float d2=delta.norm();
        if(d2>25 || n.dot(delta)<-lamp.radius)continue;
        float r=lamp.radius,dist=sqrtf(d2);
        float beam=1.f;
        if(lamp.outer>0.f){
            float t=clamp((-lamp.axis.dot(delta)/max(dist,.0001f)-lamp.outer)/(lamp.inner-lamp.outer),0.f,1.f);
            beam=t*t*(3.f-2.f*t);
        }
        float level=beam*lamp.color.maxc()/(d2+r*r);
        if(level<.0005f)continue;
        int nSamples=clamp(int(1+sqrtf(level)*rays*.19f),1,min(rays,48));
        Basis f(delta.unit());
        float energy=0, seed=rng.random();
        for(int i=0;i<nSamples;i++) {
            float a=6.283185f*(seed+i*.618034f),r0=sqrtf((i+rng.random())/nSamples)*r;
            Vec dir=(delta+(f.a*cosf(a)+f.b*sinf(a))*r0).unit();
            float nl=n.dot(dir);
            if(nl>0 && unoccluded(start,dir,dist-.0007f))energy+=nl;
        }
        out.emit(lamp.group)+=lamp.color*(beam*energy/(nSamples*(d2+r*r)))*max(0.f,min(1.f,(25.f-d2)*.1f));
    }
}
Result trace(unsigned index) {
    Sample s=samples[index];
    Result out{};
    if(s.n.norm()<.4f)return out;
    Vec pos=s.p+s.n*.00044f;
    Sampler rng{hashID(index+33533u)|1u};
    Basis basis(s.n);
    float du=rng.random(),dv=rng.random();
    for(int i=0;i<rays;i++){
        Vec p=pos,weight{1,1,1};
        float u=(i+du)/rays, v=fmodf(i*.618034f+dv,1.f);
        Vec d=basis.hemi(u,v);
        for(int j=0;j<depth;j++){
            RayHit query;
            query.ray={p,.00015f,d};
            query.hit.geomID=~0u;
            rtcIntersect1(scene,&query,nullptr);
            if(j==0)out.openness+=min(1.f,query.ray.farT*4.6f);
            if(query.hit.geomID==~0u){
                // Open ravine to the south. The canopy filters the bright sky,
                // with a softer green bounce from wet leaves and the forest floor.
                const float f=clamp(.31f+1.04f*d.y,0.f,1.f);
                float gap=clamp(-1.65f*d.z-abs(d.x)-.27f,0.f,1.f);
                Vec env=Vec{.168f,.247f,.137f}+Vec{.443f,.561f,.587f}*f+Vec{.21f,.242f,.201f}*gap;
                int hit=plantHit(p,d);
                if(hit<0)out.sky+=weight*env;
                else {
                    const auto& l=leafLight[hit];
                    Vec leaf=weight*l.diffuse;
                    out.sky+=weight*env*.38f+leaf*(.672f+.51f*f);
                    out.sunA+=leaf*l.bounce.x;
                    out.sunB+=leaf*l.bounce.y;
                    out.sunC+=leaf*l.bounce.z;
                }
                break;
            }
            Vec n=query.hit.normal.unit();
            if(n.dot(d)>0)n=n*-1.f;
            p+=d*query.ray.farT+n*.00036f;
            const auto& mat=materials[query.hit.primID];
            // Samples and filaments illuminate even the first hit. Unlike
            // fittings, their actual curved shapes are the area emitters.
            if(j!=0 || mat.group==1 || mat.light.maxc()<=2.f)out.emit(mat.group)+=weight*mat.light;
            weight=weight*mat.alb;
            float m=weight.maxc();
            if(m<.002f)break;
            float a=n.dot(sunA),b=n.dot(sunB),c=n.dot(sunC);
            if(a>0 && unoccluded(p,sunA))out.sunA+=weight*transmission(p,sunA)*a;
            if(b>0 && unoccluded(p,sunB))out.sunB+=weight*transmission(p,sunB)*b;
            if(c>0 && unoccluded(p,sunC))out.sunC+=weight*transmission(p,sunC)*c;
            if(j+1==depth)break;
            if(j>0) {
                float cont=min(.94f,m*2.85f);
                if(rng.random()>cont)break;
                weight=weight*(1.f/cont);
            }
            d=Basis(n).hemi(rng.random(),rng.random());
        }
    }
    out=out*(1.f/rays);
    directLights(pos,s.n,rng,out);
    return out;
}
auto beginT=chrono::steady_clock::now();
float elapsed(){return chrono::duration<float>(chrono::steady_clock::now()-beginT).count();}
template<class F> void parallel(const char* stage,F fn,unsigned size=0) {
    atomic_uint counter=0,progress=0;
    const unsigned block=192;
    if(!size)size=samples.size();
    vector<thread> workers;
    for(int t=0;t<threads;t++)workers.emplace_back([&]{
        while(true){
            auto start=counter.fetch_add(block);
            if(start>=size)break;
            for(unsigned i=start;i<min(size,start+block);i++)fn(i);
            unsigned k=progress.fetch_add(block);
            if(k*10ull/size!=(k+block)*10ull/size){
                printf("%s %2d%%  %.1fs\n",stage,int((k+block)*10ull/size*10),elapsed());
                fflush(stdout);
            }
        }
    });
    for(auto& thread:workers)thread.join();
}
template<typename T>void loadData(FILE* f,vector<T>& data,int n){
    data.resize(n);
    if(fread(data.data(),sizeof(T),n,f)!=size_t(n))abort();
}
// World-space cross-bilateral filter. No filtering across unrelated islands
// in the atlas. The centre sample retains small-scale contact occlusion.
void filter(float radius) {
    const unsigned mask=(1u<<21)-1;
    vector<int> first(mask+1,-1),chain(samples.size(),-1);
    auto hashCell=[&](int x,int y,int z){return ((x*92837111u)^(y*689287499u)^(z*283923481u))&mask;};
    float inv=1.f/radius;
    for(int i=0;i<(int)samples.size();i++){
        auto s=samples[i];if(s.n.norm()<.4f)continue;
        Vec c=s.p*inv;
        unsigned addr=hashCell(floorf(c.x),floorf(c.y),floorf(c.z));
        chain[i]=first[addr];
        first[addr]=i;
    }
    vector<Result> filtered(samples.size());
    parallel("Filter",[&](int i){
        auto s=samples[i];
        if(s.n.norm()<.4f)return;
        Vec c=s.p*inv;
        int x0=floorf(c.x),y0=floorf(c.y),z0=floorf(c.z);
        Result src=irradiance[i], sum=src*.86f;
        float denom=.86f;
        int skip=0;
        for(int ix=-1;ix<=1;ix++)for(int iy=-1;iy<=1;iy++)for(int iz=-1;iz<=1;iz++) {
            for(int j=first[hashCell(x0+ix,y0+iy,z0+iz)];j>=0;j=chain[j]){
                if(i==j)continue;
                auto p=samples[j];
                Vec dp=s.p-p.p;
                float r2=dp.norm()*(inv*inv);
                if(r2>=1)continue;
                float angle=s.n.dot(p.n);
                if(angle<.83f)continue;
                float h=s.n.dot(dp)*inv;
                if(abs(h)>.14f)continue;
                const auto& b=irradiance[j];
                float diff=src.openness-b.openness;
                if(abs(diff)>.29f)continue;
                float k=(1-r2)*max(.0f,1.f-5.8f*(1.f-angle));
                k*=k/(1.f+h*h*185.f+diff*diff*59.f);
                sum+=b*k;
                denom+=k;
                if(++skip>96)break;
            }
        }
        auto f=sum*(1.f/denom);
        float ao=clamp((src.openness+.09f)/(f.openness+.09f),.5f,1.3f);
        f=f*(.48f+.52f*ao);
        f.art=f.art*.68f+src.art*.32f;
        f.lab=f.lab*.68f+src.lab*.32f;
        f.bio=f.bio*.82f+src.bio*.18f;
        f.openness=src.openness*.64f+f.openness*.36f;
        filtered[i]=f;
    });
    irradiance.swap(filtered);
}
int main(int argc,char** argv){
    if(argc>1)rays=atoi(argv[1]);
    if(argc>2)depth=atoi(argv[2]);
    if(argc>3)threads=atoi(argv[3]);
    FILE* f=fopen(".work/world.bin","rb");
    if(!f)return 1;
    unsigned counts[4];fread(counts,sizeof(int),4,f);
    fread(&sunA,sizeof(Vec),1,f);sunA=sunA.unit();
    fread(&sunB,sizeof(Vec),1,f);sunB=sunB.unit();
    fread(&sunC,sizeof(Vec),1,f);sunC=sunC.unit();
    loadData(f,vertices,counts[1]);loadData(f,triangles,counts[2]);
    loadData(f,materials,counts[2]);loadData(f,lights,counts[3]);
    loadData(f,samples,counts[0]);fclose(f);
    irradiance.resize(samples.size());
    void* device=rtcNewDevice("threads=6");
    if(!device)return 2;
    auto build=[&](const vector<Vec>& pts,const vector<Tri>& tris){
        void* s=rtcNewScene(device);
        void* mesh=rtcNewGeometry(device,0);
        rtcSetSharedGeometryBuffer(mesh,1,0,0x9003,pts.data(),0,sizeof(Vec),pts.size());
        rtcSetSharedGeometryBuffer(mesh,0,0,0x5003,tris.data(),0,sizeof(Tri),tris.size());
        rtcCommitGeometry(mesh);
        rtcAttachGeometry(s,mesh);rtcReleaseGeometry(mesh);
        rtcCommitScene(s);
        return s;
    };
    scene=build(vertices,triangles);
    f=fopen(".work/forest.bin","rb");
    if(!f)return 4;
    unsigned trees[4];
    if(fread(trees,sizeof(int),4,f)!=4)return 4;
    atlasW=trees[2];atlasH=trees[3];
    loadData(f,plants,trees[0]);loadData(f,coords,trees[0]);
    loadData(f,canopy,trees[1]);loadData(f,fronds,atlasW*atlasH*4);
    fclose(f);
    forest=build(plants,canopy);
    int err=rtcGetDeviceError(device);
    if(err){printf("Embree error %d\n",err);return 3;}
    printf("BVH ready in %.2fs / %u faces / %d spp / %d bounces\n",elapsed(),counts[2],rays,depth);fflush(stdout);
    leafLight.resize(canopy.size());
    parallel("Forest",lightLeaf,canopy.size());
    parallel("Trace",[](unsigned i){irradiance[i]=trace(i);});
    rtcReleaseScene(forest);rtcReleaseScene(scene);rtcReleaseDevice(device);
    filter(rays<96?.155f:rays<800?.115f:.089f);
    filter(rays<300?.078f:.059f);
    f=fopen(".work/irradiance.bin","wb");
    auto encode=[](float v,float scale=1.f)->unsigned char{
        return lroundf(255.f*sqrtf(clamp(v*scale,0.f,1.f)));
    };
    vector<unsigned char> packed(irradiance.size()*24);
    for(size_t i=0;i<irradiance.size();i++){
        auto& a=irradiance[i];
        auto write=[&](int layer,Vec value,float scale,float extra){
            auto ptr=packed.data()+(layer*irradiance.size()+i)*4;
            ptr[0]=encode(value.x,scale);ptr[1]=encode(value.y,scale);
            ptr[2]=encode(value.z,scale);ptr[3]=encode(extra);
        };
        write(0,a.sunA,1.65f,a.sky.x);
        write(1,a.sunB,1.65f,a.sky.z*.8f);
        write(2,a.art,1.f/4.f,a.openness);
        write(3,a.sunC,1.65f,a.sky.y);
        write(4,a.bio,1.f/4.f,0.f);
        write(5,a.lab,1.f/4.f,0.f);
    }
    fwrite(packed.data(),1,packed.size(),f);fclose(f);
    printf("Finished in %.1fs\n",elapsed());
}
