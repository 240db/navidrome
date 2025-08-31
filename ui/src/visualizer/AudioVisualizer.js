import * as THREE from 'three';

class AudioVisualizer {
    constructor(audioElement) {
        this.mediaPlayerElement = audioElement;
        this.canvas = document.getElementById('visualizer-canvas');
        if (!this.canvas) return;

        this.ctx = this.canvas.getContext('2d', {
            alpha: false,
            desynchronized: true
        });

        // Three.js setup
        this.threeContainer = document.getElementById('three-container');
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.threeObjects = [];
        this.isThreeMode = false;

        this.audioContext = null;
        this.analyser = null;
        this.source = null;
        this.animationId = null;
        this.particles = [];

        this.vizModes = ['waves', 'bars', 'radial', 'particles', 'spectrum', 'abstract', 'sphere3d', 'tunnel3d', 'galaxy3d', 'cube3d'];
        this.vizNames = ['Ondas', 'Barras', 'Radial', 'Partículas', 'Espectro', 'Abstrato', 'Esfera 3D', 'Túnel 3D', 'Galáxia 3D', 'Cubo 3D'];
        this.themes = ['default', 'neon', 'ocean', 'fire', 'matrix'];
        this.themeNames = ['Padrão', 'Neon', 'Oceano', 'Fogo', 'Matrix'];

        this.currentVizIndex = 0;
        this.currentThemeIndex = 0;

        this.volume = 1.0;

        this.init();
    }

    init() {
        if (!this.canvas) return;
        this.setupCanvas();
        this.setupThreeJS();
        this.setupVisualizationControls();
        this.setupResponsive();

        if (this.mediaPlayerElement) {
            this.setupAudioContext(this.mediaPlayerElement);
        }

        // Start idle animation
        this.startIdleAnimation();
    }

    setupThreeJS() {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setClearColor(0x000000, 0);
        this.threeContainer.appendChild(this.renderer.domElement);

        this.camera.position.z = 5;

        // Resize handler for Three.js
        window.addEventListener('resize', () => {
            if (!this.renderer) return;
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    setupCanvas() {
        const resizeCanvas = () => {
            const dpr = window.devicePixelRatio || 1;
            const rect = this.canvas.getBoundingClientRect();

            this.canvas.width = rect.width * dpr;
            this.canvas.height = rect.height * dpr;

            this.ctx.scale(dpr, dpr);
            this.canvas.style.width = rect.width + 'px';
            this.canvas.style.height = rect.height + 'px';
        };

        resizeCanvas();

        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(resizeCanvas, 250);
        });
    }

    setupVisualizationControls() {
        document.getElementById('prev-viz').addEventListener('click', () => this.changeViz(-1));
        document.getElementById('next-viz').addEventListener('click', () => this.changeViz(1));
        document.getElementById('prev-theme').addEventListener('click', () => this.changeTheme(-1));
        document.getElementById('next-theme').addEventListener('click', () => this.changeTheme(1));
    }

    setupResponsive() {
        const isMobile = () => window.innerWidth <= 768;
        if (isMobile()) {
            if (this.analyser) this.analyser.fftSize = 256;
        } else {
            if (this.analyser) this.analyser.fftSize = 512;
        }
    }

    setupAudioContext(player) {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.analyser = this.audioContext.createAnalyser();
            this.source = this.audioContext.createMediaElementSource(player);
            this.source.connect(this.analyser);
            this.analyser.connect(this.audioContext.destination);

            this.analyser.fftSize = window.innerWidth <= 768 ? 256 : 512;
            this.analyser.smoothingTimeConstant = 0.8;
        }
        this.startVisualization();
    }

    startVisualization() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }

        const bufferLength = this.analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const draw = () => {
            this.animationId = requestAnimationFrame(draw);

            if (this.mediaPlayerElement.paused) {
                this.drawIdle();
                return;
            }

            this.analyser.getByteFrequencyData(dataArray);

            const mode = this.vizModes[this.currentVizIndex];

            if (['sphere3d', 'tunnel3d', 'galaxy3d', 'cube3d'].includes(mode)) {
                if (!this.isThreeMode) {
                    this.switchToThreeMode();
                }
                this[`draw${mode.charAt(0).toUpperCase() + mode.slice(1)}`](dataArray);
            } else {
                if (this.isThreeMode) {
                    this.switchToCanvasMode();
                }
                this[`draw${mode.charAt(0).toUpperCase() + mode.slice(1)}`](dataArray);
            }
        };

        draw();
    }

    switchToThreeMode() {
        this.isThreeMode = true;
        this.canvas.style.display = 'none';
        this.threeContainer.style.display = 'block';
        this.clearThreeScene();
    }

    switchToCanvasMode() {
        this.isThreeMode = false;
        this.canvas.style.display = 'block';
        this.threeContainer.style.display = 'none';
    }

    clearThreeScene() {
        while(this.scene.children.length > 0){
            this.scene.remove(this.scene.children[0]);
        }
        this.threeObjects = [];
    }

    startIdleAnimation() {
        const draw = () => {
            if (!this.mediaPlayerElement || this.mediaPlayerElement.paused) {
                this.animationId = requestAnimationFrame(draw);
                this.drawIdle();
            }
        };
        draw();
    }

    drawIdle() {
        if (this.isThreeMode) {
            if (this.renderer) this.renderer.render(this.scene, this.camera);
            return;
        }

        if (!this.canvas) return;
        const width = this.canvas.width / (window.devicePixelRatio || 1);
        const height = this.canvas.height / (window.devicePixelRatio || 1);

        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        this.ctx.fillRect(0, 0, width, height);

        const time = Date.now() * 0.001;
        const centerX = width / 2;
        const centerY = height / 2;

        for (let i = 0; i < 3; i++) {
            const radius = 50 + i * 30;
            const alpha = 0.3 - i * 0.1;

            this.ctx.beginPath();
            this.ctx.arc(
                centerX + Math.sin(time + i) * 20,
                centerY + Math.cos(time + i) * 20,
                radius + Math.sin(time * 2 + i) * 10,
                0,
                Math.PI * 2
            );

            this.ctx.strokeStyle = `hsla(${(time * 50 + i * 120) % 360}, 70%, 50%, ${alpha})`;
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
        }
    }

    drawSphere3d(dataArray) {
        if (!this.threeObjects.length) {
            const geometry = new THREE.SphereGeometry(2, 32, 32);
            const material = new THREE.MeshBasicMaterial({
                color: 0x3b82f6,
                wireframe: true,
                transparent: true,
                opacity: 0.8
            });
            const sphere = new THREE.Mesh(geometry, material);
            this.scene.add(sphere);
            this.threeObjects.push(sphere);

            const particleGeometry = new THREE.BufferGeometry();
            const particleCount = 100;
            const positions = new Float32Array(particleCount * 3);

            for (let i = 0; i < particleCount; i++) {
                positions[i * 3] = (Math.random() - 0.5) * 10;
                positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
                positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
            }

            particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            const particleMaterial = new THREE.PointsMaterial({
                color: 0x8b5cf6,
                size: 0.1
            });
            const particles = new THREE.Points(particleGeometry, particleMaterial);
            this.scene.add(particles);
            this.threeObjects.push(particles);
        }

        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        const scale = 1 + (avg / 255) * 2;

        this.threeObjects[0].scale.set(scale, scale, scale);
        this.threeObjects[0].rotation.x += 0.01;
        this.threeObjects[0].rotation.y += 0.01;

        if (this.threeObjects[1]) {
            this.threeObjects[1].rotation.x += 0.005;
            this.threeObjects[1].rotation.y += 0.005;
        }

        this.renderer.render(this.scene, this.camera);
    }

    drawTunnel3d(dataArray) {
        if (!this.threeObjects.length) {
            for (let i = 0; i < 10; i++) {
                const geometry = new THREE.RingGeometry(1 + i * 0.5, 2 + i * 0.5, 32);
                const material = new THREE.MeshBasicMaterial({
                    color: new THREE.Color().setHSL(i / 10, 1, 0.5),
                    transparent: true,
                    opacity: 0.7,
                    side: THREE.DoubleSide
                });
                const ring = new THREE.Mesh(geometry, material);
                ring.position.z = -i * 2;
                this.scene.add(ring);
                this.threeObjects.push(ring);
            }
        }

        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;

        this.threeObjects.forEach((ring, i) => {
            ring.rotation.z += 0.01 + (avg / 255) * 0.05;
            ring.position.z += 0.1;

            if (ring.position.z > 5) {
                ring.position.z = -20;
            }

            const scale = 1 + (dataArray[i * Math.floor(dataArray.length / 10)] / 255) * 0.5;
            ring.scale.set(scale, scale, 1);
        });

        this.renderer.render(this.scene, this.camera);
    }

    drawGalaxy3d(dataArray) {
        if (!this.threeObjects.length) {
            const particleCount = 1000;
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(particleCount * 3);
            const colors = new Float32Array(particleCount * 3);

            for (let i = 0; i < particleCount; i++) {
                const radius = Math.random() * 5;
                const angle = Math.random() * Math.PI * 2;
                const height = (Math.random() - 0.5) * 2;

                positions[i * 3] = Math.cos(angle) * radius;
                positions[i * 3 + 1] = height;
                positions[i * 3 + 2] = Math.sin(angle) * radius;

                colors[i * 3] = Math.random();
                colors[i * 3 + 1] = Math.random();
                colors[i * 3 + 2] = Math.random();
            }

            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

            const material = new THREE.PointsMaterial({
                size: 0.1,
                vertexColors: true,
                transparent: true,
                opacity: 0.8
            });

            const galaxy = new THREE.Points(geometry, material);
            this.scene.add(galaxy);
            this.threeObjects.push(galaxy);
        }

        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;

        if (this.threeObjects[0]) {
            this.threeObjects[0].rotation.y += 0.005 + (avg / 255) * 0.02;
            this.threeObjects[0].rotation.x += 0.002;
        }

        this.renderer.render(this.scene, this.camera);
    }

    drawCube3d(dataArray) {
        if (!this.threeObjects.length) {
            const cubeCount = 20;
            for (let i = 0; i < cubeCount; i++) {
                const geometry = new THREE.BoxGeometry(0.5, 0.5, 0.5);
                const material = new THREE.MeshBasicMaterial({
                    color: new THREE.Color().setHSL(i / cubeCount, 1, 0.5),
                    transparent: true,
                    opacity: 0.8
                });
                const cube = new THREE.Mesh(geometry, material);
                cube.position.x = (i - cubeCount / 2) * 1.5;
                this.scene.add(cube);
                this.threeObjects.push(cube);
            }
        }

        this.threeObjects.forEach((cube, i) => {
            const dataIndex = Math.floor((i / this.threeObjects.length) * dataArray.length);
            const scale = 1 + (dataArray[dataIndex] / 255) * 3;
            cube.scale.y = scale;
            cube.rotation.x += 0.01;
            cube.rotation.z += 0.01;
        });

        this.renderer.render(this.scene, this.camera);
    }

    getThemeColors(theme, value = 0) {
        const themes = {
            default: {
                primary: `hsl(${value * 1.4}, 70%, 50%)`,
                secondary: `hsl(${value * 1.4 + 180}, 70%, 50%)`,
                bg: 'rgba(0, 0, 0, 0.1)'
            },
            neon: {
                primary: `hsl(${value * 2}, 100%, 60%)`,
                secondary: `hsl(${value * 2 + 90}, 100%, 60%)`,
                bg: 'rgba(0, 0, 0, 0.05)'
            },
            ocean: {
                primary: `hsl(${200 + value * 0.3}, 70%, 50%)`,
                secondary: `hsl(${180 + value * 0.3}, 70%, 50%)`,
                bg: 'rgba(0, 20, 40, 0.1)'
            },
            fire: {
                primary: `hsl(${value * 0.5}, 100%, 50%)`,
                secondary: `hsl(${30 + value * 0.5}, 100%, 50%)`,
                bg: 'rgba(20, 0, 0, 0.1)'
            },
            matrix: {
                primary: `hsl(120, 100%, ${30 + value * 0.4}%)`,
                secondary: `hsl(120, 100%, ${20 + value * 0.4}%)`,
                bg: 'rgba(0, 10, 0, 0.1)'
            }
        };

        return themes[this.themes[this.currentThemeIndex]] || themes.default;
    }

    drawWaves(dataArray) {
        if (!this.canvas) return;
        const width = this.canvas.width / (window.devicePixelRatio || 1);
        const height = this.canvas.height / (window.devicePixelRatio || 1);
        const theme = this.getThemeColors();

        this.ctx.fillStyle = theme.bg;
        this.ctx.fillRect(0, 0, width, height);

        const barWidth = width / dataArray.length * 2;
        let x = 0;

        for (let i = 0; i < dataArray.length; i++) {
            const barHeight = (dataArray[i] / 255) * height * 0.7;
            const colors = this.getThemeColors(null, i / dataArray.length * 255);

            this.ctx.fillStyle = colors.primary;
            this.ctx.fillRect(x, height - barHeight, barWidth, barHeight);

            this.ctx.fillStyle = colors.secondary;
            this.ctx.fillRect(x, 0, barWidth, barHeight * 0.3);

            x += barWidth + 1;
        }
    }

    drawBars(dataArray) {
        if (!this.canvas) return;
        const width = this.canvas.width / (window.devicePixelRatio || 1);
        const height = this.canvas.height / (window.devicePixelRatio || 1);
        const theme = this.getThemeColors();

        this.ctx.fillStyle = theme.bg;
        this.ctx.fillRect(0, 0, width, height);

        const barCount = 32;
        const barWidth = width / barCount;
        const step = Math.floor(dataArray.length / barCount);

        for (let i = 0; i < barCount; i++) {
            const value = dataArray[i * step];
            const barHeight = (value / 255) * height * 0.8;
            const colors = this.getThemeColors(null, value);

            const x = i * barWidth + barWidth * 0.1;
            const w = barWidth * 0.8;

            const gradient = this.ctx.createLinearGradient(x, height, x, height - barHeight);
            gradient.addColorStop(0, colors.primary);
            gradient.addColorStop(1, colors.secondary);

            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(x, height - barHeight, w, barHeight);

            this.ctx.fillStyle = colors.secondary;
            this.ctx.fillRect(x, height - barHeight - 5, w, 3);
        }
    }

    drawRadial(dataArray) {
        if (!this.canvas) return;
        const width = this.canvas.width / (window.devicePixelRatio || 1);
        const height = this.canvas.height / (window.devicePixelRatio || 1);
        const theme = this.getThemeColors();

        this.ctx.fillStyle = theme.bg;
        this.ctx.fillRect(0, 0, width, height);

        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) * 0.3;

        for (let i = 0; i < dataArray.length; i++) {
            const angle = (i / dataArray.length) * Math.PI * 2;
            const barHeight = (dataArray[i] / 255) * radius;
            const colors = this.getThemeColors(null, dataArray[i]);

            const x1 = centerX + Math.cos(angle) * radius * 0.5;
            const y1 = centerY + Math.sin(angle) * radius * 0.5;
            const x2 = centerX + Math.cos(angle) * (radius * 0.5 + barHeight);
            const y2 = centerY + Math.sin(angle) * (radius * 0.5 + barHeight);

            this.ctx.beginPath();
            this.ctx.moveTo(x1, y1);
            this.ctx.lineTo(x2, y2);
            this.ctx.strokeStyle = colors.primary;
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
        }
    }

    drawParticles(dataArray) {
        if (!this.canvas) return;
        const width = this.canvas.width / (window.devicePixelRatio || 1);
        const height = this.canvas.height / (window.devicePixelRatio || 1);
        const theme = this.getThemeColors();

        this.ctx.fillStyle = theme.bg;
        this.ctx.fillRect(0, 0, width, height);

        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        const particleCount = Math.floor(avg / 10);

        for (let i = 0; i < particleCount; i++) {
            this.particles.push({
                x: Math.random() * width,
                y: height,
                vx: (Math.random() - 0.5) * 2,
                vy: -Math.random() * 5 - 2,
                size: Math.random() * 3 + 1,
                life: 1,
                hue: Math.random() * 360
            });
        }

        this.particles = this.particles.filter(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.1;
            p.life -= 0.01;

            if (p.life <= 0 || p.y > height) return false;

            const colors = this.getThemeColors(null, p.hue);
            this.ctx.globalAlpha = p.life;
            this.ctx.fillStyle = colors.primary;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.globalAlpha = 1;

            return true;
        });

        if (this.particles.length > 500) {
            this.particles = this.particles.slice(-500);
        }
    }

    drawSpectrum(dataArray) {
        if (!this.canvas) return;
        const width = this.canvas.width / (window.devicePixelRatio || 1);
        const height = this.canvas.height / (window.devicePixelRatio || 1);
        const theme = this.getThemeColors();

        this.ctx.fillStyle = theme.bg;
        this.ctx.fillRect(0, 0, width, height);

        const barWidth = width / dataArray.length;

        this.ctx.beginPath();
        this.ctx.moveTo(0, height);

        for (let i = 0; i < dataArray.length; i++) {
            const x = i * barWidth;
            const y = height - (dataArray[i] / 255) * height * 0.8;

            if (i === 0) {
                this.ctx.lineTo(x, y);
            } else {
                const prevX = (i - 1) * barWidth;
                const prevY = height - (dataArray[i - 1] / 255) * height * 0.8;
                const cpX = (prevX + x) / 2;
                this.ctx.quadraticCurveTo(prevX, prevY, cpX, (prevY + y) / 2);
            }
        }

        this.ctx.lineTo(width, height);
        this.ctx.closePath();

        const gradient = this.ctx.createLinearGradient(0, 0, 0, height);
        const colors = this.getThemeColors(null, 128);
        gradient.addColorStop(0, colors.secondary);
        gradient.addColorStop(1, colors.primary);

        this.ctx.fillStyle = gradient;
        this.ctx.fill();
    }

    drawAbstract(dataArray) {
        if (!this.canvas) return;
        const width = this.canvas.width / (window.devicePixelRatio || 1);
        const height = this.canvas.height / (window.devicePixelRatio || 1);

        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
        this.ctx.fillRect(0, 0, width, height);

        this.ctx.lineWidth = 1;

        const sliceWidth = width / this.analyser.frequencyBinCount;
        let x = 0;

        for (let i = 0; i < this.analyser.frequencyBinCount; i++) {
            const v = dataArray[i] / 128.0;
            const y = (v * height) / 2;
            const colors = this.getThemeColors(null, dataArray[i]);

            this.ctx.beginPath();
            this.ctx.strokeStyle = colors.primary;
            this.ctx.moveTo(x, height / 2 - y / 2);
            this.ctx.lineTo(x, height / 2 + y / 2);
            this.ctx.stroke();

            this.ctx.beginPath();
            this.ctx.strokeStyle = colors.secondary;
            this.ctx.moveTo(x, height);
            this.ctx.lineTo(x, height - y);
            this.ctx.stroke();

            x += sliceWidth;
        }
    }

    changeViz(direction) {
        this.currentVizIndex = (this.currentVizIndex + direction + this.vizModes.length) % this.vizModes.length;
        document.getElementById('viz-name').textContent = this.vizNames[this.currentVizIndex];

        if (['sphere3d', 'tunnel3d', 'galaxy3d', 'cube3d'].includes(this.vizModes[this.currentVizIndex])) {
            this.clearThreeScene();
        }
    }

    changeTheme(direction) {
        this.currentThemeIndex = (this.currentThemeIndex + direction + this.themes.length) % this.themes.length;
        document.getElementById('theme-name').textContent = this.themeNames[this.currentThemeIndex];
    }
}

export default AudioVisualizer;
