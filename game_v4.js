// c:\Users\asus\Desktop\NEW PRO\game\game_v4.js

const canvas = document.getElementById('gameCanvas');
const speedValueEl = document.querySelector('.speed-value');

// UI Elements
const uiOverlay = document.getElementById('ui-overlay');
const startScreen = document.getElementById('start-screen');
const carSelectionScreen = document.getElementById('car-selection');
const mapSelectionScreen = document.getElementById('map-selection');

const btnStart = document.getElementById('btn-start');
const btnNextCar = document.getElementById('btn-next-car');
const btnDrive = document.getElementById('btn-drive');

const carBtns = document.querySelectorAll('.car-btn');
const mapBtns = document.querySelectorAll('.map-btn');

let currentCarModel = 'classic';
let currentMapId = 'daylight';
let currentMissionId = 'race';
let lastGeneratedMapId = null;
let lastGeneratedCarModel = null;

// Economy State
let playerCoins = parseInt(localStorage.getItem('drift_coins')) || 0;
let unlockedCars = JSON.parse(localStorage.getItem('drift_unlocked')) || ['classic'];

const coinAmountEl = document.getElementById('coin-amount');
const shopMessageEl = document.getElementById('shop-message');

function updateEconomyUI() {
    coinAmountEl.innerText = playerCoins;

    carBtns.forEach(btn => {
        const carId = btn.getAttribute('data-car');
        const price = parseInt(btn.getAttribute('data-price'));
        const statusEl = btn.querySelector('.car-status');

        if (unlockedCars.includes(carId)) {
            btn.classList.remove('locked');
            statusEl.innerText = 'OWNED';
        } else {
            btn.classList.add('locked');
            statusEl.innerText = price + ' COINS';
        }
    });
}

// UI Logic
btnStart.addEventListener('click', () => {
    updateEconomyUI();
    shopMessageEl.innerText = '';
    startScreen.classList.add('hidden');
    carSelectionScreen.classList.remove('hidden');
});

carBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const carId = btn.getAttribute('data-car');
        const price = parseInt(btn.getAttribute('data-price'));

        if (unlockedCars.includes(carId)) {
            // Already owned, just select
            carBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCarModel = carId;
            shopMessageEl.innerText = '';
        } else {
            // Try to buy
            if (playerCoins >= price) {
                playerCoins -= price;
                unlockedCars.push(carId);
                localStorage.setItem('drift_coins', playerCoins);
                localStorage.setItem('drift_unlocked', JSON.stringify(unlockedCars));

                carBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentCarModel = carId;

                updateEconomyUI();
                shopMessageEl.style.color = '#00ffcc';
                shopMessageEl.innerText = 'PURCHASE SUCCESSFUL!';
                setTimeout(() => shopMessageEl.innerText = '', 2000);
            } else {
                shopMessageEl.style.color = '#ff0000';
                shopMessageEl.innerText = 'NOT ENOUGH COINS!';
                setTimeout(() => shopMessageEl.innerText = '', 2000);
            }
        }
    });
});

btnNextCar.addEventListener('click', () => {
    carSelectionScreen.classList.add('hidden');
    mapSelectionScreen.classList.remove('hidden');
});

mapBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        mapBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentMapId = btn.getAttribute('data-map');
    });
});

const missionBtns = document.querySelectorAll('.mission-btn');
missionBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        missionBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentMissionId = btn.getAttribute('data-mission');
    });
});

btnDrive.addEventListener('click', () => {
    mapSelectionScreen.classList.add('hidden');
    uiOverlay.classList.add('hidden');

    if (currentCarModel !== lastGeneratedCarModel) {
        if (car !== null) {
            scene.remove(car.mesh);
            car.mesh.traverse(child => {
                if (child.isMesh) {
                    child.geometry.dispose();
                    if (child.material) {
                        if (Array.isArray(child.material)) {
                            child.material.forEach(mat => mat.dispose());
                        } else {
                            child.material.dispose();
                        }
                    }
                }
            });
        }
        car = new Car3D(currentCarModel);
        lastGeneratedCarModel = currentCarModel;
    }

    if (currentMapId !== lastGeneratedMapId) {
        generateMap(currentMapId);
        lastGeneratedMapId = currentMapId;
    }

    // Start selected mission
    MissionManager.startMission(currentMissionId);
});

window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'm') {
        uiOverlay.classList.remove('hidden');
        startScreen.classList.add('hidden');
        carSelectionScreen.classList.add('hidden');
        mapSelectionScreen.classList.remove('hidden');
    }
});

// 1. Setup Three.js Scene, Camera, Renderer
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
const gltfLoader = new THREE.GLTFLoader();
const dracoLoader = new THREE.DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.4.1/');
gltfLoader.setDRACOLoader(dracoLoader);

const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false }); // Disable antialias for performance
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(1); // Force pixel ratio to 1 for high-DPI displays to prevent extreme lag

const rgbeLoader = new THREE.RGBELoader();
const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

// Post-Processing Setup
const renderScene = new THREE.RenderPass(scene, camera);
const bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85);
bloomPass.threshold = 0.8; // Only bloom bright things (like neon/lights)
bloomPass.strength = 1.5;
bloomPass.radius = 0.5;

const composer = new THREE.EffectComposer(renderer);
composer.addPass(renderScene);
composer.addPass(bloomPass);

// Lighting references to update per map
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xfffae6, 1.0);
dirLight.position.set(200, 500, -100); // Fixed position high up
dirLight.castShadow = true;
// High shadow resolution for quality
dirLight.shadow.mapSize.width = 4096;
dirLight.shadow.mapSize.height = 4096;
dirLight.shadow.bias = -0.0005;
dirLight.shadow.camera.near = 0.5;
dirLight.shadow.camera.far = 2000;
const d = 800; // Increase shadow area so it covers the track statically
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
scene.add(dirLight);

const pointLight = new THREE.PointLight(0xff0055, 0, 500); // For Neon map
pointLight.position.set(0, 50, 0);
scene.add(pointLight);

// Environment references
let groundMesh, roadMesh, edgeMesh, sceneryGroup;

// 2. Map Generation Logic
const trackPoints = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(300, 0, -100),
    new THREE.Vector3(600, 0, -400),
    new THREE.Vector3(1000, 0, -200),
    new THREE.Vector3(1200, 0, 300),
    new THREE.Vector3(800, 0, 600),
    new THREE.Vector3(400, 0, 500),
    new THREE.Vector3(-100, 0, 600),
    new THREE.Vector3(-400, 0, 200),
    new THREE.Vector3(-200, 0, -100)
];
const trackCurve = new THREE.CatmullRomCurve3(trackPoints, true);
const numCurvePoints = 1200;
const curvePoints = trackCurve.getSpacedPoints(numCurvePoints);
const hw = 18; // road half width

function clearCurrentMap() {
    if (groundMesh) scene.remove(groundMesh);
    if (roadMesh) scene.remove(roadMesh);
    if (edgeMesh) scene.remove(edgeMesh);
    if (scene.background && scene.background.isTexture) scene.background.dispose();
    if (scene.environment && scene.environment.isTexture) scene.environment.dispose();
    scene.environment = null;
    
    if (sceneryGroup) {
        scene.remove(sceneryGroup);
        // Deep dispose of children to prevent memory leaks
        sceneryGroup.children.forEach(child => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
                else child.material.dispose();
            }
        });
    }
    sceneryGroup = new THREE.Group();
    scene.add(sceneryGroup);
}

// Procedural Window Texture Generator for High-Rises
function createBuildingTexture(isDay) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    // Base building color
    ctx.fillStyle = isDay ? '#cfd8dc' : '#050a10';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw windows
    const rows = 30;
    const cols = 15;
    const winWidth = 20;
    const winHeight = 24;
    const spacingX = (canvas.width - (cols * winWidth)) / (cols + 1);
    const spacingY = (canvas.height - (rows * winHeight)) / (rows + 1);

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            // Random chance for window to be lit
            const lit = Math.random() > (isDay ? 0.8 : 0.6);
            if (lit) {
                ctx.fillStyle = isDay ? '#ffffff' : (Math.random() > 0.5 ? '#fff59d' : '#80deea');
                ctx.shadowColor = ctx.fillStyle;
                ctx.shadowBlur = isDay ? 0 : 10;
            } else {
                ctx.fillStyle = isDay ? '#90a4ae' : '#020408';
                ctx.shadowBlur = 0;
            }

            const x = spacingX + c * (winWidth + spacingX);
            const y = spacingY + r * (winHeight + spacingY);
            ctx.fillRect(x, y, winWidth, winHeight);
        }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
}

function generateMap(mapId) {
    clearCurrentMap();

    const roadVertices = [];
    const roadIndices = [];
    const edgeVertices = [];
    const edgeIndices = [];

    for (let i = 0; i <= numCurvePoints; i++) {
        const pt = curvePoints[i];
        const t = trackCurve.getTangent(i / numCurvePoints);
        const side = new THREE.Vector3(-t.z, 0, t.x).normalize();

        const p1 = new THREE.Vector3().copy(pt).addScaledVector(side, hw);
        const p2 = new THREE.Vector3().copy(pt).addScaledVector(side, -hw);
        roadVertices.push(p1.x, p1.y + 0.05, p1.z);
        roadVertices.push(p2.x, p2.y + 0.05, p2.z);

        const e1 = new THREE.Vector3().copy(pt).addScaledVector(side, hw + 0.8);
        const e2 = new THREE.Vector3().copy(pt).addScaledVector(side, -hw - 0.8);
        edgeVertices.push(p1.x, p1.y + 0.1, p1.z);
        edgeVertices.push(e1.x, e1.y + 0.1, e1.z);
        edgeVertices.push(p2.x, p2.y + 0.1, p2.z);
        edgeVertices.push(e2.x, e2.y + 0.1, e2.z);
    }

    for (let i = 0; i < numCurvePoints; i++) {
        const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
        roadIndices.push(a, b, d); roadIndices.push(a, d, c);

        const ea1 = i * 4, eb1 = i * 4 + 1, ec1 = (i + 1) * 4, ed1 = (i + 1) * 4 + 1;
        edgeIndices.push(ea1, eb1, ed1); edgeIndices.push(ea1, ed1, ec1);

        const ea2 = i * 4 + 2, eb2 = i * 4 + 3, ec2 = (i + 1) * 4 + 2, ed2 = (i + 1) * 4 + 3;
        edgeIndices.push(ea2, eb2, ed2); edgeIndices.push(ea2, ed2, ec2);
    }

    // Geometry
    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadVertices, 3));
    roadGeo.setIndex(roadIndices);
    roadGeo.computeVertexNormals();

    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgeVertices, 3));
    edgeGeo.setIndex(edgeIndices);
    edgeGeo.computeVertexNormals();

    const groundGeo = new THREE.PlaneGeometry(10000, 10000);

    // Apply Map Aesthetics
    if (mapId === 'daylight') {
        scene.background = new THREE.Color(0xdceeff);
        scene.fog = new THREE.FogExp2(0xdceeff, 0.001);
        rgbeLoader.load('assets/environments/daylight.hdr', function(texture) {
            const envMap = pmremGenerator.fromEquirectangular(texture).texture;
            scene.background = envMap;
            scene.environment = envMap;
            texture.dispose();
        });
        
        ambientLight.color.setHex(0xffffff); ambientLight.intensity = 0.7;
        dirLight.color.setHex(0xfffae6); dirLight.intensity = 1.0;
        renderer.toneMappingExposure = 1.4;
        bloomPass.strength = 0.2; // minimal bloom during day
        pointLight.intensity = 0;

        const groundMat = new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.9 });
        groundMesh = new THREE.Mesh(groundGeo, groundMat);

        const roadMat = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide });
        roadMesh = new THREE.Mesh(roadGeo, roadMat);

        const edgeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, side: THREE.DoubleSide });
        edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);

        generateCity(true);

    } else if (mapId === 'neon') {
        scene.background = new THREE.Color(0x050510);
        scene.fog = new THREE.FogExp2(0x050510, 0.002);
        rgbeLoader.load('assets/environments/neon.hdr', function(texture) {
            const envMap = pmremGenerator.fromEquirectangular(texture).texture;
            scene.background = envMap;
            scene.environment = envMap;
            texture.dispose();
        });
        
        ambientLight.color.setHex(0x202040); ambientLight.intensity = 1.0;
        dirLight.color.setHex(0xddeeff); dirLight.intensity = 0.8;
        renderer.toneMappingExposure = 1.2;
        bloomPass.strength = 1.8; // Heavy bloom for neon map
        pointLight.intensity = 1.0;

        const groundMat = new THREE.MeshStandardMaterial({ color: 0x020205, roughness: 1.0 });
        groundMesh = new THREE.Mesh(groundGeo, groundMat);

        const gridHelper = new THREE.GridHelper(10000, 250, 0x00ffcc, 0x011a22);
        gridHelper.position.y = 0.02;
        sceneryGroup.add(gridHelper);

        const roadMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9, side: THREE.DoubleSide });
        roadMesh = new THREE.Mesh(roadGeo, roadMat);

        const edgeMat = new THREE.MeshStandardMaterial({ color: 0x00ffcc, emissive: 0x0088aa, side: THREE.DoubleSide });
        edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);

        generateCity(false);

    } else if (mapId === 'desert') {
        scene.background = new THREE.Color(0xff8c00); // Sunset orange
        scene.fog = new THREE.FogExp2(0xff8c00, 0.0015);
        rgbeLoader.load('assets/environments/desert.hdr', function(texture) {
            const envMap = pmremGenerator.fromEquirectangular(texture).texture;
            scene.background = envMap;
            scene.environment = envMap;
            texture.dispose();
        });
        
        ambientLight.color.setHex(0xaa7744); ambientLight.intensity = 0.6;
        dirLight.color.setHex(0xffaa55); dirLight.intensity = 1.2;
        dirLight.position.set(500, 200, 200); // lower sun
        renderer.toneMappingExposure = 1.1;
        bloomPass.strength = 0.5;
        pointLight.intensity = 0;

        const groundMat = new THREE.MeshStandardMaterial({ color: 0xc2b280, roughness: 0.9 });
        groundMesh = new THREE.Mesh(groundGeo, groundMat);

        const roadMat = new THREE.MeshStandardMaterial({ color: 0x776655, roughness: 0.8, side: THREE.DoubleSide }); // Dusty road
        roadMesh = new THREE.Mesh(roadGeo, roadMat);

        const edgeMat = new THREE.MeshStandardMaterial({ color: 0xccbbaa, roughness: 0.8, side: THREE.DoubleSide });
        edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);

        generateRocks();
    }

    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    groundMesh.matrixAutoUpdate = false;
    groundMesh.updateMatrix();
    scene.add(groundMesh);

    roadMesh.receiveShadow = true;
    roadMesh.matrixAutoUpdate = false;
    roadMesh.updateMatrix();
    scene.add(roadMesh);

    edgeMesh.receiveShadow = true;
    edgeMesh.matrixAutoUpdate = false;
    edgeMesh.updateMatrix();
    scene.add(edgeMesh);
}

function generateCity(isDay) {
    const dummy = new THREE.Object3D();

    // Create base geometries with different shapes for high-rises
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 8); // Hexagonal towers

    // Materials
    const winTex = createBuildingTexture(isDay);
    const bldMatWindowed = new THREE.MeshStandardMaterial({
        map: winTex,
        color: 0xffffff,
        roughness: isDay ? 0.6 : 0.2,
        metalness: isDay ? 0.2 : 0.8,
        emissive: isDay ? 0x000000 : 0x222222,
        emissiveMap: isDay ? null : winTex
    });
    const bldMatSolid = new THREE.MeshStandardMaterial({
        color: isDay ? 0xeeeeee : 0x1a2130,
        roughness: 0.8
    });

    const instWBox = new THREE.InstancedMesh(boxGeo, bldMatWindowed, 800);
    const instSBox = new THREE.InstancedMesh(boxGeo, bldMatSolid, 800);
    const instWCyl = new THREE.InstancedMesh(cylGeo, bldMatWindowed, 400);

    // Disable shadows entirely on thousands of instanced objects as it forces GPU updates 
    instWBox.castShadow = false; instWBox.receiveShadow = false;
    instSBox.castShadow = false; instSBox.receiveShadow = false;
    instWCyl.castShadow = false; instWCyl.receiveShadow = false;

    instWBox.matrixAutoUpdate = false;
    instSBox.matrixAutoUpdate = false;
    instWCyl.matrixAutoUpdate = false;

    let cw = 0, cs = 0, cc = 0;

    for (let i = 0; i < 2500; i++) {
        const x = (Math.random() - 0.5) * 5000;
        const z = (Math.random() - 0.5) * 5000;

        let closestSq = Infinity;
        for (let j = 0; j <= numCurvePoints; j += 20) {
            const dx = x - curvePoints[j].x;
            const dz = z - curvePoints[j].z;
            const dsq = dx * dx + dz * dz;
            if (dsq < closestSq) closestSq = dsq;
        }

        if (closestSq > 70 * 70) {
            // High-rise dimensions
            const w = 20 + Math.random() * 50;
            // Generate some super-talls
            const h = Math.random() > 0.9 ? 300 + Math.random() * 400 : 50 + Math.random() * 200;
            const d = 20 + Math.random() * 50;

            dummy.position.set(x, h / 2 - 5, z);
            dummy.scale.set(w, h, d);

            // Randomly rotate
            dummy.rotation.y = Math.random() * Math.PI;
            dummy.updateMatrix();

            const r = Math.random();
            if (r < 0.5 && cw < 800) {
                // Adjust texture repeat based on size
                instWBox.setMatrixAt(cw++, dummy.matrix);
            } else if (r < 0.8 && cs < 800) {
                instSBox.setMatrixAt(cs++, dummy.matrix);
            } else if (cc < 400) {
                instWCyl.setMatrixAt(cc++, dummy.matrix);
            }
        }
    }

    instWBox.count = cw; instSBox.count = cs; instWCyl.count = cc;
    instWBox.instanceMatrix.needsUpdate = true;
    instSBox.instanceMatrix.needsUpdate = true;
    instWCyl.instanceMatrix.needsUpdate = true;
    sceneryGroup.add(instWBox, instSBox, instWCyl);
}

function generateRocks() {
    const dummy = new THREE.Object3D();
    const rockGeo = new THREE.DodecahedronGeometry(1, 1); // low poly rock
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.9 });

    const instRocks = new THREE.InstancedMesh(rockGeo, rockMat, 2000);
    instRocks.castShadow = false; instRocks.receiveShadow = false;
    instRocks.matrixAutoUpdate = false;
    let cr = 0;

    for (let i = 0; i < 3000; i++) {
        const x = (Math.random() - 0.5) * 5000;
        const z = (Math.random() - 0.5) * 5000;

        let closestSq = Infinity;
        for (let j = 0; j <= numCurvePoints; j += 20) {
            const dx = x - curvePoints[j].x;
            const dz = z - curvePoints[j].z;
            const dsq = dx * dx + dz * dz;
            if (dsq < closestSq) closestSq = dsq;
        }

        if (closestSq > 60 * 60) {
            const scale = 5 + Math.random() * 30;
            dummy.position.set(x, scale * 0.4, z); // Embedded slightly
            dummy.scale.set(scale, scale * (0.5 + Math.random()), scale);
            dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
            dummy.updateMatrix();

            if (cr < 2000) instRocks.setMatrixAt(cr++, dummy.matrix);
        }
    }
    instRocks.count = cr;
    instRocks.instanceMatrix.needsUpdate = true;
    sceneryGroup.add(instRocks);
}


// 6. Input Handling
const keys = { w: false, a: false, s: false, d: false, ArrowUp: false, ArrowLeft: false, ArrowDown: false, ArrowRight: false, " ": false };

window.addEventListener('keydown', (e) => {
    if (keys.hasOwnProperty(e.key)) keys[e.key] = true;
    else if (keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = true;

    // Handbrake mapping for space
    if (e.code === 'Space') keys[" "] = true;
});

window.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.key)) keys[e.key] = false;
    else if (keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = false;

    if (e.code === 'Space') keys[" "] = false;
});

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});

// 7. Sleek Sports Car Class
class Car3D {
    constructor(modelType = 'classic') {
        this.modelType = modelType;
        this.mesh = new THREE.Group();

        // External GLB Loading
        const modelPath = modelType === 'lambo' ? 'assets/models/lambo.glb' : 'assets/models/classic.glb';
        this.wheels = [];

        // Spotlights (Activated in specific maps)
        this.spotL = new THREE.SpotLight(0xffffff, 0, 150, Math.PI / 5, 0.5, 1);
        this.spotL.position.set(0.7, 0.55, 2.5);
        this.spotL.target.position.set(0.7, -1, 30);
        this.mesh.add(this.spotL);
        this.mesh.add(this.spotL.target);

        this.spotR = new THREE.SpotLight(0xffffff, 0, 150, Math.PI / 5, 0.5, 1);
        this.spotR.position.set(-0.7, 0.55, 2.5);
        this.spotR.target.position.set(-0.7, -1, 30);
        this.mesh.add(this.spotR);
        this.mesh.add(this.spotR.target);

        // State properties the old logic relies on for brake lights
        this.tlMat = new THREE.MeshStandardMaterial({ color: 0x990000, emissive: 0x000000, roughness: 0.2 });
        this.hlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x000000 });

        gltfLoader.load(modelPath, (gltf) => {
            const carModel = gltf.scene;

            // Adjust scale to match our tracks
            carModel.scale.set(1.1, 1.1, 1.1);

            // The Ferrari model faces +X by default. We rotated it -PI/2 which made it face +Z (forward).
            // But looking at the screenshot, the camera is behind the car, and the car is sideways.
            // Let's set it to Math.PI to turn it 180 degrees from -Math.PI / 2 or 0 depending on the exact alignment.
            // If it looked exactly 90 degrees wrong, we adjust by 90. Let's try 0 first.
            carModel.rotation.y = Math.PI;

            carModel.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;

                    // Shiny reflections
                    if (child.material) {
                        child.material.envMapIntensity = 3.0;
                        child.material.needsUpdate = true;

                        // If it's the body paint, make it the correct color
                        // Usually paint nodes have 'paint' or 'body' in name.
                        // For the Ferrari example, it uses multiple materials, but we'll try injecting colors.
                        if (child.name.toLowerCase().includes('body') || child.material.name.toLowerCase().includes('paint')) {
                            child.material.color.setHex(modelType === 'lambo' ? 0xff0000 : 0x0182fc);
                            child.material.metalness = 0.9;
                            child.material.roughness = 0.15;
                        }

                        // Make glass reflective
                        if (child.name.toLowerCase().includes('glass') || child.material.name.toLowerCase().includes('window')) {
                            child.material.transparent = true;
                            child.material.opacity = 0.3;
                            child.material.envMapIntensity = 5.0;
                            child.material.needsUpdate = true;
                        }
                    }

                    // Identify wheels for animation. The Ferrari uses Empty nodes for wheels that rotate.
                    // If we grab the meshes as wheels, they will spin but around their local origin.
                    if (child.name.toLowerCase().includes('wheel') && !child.name.toLowerCase().includes('brake')) {
                        // Push parent if parent is the pivot, otherwise push child.
                        // For threejs ferrari: 'wheel_fl', etc. are usually pivots.
                        this.wheels.push(child);
                    }
                }
            });

            // Adjust position offset if model isn't centered
            carModel.position.set(0, 0, 0);
            this.mesh.add(carModel);
        });

        scene.add(this.mesh);

        // Spawn location
        const startPos = curvePoints[0];
        const startTan = trackCurve.getTangent(0);
        this.heading = Math.atan2(startTan.x, startTan.z); // Y-axis rotation
        this.mesh.position.set(startPos.x, 0, startPos.z);
        this.mesh.rotation.y = this.heading;

        // Physics State
        this.velocity = new THREE.Vector3();

        // Tuning
        this.maxSpeed = 1.6;
        this.acceleration = 0.015;
        this.braking = 0.035;
        this.friction = 0.005; // Normal track drag
        this.steeringSpeed = 0.035;
    }

    update() {
        const isAccelerating = keys.w || keys.ArrowUp;
        const isBraking = keys.s || keys.ArrowDown;
        const isSteeringLeft = keys.a || keys.ArrowLeft;
        const isSteeringRight = keys.d || keys.ArrowRight;
        const handbrake = keys[" "];

        // Update headlight logic based on map
        if (currentMapId === 'neon' || currentMapId === 'desert') {
            this.hlMat.emissive.setHex(0xffffff);
            this.spotL.intensity = 3;
            this.spotR.intensity = 3;
        } else {
            this.hlMat.emissive.setHex(0x000000);
            this.spotL.intensity = 0;
            this.spotR.intensity = 0;
        }

        // Taillights Dynamic Glow
        if (isBraking || handbrake) {
            this.tlMat.color.setHex(0xff0000);
            this.tlMat.emissive.setHex(0xff0000);
            this.tlMat.emissiveIntensity = 2.0;
        } else {
            this.tlMat.color.setHex(0x550000);
            this.tlMat.emissive.setHex(0x550000);
            this.tlMat.emissiveIntensity = 1.0;
        }

        const forward = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
        const right = new THREE.Vector3(Math.cos(this.heading), 0, -Math.sin(this.heading));

        let forwardSpeed = this.velocity.dot(forward);
        let lateralSpeed = this.velocity.dot(right);

        let closestDistSq = Infinity;
        for (let i = 0; i <= numCurvePoints; i += 3) {
            const dx = this.mesh.position.x - curvePoints[i].x;
            const dz = this.mesh.position.z - curvePoints[i].z;
            const distSq = dx * dx + dz * dz;
            if (distSq < closestDistSq) closestDistSq = distSq;
        }
        const isOnRoad = closestDistSq < (hw + 2) * (hw + 2);

        if (isAccelerating) forwardSpeed += this.acceleration;
        if (isBraking) forwardSpeed -= this.braking;

        const currentFriction = isOnRoad ? this.friction : 0.06;
        forwardSpeed *= (1 - currentFriction);

        const effectiveMax = isOnRoad ? this.maxSpeed : this.maxSpeed * 0.4;
        forwardSpeed = Math.max(-effectiveMax / 2, Math.min(effectiveMax, forwardSpeed));

        const speedMagnitude = Math.abs(forwardSpeed);
        
        // Define steering target based on input
        let targetSteer = 0;
        if (isSteeringLeft) targetSteer = Math.PI / 6;
        else if (isSteeringRight) targetSteer = -Math.PI / 6;

        const direction = forwardSpeed >= 0 ? 1 : -1;
        
        if (speedMagnitude > 0.05) {
            if (isSteeringLeft) this.heading += this.steeringSpeed * direction;
            else if (isSteeringRight) this.heading -= this.steeringSpeed * direction;
        }

        // Apply smooth steering visually to front wheels
        // Assuming wheels array follows standard FL, FR, RL, RR order from the GLB
        if (this.wheels.length >= 2) {
            // Front wheels (usually first two found)
            this.wheels[0].rotation.y = THREE.MathUtils.lerp(this.wheels[0].rotation.y, targetSteer, 0.15);
            this.wheels[1].rotation.y = THREE.MathUtils.lerp(this.wheels[1].rotation.y, targetSteer, 0.15);
        }

        let grip = isOnRoad ? 0.18 : 0.05;
        if (handbrake) {
            grip = 0.03;
            forwardSpeed *= 0.98;
        } else if (Math.abs(lateralSpeed) > 0.2) {
            grip = isOnRoad ? 0.08 : 0.04;
        }

        lateralSpeed *= (1 - grip);

        this.velocity.copy(forward).multiplyScalar(forwardSpeed).add(right.multiplyScalar(lateralSpeed));
        this.mesh.position.add(this.velocity);

        this.mesh.position.y = 0;
        this.mesh.rotation.y = this.heading;

        const rollAmount = forwardSpeed / 0.45;
        this.wheels.forEach(w => {
            if (w) w.rotation.x += rollAmount;
        });

        const kmh = Math.round(this.velocity.length() * 150);
        speedValueEl.textContent = kmh;
        if (kmh > 150) speedValueEl.classList.add('fast');
        else speedValueEl.classList.remove('fast');

        return { lateralSpeed, forwardSpeed, isOnRoad };
    }
}

let car = null;

// 8. Skidmarks & Particles System
const skidmarks = [];
const skidGeo = new THREE.PlaneGeometry(0.7, 0.7);
skidGeo.rotateX(-Math.PI / 2);
const skidMat = new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true, opacity: 0.8, depthWrite: false });
const dirtSkidMat = new THREE.MeshBasicMaterial({ color: 0x332211, transparent: true, opacity: 0.8, depthWrite: false });
const sandSkidMat = new THREE.MeshBasicMaterial({ color: 0x7a6341, transparent: true, opacity: 0.8, depthWrite: false }); // Lighter for desert

function addSkidmark(x, z, intensity, isDirt) {
    let mat = skidMat;
    if (isDirt) {
        mat = currentMapId === 'desert' ? sandSkidMat : dirtSkidMat;
    }
    const mesh = new THREE.Mesh(skidGeo, mat.clone());
    mesh.material.opacity = intensity;
    mesh.position.set(x, 0.06, z);
    scene.add(mesh);
    skidmarks.push({ mesh, life: 1.0 });
}

// Particle System for Smoke
const smokeParticles = [];
const smokeGeo = new THREE.PlaneGeometry(1.5, 1.5);
// Simple radial gradient texture for smoke via Canvas
const smokeCanvas = document.createElement('canvas');
smokeCanvas.width = 64; smokeCanvas.height = 64;
const sCtx = smokeCanvas.getContext('2d');
const sGrad = sCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
sGrad.addColorStop(0, 'rgba(255,255,255,1)');
sGrad.addColorStop(1, 'rgba(255,255,255,0)');
sCtx.fillStyle = sGrad; sCtx.fillRect(0, 0, 64, 64);
const smokeTex = new THREE.CanvasTexture(smokeCanvas);

const smokeMat = new THREE.MeshBasicMaterial({
    map: smokeTex, transparent: true, opacity: 0.5, depthWrite: false, color: 0xcccccc
});
const dirtSmokeMat = new THREE.MeshBasicMaterial({
    map: smokeTex, transparent: true, opacity: 0.6, depthWrite: false, color: 0x8b5a2b // Brownish
});
const desertSmokeMat = new THREE.MeshBasicMaterial({
    map: smokeTex, transparent: true, opacity: 0.6, depthWrite: false, color: 0xd2b48c // Tan
});

function spawnSmoke(x, z, intensity, isDirt) {
    // Only spawn sometimes to avoid overwhelming geometry
    if (Math.random() > 0.4) return;

    let mat = smokeMat;
    if (isDirt) mat = currentMapId === 'desert' ? desertSmokeMat : dirtSmokeMat;

    const p = new THREE.Mesh(smokeGeo, mat.clone());
    p.position.set(x, 0.5, z);
    // Random initial rotation
    p.rotation.z = Math.random() * Math.PI * 2;
    // Always face camera (billboarding)
    p.lookAt(camera.position);
    scene.add(p);

    smokeParticles.push({
        mesh: p,
        life: 1.0,
        scale: 1.0 + Math.random() * 0.5,
        velY: 0.02 + Math.random() * 0.03,
        velX: (Math.random() - 0.5) * 0.05,
        velZ: (Math.random() - 0.5) * 0.05
    });
}

// 9. Follow Camera
const idealOffset = new THREE.Vector3(0, 5, -12);

// 10. Main Game Loop
function gameLoop() {
    requestAnimationFrame(gameLoop);

    // Don't update physics if menu is open
    if (!uiOverlay.classList.contains('hidden') || !car) return;

    // Update Car
    const { lateralSpeed, forwardSpeed, isOnRoad } = car.update();

    const isBraking = keys.s || keys.ArrowDown;
    const handbrake = keys[" "];

    // Determine Skidmarks & Smoke
    if (Math.abs(lateralSpeed) > 0.1 || (isBraking && Math.abs(forwardSpeed) > 0.1) || (handbrake && Math.abs(forwardSpeed) > 0.1) || (!isOnRoad && Math.abs(forwardSpeed) > 0.2)) {

        const heading = car.heading;
        const rearDist = -1.5;
        const rwCenter = car.mesh.position.clone();
        rwCenter.x += Math.sin(heading) * rearDist;
        rwCenter.z += Math.cos(heading) * rearDist;

        const widthHalf = 1.15;
        const rightVec = new THREE.Vector3(Math.cos(heading), 0, -Math.sin(heading));

        const rwLeft = rwCenter.clone().sub(rightVec.clone().multiplyScalar(widthHalf));
        const rwRight = rwCenter.clone().add(rightVec.clone().multiplyScalar(widthHalf));

        let intensity = Math.abs(lateralSpeed) * 3;
        if (isBraking || handbrake) intensity += 0.5;
        if (!isOnRoad) intensity += 0.5;
        intensity = Math.min(0.8, intensity);

        // Don't add skidmarks on Neon map unless offroad (looks cleaner)
        if (currentMapId !== 'neon' || !isOnRoad) {
            addSkidmark(rwLeft.x, rwLeft.z, intensity, !isOnRoad);
            addSkidmark(rwRight.x, rwRight.z, intensity, !isOnRoad);
        }

        // Spawn smoke if intensity is high enough
        if (intensity > 0.3) {
            spawnSmoke(rwLeft.x, rwLeft.z, intensity, !isOnRoad);
            spawnSmoke(rwRight.x, rwRight.z, intensity, !isOnRoad);
        }
    }

    // Process old skidmarks
    for (let i = skidmarks.length - 1; i >= 0; i--) {
        skidmarks[i].life -= 0.003;
        if (skidmarks[i].life <= 0) {
            scene.remove(skidmarks[i].mesh);
            skidmarks[i].mesh.material.dispose();
            skidmarks.splice(i, 1);
        } else {
            skidmarks[i].mesh.material.opacity = skidmarks[i].life * 0.8;
        }
    }

    if (skidmarks.length > 800) {
        const removed = skidmarks.splice(0, 10);
        removed.forEach(sm => {
            scene.remove(sm.mesh);
            sm.mesh.material.dispose();
        });
    }

    // Process particles
    for (let i = smokeParticles.length - 1; i >= 0; i--) {
        let p = smokeParticles[i];
        p.life -= 0.02; // Smoke fades faster
        if (p.life <= 0) {
            scene.remove(p.mesh);
            p.mesh.material.dispose();
            smokeParticles.splice(i, 1);
        } else {
            p.mesh.position.y += p.velY;
            p.mesh.position.x += p.velX;
            p.mesh.position.z += p.velZ;
            p.scale += 0.05; // Expands as it rises
            p.mesh.scale.set(p.scale, p.scale, p.scale);
            p.mesh.material.opacity = p.life * 0.4;
            // Always face camera
            p.mesh.lookAt(camera.position);
        }
    }

    // Camera follow logic
    const currentOffset = idealOffset.clone();
    currentOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), car.heading);
    currentOffset.add(car.mesh.position);

    const currentSpeed = car.velocity.length();
    camera.fov = THREE.MathUtils.lerp(camera.fov, 60 + currentSpeed * 20, 0.05);
    camera.updateProjectionMatrix();

    camera.position.lerp(currentOffset, 0.15);

    const lookAhead = new THREE.Vector3(Math.sin(car.heading) * 12, 0, Math.cos(car.heading) * 12);
    const lookAtPos = car.mesh.position.clone().add(lookAhead);

    if (!camera.targetPos) camera.targetPos = lookAtPos.clone();
    camera.targetPos.lerp(lookAtPos, 0.15);
    camera.lookAt(camera.targetPos);

    if (currentMapId === 'neon') {
        pointLight.position.copy(car.mesh.position);
        pointLight.position.y += 20;
    }

    // Direct render call replaced with composer for post-processing bloom
    composer.render();

    // Draw Minimap
    drawMinimap();

    // Update Missions
    MissionManager.update();
}

// 11. Minimap Rendering
const minimapCanvas = document.getElementById('minimapCanvas');
const minimapCtx = minimapCanvas.getContext('2d');

function drawMinimap() {
    minimapCtx.clearRect(0, 0, minimapCanvas.width, minimapCanvas.height);

    // Track bounds based on trackPoints manually roughly:
    // X goes from -400 to 1200 => span 1600. Center is 400
    // Z goes from -400 to 600 => span 1000. Center is 100
    // To fit in 200x200 canvas with some padding:
    const scale = 200 / 1800;
    const offsetX = minimapCanvas.width / 2;
    const offsetZ = minimapCanvas.height / 2;

    // Draw Track Path (Navigation Line)
    minimapCtx.beginPath();
    minimapCtx.strokeStyle = 'rgba(0, 255, 204, 0.4)'; // Primary color glow
    minimapCtx.lineWidth = 4;
    minimapCtx.lineJoin = 'round';
    minimapCtx.lineCap = 'round';

    for (let i = 0; i <= numCurvePoints; i += 10) { // Step by 10 for performance, still looks smooth
        const pt = curvePoints[i];

        // Map 3d to 2d
        const mapX = offsetX + (pt.x - 400) * scale;
        const mapZ = offsetZ + (pt.z - 100) * scale;

        if (i === 0) minimapCtx.moveTo(mapX, mapZ);
        else minimapCtx.lineTo(mapX, mapZ);
    }
    minimapCtx.stroke();

    // Draw solid inner line for track
    minimapCtx.beginPath();
    minimapCtx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    minimapCtx.lineWidth = 1.5;
    for (let i = 0; i <= numCurvePoints; i += 10) {
        const pt = curvePoints[i];
        const mapX = offsetX + (pt.x - 400) * scale;
        const mapZ = offsetZ + (pt.z - 100) * scale;
        if (i === 0) minimapCtx.moveTo(mapX, mapZ);
        else minimapCtx.lineTo(mapX, mapZ);
    }
    minimapCtx.stroke();

    if (car && car.mesh) {
        // Draw Car Blip
        const carX = offsetX + (car.mesh.position.x - 400) * scale;
        const carZ = offsetZ + (car.mesh.position.z - 100) * scale;

        minimapCtx.save();
        minimapCtx.translate(carX, carZ);

        // Note: 2D canvas Y is down, 3D Z is forward/back. 
        // Need to rotate blip to match car's heading.
        // In 3D: heading 0 is +Z. rotating Y counter-clockwise.
        minimapCtx.rotate(-car.heading);

        // Draw an arrowhead 
        minimapCtx.beginPath();
        minimapCtx.moveTo(0, 6); // Tip pointing forward
        minimapCtx.lineTo(-4, -5);
        minimapCtx.lineTo(0, -2);
        minimapCtx.lineTo(4, -5);
        minimapCtx.closePath();

        minimapCtx.fillStyle = '#ff0055'; // Secondary color (red/pink)
        minimapCtx.fill();

        // Add a glow to the car blip
        minimapCtx.shadowColor = '#ff0055';
        minimapCtx.shadowBlur = 8;
        minimapCtx.fill();

        minimapCtx.restore();
    }

    // Draw Mission Checkpoints on Minimap
    MissionManager.checkpoints.forEach((cp, idx) => {
        if (!cp.active) return;
        const cpX = offsetX + (cp.mesh.position.x - 400) * scale;
        const cpZ = offsetZ + (cp.mesh.position.z - 100) * scale;

        minimapCtx.beginPath();
        minimapCtx.arc(cpX, cpZ, 3, 0, Math.PI * 2);
        minimapCtx.fillStyle = idx === MissionManager.currentCheckpointIndex ? '#00ffcc' : '#ffffff';
        minimapCtx.fill();
        if (idx === MissionManager.currentCheckpointIndex) {
            minimapCtx.shadowColor = '#00ffcc';
            minimapCtx.shadowBlur = 5;
            minimapCtx.fill();
        }
    });
}

// Start (Initial wait on UI overlay)
requestAnimationFrame(gameLoop);

// 12. Mission System
const MissionManager = {
    active: false,
    missionType: null, // 'drift' or 'race'
    score: 0,
    targetScore: 0,
    startTime: 0,
    timeLimit: 0,
    checkpoints: [],
    currentCheckpointIndex: 0,

    hudEl: document.getElementById('mission-hud'),
    titleEl: document.getElementById('mission-title'),
    scoreEl: document.getElementById('mission-score'),
    targetEl: document.getElementById('mission-target'),
    timerEl: document.getElementById('mission-timer'),

    startMission(type) {
        this.active = true;
        this.missionType = type;
        this.score = 0;
        this.startTime = Date.now();
        this.clearCheckpoints();

        this.hudEl.classList.remove('hidden');
        this.timerEl.classList.remove('urgent');

        if (type === 'drift') {
            this.titleEl.textContent = 'DRIFT CHALLENGE';
            this.targetScore = 1500;
            this.timeLimit = 45; // 45 seconds
            this.targetEl.innerText = this.targetScore;
        } else if (type === 'race') {
            this.titleEl.textContent = 'CHECKPOINT RACE';
            this.spawnCheckpoints(5);
            this.targetScore = this.checkpoints.length;
            this.timeLimit = 60; // 60 seconds
            this.targetEl.innerText = this.targetScore + ' CPs';
        }
    },

    spawnCheckpoints(count) {
        this.currentCheckpointIndex = 0;
        const step = Math.floor(numCurvePoints / count);

        const cpGeo = new THREE.CylinderGeometry(8, 8, 20, 16);
        const cpMat = new THREE.MeshBasicMaterial({ color: 0x00ffcc, transparent: true, opacity: 0.4, side: THREE.DoubleSide });

        for (let i = 1; i <= count; i++) {
            let pIndex = Math.min(i * step, numCurvePoints - 1);
            let pt = curvePoints[pIndex];

            const mesh = new THREE.Mesh(cpGeo, cpMat.clone());
            mesh.position.set(pt.x, 10, pt.z);
            scene.add(mesh);

            this.checkpoints.push({ mesh, active: true, index: pIndex });
        }

        // Highlight first checkpoint
        if (this.checkpoints.length > 0) {
            this.checkpoints[0].mesh.material.opacity = 0.8;
            this.checkpoints[0].mesh.material.color.setHex(0xff0055);
        }
    },

    clearCheckpoints() {
        this.checkpoints.forEach(cp => {
            scene.remove(cp.mesh);
            cp.mesh.geometry.dispose();
            cp.mesh.material.dispose();
        });
        this.checkpoints = [];
    },

    update() {
        if (!this.active || !car) return;

        const elapsed = (Date.now() - this.startTime) / 1000;
        const remaining = Math.max(0, this.timeLimit - elapsed);

        // Timer Format
        const mins = Math.floor(remaining / 60);
        const secs = Math.floor(remaining % 60);
        this.timerEl.innerText = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

        if (remaining < 10 && remaining > 0) {
            this.timerEl.classList.add('urgent');
        } else {
            this.timerEl.classList.remove('urgent');
        }

        // Time Up
        if (remaining <= 0) {
            this.failMission();
            return;
        }

        if (this.missionType === 'drift') {
            const { lateralSpeed, forwardSpeed, isOnRoad } = car.update(); // We technically re-calculate physics props here but it's okay for score
            if (Math.abs(lateralSpeed) > 0.1 && isOnRoad && Math.abs(forwardSpeed) > 0.2) {
                // Award points based on drift intensity
                this.score += Math.abs(lateralSpeed) * Math.abs(forwardSpeed) * 10;
            }
            this.scoreEl.innerText = Math.floor(this.score);

            if (this.score >= this.targetScore) {
                this.completeMission();
            }
        }
        else if (this.missionType === 'race') {
            this.scoreEl.innerText = this.currentCheckpointIndex + ' CPs';

            if (this.currentCheckpointIndex < this.checkpoints.length) {
                const currentCP = this.checkpoints[this.currentCheckpointIndex];

                // Spin checkpoints
                this.checkpoints.forEach(cp => cp.mesh.rotation.y += 0.05);

                const distSq = car.mesh.position.distanceToSquared(currentCP.mesh.position);
                // roughly 12 units radius
                if (distSq < 144) {
                    // Collected!
                    currentCP.active = false;
                    scene.remove(currentCP.mesh);
                    this.currentCheckpointIndex++;

                    // Highlight next
                    if (this.currentCheckpointIndex < this.checkpoints.length) {
                        const nextCP = this.checkpoints[this.currentCheckpointIndex];
                        nextCP.mesh.material.opacity = 0.8;
                        nextCP.mesh.material.color.setHex(0xff0055); // Red indicator for current target
                    } else {
                        // All collected
                        this.completeMission();
                    }
                }
            }
        }
    },

    completeMission() {
        this.active = false;

        let reward = 0;
        if (this.missionType === 'drift') reward = 250;
        else if (this.missionType === 'race') reward = 300;

        playerCoins += reward;
        localStorage.setItem('drift_coins', playerCoins);
        updateEconomyUI(); // keep UI in sync

        this.titleEl.textContent = `MISSION PASSED! +${reward} COINS`;
        this.titleEl.style.color = "#00ffcc";
        this.timerEl.innerText = "SUCCESS";
        this.timerEl.classList.remove('urgent');
        this.clearCheckpoints();

        setTimeout(() => this.hudEl.classList.add('hidden'), 3500);
    },

    failMission() {
        this.active = false;
        this.titleEl.textContent = "MISSION FAILED";
        this.titleEl.style.color = "#ff0000";
        this.timerEl.innerText = "TIME UP";
        this.timerEl.classList.remove('urgent');
        this.clearCheckpoints();

        setTimeout(() => this.hudEl.classList.add('hidden'), 3000);
    }
};
