import * as THREE from 'three';

/**
 * Generates an HDR Automotive Showroom / Motorsport Light-Box PMREM reflection environment
 * with crisp overhead strip softboxes, warm tungsten accent, and cool cyan rim reflections.
 */
export function createMotorsportStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b0f17);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(40, 28, 18),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          vec3 floorCol = vec3(0.03, 0.04, 0.06);
          vec3 wallCol  = vec3(0.08, 0.10, 0.14);
          vec3 ceilCol  = vec3(0.14, 0.17, 0.23);
          vec3 col = d.y > 0.0
            ? mix(wallCol, ceilCol, pow(d.y, 0.7))
            : mix(wallCol, floorCol, pow(-d.y, 0.55));

          // Crisp narrow automotive photo-studio light-tunnel specular strips
          float strip1 = smoothstep(0.80, 0.96, dot(d, normalize(vec3(0.0, 0.88,  0.46))));
          float strip2 = smoothstep(0.80, 0.96, dot(d, normalize(vec3(0.0, 0.88, -0.46))));
          col += vec3(2.2, 2.18, 2.12) * (strip1 + strip2 * 0.80);

          // Cool architectural rim highlight (front-left)
          float rimL = smoothstep(0.74, 0.96, dot(d, normalize(vec3(-0.82, 0.30, 0.48))));
          col += vec3(0.65, 1.05, 1.65) * rimL;

          // Warm tungsten accent reflection (rear-right)
          float rimR = smoothstep(0.76, 0.96, dot(d, normalize(vec3(0.78, 0.25, -0.56))));
          col += vec3(1.35, 0.78, 0.38) * rimR;

          // Subtle horizon studio sweep band
          float band = exp(-pow(d.y * 10.0, 2.0));
          col += vec3(0.18, 0.23, 0.32) * band;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  envScene.add(dome);

  const rt = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  dome.geometry.dispose();
  dome.material.dispose();
  return rt.texture;
}

/**
 * Sleek dark automotive dynamometer floor plane with anti-aliased radial metric CAD grid
 * and soft baked elliptical contact ambient occlusion shadow beneath the W16 powertrain.
 */
export function createStudioFloor() {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uRenderMode: { value: 0 },
      uHeat: { value: 0.35 },
    },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform int uRenderMode;
      uniform float uHeat;
      varying vec3 vWorld;
      void main() {
        float r = length(vWorld.xz - vec2(1.2, 0.0));
        float fade = 1.0 - smoothstep(7.5, 24.0, r);
        if (fade <= 0.002) discard;

        vec2 fw1 = max(fwidth(vWorld.xz), vec2(0.001));
        vec2 g1 = abs(fract(vWorld.xz - 0.5) - 0.5) / fw1;
        float line1 = 1.0 - min(min(g1.x, g1.y), 1.0);

        vec2 fw5 = max(fwidth(vWorld.xz * 0.25), vec2(0.001));
        vec2 g5 = abs(fract(vWorld.xz * 0.25 - 0.5) - 0.5) / fw5;
        float line5 = 1.0 - min(min(g5.x, g5.y), 1.0);

        // Radial calibration rings around dyno pedestal
        float ringD = abs(fract(r * 0.25 - 0.5) - 0.5) / max(fwidth(r * 0.25), 0.001);
        float ringL = (1.0 - min(ringD, 1.0)) * 0.22;

        // Soft contact shadow + subtle fiery exhaust bounce reflection onto floor!
        float ex = (vWorld.x - 1.2) / 7.2;
        float ez = vWorld.z / 3.8;
        float shadow = exp(-(ex * ex + ez * ez) * 1.45);

        float tx1 = (vWorld.x + 1.5) / 2.6;
        float tx2 = (vWorld.x - 1.2) / 2.6;
        float tzL = (vWorld.z + 3.4) / 2.0;
        float tzR = (vWorld.z - 3.4) / 2.0;
        float turboBounce = (exp(-(tx1*tx1 + tzL*tzL)) + exp(-(tx1*tx1 + tzR*tzR)) +
                             exp(-(tx2*tx2 + tzL*tzL)) + exp(-(tx2*tx2 + tzR*tzR))) * uHeat * 0.22;

        vec3 gridCol = uRenderMode == 1 ? vec3(0.22, 0.78, 1.0) : vec3(0.32, 0.42, 0.56);
        float gridAlpha = (line1 * 0.14 + line5 * 0.28 + ringL) * fade;
        vec3 col = mix(vec3(0.015, 0.02, 0.03), gridCol, clamp(gridAlpha * 2.2, 0.0, 1.0));
        col += vec3(1.0, 0.28, 0.06) * turboBounce * (uRenderMode == 0 ? 1.0 : 0.0);

        float outAlpha = max(max(gridAlpha, shadow * 0.58), turboBounce * 0.65);
        gl_FragColor = vec4(col, outAlpha);
      }
    `,
  });

  const plane = new THREE.Mesh(new THREE.PlaneGeometry(54, 54), mat);
  plane.rotation.x = -Math.PI * 0.5;
  plane.position.y = -2.42;
  return { mesh: plane, mat };
}
