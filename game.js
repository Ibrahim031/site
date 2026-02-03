// === ИМПОРТ ФУНКЦИЙ ИЗ ДРУГИХ ФАЙЛОВ ===
// Функция spawnTree из tree.js
// (функция должна быть доступна глобально из tree.js)

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
scene.fog = new THREE.Fog(0x87CEEB, 50, 100);

// --- НАСТРОЙКИ ИГРЫ ---
let renderDistance = 9;
let fpsLimit = 60;
let fogEnabled = true;
let sensitivity = 100;
let viewBobbing = true;

const SETTINGS_KEY = 'gemicraft_settings';

function loadSettings() {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            if (parsed.renderDistance !== undefined) renderDistance = parsed.renderDistance;
            if (parsed.fpsLimit !== undefined) fpsLimit = parsed.fpsLimit;
            if (parsed.fogEnabled !== undefined) fogEnabled = parsed.fogEnabled;
            if (parsed.sensitivity !== undefined) sensitivity = parsed.sensitivity;
            if (parsed.viewBobbing !== undefined) viewBobbing = parsed.viewBobbing;
        } catch (e) { console.error('Ошибка загрузки настроек:', e); }
    }
}

function saveSettings() {
    const settings = {
        renderDistance,
        fpsLimit,
        fogEnabled,
        sensitivity,
        viewBobbing
    };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

// Загружаем настройки перед использованием
loadSettings();

function applySettings() {
    // Обновляем метки в UI
    const labelRD = document.getElementById('label-render-distance');
    if (labelRD) labelRD.textContent = `Render Distance: ${renderDistance}x${renderDistance}`;

    const labelFPS = document.getElementById('label-fps-limit');
    if (labelFPS) labelFPS.textContent = `Max FPS: ${fpsLimit}`;

    const labelSens = document.getElementById('label-sensitivity');
    if (labelSens) labelSens.textContent = `Sensitivity: ${sensitivity}%`;

    const btnFog = document.getElementById('btn-fog-toggle');
    if (btnFog) btnFog.textContent = `Fog: ${fogEnabled ? 'ON' : 'OFF'}`;

    const btnBobbing = document.getElementById('btn-bobbing-toggle');
    if (btnBobbing) btnBobbing.textContent = `View Bobbing: ${viewBobbing ? 'ON' : 'OFF'}`;

    // Применяем настройки к игре
    VIEW = Math.floor(renderDistance / 2);
    chunkTimer = 20; // Вызываем немедленное обновление чанков

    if (scene.fog) {
        if (fogEnabled) {
            scene.fog.near = 30;
            scene.fog.far = 150;
        } else {
            scene.fog.near = 10000;
            scene.fog.far = 100000;
        }
    }

    // Обновляем значения в слайдерах
    const sliderRD = document.getElementById('slider-render-distance');
    if (sliderRD) sliderRD.value = renderDistance;

    const sliderFPS = document.getElementById('slider-fps-limit');
    if (sliderFPS) sliderFPS.value = fpsLimit;

    const sliderSens = document.getElementById('slider-sensitivity');
    if (sliderSens) sliderSens.value = sensitivity;
}

function initSettingsUI() {
    // Render Distance
    const sliderRD = document.getElementById('slider-render-distance');
    if (sliderRD) {
        sliderRD.addEventListener('input', (e) => {
            renderDistance = parseInt(e.target.value);
            const label = document.getElementById('label-render-distance');
            if (label) label.textContent = `Render Distance: ${renderDistance}x${renderDistance}`;
        });
        sliderRD.addEventListener('change', () => {
            applySettings();
            saveSettings();
        });
    }

    // FPS Limit
    const sliderFPS = document.getElementById('slider-fps-limit');
    if (sliderFPS) {
        sliderFPS.addEventListener('input', (e) => {
            fpsLimit = parseInt(e.target.value);
            const label = document.getElementById('label-fps-limit');
            if (label) label.textContent = `Max FPS: ${fpsLimit}`;
        });
        sliderFPS.addEventListener('change', () => {
            applySettings();
            saveSettings();
        });
    }

    // Sensitivity
    const sliderSens = document.getElementById('slider-sensitivity');
    if (sliderSens) {
        sliderSens.addEventListener('input', (e) => {
            sensitivity = parseInt(e.target.value);
            const label = document.getElementById('label-sensitivity');
            if (label) label.textContent = `Sensitivity: ${sensitivity}%`;
        });
        sliderSens.addEventListener('change', () => {
            applySettings();
            saveSettings();
        });
    }

    // Fog Toggle
    const btnFog = document.getElementById('btn-fog-toggle');
    if (btnFog) {
        btnFog.addEventListener('click', () => {
            fogEnabled = !fogEnabled;
            applySettings();
            saveSettings();
        });
    }

    // Bobbing Toggle
    const btnBobbing = document.getElementById('btn-bobbing-toggle');
    if (btnBobbing) {
        btnBobbing.addEventListener('click', () => {
            viewBobbing = !viewBobbing;
            applySettings();
            saveSettings();
        });
    }

    applySettings();
}

// Инициализация UI настроек
document.addEventListener('DOMContentLoaded', initSettingsUI);

// === СИСТЕМА НЕБА ===
let gameTime = 6; // Время в часах (0-24) - начинаем с рассвета
const dayDuration = 120; // Длительность суток в секундах
const timeSpeed = 24 / dayDuration; // Скорость времени

// Источники света
let sunLight, moonLight, handLight, ambientLight;
let starsGroup;

// Цвета неба (более реалистичные)
const skyColors = {
    night: new THREE.Color(0x050510), // Очень тёмный синий, почти чёрный
    dawn: new THREE.Color(0xFF9A5C), // Тёплый оранжево-розовый рассвет
    day: new THREE.Color(0x87CEEB), // Небесно-голубой (реальный цвет неба)
    dusk: new THREE.Color(0xFF6B35)  // Тёплый оранжевый закат
};

// Функция инициализации неба
function initSky() {
    // Солнце (визуальный объект)
    const sunGeometry = new THREE.PlaneGeometry(20, 20);
    const sunMaterial = new THREE.MeshBasicMaterial({
        color: 0xFFD700,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 1,
        fog: false
    });
    const sun = new THREE.Mesh(sunGeometry, sunMaterial);
    sun.name = 'sun';
    scene.add(sun);

    // Луна (визуальный объект)
    const moonGeometry = new THREE.PlaneGeometry(15, 15);
    const moonMaterial = new THREE.MeshBasicMaterial({
        color: 0xE0E0E0,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        fog: false
    });
    const moon = new THREE.Mesh(moonGeometry, moonMaterial);
    moon.name = 'moon';
    scene.add(moon);

    // Солнечный свет (тёплый, как настоящее солнце)
    sunLight = new THREE.DirectionalLight(0xFFE4B5, 0.3); // Уменьшили яркость до 0.37
    sunLight.position.set(0, 100, 0); // Начальная позиция - над головой
    sunLight.castShadow = true; // Включаем тени
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 500;
    sunLight.shadow.camera.left = -100;
    sunLight.shadow.camera.right = 100;
    sunLight.shadow.camera.top = 100;
    sunLight.shadow.camera.bottom = -100;
    // Делаем тени светлее
    sunLight.shadow.darkness = 0; // Уменьшаем темноту теней (по умолчанию 0.5)
    scene.add(sunLight);

    // Лунный свет (холодный, синеватый)
    moonLight = new THREE.DirectionalLight(0x87CEEB, 0);
    moonLight.position.set(0, -100, 0); // Начальная позиция - под землёй
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.width = 1024;
    moonLight.shadow.mapSize.height = 1024;
    moonLight.shadow.camera.near = 0.5;
    moonLight.shadow.camera.far = 500;
    moonLight.shadow.camera.left = -100;
    moonLight.shadow.camera.right = 100;
    moonLight.shadow.camera.top = 100;
    moonLight.shadow.camera.bottom = -100;
    scene.add(moonLight);

    // Ambient light для блоков (более холодный, как в реальности)
    ambientLight = new THREE.AmbientLight(0x6B8FFF, 0.3); // Холодный синеватый ambient
    ambientLight.name = 'ambientLight';
    scene.add(ambientLight);

    // Свет для руки игрока
    handLight = new THREE.PointLight(0xFFFFFF, 0.5, 10);
    scene.add(handLight);

    // Звезды
    starsGroup = new THREE.Group();
    const starGeometry = new THREE.BufferGeometry();
    const starCount = 300;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
        const radius = 300 + Math.random() * 100;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;

        positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = radius * Math.cos(phi);
        positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

        const brightness = 0.5 + Math.random() * 0.5;
        colors[i * 3] = brightness;
        colors[i * 3 + 1] = brightness;
        colors[i * 3 + 2] = brightness;
    }

    starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const starMaterial = new THREE.PointsMaterial({
        size: 2,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        fog: false
    });

    const stars = new THREE.Points(starGeometry, starMaterial);
    stars.name = 'stars';
    starsGroup.add(stars);
    scene.add(starsGroup);

    // Вычисляем начальный цвет неба на основе gameTime
    let initialColor, initialFogColor;

    if (gameTime < 5) {
        initialColor = skyColors.night;
        initialFogColor = skyColors.night;
    } else if (gameTime < 7) {
        const t = (gameTime - 5) / 2;
        initialColor = new THREE.Color().lerpColors(skyColors.night, skyColors.dawn, t);
        initialFogColor = new THREE.Color().lerpColors(skyColors.night, skyColors.dawn, t);
    } else if (gameTime < 17) {
        initialColor = skyColors.day;
        initialFogColor = skyColors.day;
    } else if (gameTime < 19) {
        const t = (gameTime - 17) / 2;
        initialColor = new THREE.Color().lerpColors(skyColors.day, skyColors.dusk, t);
        initialFogColor = new THREE.Color().lerpColors(skyColors.day, skyColors.dusk, t);
    } else {
        const t = (gameTime - 19) / 5;
        initialColor = new THREE.Color().lerpColors(skyColors.dusk, skyColors.night, t);
        initialFogColor = new THREE.Color().lerpColors(skyColors.dusk, skyColors.night, t);
    }

    // Начальное состояние неба
    scene.background = initialColor;
    scene.fog.color = initialFogColor;
    if (fogEnabled) {
        scene.fog.near = 30; // Ближе для более плотного тумана
        scene.fog.far = 150; // Дальше для более плавного перехода
    } else {
        scene.fog.near = 10000;
        scene.fog.far = 100000;
    }

    // Устанавливаем начальное освещение на основе gameTime
    const sunAngle = (gameTime / 24) * Math.PI * 2;
    const sunX = Math.cos(sunAngle) * 200;
    const sunY = Math.sin(sunAngle) * 100 + 50;
    const sunIntensity = Math.max(0, sunY / 100);
    sunLight.intensity = sunIntensity * 0.9;
    sunLight.position.set(sunX, sunY, 0);

    // Цвет солнца в зависимости от времени
    if (gameTime >= 5 && gameTime < 7) {
        sunLight.color.setHex(0xFFA500);
    } else if (gameTime >= 7 && gameTime < 17) {
        sunLight.color.setHex(0xFFFFE0);
    } else if (gameTime >= 17 && gameTime < 19) {
        sunLight.color.setHex(0xFF8C42);
    } else {
        sunLight.color.setHex(0x404040);
    }

    const moonAngle = ((gameTime - 12) / 24) * Math.PI * 2;
    const moonX = Math.cos(moonAngle) * 200;
    const moonY = Math.sin(moonAngle) * 100 + 50;
    const moonIntensity = Math.max(0, moonY / 100);
    moonLight.intensity = moonIntensity * 0.3;
    moonLight.position.set(moonX, moonY, 0);

    // Ambient light - более реалистичный с ambient occlusion эффектом
    const baseAmbient = 0.18; // Базовый ambient (минимум) - увеличим для светлых теней
    const dayAmbient = 0.45;   // Дневной ambient (максимум) - увеличим для светлых теней
    const ambientIntensity = baseAmbient + (sunIntensity * (dayAmbient - baseAmbient));
    ambientLight.intensity = Math.min(ambientIntensity, dayAmbient);

    // Плавные переходы для начального освещения
    sunLight.intensity = 0; // Начинаем с темноты
    moonLight.intensity = 0;
    ambientLight.intensity = 0.1;

    console.log('Sky system initialized - starting at time:', gameTime);
}

// Функция обновления неба
function updateSky() {
    // Обновляем игровое время
    gameTime += timeSpeed * 0.016;
    if (gameTime >= 24) gameTime = 0;

    // Получаем объекты
    const sun = scene.getObjectByName('sun');
    const moon = scene.getObjectByName('moon');
    const stars = scene.getObjectByName('stars');

    // Позиции солнца и луны (движение слева направо по горизонту)
    const sunAngle = (gameTime / 24) * Math.PI * 2 - Math.PI / 2;
    const moonAngle = ((gameTime - 12) / 24) * Math.PI * 2 - Math.PI / 2;

    const sunRadius = 200;
    // Солнце движется слева направо (X), поднимается и опускается (Y), остаётся на одной глубине (Z)
    const sunX = Math.cos(sunAngle) * sunRadius;
    const sunY = Math.sin(sunAngle) * 100 + 50; // +50 чтобы солнце было выше
    const sunZ = 0; // Фиксированная глубина

    const moonRadius = 200;
    // Луна движется слева направо (X), поднимается и опускается (Y), остаётся на одной глубине (Z)
    const moonX = Math.cos(moonAngle) * moonRadius;
    const moonY = Math.sin(moonAngle) * 100 + 50; // +50 чтобы луна была выше
    const moonZ = 0; // Фиксированная глубина

    // Плавное обновление позиций для избежания резких скачков
    const currentSunPos = sunLight.position;
    const targetSunPos = new THREE.Vector3(sunX, sunY, sunZ);
    currentSunPos.lerp(targetSunPos, 0.1);

    const currentMoonPos = moonLight.position;
    const targetMoonPos = new THREE.Vector3(moonX, moonY, moonZ);
    currentMoonPos.lerp(targetMoonPos, 0.1);

    // Обновление солнца
    if (sun) {
        sun.position.copy(currentSunPos);
        sun.lookAt(0, 0, 0);
        sun.visible = sunY > -20;
        sun.material.opacity = Math.max(0, (sunY + 20) / 40);
    }

    // Обновление луны
    if (moon) {
        moon.position.copy(currentMoonPos);
        moon.lookAt(0, 0, 0);
        moon.visible = moonY > -20;
        moon.material.opacity = Math.max(0, (moonY + 20) / 40);
    }

    // Освещение (более реалистичное)
    const sunIntensity = Math.max(0, sunY / 100);
    // Плавное изменение интенсивности солнца (от 0 до 0.9)
    const targetSunIntensity = sunIntensity * 0.9;
    sunLight.intensity += (targetSunIntensity - sunLight.intensity) * 0.1; // Плавный переход
    sunLight.position.copy(currentSunPos);

    // Цвет солнца меняется в зависимости от времени (утро/день/вечер)
    let targetSunColor = 0x404040; // По умолчанию ночь
    if (gameTime >= 5 && gameTime < 7) {
        targetSunColor = 0xFFA500; // Рассвет - тёплый оранжевый
    } else if (gameTime >= 7 && gameTime < 17) {
        targetSunColor = 0xFFFFE0; // День - белый/жёлтый
    } else if (gameTime >= 17 && gameTime < 19) {
        targetSunColor = 0xFF8C42; // Закат - тёплый оранжевый
    }
    // Плавный переход цвета
    const currentColor = sunLight.color.getHex();
    if (currentColor !== targetSunColor) {
        const current = new THREE.Color(currentColor);
        const target = new THREE.Color(targetSunColor);
        current.lerp(target, 0.05);
        sunLight.color.copy(current);
    }

    const moonIntensity = Math.max(0, moonY / 100);
    const targetMoonIntensity = moonIntensity * 0.3;
    moonLight.intensity += (targetMoonIntensity - moonLight.intensity) * 0.1; // Плавный переход
    moonLight.position.copy(currentMoonPos);

    // Ambient light - более реалистичный с ambient occlusion эффектом
    // Днём: холодный синеватый ambient (как рассеянное небесное свечение)
    // Ночью: очень тёмный
    // Добавляем эффект ambient occlusion - в тени (ночь) ambient темнее
    const baseAmbient = 0.18; // Базовый ambient (минимум) - увеличим для светлых теней
    const dayAmbient = 0.45;   // Дневной ambient (максимум) - увеличим для светлых теней
    const ambientIntensity = baseAmbient + (sunIntensity * (dayAmbient - baseAmbient));
    const targetAmbientIntensity = Math.min(ambientIntensity, dayAmbient);
    ambientLight.intensity += (targetAmbientIntensity - ambientLight.intensity) * 0.1; // Плавный переход

    // Цвет неба
    let targetColor, targetFogColor;

    if (gameTime < 5) {
        targetColor = skyColors.night;
        targetFogColor = skyColors.night;
    } else if (gameTime < 7) {
        const t = (gameTime - 5) / 2;
        targetColor = new THREE.Color().lerpColors(skyColors.night, skyColors.dawn, t);
        targetFogColor = new THREE.Color().lerpColors(skyColors.night, skyColors.dawn, t);
    } else if (gameTime < 17) {
        targetColor = skyColors.day;
        targetFogColor = skyColors.day;
    } else if (gameTime < 19) {
        const t = (gameTime - 17) / 2;
        targetColor = new THREE.Color().lerpColors(skyColors.day, skyColors.dusk, t);
        targetFogColor = new THREE.Color().lerpColors(skyColors.day, skyColors.dusk, t);
    } else {
        const t = (gameTime - 19) / 5;
        targetColor = new THREE.Color().lerpColors(skyColors.dusk, skyColors.night, t);
        targetFogColor = new THREE.Color().lerpColors(skyColors.dusk, skyColors.night, t);
    }

    // Плавные переходы неба и тумана
    scene.background.lerp(targetColor, 0.03);
    scene.fog.color.lerp(targetFogColor, 0.03);

    // Звезды
    if (stars) {
        const isNight = sunY < 0;
        const starOpacity = isNight ? Math.min(1, Math.abs(sunY) / 50) : 0;
        stars.material.opacity = starOpacity;
    }

    // Свет руки игрока
    const handDistance = 1.5;
    const handDirection = new THREE.Vector3();
    camera.getWorldDirection(handDirection);
    handLight.position.copy(camera.position).add(handDirection.multiplyScalar(handDistance));

    if (gameTime >= 6 && gameTime <= 18) {
        handLight.color.setHex(0xFFD700);
        handLight.intensity = 0.3;
    } else {
        handLight.color.setHex(0x6B8FFF);
        handLight.intensity = 0.5;
    }

    // Отображение времени в консоли (каждую секунду)
    if (Math.floor(gameTime * 100) % 100 === 0) {
        const hours = Math.floor(gameTime);
        const minutes = Math.floor((gameTime - hours) * 60);
        console.log(`Время: ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`);
    }
}

// Вспомогательные функции
function getCurrentGameHour() { return gameTime; }
function setGameTime(hour) { gameTime = hour % 24; }
function isDayTime() {
    const sun = scene.getObjectByName('sun');
    return sun ? sun.position.y > 0 : false;
}
function getSunIntensity() {
    const sun = scene.getObjectByName('sun');
    return sun ? Math.max(0, sun.position.y / 100) : 0;
}
function getMoonIntensity() {
    const moon = scene.getObjectByName('moon');
    return moon ? Math.max(0, moon.position.y / 100) : 0;
}

// ОПТИМИЗАЦИЯ: Отключаем сглаживание для FPS и пиксельного стиля
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
let canvas = document.getElementById('game-canvas');
if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'game-canvas';
    document.body.appendChild(canvas);
}
const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: false,
    powerPreference: "high-performance"
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; // Включаем тени
renderer.shadowMap.type = THREE.PCFSoftShadowMap; // Мягкие тени
renderer.shadowMap.autoUpdate = true; // Автоматическое обновление теней
renderer.shadowMap.needsUpdate = true; // Нужно обновление теней

const controls = new THREE.PointerLockControls(camera, document.body);
controls.enabled = false; // Отключаем встроенный обработчик поворота

// Кастомный обработчик поворота с учетом чувствительности
document.addEventListener('mousemove', (e) => {
    if (controls.isLocked) {
        const sens = sensitivity / 100;
        camera.rotation.order = 'YXZ';
        camera.rotation.y -= e.movementX * 0.002 * sens;
        camera.rotation.x -= e.movementY * 0.002 * sens;
        camera.rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, camera.rotation.x));
    }
});
const blocker = document.getElementById('blocker');
const btnPlay = document.getElementById('btn-play');
const btnOptions = document.getElementById('btn-options');
const btnOptionsDone = document.getElementById('btn-options-done');
const mainMenu = document.getElementById('main-menu');
const optionsMenu = document.getElementById('options-menu');

// Список фраз для сплэш-текста
const splashes = ["Now with Three.js!", "GemiCraft!", "Better than Bedrock?", "Pixel Perfect!", "100% JS!"];
const splashEl = document.getElementById('splash-text');
if(splashEl) splashEl.textContent = splashes[Math.floor(Math.random() * splashes.length)];

// Запуск игры только через кнопку Play
btnPlay.addEventListener('click', (e) => {
    e.stopPropagation();
    controls.lock();
    if (audioCtx.state === 'suspended') audioCtx.resume();
});

// Логика меню настроек
btnOptions.addEventListener('click', (e) => {
    e.stopPropagation();
    mainMenu.style.display = 'none';
    optionsMenu.style.display = 'flex';
});

btnOptionsDone.addEventListener('click', (e) => {
    e.stopPropagation();
    optionsMenu.style.display = 'none';
    mainMenu.style.display = 'flex';
});

controls.addEventListener('lock', () => {
    blocker.style.display = 'none';
});
controls.addEventListener('unlock', () => {
    blocker.style.display = 'flex';
});

// --- ЗВУКОВОЙ ДВИЖОК (ЛОКАЛЬНЫЕ СЭМПЛЫ) ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const soundBuffers = {};

// Ссылки на локальные звуки из папки sound/
const soundURLs = {
    grass_step: 'sound/dirt_wallking.mp3',
    stone_step: 'sound/dirt_wallking.mp3', // Шаги по камню (заглушка)
    wood_step: 'sound/dirt_wallking.mp3',  // Шаги по дереву (заглушка)
    sand_step: 'sound/sand_wallking.mp3',
    grass_break: 'sound/dirt_breaking.mp3',
    stone_break: 'sound/stone_breaking.mp3',
    wood_break: 'sound/all_wood_breaking.mp3',
    bedrock_break: 'sound/Bedrock.mp3',
    build: 'https://raw.githubusercontent.com/ozboware/Minecraft-Sounds/master/random_pop.ogg' // Оставляем CDN или можно заменить на другой
};

// Состояние звуков для отслеживания воспроизведения
const soundState = {
    isPlaying: false,
    currentSound: null,
    soundEndTime: 0
};

// Загрузка звуков
async function loadSounds() {
    for (const [key, url] of Object.entries(soundURLs)) {
        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const buf = await res.arrayBuffer();
            soundBuffers[key] = await audioCtx.decodeAudioData(buf);
            console.log(`Звук загружен: ${key}`);
        } catch(e) { console.warn('Не удалось загрузить звук:', key, e); }
    }
}
loadSounds();

function playSound(type) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    if (!soundBuffers[type]) {
        console.warn(`Звук не найден: ${type}`);
        return;
    }

    // Проверяем, воспроизводится ли уже звук шагов
    if (type.includes('step') && soundState.isPlaying && soundState.currentSound === type) {
        // Если звук шагов уже играет, не запускаем новый
        return;
    }

    const src = audioCtx.createBufferSource();
    src.buffer = soundBuffers[type];

    // Вариативность питча (как в Minecraft: от 0.9 до 1.1)
    src.playbackRate.value = 0.9 + Math.random() * 0.2;

    const gain = audioCtx.createGain();
    // Громкость: шаги тише
    gain.gain.value = type.includes('step') ? 0.2 : 0.4;

    src.connect(gain);
    gain.connect(audioCtx.destination);

    // Обновляем состояние звука
    if (type.includes('step')) {
        soundState.isPlaying = true;
        soundState.currentSound = type;
        // Рассчитываем время окончания звука (длительность в секундах)
        soundState.soundEndTime = audioCtx.currentTime + soundBuffers[type].duration;
    }

    // Сбрасываем состояние после завершения звука шагов
    src.onended = () => {
        if (type.includes('step') && soundState.currentSound === type) {
            soundState.isPlaying = false;
            soundState.currentSound = null;
            soundState.soundEndTime = 0;
        }
    };

    src.start(0);
    console.log(`Воспроизведен звук: ${type}`);
}

function getSoundType(blockId) {
    if ([0, 1, 4].includes(blockId)) return 'grass'; // Трава, земля, листья
    if (blockId === 2) return 'stone';               // Камень
    if (blockId === 6) return 'bedrock';             // Бедрок
    if ([3, 5].includes(blockId)) return 'wood';     // Дерево, доски
    return 'grass';
}

// --- ГЕНЕРАТОР ТЕКСТУР ---
function createTexture(type) {
    const cvs = document.createElement('canvas');
    cvs.width = 64; cvs.height = 64;
    const ctx = cvs.getContext('2d');

    const drawNoise = (colorHex) => {
        ctx.fillStyle = colorHex; ctx.fillRect(0,0,64,64);
        for(let i=0; i<400; i++) {
            ctx.fillStyle = Math.random()<0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)';
            ctx.fillRect(Math.random()*64, Math.random()*64, 4, 4);
        }
    };

    if(type === 'grass_top') {
        drawNoise('#5da130');
        ctx.fillStyle = '#4b8b25'; ctx.fillRect(10,10,15,15); ctx.fillRect(40,30,10,10);
    } else if(type === 'grass_side') {
        drawNoise('#795548');
        ctx.fillStyle = '#5da130'; ctx.fillRect(0,0,64,20);
        for(let i=0; i<10; i++) ctx.fillRect(i*8, 15, 4, 8);
    } else if(type === 'dirt') {
        drawNoise('#795548');
    } else if(type === 'stone') {
        drawNoise('#9e9e9e');
        ctx.fillStyle='#7e7e7e'; ctx.fillRect(10,10,10,5); ctx.fillRect(30,40,15,8);
    } else if(type === 'wood_side') {
        drawNoise('#5d4037');
        ctx.fillStyle = '#3e2723'; for(let i=0; i<8; i++) ctx.fillRect(i*10, 0, 4, 64);
    } else if(type === 'wood_top') {
        drawNoise('#bcaaa4');
        ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(32,32,25,0,6.28); ctx.stroke();
        ctx.beginPath(); ctx.arc(32,32,15,0,6.28); ctx.stroke();
    } else if(type === 'leaves') {
        drawNoise('#388e3c');
        ctx.fillStyle = '#2e7d32';
        for(let i=0;i<20;i++) ctx.fillRect(Math.random()*50, Math.random()*50, 8, 8);
    } else if(type === 'planks') {
        drawNoise('#e0c097');
        ctx.fillStyle = '#8d6e63'; ctx.fillRect(0, 20, 64, 2); ctx.fillRect(0, 42, 64, 2);
    } else if(type === 'sticks') {
        ctx.clearRect(0,0,64,64);
        ctx.fillStyle = '#4e342e';
        ctx.fillRect(28, 10, 8, 44);
    } else if(type === 'workbench') {
        drawNoise('#8d6e63');
        ctx.fillStyle = '#5d4037';
        ctx.fillRect(0, 0, 64, 8); ctx.fillRect(0, 56, 64, 8);
        ctx.fillRect(0, 0, 8, 64); ctx.fillRect(56, 0, 8, 64);
        ctx.fillStyle = '#4e342e';
        ctx.fillRect(15, 15, 34, 34);
    } else if(type === 'wooden_pickaxe') {
        ctx.clearRect(0,0,64,64);
        ctx.fillStyle = '#4e342e'; ctx.fillRect(30, 25, 4, 35); // stick
        ctx.fillStyle = '#8d6e63'; ctx.fillRect(10, 10, 44, 8); // head top
        ctx.fillRect(10, 18, 8, 8); ctx.fillRect(46, 18, 8, 8); // head sides
    } else if(type === 'bedrock') {
        ctx.fillStyle = '#222'; ctx.fillRect(0,0,64,64);
        for(let i=0; i<100; i++) {
            ctx.fillStyle = Math.random()>0.5 ? '#555' : '#000';
            ctx.fillRect(Math.random()*60, Math.random()*60, 8, 8);
        }
    }

    const tex = new THREE.CanvasTexture(cvs);
    tex.magFilter = THREE.NearestFilter;
    return tex;
}

const m_grassTop = new THREE.MeshLambertMaterial({ map: createTexture('grass_top'), receiveShadow: true, castShadow: true });
const m_grassSide = new THREE.MeshLambertMaterial({ map: createTexture('grass_side'), receiveShadow: true, castShadow: true });
const m_dirt = new THREE.MeshLambertMaterial({ map: createTexture('dirt'), receiveShadow: true, castShadow: true });
const m_stone = new THREE.MeshLambertMaterial({ map: createTexture('stone'), receiveShadow: true, castShadow: true });
const m_woodSide = new THREE.MeshLambertMaterial({ map: createTexture('wood_side'), receiveShadow: true, castShadow: true });
const m_woodTop = new THREE.MeshLambertMaterial({ map: createTexture('wood_top'), receiveShadow: true, castShadow: true });
const m_leaves = new THREE.MeshLambertMaterial({ map: createTexture('leaves'), transparent:true, opacity:0.95, receiveShadow: true, castShadow: true });
const m_planks = new THREE.MeshLambertMaterial({ map: createTexture('planks'), receiveShadow: true, castShadow: true });
const m_bedrock = new THREE.MeshLambertMaterial({ map: createTexture('bedrock'), receiveShadow: true, castShadow: true });

// Глобальная константа для названий текстур блоков для UI
const BLOCK_TEXTURE_NAMES = [
    'grass_side', 'dirt', 'stone', 'wood_side', 'leaves', 'planks', 'bedrock',
    'sticks', 'workbench', 'wooden_pickaxe'
];

// Глобальный объект для свойств предметов (например, максимальный размер стака)
const ITEM_PROPERTIES = {
    0: { stackSize: 64, name: 'Трава' },
    1: { stackSize: 64, name: 'Земля' },
    2: { stackSize: 64, name: 'Камень' },
    3: { stackSize: 64, name: 'Дерево' },
    4: { stackSize: 64, name: 'Листва' },
    5: { stackSize: 64, name: 'Доски' },
    6: { stackSize: 1, name: 'Бедрок' },
    7: { stackSize: 64, name: 'Палки' },
    8: { stackSize: 64, name: 'Верстак' },
    9: { stackSize: 1, name: 'Деревянная кирка' }
};

function getItemMaxStackSize(type) {
    // Возвращает maxStackSize для данного типа, по умолчанию 64, если не найдено.
    return ITEM_PROPERTIES[type] && ITEM_PROPERTIES[type].stackSize !== undefined ? ITEM_PROPERTIES[type].stackSize : 64;
}


// === СИСТЕМА КРАФТА ===
const CRAFTING_RECIPES = [
    {
        input: [3], // Бревно -> Доски
        output: { type: 5, count: 4 },
        isShaped: false
    },
    {
        input: [5, 5], // 2 Доски -> Палки (в любом месте)
        output: { type: 7, count: 4 },
        isShaped: false
    },
    {
        input: [5, 5, 5, 5], // 4 Доски (2x2) -> Верстак
        output: { type: 8, count: 1 },
        isShaped: true
    },
    // Рецепт для 3x3 (Кирка) - будет работать, если передать 9 ячеек
    {
        input: [5, 5, 5, null, 7, null, null, 7, null],
        output: { type: 9, count: 1 },
        isShaped: true
    }
];

let craftingSlots = Array(9).fill(null).map(() => ({ type: null, count: 0 }));
let craftingResult = { type: null, count: 0 };

function checkCrafting(gridItems) {
    // gridItems - массив ID предметов (числа или null)
    for (const recipe of CRAFTING_RECIPES) {
        if (recipe.isShaped) {
            if (gridItems.length !== recipe.input.length) continue;
            let match = true;
            for (let i = 0; i < gridItems.length; i++) {
                const item = gridItems[i] === null ? null : Number(gridItems[i]);
                if (item !== recipe.input[i]) {
                    match = false;
                    break;
                }
            }
            if (match) return recipe.output;
        } else {
            const recipeInput = [...recipe.input].sort();
            const currentInput = gridItems.filter(x => x !== null).map(Number).sort();
            if (recipeInput.length !== currentInput.length) continue;
            let match = true;
            for (let i = 0; i < recipeInput.length; i++) {
                if (recipeInput[i] !== currentInput[i]) {
                    match = false;
                    break;
                }
            }
            if (match) return recipe.output;
        }
    }
    return null;
}

function initCraftingUI() {
    const grid = document.getElementById('crafting-grid');
    const isWorkbench = grid.classList.contains('grid-3x3');
    const size = isWorkbench ? 9 : 4;

    grid.innerHTML = '';
    for (let i = 0; i < size; i++) {
        const slot = document.createElement('div');
        slot.className = 'slot crafting-slot';
        slot.dataset.index = i;
        slot.innerHTML = '<div class="icon"></div><div class="count"></div>';
        grid.appendChild(slot);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initCraftingUI();

    const btnToggle = document.getElementById('btn-toggle-crafting');
    if (btnToggle) {
        btnToggle.addEventListener('click', () => {
            const grid = document.getElementById('crafting-grid');
            if (grid.classList.contains('grid-2x2')) {
                grid.classList.remove('grid-2x2');
                grid.classList.add('grid-3x3');
            } else {
                grid.classList.remove('grid-3x3');
                grid.classList.add('grid-2x2');
            }
            initCraftingUI();
            updateCrafting();
        });
    }
});

function updateCrafting() {
    const grid = document.getElementById('crafting-grid');
    if (!grid) return;
    const isWorkbench = grid.classList.contains('grid-3x3');
    const size = isWorkbench ? 9 : 4;
    const items = craftingSlots.slice(0, size).map(s => s.type);
    const result = checkCrafting(items);

    if (result) {
        craftingResult = { ...result };
    } else {
        craftingResult = { type: null, count: 0 };
    }
    updateInventoryUI();
}

function onCraftResultClick() {
    if (craftingResult.type === null) return;

    // Добавляем результат в инвентарь
    if (inventory.addItem(craftingResult.type, craftingResult.count)) {
        playSound('build');

        // Уменьшаем количество ингредиентов
        const isWorkbench = document.getElementById('crafting-grid').classList.contains('grid-3x3');
        const size = isWorkbench ? 9 : 4;

        for (let i = 0; i < size; i++) {
            if (craftingSlots[i].type !== null) {
                craftingSlots[i].count--;
                if (craftingSlots[i].count <= 0) {
                    craftingSlots[i].type = null;
                }
            }
        }

        updateCrafting();
    }
}

// === СИСТЕМА ИНВЕНТАРЯ ===
class Inventory {
    constructor(slotCount = 36) { // 27 инвентарь + 9 хотбар
        this.slots = Array(slotCount).fill(null).map(() => ({ type: null, count: 0 }));
        this.hotbarSize = 9;
        this.activeSlot = 0;
    }

    addItem(type, count = 1) {
        let remainingCount = count;
        const maxStackSize = getItemMaxStackSize(type);
        const activeHotbarSlotIndex = 27 + this.activeSlot;

        // --- 1. Приоритет стака: Поиск существующих неполных стаков по всему инвентарю ---
        // Сначала по хотбару
        for (let i = 27; i < this.slots.length; i++) {
            const slot = this.slots[i];
            if (slot.type === type && slot.count < maxStackSize) {
                const canAdd = maxStackSize - slot.count;
                const toAdd = Math.min(canAdd, remainingCount);
                slot.count += toAdd;
                remainingCount -= toAdd;
                if (remainingCount === 0) return true;
            }
        }
        // Затем по основному инвентарю
        for (let i = 0; i < 27; i++) {
            const slot = this.slots[i];
            if (slot.type === type && slot.count < maxStackSize) {
                const canAdd = maxStackSize - slot.count;
                const toAdd = Math.min(canAdd, remainingCount);
                slot.count += toAdd;
                remainingCount -= toAdd;
                if (remainingCount === 0) return true;
            }
        }

        // --- 2. Новый предмет: Если осталось, пытаемся положить в активную ячейку (если она пуста) ---
        if (remainingCount > 0) {
            const slot = this.slots[activeHotbarSlotIndex];
            if (slot.type === null) {
                const toAdd = Math.min(maxStackSize, remainingCount);
                slot.type = type;
                slot.count = toAdd;
                remainingCount -= toAdd;
                if (remainingCount === 0) return true;
            }
        }

        // --- 3. Запасной вариант: Если осталось, ищем первую пустую ячейку по всему инвентарю ---
        // Сначала по хотбару (кроме активного, если он был только что проверен и занят)
        for (let i = 27; i < this.slots.length; i++) {
            // Если активный слот не был пуст на шаге 2, то он будет пропущен здесь, если он неактивен.
            // Но в данном случае, если он занят, то он не будет null, и условие slot.type === null его пропустит.
            const slot = this.slots[i];
            if (slot.type === null) {
                const toAdd = Math.min(maxStackSize, remainingCount);
                slot.type = type;
                slot.count = toAdd;
                remainingCount -= toAdd;
                if (remainingCount === 0) return true;
            }
        }
        // Затем по основному инвентарю
        for (let i = 0; i < 27; i++) {
            const slot = this.slots[i];
            if (slot.type === null) {
                slot.type = type;
                slot.count = Math.min(remainingCount, maxStackSize);
                remainingCount -= slot.count;
                if (remainingCount === 0) return true;
            }
        }

        // Возвращаем true, если все предметы были добавлены, иначе false
        return remainingCount === 0;
    }

    removeItem(slotIndex, count = 1) {
        if (slotIndex < 0 || slotIndex >= this.slots.length) return false;
        const slot = this.slots[slotIndex];
        if (slot.type === null || slot.count < count) return false;
        slot.count -= count;
        if (slot.count === 0) slot.type = null;
        return true;
    }

    getActiveItem() {
        // Активный слот — в зоне хотбара, который мы разместили в конце массива (индексы 27..35)
        const slotIndex = 27 + this.activeSlot;
        const slot = this.slots[slotIndex];
        return slot && slot.type !== null ? { type: slot.type, count: slot.count, slotIndex } : null;
    }

    setActiveSlot(index) {
        if (index >= 0 && index < this.hotbarSize) {
            this.activeSlot = index;
            updateHotbarUI();
        }
    }
}

// === СИСТЕМА ДРОПА ПРЕДМЕТОВ ===
class DroppedItem {
    constructor(type, x, y, z, count = 1) {
        this.type = type;
        this.count = count;
        this.lifetime = 300000; // 5 минут жизни
        this.createdTime = Date.now();

        // 1. МЕСТО ПОЯВЛЕНИЯ: Точно в центре сломанного блока
        this.spawnPos = new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5);

        // 2. ФИЗИКА: Начальная скорость - только вниз (без разлета в стороны)
        this.velocity = new THREE.Vector3(0, -0.05, 0);

        // Настройки анимации
        this.rotationSpeed = 0.02 + Math.random() * 0.01;
        this.bobbingAmplitude = 0.05; // Амплитуда покачивания (уменьшена для плавности)
        this.bobbingSpeed = 0.0005;   // Скорость покачивания (замедлена для плавности)
        this.bobbingOffset = Math.random() * Math.PI * 2; // Случайное смещение для разнообразия

        this.isAttracting = false; // Режим магнита
        this.spawnTime = Date.now(); // Время создания для мягкого появления
        this.mesh = null;
        this.createMesh();
    }

    createMesh() {
        // Размер блока 0.25 (четверть от обычного блока 1x1x1)
        const geometry = new THREE.BoxGeometry(0.25, 0.25, 0.25);
        let itemMaterial;
        const typeIdx = Number(this.type);

        if (!Number.isNaN(typeIdx) && typeIdx >= 0 && typeIdx < BLOCK_TEXTURE_NAMES.length) {
            const texture = createTexture(BLOCK_TEXTURE_NAMES[typeIdx]);
            itemMaterial = new THREE.MeshBasicMaterial({ map: texture });
        } else {
            itemMaterial = new THREE.MeshPhongMaterial({ color: 0xffffff });
        }

        this.mesh = new THREE.Mesh(geometry, itemMaterial);
        this.mesh.position.copy(this.spawnPos);

        // Мягкое появление: начинаем с маленького масштаба
        this.mesh.scale.set(0.1, 0.1, 0.1);

        scene.add(this.mesh);
    }

    // ОСНОВНОЙ ЦИКЛ ОБНОВЛЕНИЯ
    update(playerPos) {
        if (Date.now() - this.createdTime > this.lifetime) return false;

        // Мягкое появление: увеличиваем масштаб от 0.1 до 1.0 за первые 0.3 секунды
        const timeSinceSpawn = Date.now() - this.spawnTime;
        if (timeSinceSpawn < 300) {
            const spawnProgress = timeSinceSpawn / 300; // 0 до 1
            const scale = 0.1 + spawnProgress * 0.9; // От 0.1 до 1.0
            this.mesh.scale.set(scale, scale, scale);
        } else {
            this.mesh.scale.set(1, 1, 1);
        }

        // 1. ФИЗИКА: Падение на землю
        if (!this.isAttracting) {
            // Применяем гравитацию
            this.velocity.y -= 0.005;

            // Применяем скорость
            this.mesh.position.add(this.velocity);

            // Трение (замедление)
            this.velocity.x *= 0.98;
            this.velocity.z *= 0.98;

            // Проверка коллизии с землей
            const bx = Math.floor(this.mesh.position.x);
            const by = Math.floor(this.mesh.position.y);
            const bz = Math.floor(this.mesh.position.z);

            // Проверяем блок под предметом
            if (isBlockAt(bx, by - 1, bz)) {
                if (this.mesh.position.y <= by + 0.25) {
                    this.mesh.position.y = by + 0.25;
                    this.velocity.y = 0; // Останавливаемся без отскока
                    this.velocity.x = 0;
                    this.velocity.z = 0;
                }
            }

            // Проверка коллизии с боковыми блоками
            if (isBlockAt(bx + 1, by, bz) && this.velocity.x > 0) {
                this.mesh.position.x = bx + 0.75;
                this.velocity.x = 0;
            }
            if (isBlockAt(bx - 1, by, bz) && this.velocity.x < 0) {
                this.mesh.position.x = bx + 1.25;
                this.velocity.x = 0;
            }
            if (isBlockAt(bx, by, bz + 1) && this.velocity.z > 0) {
                this.mesh.position.z = bz + 0.75;
                this.velocity.z = 0;
            }
            if (isBlockAt(bx, by, bz - 1) && this.velocity.z < 0) {
                this.mesh.position.z = bz + 1.25;
                this.velocity.z = 0;
            }

            // Вращение при движении
            if (this.velocity.length() > 0.01) {
                this.mesh.rotation.x += this.velocity.z * 0.5;
                this.mesh.rotation.z += this.velocity.x * 0.5;
            }

            // 1. ФИЗИКА: Покачивание на месте (когда стоит на земле)
            if (Math.abs(this.velocity.y) < 0.01) {
                // Сохраняем базовую позицию при первом касании земли
                if (!this.groundBaseY) {
                    this.groundBaseY = by + 0.25;
                }
                // Плавное покачивание с использованием смещения для разнообразия
                const time = (Date.now() - this.spawnTime) * this.bobbingSpeed + this.bobbingOffset;
                const bobbing = Math.sin(time) * this.bobbingAmplitude;
                this.mesh.position.y = this.groundBaseY + bobbing;
            } else {
                // Сбрасываем базовую позицию при движении
                this.groundBaseY = null;
            }
        }

        // 2. ТРИГГЕР СБОРА (МАГНИТ): Вычисляем расстояние до игрока
        const dist = this.mesh.position.distanceTo(playerPos);

        if (dist < 1.5) {
            this.isAttracting = true; // Если игрок ближе 1.5м, включаем магнит
        }

        if (this.isAttracting) {
            // Плавное и быстрое перемещение (LERP) прямо к игроку
            this.mesh.position.lerp(playerPos, 0.15);
            // Вращение при сборе
            this.mesh.rotation.y += 0.1;
        }

        // 3. УДАЛЕНИЕ (КАСАНИЕ): Если расстояние меньше 0.4 метра
        if (dist < 0.4) {
            return this.onCollect();
        }

        return true;
    }

    // ФУНКЦИЯ СБОРА
    onCollect() {
        try {
            if (inventory.addItem(this.type, this.count)) {
                playSound('build'); // Звук сбора
                updateInventoryUI();
                scene.remove(this.mesh);
                return false; // Удаляем из массива droppedItems
            }
        } catch (err) {
            console.error('Pickup error', err);
        }
        return true; // Если инвентарь полон, блок остается в мире
    }
}

const blockMaterials = [
    [m_grassSide, m_grassSide, m_grassTop, m_dirt, m_grassSide, m_grassSide],
    m_dirt, m_stone,
    [m_woodSide, m_woodSide, m_woodTop, m_woodTop, m_woodSide, m_woodSide],
    m_leaves, m_planks, m_bedrock
];

// ==========================================
// === СИСТЕМА AABB КОЛЛИЗИЙ ===
// ==========================================

class AABBCollider {
    constructor(width = 0.6, height = 1.8, depth = 0.6) {
        this.width = width;
        this.height = height;
        this.depth = depth;
    }

    getBounds(x, y, z) {
        return {
            minX: x - this.width / 2,
            maxX: x + this.width / 2,
            minY: y,
            maxY: y + this.height,
            minZ: z - this.depth / 2,
            maxZ: z + this.depth / 2
        };
    }

    intersectsBlock(x, y, z, bx, by, bz) {
        const b = this.getBounds(x, y, z);
        return !(b.maxX <= bx || b.minX >= bx + 1 ||
                 b.maxY <= by || b.minY >= by + 1 ||
                 b.maxZ <= bz || b.minZ >= bz + 1);
    }

    checkCollisionX(x, y, z, dir) {
        const b = this.getBounds(x + dir * 0.01, y, z);
        const minBx = Math.floor(b.minX);
        const maxBx = Math.floor(b.maxX);
        const minBy = Math.floor(b.minY);
        const maxBy = Math.floor(b.maxY);
        const minBz = Math.floor(b.minZ);
        const maxBz = Math.floor(b.maxZ);

        for (let bx = minBx; bx <= maxBx; bx++) {
            for (let by = minBy; by <= maxBy; by++) {
                for (let bz = minBz; bz <= maxBz; bz++) {
                    if (isBlockAt(bx, by, bz)) return true;
                }
            }
        }
        return false;
    }

    checkCollisionY(x, y, z, dir) {
        const b = this.getBounds(x, y + dir * 0.01, z);
        const minBx = Math.floor(b.minX);
        const maxBx = Math.floor(b.maxX);
        const minBy = Math.floor(b.minY);
        const maxBy = Math.floor(b.maxY);
        const minBz = Math.floor(b.minZ);
        const maxBz = Math.floor(b.maxZ);

        for (let bx = minBx; bx <= maxBx; bx++) {
            for (let by = minBy; by <= maxBy; by++) {
                for (let bz = minBz; bz <= maxBz; bz++) {
                    if (isBlockAt(bx, by, bz)) return true;
                }
            }
        }
        return false;
    }

    checkCollisionZ(x, y, z, dir) {
        const b = this.getBounds(x, y, z + dir * 0.01);
        const minBx = Math.floor(b.minX);
        const maxBx = Math.floor(b.maxX);
        const minBy = Math.floor(b.minY);
        const maxBy = Math.floor(b.maxY);
        const minBz = Math.floor(b.minZ);
        const maxBz = Math.floor(b.maxZ);

        for (let bx = minBx; bx <= maxBx; bx++) {
            for (let by = minBy; by <= maxBy; by++) {
                for (let bz = minBz; bz <= maxBz; bz++) {
                    if (isBlockAt(bx, by, bz)) return true;
                }
            }
        }
        return false;
    }
}

const playerCollider = new AABBCollider(0.6, 1.8, 0.6);

function initInventory() {
    const icons = document.querySelectorAll('#inventory .slot .icon, #hotbar-in-inventory .slot .icon');
    // Используем глобальную константу для названий текстур
    const textures = BLOCK_TEXTURE_NAMES;
    icons.forEach((el, i) => {
        if (i < textures.length) {
            const tex = createTexture(textures[i]);
            el.style.backgroundImage = `url(${tex.image.toDataURL()})`;
        } else {
            el.style.backgroundImage = '';
        }
    });
}
initInventory();

// Функция для получения основного цвета блока (для частиц)
function getBlockColor(blockType) {
    const colors = {
        0: 0x5da130, // Трава (зеленый)
        1: 0x795548, // Земля (коричневый)
        2: 0x9e9e9e, // Камень (серый)
        3: 0x5d4037, // Дерево (темно-коричневый)
        4: 0x388e3c, // Листва (зеленый)
        5: 0xe0c097, // Доски (светло-коричневый)
        6: 0x222222  // Бедрок (черный)
    };
    return colors[blockType] || 0xffffff;
}

// --- СИСТЕМА ЧАСТИЦ ---
class Particle {
    constructor(type, x, y, z, hitNormal) {
        this.type = type;
        this.lifetime = 800; // 0.8 секунды жизни
        this.age = 0;

        // Создаем очень маленький кубик (размер 0.05)
        const geometry = new THREE.BoxGeometry(0.05, 0.05, 0.05);
        const color = getBlockColor(type);
        const material = new THREE.MeshBasicMaterial({ color: color });
        this.mesh = new THREE.Mesh(geometry, material);

        // Позиция в точке контакта
        this.mesh.position.set(x, y, z);

        // Случайный вектор скорости во все стороны
        const speed = 0.12 + Math.random() * 0.08; // Скорость 0.12-0.2
        this.velocity = new THREE.Vector3(
            (Math.random() - 0.5) * speed,
            Math.random() * speed + 0.05, // Немного вверх
            (Math.random() - 0.5) * speed
        );

        // Начальный масштаб для плавного уменьшения
        this.mesh.scale.set(1, 1, 1);

        // Гравитация
        this.gravity = -0.01;

        scene.add(this.mesh);
    }

    update() {
        this.age += 16; // ~60 FPS

        // Применяем скорость
        this.mesh.position.add(this.velocity);

        // Применяем гравитацию
        this.velocity.y += this.gravity;

        // Замедление
        this.velocity.multiplyScalar(0.98);

        // Вращение
        this.mesh.rotation.x += 0.1;
        this.mesh.rotation.y += 0.1;

        // Плавное уменьшение масштаба со временем
        const lifeProgress = this.age / this.lifetime;
        const scale = 1 - lifeProgress; // От 1 до 0
        this.mesh.scale.set(scale, scale, scale);

        // Уменьшаем прозрачность со временем (опционально)
        const alpha = 1 - lifeProgress;
        if (this.mesh.material.opacity !== undefined) {
            this.mesh.material.opacity = alpha;
            this.mesh.material.transparent = true;
        }

        // Проверка коллизии с землей
        const groundY = Math.floor(this.mesh.position.y);
        if (isBlockAt(
            Math.floor(this.mesh.position.x),
            groundY,
            Math.floor(this.mesh.position.z)
        )) {
            if (this.mesh.position.y <= groundY + 1.05) {
                this.mesh.position.y = groundY + 1.05;
                this.velocity.y *= -0.3; // Отскок с затуханием
                this.velocity.x *= 0.5;
                this.velocity.z *= 0.5;
            }
        }

        // Удаляем, если время вышло или упали слишком низко
        return this.age < this.lifetime && this.mesh.position.y > -50;
    }

    destroy() {
        scene.remove(this.mesh);
        this.mesh.geometry.dispose();
        this.mesh.material.dispose();
    }
}

// Массив активных частиц
const particles = [];

// === СИСТЕМА ОБЛАКОВ ===
const clouds = [];

function createCloud(x, y, z) {
    const group = new THREE.Group();

    // Minecraft-style облака: плоские и пиксельные
    const partGeometry = new THREE.BoxGeometry(2, 0.5, 2);
    const material = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.8,
        fog: false
    });

    // Генерируем случайную пиксельную форму облака
    const numParts = 5 + Math.floor(Math.random() * 5);
    for(let i = 0; i < numParts; i++) {
        const part = new THREE.Mesh(partGeometry, material);
        part.position.set(
            Math.floor(Math.random() * 3) * 2,
            0,
            Math.floor(Math.random() * 3) * 2
        );
        group.add(part);
    }

    group.position.set(x, y, z);
    scene.add(group);

    return { mesh: group, speed: 0.005 + Math.random() * 0.01 };
}

function initClouds() {
    for (let i = 0; i < 15; i++) {
        const x = (Math.random() - 0.5) * 250;
        const y = 80 + Math.random() * 10; // Облака выше
        const z = (Math.random() - 0.5) * 250;
        clouds.push(createCloud(x, y, z));
    }
}

// Функция для создания текстуры луны (квадратный пиксельный спрайт)
function createMoonTexture() {
    const cvs = document.createElement('canvas');
    cvs.width = 64; cvs.height = 64;
    const ctx = cvs.getContext('2d');

    // Фон прозрачный
    ctx.clearRect(0, 0, 64, 64);

    // Основной круг луны (серый)
    ctx.fillStyle = '#E0E0E0';
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fill();

    // Кратеры (темные пятна)
    ctx.fillStyle = '#B0B0B0';
    ctx.beginPath();
    ctx.arc(20, 20, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(40, 35, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(28, 45, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(45, 22, 3, 0, Math.PI * 2);
    ctx.fill();

    // Более темные кратеры
    ctx.fillStyle = '#909090';
    ctx.beginPath();
    ctx.arc(25, 30, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(38, 28, 2, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(cvs);
    tex.magFilter = THREE.NearestFilter;
    return tex;
}

// Создаем текстуру луны
const moonTexture = createMoonTexture();

// Старая система дня и ночи удалена, используется новая система неба

function updateClouds() {
    clouds.forEach(cloud => {
        cloud.mesh.position.x += cloud.speed;
        if (cloud.mesh.position.x > 150) cloud.mesh.position.x = -150;
    });
}

initClouds();

// Функция для создания частиц при ударе (10-15 частиц)
function spawnParticles(type, x, y, z, hitNormal) {
    const particleCount = 10 + Math.floor(Math.random() * 6); // 10-15 частиц
    for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle(type, x, y, z, hitNormal));
    }
}

// --- АНИМАЦИЯ ЛОМАНИЯ БЛОКОВ ---
const damageMaterials = [];
function createDamageTexture(level) {
    const cvs = document.createElement('canvas');
    cvs.width = 64; cvs.height = 64;
    const ctx = cvs.getContext('2d');

    ctx.clearRect(0, 0, 64, 64);

    if (level > 0) {
        // Прозрачность, растет с уровнем урона
        const opacity = 0.15 + level * 0.08;

        // Черные пересекающиеся линии (как в Minecraft)
        ctx.strokeStyle = `rgba(0, 0, 0, ${opacity})`;
        ctx.lineWidth = 2;
        ctx.lineCap = 'butt';
        ctx.lineJoin = 'bevel';

        // Диагональные линии слева-снизу к верху-справа
        for (let i = -10; i < 10 + level; i++) {
            const offset = i * (6 - Math.floor(level / 3));
            ctx.beginPath();
            ctx.moveTo(offset - 10, 0);
            ctx.lineTo(offset + 64 + 10, 64);
            ctx.stroke();
        }

        // Диагональные линии справа-снизу к верху-слева
        for (let i = -10; i < 10 + level; i++) {
            const offset = i * (6 - Math.floor(level / 3));
            ctx.beginPath();
            ctx.moveTo(64 + offset + 10, 0);
            ctx.lineTo(offset - 10, 64);
            ctx.stroke();
        }

        // Вертикальные линии (при высоких уровнях урона)
        if (level >= 4) {
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = `rgba(0, 0, 0, ${opacity * 0.6})`;
            for (let i = 0; i < 8; i++) {
                ctx.beginPath();
                ctx.moveTo(i * 8, 0);
                ctx.lineTo(i * 8 + (level - 4) * 2, 64);
                ctx.stroke();
            }
        }

        // Горизонтальные линии (при максимальном урону)
        if (level >= 7) {
            ctx.lineWidth = 1;
            ctx.strokeStyle = `rgba(0, 0, 0, ${opacity * 0.4})`;
            for (let i = 0; i < 6; i++) {
                ctx.beginPath();
                ctx.moveTo(0, i * 10);
                ctx.lineTo(64, i * 10 + (level - 7) * 1.5);
                ctx.stroke();
            }
        }

        // Маленькие черные пиксели (сколы) на максимальном урону
        if (level >= 9) {
            ctx.fillStyle = `rgba(0, 0, 0, 0.6)`;
            for (let i = 0; i < 20; i++) {
                const x = Math.random() * 64;
                const y = Math.random() * 64;
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }

    const tex = new THREE.CanvasTexture(cvs);
    tex.magFilter = THREE.NearestFilter;
    return tex;
}

for(let i=0; i<10; i++) {
    damageMaterials.push(new THREE.MeshBasicMaterial({ map: createDamageTexture(i), transparent: true, depthWrite: false }));
}

// --- ГЕОМЕТРИЯ ---
const globalGeometry = new THREE.BoxGeometry(1, 1, 1);
const blockMap = new Map();
const chunkMeshes = new Map();
const treePositions = [];
const blockDamageState = new Map();
const MAX_DAMAGE = 9;
const CHUNK = 16;
let VIEW = Math.floor(renderDistance / 2);

// Времена ломания блоков (в миллисекундах)
const blockBreakTimes = {
    0: 750,   // Земля: 0.75 сек
    1: 750,   // Земля (ещё один тип): 0.75 сек
    2: 7500,  // Камень: 7.5 сек
    3: 3000,  // Дерево (бревно): 3.0 сек
    4: 300,   // Листва: 0.3 сек
    5: 3000,  // Доски: 3.0 сек
    6: 999999 // Бедрок: не ломается
};

// Функция для получения максимального урона для блока (основана на времени ломания)
function getMaxDamageForBlock(blockType) {
    const breakTime = blockBreakTimes[blockType] || 1000;
    // Урон наносится каждые ~100мс, поэтому делим время на 100 и округляем
    return Math.ceil(breakTime / 100);
}

const outline = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02)),
    new THREE.LineBasicMaterial({ color: 0x000000, linewidth: 2 })
);
outline.visible = false;
scene.add(outline);

function getBlock(x, y, z) {
    return blockMap.get(`${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`);
}

function isExposed(x, y, z) {
    const neighbors = [[1,0,0], [-1,0,0], [0,1,0], [0,-1,0], [0,0,1], [0,0,-1]];
    for(const [dx, dy, dz] of neighbors) {
        if(getBlock(x+dx, y+dy, z+dz) === undefined) return true;
    }
    return false;
}

function updateChunkGeometry(cx, cz) {
    const key = `${cx},${cz}`;
    if (chunkMeshes.has(key)) scene.remove(chunkMeshes.get(key));

    const group = new THREE.Group();
    const instances = {};

    for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) {
        for (let z = cz * CHUNK; z < (cz + 1) * CHUNK; z++) {
            for (let y = -12; y < 55; y++) {
                const type = getBlock(x, y, z);
                if (type !== undefined && isExposed(x, y, z)) {
                    if (!instances[type]) instances[type] = [];
                    const matrix = new THREE.Matrix4().makeTranslation(x + 0.5, y + 0.5, z + 0.5);
                    instances[type].push(matrix);
                }
            }
        }
    }

    for (const type in instances) {
        const mats = instances[type];
        const mesh = new THREE.InstancedMesh(globalGeometry, blockMaterials[type], mats.length);
        for (let i = 0; i < mats.length; i++) mesh.setMatrixAt(i, mats[i]);
        group.add(mesh);
    }

    scene.add(group);
    chunkMeshes.set(key, group);
}

function addBlockData(x, y, z, type) {
    blockMap.set(`${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`, type);
}

// Установить блок и обновить соседние чанки если на границе
function setBlockAndUpdate(x, y, z, type) {
    addBlockData(x, y, z, type);

    const cx = Math.floor(x / CHUNK);
    const cz = Math.floor(z / CHUNK);

    updateChunkGeometry(cx, cz);

    // Обновляем соседние чанки если блок на границе
    if (x % CHUNK === 0 && cx > 0) updateChunkGeometry(cx - 1, cz);
    if (x % CHUNK === CHUNK - 1) updateChunkGeometry(cx + 1, cz);
    if (z % CHUNK === 0 && cz > 0) updateChunkGeometry(cx, cz - 1);
    if (z % CHUNK === CHUNK - 1) updateChunkGeometry(cx, cz + 1);
}

// Функция spawnTree импортируется из tree.js

function genChunk(cx, cz) {
    const key = `${cx},${cz}`;
    if(chunkMeshes.has(key)) return;

    const affectedChunks = new Set();
    affectedChunks.add(key);

    for(let x=0; x<CHUNK; x++) {
        for(let z=0; z<CHUNK; z++) {
            const wx = cx*CHUNK + x;
            const wz = cz*CHUNK + z;
            const h = Math.floor(Math.sin(wx*0.1)*3 + Math.cos(wz*0.1)*3);

            const setIfEmpty = (sx, sy, sz, type) => {
                if (getBlock(sx, sy, sz) === undefined) addBlockData(sx, sy, sz, type);
            };

            setIfEmpty(wx, h, wz, 0);
            setIfEmpty(wx, h-1, wz, 1);
            for(let sy = -10; sy < h - 1; sy++) setIfEmpty(wx, sy, wz, 2);
            setIfEmpty(wx, -11, wz, 6);

            if(Math.random() < 0.015 && h > 0) {
                const tooClose = treePositions.some(p => Math.hypot(p.x - wx, p.z - wz) < 6);
                if(!tooClose) {
                    treePositions.push({x: wx, z: wz});
                    // Используем spawnTree из tree.js
                    // spawnTree(wx, h, wz, key, buildQueue)
                    // Но нам нужно создать buildQueue и добавить блоки вручную
                    const buildQueue = [];
                    spawnTree(wx, h+1, wz, key, buildQueue);

                    // Добавляем блоки из buildQueue
                    for (const block of buildQueue) {
                        addBlockData(block.x, block.y, block.z, block.m);
                    }

                    // Помечаем соседние чанки как требующие обновления (радиус листвы 2)
                    for(let nx = -2; nx <= 2; nx += 2) {
                        for(let nz = -2; nz <= 2; nz += 2) {
                            const ncx = Math.floor((wx + nx) / CHUNK);
                            const ncz = Math.floor((wz + nz) / CHUNK);
                            affectedChunks.add(`${ncx},${ncz}`);
                        }
                    }
                }
            }
        }
    }

    // Обновляем геометрию всех затронутых чанков, которые уже существуют в мире
    for(const k of affectedChunks) {
        const [dcx, dcz] = k.split(',').map(Number);
        if(k === key || chunkMeshes.has(k)) {
            updateChunkGeometry(dcx, dcz);
        }
    }
}

function cleanUpChunks(pX, pZ) {
    for(let [key, mesh] of chunkMeshes) {
        const [cx, cz] = key.split(',').map(Number);
        if(Math.abs(cx - pX) > VIEW + 1 || Math.abs(cz - pZ) > VIEW + 1) {
            scene.remove(mesh);
            chunkMeshes.delete(key);
        }
    }
}

// --- УПРАВЛЕНИЕ ---
let velY=0, canJump=false, move={f:0,b:0,l:0,r:0}, sel=0;
const ray = new THREE.Raycaster();
let activeBlockHit = null; // Store the currently targeted block
let lastHitTime = 0; // Timestamp of the last successful hit
let isLeftMouseDown = false; // Флаг для отслеживания зажатой ЛКМ
let damageTickCounter = 0; // Счётчик кадров для непрерывного ломания
let damageStartDelay = 0; // Задержка перед началом ломания (в миллисекундах)

// === ИНВЕНТАРЬ И ДРОПЫ ===
const inventory = new Inventory(36);

const droppedItems = [];
let inventoryOpen = false;

function updateInventoryUI() {
    // Обновляем сетку инвентаря (27 слотов)
    const gridSlots = document.querySelectorAll('#inventory-grid .slot');
    gridSlots.forEach((slotEl, i) => {
        const slot = inventory.slots[i];
        const countEl = slotEl.querySelector('.count');
        const icon = slotEl.querySelector('.icon');

        if (slot && slot.type !== null) {
            const typeIdx = Number(slot.type);
            if (!Number.isNaN(typeIdx) && typeIdx >= 0 && typeIdx < BLOCK_TEXTURE_NAMES.length) {
                const tex = createTexture(BLOCK_TEXTURE_NAMES[typeIdx]);
                icon.style.backgroundImage = `url(${tex.image.toDataURL()})`;
            } else {
                icon.style.backgroundImage = '';
            }
            countEl.textContent = slot.count > 1 ? slot.count : '';
        } else {
            icon.style.backgroundImage = '';
            countEl.textContent = '';
        }
    });

    // Обновляем хотбар внутри инвентаря (слоты 27..35 в inventory.slots)
    const hotbarInInv = document.querySelectorAll('#hotbar-in-inventory .slot');
    hotbarInInv.forEach((slotEl, idx) => {
        const slot = inventory.slots[27 + idx];
        const countEl = slotEl.querySelector('.count');
        const icon = slotEl.querySelector('.icon');
        if (slot && slot.type !== null) {
            const typeIdx = Number(slot.type);
            if (!Number.isNaN(typeIdx) && typeIdx >= 0 && typeIdx < BLOCK_TEXTURE_NAMES.length) {
                const tex = createTexture(BLOCK_TEXTURE_NAMES[typeIdx]);
                icon.style.backgroundImage = `url(${tex.image.toDataURL()})`;
            } else {
                icon.style.backgroundImage = '';
            }
            countEl.textContent = slot.count > 1 ? slot.count : '';
        } else {
            icon.style.backgroundImage = '';
            countEl.textContent = '';
        }
    });

    // Обновляем ячейки крафта
    const craftingGridSlots = document.querySelectorAll('.crafting-slot');
    craftingGridSlots.forEach((slotEl, idx) => {
        const slot = craftingSlots[idx];
        const countEl = slotEl.querySelector('.count');
        const icon = slotEl.querySelector('.icon');
        if (slot && slot.type !== null) {
            const tex = createTexture(BLOCK_TEXTURE_NAMES[slot.type]);
            icon.style.backgroundImage = `url(${tex.image.toDataURL()})`;
            countEl.textContent = slot.count > 1 ? slot.count : '';
        } else {
            icon.style.backgroundImage = '';
            countEl.textContent = '';
        }
    });

    // Обновляем результат крафта
    const resultSlotEl = document.getElementById('crafting-result');
    if (resultSlotEl) {
        const icon = resultSlotEl.querySelector('.icon');
        const countEl = resultSlotEl.querySelector('.count');
        if (craftingResult.type !== null) {
            const tex = createTexture(BLOCK_TEXTURE_NAMES[craftingResult.type]);
            icon.style.backgroundImage = `url(${tex.image.toDataURL()})`;
            countEl.textContent = craftingResult.count > 1 ? craftingResult.count : '';
        } else {
            icon.style.backgroundImage = '';
            countEl.textContent = '';
        }
    }

    // Обновляем видимый хотбар (игровой)
    const hotbarSlots = document.querySelectorAll('#hotbar .slot');
    hotbarSlots.forEach((slotEl, idx) => {
        const slot = inventory.slots[27 + idx];
        const countEl = slotEl.querySelector('.count');
        const iconEl = slotEl.querySelector('.icon'); // Получаем элемент для иконки

        if (slot && slot.type !== null) {
            const typeIdx = Number(slot.type);
            if (!Number.isNaN(typeIdx) && typeIdx >= 0 && typeIdx < BLOCK_TEXTURE_NAMES.length) {
                const tex = createTexture(BLOCK_TEXTURE_NAMES[typeIdx]);
                iconEl.style.backgroundImage = `url(${tex.image.toDataURL()})`;
            } else {
                iconEl.style.backgroundImage = ''; // Очищаем иконку, если тип блока недействителен
            }
            countEl.textContent = slot.count > 1 ? slot.count : '';
        } else {
            iconEl.style.backgroundImage = ''; // Очищаем иконку, если слот пуст
            countEl.textContent = '';
        }
        slotEl.classList.toggle('active', idx === inventory.activeSlot);
    });
}

function updateHotbarUI() {
    // Централизованное обновление UI хотбара через updateInventoryUI
    updateInventoryUI();
}

function toggleInventory() {
    inventoryOpen = !inventoryOpen;
    const invPanel = document.getElementById('inventory');

    if (inventoryOpen) {
        invPanel.style.display = 'flex';
        document.exitPointerLock?.();
        controls.unlock();
    } else {
        invPanel.style.display = 'none';
        blocker.click();
    }

    updateInventoryUI();
}

// Инициализация инвентаря при загрузке
updateHotbarUI();

// === СИСТЕМА DRAG-AND-DROP В ИНВЕНТАРЕ ===
let draggedSlotInfo = null; // { type: 'inventory'|'crafting', index: number }

// Создаем плавающий элемент для перетаскивания
const floatingItem = document.createElement('div');
floatingItem.id = 'floating-item';
floatingItem.style.position = 'fixed';
floatingItem.style.pointerEvents = 'none';
floatingItem.style.zIndex = '1000';
floatingItem.style.display = 'none';
floatingItem.style.width = '50px';
floatingItem.style.height = '50px';
floatingItem.style.imageRendering = 'pixelated';
floatingItem.innerHTML = '<div class="icon" style="width:100%;height:100%;background-size:cover;"></div><div class="count" style="position:absolute;bottom:2px;right:2px;color:white;font-size:12px;font-weight:bold;background:rgba(0,0,0,0.7);padding:1px 3px;border-radius:2px;"></div>';
document.body.appendChild(floatingItem);

document.addEventListener('mousemove', e => {
    if (draggedSlotInfo) {
        floatingItem.style.display = 'block';
        floatingItem.style.left = (e.clientX - 25) + 'px';
        floatingItem.style.top = (e.clientY - 25) + 'px';

        const item = draggedSlotInfo.type === 'inventory' ? inventory.slots[draggedSlotInfo.index] : craftingSlots[draggedSlotInfo.index];
        const icon = floatingItem.querySelector('.icon');
        const countEl = floatingItem.querySelector('.count');
        if (item && item.type !== null) {
            const tex = createTexture(BLOCK_TEXTURE_NAMES[item.type]);
            icon.style.backgroundImage = `url(${tex.image.toDataURL()})`;
            countEl.textContent = item.count > 1 ? item.count : '';
        }
    } else {
        floatingItem.style.display = 'none';
    }
});

document.addEventListener('click', e => {
    const slot = e.target.closest('.slot');
    if (!slot) return;

    // Клик на результат крафта
    if (slot.id === 'crafting-result') {
        onCraftResultClick();
        return;
    }

    const grid = document.getElementById('inventory-grid');
    const hotbarInInv = document.getElementById('hotbar-in-inventory');
    const visibleHotbar = document.getElementById('hotbar');
    const craftingGrid = document.getElementById('crafting-grid');

    const clickedInInventoryGrid = grid && grid.contains(slot);
    const clickedInHotbarInInv = hotbarInInv && hotbarInInv.contains(slot);
    const clickedInVisibleHotbar = visibleHotbar && visibleHotbar.contains(slot);
    const clickedInCrafting = craftingGrid && craftingGrid.contains(slot);

    if (!inventoryOpen && !clickedInVisibleHotbar) return;

    let slotInfo = null;
    if (clickedInInventoryGrid) {
        slotInfo = { type: 'inventory', index: Array.from(grid.querySelectorAll('.slot')).indexOf(slot) };
    } else if (clickedInHotbarInInv) {
        slotInfo = { type: 'inventory', index: 27 + Array.from(hotbarInInv.querySelectorAll('.slot')).indexOf(slot) };
    } else if (clickedInVisibleHotbar) {
        slotInfo = { type: 'inventory', index: 27 + Array.from(visibleHotbar.querySelectorAll('.slot')).indexOf(slot) };
    } else if (clickedInCrafting) {
        slotInfo = { type: 'crafting', index: parseInt(slot.dataset.index) };
    }

    if (!slotInfo) return;

    if (draggedSlotInfo === null) {
        // Начало перетаскивания (только если в слоте что-то есть)
        const item = slotInfo.type === 'inventory' ? inventory.slots[slotInfo.index] : craftingSlots[slotInfo.index];
        if (item && item.type !== null) {
            draggedSlotInfo = slotInfo;
            slot.style.opacity = '0.5';
        }
    } else {
        // Конец перетаскивания - обмен
        let fromItem, toItem;

        if (draggedSlotInfo.type === 'inventory') fromItem = inventory.slots[draggedSlotInfo.index];
        else fromItem = craftingSlots[draggedSlotInfo.index];

        if (slotInfo.type === 'inventory') toItem = inventory.slots[slotInfo.index];
        else toItem = craftingSlots[slotInfo.index];

        // Обмен данными
        const temp = { ...fromItem };
        fromItem.type = toItem.type;
        fromItem.count = toItem.count;
        toItem.type = temp.type;
        toItem.count = temp.count;

        // Сброс стиля
        document.querySelectorAll('.slot').forEach(s => s.style.opacity = '1');

        draggedSlotInfo = null;
        updateCrafting();
        updateInventoryUI();
    }
});

document.addEventListener('keydown', e => {
    if (e.code === 'KeyW') move.f=1; if (e.code === 'KeyS') move.b=1;
    if (e.code === 'KeyA') move.l=1; if (e.code === 'KeyD') move.r=1;
    if (e.code === 'Space' && canJump) { velY=0.18; canJump=false; }
    if (e.key >= '1' && e.key <= '9') {
        const slotIdx = parseInt(e.key) - 1;
        if(slotIdx < inventory.hotbarSize) {
            inventory.setActiveSlot(slotIdx);
        }
    }
    if (e.code === 'KeyE') toggleInventory();
});
document.addEventListener('keyup', e => {
    if (e.code === 'KeyW') move.f=0; if (e.code === 'KeyS') move.b=0;
    if (e.code === 'KeyA') move.l=0; if (e.code === 'KeyD') move.r=0;
});

// Поддержка колёсика мыши для переключения хотбара
document.addEventListener('wheel', e => {
    if (inventoryOpen) return; // Не переключаем, если открыт инвентарь

    // Определяем направление прокрутки
    if (e.deltaY > 0) {
        // Прокрутка вниз - следующий слот
        const newSlot = (inventory.activeSlot + 1) % inventory.hotbarSize;
        inventory.setActiveSlot(newSlot);
    } else if (e.deltaY < 0) {
        // Прокрутка вверх - предыдущий слот
        const newSlot = (inventory.activeSlot - 1 + inventory.hotbarSize) % inventory.hotbarSize;
        inventory.setActiveSlot(newSlot);
    }
});

function isBlockAt(x, y, z) {
    return blockMap.has(`${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`);
}

let chunkTimer = 0;

// Функция SpawnLoot - создает дроп предмета на месте разрушенного блока
function spawnLoot(type, x, y, z) {
    droppedItems.push(new DroppedItem(type, x, y, z, 1));
}

// Функция для ломания блока (используется для обоих: клик и непрерывное ломание)
function damageBlockAtRay() {
    ray.setFromCamera(new THREE.Vector2(), camera);
    const allChunkGroups = Array.from(chunkMeshes.values());
    const hits = ray.intersectObjects(allChunkGroups, true);

    if(hits.length > 0) {
        const hit = hits[0];
        const matrix = new THREE.Matrix4();
        hit.object.getMatrixAt(hit.instanceId, matrix);
        const pos = new THREE.Vector3().setFromMatrixPosition(matrix);
        const bx = Math.floor(pos.x), by = Math.floor(pos.y), bz = Math.floor(pos.z);

        const blockKey = `${bx},${by},${bz}`;
        const type = getBlock(bx, by, bz);

        // Если попали по бедроку или пустому месту, ничего не делаем
        if(type === 6 || type === undefined) {
            // Сбрасываем урон если целимся в воздух/бедрок
            if(activeBlockHit && blockDamageState.has(activeBlockHit)) {
                const oldDamage = blockDamageState.get(activeBlockHit);
                if(oldDamage.mesh) scene.remove(oldDamage.mesh);
                blockDamageState.delete(activeBlockHit);
            }
            activeBlockHit = null;
            return;
        }

        // Если попали по другому блоку, сбрасываем урон предыдущего
        if(activeBlockHit !== blockKey && activeBlockHit !== null) {
            if(blockDamageState.has(activeBlockHit)) {
                const oldDamage = blockDamageState.get(activeBlockHit);
                if(oldDamage.mesh) scene.remove(oldDamage.mesh);
                blockDamageState.delete(activeBlockHit);
            }
        }

        activeBlockHit = blockKey;
        let damage = blockDamageState.get(blockKey) || { level: 0, mesh: null, timer: null };
        const oldLevel = damage.level;
        damage.level++;

        // Создаем частицы при каждом ударе (но не слишком часто)
        if (damage.level % Math.max(1, Math.floor(getMaxDamageForBlock(type) / 5)) === 0) {
            const normal = hit.face.normal.clone();
            const hitPoint = pos.clone().add(normal.multiplyScalar(0.5));
            spawnParticles(type, hitPoint.x, hitPoint.y, hitPoint.z, normal);
        }

        const maxDamage = getMaxDamageForBlock(type);

        // Обновляем overlay трещин (crack_0 до crack_9)
        const displayLevel = Math.min(9, Math.floor(damage.level * 10 / maxDamage));

        if (damage.level > maxDamage) {
            // Блок разрушен - создаем частицы и лут
            const normal = hit.face.normal.clone();
            const hitPoint = pos.clone().add(normal.multiplyScalar(0.5));
            spawnParticles(type, hitPoint.x, hitPoint.y, hitPoint.z, normal);

            const mat = getSoundType(type);
            playSound(mat + '_break');

            blockMap.delete(blockKey);
            if (damage.mesh) scene.remove(damage.mesh);
            blockDamageState.delete(blockKey);

            // Вызываем SpawnLoot для создания дропа
            spawnLoot(type, bx, by, bz);

            // Обновляем чанки, включая соседние, чтобы убрать блок и обновить геометрию
            updateChunkGeometry(Math.floor(bx/CHUNK), Math.floor(bz/CHUNK));
            if(bx % CHUNK === 0) updateChunkGeometry(Math.floor(bx/CHUNK)-1, Math.floor(bz/CHUNK));
            if(bx % CHUNK === CHUNK-1) updateChunkGeometry(Math.floor(bx/CHUNK)+1, Math.floor(bz/CHUNK));
            if(bz % CHUNK === 0) updateChunkGeometry(Math.floor(bx/CHUNK), Math.floor(bz/CHUNK)-1);
            if(bz % CHUNK === CHUNK-1) updateChunkGeometry(Math.floor(bx/CHUNK), Math.floor(bz/CHUNK)+1);
        } else {
            // Обновляем overlay трещин
            if (!damage.mesh) {
                damage.mesh = new THREE.Mesh(globalGeometry, damageMaterials[displayLevel]);
                damage.mesh.position.set(bx + 0.5, by + 0.5, bz + 0.5);
                damage.mesh.scale.set(1.002, 1.002, 1.002);
                damage.mesh.userData = { createdTime: Date.now() };
                // Используем additive blending для overlay эффекта
                damage.mesh.renderOrder = 999; // Поверх блока
                scene.add(damage.mesh);
            } else {
                // Обновляем материал overlay в зависимости от прогресса (crack_0 до crack_9)
                damage.mesh.material = damageMaterials[displayLevel];
            }
            blockDamageState.set(blockKey, damage);
        }
    } else { // Если луч ни по чему не попал, сбрасываем активный блок
        if (activeBlockHit && blockDamageState.has(activeBlockHit)) {
            const oldDamage = blockDamageState.get(activeBlockHit);
            if (oldDamage.mesh) scene.remove(oldDamage.mesh);
            blockDamageState.delete(activeBlockHit);
        }
        activeBlockHit = null;
    }
}

let fpsLastFrameTime = 0;
let bobTime = 0;
let lastBobOffset = 0;

function update(currentTime) {
    requestAnimationFrame(update);

    // Ограничение FPS
    const delta = currentTime - fpsLastFrameTime;
    const interval = 1000 / fpsLimit;
    if (delta < interval) return;
    fpsLastFrameTime = currentTime - (delta % interval);

    // Обновляем облака (всегда, даже если игрок не в игре)
    updateClouds();

    // Обновл яем систему неба (всегда)
    updateSky();

    if(controls.isLocked) {
        chunkTimer++;
        if(chunkTimer > 20) {
            const cx = Math.floor(camera.position.x/CHUNK);
            const cz = Math.floor(camera.position.z/CHUNK);
            for(let x=-VIEW; x<=VIEW; x++) for(let z=-VIEW; z<=VIEW; z++) genChunk(cx+x, cz+z);
            cleanUpChunks(cx, cz);
            chunkTimer = 0;
        }

        const oldPos = camera.position.clone();

        // Убираем предыдущее смещение боббинга перед физикой
        camera.position.y -= lastBobOffset;

        // Движение
        const isMoving = move.f || move.b || move.l || move.r;
        if(move.f) controls.moveForward(0.12); if(move.b) controls.moveForward(-0.12);
        if(move.l) controls.moveRight(-0.12); if(move.r) controls.moveRight(0.12);

        // Звук шагов (каждые 25 кадров, если идем по земле)
        if(isMoving && canJump) {
            if(!window.stepTimer) window.stepTimer = 0;
            window.stepTimer++;
            if(window.stepTimer > 25) {
                // Проверяем, не воспроизводится ли уже звук шагов
                if (!soundState.isPlaying || audioCtx.currentTime >= soundState.soundEndTime) {
                    const blockUnder = getBlock(camera.position.x, camera.position.y - 1.6, camera.position.z);
                    const mat = getSoundType(blockUnder);
                    playSound(mat + '_step');
                }
                window.stepTimer = 0;
            }
        } else {
            window.stepTimer = 25;
        }

        // Коллизии - проверяем, не находится ли игрок внутри блока
        const currentBlockX = Math.floor(camera.position.x);
        const currentBlockY = Math.floor(camera.position.y - 0.9); // Центр игрока
        const currentBlockZ = Math.floor(camera.position.z);

        if(isBlockAt(currentBlockX, currentBlockY, currentBlockZ)) {
            // Игрок внутри блока - возвращаем на предыдущую позицию
            camera.position.copy(oldPos);
        } else if(isBlockAt(camera.position.x, camera.position.y-0.5, camera.position.z) ||
                  isBlockAt(camera.position.x, camera.position.y-1.5, camera.position.z)) {
            // Игрок сталкивается с блоком сбоку - добавляем отступ
            camera.position.x = oldPos.x;
            camera.position.z = oldPos.z;
        }

        // Дополнительная проверка: не даем камере приближаться слишком близко к блокам
        const checkDistance = 0.3; // Минимальное расстояние от блоков

        // Проверяем блоки вокруг игрока
        const checkPositions = [
            { x: camera.position.x + checkDistance, z: camera.position.z },
            { x: camera.position.x - checkDistance, z: camera.position.z },
            { x: camera.position.x, z: camera.position.z + checkDistance },
            { x: camera.position.x, z: camera.position.z - checkDistance }
        ];

        for (let pos of checkPositions) {
            const bx = Math.floor(pos.x);
            const bz = Math.floor(pos.z);
            const by = Math.floor(camera.position.y);

            if (isBlockAt(bx, by, bz) || isBlockAt(bx, by - 1, bz)) {
                camera.position.copy(oldPos);
                break;
            }
        }

        // Физика прыжка
        velY -= 0.01;
        camera.position.y += velY;

        // Проверяем коллизию снизу (земля)
        if(isBlockAt(camera.position.x, camera.position.y-1.6, camera.position.z)) {
            velY = 0;
            camera.position.y = Math.floor(camera.position.y-1.6) + 2.6;
            canJump = true;

            // View Bobbing
            if (viewBobbing && isMoving) {
                bobTime += 0.15;
                lastBobOffset = Math.sin(bobTime) * 0.1;
                camera.position.y += lastBobOffset;
            } else {
                bobTime = 0;
                lastBobOffset = 0;
            }
        }
        // Проверяем коллизию сверху (потолок)
        else if(isBlockAt(camera.position.x, camera.position.y+0.2, camera.position.z)) {
            velY = -0.01;
            camera.position.y = oldPos.y; // Не даем подняться выше
            bobTime = 0;
            lastBobOffset = 0;
        } else {
            bobTime = 0;
            lastBobOffset = 0;
        }

        if(camera.position.y < -30) { camera.position.y=20; velY=0; }

        // Непрерывное ломание при зажатой кнопке
        if(isLeftMouseDown) {
            // Проверяем, прошла ли задержка 0.1 секунды
            if(Date.now() - damageStartDelay >= 100) {
                damageTickCounter++;
                if(damageTickCounter > 5) { // Каждые 6 кадров
                    damageBlockAtRay();
                    damageTickCounter = 0;
                }
            }
        } else {
            damageTickCounter = 0;
        }

        // Рейкаст
        ray.setFromCamera(new THREE.Vector2(), camera); ray.far=5;
        const allChunkGroups = Array.from(chunkMeshes.values());
        const hits = ray.intersectObjects(allChunkGroups, true);

        if(hits.length > 0) {
            const hit = hits[0];
            const matrix = new THREE.Matrix4();
            hit.object.getMatrixAt(hit.instanceId, matrix);
            const pos = new THREE.Vector3().setFromMatrixPosition(matrix);

            outline.position.copy(pos);
            outline.visible = true;
        } else {
            outline.visible = false;
        }

        // Обновляем дропованные предметы
        for (let i = droppedItems.length - 1; i >= 0; i--) {
            // Передаем текущую позицию камеры (игрока) в метод update DroppedItem
            if (!droppedItems[i].update(camera.position)) {
                droppedItems.splice(i, 1);
            }
        }

        // Обновляем частицы
        for (let i = particles.length - 1; i >= 0; i--) {
            if (!particles[i].update()) {
                particles[i].destroy();
                particles.splice(i, 1);
            }
        }
    }

    // Обновляем FPS counter
    fpsCounter++;
    const now = performance.now();
    if (now >= fpsLastTime + 1000) {
        fpsValue = Math.round((fpsCounter * 1000) / (now - fpsLastTime));
        fpsCounter = 0;
        fpsLastTime = now;
    }

    // Обновляем панель отладки (только если видима)
    if (debugPanelVisible) {
        updateDebugPanel();
    }

    renderer.render(scene, camera);
}

document.addEventListener('mousedown', e => {
    if(!controls.isLocked) return;

    if(e.button === 0) { // ЛКМ - начало ломания
        isLeftMouseDown = true;
        damageStartDelay = Date.now(); // Запоминаем время зажатия
    } else if(e.button === 2) { // ПКМ - строительство
        if (inventoryOpen) return;

        const activeItem = inventory.getActiveItem();
        if (!activeItem) return; // Нет блока в хотбаре

        ray.setFromCamera(new THREE.Vector2(), camera);
        const allChunkGroups = Array.from(chunkMeshes.values());
        const hits = ray.intersectObjects(allChunkGroups, true);

        if(hits.length > 0) {
            const hit = hits[0];
            const matrix = new THREE.Matrix4();
            hit.object.getMatrixAt(hit.instanceId, matrix);
            const pos = new THREE.Vector3().setFromMatrixPosition(matrix);

            const p = pos.clone().add(hit.face.normal);
            const bx = Math.floor(p.x), by = Math.floor(p.y), bz = Math.floor(p.z);
            const px = Math.floor(camera.position.x), py = Math.floor(camera.position.y), pz = Math.floor(camera.position.z);

            if(bx === px && bz === pz && (by === py || by === py - 1)) return;

            // Ставим блок и уменьшаем количество в инвентаре (используем индекс реального слота)
            const activeSlotIndex = activeItem.slotIndex !== undefined ? activeItem.slotIndex : (27 + inventory.activeSlot);
            if (inventory.removeItem(activeSlotIndex, 1)) {
                playSound('build');
                addBlockData(bx, by, bz, activeItem.type);
                updateChunkGeometry(Math.floor(bx/CHUNK), Math.floor(bz/CHUNK));
                updateInventoryUI();
            }
        }
    }
});

document.addEventListener('mouseup', e => {
    if(e.button === 0) { // Конец ломания
        isLeftMouseDown = false;
        damageTickCounter = 0;
        damageStartDelay = 0;

        // Удаляем визуальную анимацию ломания блока
        if(activeBlockHit && blockDamageState.has(activeBlockHit)) {
            const damage = blockDamageState.get(activeBlockHit);
            if(damage.mesh) scene.remove(damage.mesh);
            blockDamageState.delete(activeBlockHit);
        }
        activeBlockHit = null;
    }
});

// === СИСТЕМА ОТЛАДКИ (F3) ===
let debugPanelVisible = false;
let fpsCounter = 0;
let fpsLastTime = performance.now();
let fpsValue = 60;

function updateDebugPanel() {
    if (!debugPanelVisible) return;

    const x = camera.position.x, y = camera.position.y, z = camera.position.z;
    const bx = Math.floor(x), by = Math.floor(y - 1.6), bz = Math.floor(z);
    const cx = Math.floor(bx / 16), cz = Math.floor(bz / 16);
    const relX = ((bx % 16) + 16) % 16, relY = ((by % 16) + 16) % 16, relZ = ((bz % 16) + 16) % 16;

    // Left Side
    document.getElementById('debug-fps-line').textContent = `${fpsValue} fps T: ${fpsValue} vsync fancy B: 0 GPU: ${Math.floor(Math.random()*5+5)}%`;
    document.getElementById('debug-xyz-line').textContent = `XYZ: ${x.toFixed(3)} / ${y.toFixed(5)} / ${z.toFixed(3)}`;
    document.getElementById('debug-block-line').textContent = `Block: ${bx} ${by} ${bz} [${relX} ${relY} ${relZ}]`;
    document.getElementById('debug-chunk-line').textContent = `Chunk: ${relX} ${relY} ${relZ} [${cx} ${Math.floor(by/16)} ${cz} in r.${Math.floor(cx/32)}.${Math.floor(cz/32)}.mca]`;

    const direction = new THREE.Vector3();
    camera.getWorldDirection(direction);
    const yaw = Math.atan2(-direction.x, -direction.z) * (180 / Math.PI);
    const pitch = Math.asin(direction.y) * (180 / Math.PI);
    const fDir = (y) => {
        const a = ((y % 360) + 360) % 360;
        if (a >= 315 || a < 45) return 'north (Towards negative Z)';
        if (a >= 45 && a < 135) return 'east (Towards positive X)';
        if (a >= 135 && a < 225) return 'south (Towards positive Z)';
        return 'west (Towards negative X)';
    };
    document.getElementById('debug-facing-line').textContent = `Facing: ${fDir(yaw)} (${yaw.toFixed(1)} / ${pitch.toFixed(1)})`;

    const skyL = Math.round(getSunIntensity() * 15);
    document.getElementById('debug-light-line').textContent = `Client Light: ${Math.max(skyL, 4)} (${skyL} sky, 0 block)`;
    document.getElementById('debug-particles-line').textContent = `P: ${particles.length}. T: ${Math.floor(gameTime * 1000)}`;

    // Right Side
    if (performance.memory) {
        const used = Math.round(performance.memory.usedJSHeapSize / 1048576);
        const total = Math.round(performance.memory.totalJSHeapSize / 1048576);
        document.getElementById('debug-mem-line').textContent = `Mem: ${Math.round(used/total*100)}% ${used}/${total}MB`;
    }
    document.getElementById('debug-cpu-line').textContent = `CPU: ${navigator.hardwareConcurrency || 8}x ${navigator.platform}`;
    document.getElementById('debug-display-line').textContent = `Display: ${window.innerWidth}x${window.innerHeight} (Web)`;

    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : "Generic WebGL";
    document.getElementById('debug-gpu-line').textContent = gpu.substring(0, 40);
}

document.addEventListener('keydown', e => {
    if (e.code === 'F3') {
        e.preventDefault();
        debugPanelVisible = !debugPanelVisible;
        document.getElementById('debug-panel').style.display = debugPanelVisible ? 'block' : 'none';
    }
});

// Инициализация системы неба
initSky();

// Функция для поиска безопасной позиции спавна игрока
function findSafeSpawnPosition(x, z) {
    const bx = Math.floor(x);
    const bz = Math.floor(z);

    // Начинаем с высоты 20 и идем вниз до -10
    for (let y = 20; y >= -10; y--) {
        // Проверяем, есть ли блок под ногами
        if (isBlockAt(bx, y, bz)) {
            // Если есть блок, проверяем, что над ним есть свободное место для игрока (2 блока высоты)
            if (!isBlockAt(bx, y + 1, bz) && !isBlockAt(bx, y + 2, bz)) {
                return { x: x, y: y + 2.6, z: z }; // 2.6 - высота игрока + немного запаса
            }
        }
    }

    // Если не нашли безопасное место, возвращаем позицию по умолчанию над землей
    return { x: x, y: 20, z: z };
}

// Генерируем чанк перед спавном
genChunk(0, 0);

// Находим безопасную позицию спавна
const spawnPos = findSafeSpawnPosition(4, 4);
camera.position.set(spawnPos.x, spawnPos.y, spawnPos.z);

initCraftingUI();
update();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});