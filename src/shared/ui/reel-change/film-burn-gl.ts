/**
 * Film burn on the GPU. The stalled leader frame (a canvas) is the texture; every
 * pixel works out, from a smooth noisy burn field, whether the film is still there,
 * how far the melting plastic has pulled away from the hole, and how it is lit:
 * the white-hot rim, the orange fire light falling on the film around it, glossy
 * highlights on the melted bead and on the blisters swelling ahead of the burn, and
 * film that turns brighter where it stretches thin. Small bubbles open just ahead of
 * the front, the way plastic boils. Returns null when WebGL is not available.
 */

export interface Blister { readonly x: number; readonly y: number; readonly delay: number }

const VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uTex;
uniform vec2 uRes;
uniform float uScale;
uniform float uFront;
uniform float uP;
uniform float uTime;
uniform float uFlicker;
uniform float uSeed;
uniform vec3 uBl[5];

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21) + uSeed);
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.07 + 13.1; a *= 0.5; }
  return s;
}
// Distance to the nearest bubble cell centre (cheap Voronoi).
float cells(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float best = 1.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(float(x), float(y));
    vec2 c = o + vec2(hash(i + o), hash(i + o + 7.7)) * 0.8 + 0.1;
    best = min(best, length(c - f));
  }
  return best;
}
// Burn time of a point: blisters spread from a few spots along an uneven front.
float field(vec2 q) {
  float t = 10.0;
  for (int i = 0; i < 5; i++) t = min(t, length(q - uBl[i].xy) + uBl[i].z);
  return t + (fbm(q * 20.0) - 0.5) * 0.34 + (noise(q * 72.0) - 0.5) * 0.05;
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x / uRes.x, 1.0 - gl_FragCoord.y / uRes.y);
  vec2 q = uv * uRes / uScale;
  // Wide sampling step: the surface normal follows the shape of the melt, not the grain.
  float e = 7.0 / uScale;
  float f = field(q);
  vec2 grad = vec2(field(q + vec2(e, 0.0)) - f, field(q + vec2(0.0, e)) - f) / e;
  vec2 g = grad / max(length(grad), 1e-4);          // points away from the hole
  float d = f - uFront;

  // Plastic boils: little round bubbles pop open just ahead of the front.
  float bubble = (1.0 - smoothstep(0.0, 0.32, cells(q * 64.0))) * smoothstep(0.07, 0.0, d) * step(0.0, d);
  d -= bubble * 0.028;

  // Melting: the film shrinks back from the hole and stretches; a blister swells ahead
  // of the front; the warm strip sags.
  float pull = d > 0.0 ? pow(max(0.0, 1.0 - d / 0.2), 2.2) * (0.022 + uP * 0.04) : 0.0;
  float swell = (d > 0.03 && d < 0.24) ? sin(3.14159 * (d - 0.03) / 0.21) * (1.0 - uP) : 0.0;
  vec2 src = q - g * pull + g * swell * 0.004;
  src.y -= uP * uP * 0.05 * uv.y * uRes.y / uScale;
  vec2 suv = clamp(src * uScale / uRes, 0.0, 1.0);
  vec3 film = texture2D(uTex, vec2(suv.x, 1.0 - suv.y)).rgb;

  // Heat: the whole frame browns; film thins and glows where it stretches.
  float heat = uP;
  film = mix(film, vec3(dot(film, vec3(0.393, 0.769, 0.189)), dot(film, vec3(0.349, 0.686, 0.168)), dot(film, vec3(0.272, 0.534, 0.131))), heat * 0.6);
  film *= 1.0 + pull * 14.0;

  // Surface of the melt: a raised bead at the rim plus the blister.
  float bead = d > 0.0 ? exp(-d / 0.016) : 0.0;
  float h = bead * 0.9 + swell * 0.5;
  float dh = (d > 0.0 ? -bead / 0.016 * 0.9 : 0.0) + ((d > 0.03 && d < 0.24) ? cos(3.14159 * (d - 0.03) / 0.21) * 3.14159 / 0.21 * (1.0 - uP) * 0.5 : 0.0);
  vec3 n = normalize(vec3(-grad * dh * 0.012, 1.0));

  // Scorch: brown, then black char close to the rim.
  float scorch = smoothstep(0.16, 0.03, d);
  film = mix(film, film * vec3(0.55, 0.36, 0.2), scorch * 0.75);
  film = mix(film, vec3(0.07, 0.035, 0.015), smoothstep(0.05, 0.008, d) * 0.9);

  // Fire light on the film, from the hole outwards.
  vec3 fire = vec3(1.0, 0.52, 0.16);
  float near = exp(-max(d, 0.0) / 0.045);
  vec3 toFire = normalize(vec3(-g, 0.55));
  float diffuse = max(dot(n, toFire), 0.0);
  film += film * fire * near * (0.45 + diffuse * 0.8) * uFlicker;
  film += fire * near * 0.08 * uFlicker;
  // Glossy highlights on the melted plastic: from the fire and from the projector lamp.
  vec3 view = vec3(0.0, 0.0, 1.0);
  float specFire = pow(max(dot(n, normalize(toFire + view)), 0.0), 36.0) * smoothstep(0.0, 0.02, h);
  float specLamp = pow(max(dot(n, normalize(normalize(vec3(-0.35, -0.55, 0.75)) + view)), 0.0), 60.0) * smoothstep(0.05, 0.3, h) * near;
  film += vec3(1.0, 0.8, 0.5) * specFire * 1.3 * uFlicker + vec3(1.0, 0.96, 0.9) * specLamp * 0.55;

  // White-hot rim fading to orange, then deep red.
  float rim = exp(-max(d, 0.0) / 0.007);
  vec3 hot = mix(vec3(1.0, 0.98, 0.88), vec3(1.0, 0.62, 0.2), smoothstep(0.0, 0.012, d));
  hot = mix(hot, vec3(0.75, 0.16, 0.03), smoothstep(0.012, 0.03, d));
  film = mix(film, hot * (1.15 + 0.25 * uFlicker), clamp(rim * 1.1, 0.0, 1.0));
  film *= uFlicker;

  // Holes: soft edge; a little glow spills over the new page just inside the hole.
  float alpha = smoothstep(0.0, 0.0035, d);
  float halo = d < 0.0 ? exp(d / 0.012) : 0.0;
  vec3 glow = vec3(1.0, 0.55, 0.18) * halo * 0.85 * uFlicker;
  gl_FragColor = vec4(film * alpha + glow * (1.0 - alpha), max(alpha, halo * 0.55));
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { gl.deleteShader(shader); return null; }
  return shader;
}

/** Sets the scene up; the returned function draws one frame for a burn progress 0…1. */
export function glFilmBurn(canvas: HTMLCanvasElement, still: HTMLCanvasElement, blisters: readonly Blister[], width: number, height: number) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return null;
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX), fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  if (!vertex || !fragment) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, still);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const scale = Math.max(width, height);
  const points = Array.from({ length: 5 }, (_, i) => blisters[i % blisters.length]!);
  const flat = new Float32Array(points.flatMap((blister) => [blister.x * width / scale, blister.y * height / scale, blister.delay]));
  // Latest burn time of any point: the corners, plus room for the noisy edge.
  const corners = [[0, 0], [width, 0], [0, height], [width, height]].map(([x, y]) =>
    Math.min(...points.map((blister) => Math.hypot(x! / scale - blister.x * width / scale, y! / scale - blister.y * height / scale) + blister.delay)));
  const last = Math.max(...corners) + 0.24;

  const at = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform1i(at('uTex'), 0);
  gl.uniform3fv(at('uBl'), flat);
  gl.uniform1f(at('uSeed'), Math.random() * 0.9 + 0.05);
  const uRes = at('uRes'), uScale = at('uScale'), uFront = at('uFront'), uP = at('uP'), uTime = at('uTime'), uFlicker = at('uFlicker');
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(uRes, canvas.width, canvas.height);
  gl.uniform1f(uScale, scale * canvas.width / width);
  gl.clearColor(0, 0, 0, 0);

  return (progress: number, seconds: number) => {
    // A slow blister first, then the heat runs away across the frame.
    gl.uniform1f(uFront, Math.pow(progress, 1.6) * (last + 0.04) - 0.03);
    gl.uniform1f(uP, progress);
    gl.uniform1f(uTime, seconds);
    gl.uniform1f(uFlicker, 0.9 + Math.random() * 0.2);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
