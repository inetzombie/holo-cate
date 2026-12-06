(function () {
  "use strict";

  var canvas = document.getElementById("hole");
  if (!canvas) return;

  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) {
    document.body.classList.add("reduced-motion");
  }

  var gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
    powerPreference: "high-performance"
  });
  if (!gl) {
    canvas.style.display = "none";
    return;
  }

  var VERT = [
    "attribute vec2 a_pos;",
    "void main() {",
    "  gl_Position = vec4(a_pos, 0.0, 1.0);",
    "}"
  ].join("\n");

  var FRAG = [
    "precision mediump float;",
    "uniform vec2 u_res;",
    "uniform float u_time;",
    "",
    "float hash(vec2 p) {",
    "  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);",
    "}",
    "float noise(vec2 p) {",
    "  vec2 i = floor(p);",
    "  vec2 f = fract(p);",
    "  f = f * f * (3.0 - 2.0 * f);",
    "  float a = hash(i);",
    "  float b = hash(i + vec2(1.0, 0.0));",
    "  float c = hash(i + vec2(0.0, 1.0));",
    "  float d = hash(i + vec2(1.0, 1.0));",
    "  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);",
    "}",
    "float fbm(vec2 p) {",
    "  float v = 0.0;",
    "  float a = 0.5;",
    "  for (int i = 0; i < 4; i++) {",
    "    v += a * noise(p);",
    "    p *= 2.07;",
    "    a *= 0.5;",
    "  }",
    "  return v;",
    "}",
    "",
    "float poincareLattice(vec2 z) {",
    "  float r = length(z);",
    "  if (r > 0.995) return 0.0;",
    "  float rr = clamp(r, 0.0, 0.995);",
    "  float h = 0.5 * log((1.0 + rr) / max(1.0 - rr, 1.0e-5));",
    "  float theta = atan(z.y, z.x);",
    "  float band = h * 1.7;",
    "  float k = min(floor(band), 6.0);",
    "  float n = 5.0 * pow(2.0, k);",
    "  float ang = theta * n / 6.28318530718;",
    "  float fa = abs(fract(ang) - 0.5);",
    "  float fr = abs(fract(band) - 0.5);",
    "  float lineW = 0.05 / (1.0 + h * 0.45);",
    "  float lines = 0.0;",
    "  lines += smoothstep(lineW, 0.0, fa * 2.0);",
    "  lines += 0.75 * smoothstep(lineW * 1.15, 0.0, fr * 2.0);",
    "  float fade = smoothstep(0.09, 0.24, r) * smoothstep(0.98, 0.7, r);",
    "  return clamp(lines, 0.0, 1.0) * fade;",
    "}",
    "",
    "void main() {",
    "  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);",
    "  float t = u_time;",
    "  float ca = cos(t * 0.03);",
    "  float sa = sin(t * 0.03);",
    "  uv = mat2(ca, -sa, sa, ca) * uv;",
    "",
    "  float r0 = length(uv);",
    "  vec2 luv = uv * (1.0 + 0.07 / (r0 + 0.18));",
    "  float r = length(luv);",
    "",
    "  vec3 deep = vec3(0.015, 0.008, 0.03);",
    "  vec3 violet = vec3(0.28, 0.06, 0.48);",
    "  vec3 magenta = vec3(0.45, 0.12, 0.55);",
    "  vec3 gold = vec3(0.95, 0.78, 0.32);",
    "  vec3 goldHot = vec3(1.0, 0.92, 0.65);",
    "",
    "  float n = fbm(luv * 3.0 + t * 0.02);",
    "  vec3 col = deep + violet * 0.28 * n;",
    "  col += magenta * 0.12 * fbm(luv * 6.0 - t * 0.03);",
    "",
    "  float lat = poincareLattice(luv);",
    "  col += mix(violet, gold, 0.55) * lat * 0.5;",
    "",
    "  vec2 duv = luv;",
    "  duv.y *= 1.55;",
    "  float dr = length(duv);",
    "  float dang = atan(duv.y, duv.x);",
    "  float swirl = dang * 6.0 - t * 0.9 - 2.4 / max(dr, 0.04);",
    "  float arms = 0.5 + 0.5 * sin(swirl);",
    "  float turb = fbm(vec2(dang * 1.5, dr * 8.0 - t * 0.4));",
    "  float diskMask = smoothstep(0.62, 0.20, dr) * smoothstep(0.105, 0.175, dr);",
    "  float inner = smoothstep(0.36, 0.16, dr);",
    "  float disk = diskMask * (0.35 + 0.55 * arms + 0.35 * turb);",
    "  col += gold * disk * 0.95;",
    "  col += goldHot * disk * inner * 0.7;",
    "",
    "  float ringR = 0.138;",
    "  float pring = exp(-280.0 * (r - ringR) * (r - ringR));",
    "  float pring2 = exp(-220.0 * (dr - 0.155) * (dr - 0.155)) * 0.55;",
    "  col += goldHot * (pring * 1.4 + pring2);",
    "",
    "  float hole = smoothstep(0.128, 0.086, r);",
    "  col = mix(col, vec3(0.0), hole);",
    "  col *= 1.0 - 0.35 * smoothstep(0.18, 0.10, r) * (1.0 - hole);",
    "",
    "  for (int i = 0; i < 14; i++) {",
    "    float fi = float(i);",
    "    float seed = fi * 17.23;",
    "    float speed = 0.18 + fract(seed * 0.13) * 0.16;",
    "    float tt = fract(t * speed + fract(seed * 0.07));",
    "    float rad = 0.72 * exp(-2.4 * tt);",
    "    float th = seed + tt * 7.5 + 0.8 / max(rad, 0.02);",
    "    vec2 pos = vec2(cos(th), sin(th)) * rad;",
    "    pos.y *= 0.72;",
    "    float d = length(luv - pos);",
    "    float sz = 0.006 + 0.004 * (1.0 - tt);",
    "    float spark = smoothstep(sz, 0.0, d);",
    "    float fade = smoothstep(0.11, 0.20, rad) * (1.0 - tt * 0.3);",
    "    col += goldHot * spark * fade * 1.6;",
    "  }",
    "",
    "  vec2 q = gl_FragCoord.xy / u_res;",
    "  float vig = smoothstep(1.15, 0.35, length(q - 0.5));",
    "  col *= vig;",
    "  col += (hash(gl_FragCoord.xy + t) - 0.5) * 0.03;",
    "",
    "  gl_FragColor = vec4(col, 1.0);",
    "}"
  ].join("\n");

  var COIN_VERT = [
    "attribute vec2 a_pos;",
    "uniform vec2 u_res;",
    "uniform vec2 u_center;",
    "uniform vec2 u_size;",
    "uniform float u_rot;",
    "varying vec2 v_uv;",
    "void main() {",
    "  v_uv = a_pos * 0.5 + 0.5;",
    "  v_uv.y = 1.0 - v_uv.y;",
    "  float c = cos(u_rot);",
    "  float s = sin(u_rot);",
    "  vec2 p = a_pos * u_size;",
    "  p = mat2(c, -s, s, c) * p;",
    "  vec2 clip = (u_center + p) / u_res * 2.0 - 1.0;",
    "  gl_Position = vec4(clip, 0.0, 1.0);",
    "}"
  ].join("\n");

  var COIN_FRAG = [
    "precision mediump float;",
    "uniform sampler2D u_tex;",
    "uniform float u_alpha;",
    "varying vec2 v_uv;",
    "void main() {",
    "  vec2 p = v_uv * 2.0 - 1.0;",
    "  if (dot(p, p) > 1.0) discard;",
    "  vec4 c = texture2D(u_tex, v_uv);",
    "  gl_FragColor = vec4(c.rgb, c.a * u_alpha);",
    "}"
  ].join("\n");

  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function program(vs, fs) {
    var v = compile(gl.VERTEX_SHADER, vs);
    var f = compile(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return null;
    var p = gl.createProgram();
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(p));
      return null;
    }
    return p;
  }

  var bgProg = program(VERT, FRAG);
  if (!bgProg) {
    canvas.style.display = "none";
    return;
  }
  var coinProg = program(COIN_VERT, COIN_FRAG);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1, -1,  3, -1,  -1,  3
  ]), gl.STATIC_DRAW);

  var quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1, -1,  1, -1,  -1,  1,
     1, -1,  1,  1,  -1,  1
  ]), gl.STATIC_DRAW);

  var locPos = gl.getAttribLocation(bgProg, "a_pos");
  var uRes = gl.getUniformLocation(bgProg, "u_res");
  var uTime = gl.getUniformLocation(bgProg, "u_time");

  var coinLocs = null;
  var coinTex = null;
  if (coinProg) {
    coinLocs = {
      pos: gl.getAttribLocation(coinProg, "a_pos"),
      res: gl.getUniformLocation(coinProg, "u_res"),
      center: gl.getUniformLocation(coinProg, "u_center"),
      size: gl.getUniformLocation(coinProg, "u_size"),
      rot: gl.getUniformLocation(coinProg, "u_rot"),
      tex: gl.getUniformLocation(coinProg, "u_tex"),
      alpha: gl.getUniformLocation(coinProg, "u_alpha")
    };
    var img = new Image();
    img.onload = function () {
      coinTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, coinTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    };
    img.src = "assets/logo-hero.webp";
  }

  var coins = [];
  for (var i = 0; i < 8; i++) {
    coins.push({
      seed: i * 17.23 + 3.1,
      speed: 0.11 + (i % 5) * 0.025,
      phase: i * 0.137
    });
  }

  var width = 0, height = 0, dpr = 1;

  function resize() {
    var w = Math.max(1, canvas.clientWidth || window.innerWidth);
    var h = Math.max(1, canvas.clientHeight || window.innerHeight);
    var isMobile = w < 720 || h < 500;
    dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75);
    var pw = Math.round(w * dpr);
    var ph = Math.round(h * dpr);
    if (pw !== width || ph !== height) {
      width = canvas.width = pw;
      height = canvas.height = ph;
    }
  }

  var start = performance.now();
  var raf = 0;
  var running = false;

  function drawCoin(t, c) {
    var tt = (t * c.speed + c.phase) % 1;
    var rad = 0.78 * Math.exp(-2.2 * tt);
    var th = c.seed + tt * 6.8 + 0.8 / Math.max(rad, 0.02);
    var minSide = Math.min(width, height);
    var cx = width * 0.5 + Math.cos(th) * rad * minSide * 0.5;
    var cy = height * 0.5 + Math.sin(th) * rad * minSide * 0.36;
    var scale = (0.055 + 0.04 * (1 - tt)) * minSide;
    var fade = Math.max(0, Math.min(1, (rad - 0.12) / 0.12)) * (1 - tt * 0.25);
    if (fade < 0.02 || rad < 0.11) return;
    gl.uniform2f(coinLocs.center, cx, cy);
    gl.uniform2f(coinLocs.size, scale, scale);
    gl.uniform1f(coinLocs.rot, th + t * 0.4);
    gl.uniform1f(coinLocs.alpha, fade * 0.9);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function frame(now) {
    if (!running) return;
    resize();
    var t = reduced ? 0 : (now - start) / 1000;

    gl.viewport(0, 0, width, height);
    gl.disable(gl.BLEND);
    gl.useProgram(bgProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(uRes, width, height);
    gl.uniform1f(uTime, t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (!reduced && coinProg && coinTex && coinLocs) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(coinProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(coinLocs.pos);
      gl.vertexAttribPointer(coinLocs.pos, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, coinTex);
      gl.uniform1i(coinLocs.tex, 0);
      gl.uniform2f(coinLocs.res, width, height);
      for (var i = 0; i < coins.length; i++) drawCoin(t, coins[i]);
      gl.disable(gl.BLEND);
    }

    if (!reduced) raf = requestAnimationFrame(frame);
  }

  function startLoop() {
    if (running) return;
    running = true;
    raf = requestAnimationFrame(frame);
  }

  function stopLoop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopLoop();
    else {
      startLoop();
    }
  });

  window.addEventListener("resize", function () {
    if (reduced) {
      running = true;
      frame(start);
      running = false;
    }
  });

  startLoop();
  if (reduced) {
    running = false;
  }

  canvas.addEventListener("webglcontextlost", function (e) {
    e.preventDefault();
    stopLoop();
  });
  canvas.addEventListener("webglcontextrestored", function () {
    startLoop();
  });
})();
