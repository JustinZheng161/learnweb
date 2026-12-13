"""Measure the cold editor bundle and verify code preview and exact saved notes."""
import asyncio
import importlib.util
import os
import sys
from pathlib import Path
from time import monotonic
from urllib.parse import urlsplit

from playwright.async_api import expect, async_playwright

path = Path(__file__).with_name("search_smoke.py")
spec = importlib.util.spec_from_file_location("learnweb_smoke", path)
smoke = importlib.util.module_from_spec(spec)
spec.loader.exec_module(smoke)

COMMON = """# 本机验收

**保留正文**

```javascript
const answer = 42;
```

```python
def answer():
    return 42
```
"""

RARE = """
```haskell
answer :: Int
answer = 42
```
"""
PAYLOAD = COMMON + RARE


async def exercise(base, executable, note, formula, password, evidence):
    baseline = os.environ.get("MEASURE_FULL_GRAMMAR_BASELINE") == "1"
    dev = "--dev" in sys.argv
    captures, completed = [], []
    checked_rare_delays = checked_rare_failure = False
    origin = urlsplit(base).netloc

    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(
            executable_path=executable, args=["--no-sandbox", "--disable-background-networking"]
        )

        async def session(width, height):
            context = await browser.new_context(
                viewport={"width": width, "height": height}, service_workers="block"
            )
            external, pageerrors = [], []

            async def guard(route):
                url = urlsplit(route.request.url)
                if url.netloc != origin:
                    external.append(url.netloc)
                    await route.abort()
                else:
                    await route.continue_()

            await context.route("**/*", guard)
            page = await context.new_page()
            page.on("pageerror", lambda err: pageerrors.append(str(err)))
            page.on("response", lambda response: pageerrors.append(
                f"{response.status} {urlsplit(response.url).path}"
            ) if urlsplit(response.url).path.startswith("/api/") and response.status >= 400 else None)
            await page.goto(base + "/login")
            await page.locator("#account").fill("search-fixture")
            await page.locator("#password").fill(password)
            await page.get_by_role("button", name="登录", exact=True).click()
            await page.wait_for_url(base + "/")
            return context, page, external, pageerrors

        for width, height in [(1280, 800), (390, 844), (320, 780)]:
            context, page, external, errors = await session(width, height)
            await page.goto(base + "/notes/new")
            await expect(page.get_by_role("heading", name="新建笔记")).to_be_visible()
            editor = page.locator("textarea.w-md-editor-text-input")
            await expect(editor).to_be_visible()
            await editor.fill(COMMON)
            preview = page.locator(".w-md-editor-preview")
            await expect(preview.get_by_role("heading", name="本机验收")).to_be_visible()
            await expect(preview.locator("strong")).to_have_text("保留正文")
            await expect(preview.locator("code.language-javascript .token.keyword")).to_have_text("const")
            await expect(preview.locator("code.language-python .token.keyword")).to_have_count(2)
            assert await page.evaluate("document.documentElement.scrollWidth === innerWidth"), width
            await page.wait_for_load_state("networkidle")
            assets = await page.evaluate(r"""() => performance.getEntriesByType('resource')
                .filter(e => new URL(e.name).origin === location.origin && /\/assets\/.*\.(js|css)$/.test(new URL(e.name).pathname))
                .map(e => ({name: new URL(e.name).pathname, size: e.encodedBodySize}))""")
            editor_js = [a for a in assets if "/assets/NoteEditor-" in a["name"] and a["name"].endswith(".js")]
            if not dev:
                assert len(editor_js) == 1 and editor_js[0]["size"] > 0, assets
                if not baseline:
                    assert editor_js[0]["size"] < 220_000, editor_js
                    assert sum(a["size"] for a in assets) < 360_000, assets
            assert not any("FullMarkdownGrammar" in a["name"] for a in assets), assets

            pattern = "**/assets/FullMarkdownGrammar-*.js"
            checked_failure = not baseline and not dev and width == 390
            checked_delay = not baseline and not dev and width == 1280
            seen, release = asyncio.Event(), asyncio.Event()

            async def delay_module(route):
                seen.set()
                await release.wait()
                await route.continue_()

            if checked_failure:
                await page.route(pattern, lambda route: route.abort())
            if checked_delay:
                await page.route(pattern, delay_module)
            await editor.fill(PAYLOAD)
            await editor.evaluate("(el) => el.setSelectionRange(18, 18)")
            rare = preview.locator("code.language-haskell")
            await expect(rare).to_contain_text("answer :: Int")
            if checked_delay:
                await asyncio.wait_for(seen.wait(), timeout=5)
                await expect(rare.locator(".token")).to_have_count(0)
                release.set()
                checked_rare_delays = True
            if checked_failure:
                await expect(page.get_by_role("status")).to_have_text("扩展代码着色暂不可用，仍可编辑和保存。")
                await expect(rare.locator(".token")).to_have_count(0)
                checked_rare_failure = True
            else:
                await expect(rare.locator(".token").first).to_be_visible()
            await expect(editor).to_have_value(PAYLOAD)
            await expect(editor).to_be_focused()
            assert await editor.evaluate("el => el.selectionStart === 18 && el.selectionEnd === 18")
            await expect(preview.locator("code.language-javascript .token.keyword")).to_have_text("const")
            if evidence:
                await page.screenshot(path=evidence / f"editor-{width}.png", full_page=True)

            assert not external and not errors, (external, errors)
            captures.append({"width": width, "editor_js_bytes": sum(a["size"] for a in editor_js),
                             "all_js_css_bytes": sum(a["size"] for a in assets)})
            await context.close()

        if not baseline:
            async def writer(worker):
                context, page, external, errors = await session(390, 844)
                publish = page.get_by_role("contentinfo").get_by_role("link", name="发布笔记", exact=True)
                token = await page.evaluate("localStorage.getItem('token')")
                try:
                    for i in range(6):
                        start = monotonic()
                        await publish.click()
                        await page.wait_for_url(base + "/notes/new")
                        title = f"编辑器验收 editor-check-{worker:02}-{i:02}"
                        content = PAYLOAD + f"\n唯一页签 {worker:02}-{i:02}\n"
                        await page.get_by_placeholder("输入笔记标题...").fill(title)
                        await page.locator("textarea.w-md-editor-text-input").fill(content)
                        await page.get_by_placeholder("用逗号分隔多个标签").fill("本地, 关闭外发")
                        await page.get_by_role("switch", name="公开笔记").click()
                        await page.get_by_role("button", name="发布笔记").click()
                        await page.wait_for_url(base + "/profile")
                        response = await page.request.get(
                            base + "/api/notes", params={"search": title},
                            headers={"Authorization": "Bearer " + token}
                        )
                        assert response.ok, response.status
                        payload = await response.json()
                        results = payload["data"]["notes"]
                        assert [(n["title"], n["content"], n["tags"], n["is_public"]) for n in results] == [
                            (title, content, "本地,关闭外发", 0)
                        ], results
                        anonymous = await page.request.get(base + "/api/notes", params={"search": title})
                        assert anonymous.ok and not (await anonymous.json())["data"]["notes"]
                        completed.append(monotonic() - start)
                    assert not external and not errors, (external, errors)
                finally:
                    await context.close()

            start = monotonic()
            await asyncio.gather(*(writer(worker) for worker in range(4)))
            elapsed = monotonic() - start
            assert len(completed) == 24

        version = browser.version
        await browser.close()
    output = {"chromium": version, "assets": captures, "non_loopback_requests": 0,
              "common_language_preview": ["javascript", "python"],
              "uncommon_haskell_parity": True, "focus_and_selection_preserved": True,
              "delayed_module_checks": checked_rare_delays, "blocked_module_checks": checked_rare_failure}
    if completed:
        output["editor_pressure"] = {"concurrency": 4, "browser_saves": len(completed),
                                     "authorized_exact_reads": len(completed),
                                     "anonymous_visibility_checks": len(completed),
                                     "elapsed_seconds": round(elapsed, 3),
                                     "max_seconds_per_save_and_reads": round(max(completed), 3)}
    return output


def browser_checks(*args):
    return asyncio.run(exercise(*args))


if __name__ == "__main__":
    smoke.browser_checks = browser_checks
    smoke.main()
