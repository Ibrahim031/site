from playwright.sync_api import sync_playwright, expect

def verify_crafting_ui():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Navigate to the game
        page.goto("http://localhost:8000")

        # Click Singleplayer
        page.click("#btn-play")

        # Wait for game to load (not really needed but good practice)
        page.wait_for_timeout(1000)

        # Press 'E' to open inventory
        page.keyboard.press("e")

        # Wait for inventory to be visible
        inventory = page.locator("#inventory")
        expect(inventory).to_be_visible()

        # Take screenshot of 2x2 grid
        page.screenshot(path="verification/inventory_2x2.png")

        # Click toggle to 3x3
        page.click("#btn-toggle-crafting")

        # Wait a bit
        page.wait_for_timeout(500)

        # Take screenshot of 3x3 grid
        page.screenshot(path="verification/inventory_3x3.png")

        browser.close()

if __name__ == "__main__":
    verify_crafting_ui()
