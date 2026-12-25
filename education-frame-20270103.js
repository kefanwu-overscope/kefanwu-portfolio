// Coordinates in the guitar frame: x to the nut, z out through the pickguard.
export const U = .0028, TOP = 22.225, FLOOR = 2;
export const positions = {
  primary: [[150, -38], [150, 38]], secondary: [[52, -5], [31, 26], [21, -14]],
  A: [[74, 47], [119, 56], [169, 46], [106, -48], [160, -49]],
  B: [-32.4, -10.8, 10.8, 32.4].map(y => [-7, y]),
  C: [[11,-88],[158.5,-88]], D: [[-9,-81]], E: [[50,-69.15],[136,-69.15]]
};
// Representative passes along supported portions of the shell.
export const pass = [[-20,0],[-20,18],[18,57],[135,57],[161,44],[170,35],[173,5],[174,-33],[162,-47],[140,-54],[116,-55],[110,-26],[96,-2],[73,17],[71,43],[19,47],[7,34],[-7,15]];
export const guard = [[65,45],[65,5],[65,-37],[56,-43],[23,-49],[0,-58],[-20,-64],[-25,-77],[-21,-98],[0,-106],[161,-106],[172,-94],[175,-55],[176,-7],[176,43],[158,57],[120,62],[77,57]];
export const bags = ['1','2','A','B','C','D','E'];
export const bagAt = i => i<2 ? [49+64*i,45,0] : [-47+64*(i-2),-39,0];
// The same fasteners lie in the pouches and then travel to the holes.
export function inBag(id,k,spring=false){
  const count=({1:2,2:3,A:5,B:4,C:2,D:1,E:2})[id];
  const lane=id==='2'?2-k:id==='A'?[0,2,4,1,3][k]:k;
  return [(lane-(count-1)*.5)*(id==='2'?7:8)+(spring?11:id==='1'||id==='2'?-10:0),
    -12+(k%2?1:-1)*1.7, 4.15];
}
export const signal = [[150,0,31],[143,-26,31],[88,-78,32],[131,-88,37],[83,-88,42],[30,-88,42],[-12,-81,32]];
export function along(loop,t) {
  const d = loop.map(([x,y],i) => Math.hypot(x-loop[(i+1)%loop.length][0],y-loop[(i+1)%loop.length][1]));
  let rest=t*d.reduce((a,b)=>a+b);
  for(let i=0;i<d.length;i++){
    if(rest<=d[i])return loop[i].map((v,j)=>v+(loop[(i+1)%loop.length][j]-v)*rest/d[i]);
    rest-=d[i];
  }
  return loop[0];
}
