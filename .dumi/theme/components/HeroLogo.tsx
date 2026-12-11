import { useEffect, useRef, useState } from 'react';
import type { Mesh, PerspectiveCamera } from 'three';

let assetsPromise: Promise<{
  THREE: typeof import('three');
  template: import('three').Group;
  studio: import('three').DataTexture;
}> | null = null;

// 归一化：居中到原点，按「正面投影」半宽/半高取大者 = 1 缩放。
// 模型不旋转（正面常驻朝向相机 +Z），无需给旋转扫掠留余量，画面贴合最饱满。
const normalize = (THREE: typeof import('three'), root: import('three').Object3D) => {
  const template = new THREE.Group();
  template.add(root);
  const box = new THREE.Box3().setFromObject(root);
  const center = box.getCenter(new THREE.Vector3());
  root.position.sub(center);
  box.translate(center.negate());
  const halfW = Math.max(Math.abs(box.min.x), Math.abs(box.max.x));
  const halfH = Math.max(Math.abs(box.min.y), Math.abs(box.max.y));
  template.scale.setScalar(1 / (Math.max(halfW, halfH) || 1));
  return template;
};

// 低分辨率 HDR 环境图，为圆润表面提供宽高光和暖色反射。
const createStudioMap = (THREE: typeof import('three')) => {
  const width = 128;
  const height = 64;
  const pixels = new Uint16Array(width * height * 4);
  const keyDirection = new THREE.Vector3(-0.48, 0.6, 0.75).normalize();
  const rimDirection = new THREE.Vector3(0.26, 0.92, -0.56).normalize();
  const direction = new THREE.Vector3();
  for (let row = 0; row < height; row++) {
    const latitude = ((row + 0.5) / height - 0.5) * Math.PI;
    const up = Math.sin(latitude);
    const horizontal = Math.cos(latitude);
    for (let col = 0; col < width; col++) {
      const longitude = ((col + 0.5) / width - 0.5) * 2 * Math.PI;
      direction.set(Math.cos(longitude) * horizontal, up, Math.sin(longitude) * horizontal);
      const softbox = 5.1 * Math.max(0, direction.dot(keyDirection)) ** 15;
      const rim = 2.5 * Math.max(0, direction.dot(rimDirection)) ** 20;
      const floor = 0.2 * Math.max(0, -up);
      const offset = (row * width + col) * 4;
      pixels[offset] = THREE.DataUtils.toHalfFloat(0.28 + floor + softbox + rim);
      pixels[offset + 1] = THREE.DataUtils.toHalfFloat(0.27 + floor * 0.78 + softbox * 0.97 + rim * 0.91);
      pixels[offset + 2] = THREE.DataUtils.toHalfFloat(0.25 + floor * 0.56 + softbox * 0.87 + rim * 0.72);
      pixels[offset + 3] = THREE.DataUtils.toHalfFloat(1);
    }
  }
  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.colorSpace = THREE.LinearSRGBColorSpace;
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
};

const loadSubsurfaceBake = async (THREE: typeof import('three')) => {
  const loader = new THREE.TextureLoader();
  const [light, depth] = await Promise.allSettled([
    loader.loadAsync('/logo/subsurface-light.webp'),
    loader.loadAsync('/logo/subsurface-depth.png'),
  ]);
  if (light.status !== 'fulfilled' || depth.status !== 'fulfilled') {
    if (light.status === 'fulfilled') light.value.dispose();
    if (depth.status === 'fulfilled') depth.value.dispose();
    return;
  }
  light.value.colorSpace = THREE.SRGBColorSpace;
  depth.value.minFilter = THREE.LinearFilter;
  depth.value.magFilter = THREE.LinearFilter;
  depth.value.generateMipmaps = false;
  return { light: light.value, depth: depth.value };
};

// KeyShot 的正视图与 GLB 共用原始相机。把投影坐标存到网格上，模型摆动时光照仍贴在表面。
const attachBakeCoordinates = (
  THREE: typeof import('three'),
  mesh: Mesh,
  projector: PerspectiveCamera,
) => {
  const localToClip = new THREE.Matrix4()
    .multiplyMatrices(projector.projectionMatrix, projector.matrixWorldInverse)
    .multiply(mesh.matrixWorld);
  const position = mesh.geometry.getAttribute('position');
  const coordinates = new Float32Array(position.count * 3);
  const point = new THREE.Vector4();
  for (let i = 0; i < position.count; i++) {
    point.set(position.getX(i), position.getY(i), position.getZ(i), 1).applyMatrix4(localToClip);
    coordinates[i * 3] = (point.x + point.w) * 0.5;
    coordinates[i * 3 + 1] = (point.y + point.w) * 0.5;
    coordinates[i * 3 + 2] = point.w;
  }
  mesh.geometry.setAttribute('logoBakeCoordinate', new THREE.BufferAttribute(coordinates, 3));
};

const loadAssets = () => {
  assetsPromise ||= (async () => {
    const [THREE, { GLTFLoader }, { DRACOLoader }] = await Promise.all([
      import('three'),
      import('three/examples/jsm/loaders/GLTFLoader.js'),
      import('three/examples/jsm/loaders/DRACOLoader.js'),
    ]);
    const studio = createStudioMap(THREE);

    const draco = new DRACOLoader().setDecoderPath('/vendor/draco/');
    const loader = new GLTFLoader().setDRACOLoader(draco);
    const [gltf, subsurface] = await Promise.all([
      loader.loadAsync('/logo/logo-v2.glb').finally(() => draco.dispose()),
      loadSubsurfaceBake(THREE),
    ]);
    const mascot = gltf.scene.getObjectByName('火人') ?? gltf.scene;
    const projector = gltf.cameras.find(
      (camera): camera is PerspectiveCamera =>
        camera.name === '正视图' && (camera as PerspectiveCamera).isPerspectiveCamera,
    );
    gltf.scene.updateMatrixWorld(true);

    // 投影未覆盖的表面沿用实时的暖色漫反射，整个模型继续实时计算高光。
    const resin = new THREE.MeshPhysicalMaterial({
      color: '#ff8209',
      roughness: 0.34,
      ior: 1.52,
      specularColor: new THREE.Color().setRGB(1, 0.856, 0.767),
      specularIntensity: 0.76,
      clearcoat: 0.16,
      clearcoatRoughness: 0.34,
    });
    resin.onBeforeCompile = (shader) => {
      shader.uniforms.logoScatterColor = { value: new THREE.Color().setRGB(0.985, 0.793, 0.636) };
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 logoScatterColor;')
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          vec3 keyDirection = normalize(mat3(viewMatrix) * vec3(-0.53, 0.69, 0.5));
          float lightFacing = dot(geometryNormal, keyDirection);
          float softFill = 1.0 - smoothstep(-0.9, 0.7, lightFacing);
          reflectedLight.indirectDiffuse += diffuseColor.rgb * logoScatterColor * (0.04 + 0.14 * softFill);`,
        );
      if (!projector || !subsurface) return;

      shader.uniforms.logoBakedLight = { value: subsurface.light };
      shader.uniforms.logoBakedDepth = { value: subsurface.depth };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
          attribute vec3 logoBakeCoordinate;
          varying vec3 vLogoBakeCoordinate;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vLogoBakeCoordinate = logoBakeCoordinate;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vLogoBakeCoordinate;
          uniform sampler2D logoBakedLight;
          uniform sampler2D logoBakedDepth;`)
        .replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
          vec2 bakedUv = vLogoBakeCoordinate.xy / vLogoBakeCoordinate.z;
          vec3 depthSample = texture2D(logoBakedDepth, bakedUv).rgb;
          // 深度用 RG 两通道编码，B 保存柔化的覆盖范围，收住遮挡边缘的颜色。
          float bakedDepth = dot(depthSample.rg, vec2(65280.0, 255.0)) * (16.0 / 65535.0);
          float depthDelta = abs(vLogoBakeCoordinate.z - bakedDepth);
          float coverage = depthSample.b * (1.0 - smoothstep(0.025, 0.09, depthDelta));
          vec3 bakedLight = texture2D(logoBakedLight, bakedUv).rgb;
          // 环境里的大柔光箱提供宽高光，直射光补亮核心，亮部用平滑曲线收住。
          vec3 liveGloss = 0.52 * reflectedLight.directSpecular + 2.0 * reflectedLight.indirectSpecular;
          #ifdef USE_CLEARCOAT
            liveGloss += material.clearcoat * (0.52 * clearcoatSpecularDirect + 2.0 * clearcoatSpecularIndirect);
          #endif
          float glossEnergy = dot(liveGloss, vec3(0.2126, 0.7152, 0.0722));
          float highlight = 1.0 - exp2(-2.8 * glossEnergy);
          vec3 diffuseAndGloss = mix(bakedLight, vec3(1.0, 0.96, 0.84), highlight);
          // 烘焙颜色已在 KeyShot 完成色调映射，混合后交给 Three.js 统一转到输出色域。
          gl_FragColor.rgb = mix(gl_FragColor.rgb, diffuseAndGloss, 0.94 * coverage);`);
    };
    mascot.traverse((object) => {
      const mesh = object as import('three').Mesh;
      if (!mesh.isMesh || Array.isArray(mesh.material) || !('specularIntensity' in mesh.material)) return;

      if (mesh.name.startsWith('眼睛')) {
        const original = mesh.material as import('three').MeshPhysicalMaterial;
        mesh.geometry.computeBoundingBox();
        const bounds = mesh.geometry.boundingBox!.getSize(new THREE.Vector3());
        const inverseEyeExtent = new THREE.Vector2(2 / bounds.x, 2 / bounds.y);
        const material = new THREE.MeshPhysicalMaterial({
          map: original.map, color: '#fffdfa', roughness: .32, metalness: 0, specularIntensity: .38,
        });
        // Keep the exact pupil/catchlight from the KeyShot atlas. The white outer rim
        // does not need that atlas, whose seams appeared as dark rings on wide screens.
        material.onBeforeCompile = (shader) => {
          shader.uniforms.inverseEyeExtent = { value: inverseEyeExtent };
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nuniform vec2 inverseEyeExtent;\nvarying vec2 vEyeLocal;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEyeLocal = position.xy * inverseEyeExtent;');
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec2 vEyeLocal;')
            .replace('#include <map_fragment>', [
              '#include <map_fragment>',
              'float radius = length(vEyeLocal - vec2(-.02, .02));',
              'float value = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));',
              'float brightRim = smoothstep(.62, .76, radius) * smoothstep(.08, .28, value);',
              'float rim = max(brightRim, smoothstep(.82, .94, radius));',
              '#ifdef USE_MAP',
              'float pupilRim = smoothstep(.53, .66, radius) * (1. - smoothstep(.81, .88, radius));',
              'vec3 softlySampledEye = texture2D(map, vMapUv, .55).rgb;',
              'diffuseColor.rgb = mix(diffuseColor.rgb, softlySampledEye, pupilRim * .5);',
              '#endif',
              'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .934, .912), rim);',

            ].join('\n'));
        };
        mesh.material = material;
      } else if (mesh.name.startsWith('嘴巴')) {
        const material = (mesh.material as import('three').MeshPhysicalMaterial).clone();
        material.color.set('#391305');
        material.roughness = 0.46;
        material.specularIntensity = 0.15;
        mesh.material = material;
      } else {
        if (subsurface && projector) attachBakeCoordinates(THREE, mesh, projector);
        mesh.material = resin;
      }
    });

    // 表情动画的枢轴修正：KeyShot 导出的网格节点无局部变换（顶点是绝对坐标），直接
    // scale 会绕世界原点挤压、部件飞走（踩过坑）。把几何居中、把中心位移搬到节点上，
    // 之后对节点的缩放/位移就在部件原地进行。模板级一次性处理，克隆实例共享。
    mascot.traverse((o: any) => {
      if (!o.isMesh || !(o.name.startsWith('眼睛') || o.name.startsWith('嘴巴'))) return;
      o.geometry.computeBoundingBox();
      const c = o.geometry.boundingBox.getCenter(new THREE.Vector3());
      o.geometry.translate(-c.x, -c.y, -c.z);
      o.position.copy(c);
    });
    // Three skips display tone mapping on render targets. Apply it before the
    // existing baked color mix in both passes, so the original orange is preserved.
    const materials = new Set<import('three').Material>();
    mascot.traverse((object) => {
      const mesh = object as Mesh;
      if (!mesh.isMesh) return;
      for (const mat of (Array.isArray(mesh.material) ? mesh.material : [mesh.material])) {
        if (materials.has(mat)) continue;
        materials.add(mat);
        const originalCompile = mat.onBeforeCompile.bind(mat);
        const cacheKey = mat.customProgramCacheKey();
        mat.customProgramCacheKey = () => cacheKey + ':heroDisplayTone';
        mat.onBeforeCompile = (shader, gl) => {
          originalCompile(shader, gl);
          shader.uniforms.toneMappingExposure = { value: 1.04 };
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\n#include <tonemapping_pars_fragment>')
            .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = ACESFilmicToneMapping(gl_FragColor.rgb);');
        };
      }
    });
    return { THREE, template: normalize(THREE, mascot), studio };
  })();
  return assetsPromise;
};

export default function HeroLogo({ size, alt, hardware, paused }: {
  size: number; alt: string; hardware: boolean; paused: boolean;
}) {
  const node = useRef<HTMLSpanElement>(null);
  const resume = useRef<(() => void) | null>(null);
  const pauseRef = useRef(paused);
  const [ready, setReady] = useState(false);
  const side = Math.round(size * 1.25);
  useEffect(() => {
    pauseRef.current = paused;
    resume.current?.();
  }, [paused]);

  useEffect(() => {
    const host = node.current;
    if (!host || !hardware) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let disposed = false, visible = false, loading = false, failed = false;
    let renderer: import('three').WebGLRenderer | undefined;
    let environment: import('three').WebGLRenderTarget | undefined;
    let disposeDetail: (() => void) | undefined;
    let animation = 0, last = 0, elapsed = 0;
    let removePointerListeners: (() => void) | undefined;
    const canvas = document.createElement('canvas');
    canvas.className = 'jv-hero-live-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    const allowed = () => !disposed && !failed && visible && !document.hidden && !media.matches && !pauseRef.current;
    let play: (() => void) | undefined;
    const pauseFrame = () => {
      cancelAnimationFrame(animation);
      animation = 0;
      last = 0;
    };
    const onLost = () => {
      if (disposed) return;
      failed = true;
      pauseFrame();
      setReady(false);
      canvas.remove();
    };

    const sync = () => {
      if (!allowed()) { pauseFrame(); return; }
      if (play) { play(); return; }
      if (loading) return;
      loading = true;
      void loadAssets().then(({ THREE, template, studio }) => {
        if (disposed) return;
        renderer = new THREE.WebGLRenderer({
          canvas, alpha: true, antialias: true, preserveDrawingBuffer: true, failIfMajorPerformanceCaveat: true, powerPreference: 'low-power',
        });
        const basePixels = Math.floor(side * Math.min(window.devicePixelRatio || 1, 1.15, 320 / side));
        const hasDetail = renderer.extensions.has('EXT_color_buffer_float');
        const detailPixels = hasDetail ? Math.min(basePixels * 2, 640) : basePixels;
        renderer.setPixelRatio(detailPixels / side);
        renderer.setSize(side, side, false);
        renderer.toneMapping = THREE.NoToneMapping;
        const pmrem = new THREE.PMREMGenerator(renderer);
        environment = pmrem.fromEquirectangular(studio);
        pmrem.dispose();

        const scene = new THREE.Scene();
        scene.environment = environment.texture;
        scene.environmentIntensity = .55;
        const key = new THREE.DirectionalLight('#fff8e9', 2.9);
        key.position.set(-3.4, 4.5, 3.4);
        const fill = new THREE.DirectionalLight('#fff4d5', .34);
        fill.position.set(3, .3, 2.2);
        // The model already has baked lighting; avoid a second geometry pass for live shadows.
        scene.add(key, fill, new THREE.HemisphereLight('#fff5df', '#eead77', .4));

        const model = template.clone(true);
        scene.add(model);
        const eyes: { node: Mesh; y: number }[] = [];
        model.traverse((part) => {
          if (part.name.startsWith('眼睛') && (part as Mesh).isMesh) eyes.push({ node: part as Mesh, y: part.scale.y });
        });
        const camera = new THREE.PerspectiveCamera(15.19, 1, .1, 100);
        camera.position.set(1.25, .45, 1 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) + 1);
        camera.lookAt(0, 0, 0);
        camera.updateMatrixWorld();

        // Keep full-scene shading at the original base budget. Re-shade only the
        // projected eye rectangle into a 2x buffer, then composite on the GPU.
        const low = new THREE.WebGLRenderTarget(basePixels, basePixels, { type: THREE.HalfFloatType, samples: 4 });
        const detail = new THREE.WebGLRenderTarget(detailPixels, detailPixels, { type: THREE.HalfFloatType });
        detail.scissorTest = true;
        const rect = new THREE.Vector4();
        const quadMaterial = new THREE.MeshBasicMaterial({
          map: low.texture, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false,
        });
        quadMaterial.onBeforeCompile = (shader) => {
          shader.uniforms.eyePass = { value: detail.texture };
          shader.uniforms.eyeRect = { value: rect };
          shader.uniforms.eyeBlendWidth = { value: 3 / detailPixels };
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform sampler2D eyePass;\nuniform vec4 eyeRect;\nuniform float eyeBlendWidth;')
            .replace('#include <map_fragment>', [
              '#include <map_fragment>',
              'vec2 fromLo = vMapUv - eyeRect.xy;',
              'vec2 fromHi = eyeRect.zw - vMapUv;',
              'vec2 margin = min(fromLo, fromHi);',
              'float inset = min(margin.x, margin.y);',
              'if (inset > 0.) {',
              '  float useDetail = smoothstep(0., eyeBlendWidth, inset);',
              '  diffuseColor = mix(diffuseColor, texture2D(eyePass, vMapUv), useDetail);',
              '}',
            ].join('\n'));
        };
        const plane = new THREE.PlaneGeometry(2, 2);
        const output = new THREE.Scene();
        output.add(new THREE.Mesh(plane, quadMaterial));
        const screen = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 10);
        screen.position.z = 1;
        disposeDetail = () => { low.dispose(); detail.dispose(); plane.dispose(); quadMaterial.dispose(); };
        const corner = new THREE.Vector3();
        const drawScene = () => {
          if (!renderer) return;
          if (!hasDetail) { renderer.render(scene, camera); return; }
          model.updateMatrixWorld(true);
          let minX = detailPixels, minY = detailPixels, maxX = 0, maxY = 0;
          for (const { node: eye } of eyes) {
            const bounds = eye.geometry.boundingBox;
            if (!bounds) continue;
            for (let n = 0; n < 8; n++) {
              corner.set(n & 1 ? bounds.max.x : bounds.min.x,
                n & 2 ? bounds.max.y : bounds.min.y, n & 4 ? bounds.max.z : bounds.min.z);
              corner.applyMatrix4(eye.matrixWorld).project(camera);
              const px = (corner.x * .5 + .5) * detailPixels;
              const py = (corner.y * .5 + .5) * detailPixels;
              minX = Math.min(minX, px); minY = Math.min(minY, py);
              maxX = Math.max(maxX, px); maxY = Math.max(maxY, py);
            }
          }
          const pad = Math.max(6, detailPixels * .024);
          const left = Math.max(0, Math.floor(minX - pad));
          const bottom = Math.max(0, Math.floor(minY - pad));
          const right = Math.min(detailPixels, Math.ceil(maxX + pad));
          const top = Math.min(detailPixels, Math.ceil(maxY + pad));
          renderer.setRenderTarget(low);
          renderer.render(scene, camera);
          if (right > left && top > bottom) {
            detail.scissor.set(left, bottom, right - left, top - bottom);
            rect.set(left, bottom, right, top).multiplyScalar(1 / detailPixels);
            renderer.setRenderTarget(detail);
            renderer.render(scene, camera);
          } else rect.set(0, 0, 0, 0);
          renderer.setRenderTarget(null);
          renderer.render(output, screen);
        };


        const hitArea = host.closest('.jv-signal');
        let targetX = 0, targetY = 0, x = 0, y = 0;
        const follow = (event: Event) => {
          const mouse = event as PointerEvent;
          if (!allowed() || mouse.pointerType !== 'mouse') return;
          const box = host.getBoundingClientRect();
          targetX = THREE.MathUtils.clamp((mouse.clientX - box.left) / box.width - .5, -.8, .8);
          targetY = THREE.MathUtils.clamp((mouse.clientY - box.top) / box.height - .5, -.8, .8);
        };
        const center = () => { targetX = 0; targetY = 0; };
        hitArea?.addEventListener('pointermove', follow, { passive: true });
        hitArea?.addEventListener('pointerleave', center);
        removePointerListeners = () => {
          hitArea?.removeEventListener('pointermove', follow);
          hitArea?.removeEventListener('pointerleave', center);
        };

        const draw = (now: number) => {
          animation = 0;
          if (!allowed() || !renderer) return;
          // Keep a display-synced cadence while limiting unnecessary redraws on high-refresh monitors.
          const delta = last ? now - last : 16.67;
          if (delta >= 1000 / 60 - 2) {
            const dt = Math.min(delta / 1000, .05);
            elapsed += dt;
            last = now;
            x = THREE.MathUtils.damp(x, targetX, 5.5, dt);
            y = THREE.MathUtils.damp(y, targetY, 5.5, dt);
            model.position.y = .065 * Math.sin(elapsed * 1.18);
            model.rotation.set(.095 * y, .16 * Math.sin(elapsed * .61) + .27 * x, -.035 * Math.sin(elapsed * 1.18));
            const blink = Math.max(0, 1 - Math.abs((elapsed % 4.1) - 2.65) / .12);
            for (const eye of eyes) eye.node.scale.y = eye.y * (1 - blink * .85);
            drawScene();
            canvas.dispatchEvent(new Event('jade-nav-backdrop-frame', { bubbles: true }));
          }
          animation = requestAnimationFrame(draw);
        };
        play = () => { if (!animation && allowed()) animation = requestAnimationFrame(draw); };
        canvas.addEventListener('webglcontextlost', onLost);
        drawScene();
        host.appendChild(canvas);
        setReady(true);
        sync();
      }).catch(onLost);
    };

    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(host);
    resume.current = sync;
    media.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      disposed = true;
      pauseFrame();
      resume.current = null;
      observer.disconnect();
      removePointerListeners?.();
      media.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.remove();
      disposeDetail?.();
      environment?.dispose();
      renderer?.dispose();
      renderer?.forceContextLoss();
      setReady(false);
    };
  }, [hardware, side]);

  return (
    <span ref={node} role="img" aria-label={alt}
      style={{ position: 'relative', display: 'block', width: side, height: side, margin: (size - side) / 2 }}>
      <img alt="" src="/logo/hero-mascot-static.webp" width={side} height={side}
        style={{ display: 'block', opacity: ready ? 0 : 1 }} />
    </span>
  );
}
