// === ПРОВЕРКА СИСТЕМЫ НЕБА ===
// Запустите эту команду в консоли браузера после загрузки игры

function checkSkySystem() {
    console.log('=== ПРОВЕРКА СИСТЕМЫ НЕБА ===');

    // Проверка переменных
    console.log('1. Проверка переменных:');
    console.log('   gameTime:', typeof gameTime !== 'undefined' ? '✅' : '❌');
    console.log('   sunLight:', typeof sunLight !== 'undefined' ? '✅' : '❌');
    console.log('   moonLight:', typeof moonLight !== 'undefined' ? '✅' : '❌');
    console.log('   starsGroup:', typeof starsGroup !== 'undefined' ? '✅' : '❌');
    console.log('   ambientLight:', typeof ambientLight !== 'undefined' ? '✅' : '❌');

    // Проверка функций
    console.log('2. Проверка функций:');
    console.log('   initSky:', typeof initSky !== 'undefined' ? '✅' : '❌');
    console.log('   updateSky:', typeof updateSky !== 'undefined' ? '✅' : '❌');
    console.log('   getCurrentGameHour:', typeof getCurrentGameHour !== 'undefined' ? '✅' : '❌');
    console.log('   setGameTime:', typeof setGameTime !== 'undefined' ? '✅' : '❌');
    console.log('   getCurrentGameHour:', typeof getCurrentGameHour !== 'undefined' ? '✅' : '❌');
    console.log('   isDayTime:', typeof isDayTime !== 'undefined' ? '✅' : '❌');
    console.log('   getSunIntensity:', typeof getSunIntensity !== 'undefined' ? '✅' : '❌');
    console.log('   getMoonIntensity:', typeof getMoonIntensity !== 'undefined' ? '✅' : '❌');
    console.log('   isDayTime:', typeof isDayTime !== 'undefined' ? '✅' : '❌');
    console.log('   getSunIntensity:', typeof getSunIntensity !== 'undefined' ? '✅' : '❌');
    console.log('   getMoonIntensity:', typeof getMoonIntensity !== 'undefined' ? '✅' : '❌');

    // Проверка объектов сцены
    console.log('3. Проверка объектов сцены:');
    if (typeof scene !== 'undefined') {
        const sun = scene.getObjectByName('sun');
        const moon = scene.getObjectByName('moon');
        const stars = scene.getObjectByName('stars');
        const ambient = scene.getObjectByName('ambientLight');

        console.log('   Солнце (sun):', sun ? '✅' : '❌');
        console.log('   Луна (moon):', moon ? '✅' : '❌');
        console.log('   Звезды (stars):', stars ? '✅' : '❌');
        console.log('   Ambient (ambientLight):', ambient ? '✅' : '❌');
    } else {
        console.log('   scene: ❌');
    }

    // Тестовые значения
    console.log('4. Тестовые значения:');
    if (typeof gameTime !== 'undefined') {
        console.log('   Текущее время:', gameTime.toFixed(2));
        console.log('   Текущий час:', Math.floor(gameTime));
    }

    if (typeof sunLight !== 'undefined') {
        console.log('   Интенсивность солнца:', sunLight.intensity.toFixed(2));
    }

    if (typeof moonLight !== 'undefined') {
        console.log('   Интенсивность луны:', moonLight.intensity.toFixed(2));
    }

    console.log('=== ПРОВЕРКА ЗАВЕРШЕНА ===');
}

// Запуск проверки
checkSkySystem();
