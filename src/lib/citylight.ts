/** Colours of the skyline through the day. Times are minutes after midnight. */
type Light = {
  t: number;
  top: number[];
  horizon: number[];
  ambient: number[];
  /** Strength of windows and street lights. */
  lamps: number;
  /** How much of the untouched dusk photo shows. */
  photo: number;
};

const night: Omit<Light, 't'> = {
  top: [0.02, 0.035, 0.12],
  horizon: [0.1, 0.13, 0.33],
  ambient: [0.13, 0.17, 0.34],
  lamps: 1.25,
  photo: 0,
};

const keys: Light[] = [
  { t: 0, ...night },
  { t: 300, ...night },
  { t: 345, top: [0.1, 0.14, 0.36], horizon: [0.78, 0.42, 0.42], ambient: [0.36, 0.34, 0.5], lamps: 0.95, photo: 0 },
  { t: 385, top: [0.16, 0.3, 0.6], horizon: [0.98, 0.7, 0.5], ambient: [0.82, 0.74, 0.76], lamps: 0.35, photo: 0 },
  { t: 480, top: [0.09, 0.32, 0.66], horizon: [0.62, 0.8, 0.95], ambient: [1.12, 1.1, 1.08], lamps: 0, photo: 0 },
  { t: 900, top: [0.09, 0.33, 0.68], horizon: [0.62, 0.8, 0.95], ambient: [1.2, 1.17, 1.1], lamps: 0, photo: 0 },
  { t: 1035, top: [0.16, 0.32, 0.62], horizon: [0.98, 0.8, 0.55], ambient: [1.12, 1.02, 0.9], lamps: 0.15, photo: 0.15 },
  { t: 1105, top: [0.3, 0.26, 0.5], horizon: [0.98, 0.62, 0.42], ambient: [1, 1, 1], lamps: 0.4, photo: 1 },
  { t: 1140, top: [0.16, 0.15, 0.4], horizon: [0.8, 0.42, 0.42], ambient: [0.62, 0.58, 0.75], lamps: 0.7, photo: 0.72 },
  { t: 1200, top: [0.05, 0.07, 0.22], horizon: [0.32, 0.2, 0.4], ambient: [0.26, 0.26, 0.44], lamps: 1.15, photo: 0.06 },
  { t: 1260, ...night },
  { t: 1440, ...night },
];

export function lightAt(t: number): Omit<Light, 't'> {
  const next = Math.max(1, keys.findIndex((k) => k.t >= t));
  const a = keys[next - 1];
  const b = keys[next];
  const share = (t - a.t) / (b.t - a.t);
  const mix = (x: number, y: number) => x + (y - x) * share;
  const mixAll = (x: number[], y: number[]) => x.map((v, i) => mix(v, y[i]));
  return {
    top: mixAll(a.top, b.top),
    horizon: mixAll(a.horizon, b.horizon),
    ambient: mixAll(a.ambient, b.ambient),
    lamps: mix(a.lamps, b.lamps),
    photo: mix(a.photo, b.photo),
  };
}

const vertex = `attribute vec2 p;varying vec2 s;void main(){s=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;

// mask: r = sky, g = lamps, b = glow around lamps
const fragment = `precision mediump float;
varying vec2 s;
uniform sampler2D photo,mask;
uniform vec2 scale,offset,look;
uniform vec3 top,horizon,ambient;
uniform float lamps,dusk,load,wide;
void main(){
  // Near ground moves more than the far skyline, which gives the photo depth.
  vec2 uv=(s*scale+offset-vec2(.5,1.))*(1.-.05*look.y)+vec2(.5,1.);
  float close=.25+1.5*smoothstep(.55,1.,uv.y);
  uv.x=mix(uv.x,.5,.05)+look.x*.014*close;
  vec3 c=texture2D(photo,uv).rgb;
  vec3 m=texture2D(mask,uv).rgb;
  float lum=dot(c,vec3(.3,.59,.11));
  float lampsOn=lamps*mix(.5,1.25,load);
  vec3 unlit=mix(c,vec3(lum)*vec3(.62,.64,.66),m.g*(1.-min(1.,lamps)));
  vec3 cool=mix(unlit,vec3(dot(unlit,vec3(.3,.59,.11))),.18);
  vec3 ground=cool*ambient+c*m.g*lampsOn+vec3(1.,.6,.22)*m.b*lampsOn*.2;
  float h=smoothstep(.08,.64,uv.y);
  vec3 sky=mix(top,horizon,h*h)*(1.+(lum-.68)*.45);
  vec3 col=mix(ground,sky,m.r);
  col=mix(col,c,dusk);
  float shade=1.-smoothstep(.34,.78,s.y);
  float side=1.-smoothstep(.2,1.,s.x)*wide;
  col=mix(col,vec3(.055,.075,.22),shade*side*(.42+.24*dusk));
  float foot=smoothstep(.62,.9,s.y);
  col=mix(col,vec3(.03,.045,.13),foot*.82);
  gl_FragColor=vec4(col,1.);
}`;

export type City = {
  /** `look`: sideways view from -1 to 1, and how far the viewer has moved in, from 0 to 1. */
  draw: (t: number, load: number, look: readonly number[]) => void;
  dispose: () => void;
};

/** Returns null when WebGL is missing or the images cannot be read. */
export function createCity(canvas: HTMLCanvasElement, photo: HTMLImageElement, mask: HTMLImageElement, focusX: number): City | null {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  try {
    [photo, mask].forEach((image, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    });
  } catch {
    return null;
  }
  gl.uniform1i(uniform('photo'), 0);
  gl.uniform1i(uniform('mask'), 1);
  const u = Object.fromEntries(
    ['scale', 'offset', 'look', 'top', 'horizon', 'ambient', 'lamps', 'dusk', 'load', 'wide'].map((n) => [n, uniform(n)])
  );

  return {
    draw(t, load, look) {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      if (!width || !height) return;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      // Same crop as object-fit: cover, resting on the bottom edge.
      const shape = width / height / (photo.naturalWidth / photo.naturalHeight);
      const scale = shape > 1 ? [1, 1 / shape] : [shape, 1];
      gl.uniform2f(u.scale, scale[0], scale[1]);
      gl.uniform2f(u.offset, (1 - scale[0]) * focusX, 1 - scale[1]);
      gl.uniform2f(u.look, look[0], look[1]);
      const light = lightAt(t);
      gl.uniform3fv(u.top, light.top);
      gl.uniform3fv(u.horizon, light.horizon);
      gl.uniform3fv(u.ambient, light.ambient);
      gl.uniform1f(u.lamps, light.lamps);
      gl.uniform1f(u.dusk, light.photo);
      gl.uniform1f(u.load, load);
      // Words sit on the left of a wide screen and across a narrow one.
      gl.uniform1f(u.wide, width > height ? 0.6 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteProgram(program);
    },
  };
}
