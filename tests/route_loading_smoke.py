"""Compare actual browser startup payload and exercise deferred route recovery."""
import importlib.util
import os
from pathlib import Path
import re
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

path = Path(__file__).with_name('search_smoke.py')
spec = importlib.util.spec_from_file_location('learnweb_smoke', path)
smoke = importlib.util.module_from_spec(spec)
spec.loader.exec_module(smoke)
original_browser_checks = smoke.browser_checks


def browser_checks(base, executable, note, formula, password, evidence):
    baseline = os.environ.get('MEASURE_EAGER_BASELINE') == '1'
    captures = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=executable, args=['--no-sandbox', '--disable-background-networking'])
        origin = urlsplit(base).netloc
        for width, height in [(1280, 800), (390, 844)]:
            context = browser.new_context(viewport={'width':width,'height':height}, service_workers='block')
            external = []
            transport = []
            def guard(route):
                url = urlsplit(route.request.url)
                if url.netloc != origin:
                    external.append(url.netloc)
                    route.abort()
                else:
                    route.continue_()
            context.route('**/*', guard)
            page = context.new_page()
            page.on('request', lambda req: transport.append(urlsplit(req.url).path))
            page.goto(base + '/')
            expect(page.get_by_role('heading', name='让知识流动起来')).to_be_visible()
            page.wait_for_load_state('networkidle')
            assets = page.evaluate(r"""() => performance.getEntriesByType('resource')
                .filter(e => new URL(e.name).origin === location.origin && /\/assets\/.*\.(js|css)$/.test(new URL(e.name).pathname))
                .map(e=>({name:new URL(e.name).pathname,size:e.encodedBodySize}))""")
            assert assets and all(a['size'] > 0 for a in assets), assets
            initial = sum(a['size'] for a in assets)
            if not baseline:
                assert initial < 550_000, assets
                assert not any(re.search(r'/assets/(NoteDetail|NoteEditor|Admin|ForumPost|Profile)-', a['name']) for a in assets), assets
                if width >= 1000:
                    detail = base + f'/notes/{formula["id"]}'
                    fail_glob = '**/assets/NoteDetail-*.js'
                    page.route(fail_glob, lambda r:r.abort())
                    page.goto(detail)
                    expect(page.get_by_role('alert')).to_have_text('该页面未能载入。可以重试，或用导航栏打开其他页面。')
                    expect(page.get_by_role('link',name='首页',exact=True).first).to_be_visible()
                    page.get_by_role('link',name='首页',exact=True).first.click()
                    expect(page.get_by_role('heading', name='让知识流动起来')).to_be_visible()
                    assert page.url == base + '/'
                    page.goto(detail)
                    expect(page.get_by_role('alert')).to_be_visible()
                    page.unroute(fail_glob)
                    page.get_by_role('button',name='重新载入').click()
                    page.wait_for_url(detail)
                    expect(page.get_by_role('heading',name='数学排版验收',exact=True)).to_be_visible()
                    expect(page.locator('math')).to_have_count(2)
                    assert any('/assets/NoteDetail-' in req for req in transport)
            assert not external, external
            captures.append({'width':width,'initial_js_css_body_bytes':initial,'initial_js_css_count':len(assets)})
            context.close()
        renderer = browser.version
        browser.close()
    result = {'chromium_route_payload':renderer,'initial_asset_measurements':captures,
              'deliberate_chunk_failure_recovered':not baseline}
    if not baseline:
        result['standard_workflows'] = original_browser_checks(base, executable, note, formula, password, evidence)
    return result


smoke.browser_checks = browser_checks
smoke.main()
