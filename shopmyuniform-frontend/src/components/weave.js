// A folded selvedge, woven from parallel strips. Only redraw while the surface moves.
const vertex = `
attribute vec2 uv;
uniform vec4 movement;
uniform float narrow;
uniform mediump float reveal;
varying vec3 thread;
void main(){
 float t=uv.x;
 float v=uv.y;
 float phase=movement.w;
 float wave=6.283*t+phase*.74+movement.x*.45;
 float turn=sin(wave+movement.z*2.)*1.42+movement.y*.3;
 float z=.21*cos(wave)+.13*v*sin(turn);
 float perspective=2.6/(2.6-z);
 float width=(.13+.07*cos(wave))*(1.-.38*narrow);
 float rim=.13*sin(wave+movement.z*2.)+.045*sin(wave*2.);
 float y=-1.015+rim+.24*t*t+movement.z*.32+movement.y*.04;
 float x=t*2.4-1.2;
 y+=v*width*cos(turn)*perspective;
 x+=.08*v*sin(turn);
 // Open the fabric from left to right, settling at the lower edge.
 float fold=1.-smoothstep(.0,.67,reveal-.3*t);
 y=mix(y,v*1.22+rim,fold);
 gl_Position=vec4(x,y,-z,1.);
 thread=vec3(t,v,.44+.56*abs(cos(turn-.45)));
}`;
const fragment = `
precision mediump float;
varying vec3 thread;
uniform mediump float reveal;
uniform vec3 base;
void main(){
 float t=thread.x, v=thread.y;
 float edge=abs(v);
 float stripe=step(.83,edge)+step(.52,edge)*step(edge,.58);
 float stitch=step(.69,edge)*step(edge,.74)*step(.35,fract(t*142.));
 float fibre=.92+.08*cos(v*86.+t*12.);
 vec3 ink=mix(base,vec3(1.,.81,.49),min(1.,stripe+stitch));
 float alpha=mix(.88,smoothstep(.04,.36,t),smoothstep(.0,.68,reveal-.3*t));
 gl_FragColor=vec4(ink*fibre*thread.z,alpha*.93);
}`;
export function weave(canvas, hero) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: false,
    powerPreference: "low-power",
  });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const points = [];
  for (let i = 0; i <= 160; i++) points.push(i / 160, -1, i / 160, 1);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  const attr = gl.getAttribLocation(program, "uv");
  gl.enableVertexAttribArray(attr);
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
  const uniform = (k) => gl.getUniformLocation(program, k);
  const move = uniform("movement"),
    reveal = uniform("reveal"),
    narrow = uniform("narrow"),
    base = uniform("base");
  const target = [0, 0, 0, 0],
    current = target.slice();
  let frame = 0,
    visible = true,
    start = performance.now(),
    last = start;
  const draw = (time) => {
    frame = 0;
    if (!visible || document.hidden) return;
    const amount = 1 - Math.exp(-Math.min(60, time - last) / 96);
    last = time;
    let moving = false;
    for (let i = 0; i < 4; i++) {
      current[i] += (target[i] - current[i]) * amount;
      if (Math.abs(target[i] - current[i]) > 0.001) moving = true;
    }
    const progress = Math.min(1, Math.max(0, (time - start) / 600));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4fv(move, current);
    gl.uniform1f(reveal, progress);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, points.length / 2);
    if (moving || progress < 1) wake();
  };
  function wake() {
    if (!frame && visible) frame = requestAnimationFrame(draw);
  }
  function select() {
    const n = Number(hero.dataset.slide);
    target[3] = n;
    gl.uniform3fv(
      base,
      [
        [0.065, 0.16, 0.28],
        [0.42, 0.095, 0.15],
        [0.09, 0.26, 0.24],
      ][n],
    );
    start = performance.now();
    wake();
  }
  function scroll() {
    target[2] = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / hero.clientHeight));
    wake();
  }
  function pointer(e) {
    const rect = hero.getBoundingClientRect();
    target[0] = (2 * (e.clientX - rect.left)) / rect.width - 1;
    target[1] = 1 - (2 * (e.clientY - rect.top)) / rect.height;
    wake();
  }
  function reset() {
    target[0] = target[1] = 0;
    wake();
  }
  const resize = new ResizeObserver(() => {
    const scale = Math.min(1.5, devicePixelRatio, 1920 / hero.clientWidth);
    canvas.width = hero.clientWidth * scale;
    canvas.height = hero.clientHeight * scale;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(narrow, hero.clientWidth < 760 ? 1 : 0);
    scroll();
  });
  const obs = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) scroll();
  });
  const mutation = new MutationObserver(select);
  resize.observe(hero);
  obs.observe(hero);
  mutation.observe(hero, { attributes: true, attributeFilter: ["data-slide"] });
  hero.addEventListener("pointermove", pointer);
  hero.addEventListener("pointerleave", reset);
  window.addEventListener("scroll", scroll, { passive: true });
  document.addEventListener("visibilitychange", wake);
  select();
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    obs.disconnect();
    mutation.disconnect();
    hero.removeEventListener("pointermove", pointer);
    hero.removeEventListener("pointerleave", reset);
    window.removeEventListener("scroll", scroll);
    document.removeEventListener("visibilitychange", wake);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  };
}
