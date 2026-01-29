import asyncio
from playwright.async_api import async_playwright
import os
import subprocess
import time

async def test_crafting_advanced():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page()

        server = subprocess.Popen(['python3', '-m', 'http.server', '8001'])
        time.sleep(2)

        try:
            await page.goto('http://localhost:8001/index.html')
            await page.click('#btn-play')
            await asyncio.sleep(1)
            await page.keyboard.press('e')

            # 1. Test Workbench (2x2) in 2x2 grid
            print("Testing Workbench 2x2...")
            await page.evaluate("""() => {
                inventory.slots[0] = { type: 5, count: 64 }; // Planks
                // Manually place in 2x2 grid (default)
                craftingSlots[0] = { type: 5, count: 1 };
                craftingSlots[1] = { type: 5, count: 1 };
                craftingSlots[2] = { type: 5, count: 1 };
                craftingSlots[3] = { type: 5, count: 1 };
                updateCrafting();
            }""")

            result_type = await page.evaluate("craftingResult.type")
            print(f"Workbench result type (expected 8): {result_type}")

            # 2. Test Pickaxe (3x3)
            print("Testing Pickaxe 3x3...")
            # Switch to 3x3
            await page.click('#btn-toggle-crafting')

            await page.evaluate("""() => {
                // Clear slots
                for(let i=0; i<9; i++) craftingSlots[i] = { type: null, count: 0 };
                // Planks (5) and Sticks (7)
                craftingSlots[0] = { type: 5, count: 1 };
                craftingSlots[1] = { type: 5, count: 1 };
                craftingSlots[2] = { type: 5, count: 1 };
                craftingSlots[4] = { type: 7, count: 1 };
                craftingSlots[7] = { type: 7, count: 1 };
                updateCrafting();
            }""")

            result_type = await page.evaluate("craftingResult.type")
            print(f"Pickaxe result type (expected 9): {result_type}")

            # 3. Test flexible 2x2 workbench in 3x3 grid
            print("Testing flexible 2x2 workbench in 3x3 grid...")
            await page.evaluate("""() => {
                // Clear slots
                for(let i=0; i<9; i++) craftingSlots[i] = { type: null, count: 0 };
                // Place 2x2 in bottom-right corner of 3x3 grid
                craftingSlots[4] = { type: 5, count: 1 };
                craftingSlots[5] = { type: 5, count: 1 };
                craftingSlots[7] = { type: 5, count: 1 };
                craftingSlots[8] = { type: 5, count: 1 };
                updateCrafting();
            }""")

            result_type = await page.evaluate("craftingResult.type")
            print(f"Flexible Workbench result type (expected 8): {result_type}")

        finally:
            server.terminate()
            await browser.close()

if __name__ == "__main__":
    asyncio.run(test_crafting_advanced())
