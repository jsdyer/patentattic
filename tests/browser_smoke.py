"""Exercise the shipped application against its built distribution in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with ThreadingHTTPServer(("127.0.0.1",0), partial(SimpleHTTPRequestHandler,directory=root / "dist")) as server:
    Thread(target=server.serve_forever,daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
        page = browser.new_page(viewport={"width":390,"height":844})
        errors = []
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.goto(base + '/')
        page.locator('#filters:not([hidden])').wait_for()
        assert 'pre-grant applications' in page.locator('#coverage').inner_text()
        page.fill('#query','G01S')
        assert 'matches' in page.locator('#status').inner_text()
        page.locator('#reset-filters').click()
        assert page.locator('#query').input_value() == ''
        page.locator('#records article button').first.click()
        assert 'Final fee received' in page.locator('#detail-fields').inner_text()
        page.get_by_role('button',name='Close details').click()
        page.select_option('#collection','catalog')
        page.get_by_text('22 selected Canadian publications').wait_for()
        page.fill('#query','autofocus')
        assert page.locator('#records article').count() > 0
        assert not errors, errors
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        page.locator('#family-tab').click()
        page.locator('#families article').first.wait_for()
        page.fill('#family-query','snow & rain')
        assert 'snow+%26+rain' in page.locator('#worldwide').get_attribute('href')
        page.locator('#family-filters button').click()
        assert page.locator('#family-query').input_value() == ''
        if (root / 'dist/family-index.json').exists():
            assert page.locator('#office-title').is_visible()
            page.locator('#office-title').click()
            page.locator('#office-bars button').first.click()
            assert page.locator('#family-office').input_value()
            assert page.locator('.pub-dates .match').count() > 0
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
            page.locator('#family-filters button').click()
            assert page.locator('#family-office').input_value() == ''
            assert page.locator('.pub-dates .match').count() == 0
            page.locator('.pub-dates .baseline').first.wait_for()
        page.locator('#canada-tab').click()
        assert page.locator('#query').input_value() == 'autofocus'
        page.select_option('#collection','pregrants')
        page.locator('[data-family]').first.click()
        assert page.locator('#family-query').input_value().isdigit()
        assert page.locator('#families article').count() == 1
        page.go_back()
        assert page.locator('#query').is_visible()
        page.goto(base + '/date-my-find/?country=CA&number=CA+116%2C463')
        page.get_by_text('Grant date · 1909-02-02').wait_for()
        page.locator('input[name="number"]').fill('CA3273590A1')
        page.get_by_role('button',name='Find exact number').click()
        page.get_by_text('Application publication date · 2025-11-29').wait_for()
        page.select_option('[name="country"]','US')
        page.locator('input[name="number"]').fill('975285')
        page.get_by_role('button',name='Find exact number').click()
        assert page.get_by_role('link',name='Open the original US patent PDF').get_attribute('href').endswith('/0975285')
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        static = browser.new_context(java_script_enabled=False)
        view = static.new_page()
        view.goto(base + '/date-my-find/robertson-screw/')
        assert '1909-02-02' in view.locator('main').inner_text()
        static.close()
        assert not errors, errors
        browser.close()
    server.shutdown()
