/**
 * Breaks a playing video into drifting grains.
 *
 * The picture is split into small cells. As progress rises each cell drops out
 * of the video, at its own moment, and becomes a grain that takes its shade from
 * that spot and floats away. At 0 the canvas shows the untouched video, at 1 it
 * is blank.
 *
 * The videos are grey on white. The canvas paints black at an opacity taken from
 * how dark the video is, which looks the same as multiplying it onto the page.
 * `mix-blend-multiply` itself is no good here: Safari drops the blend whenever it
 * rebuilds its video layers, and the white flashes up.
 */

/** Room for grains to drift left of the video, as a share of its width. */
export const DISSOLVE_BLEED = 0.35;

const COLUMNS = 560;
const ROWS = 546;

// Both shaders need the same answer for when a cell lets go.
const RELEASE = `
precision highp float;
uniform float progress, crumble;
const vec2 GRID = vec2(${COLUMNS}.0, ${ROWS}.0);
const float SPREAD = 0.55;
float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// Negative while the cell is still part of the picture, then 0 to 1 as it drifts.
float life(vec2 cell) {
  vec2 uv = (cell + 0.5) / GRID;
  // From the foot upwards, lit side first.
  float sweep = clamp(((1.0 - uv.y) * 0.75 + uv.x * 0.45 - 0.2) / 0.75, 0.0, 1.0);
  float clumps = noise(uv * 6.0) * 0.6 + noise(uv * 19.0 + 7.0) * 0.4;
  // The three rarely peak together, so stretch what they do reach to 0-1.
  float release = clamp((sweep * 0.42 + clumps * 0.30 + hash(cell) * 0.28 - 0.16) / 0.66, 0.0, 1.0);
  // The foot goes early and along a ragged line, so its straight cut never shows.
  float ragged = noise(uv * vec2(14.0, 9.0) + 3.0) * 0.13 + hash(cell + 5.0) * 0.05;
  float foot = crumble * smoothstep(0.72 + ragged, 1.0, uv.y) * 1.5;
  return (progress * (1.0 + SPREAD) + foot - mix(release, 0.0, min(1.0, foot))) / SPREAD;
}`;

const PICTURE_VERTEX = `
attribute vec2 corner;
varying vec2 uv;
uniform float bleed;
void main() {
  uv = vec2(corner.x * (1.0 + bleed) - bleed, corner.y);
  gl_Position = vec4(corner.x * 2.0 - 1.0, 1.0 - corner.y * 2.0, 0.0, 1.0);
}`;

const PICTURE_FRAGMENT = `${RELEASE}
varying vec2 uv;
uniform sampler2D video;
void main() {
  bool gone = uv.x < 0.0 || life(floor(uv * GRID)) > 0.0;
  // Compression leaves the white a shade off, which would tint the whole frame.
  float shade = max(0.0, 1.0 - texture2D(video, uv).g - 0.008) / 0.992;
  gl_FragColor = vec4(vec3(0.0), gone ? 0.0 : shade);
}`;

const GRAIN_VERTEX = `${RELEASE}
attribute vec2 cell;
varying float ink;
uniform sampler2D video;
uniform float bleed, time, cellSize;
void main() {
  float age = life(cell);
  vec2 uv = (cell + 0.5) / GRID;
  float shade = 1.0 - texture2D(video, uv).g;
  gl_PointSize = 0.0;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  ink = 0.0;
  if (age <= 0.0 || age >= 1.0 || shade < 0.05) return;

  float a = hash(cell + 11.0), b = hash(cell + 47.0);
  // Slow to leave, so the picture loosens before it lifts.
  float travel = age * age * (0.35 + 0.65 * age);
  vec2 swirl = vec2(noise(uv * 5.0 + vec2(0.0, time * 0.08)), noise(uv * 5.0 + vec2(31.0, time * 0.08))) - 0.5;
  vec2 drift = vec2(-0.13, -0.20) * (0.35 + 1.1 * a) + swirl * 0.42 + (vec2(a, b) - 0.5) * 0.12;
  uv += drift * travel;
  uv += 0.004 * age * vec2(sin(time * 0.9 + a * 40.0), cos(time * 0.7 + b * 40.0));

  float size = cellSize * mix(1.5, 0.75 + 1.5 * b * b * b, smoothstep(0.0, 0.45, age));
  // Below about a pixel a dot can't get smaller, only fainter.
  ink = shade * (1.0 - smoothstep(0.4, 1.0, age)) * min(1.0, size / 1.4);
  gl_PointSize = max(size, 1.4);
  gl_Position = vec4((uv.x + bleed) / (1.0 + bleed) * 2.0 - 1.0, 1.0 - uv.y * 2.0, 0.0, 1.0);
}`;

const GRAIN_FRAGMENT = `
precision mediump float;
varying float ink;
void main() {
  float edge = 1.0 - smoothstep(0.25, 0.5, length(gl_PointCoord - 0.5));
  gl_FragColor = vec4(vec3(0.0), ink * edge);
}`;

export type HeroDissolve = {
  /**
   * `progress` runs from 0 (whole) to 1 (gone). `crumble` does the same for the
   * foot of the picture alone. Returns false if nothing could
   * be drawn, because the video has no frame yet or the browser dropped WebGL.
   */
  draw: (progress: number, crumble: number, seconds: number) => boolean;
};

/** Returns null where WebGL can't do this, so the caller can fall back to a fade. */
export function createHeroDissolve(
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
): HeroDissolve | null {
  const gl = canvas.getContext("webgl2", { antialias: false });
  if (!gl || gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 1) return null;

  const build = (vertex: string, fragment: string) => {
    const program = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
  };
  const picture = build(PICTURE_VERTEX, PICTURE_FRAGMENT);
  const grains = build(GRAIN_VERTEX, GRAIN_FRAGMENT);
  if (!picture || !grains) return null;

  const upload = (data: Float32Array) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  };
  const corners = upload(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
  const cellData = new Float32Array(COLUMNS * ROWS * 2);
  for (let i = 0; i < COLUMNS * ROWS; i++) {
    cellData[i * 2] = i % COLUMNS;
    cellData[i * 2 + 1] = Math.floor(i / COLUMNS);
  }
  const cells = upload(cellData);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  // Keep the darker of the two, so piled-up grains never go darker than the stone.
  gl.blendEquation(gl.MAX);

  const pass = (
    program: WebGLProgram,
    attribute: string,
    buffer: WebGLBuffer | null,
    uniforms: Record<string, number>,
  ) => {
    // The two programs number their attributes separately, so switch slot 0.
    gl.useProgram(program);
    const slot = gl.getAttribLocation(program, attribute);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, 2, gl.FLOAT, false, 0, 0);
    for (const [name, value] of Object.entries(uniforms)) {
      gl.uniform1f(gl.getUniformLocation(program, name), value);
    }
  };

  let uploadedTime = -1;
  return {
    draw(progress, crumble, seconds) {
      if (gl.isContextLost() || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
        return false;
      }
      // Phones have sharper screens and a much smaller canvas.
      const scale = Math.min(window.devicePixelRatio || 1, canvas.clientWidth < 900 ? 2 : 1.5);
      const width = Math.round(canvas.clientWidth * scale);
      const height = Math.round(canvas.clientHeight * scale);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      if (video.currentTime !== uploadedTime) {
        uploadedTime = video.currentTime;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
      }
      gl.viewport(0, 0, width, height);
      gl.disable(gl.BLEND);
      pass(picture, "corner", corners, { progress, crumble, bleed: DISSOLVE_BLEED });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (progress === 0 && crumble === 0) return true;
      gl.enable(gl.BLEND);
      pass(grains, "cell", cells, {
        progress,
        crumble,
        bleed: DISSOLVE_BLEED,
        time: seconds,
        cellSize: height / ROWS,
      });
      gl.drawArrays(gl.POINTS, 0, COLUMNS * ROWS);
      return true;
    },
  };
}
