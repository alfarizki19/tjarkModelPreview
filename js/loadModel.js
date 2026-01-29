import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- SETUP DASAR ---
const canvasContainer = document.getElementById('canvas-container');

// 1. Scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffffff);

const camera = new THREE.PerspectiveCamera(50, canvasContainer.clientWidth / canvasContainer.clientHeight, 0.1, 1000);
camera.position.set(5, 5, 5);

// 2. Renderer (Append ke container, bukan body langsung)
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(canvasContainer.clientWidth, canvasContainer.clientHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
canvasContainer.appendChild(renderer.domElement);

// 3. Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enableZoom = false; 

// Custom Zoom Logic (tetap sama)
renderer.domElement.addEventListener('wheel', (e) => {
    e.preventDefault();
    const sensitivity = 0.05; 
    const delta = e.deltaY < 0 ? (1 - sensitivity) : (1 + sensitivity);
    camera.position.lerp(controls.target, 1 - delta);
    controls.update();
}, { passive: false });

renderer.domElement.addEventListener('mousedown', (e) => {
    if (e.button === 1) e.preventDefault();
}, { passive: false });

// 4. Lights
scene.add(new THREE.AmbientLight(0xffffff, 1.5));
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(10, 10, 10);
scene.add(sun);

// --- LOGIKA GANTI MODEL ---

const loader = new GLTFLoader();
let currentModel = null; // Variabel untuk menyimpan model yang sedang tampil

function switchModel(filename) {
    const loadingEl = document.getElementById('loading');
    loadingEl.style.display = 'block';
    loadingEl.innerText = 'Loading...';

    // 1. Hapus model lama jika ada
    if (currentModel) {
        scene.remove(currentModel);
        
        // Opsional: Bersihkan memori geometry/material jika perlu (untuk project besar)
        currentModel.traverse((child) => {
            if (child.isMesh) {
                child.geometry.dispose();
                if (child.material) child.material.dispose();
            }
        });
        currentModel = null;
    }

    // 2. Load model baru
    const path = `model/${filename}`; // Asumsi folder 'model/'
    
    loader.load(path, (gltf) => {
        currentModel = gltf.scene;
        scene.add(currentModel);
        
        // Auto-center camera ke model baru
        const box = new THREE.Box3().setFromObject(currentModel);
        const center = box.getCenter(new THREE.Vector3());
        controls.target.copy(center);
        
        // Opsional: Reset posisi kamera agar pas melihat objek baru
        // camera.position.set(center.x + 5, center.y + 5, center.z + 5);

        controls.update();
        loadingEl.style.display = 'none';
    }, 
    (xhr) => {
        if (xhr.total > 0) {
            const percent = Math.round(xhr.loaded / xhr.total * 100);
            loadingEl.innerText = `Loading ${percent}%`;
        }
    },
    (error) => {
        console.error("Error loading model:", error);
        loadingEl.innerText = "Gagal memuat model.";
    });
}

// --- EVENT LISTENERS TOMBOL ---
// Kita pasang event click ke tombol HTML
document.getElementById('btn-sauna').addEventListener('click', () => switchModel('saunaBuilding.glb'));
document.getElementById('btn-ofenA').addEventListener('click', () => switchModel('ofenA.glb'));
document.getElementById('btn-ofenB').addEventListener('click', () => switchModel('ofenB.glb'));

// --- INITIAL LOAD ---
// Load default model saat pertama kali buka
switchModel('saunaBuilding.glb');

// --- ANIMATION & RESIZE ---
function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
    // Ukuran sekarang mengikuti container, bukan window full
    const width = canvasContainer.clientWidth;
    const height = canvasContainer.clientHeight;
    
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
});

animate();