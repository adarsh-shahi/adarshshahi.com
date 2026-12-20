/* Sunset sky behind the hero: realistic clouds drawn live with WebGL.
   Clouds drift slowly; under prefers-reduced-motion a single still frame is drawn.
   Without WebGL the CSS gradient on .hero stays as the sky. */
{
  const canvas = document.getElementById('sky');
  const gl = canvas && canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (gl) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;

    const vert = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
    const frag = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uNight;

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
const mat2 R = mat2(1.6, 1.2, -1.2, 1.6);
float fbm(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 6; i++) { v += a * noise(p); p = R * p; a *= .5; }
  return v;
}
float fbm4(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = R * p; a *= .5; }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;          // y goes up
  float asp = uRes.x / uRes.y;
  float t = uTime;

  // ── sky: dusky violet up top, ember orange low, gold at the horizon
  vec3 top = mix(vec3(.20, .13, .27), vec3(.04, .05, .12), uNight);
  vec3 mid = mix(vec3(.80, .34, .26), vec3(.22, .12, .22), uNight);
  vec3 hor = mix(vec3(1.0, .66, .34), vec3(.55, .25, .20), uNight);
  vec3 sky = mix(hor, mid, smoothstep(.0, .42, uv.y));
  sky = mix(sky, top, smoothstep(.30, 1.0, uv.y));

  // the sun sits low on the right, behind the clouds
  vec2 sun = vec2(.55, .20 - .10 * uNight);
  vec2 sd2 = (uv - sun) * vec2(asp, 1.);
  float sd = length(sd2);
  vec3 glowCol = mix(vec3(1., .55, .25), vec3(.8, .32, .2), uNight);
  sky += glowCol * exp(-sd * 3.2) * (.55 - .35 * uNight);
  sky += vec3(1., .86, .62) * exp(-sd * 14.) * (.45 - .4 * uNight);

  // a few stars at night
  vec2 sg = floor(gl_FragCoord.xy / 3.);
  float st = step(.9975, hash(sg)) * smoothstep(.45, .9, uv.y) * uNight;
  sky += st * (.6 + .4 * sin(t * 2. + hash(sg + 3.) * 30.));

  // ── cloud deck seen in perspective: smaller and flatter toward the horizon
  float h = max(uv.y + .10, .001);
  vec2 cp = vec2((uv.x - .5) * asp / (h + .5), 1.2 / (h + .5)) * 2.2;
  vec2 q = cp + vec2(t * .03, -t * .004);
  vec2 w = vec2(fbm4(q * .5 + vec2(0., t * .006)), fbm4(q * .5 + vec2(5.2, 1.3)));
  vec2 qq = q + 1.2 * w;
  float base = fbm(qq);
  // erode the edges with finer noise so they break up into puffs
  float dens = base - (fbm4(qq * 3.1 + t * .02) - .5) * .22;
  float cov = .52;
  float c = smoothstep(cov, cov + .14, dens);

  // light: surfaces whose density falls off toward the sun catch it
  vec2 toSun = normalize(-sd2 + vec2(0., .001));
  float dShort = fbm(qq + toSun * .06);
  float dLong = fbm4(qq + toSun * .3);
  float facing = clamp((dens - dShort) * 9. + .5, 0., 1.);
  float thick = smoothstep(cov - .05, cov + .3, dLong);
  float light = clamp(facing * (1. - .6 * thick) + .15, 0., 1.);
  float near = exp(-sd * 1.8);

  vec3 lit = mix(vec3(1., .52, .34), vec3(1., .80, .48), near);          // coral away from the sun, gold near it
  lit = mix(lit, vec3(.62, .30, .30), uNight * .8);
  vec3 shade = mix(vec3(.36, .15, .19), vec3(.12, .07, .13), uNight);   // plum undersides
  shade = mix(shade, top, .3);
  vec3 cloud = mix(shade, lit, light);
  // thick cores darken, thin parts let the sky glow through
  cloud = mix(cloud, cloud * .72, smoothstep(.6, .85, dens) * (1. - near));
  // gold lining on thin edges facing the sun
  float edge = c * (1. - c) * 4.;
  cloud += vec3(1., .74, .42) * edge * (.35 + near) * facing * (1. - .7 * uNight);

  // haze toward the horizon
  float haze = smoothstep(-.05, .28, uv.y);
  c *= mix(.45, 1., haze);
  cloud = mix(mix(hor, sky, .5), cloud, mix(.35, 1., haze));

  // high wispy streaks
  vec2 cq = vec2(uv.x * asp * .9 + t * .006, uv.y * 7.);
  float cir = smoothstep(.55, .85, fbm4(cq + fbm4(cq * .5) * 1.2)) * smoothstep(.45, .9, uv.y) * .35;
  sky = mix(sky, mix(vec3(1., .62, .52), vec3(.3, .2, .32), uNight), cir);

  vec3 col = mix(sky, cloud, c);

  // the sun shines through thin cloud and is hidden by thick cloud
  float veil = 1. - smoothstep(.2, .9, c);
  col += vec3(1., .82, .55) * exp(-sd * 9.) * .3 * veil * (1. - uNight);
  col = mix(col, vec3(1., 1., .94), smoothstep(.036, .031, sd) * veil * (1. - uNight));

  // gentle vignette and dither so the gradient never bands
  col *= 1. - .18 * pow(length((uv - .5) * vec2(1.1, 1.)), 2.);
  col += (hash(gl_FragCoord.xy + fract(t)) - .5) / 255.;
  gl_FragColor = vec4(col, 1.);
}`;

    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = sh(gl.VERTEX_SHADER, vert), fs = sh(gl.FRAGMENT_SHADER, frag);
    const prog = gl.createProgram();
    if (vs && fs) { gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); }

    if (vs && fs && gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const uRes = gl.getUniformLocation(prog, 'uRes');
      const uTime = gl.getUniformLocation(prog, 'uTime');
      const uNight = gl.getUniformLocation(prog, 'uNight');

      // Clouds are soft, so the canvas renders below screen resolution and CSS scales it up.
      const SCALE = 0.6;
      const resize = () => {
        const w = Math.max(1, Math.round(canvas.clientWidth * SCALE));
        const h = Math.max(1, Math.round(canvas.clientHeight * SCALE));
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        gl.viewport(0, 0, w, h);
        gl.uniform2f(uRes, w, h);
      };

      let night = root.dataset.mode === 'dark' ? 1 : 0;
      const start = performance.now() - 40000;  // start mid-drift, not on the first frame
      const draw = now => {
        const target = root.dataset.mode === 'dark' ? 1 : 0;
        night += (target - night) * (reduce ? 1 : 0.08);
        if (Math.abs(target - night) < 0.002) night = target;
        gl.uniform1f(uNight, night);
        gl.uniform1f(uTime, (now - start) / 1000);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };

      let visible = true, raf = 0;
      const loop = now => { draw(now); raf = visible ? requestAnimationFrame(loop) : 0; };
      const kick = () => { if (!raf && visible && !reduce) raf = requestAnimationFrame(loop); };
      const still = () => { resize(); draw(performance.now()); };

      resize();
      canvas.classList.add('on');
      if (reduce) {
        still();
        addEventListener('resize', still);
        new MutationObserver(still).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
      } else {
        addEventListener('resize', resize);
        new IntersectionObserver(([e]) => { visible = e.isIntersecting && !document.hidden; kick(); }).observe(canvas);
        document.addEventListener('visibilitychange', () => { visible = !document.hidden; kick(); });
        kick();
      }
    }
  }
}
