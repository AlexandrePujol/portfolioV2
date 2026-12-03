#pragma glslify: snoise = require(glsl-noise/simplex/3d)
#pragma glslify: snoise4 = require(glsl-noise/simplex/4d)

varying vec2 vUv;

uniform float uTime;
uniform sampler2D uDisp;
uniform sampler2D uTouchTexture;
uniform vec2 uDispSize;
uniform vec2 uQuadSize;
uniform float uDispY;
uniform float uDispZ;

vec2 getResponsiveUV(vec2 uv, vec2 textureSize, vec2 quadSize){
  vec2 tempUV = uv - vec2(0.5);

  float quadAspect = quadSize.x / quadSize.y;
  float textureAspect = textureSize.x / textureSize.y;

  if(quadAspect < textureAspect){
    tempUV *= vec2(quadAspect / textureAspect, 1.);
  }else{
    tempUV*= vec2(1., textureAspect / quadAspect);
  }

  tempUV += vec2(0.5);
  return tempUV;
}

const float LOGO_STRETCH = 2.;  // horizontal stretch of the logo
const float DISP_AMPLITUDE = 30.; // logo height, in px
const float BLUR = 0.03;         // edge softness, in logo UV units

// "contain" fit: the whole logo stays visible, UVs outside [0,1] are empty space
vec2 getContainUV(vec2 uv, vec2 textureSize, vec2 quadSize){
  float quadAspect = quadSize.x / quadSize.y;
  float textureAspect = textureSize.x / textureSize.y;
  vec2 scale = quadAspect > textureAspect
    ? vec2(quadAspect / textureAspect, 1.)
    : vec2(1., textureAspect / quadAspect);
  scale.x /= LOGO_STRETCH;
  return (uv - 0.5) * scale + 0.5;
}

float sampleDisp(vec2 uv){
  float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
  return texture2D(uDisp, uv).r * inside;
}

// horizontal blur of the map: turns the hard logo edge into a ramp
float softDisp(vec2 uv){
  float sum = 0.;
  for (int i = -4; i <= 4; i++) {
    sum += sampleDisp(uv + vec2(float(i) * BLUR / 4., 0.));
  }
  return smoothstep(0., 1., sum / 9.);
}

void main() {


  vUv = getResponsiveUV(uv,uDispSize, uQuadSize);
  vec3 pos = position;
  vec2 logoUv = getContainUV(uv, uDispSize, uQuadSize);
  float disp = softDisp(logoUv);
  vec4 modelPosition = modelMatrix * vec4(pos, 1.0);
  modelPosition.y += DISP_AMPLITUDE * disp;
  // the touch texture is drawn in screen space (pointer 0..1), so sample it at this vertex's screen position
  vec4 clip = projectionMatrix * viewMatrix * modelPosition;
  float mouse = texture2D(uTouchTexture, clip.xy / clip.w * 0.5 + 0.5).r;
  modelPosition.y += uDispY * mouse;

  float wave = sin(vUv.x * 10. + uTime * 2.) * 4.;

  modelPosition.y += wave;



  vec4 viewPosition = viewMatrix * modelPosition;
  vec4 projectedPosition = projectionMatrix * viewPosition;

  gl_Position = projectedPosition;
}