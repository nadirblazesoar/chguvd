// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
import { useEffect, useState } from 'react';
import * as THREE from 'three';

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const smoothstep = (start, end, value) => {
  const amount = clamp01((value - start) / (end - start));
  return amount * amount * (3 - 2 * amount);
};
const lerp = (start, end, amount) => start + (end - start) * amount;
const easeOutCubic = (value) => 1 - Math.pow(1 - value, 3);

const getDynamicColors = (baseColor) => {
  const hex = baseColor.toLowerCase();
  if (hex === '#eb5e28') {
    return {
      pastel: new THREE.Color('#FFF1E2'),
      light: new THREE.Color('#F6C390'),
      medium: new THREE.Color('#EB5E28'),
      deep: new THREE.Color('#A83E12'),
      glass: new THREE.Color('#F08A4B'),
    };
  }
  if (hex === '#d9903f') {
    return {
      pastel: new THREE.Color('#FFF5E7'),
      light: new THREE.Color('#F4C987'),
      medium: new THREE.Color('#D9903F'),
      deep: new THREE.Color('#94551F'),
      glass: new THREE.Color('#E7A65B'),
    };
  }
  if (hex === '#7a4457') {
    return {
      pastel: new THREE.Color('#F6EBEE'),
      light: new THREE.Color('#C895A5'),
      medium: new THREE.Color('#7A4457'),
      deep: new THREE.Color('#482735'),
      glass: new THREE.Color('#B56E84'),
    };
  }
  const color = new THREE.Color(baseColor);
  return {
    pastel: color.clone().offsetHSL(0, -0.15, 0.25),
    light: color.clone().offsetHSL(0, -0.05, 0.12),
    medium: color.clone(),
    deep: color.clone().offsetHSL(0.01, 0.1, -0.12),
    glass: color.clone(),
  };
};

const palette = getDynamicColors('#EB5E28');
const paletteCopper = getDynamicColors('#D9903F');
const palettePlum = getDynamicColors('#7A4457');
const colorRoles = ['pastel', 'light', 'medium', 'deep', 'glass'];

function isInsidePin(x, y) {
  const headX = x;
  const headY = y - 0.34;
  const inHead = headX * headX + headY * headY <= 0.66 * 0.66;
  const inTip = y >= -1 && y <= 0.34
    && Math.abs(x) <= 0.66 * ((y + 1) / 1.34);
  return inHead || inTip;
}

export default function SphereField({ control, onReady }) {
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const canvas = document.querySelector('.sphere-field-canvas');
    if (!canvas) return undefined;

    let renderer;
    let animationFrameId = 0;
    let resizeObserver;
    let sceneObserver;
    let disposed = false;
    let failed = false;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;
    const disableShadows = isMobile || window.matchMedia('(pointer: coarse)').matches;
    const mousePos = { x: 99, y: 99, isDown: false };
    let sceneVisible = true;
    let documentVisible = !document.hidden;
    let readyReported = false;

    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 100);
      camera.position.set(0, 0, 11);

      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.shadowMap.enabled = !disableShadows;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const hemiLight = new THREE.HemisphereLight(0xffffff, new THREE.Color('#EB5E28'), 1.6);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
      keyLight.position.set(-6, 10, 8);
      keyLight.castShadow = !disableShadows;
      keyLight.shadow.mapSize.set(2048, 2048);
      Object.assign(keyLight.shadow.camera, {
        near: 0.5,
        far: 30,
        left: -8,
        right: 8,
        top: 8,
        bottom: -8,
      });
      keyLight.shadow.bias = -0.0003;
      keyLight.shadow.radius = 12;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xffffff, 1.25);
      rimLight.position.set(8, 7, -8);
      scene.add(rimLight);

      const frontLight = new THREE.DirectionalLight(0xffffff, 0.4);
      frontLight.position.set(0, 0, 11);
      scene.add(frontLight);

      const sideBounceLight = new THREE.DirectionalLight(0xffffff, 0.3);
      sideBounceLight.position.set(-9, -2, 4);
      scene.add(sideBounceLight);

      let viewportWidth = 10;
      let viewportHeight = 6;
      const updateFrustumBounds = () => {
        viewportHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.position.z;
        viewportWidth = viewportHeight * (window.innerWidth / Math.max(window.innerHeight, 1));
      };
      updateFrustumBounds();

      const ballCount = isMobile ? 30 : 96;
      const sphereGeometry = new THREE.SphereGeometry(1, isMobile ? 32 : 48, isMobile ? 24 : 48);
      const balls = [];

      for (let i = 0; i < ballCount; i += 1) {
        const randomRadius = Math.random();
        let radius;
        if (randomRadius < 0.3) radius = 0.27 + Math.random() * 0.12;
        else if (randomRadius < 0.8) radius = 0.42 + Math.random() * 0.18;
        else radius = 0.66 + Math.random() * 0.21;
        if (isMobile) radius *= 0.78;

        const mass = Math.pow(radius, 3);
        const isGlass = !isMobile && Math.random() < 0.22;
        let role = 'medium';
        let color = palette.medium;
        let material;

        if (isGlass) {
          role = 'glass';
          color = palette.glass;
          material = new THREE.MeshPhysicalMaterial({
            color,
            roughness: 0.08,
            metalness: 0,
            clearcoat: 1,
            clearcoatRoughness: 0.03,
            transmission: 0.95,
            ior: 1.485,
            thickness: 2.2,
            specularColor: new THREE.Color('#ffffff'),
            specularIntensity: 1,
            attenuationColor: palette.pastel,
            attenuationDistance: 1,
            emissive: palette.glass,
            emissiveIntensity: 0.12,
            transparent: true,
          });
        } else {
          const colorRandom = Math.random();
          if (colorRandom < 0.25) role = 'pastel';
          else if (colorRandom < 0.55) role = 'light';
          else if (colorRandom < 0.85) role = 'medium';
          else role = 'deep';
          color = palette[role];
          material = new THREE.MeshPhysicalMaterial({
            color,
            roughness: 0.44,
            metalness: 0,
            clearcoat: 0.24,
            clearcoatRoughness: 0.35,
            emissive: color,
            emissiveIntensity: 0.08,
            transparent: true,
          });
        }

        const group = new THREE.Group();
        const sphere = new THREE.Mesh(sphereGeometry, material);
        sphere.scale.setScalar(radius);
        sphere.castShadow = !disableShadows;
        sphere.receiveShadow = !disableShadows;
        group.add(sphere);
        scene.add(group);
        balls.push({
          id: i,
          radius,
          mass,
          position: new THREE.Vector3(),
          velocity: new THREE.Vector3(),
          meshGroup: group,
          sphere,
          material,
          role,
          isGlass,
          visualScale: radius,
          color,
          shapeTarget: new THREE.Vector3(),
        });
      }

      const meanRadius = balls.reduce((total, ball) => total + ball.radius, 0) / balls.length;
      let shapeScale = 1;
      const assignPinTargets = () => {
        const scale = Math.min(viewportWidth * 0.3, viewportHeight * 0.27);
        const centerY = -viewportHeight * 0.03;
        shapeScale = Math.max(0.3, Math.min(1, (scale * 0.45 / 2.3) / meanRadius));
        balls.forEach((ball) => {
          let x = 0;
          let y = 0;
          let attempts = 0;
          do {
            x = (Math.random() * 2 - 1) * 0.72;
            y = Math.random() * 2 - 1;
            attempts += 1;
          } while (!isInsidePin(x, y) && attempts < 60);
          ball.shapeTarget.set(x * scale, y * scale + centerY, (Math.random() - 0.5) * 0.35);
        });
      };
      assignPinTargets();

      const scatterFar = (withInwardVelocity) => {
        const radius = Math.max(viewportWidth, viewportHeight) * 1.5;
        balls.forEach((ball) => {
          const angle = Math.random() * Math.PI * 2;
          const x = Math.cos(angle) * radius * 1.25;
          const y = Math.sin(angle) * radius * 0.85;
          const z = (Math.random() - 0.5) * 4;
          ball.position.set(x, y, z);
          ball.meshGroup.position.copy(ball.position);
          if (withInwardVelocity) {
            ball.velocity.set(-x, -y, -z).normalize().multiplyScalar(0.08 + Math.random() * 0.05);
          } else {
            ball.velocity.set(0, 0, 0);
          }
        });
      };
      scatterFar(false);

      if (reducedMotion) {
        balls.forEach((ball) => {
          ball.position.set((Math.random() - 0.5) * 4.2, (Math.random() - 0.5) * 2.8, (Math.random() - 0.5) * 1.5);
          ball.meshGroup.position.copy(ball.position);
        });
      }

      const params = {
        rebound: -0.3,
        mouseRepelForce: 0.05,
        mouseRepelRadius: 4.4,
        centerAttractForce: 0.0035,
        bounciness: 0.02,
      };
      const mouseProjection = new THREE.Vector3();
      const mouseWorld = new THREE.Vector3();
      const previousMouseWorld = new THREE.Vector3();
      const diff = new THREE.Vector3();
      const collideDiff = new THREE.Vector3();
      const relativeVelocity = new THREE.Vector3();
      const deltaPosition = new THREE.Vector3();
      const rotationAxis = new THREE.Vector3();
      const currentPalette = Object.fromEntries(colorRoles.map((role) => [role, new THREE.Color()]));
      const updateMouse3D = () => {
        mouseProjection.set(mousePos.x, mousePos.y, 0.5).unproject(camera);
        const direction = mouseProjection.sub(camera.position).normalize();
        mouseWorld.copy(camera.position).add(direction.multiplyScalar(-camera.position.z / direction.z));
      };

      let localStarted = false;
      let entranceStart = 0;
      let mouseSpeed = 0;
      let elapsedTime = 0;
      let lastFrameTimestamp = performance.now();
      const isInteractivePointer = (event) => event.pointerType === 'mouse' || event.pointerType === 'pen';
      const onPointerMove = (event) => {
        if (!isInteractivePointer(event)) return;
        mousePos.x = (event.clientX / window.innerWidth) * 2 - 1;
        mousePos.y = -(event.clientY / window.innerHeight) * 2 + 1;
      };
      const onPointerDown = (event) => {
        if (isInteractivePointer(event)) mousePos.isDown = true;
      };
      const onPointerUp = (event) => {
        if (!event || isInteractivePointer(event)) mousePos.isDown = false;
      };

      const renderFrame = () => {
        if (disposed || failed || document.hidden || !sceneVisible) return;
        animationFrameId = window.requestAnimationFrame(renderFrame);

        try {
          if (!reducedMotion) {
          const timestamp = performance.now();
          elapsedTime += Math.min((timestamp - lastFrameTimestamp) / 1000, 0.05);
          lastFrameTimestamp = timestamp;
          const time = elapsedTime;
          updateMouse3D();

          if (control.started && !localStarted) {
            localStarted = true;
            entranceStart = time;
            scatterFar(true);
          }

          if (localStarted) {
            const progress = control.progress;
            const heroF = 1 - smoothstep(0.3, 0.8, progress);
            const dropRaw = smoothstep(0.4, 0.95, progress);
            const flyF = smoothstep(2.7, 3.45, progress);
            const shapeF = smoothstep(1.4, 2.05, progress) * (1 - smoothstep(2.55, 3, progress));
            const dropF = dropRaw * (1 - smoothstep(1.25, 1.75, progress));
            const blendCopper = smoothstep(0.55, 1.05, progress);
            const blendPlum = smoothstep(1.4, 1.95, progress);

            colorRoles.forEach((role) => {
              currentPalette[role].copy(palette[role]).lerp(paletteCopper[role], blendCopper).lerp(palettePlum[role], blendPlum);
            });
            hemiLight.groundColor.copy(currentPalette.medium);

            const entrance = easeOutCubic(clamp01((time - entranceStart) / 2.2));
            const attractionBoost = lerp(7.5, 1, entrance);
            const mouseInteracting = Math.abs(mousePos.x) < 0.99 || Math.abs(mousePos.y) < 0.99;
            mouseSpeed = mouseInteracting ? mouseWorld.distanceTo(previousMouseWorld) : 0;
            mouseSpeed = Math.min(mouseSpeed, 3);
            previousMouseWorld.copy(mouseWorld);

            let damping = lerp(0.91, 0.992, dropF);
            damping = lerp(damping, 0.9, shapeF);
            damping = lerp(damping, 0.985, flyF);
            const clusterActive = Math.max(heroF, entrance < 1 ? 1 : 0);

            balls.forEach((ball) => {
              if (heroF > 0.01) {
                ball.velocity.x += Math.sin(time * 0.4 + ball.id * 1.5) * 0.0004 * ball.radius * heroF;
                ball.velocity.y += Math.cos(time * 0.5 + ball.id * 1.2) * 0.0004 * ball.radius * heroF;
                ball.velocity.z += Math.sin(time * 0.35 + ball.id) * 0.0001 * heroF;
              }

              const clusterStrength = params.centerAttractForce * attractionBoost * clusterActive;
              const clusterTargetX = isMobile ? (ball.id % 2 ? 1 : -1) * viewportWidth * 0.13 : 0;
              const clusterTargetY = isMobile ? viewportHeight * 0.28 : 0;
              ball.velocity.x += (clusterTargetX - ball.position.x) * clusterStrength * 0.38;
              ball.velocity.y += (clusterTargetY - ball.position.y) * clusterStrength * 1.85;
              ball.velocity.z += -ball.position.z * clusterStrength * 1.8;
              if (dropF > 0.001) ball.velocity.y -= 0.011 * dropF;
              if (shapeF > 0.001) {
                const force = 0.06 * shapeF;
                ball.velocity.x += (ball.shapeTarget.x - ball.position.x) * force;
                ball.velocity.y += (ball.shapeTarget.y - ball.position.y) * force;
                ball.velocity.z += (ball.shapeTarget.z - ball.position.z) * force;
              }
              if (flyF > 0.001) {
                const stagger = (ball.id * 0.6180339887) % 1;
                const local = smoothstep(stagger * 0.55, stagger * 0.55 + 0.45, flyF);
                ball.velocity.z += 0.05 * local;
                ball.velocity.x += ball.position.x * 0.006 * local;
                ball.velocity.y += ball.position.y * 0.006 * local;
              }

              if (mouseInteracting) {
                diff.subVectors(ball.position, mouseWorld);
                const distance = diff.length();
                const radius = params.mouseRepelRadius * (mousePos.isDown ? 1.4 : 1);
                if (distance < radius && distance > 0.0001) {
                  const ratio = distance / radius;
                  const falloff = 1 - ratio * ratio * (3 - 2 * ratio);
                  const push = falloff * params.mouseRepelForce * (mousePos.isDown ? 1.7 : 1) * (1 + mouseSpeed * 3.2);
                  diff.normalize();
                  diff.z *= 0.12;
                  diff.normalize();
                  ball.velocity.addScaledVector(diff, push);
                }
              }

              ball.velocity.multiplyScalar(damping);
              ball.position.add(ball.velocity);
              const color = ball.isGlass ? currentPalette.glass : currentPalette[ball.role];
              ball.material.color.copy(color);
              ball.material.emissive.copy(color);
              ball.material.opacity = flyF > 0.001
                ? (1 - smoothstep(camera.position.z - 2.6, camera.position.z - 0.3, ball.position.z)) * (isMobile ? 0.72 : 1)
                : (isMobile ? 0.72 : 1);
              const targetScale = ball.radius * (1 - (1 - shapeScale) * shapeF);
              ball.visualScale += (targetScale - ball.visualScale) * 0.12;
              ball.sphere.scale.setScalar(ball.visualScale);
            });

            const collisionScale = 0.28 * (1 - 0.93 * shapeF) * (1 - flyF);
            for (let step = 0; step < (isMobile ? 2 : 4); step += 1) {
              for (let i = 0; i < balls.length; i += 1) {
                for (let j = i + 1; j < balls.length; j += 1) {
                  const first = balls[i];
                  const second = balls[j];
                  collideDiff.subVectors(second.position, first.position);
                  const distance = collideDiff.length();
                  const minimumDistance = first.visualScale + second.visualScale;
                  if (distance < minimumDistance && distance > 0.001) {
                    const overlap = minimumDistance - distance;
                    collideDiff.multiplyScalar(1 / distance);
                    const totalMass = first.mass + second.mass;
                    const firstRatio = second.mass / totalMass;
                    const secondRatio = first.mass / totalMass;
                    first.position.addScaledVector(collideDiff, -overlap * firstRatio * collisionScale);
                    second.position.addScaledVector(collideDiff, overlap * secondRatio * collisionScale);

                    relativeVelocity.subVectors(second.velocity, first.velocity);
                    const velocityAlongNormal = relativeVelocity.dot(collideDiff);
                    if (velocityAlongNormal < -0.0001) {
                      const impulse = -(1 + params.bounciness) * velocityAlongNormal
                        / (1 / first.mass + 1 / second.mass);
                      first.velocity.addScaledVector(collideDiff, -impulse / first.mass);
                      second.velocity.addScaledVector(collideDiff, impulse / second.mass);
                    }
                  }
                }
              }
            }

            const borderPad = 0.2;
            const xBound = viewportWidth / 2 - borderPad;
            const topY = viewportHeight / 2 - 0.05;
            const floorY = -viewportHeight / 2 + 0.05;
            const restitution = 0.3 + 0.35 * dropF;
            const contain = flyF < 0.5;
            const zContain = flyF < 0.02;

            balls.forEach((ball) => {
              const radius = ball.visualScale;
              if (contain) {
                if (ball.position.x < -xBound - radius) {
                  ball.position.x = -xBound - radius;
                  ball.velocity.x *= params.rebound;
                } else if (ball.position.x > xBound + radius) {
                  ball.position.x = xBound + radius;
                  ball.velocity.x *= params.rebound;
                }
                if (ball.position.y - radius < floorY) {
                  ball.position.y = floorY + radius;
                  if (ball.velocity.y < 0) ball.velocity.y = -ball.velocity.y * restitution;
                  if (dropF > 0.3) {
                    ball.velocity.x *= 0.86;
                    ball.velocity.z *= 0.86;
                  }
                }
                if (ball.position.y + radius > topY) {
                  ball.position.y = topY - radius;
                  if (ball.velocity.y > 0) ball.velocity.y *= params.rebound;
                }
              }
              if (zContain) {
                if (ball.position.z < -2) {
                  ball.position.z = -2;
                  ball.velocity.z *= params.rebound;
                } else if (ball.position.z > 2) {
                  ball.position.z = 2;
                  ball.velocity.z *= params.rebound;
                }
              }

              deltaPosition.copy(ball.position).sub(ball.meshGroup.position);
              if (deltaPosition.lengthSq() > 0.000001) {
                rotationAxis.set(deltaPosition.y, -deltaPosition.x, 0).normalize();
                const rotation = (deltaPosition.length() / ball.radius) * 0.95;
                ball.meshGroup.rotateOnWorldAxis(rotationAxis, rotation);
              }
              ball.meshGroup.position.copy(ball.position);
            });
          }
          }
          renderer.render(scene, camera);
          if (!readyReported) {
            readyReported = true;
            onReady();
          }
        } catch (error) {
          handleFailure(error);
        }
      };

      const handleFailure = (error) => {
        if (failed || disposed) return;
        failed = true;
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
        console.error('Sphere field rendering failed; using the static landing background.', error);
        setUnavailable(true);
        onReady();
      };
      const onContextLost = (event) => {
        event.preventDefault();
        handleFailure(new Error('WebGL context was lost.'));
      };
      const onVisibilityChange = () => {
        documentVisible = !document.hidden;
        if (!documentVisible || !sceneVisible) {
          window.cancelAnimationFrame(animationFrameId);
          animationFrameId = 0;
        } else if (!reducedMotion && !failed && !animationFrameId) {
          lastFrameTimestamp = performance.now();
          animationFrameId = window.requestAnimationFrame(renderFrame);
        } else if (reducedMotion && !failed) {
          renderer.render(scene, camera);
        }
      };
      const onSceneIntersection = ([entry]) => {
        sceneVisible = entry.isIntersecting && entry.intersectionRatio >= 0.05;
        if (!sceneVisible) {
          window.cancelAnimationFrame(animationFrameId);
          animationFrameId = 0;
        } else if (documentVisible && !reducedMotion && !failed && !animationFrameId) {
          lastFrameTimestamp = performance.now();
          animationFrameId = window.requestAnimationFrame(renderFrame);
        }
      };
      const handleResize = () => {
        camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        updateFrustumBounds();
        assignPinTargets();
        if (reducedMotion) {
          renderer.render(scene, camera);
          readyReported = true;
          onReady();
        }
      };

      if (reducedMotion) renderer.render(scene, camera);

      canvas.addEventListener('webglcontextlost', onContextLost);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('blur', onPointerUp);
      document.addEventListener('visibilitychange', onVisibilityChange);
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(document.documentElement);
      sceneObserver = new IntersectionObserver(onSceneIntersection, { threshold: [0, 0.05] });
      sceneObserver.observe(document.querySelector('.landing-main') || canvas.parentElement);
      window.addEventListener('resize', handleResize);

      if (!reducedMotion && documentVisible) {
        animationFrameId = window.requestAnimationFrame(renderFrame);
      }

      return () => {
        disposed = true;
        window.cancelAnimationFrame(animationFrameId);
        resizeObserver?.disconnect();
        sceneObserver?.disconnect();
        canvas.removeEventListener('webglcontextlost', onContextLost);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('blur', onPointerUp);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        window.removeEventListener('resize', handleResize);
        balls.forEach((ball) => {
          scene.remove(ball.meshGroup);
          ball.material.dispose();
        });
        sphereGeometry.dispose();
        renderer.dispose();
      };
    } catch (error) {
      console.error('Sphere field could not initialize; using the static landing background.', error);
      canvas.style.display = 'none';
      renderer?.dispose();
      onReady();
      return undefined;
    }
  }, [control, onReady]);

  return (
    <div className={`sphere-field${unavailable ? ' sphere-field-unavailable' : ''}`} aria-hidden="true">
      <canvas className="sphere-field-canvas" />
    </div>
  );
}
