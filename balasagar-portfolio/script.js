document.addEventListener('DOMContentLoaded', () => {

    // --- 0. DOM ELEMENTS ---
    const sections = document.querySelectorAll('section[id]');
    const navItems = document.querySelectorAll('.nav-item');
    const contactForm = document.querySelector('.contact-form');

    const trustedAssetOrigins = new Set([
        window.location.origin,
        'https://www.gstatic.com',
    ]);

    // Serve portfolio videos from the immutable raw GitHub URL for the commit that stores the actual binaries.
    const videoCdnBase = 'https://raw.githubusercontent.com/mohamedlama-ship-it/youne-websit-/0f07e88/balasagar-portfolio/';
    const resolveVideoSource = (assetUrl) => {
        if (!assetUrl) {
            return '';
        }

        if (/^(?:https?:)?\/\//i.test(assetUrl)) {
            return assetUrl;
        }

        const isLocalPreview = window.location.protocol === 'file:'
            || ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);

        if (isLocalPreview) {
            return assetUrl;
        }

        return `${videoCdnBase}${assetUrl.split('/').map(encodeURIComponent).join('/')}`;
    };

    const isTrustedAssetUrl = (assetUrl) => {
        try {
            return trustedAssetOrigins.has(new URL(assetUrl, window.location.href).origin);
        } catch {
            return false;
        }
    };

    const lazyVideos = document.querySelectorAll('video[data-src], video[data-src-mp4]');
    const activateVideo = (video) => {
        const mp4Source = resolveVideoSource(video.getAttribute('data-src-mp4') || video.getAttribute('data-src'));
        const alreadyHasSource = video.querySelector('source') || video.getAttribute('src');

        if (!alreadyHasSource && mp4Source) {
            video.innerHTML = '';
            const sourceElement = document.createElement('source');
            sourceElement.src = mp4Source;
            sourceElement.type = 'video/mp4';
            video.appendChild(sourceElement);
            video.load();
        }

        if (video.dataset.autoplay === 'true') {
            const playPromise = video.play();
            if (playPromise && typeof playPromise.catch === 'function') {
                playPromise.catch(() => {});
            }
        }
    };

    const isWorkPage = Boolean(document.querySelector('.reels.full-page.work-reels'));

    if (isWorkPage) {
        lazyVideos.forEach(activateVideo);
    } else if (window.IntersectionObserver && lazyVideos.length > 0) {
        const videoObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                const video = entry.target;
                if (entry.isIntersecting) {
                    activateVideo(video);
                } else if (!video.paused) {
                    video.pause();
                }
            });
        }, { rootMargin: '200px 0px', threshold: 0.15 });

        lazyVideos.forEach((video) => videoObserver.observe(video));
    } else {
        lazyVideos.forEach(activateVideo);
    }

    // --- 1. LENIS SMOOTH SCROLLING ---
    let lenisScrollY = window.scrollY || window.pageYOffset || 0;
    let lenis = null;

    if (window.Lenis) {
        lenis = new window.Lenis({
            duration: 1.2,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            direction: 'vertical',
            gestureDirection: 'vertical',
            smooth: true,
            mouseMultiplier: 1,
            smoothTouch: false,
            touchMultiplier: 2,
            infinite: false,
        });

        lenis.on('scroll', (e) => {
            lenisScrollY = e.animatedScroll;
            // Navigation active state logic mapped to Lenis
            let current = '';
            sections.forEach(section => {
                const sectionTop = section.offsetTop;
                if (lenisScrollY >= (sectionTop - 200)) {
                    current = section.getAttribute('id');
                }
            });
            navItems.forEach(item => {
                const href = item.getAttribute('href');
                if (href && href.startsWith('#')) {
                    item.classList.remove('active');
                    if (href === `#${current}`) {
                        item.classList.add('active');
                    }
                }
            });
        });

        function rafLenis(time) {
            lenis.raf(time);
            requestAnimationFrame(rafLenis);
        }
        requestAnimationFrame(rafLenis);
    } else {
        window.addEventListener('scroll', () => {
            lenisScrollY = window.scrollY || window.pageYOffset || 0;
        }, { passive: true });
    }

    // --- 2. DEVICE TIER DETECTION ---
    const getDeviceTier = () => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'low';
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;
        const cores = navigator.hardwareConcurrency || 4;
        
        if (isMobile) {
            // For mobile, we only use 'high' if it's a very capable device
            if (cores >= 6 && window.devicePixelRatio >= 2) return 'high';
            return 'low';
        }
        
        if (cores <= 4) return 'low';
        if (cores <= 8) return 'mid';
        return 'high';
    };
    const deviceTier = getDeviceTier();
    const isMobileBreakpoint = window.innerWidth <= 768;

    // --- 2.5 THEME TOGGLE ---
    const themeToggleBtn = document.getElementById('theme-toggle');
    const moonIcon = themeToggleBtn?.querySelector('.moon-icon');
    const sunIcon = themeToggleBtn?.querySelector('.sun-icon');
    
    // Check for saved theme
    const savedTheme = localStorage.getItem('theme');
    
    if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        if (moonIcon) moonIcon.style.display = 'none';
        if (sunIcon) sunIcon.style.display = 'block';
    }

    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            if (currentTheme === 'dark') {
                document.documentElement.removeAttribute('data-theme');
                localStorage.setItem('theme', 'light');
                if (moonIcon) moonIcon.style.display = 'block';
                if (sunIcon) sunIcon.style.display = 'none';
            } else {
                document.documentElement.setAttribute('data-theme', 'dark');
                localStorage.setItem('theme', 'dark');
                if (moonIcon) moonIcon.style.display = 'none';
                if (sunIcon) sunIcon.style.display = 'block';
            }
        });
    }

    // --- 3. EXISTING DOM LOGIC ---
    // Intersection Observer for Fades
    const fadeElements = document.querySelectorAll('.fade-up, .fade-in');
    if (window.IntersectionObserver) {
        const observerOptions = { root: null, rootMargin: '0px', threshold: 0.15 };
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                }
            });
        }, observerOptions);
        fadeElements.forEach(el => observer.observe(el));
    } else {
        fadeElements.forEach(el => el.classList.add('visible'));
    }

    // Parallax Effect for Floating Badges on Mouse Move
    const heroVisual = document.querySelector('.hero-visual');
    const parallaxElements = document.querySelectorAll('.parallax');
    if (heroVisual && parallaxElements.length > 0) {
        heroVisual.addEventListener('mousemove', (e) => {
            const { clientX, clientY } = e;
            const centerX = window.innerWidth / 2;
            const centerY = window.innerHeight / 2;
            const moveX = clientX - centerX;
            const moveY = clientY - centerY;

            parallaxElements.forEach(el => {
                const speed = parseFloat(el.getAttribute('data-speed')) || 0.05;
                if(!el.hasAttribute('data-initial-transform')) {
                    const style = window.getComputedStyle(el);
                    const transform = style.getPropertyValue('transform');
                    el.setAttribute('data-initial-transform', transform !== 'none' ? transform : '');
                }
                const initialTransform = el.getAttribute('data-initial-transform');
                el.style.transform = `${initialTransform} translate(${moveX * speed}px, ${moveY * speed}px)`;
            });
        });
        heroVisual.addEventListener('mouseleave', () => {
            parallaxElements.forEach(el => {
                const initialTransform = el.getAttribute('data-initial-transform');
                el.style.transform = initialTransform || 'translate(0,0)';
            });
        });
    }


    // --- 4. THREE.JS HIGH-FIDELITY SETUP ---
    const canvas = document.getElementById('bg-camera');
    const mobileSequenceCanvas = document.getElementById('mobile-camera-sequence');
    
    // Check if we should use image sequence fallback
    // We force image sequence if bake is requested or if it's a low-tier mobile device
    const forceBake = new URLSearchParams(window.location.search).get('bake') === 'true';
    const useImageSequence = (isMobileBreakpoint && deviceTier === 'low') && !forceBake;

    let isRenderActive = true;
    let isCameraVisible = true;
    let syncCameraLoops = () => {};

    const updateRenderActivity = () => {
        isRenderActive = document.visibilityState === 'visible';
        syncCameraLoops();
    };

    document.addEventListener('visibilitychange', updateRenderActivity);

    if (window.IntersectionObserver) {
        const cameraVisibilityTarget = canvas || mobileSequenceCanvas;
        if (cameraVisibilityTarget) {
            const cameraObserver = new IntersectionObserver((entries) => {
                isCameraVisible = entries.some((entry) => entry.isIntersecting);
                syncCameraLoops();
            }, { threshold: 0.05 });

            cameraObserver.observe(cameraVisibilityTarget);
        }
    }

    if (useImageSequence && mobileSequenceCanvas) {
        // --- 4A. IMAGE SEQUENCE FALLBACK ---
        const ctx = mobileSequenceCanvas.getContext('2d');
        const frameCount = 60;
        const frames = [];
        let framesLoaded = 0;
        let sequenceFrameId = null;
        let stripFrameId = null;
        
        const resizeSequence = () => {
            const size = Math.min(window.innerWidth, window.innerHeight);
            mobileSequenceCanvas.width = size;
            mobileSequenceCanvas.height = size;
        };
        resizeSequence();
        window.addEventListener('resize', resizeSequence);

        for (let i = 0; i < frameCount; i++) {
            const img = new Image();
            img.src = `assets/camera-frames/frame_${i.toString().padStart(2, '0')}.webp`;
            img.onload = () => {
                framesLoaded++;
                if (framesLoaded === 1) { // Draw first available frame immediately
                    ctx.clearRect(0, 0, mobileSequenceCanvas.width, mobileSequenceCanvas.height);
                    ctx.drawImage(img, 0, 0, mobileSequenceCanvas.width, mobileSequenceCanvas.height);
                }
            };
            frames.push(img);
        }

        const updateSequence = () => {
            sequenceFrameId = null;
            if (!isRenderActive || !isCameraVisible) return;

            const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
            const scrollProgress = lenisScrollY / maxScroll;
            let frameIndex = Math.floor(scrollProgress * (frameCount - 1));
            frameIndex = Math.max(0, Math.min(frameCount - 1, frameIndex));
            
            if (frames[frameIndex] && frames[frameIndex].complete && frames[frameIndex].naturalWidth !== 0) {
                ctx.clearRect(0, 0, mobileSequenceCanvas.width, mobileSequenceCanvas.height);
                ctx.drawImage(frames[frameIndex], 0, 0, mobileSequenceCanvas.width, mobileSequenceCanvas.height);
            }

            sequenceFrameId = requestAnimationFrame(updateSequence);
        };

        if (canvas) canvas.style.display = 'none';

        // Animate film strips manually since Three.js render loop is skipped
        const filmStrips = document.querySelectorAll('.parallax-strip');
        const animateStrips = () => {
            stripFrameId = null;
            if (!isRenderActive || !isCameraVisible) return;

            const scrollY = lenisScrollY;
            filmStrips.forEach(strip => {
                const speed = parseFloat(strip.getAttribute('data-speed')) || 0;
                const yOffset = scrollY * speed;
                if(!strip.hasAttribute('data-initial-transform')) {
                    const style = window.getComputedStyle(strip);
                    const transform = style.getPropertyValue('transform');
                    strip.setAttribute('data-initial-transform', transform !== 'none' ? transform : '');
                }
                const initialTransform = strip.getAttribute('data-initial-transform');
                strip.style.transform = `${initialTransform} translateY(${yOffset}px)`;
            });

            stripFrameId = requestAnimationFrame(animateStrips);
        };

        syncCameraLoops = () => {
            if (!isRenderActive || !isCameraVisible) return;
            if (sequenceFrameId === null) sequenceFrameId = requestAnimationFrame(updateSequence);
            if (stripFrameId === null) stripFrameId = requestAnimationFrame(animateStrips);
        };
        syncCameraLoops();

    } else if (canvas && window.THREE) {
        // --- 4B. THREE.JS LIVE RENDER ---
        if (mobileSequenceCanvas) mobileSequenceCanvas.style.display = 'none';

        const scene = new THREE.Scene();
        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: deviceTier !== 'low' });
        renderer.setSize(window.innerWidth, window.innerHeight);
        const pixelRatio = deviceTier === 'high' ? window.devicePixelRatio : (deviceTier === 'mid' ? Math.min(window.devicePixelRatio, 1.5) : 1);
        renderer.setPixelRatio(pixelRatio);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.0;
        renderer.outputEncoding = THREE.sRGBEncoding;

        const camera3D = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
        camera3D.position.z = 14;

        const cameraModelGroup = new THREE.Group();
        scene.add(cameraModelGroup);

        // -- Lighting --
        // Dramatic Studio Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
        scene.add(ambientLight);

        const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
        keyLight.position.set(5, 10, 5);
        scene.add(keyLight);

        const rimLight = new THREE.SpotLight(0xffffff, 8.0);
        rimLight.position.set(-10, 5, -10);
        rimLight.lookAt(0, 0, 0);
        rimLight.angle = Math.PI / 4;
        rimLight.penumbra = 0.5;
        scene.add(rimLight);
        
        // Procedural HDRI for reflections
        const pmremGenerator = new THREE.PMREMGenerator(renderer);
        pmremGenerator.compileEquirectangularShader();
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x020202);
        const envLight1 = new THREE.PointLight(0xffffff, 100, 0);
        envLight1.position.set(0, 10, 0);
        envScene.add(envLight1);
        const envLight2 = new THREE.PointLight(0xffeedd, 80, 0);
        envLight2.position.set(10, 5, 10);
        envScene.add(envLight2);
        const envLight3 = new THREE.PointLight(0xddeeff, 80, 0);
        envLight3.position.set(-10, -5, -10);
        envScene.add(envLight3);
        const proceduralEnvMap = pmremGenerator.fromScene(envScene).texture;
        scene.environment = proceduralEnvMap;

        // Try Loading External Assets (GLB and HDR)
        if (window.THREE.RGBELoader) {
            const studioHdrUrl = 'assets/studio.hdr';
            if (isTrustedAssetUrl(studioHdrUrl)) {
                new window.THREE.RGBELoader().setPath('assets/').load(studioHdrUrl, (texture) => {
                    texture.mapping = THREE.EquirectangularReflectionMapping;
                    scene.environment = texture;
                }, undefined, () => {
                    scene.environment = proceduralEnvMap;
                });
            }
        }

        // --- Procedural Texture Generators ---
        const createNoiseTexture = (size = 512, density = 0.5) => {
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            const imgData = ctx.createImageData(size, size);
            for (let i = 0; i < imgData.data.length; i += 4) {
                const val = Math.random() > density ? 255 : 0;
                imgData.data[i] = val;
                imgData.data[i+1] = val;
                imgData.data[i+2] = val;
                imgData.data[i+3] = 255; // Alpha
            }
            ctx.putImageData(imgData, 0, 0);
            const tex = new THREE.CanvasTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            return tex;
        };

        const createBrushedMetalTexture = (size = 1024) => {
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#888';
            ctx.fillRect(0, 0, size, size);
            for (let i = 0; i < 2000; i++) {
                ctx.fillStyle = `rgba(${Math.random()*255}, ${Math.random()*255}, ${Math.random()*255}, 0.05)`;
                ctx.fillRect(0, Math.random() * size, size, Math.random() * 2 + 1);
            }
            const tex = new THREE.CanvasTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            return tex;
        };

        const bumpTex = createNoiseTexture(512, 0.4);
        const brushedTex = createBrushedMetalTexture(1024);

        // Procedural Fallback Camera Construction (Black Spec)
        const buildProceduralCamera = () => {
            // High-Fidelity PBR Materials (All Black with Textures)
            const bodyBlack = new THREE.MeshPhysicalMaterial({ 
                color: 0x080808, 
                metalness: 0.85, 
                roughness: 0.4, 
                roughnessMap: brushedTex,
                clearcoat: 0.1, 
                clearcoatRoughness: 0.4 
            });
            
            const darkMetal = new THREE.MeshPhysicalMaterial({ 
                color: 0x050505, 
                metalness: 0.9, 
                roughness: 0.5 
            });
            
            const gripMaterial = new THREE.MeshPhysicalMaterial({ 
                color: 0x020202, 
                metalness: 0.1, 
                roughness: 0.85, 
                bumpMap: bumpTex,
                bumpScale: 0.02
            });
            
            const glass = new THREE.MeshPhysicalMaterial({ 
                color: 0x000000, 
                metalness: 0.9, 
                roughness: 0.02, 
                transmission: deviceTier === 'high' ? 0.9 : 0.0, 
                transparent: true, 
                ior: 1.5, 
                envMapIntensity: 2.0 
            });
            const lensGlow = new THREE.MeshBasicMaterial({ color: 0x00ffaa, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending });
            
            // Single subtle accent
            const accent = new THREE.MeshPhysicalMaterial({ color: 0xaa2211, metalness: 0.2, roughness: 0.2, clearcoat: 0.8 });

            // Body
            const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 1.6), bodyBlack);
            cameraModelGroup.add(bodyMesh);

            const gripMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 3.2, 32), gripMaterial);
            gripMesh.position.set(2.0, 0, 0.4);
            cameraModelGroup.add(gripMesh);

            const topMesh = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.8, 1.8), darkMetal);
            topMesh.position.y = 2.0;
            cameraModelGroup.add(topMesh);

            const vfMesh = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 1.6), darkMetal);
            vfMesh.position.set(0, 2.5, 0);
            cameraModelGroup.add(vfMesh);
            
            const vfGlassMesh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.1), glass);
            vfGlassMesh.position.set(0, 2.5, 0.81);
            cameraModelGroup.add(vfGlassMesh);

            const dial1Mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.4, 32), darkMetal);
            dial1Mesh.position.set(1.5, 2.5, 0);
            cameraModelGroup.add(dial1Mesh);

            const shutterMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 32), accent);
            shutterMesh.position.set(2.2, 2.5, 0.4);
            cameraModelGroup.add(shutterMesh);

            // Lens Group
            const lensGroup = new THREE.Group();
            lensGroup.position.set(0, 0, 0.8);
            
            const mountMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.4, 64).rotateX(Math.PI / 2), darkMetal);
            mountMesh.position.z = 0.2;
            lensGroup.add(mountMesh);

            const barrel1Mesh = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 1.0, 64).rotateX(Math.PI / 2), bodyBlack);
            barrel1Mesh.position.z = 0.9;
            lensGroup.add(barrel1Mesh);

            const ringMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.8, 64).rotateX(Math.PI / 2), bodyBlack);
            ringMesh.position.z = 1.8;
            lensGroup.add(ringMesh);
            
            // Knurled grip texture via geometry for high/mid
            if(deviceTier !== 'low') {
                for (let i = 0; i < 90; i++) {
                    const ribMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 4).rotateX(Math.PI / 2), darkMetal);
                    const angle = (i / 90) * Math.PI * 2;
                    ribMesh.position.set(Math.cos(angle) * 1.75, Math.sin(angle) * 1.75, 1.8);
                    lensGroup.add(ribMesh);
                }
            }

            const barrel2Mesh = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.6, 64).rotateX(Math.PI / 2), bodyBlack);
            barrel2Mesh.position.z = 2.5;
            lensGroup.add(barrel2Mesh);

            const glassMesh = new THREE.Mesh(new THREE.SphereGeometry(1.4, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.2), glass);
            glassMesh.position.z = 1.6; 
            glassMesh.rotation.x = Math.PI / 2;
            lensGroup.add(glassMesh);

            const glowMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.1, 32).rotateX(Math.PI / 2), lensGlow);
            glowMesh.position.z = 2.0;
            lensGroup.add(glowMesh);
            
            const innerGlassMesh = new THREE.Mesh(new THREE.SphereGeometry(1.0, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.3), glass);
            innerGlassMesh.position.z = 1.0;
            innerGlassMesh.rotation.x = Math.PI / 2;
            lensGroup.add(innerGlassMesh);

            cameraModelGroup.add(lensGroup);
        };

        if (window.THREE.GLTFLoader) {
            const loader = new window.THREE.GLTFLoader();
            if(window.THREE.DRACOLoader) {
                const dracoLoader = new window.THREE.DRACOLoader();
                const dracoDecoderPath = 'https://www.gstatic.com/draco/versioned/decoders/1.5.6/';
                if (isTrustedAssetUrl(dracoDecoderPath)) {
                    dracoLoader.setDecoderPath(dracoDecoderPath);
                    loader.setDRACOLoader(dracoLoader);
                }
            }
            const cameraModelUrl = 'assets/camera.glb';
            if (isTrustedAssetUrl(cameraModelUrl)) {
                loader.load(cameraModelUrl, (gltf) => {
                    cameraModelGroup.add(gltf.scene);
                    // The GLTF model is assumed to contain the high fidelity black camera
                }, undefined, () => {
                    buildProceduralCamera();
                });
            } else {
                buildProceduralCamera();
            }
        } else {
            buildProceduralCamera();
        }

        // Initial Position
        cameraModelGroup.rotation.y = -0.5;
        cameraModelGroup.rotation.x = 0.2;
        cameraModelGroup.position.x = 2;

        window.addEventListener('resize', () => {
            camera3D.aspect = window.innerWidth / window.innerHeight;
            camera3D.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });

        // --- 5. SCROLL ANIMATION LOGIC (Tied to Lenis) ---
        let targetRotY = -0.5;
        let targetRotX = 0.2;
        let targetPosX = 2;
        let targetPosZ = 0;
        
        const filmStrips = document.querySelectorAll('.parallax-strip');
        
        // Throttling for low-end devices
        let lastTime = 0;
        const fpsInterval = deviceTier === 'low' ? 1000 / 30 : 1000 / 60; // 30fps cap for low, 60fps cap for high/mid
        let renderFrameId = null;

        function animate(time) {
            renderFrameId = null;
            if (!isRenderActive || !isCameraVisible) return;

            renderFrameId = requestAnimationFrame(animate);

            const elapsed = time - lastTime;
            if (elapsed < fpsInterval) return;
            lastTime = time - (elapsed % fpsInterval);

            // Use Lenis scroll value
            const scrollY = lenisScrollY;
            const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
            const scrollProgress = scrollY / maxScroll;

            // Update 3D Camera Model Targets
            targetRotY = -0.5 + scrollProgress * Math.PI * 2.5;
            targetRotX = 0.2 + Math.sin(scrollProgress * Math.PI * 4) * 0.3;
            targetPosX = 2 - Math.sin(scrollProgress * Math.PI * 2) * 4;
            targetPosZ = Math.sin(scrollProgress * Math.PI) * 4;

            // Lerp
            const lerpFactor = 0.1;
            cameraModelGroup.rotation.y += (targetRotY - cameraModelGroup.rotation.y) * lerpFactor;
            cameraModelGroup.rotation.x += (targetRotX - cameraModelGroup.rotation.x) * lerpFactor;
            cameraModelGroup.position.x += (targetPosX - cameraModelGroup.position.x) * lerpFactor;
            cameraModelGroup.position.z += (targetPosZ - cameraModelGroup.position.z) * lerpFactor;

            renderer.render(scene, camera3D);
            
            // Sync Film Strips Parallax directly with Lenis scroll
            filmStrips.forEach(strip => {
                const speed = parseFloat(strip.getAttribute('data-speed')) || 0;
                const yOffset = scrollY * speed;
                
                if(!strip.hasAttribute('data-initial-transform')) {
                    const style = window.getComputedStyle(strip);
                    const transform = style.getPropertyValue('transform');
                    strip.setAttribute('data-initial-transform', transform !== 'none' ? transform : '');
                }
                const initialTransform = strip.getAttribute('data-initial-transform');

                strip.style.transform = `${initialTransform} translateY(${yOffset}px)`;
            });
        }

        syncCameraLoops = () => {
            if (isRenderActive && isCameraVisible && renderFrameId === null) {
                renderFrameId = requestAnimationFrame(animate);
            }
        };
        
        // Global bake exposure
        window.__bakeSetProgress = (progress) => {
            targetRotY = -0.5 + progress * Math.PI * 2.5;
            targetRotX = 0.2 + Math.sin(progress * Math.PI * 4) * 0.3;
            targetPosX = 2 - Math.sin(progress * Math.PI * 2) * 4;
            targetPosZ = Math.sin(progress * Math.PI) * 4;
            cameraModelGroup.rotation.y = targetRotY;
            cameraModelGroup.rotation.x = targetRotX;
            cameraModelGroup.position.x = targetPosX;
            cameraModelGroup.position.z = targetPosZ;
            renderer.render(scene, camera3D);
        };
        
        syncCameraLoops();
    }

    if (contactForm) {
        const siteKey = document.querySelector('meta[name="turnstile-site-key"]')?.getAttribute('content')?.trim();
        const tokenInput = contactForm.querySelector('input[name="turnstileToken"]');
        const endpoint = contactForm.getAttribute('data-endpoint') || '/api/contact';
        const statusElement = contactForm.querySelector('.form-status') || (() => {
            const element = document.createElement('p');
            element.className = 'form-status';
            element.setAttribute('aria-live', 'polite');
            contactForm.appendChild(element);
            return element;
        })();
        let turnstileWidgetId = null;

        const setFormStatus = (message, type = 'neutral') => {
            statusElement.textContent = message;
            statusElement.dataset.state = type;
        };

        const clearFormStatus = () => {
            statusElement.textContent = '';
            delete statusElement.dataset.state;
        };

        const openMailFallback = () => {
            const formData = new FormData(contactForm);
            const name = String(formData.get('name') || '').trim();
            const email = String(formData.get('email') || '').trim();
            const message = String(formData.get('message') || '').trim();
            const subject = encodeURIComponent(`Portfolio inquiry from ${name || 'Website visitor'}`);
            const body = encodeURIComponent([
                `Name: ${name}`,
                `Email: ${email}`,
                '',
                message,
            ].join('\n'));

            window.location.href = `mailto:YOUNESMMR10@GMAIL.COM?subject=${subject}&body=${body}`;
            setFormStatus('Your email app is opening because this deployment does not include the message backend.', 'warning');
        };

        const submitContactForm = async () => {
            const formData = new FormData(contactForm);
            const payload = new URLSearchParams(formData);

            contactForm.querySelector('.submit-btn')?.setAttribute('disabled', 'disabled');
            setFormStatus('Sending your message...', 'loading');

            try {
                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
                    },
                    body: payload.toString(),
                });

                if (!response.ok) {
                    throw new Error(`Request failed with status ${response.status}`);
                }

                contactForm.reset();
                if (tokenInput) tokenInput.value = '';
                clearFormStatus();
                setFormStatus('Message sent successfully.', 'success');
                if (window.turnstile && turnstileWidgetId !== null) {
                    window.turnstile.reset(turnstileWidgetId);
                }
                window.setTimeout(clearFormStatus, 5000);
            } catch {
                openMailFallback();
                if (window.turnstile && turnstileWidgetId !== null) {
                    window.turnstile.reset(turnstileWidgetId);
                }
            } finally {
                contactForm.querySelector('.submit-btn')?.removeAttribute('disabled');
            }
        };

        if (siteKey && tokenInput) {
            const holder = document.createElement('div');
            holder.className = 'turnstile-holder';
            holder.setAttribute('aria-hidden', 'true');
            contactForm.appendChild(holder);

            const loadTurnstile = () => {
                if (window.turnstile) {
                    turnstileWidgetId = window.turnstile.render(holder, {
                        sitekey: siteKey,
                        size: 'invisible',
                        callback: (token) => {
                            tokenInput.value = token;
                            submitContactForm();
                        },
                        'error-callback': () => {
                            tokenInput.value = '';
                        },
                    });

                    contactForm.addEventListener('submit', (event) => {
                        if (tokenInput.value) {
                            event.preventDefault();
                            submitContactForm();
                            return;
                        }
                        event.preventDefault();
                        clearFormStatus();
                        window.turnstile.execute(turnstileWidgetId);
                    });
                }
            };

            if (window.turnstile) {
                loadTurnstile();
            } else {
                const script = document.createElement('script');
                script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
                script.async = true;
                script.defer = true;
                script.onload = loadTurnstile;
                document.head.appendChild(script);
            }
        } else {
            contactForm.addEventListener('submit', (event) => {
                event.preventDefault();
                submitContactForm();
            });
        }
    }

    // --- 6. LIGHTBOX LOGIC (For Work Page) ---
    const lightbox = document.getElementById('lightbox');
    if (lightbox) {
        const lightboxClose = lightbox.querySelector('.lightbox-close');
        const lightboxOverlay = lightbox.querySelector('.lightbox-overlay');
        const lightboxContent = lightbox.querySelector('.lightbox-content');
        const reelItems = document.querySelectorAll('.reels.full-page .reel-item');
        const reelVideos = document.querySelectorAll('.reels.full-page .reel-card video');

        reelVideos.forEach((video) => {
            video.addEventListener('play', () => {
                reelVideos.forEach((otherVideo) => {
                    if (otherVideo !== video && !otherVideo.paused) {
                        otherVideo.pause();
                    }
                });
            });
        });

        const openLightbox = (src) => {
            if (!src) return;
            
            lightboxContent.innerHTML = '';
            const video = document.createElement('video');
            video.src = src;
            video.controls = true;
            video.autoplay = true;
            video.playsInline = true;
            lightboxContent.appendChild(video);
            
            lightbox.classList.add('active');
            if (window.Lenis && lenis) lenis.stop();
            else document.body.style.overflow = 'hidden';
        };

        const closeLightbox = () => {
            lightbox.classList.remove('active');
            setTimeout(() => {
                lightboxContent.innerHTML = '';
            }, 400); 
            
            if (window.Lenis && lenis) lenis.start();
            else document.body.style.overflow = '';
        };

        reelItems.forEach(item => {
            item.addEventListener('click', () => {
                const videoSrc = item.getAttribute('data-video-src');
                const isPlaceholder = item.getAttribute('data-placeholder');
                
                if (isPlaceholder === 'true') return; 
                openLightbox(videoSrc);
            });
        });

        lightboxClose.addEventListener('click', closeLightbox);
        lightboxOverlay.addEventListener('click', closeLightbox);
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && lightbox.classList.contains('active')) {
                closeLightbox();
            }
        });
    }
});
