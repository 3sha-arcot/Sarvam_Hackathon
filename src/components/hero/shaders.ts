// One grid of points makes every page. The top of the file bends it, the bottom lights it.
// Units are CSS pixels, so a page is exactly as big as the space the layout gives it.
const COMMON = `#version 300 es
precision highp float;
precision highp int;`;

export const VERTEX = `${COMMON}
layout(location = 0) in vec2 at;
uniform mat4 model;
uniform vec4 rect;     // left, top, width, height
uniform float lift;    // distance from the wall
uniform vec4 curl;     // how far the roll has come, its radius, and its direction
uniform vec2 wave;     // height and phase
uniform bool fromLamp; // drawing the shadow picture
uniform vec2 view, center;
uniform float eye;
uniform mat3 lamp;
uniform vec3 lampArea; // half width, middle, half depth
out vec3 world;
out vec3 normal;
out vec2 uv;

// Paper can't stretch, so the part past the roll goes round it and lies back over the page.
vec3 bend(vec2 q) {
  vec3 p = vec3(q, 0.0);
  float past = dot(q, curl.zw) - (rect.z * curl.z + rect.w * curl.w - curl.x);
  if (past > 0.0) {
    float turn = past / curl.y;
    bool over = turn > 3.14159265;
    p.xy += ((over ? -(past - 3.14159265 * curl.y) : curl.y * sin(turn)) - past) * curl.zw;
    p.z = over ? 2.0 * curl.y : curl.y * (1.0 - cos(turn));
  }
  p.z += wave.x * sin(q.y / rect.w * 4.2 + q.x / rect.z * 1.3 + wave.y);
  return vec3(rect.x + p.x, rect.y - p.y, lift + p.z);
}
void main() {
  vec2 q = at * rect.zw;
  vec3 p = bend(q);
  vec3 n = cross(bend(q + vec2(1.0, 0.0)) - p, p - bend(q + vec2(0.0, 1.0)));
  world = (model * vec4(p, 1.0)).xyz;
  normal = mat3(model) * n;
  uv = at;
  if (fromLamp) {
    vec3 l = world * lamp;
    gl_Position = vec4(l.x / lampArea.x, (l.y - lampArea.y) / lampArea.x, -l.z / lampArea.z, 1.0);
  } else {
    float w = (eye - world.z) / eye;
    vec2 px = center * w + vec2(world.x, -world.y);
    gl_Position = vec4(px.x / view.x * 2.0 - w, w - px.y / view.y * 2.0, -world.z / eye * w, w);
  }
}`;

export const FRAGMENT = `${COMMON}
precision highp sampler2D;
in vec3 world;
in vec3 normal;
in vec2 uv;
uniform int kind;      // 0 a page, 1 plain paint, 2 a nail, 3 the wall
uniform vec4 paint;
uniform sampler2D face, dark;
uniform float eye, night;
uniform mat3 lamp;
uniform vec3 lampArea;
out vec4 colour;

float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

// How much of the lamp is hidden. The further away the page that hides it, the softer the edge.
float shadow(vec3 p) {
  vec3 l = p * lamp;
  vec2 at = vec2(l.x, l.y - lampArea.y) / lampArea.x * 0.5 + 0.5;
  if (any(lessThan(at, vec2(0.01))) || any(greaterThan(at, vec2(0.99)))) return 0.0;
  float here = 0.5 - 0.5 * l.z / lampArea.z - 1.4 / lampArea.z;
  float spin = noise(gl_FragCoord.xy) * 6.2831853, px = 0.5 / lampArea.x, found = 0.0, sum = 0.0;
  for (int i = 0; i < 10; i++) {
    float r = sqrt((float(i) + 0.5) / 10.0) * 34.0 * px, a = float(i) * 2.3999632 + spin;
    float d = texture(dark, at + r * vec2(cos(a), sin(a))).r;
    if (d < here) { found += 1.0; sum += d; }
  }
  if (found == 0.0) return 0.0;
  float wide = clamp((here - sum / found) * 2.0 * lampArea.z * 0.22, 1.1, 44.0) * px, hit = 0.0;
  for (int i = 0; i < 18; i++) {
    float r = sqrt((float(i) + 0.5) / 18.0) * wide, a = float(i) * 2.3999632 + spin;
    hit += step(texture(dark, at + r * vec2(cos(a), sin(a))).r, here);
  }
  return hit / 18.0;
}
void main() {
  float hidden = shadow(world);
  if (kind == 3) { // only the shadow is drawn. The wall itself is the page's background
    vec2 edge = smoothstep(vec2(0.0), vec2(0.12), uv) * smoothstep(vec2(0.0), vec2(0.12), 1.0 - uv);
    float a = hidden * mix(0.36, 0.62, night) * edge.x * edge.y;
    colour = vec4(mix(vec3(0.05, 0.17, 0.2), vec3(0.0), night) * a, a);
    return;
  }
  vec3 n = normalize(normal), toEye = normalize(vec3(0.0, 0.0, eye) - world);
  bool front = dot(n, toEye) > 0.0;
  if (!front) n = -n;
  vec4 base = paint;
  if (kind == 0) {
    base = texture(face, front ? uv : vec2(1.0 - uv.x, uv.y));
    if (!front) base.rgb = mix(vec3(0.965, 0.955, 0.925), base.rgb, 0.07); // print shows through a little
    base.rgb *= 0.985 + 0.03 * noise(floor(uv * 900.0));
  } else if (kind == 2) {
    float r = length(uv - 0.5) * 2.0;
    if (r > 1.0) discard;
    base.rgb += 0.5 * smoothstep(0.75, 0.0, length(uv - vec2(0.36, 0.34)) * 2.4);
  }
  float facing = max(dot(n, vec3(lamp[2])), 0.0);
  float through = front ? 0.0 : 0.09; // light comes through thin paper
  float light = mix(0.66, 0.46, night) + 0.44 * facing + through;
  light *= 1.0 - hidden * mix(0.34, 0.48, night);
  vec3 lit = base.rgb * light * mix(vec3(1.0), vec3(1.05, 0.985, 0.88), night);
  colour = vec4(lit * base.a, base.a);
}`;
