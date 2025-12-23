import * as THREE from 'three';

// --- 基本設定 ---
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 2.2;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

// --- マウス管理 ---
const mouse = new THREE.Vector2(-100, -100);
const prevMouse = new THREE.Vector2(-100, -100);
let mouseSpeed = 0;
const raycaster = new THREE.Raycaster();

// --- パーティクル球体の作成 ---
const particleCount = 20000;
const radius = 1;
const geometry = new THREE.BufferGeometry();
const positions = new Float32Array(particleCount * 3);
const originals = new Float32Array(particleCount * 3);
const velocities = new Float32Array(particleCount * 3);

for (let i = 0; i < particleCount; i++) {
    const phi = Math.acos(-1 + (2 * i) / particleCount);
    const theta = Math.sqrt(particleCount * Math.PI) * phi;
    const x = radius * Math.sin(phi) * Math.cos(theta);
    const y = radius * Math.sin(phi) * Math.sin(theta);
    const z = radius * Math.cos(phi);
    positions[i*3] = x; positions[i*3+1] = y; positions[i*3+2] = z;
    originals[i*3] = x; originals[i*3+1] = y; originals[i*3+2] = z;
}

geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

// ★ 白色・高密度の設定
const material = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.006,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true
});

const points = new THREE.Points(geometry, material);
scene.add(points);

const hitSphere = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 32, 32),
    new THREE.MeshBasicMaterial({ visible: false })
);
scene.add(hitSphere);

// --- イベントリスナー ---
window.addEventListener('mousemove', (e) => {
    prevMouse.copy(mouse);
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    mouseSpeed = mouse.distanceTo(prevMouse);
});

// --- アニメーションループ ---
function animate() {
    requestAnimationFrame(animate);

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObject(hitSphere);
    const posAttr = geometry.attributes.position;
    const target = new THREE.Vector3();

    let hasIntersect = intersects.length > 0;
    if (hasIntersect) target.copy(intersects[0].point);

    for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        const curr = new THREE.Vector3(posAttr.array[i3], posAttr.array[i3+1], posAttr.array[i3+2]);
        const orig = new THREE.Vector3(originals[i3], originals[i3+1], originals[i3+2]);

        if (hasIntersect) {
            const dist = curr.distanceTo(target);
            if (dist < 0.4) {
                const force = (0.4 - dist) * (0.05 + mouseSpeed * 2);
                const dir = curr.clone().sub(target).normalize();
                velocities[i3] += dir.x * force;
                velocities[i3+1] += dir.y * force;
                velocities[i3+2] += dir.z * force;
            }
        }

        const restoreForce = 0.05;
        velocities[i3] += (orig.x - curr.x) * restoreForce;
        velocities[i3+1] += (orig.y - curr.y) * restoreForce;
        velocities[i3+2] += (orig.z - curr.z) * restoreForce;

        const friction = 0.9;
        velocities[i3] *= friction;
        velocities[i3+1] *= friction;
        velocities[i3+2] *= friction;

        posAttr.array[i3] += velocities[i3];
        posAttr.array[i3+1] += velocities[i3+1];
        posAttr.array[i3+2] += velocities[i3+2];
    }

    posAttr.needsUpdate = true;
    renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();