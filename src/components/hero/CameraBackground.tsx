'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

interface CameraBackgroundProps {
  enable3D?: boolean;
}

export function CameraBackground({ enable3D = true }: CameraBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pathname = usePathname();

  // Re-trigger reveal observers & reset stale scroll locks on route transitions
  useEffect(() => {
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fadeElements = document.querySelectorAll('.fade-up, .fade-in');

    if (prefersReducedMotion || !window.IntersectionObserver) {
      fadeElements.forEach((el) => el.classList.add('visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { root: null, rootMargin: '0px 0px -4% 0px', threshold: 0.08 }
    );

    fadeElements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        el.classList.add('visible');
      } else {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    const isMobile =
      isCoarsePointer ||
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
      window.innerWidth <= 768;
    const cores = navigator.hardwareConcurrency || 4;
    const deviceTier: 'low' | 'mid' | 'high' = prefersReducedMotion
      ? 'low'
      : isMobile
        ? cores >= 6 && window.devicePixelRatio >= 2
          ? 'high'
          : 'low'
        : cores <= 4
          ? 'low'
          : cores <= 8
            ? 'mid'
            : 'high';

    // 1. Hero visual badge mousemove parallax (desktop pointer only)
    const heroVisual = document.querySelector('.hero-visual') as HTMLElement | null;
    const parallaxElements = document.querySelectorAll('.parallax');
    const badgeBaseTransform = new WeakMap<HTMLElement, string>();

    const onMouseMove = (e: MouseEvent) => {
      const moveX = e.clientX - window.innerWidth / 2;
      const moveY = e.clientY - window.innerHeight / 2;
      parallaxElements.forEach((el) => {
        const htmlEl = el as HTMLElement;
        const speed = parseFloat(htmlEl.getAttribute('data-speed') || '0.05');
        if (!badgeBaseTransform.has(htmlEl)) {
          const transform = window.getComputedStyle(htmlEl).getPropertyValue('transform');
          badgeBaseTransform.set(htmlEl, transform !== 'none' ? transform : '');
        }
        const initialTransform = badgeBaseTransform.get(htmlEl) || '';
        htmlEl.style.transform = `${initialTransform} translate(${moveX * speed}px, ${moveY * speed}px)`;
      });
    };
    const onMouseLeave = () => {
      parallaxElements.forEach((el) => {
        const htmlEl = el as HTMLElement;
        htmlEl.style.transform = badgeBaseTransform.get(htmlEl) || '';
      });
    };

    if (heroVisual && parallaxElements.length > 0 && !prefersReducedMotion && !isCoarsePointer) {
      heroVisual.addEventListener('mousemove', onMouseMove);
      heroVisual.addEventListener('mouseleave', onMouseLeave);
    }

    // 2. Unified scrolling controller (native touch inertia on mobile/tablets, Lenis on desktop mouse/trackpad)
    let lenisInstance: {
      raf: (t: number) => void;
      resize: () => void;
      scrollTo: (target: string | number | HTMLElement, options?: { offset?: number; immediate?: boolean }) => void;
      stop: () => void;
      start: () => void;
      destroy: () => void;
    } | null = null;
    let currentScrollY = window.scrollY || window.pageYOffset || 0;
    let rafId: number | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let destroyed = false;

    const stripBaseTransform = new WeakMap<HTMLElement, string>();
    const updateFilmStrips = (scrollY: number) => {
      const filmStrips = document.querySelectorAll('.parallax-strip');
      filmStrips.forEach((strip) => {
        const htmlStrip = strip as HTMLElement;
        const speed = parseFloat(htmlStrip.getAttribute('data-speed') || '0');
        if (!stripBaseTransform.has(htmlStrip)) {
          const transform = window.getComputedStyle(htmlStrip).getPropertyValue('transform');
          stripBaseTransform.set(htmlStrip, transform !== 'none' ? transform : '');
        }
        const initialTransform = stripBaseTransform.get(htmlStrip) || '';
        htmlStrip.style.transform = `${initialTransform} translateY(${scrollY * speed}px)`;
      });
    };

    const onFullscreenChange = () => {
      if (!lenisInstance) return;
      if (document.fullscreenElement) {
        lenisInstance.stop();
      } else {
        lenisInstance.start();
        lenisInstance.resize();
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);

    if (!prefersReducedMotion && !isCoarsePointer) {
      import('lenis')
        .then(({ default: Lenis }) => {
          if (destroyed) return;
          const lenis = new Lenis({
            duration: 1.05,
            easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true,
            syncTouch: false,
            wheelMultiplier: 1,
          });
          lenisInstance = lenis;

          lenis.on('scroll', (e: { animatedScroll: number }) => {
            currentScrollY = e.animatedScroll;
            updateFilmStrips(currentScrollY);
          });

          if (typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver(() => lenis.resize());
            resizeObserver.observe(document.body);
          }

          const raf = (time: number) => {
            if (destroyed) return;
            lenis.raf(time);
            rafId = requestAnimationFrame(raf);
          };
          rafId = requestAnimationFrame(raf);
        })
        .catch(() => {});
    }

    const onNativeScroll = () => {
      currentScrollY = window.scrollY || window.pageYOffset || 0;
      if (!lenisInstance) {
        updateFilmStrips(currentScrollY);
      }
    };
    window.addEventListener('scroll', onNativeScroll, { passive: true });

    const onAnchorClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement | null)?.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#') return;
      const target = document.querySelector<HTMLElement>(hash);
      if (!target) return;
      e.preventDefault();
      if (lenisInstance) {
        lenisInstance.scrollTo(target, { offset: -96 });
      } else {
        target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
      if (window.location.hash !== hash) {
        window.history.pushState(null, '', hash);
      }
    };
    document.addEventListener('click', onAnchorClick);

    // 4. Three.js Cinema Camera (Detailed PBR materials, procedural maps, preserved silhouette & motion)
    let threeCleanup: (() => void) | null = null;
    const canvas = canvasRef.current;

    if (enable3D && canvas && !prefersReducedMotion) {
      const startThree = () => import('three')
        .then((THREE) => {
          if (destroyed) return;

          const scene = new THREE.Scene();
          const renderer = new THREE.WebGLRenderer({
            canvas,
            alpha: true,
            antialias: deviceTier !== 'low',
            powerPreference: 'high-performance',
          });
          renderer.setSize(window.innerWidth, window.innerHeight);
          const pixelRatio =
            deviceTier === 'high'
              ? Math.min(window.devicePixelRatio, 2)
              : deviceTier === 'mid'
                ? Math.min(window.devicePixelRatio, 1.5)
                : 1;
          renderer.setPixelRatio(pixelRatio);
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = 1.05;
          renderer.outputColorSpace = THREE.SRGBColorSpace;

          const camera3D = new THREE.PerspectiveCamera(
            45,
            window.innerWidth / window.innerHeight,
            0.1,
            100
          );
          camera3D.position.z = 14;

          const cameraModelGroup = new THREE.Group();
          scene.add(cameraModelGroup);

          // -- Lighting (Balanced studio key + warm rim + soft front fill) --
          const ambientLight = new THREE.AmbientLight(0xffffff, 0.28 * Math.PI);
          scene.add(ambientLight);

          const keyLight = new THREE.DirectionalLight(0xfffaf2, 2.1 * Math.PI);
          keyLight.position.set(5, 10, 6);
          scene.add(keyLight);

          const fillLight = new THREE.DirectionalLight(0xdce8ff, 0.75 * Math.PI);
          fillLight.position.set(-6, 2, 8);
          scene.add(fillLight);

          const rimLight = new THREE.SpotLight(0xffd7a8, 8.0 * Math.PI, 0, Math.PI / 4, 0.55, 0);
          rimLight.position.set(-10, 5, -10);
          rimLight.lookAt(0, 0, 0);
          scene.add(rimLight);

          // -- Procedural Studio HDRI Environment Map (PMREMGenerator) --
          const pmremGenerator = new THREE.PMREMGenerator(renderer);
          pmremGenerator.compileEquirectangularShader();
          const envScene = new THREE.Scene();
          envScene.background = new THREE.Color(0x141518);

          const softboxTop = new THREE.Mesh(
            new THREE.PlaneGeometry(16, 16),
            new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
          );
          softboxTop.position.set(0, 10, 0);
          softboxTop.rotation.x = Math.PI / 2;
          envScene.add(softboxTop);

          const softboxFrontRight = new THREE.Mesh(
            new THREE.PlaneGeometry(12, 12),
            new THREE.MeshBasicMaterial({ color: 0xffeedd, side: THREE.DoubleSide })
          );
          softboxFrontRight.position.set(10, 5, 10);
          softboxFrontRight.lookAt(0, 0, 0);
          envScene.add(softboxFrontRight);

          const softboxWarmLens = new THREE.Mesh(
            new THREE.PlaneGeometry(8, 8),
            new THREE.MeshBasicMaterial({ color: 0xffb366, side: THREE.DoubleSide })
          );
          softboxWarmLens.position.set(-8, 3, 12);
          softboxWarmLens.lookAt(0, 0, 0);
          envScene.add(softboxWarmLens);

          const softboxBackLeft = new THREE.Mesh(
            new THREE.PlaneGeometry(12, 12),
            new THREE.MeshBasicMaterial({ color: 0xddeeff, side: THREE.DoubleSide })
          );
          softboxBackLeft.position.set(-10, -5, -10);
          softboxBackLeft.lookAt(0, 0, 0);
          envScene.add(softboxBackLeft);

          const pmremRT = pmremGenerator.fromScene(envScene, 0.04);
          scene.environment = pmremRT.texture;
          pmremGenerator.dispose();

          // -- Procedural PBR Texture Maps (Tiered resolution for performance) --
          const texSize = deviceTier === 'low' || isMobile ? 256 : 512;

          const createAnodizedGrainTexture = (size: number) => {
            const c = document.createElement('canvas');
            c.width = size;
            c.height = size;
            const ctx = c.getContext('2d')!;
            const imgData = ctx.createImageData(size, size);
            for (let i = 0; i < imgData.data.length; i += 4) {
              const v = 110 + Math.floor(Math.random() * 45);
              imgData.data[i] = v;
              imgData.data[i + 1] = v;
              imgData.data[i + 2] = v;
              imgData.data[i + 3] = 255;
            }
            ctx.putImageData(imgData, 0, 0);
            const tex = new THREE.CanvasTexture(c);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(3, 3);
            return tex;
          };

          const createRubberKnurlTexture = (size: number) => {
            const c = document.createElement('canvas');
            c.width = size;
            c.height = size;
            const ctx = c.getContext('2d')!;
            ctx.fillStyle = '#333';
            ctx.fillRect(0, 0, size, size);
            const step = Math.max(4, Math.floor(size / 48));
            ctx.fillStyle = '#ddd';
            for (let y = 0; y < size; y += step) {
              for (let x = 0; x < size; x += step) {
                const offset = (y / step) % 2 === 0 ? 0 : step / 2;
                ctx.beginPath();
                ctx.arc((x + offset) % size, y, step * 0.28, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            const tex = new THREE.CanvasTexture(c);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(2, 2);
            return tex;
          };

          const createBrushedMetalTexture = (size: number) => {
            const c = document.createElement('canvas');
            c.width = size;
            c.height = size;
            const ctx = c.getContext('2d')!;
            ctx.fillStyle = '#787878';
            ctx.fillRect(0, 0, size, size);
            for (let i = 0; i < 1500; i++) {
              const g = 90 + Math.floor(Math.random() * 110);
              ctx.fillStyle = `rgba(${g}, ${g}, ${g}, 0.14)`;
              ctx.fillRect(0, Math.random() * size, size, Math.random() * 2 + 0.5);
            }
            const tex = new THREE.CanvasTexture(c);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            return tex;
          };

          const createLensMarkingsTexture = () => {
            const c = document.createElement('canvas');
            c.width = 1024;
            c.height = 256;
            const ctx = c.getContext('2d')!;
            ctx.fillStyle = '#18191c';
            ctx.fillRect(0, 0, 1024, 256);

            // Subtle anodized bands
            ctx.fillStyle = '#23252a';
            ctx.fillRect(0, 18, 1024, 6);
            ctx.fillRect(0, 230, 1024, 6);

            // Amber focal distance & T-stop markings
            ctx.fillStyle = '#e6a84c';
            ctx.font = 'bold 24px monospace';
            const marks = ['1.5ft', '2ft', '3ft', '5ft', '10ft', '∞', 'T1.4', 'T2', 'T2.8', 'T4', 'T5.6'];
            marks.forEach((label, idx) => {
              const x = 40 + idx * 88;
              ctx.fillRect(x, 60, 2, 22);
              ctx.fillText(label, x - 14, 118);
            });

            ctx.fillStyle = '#e5e7eb';
            ctx.font = 'bold 26px sans-serif';
            ctx.fillText('T1.4 FF  |  45mm  CINE ANAMORPHIC', 280, 192);

            const tex = new THREE.CanvasTexture(c);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.wrapS = THREE.RepeatWrapping;
            return tex;
          };

          const grainTex = createAnodizedGrainTexture(texSize);
          const rubberTex = createRubberKnurlTexture(texSize);
          const brushedTex = createBrushedMetalTexture(texSize);
          const lensMarkingsTex = createLensMarkingsTexture();

          // -- Physically-Based Cinema Camera Materials --
          const bodyAnodized = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color().setRGB(24 / 255, 25 / 255, 29 / 255, THREE.LinearSRGBColorSpace),
            metalness: 0.78,
            roughness: 0.44,
            roughnessMap: grainTex,
            bumpMap: grainTex,
            bumpScale: 0.012,
            clearcoat: 0.1,
            clearcoatRoughness: 0.55,
            envMapIntensity: 1.5,
          });

          const machinedMetal = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color().setRGB(36 / 255, 38 / 255, 42 / 255, THREE.LinearSRGBColorSpace),
            metalness: 0.92,
            roughness: 0.3,
            roughnessMap: brushedTex,
            bumpMap: brushedTex,
            bumpScale: 0.008,
            envMapIntensity: 1.8,
          });

          const chromeScrewMat = new THREE.MeshStandardMaterial({
            color: 0x9ca3af,
            metalness: 0.95,
            roughness: 0.22,
            envMapIntensity: 1.8,
          });

          const lensBarrelMat = new THREE.MeshPhysicalMaterial({
            map: lensMarkingsTex,
            roughnessMap: brushedTex,
            metalness: 0.72,
            roughness: 0.36,
            clearcoat: 0.12,
            clearcoatRoughness: 0.4,
            envMapIntensity: 1.6,
          });

          const gripRubber = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color().setRGB(12 / 255, 12 / 255, 14 / 255, THREE.LinearSRGBColorSpace),
            metalness: 0.05,
            roughness: 0.88,
            bumpMap: rubberTex,
            bumpScale: 0.035,
            roughnessMap: rubberTex,
          });

          const opticalGlass = new THREE.MeshPhysicalMaterial({
            color: 0x1a1410,
            metalness: 0.1,
            roughness: 0.02,
            transmission: deviceTier === 'low' || isMobile ? 0.0 : 0.88,
            transparent: true,
            opacity: deviceTier === 'low' || isMobile ? 0.78 : 1.0,
            ior: 1.52,
            reflectivity: 0.95,
            iridescence: 0.85,
            iridescenceIOR: 1.38,
            envMapIntensity: 2.3,
          });

          const amberOpticInner = new THREE.MeshPhysicalMaterial({
            color: 0xb45309,
            emissive: 0x78350f,
            emissiveIntensity: 0.45,
            metalness: 0.85,
            roughness: 0.15,
            envMapIntensity: 2.0,
          });

          const screenGlass = new THREE.MeshPhysicalMaterial({
            color: 0x0b0f17,
            metalness: 0.25,
            roughness: 0.06,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05,
            envMapIntensity: 2.0,
          });

          const recordAccent = new THREE.MeshPhysicalMaterial({
            color: 0xdc2626,
            metalness: 0.2,
            roughness: 0.22,
            clearcoat: 0.85,
          });

          // -- Camera Body & Mechanical Details (Preserved original silhouette & scale) --
          const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 1.6), bodyAnodized);
          cameraModelGroup.add(bodyMesh);

          // Chamfered front armor plate & side I/O recess
          const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(4.85, 2.85, 0.18), machinedMetal);
          frontPlate.position.set(0, 0, 0.8);
          cameraModelGroup.add(frontPlate);

          const sideIoPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.7, 1.05), machinedMetal);
          sideIoPlate.position.set(-2.62, -0.1, 0);
          cameraModelGroup.add(sideIoPlate);

          const usbPort = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.16), chromeScrewMat);
          usbPort.position.set(-2.64, -0.1, 0.18);
          cameraModelGroup.add(usbPort);

          // Rubberized Ergonomic Grip
          const gripMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(1.2, 1.2, 3.2, 32),
            gripRubber
          );
          gripMesh.position.set(2.0, 0, 0.4);
          cameraModelGroup.add(gripMesh);

          // Top Plate, Cold Shoe, EVF & Dials
          const topMesh = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.8, 1.8), machinedMetal);
          topMesh.position.y = 2.0;
          cameraModelGroup.add(topMesh);

          const vfMesh = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 1.6), bodyAnodized);
          vfMesh.position.set(0, 2.5, 0);
          cameraModelGroup.add(vfMesh);

          const vfGlassMesh = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.52, 0.1), screenGlass);
          vfGlassMesh.position.set(0, 2.5, 0.81);
          cameraModelGroup.add(vfGlassMesh);

          // Top status OLED / monitor screen
          const topScreen = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.75), screenGlass);
          topScreen.position.set(-1.55, 2.42, 0.15);
          cameraModelGroup.add(topScreen);

          const dial1Mesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.6, 0.6, 0.4, 32),
            machinedMetal
          );
          dial1Mesh.position.set(1.5, 2.5, 0);
          cameraModelGroup.add(dial1Mesh);

          const shutterMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.22, 0.22, 24),
            recordAccent
          );
          shutterMesh.position.set(2.2, 2.5, 0.4);
          cameraModelGroup.add(shutterMesh);

          // Corner Hex Screws (6-sided cylinders, shared geometry)
          const screwGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.08, 6).rotateX(Math.PI / 2);
          const screwPositions: [number, number, number][] = [
            [-2.25, 1.25, 0.9],
            [2.25, 1.25, 0.9],
            [-2.25, -1.25, 0.9],
            [2.25, -1.25, 0.9],
          ];
          screwPositions.forEach(([sx, sy, sz]) => {
            const screw = new THREE.Mesh(screwGeo, chromeScrewMat);
            screw.position.set(sx, sy, sz);
            cameraModelGroup.add(screw);
          });

          // -- Cinema Lens Group (Concentric rings, engraved markings, geared focus/iris rings, amber optical glass) --
          const lensGroup = new THREE.Group();
          lensGroup.position.set(0, 0, 0.86);

          const mountMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(1.85, 1.85, 0.38, 64).rotateX(Math.PI / 2),
            machinedMetal
          );
          mountMesh.position.z = 0.2;
          lensGroup.add(mountMesh);

          const chromeFlange = new THREE.Mesh(
            new THREE.CylinderGeometry(1.78, 1.78, 0.08, 64).rotateX(Math.PI / 2),
            chromeScrewMat
          );
          chromeFlange.position.z = 0.42;
          lensGroup.add(chromeFlange);

          const barrel1Mesh = new THREE.Mesh(
            new THREE.CylinderGeometry(1.72, 1.72, 1.05, 64).rotateX(Math.PI / 2),
            lensBarrelMat
          );
          barrel1Mesh.position.z = 0.95;
          lensGroup.add(barrel1Mesh);

          const ringMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(1.78, 1.78, 0.72, 64).rotateX(Math.PI / 2),
            bodyAnodized
          );
          ringMesh.position.z = 1.82;
          lensGroup.add(ringMesh);

          // Geared cinema focus teeth (skipped on low-tier mobile to reduce draw calls)
          if (deviceTier !== 'low') {
            const toothGeo = new THREE.BoxGeometry(0.05, 0.05, 0.7);
            for (let i = 0; i < 72; i++) {
              const tooth = new THREE.Mesh(toothGeo, machinedMetal);
              const angle = (i / 72) * Math.PI * 2;
              tooth.position.set(Math.cos(angle) * 1.79, Math.sin(angle) * 1.79, 1.82);
              tooth.rotation.z = angle;
              lensGroup.add(tooth);
            }
          }

          const barrel2Mesh = new THREE.Mesh(
            new THREE.CylinderGeometry(1.66, 1.66, 0.6, 64).rotateX(Math.PI / 2),
            machinedMetal
          );
          barrel2Mesh.position.z = 2.48;
          lensGroup.add(barrel2Mesh);

          // Front filter-thread bezel ring
          const frontBezel = new THREE.Mesh(
            new THREE.TorusGeometry(1.58, 0.08, 16, 64),
            bodyAnodized
          );
          frontBezel.position.z = 2.78;
          lensGroup.add(frontBezel);

          // Inner warm amber optical element + iris reflection
          const innerOpticRing = new THREE.Mesh(
            new THREE.TorusGeometry(1.05, 0.14, 16, 48),
            amberOpticInner
          );
          innerOpticRing.position.z = 1.85;
          lensGroup.add(innerOpticRing);

          const innerGlassMesh = new THREE.Mesh(
            new THREE.SphereGeometry(1.05, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.28),
            amberOpticInner
          );
          innerGlassMesh.position.z = 1.15;
          innerGlassMesh.rotation.x = Math.PI / 2;
          lensGroup.add(innerGlassMesh);

          // Outer curved multi-coated optical glass
          const glassMesh = new THREE.Mesh(
            new THREE.SphereGeometry(1.48, 36, 36, 0, Math.PI * 2, 0, Math.PI * 0.22),
            opticalGlass
          );
          glassMesh.position.z = 1.68;
          glassMesh.rotation.x = Math.PI / 2;
          lensGroup.add(glassMesh);

          cameraModelGroup.add(lensGroup);

          // -- Initial Position (Mirrored in RTL so camera stays behind portrait, not hero text) --
          const isRtl = document.documentElement.dir === 'rtl';
          const basePosX = isRtl ? -2 : 2;
          cameraModelGroup.rotation.y = isRtl ? 0.5 : -0.5;
          cameraModelGroup.rotation.x = 0.2;
          cameraModelGroup.position.x = basePosX;

          let cachedMaxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
          let needsRender = true;
          let threeFrameId: number | null = null;
          let lastFrameTime = performance.now();

          const scheduleRender = () => {
            needsRender = true;
            if (threeFrameId === null && !destroyed) {
              lastFrameTime = performance.now();
              threeFrameId = requestAnimationFrame(animate);
            }
          };

          const onResize = () => {
            camera3D.aspect = window.innerWidth / window.innerHeight;
            camera3D.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
            cachedMaxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
            scheduleRender();
          };
          window.addEventListener('resize', onResize);
          window.addEventListener('scroll', scheduleRender, { passive: true });
          document.addEventListener('visibilitychange', scheduleRender);

          const docResizeObserver =
            typeof ResizeObserver !== 'undefined'
              ? new ResizeObserver(() => {
                  cachedMaxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
                  scheduleRender();
                })
              : null;
          docResizeObserver?.observe(document.body);

          const dirObserver = new MutationObserver(() => scheduleRender());
          dirObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['dir'],
          });

          // -- Delta-time normalized, demand-driven render loop (sleeps cleanly when idle) --
          const minInterval = deviceTier === 'low' ? 1000 / 30 : 0;
          let lastRenderTimestamp = 0;

          const animate = (time: number) => {
            threeFrameId = null;
            if (destroyed || document.visibilityState !== 'visible') return;

            if (minInterval > 0 && time - lastRenderTimestamp < minInterval) {
              threeFrameId = requestAnimationFrame(animate);
              return;
            }
            lastRenderTimestamp = time;

            const dt = Math.min(0.05, Math.max(0.001, (time - lastFrameTime) / 1000));
            lastFrameTime = time;

            const scrollProgress = currentScrollY / cachedMaxScroll;
            const rtlNow = document.documentElement.dir === 'rtl';
            const dirSign = rtlNow ? -1 : 1;
            const targetRotY = (rtlNow ? 0.5 : -0.5) + scrollProgress * Math.PI * 2.5 * dirSign;
            const targetRotX = 0.2 + Math.sin(scrollProgress * Math.PI * 4) * 0.3;
            const targetPosX = (rtlNow ? -2 : 2) - Math.sin(scrollProgress * Math.PI * 2) * 4 * dirSign;
            const targetPosZ = Math.sin(scrollProgress * Math.PI) * 4;

            const lerpFactor = 1 - Math.exp(-8 * dt);
            const dRotY = targetRotY - cameraModelGroup.rotation.y;
            const dRotX = targetRotX - cameraModelGroup.rotation.x;
            const dPosX = targetPosX - cameraModelGroup.position.x;
            const dPosZ = targetPosZ - cameraModelGroup.position.z;

            cameraModelGroup.rotation.y += dRotY * lerpFactor;
            cameraModelGroup.rotation.x += dRotX * lerpFactor;
            cameraModelGroup.position.x += dPosX * lerpFactor;
            cameraModelGroup.position.z += dPosZ * lerpFactor;

            renderer.render(scene, camera3D);

            const stillMoving =
              Math.abs(dRotY) > 0.0005 ||
              Math.abs(dRotX) > 0.0005 ||
              Math.abs(dPosX) > 0.0005 ||
              Math.abs(dPosZ) > 0.0005;

            if (stillMoving || needsRender) {
              needsRender = false;
              threeFrameId = requestAnimationFrame(animate);
            }
          };
          scheduleRender();

          threeCleanup = () => {
            window.removeEventListener('resize', onResize);
            window.removeEventListener('scroll', scheduleRender);
            document.removeEventListener('visibilitychange', scheduleRender);
            docResizeObserver?.disconnect();
            dirObserver.disconnect();
            if (threeFrameId !== null) cancelAnimationFrame(threeFrameId);

            scene.traverse((obj) => {
              const mesh = obj as { geometry?: { dispose: () => void }; material?: { dispose: () => void } | Array<{ dispose: () => void }> };
              mesh.geometry?.dispose?.();
              if (Array.isArray(mesh.material)) {
                mesh.material.forEach((m) => m.dispose?.());
              } else {
                mesh.material?.dispose?.();
              }
            });

            pmremRT.dispose();
            grainTex.dispose();
            rubberTex.dispose();
            brushedTex.dispose();
            lensMarkingsTex.dispose();
            renderer.dispose();
          };
        })
        .catch(() => {});

      const ric = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
      if (ric) {
        ric(() => {
          if (!destroyed) void startThree();
        }, { timeout: 600 });
      } else {
        setTimeout(() => {
          if (!destroyed) void startThree();
        }, 60);
      }
    }

    return () => {
      destroyed = true;
      document.removeEventListener('click', onAnchorClick);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('scroll', onNativeScroll);
      resizeObserver?.disconnect();
      if (heroVisual) {
        heroVisual.removeEventListener('mousemove', onMouseMove);
        heroVisual.removeEventListener('mouseleave', onMouseLeave);
      }
      if (rafId !== null) cancelAnimationFrame(rafId);
      lenisInstance?.destroy();
      threeCleanup?.();
    };
  }, [enable3D]);

  if (!enable3D) return null;

  return <canvas id="bg-camera" ref={canvasRef} aria-hidden="true" />;
}
