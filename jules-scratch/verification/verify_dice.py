import asyncio
from playwright.async_api import async_playwright
import os

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page()

        # Get the absolute path to the HTML file
        html_file_path = os.path.abspath('index.html')

        # Go to the local HTML file
        await page.goto(f'file://{html_file_path}')

        # Wait for the initial roll animation to finish
        await page.wait_for_timeout(2000)

        # Take a screenshot of the 6-sided die
        await page.screenshot(path='jules-scratch/verification/screenshot-6-sided.png')

        # --- Verify 4-sided die ---
        await page.locator('.dice-sides-input').fill('4')
        await page.get_by_role('button', name='Roll Dice').click()
        await page.wait_for_timeout(2000) # Wait for roll animation
        await page.screenshot(path='jules-scratch/verification/screenshot-4-sided.png')

        # --- Verify 8-sided die ---
        await page.locator('.dice-sides-input').fill('8')
        await page.get_by_role('button', name='Roll Dice').click()
        await page.wait_for_timeout(2000)
        await page.screenshot(path='jules-scratch/verification/screenshot-8-sided.png')

        # --- Verify 12-sided die ---
        await page.locator('.dice-sides-input').fill('12')
        await page.get_by_role('button', name='Roll Dice').click()
        await page.wait_for_timeout(2000)
        await page.screenshot(path='jules-scratch/verification/screenshot-12-sided.png')

        # --- Verify 20-sided die ---
        await page.locator('.dice-sides-input').fill('20')
        await page.get_by_role('button', name='Roll Dice').click()
        await page.wait_for_timeout(2000)
        await page.screenshot(path='jules-scratch/verification/screenshot-20-sided.png')

        await browser.close()

if __name__ == '__main__':
    asyncio.run(main())
