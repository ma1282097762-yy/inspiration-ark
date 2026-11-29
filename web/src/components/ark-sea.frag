precision highp float;
uniform sampler2D oceanPlate;
uniform sampler2D skyPlate;
uniform sampler2D hullPlate;
uniform sampler2D sprayPlate;
uniform vec2 crop;
uniform float time;
uniform vec2 pose;
uniform vec2 impact;
uniform vec3 phases;
uniform vec3 waveNumbers;
uniform vec3 waveHeights;
varying vec2 uv;

const float aspect = 2021.0 / 778.0;
float waterHeight(float x) {
  return dot(waveHeights, sin(waveNumbers*(x-.93) + phases));
}

float luminance(vec3 c) { return dot(c, vec3(.2126,.7152,.0722)); }
float inFrame(vec2 p) {
  return step(0.,p.x)*step(p.x,1.)*step(0.,p.y)*step(p.y,1.);
}

// Intersect the camera ray with the pitching broadside, then project the
// intersection back through the rest camera to sample the photographed ship.
vec4 shipAt(vec2 p, float pitch, float heave) {
  vec3 ray = vec3((p.x-.5)*aspect*.70, (.5-p.y)*.70, -1.);
  vec3 pivot = vec3(.19*aspect*2.1, -.13*2.1, -3.);
  vec3 forward = normalize(vec3(.78,0.,.62));
  vec3 up = vec3(0.,1.,0.);
  vec3 normal = cross(forward,up);
  vec3 center = pivot + up*heave;
  vec3 hit = ray*(dot(normal,center)/dot(normal,ray)) - center;
  float c = cos(pitch), s = sin(pitch);
  vec3 rest = pivot + forward*(dot(hit,forward)*c + hit.y*s)
                    + up*(hit.y*c - dot(hit,forward)*s);
  vec2 projected = vec2(.5) + rest.xy/(-rest.z*.70)*vec2(1./aspect,-1.);
  vec2 st = (projected-vec2(.413,-.062))/vec2(.564,.976);
  vec4 hull = texture2D(hullPlate,st)*inFrame(st);
  // The distant stern sits in its own wake even when the bow clears a crest.
  float aft = 1.-smoothstep(.14,.50,st.x);
  hull.a *= 1.-smoothstep(.80,.85,st.y)*aft;
  return hull;
}

float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 k=vec2(127.1,311.7);
  vec4 corners=fract(sin(dot(i,k)+vec4(0.,k.x,k.y,k.x+k.y))*437.5453);
  return mix(mix(corners.x,corners.y,f.x),mix(corners.z,corners.w,f.x),f.y);
}

// Two overlapping samples carry the cloud texture downwind. The high deck
// moves slowly and the nearer shelf crosses the opening faster.
vec3 cloudDeck(vec2 p) {
  vec2 st=vec2(.055+.89*p.x, .025+p.y*1.24);
  float shelf=1.-smoothstep(.02,.59,p.y);
  float weather=noise(vec2(st.x*4.-time*.065,st.y*2.4));
  vec2 wind=vec2(.026+.096*shelf, -.007-.012*weather);
  float a=fract(time*.085+.17*weather);
  float b=fract(a+.5);
  vec2 eddy=vec2(.004*sin(9.*st.y+time*.22),.005*(weather-.5));
  vec3 first=texture2D(skyPlate,st+eddy+wind*(a-.5)).rgb;
  vec3 second=texture2D(skyPlate,st+eddy+wind*(b-.5)).rgb;
  return mix(first,second,smoothstep(0.,1.,abs(2.*a-1.)));
}

// Project a drifting break in the shelf diagonally through the air and
// across the water. A softer secondary shaft shares the same light source.
float sunlight(vec2 p) {
  float axis=p.x-.40-(p.y-.27)*.57;
  float aperture=noise(vec2(time*.093,1.4));
  float offset=(aperture-.5)*.095;
  float mainBeam=exp(-pow((axis-offset)/.052,2.));
  float penumbra=exp(-pow((axis-offset-.092)/.082,2.));
  return (mainBeam+.45*penumbra)*(.30+.70*aperture)*smoothstep(.19,.40,p.y);
}

// Approximate the photographed crest. Fine foam detail supplies the final
// coverage, so the hull meets threads of water rather than a smooth cut line.
float crest(float x) {
  return .839 - .31*smoothstep(.43,1.,x)
      - .055*exp(-pow((x-.595)/.061,2.)) + .021*sin(24.*x);
}

vec4 splash(vec2 p, vec2 foot, vec2 span, float age) {
  float life = clamp(age,0.,1.);
  float launch = 1.-pow(1.-life,3.);
  vec2 size = span*vec2(.40+.68*launch,.22+1.08*launch-.33*life*life);
  foot += vec2(-.050*life*life, .072*life*life);
  vec2 st = (p-foot)/size + vec2(.91,.92);
  st.x += .025*life*sin(14.*st.y + time*1.8);
  st.y += .023*life*sin(23.*st.x - time*1.3);
  vec4 spray = texture2D(sprayPlate,st);
  spray.a *= inFrame(st)*smoothstep(.0,.14,life)*(1.-smoothstep(.38,1.,life));
  spray.rgb = mix(spray.rgb,vec3(.78,.84,.86),.32);
  return spray;
}

void main() {
  vec2 p = (uv-.5)*crop*.986+.5;
  float t=time;
  vec4 ship=shipAt(p,pose.x,pose.y);

  // The horizon stays locked. Neighbouring wave bands travel at
  // different speeds, with two overlapping samples to recycle flowing foam.
  float depth=smoothstep(.65,.98,p.y);
  float swell=p.x*12.5+p.y*10.+t*1.45;
  float water=smoothstep(crest(p.x)-.14,crest(p.x)-.012,p.y);
  float bank=smoothstep(.39,.90,p.x);
  vec2 q=p;
  q.y += water*(waterHeight(p.x)+depth*.008*sin(swell*1.77-t*.51))
       - .062*bank*smoothstep(.26,.72,p.y);
  q.x += water*(.010*cos(swell)+.003*sin(17.*q.y+t));
  float pulse=fract(t*.31+.19*sin(p.y*14.));
  vec2 flow=vec2(-.073-.034*depth,.022+.022*cos(swell)) * water;
  vec2 a=q-flow*(pulse-.5);
  vec2 b=q-flow*(fract(pulse+.5)-.5);
  float blend=abs(2.*pulse-1.);
  vec3 sea=mix(texture2D(oceanPlate,a).rgb,texture2D(oceanPlate,b).rgb,blend);
  float light=sunlight(p);
  float whitecap=smoothstep(.42,.84,luminance(sea));
  sea *= mix(vec3(.89,.95,.99),vec3(1.01),whitecap);
  sea += light*whitecap*vec3(.23,.171,.102);

  // Fade to sea mist before the distant horizon and preserve the nearer crest.
  float skyMask=1.-smoothstep(.57,.718,p.y);
  skyMask*=1.-smoothstep(crest(q.x)-.084,crest(q.x)-.020,q.y);
  vec3 back=sea;
  if (skyMask>.001) {
    vec3 clouds=cloudDeck(p);
    clouds+=light*(1.-clouds)*vec3(.22,.158,.091);
    back=mix(back,clouds,skyMask);
  }
  vec3 shadedHull=ship.rgb*vec3(.965,.995,1.02);
  shadedHull+=light*smoothstep(.37,.78,luminance(ship.rgb))*vec3(.097,.069,.040);
  vec3 color=mix(back,shadedHull,ship.a);

  float ripples=noise(vec2(q.x*180.,q.y*78.)+vec2(t*1.2,-t*.7));
  float sternWake=.080*(1.-smoothstep(.46,.58,q.x));
  float contact=q.y-crest(q.x)+sternWake;
  float foam=luminance(sea);
  float overlap=smoothstep(-.048,.019,contact + (foam-.57)*.16 + (ripples-.5)*.021);
  color=mix(color,sea,overlap);

  // The bow impact precedes the burst along the flank. Spray falls back
  // under gravity and is progressively hidden by the nearer water.
  vec2 bowFoot=vec2(.948,.620-waterHeight(.948));
  vec2 flankFoot=vec2(.846,.664-waterHeight(.846));
  vec4 bow=splash(p,bowFoot,vec2(.183,.24)*(.6+.4*impact.y),impact.x/1.65);
  vec4 flank=splash(p,flankFoot,vec2(.195,.146), (impact.x-.32)/1.9);
  float sprayDepth=1.-smoothstep(.043,.12,contact);
  color=mix(color,bow.rgb,bow.a*.87*sprayDepth*impact.y);
  color=mix(color,flank.rgb,flank.a*.62*sprayDepth*impact.y);
  // Fine spindrift peels off the heavier sheet, carried aft after impact.
  float age=clamp((impact.x-.10)/1.85,0.,1.);
  if (age>0. && age<1.) {
    vec2 center=bowFoot+vec2(-.04-.14*age,-.022-.108*sin(age*2.75));
    vec2 local=(p-center)/vec2(.045+.069*age,.023+.039*age);
    float veil=exp(-dot(local,local)*1.7)*sin(age*3.14159);
    float flecks=noise(p*vec2(260.,102.)+vec2(t*7.,t*.7));
    float gust=noise(p*vec2(53.,21.)+vec2(t*2.1,t*.3));
    color=mix(color,vec3(.91,.924,.922),veil*gust*(.24+.35*flecks)*impact.y*sprayDepth);
  }
  gl_FragColor=vec4(color,1.);
}
