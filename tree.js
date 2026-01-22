// --- ФУНКЦИИ ДЛЯ ДЕРЕВЬЕВ ---

function spawnTree(wx, h, wz, key, buildQueue) {
    const height = 5 + Math.floor(Math.random() * 3); // Увеличили высоту дерева

    // Ствол
    for (let i = 0; i < height; i++) {
        buildQueue.push({ x: wx, y: h + i, z: wz, m: 3, k: key });
    }

    // Листва (расширенная)
    for (let lx = -2; lx <= 2; lx++) {
        for (let lz = -2; lz <= 2; lz++) {
            for (let ly = height - 2; ly <= height + 2; ly++) { // Увеличили верхнюю границу
                if (Math.abs(lx) + Math.abs(lz) + Math.abs(ly - height) <= 3) {
                    buildQueue.push({ x: wx + lx, y: h + ly, z: wz + lz, m: 4, k: key });
                }
            }
        }
    }
}
