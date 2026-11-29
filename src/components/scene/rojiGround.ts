import { CanvasTexture, Color, MeshStandardMaterial, RepeatWrapping } from 'three';
import { POND } from '../../experience/config';
import { random } from './surfaces';

let detail: CanvasTexture | undefined;
function mossRelief() {
  if (detail) return detail;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(256, 256);
  function lattice(x: number, y: number, scale: number) {
    const gx = x * scale / 256, gy = y * scale / 256, i = Math.floor(gx), j = Math.floor(gy);
    let a = gx - i, b = gy - j;
    a = a * a * (3 - 2 * a);
    b = b * b * (3 - 2 * b);
    const at = (u: number, v: number) => random(u % scale * 33.17 + v % scale * 97.36 + scale * 15.1);
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  }
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const a = lattice(x, y, 12), b = lattice(x, y, 34), c = lattice(x, y, 77);
    const w = 0.09 + a * 0.31 + b * 0.39 + c * 0.17 + random(x + y * 256) * 0.04;
    const i = (x + y * 256) * 4;
    img.data[i] = w * 255;
    img.data[i + 1] = 255 * (b * 0.6 + c * 0.4);
    img.data[i + 2] = c * 255;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  detail = new CanvasTexture(canvas);
  detail.wrapS = detail.wrapT = RepeatWrapping;
  detail.anisotropy = 4;
  return detail;
}

export function addRojiGround(shader: Parameters<MeshStandardMaterial['onBeforeCompile']>[0]) {
  shader.uniforms.rojiDetail = { value: mossRelief() };
  shader.uniforms.rojiMossShade = { value: new Color('#3e4f23') };
  shader.uniforms.rojiMossSun = { value: new Color('#63752f') };
  shader.uniforms.rojiNeedles = { value: new Color('#66533a') };
  shader.vertexShader = 'varying vec2 vRojiGround;\n' + shader.vertexShader;
  shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    vRojiGround = vec2(position.x, -position.y);
  `);
  shader.fragmentShader = `
    varying vec2 vRojiGround;
    uniform sampler2D rojiDetail;
    uniform vec3 rojiMossShade, rojiMossSun, rojiNeedles;
    float rojiHash(vec2 p) {
      vec3 q = fract(vec3(p.xyx) * .1031);
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y) * q.z);
    }
    float rojiNoise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f*f*(3.0-2.0*f);
      return mix(mix(rojiHash(i), rojiHash(i+vec2(1,0)), f.x),
                 mix(rojiHash(i+vec2(0,1)), rojiHash(i+vec2(1,1)), f.x), f.y);
    }
  ` + shader.fragmentShader;
  shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
    #include <map_fragment>
    vec2 p = vRojiGround;
    float reach = 1.0-smoothstep(7.2, 11.2, length((p-vec2(${POND.x.toFixed(1)}, ${POND.z.toFixed(1)}))*vec2(.82,1.0)));
    if (reach > .002) {
      vec3 fine = texture2D(rojiDetail, p * .61).rgb;
      float mossPatch = .72*rojiNoise(p*.61)+.28*rojiNoise(p*1.48+12.3);
      float shore = abs(length((p-vec2(${POND.x.toFixed(1)}, ${POND.z.toFixed(1)}))/vec2(${POND.rx.toFixed(2)},${POND.rz.toFixed(2)}))-1.0);
      float litter = smoothstep(.70,.93,mossPatch + .08*smoothstep(12.,15.,-p.x) + .12*smoothstep(.45,2.5,-p.y)) * smoothstep(.05,.32,shore);
      vec3 moss = mix(rojiMossShade, rojiMossSun, smoothstep(.13,.86,mossPatch+(fine.r-.48)*.8));
      moss *= .76 + fine.r*.58;
      vec3 needles = rojiNeedles * (.64+fine.g*.54+fine.b*.22);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(moss,needles,litter*.88),reach);
    }
  `);
}

/** Local, static leaf-light pattern for the pond-facing paper panels. Day only. */
export function addRojiWallDapple(shader: Parameters<MeshStandardMaterial['onBeforeCompile']>[0]) {
  shader.vertexShader = 'varying vec3 vRojiWall;\n' + shader.vertexShader;
  shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    vRojiWall = (modelMatrix * vec4(position, 1.0)).xyz;
  `);
  shader.fragmentShader = 'varying vec3 vRojiWall;\n' + shader.fragmentShader;
  shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
    #include <color_fragment>
    vec2 d = vec2(vRojiWall.z + .35*vRojiWall.y, vRojiWall.y);
    float canopyShade = sin(d.x*7.1 + sin(d.y*6.1)*1.8) * cos(d.y*6.8 - d.x*3.1 + sin(d.x*4.8))
      + .48*sin(d.x*11.2 + d.y*4.3)*cos(d.y*9.4 + d.x*.85);
    float gaps = max(max(.88 - length((d - vec2(-.55, 2.3))*vec2(.82, 1.6)),
                         1.04 - length((d - vec2(2.2, 1.75))*vec2(.95, 1.1))),
                          .82 - length((d - vec2(4.65, 1.25))*vec2(1.05, 1.8)));
    float pools = smoothstep(.17,.82,canopyShade) * smoothstep(-.22,.52,gaps);
    diffuseColor.rgb *= 1.0 + pools * .57;
  `);
}
