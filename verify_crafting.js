
const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage();
    await page.goto('file://' + process.cwd() + '/index.html');

    // 1. Add some wood to inventory
    await page.evaluate(() => {
        inventory.addItem(3, 16); // 16 Wood
        updateInventoryUI();
    });

    // 2. Open inventory
    await page.keyboard.press('e');

    // 3. Verify wood is in inventory (slot 0 is usually first in inventory-grid)
    const firstSlotIcon = await page.locator('#inventory-grid .slot .icon').first();
    // Check if it has background image
    const style = await firstSlotIcon.getAttribute('style');
    if (!style || !style.includes('data:image/png;base64')) {
        console.error('Wood not found in inventory');
        process.exit(1);
    }
    console.log('Wood found in inventory');

    // 4. Drag wood to crafting grid
    // We'll simulate this by modifying the data directly since manual drag with mouse events in Playwright can be tricky with this custom implementation
    await page.evaluate(() => {
        // Move 1 wood from inventory[0] to craftingSlots[0]
        const woodSlot = inventory.slots[0];
        if (woodSlot.type === 3 && woodSlot.count > 0) {
            woodSlot.count--;
            if (woodSlot.count === 0) woodSlot.type = null;

            craftingSlots[0] = { type: 3, count: 1 };
            updateCrafting();
            updateInventoryUI();
        }
    });

    // 5. Verify crafting result (Planks - ID 5)
    const resultIcon = await page.locator('#crafting-result .icon');
    const resultStyle = await resultIcon.getAttribute('style');
    if (!resultStyle || !resultStyle.includes('data:image/png;base64')) {
        console.error('Crafting result not found');
        // Let's check what's in the slots
        const slots = await page.evaluate(() => craftingSlots.map(s => s.type));
        console.log('Crafting slots:', slots);
        const result = await page.evaluate(() => craftingResult);
        console.log('Crafting result:', result);
        process.exit(1);
    }
    console.log('Planks found in result slot');

    // 6. Click result to craft
    await page.click('#crafting-result');

    // 7. Verify planks in inventory
    const inventoryItems = await page.evaluate(() => inventory.slots.map(s => s.type));
    if (!inventoryItems.includes(5)) {
        console.error('Planks not found in inventory after crafting');
        process.exit(1);
    }
    console.log('Planks successfully crafted and added to inventory');

    await browser.close();
    console.log('Verification successful!');
})();
