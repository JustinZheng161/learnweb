"""Exercise the built localhost app, its actual SQLite database, and real Chromium."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import secrets
import signal
import shutil
import socket
import sqlite3
import subprocess
import tempfile
from time import monotonic, sleep
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen


def unused_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def check_json(base, path, data=None, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    payload = json.dumps(data).encode() if data is not None else None
    with urlopen(Request(base + path, data=payload, headers=headers), timeout=10) as response:
        decoded = json.load(response)
        assert decoded["success"], decoded
        return decoded["data"]


def healthy(base, path, process):
    for _ in range(160):
        if process.poll() is not None:
            raise RuntimeError(f"process stopped with code {process.returncode}")
        try:
            with urlopen(base + path, timeout=1) as response:
                assert response.status == 200
                return
        except (OSError, AssertionError):
            sleep(0.1)
    raise RuntimeError(f"no successful HTTP response: {base}{path}")


def fixture(base, db_file):
    password = secrets.token_urlsafe(24)
    account = check_json(base, "/api/auth/register", {
        "username": "search-fixture", "email": "local-fixture@example.test",
        "password": password,
    })
    token = account["token"]
    note = check_json(base, "/api/notes", {
        "title": "线性代数 100% 笔记", "content": "矩阵乘法与特征值", "category": "学习笔记"
    }, token)
    check_json(base, "/api/notes", {
        "title": "线性代数 100X 笔记", "content": "这是不同的条目", "category": "考试复习"
    }, token)
    check_json(base, "/api/notes", {
        "title": "线性代数 100% 私人笔记", "content": "仅作者可见", "category": "学习笔记",
        "is_public": False
    }, token)
    formula = check_json(base, "/api/notes", {
        "title": "数学排版验收", "content": "行内公式 $x^2$。\n\n$$\na^2+b^2=c^2\n$$",
        "file_type": "latex", "category": "学习笔记",
    }, token)
    newer = check_json(base, "/api/forum", {
        "title": "线性代数较新帖子", "content": "基础问题", "category": "问题求助"
    }, token)
    older = check_json(base, "/api/forum", {
        "title": "线性代数热门帖子", "content": "矩阵讨论", "category": "学习交流"
    }, token)
    check_json(base, f"/api/forum/{older['id']}/replies", {"content": "有一个回复"}, token)
    db = sqlite3.connect(db_file)
    with db:
        db.execute("UPDATE users SET role='admin' WHERE id=?", (account["user"]["id"],))
        db.execute("UPDATE forum_posts SET created_at=? WHERE id=?", ("2025-01-01T01:00:00.000Z", newer["id"]))
        db.execute("UPDATE forum_posts SET created_at=? WHERE id=?", ("2025-01-01T00:00:00.000Z", older["id"]))
        db.executemany("INSERT INTO notes(id,user_id,title,content,category,created_at,updated_at)"
                       " VALUES (?,?,?,?,?,'2025-01-01','2025-01-01')",
                       [(f"page-{i:02}", account["user"]["id"], f"分页条目 {i:02}", "同一创建时间", "项目文档")
                        for i in range(12)])
        db.executemany("INSERT INTO notes(id,user_id,title,content,category)"
                       " VALUES (?,?,?,?,?)",
                       [(f"load-{i:05}", account["user"]["id"], f"资料 {i:05}", "普通练习资料", "项目文档")
                        for i in range(25000)])
        db.execute("UPDATE notes SET content=? WHERE id='load-00042'",
                   ("这是铺垫内容。" * 60 + "在这里出现 [a+b]*，后面还有一句。",))
    db.close()
    return note, token, older, newer, formula, password


def search(base, collection, **kwargs):
    return check_json(base, f"/api/{collection}?{urlencode(kwargs)}")


def pressure(base, note, older, newer):
    def check(index):
        start = monotonic()
        kind = index % 4
        if kind == 0:
            data = search(base, "notes", search="100%")
            assert data["pagination"]["total"] == 1
            assert [(n["id"], n["content"]) for n in data["notes"]] == [(note["id"], "矩阵乘法与特征值")]
        elif kind in (1, 2):
            data = search(base, "forum", search="线性代数", sort="hottest" if kind == 1 else "newest")
            assert data["pagination"]["total"] == 2
            assert [n["id"] for n in data["posts"]] == ([older["id"], newer["id"]] if kind == 1
                                                       else [newer["id"], older["id"]])
        else:
            data = search(base, "notes", search="分页条目", page=2, limit=10)
            assert data["pagination"]["total"] == 12
            assert [n["id"] for n in data["notes"]] == ["page-10", "page-11"]
        return monotonic() - start

    runs, workers = 128, 12
    started = monotonic()
    with ThreadPoolExecutor(max_workers=workers) as pool:
        durations = list(pool.map(check, range(runs)))
    return {"checks": runs, "concurrency": workers, "max_seconds": round(max(durations), 4),
            "elapsed_seconds": round(monotonic() - started, 4)}


def browser_checks(base, executable, note, formula, password, evidence=None):
    from playwright.sync_api import Error, expect, sync_playwright

    def search_url(**query):
        return base + "/search?" + urlencode(query)

    def fill(page, text):
        page.get_by_role("textbox", name="搜索笔记、帖子", exact=True).fill(text)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=executable, args=["--no-sandbox"])
        pages = []
        for viewport in ({"width": 1280, "height": 800}, {"width": 390, "height": 844}, {"width": 320, "height": 780}):
            page = browser.new_page(viewport=viewport)
            unexpected, failures = [], []
            page.on("request", lambda req: unexpected.append(req.url)
                    if urlsplit(req.url).netloc not in ("", urlsplit(base).netloc) else None)
            page.on("pageerror", lambda error: failures.append(str(error)))
            controls = page.get_by_role("group", name="内容范围")
            filters = page.get_by_role("group", name="分类")
            results = page.get_by_role("region", name="搜索结果")
            field = page.get_by_role("textbox", name="搜索笔记、帖子", exact=True)
            page.goto(search_url(q="线性代数", category="学习笔记"))
            expect(page.get_by_role("heading", name=note["title"])).to_be_visible()
            expect(page.get_by_text("矩阵乘法与特征值")).to_be_visible()
            expect(page.get_by_text("search-fixture", exact=True)).to_be_visible()
            expect(controls.get_by_role("button", name="笔记", exact=True)).to_have_attribute("aria-pressed", "true")
            expect(filters.get_by_role("button", name="学习笔记", exact=True)).to_have_attribute("aria-pressed", "true")
            expect(results.get_by_role("status")).to_have_text("共 1 条笔记")
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth"), viewport
            if evidence:
                page.screenshot(path=evidence / f"candidate-notes-{viewport['width']}.png", full_page=True)
            assert page.get_by_text("仅作者可见").count() == 0
            assert page.get_by_role("heading", name="线性代数 100X 笔记").count() == 0
            controls.get_by_role("button", name="论坛帖子", exact=True).click()
            expect(controls.get_by_role("button", name="论坛帖子", exact=True)).to_have_attribute("aria-pressed", "true")
            assert "category=" not in page.url
            expect(results.get_by_role("heading", level=3).first).to_have_text("线性代数较新帖子")
            expect(page.get_by_role("button", name="学习交流", exact=True)).to_be_visible()
            expect(page.get_by_role("button", name="学习笔记", exact=True)).to_have_count(0)
            page.get_by_role("button", name="最热", exact=True).click()
            expect(results.get_by_role("heading", level=3).first).to_have_text("线性代数热门帖子")
            if evidence:
                page.screenshot(path=evidence / f"candidate-forum-{viewport['width']}.png", full_page=True)
            page.get_by_role("button", name="问题求助", exact=True).click()
            expect(page.get_by_role("heading", name="线性代数较新帖子")).to_be_visible()
            expect(page.get_by_role("heading", name="线性代数热门帖子")).to_have_count(0)

            page.goto(search_url(q="分页条目", page=3))
            expect(page.get_by_role("status")).to_have_text("第 3 页不存在")
            page.get_by_role("button", name="返回第 1 页").press("Enter")
            expect(page.get_by_role("heading", name="分页条目 00")).to_be_visible()
            expect(results.get_by_role("heading", name="搜索结果")).to_be_focused()
            expect(page.get_by_role("button", name="第 1 页", exact=True)).to_have_attribute("aria-current", "page")
            expect(page.get_by_role("button", name="上一页", exact=True)).to_be_disabled()
            page.get_by_role("button", name="下一页", exact=True).press("Enter")
            expect(page.get_by_role("heading", name="分页条目 10")).to_be_visible()
            expect(page.get_by_role("button", name="第 2 页", exact=True)).to_have_attribute("aria-current", "page")
            expect(page.get_by_role("status")).to_have_text("共 12 条笔记 · 第 2 / 2 页")
            page.go_back()
            expect(page.get_by_role("heading", name="分页条目 00")).to_be_visible()
            page.go_forward()
            expect(page.get_by_role("heading", name="分页条目 10")).to_be_visible()
            page.get_by_role("button", name="最热", exact=True).click()
            expect(page.get_by_role("heading", name="分页条目 00")).to_be_visible()
            expect(page.get_by_role("heading", name="分页条目 10")).to_have_count(0)

            page.route("**/api/notes?*", lambda route: route.abort(), times=1)
            fill(page, "100%")
            expect(page.get_by_role("alert")).to_contain_text("搜索暂时不可用，请重试。")
            expect(page.get_by_role("heading", name="分页条目 00")).to_have_count(0)
            if evidence:
                page.screenshot(path=evidence / f"candidate-error-{viewport['width']}.png", full_page=True)
            page.get_by_role("button", name="重试", exact=True).press("Enter")
            expect(results.get_by_role("heading", name="搜索结果")).to_be_focused()
            expect(page.get_by_role("heading", name=note["title"])).to_be_visible()
            assert page.get_by_role("heading", name="线性代数 100X 笔记").count() == 0
            page.locator(f'a[href="/notes/{note["id"]}"]').filter(has_text=note["title"]).click()
            expect(page.get_by_role("heading", name=note["title"])).to_be_visible()
            expect(page.get_by_text("矩阵乘法与特征值", exact=True)).to_be_visible()

            page.goto(search_url(q="100%"))
            expect(page.get_by_role("heading", name=note["title"])).to_be_visible()
            stalled = []
            dropped = []
            page.on("requestfailed", lambda req: dropped.append(req.url))
            page.route("**/api/notes?*search=older*",
                       lambda route: stalled.append(route), times=1)
            fill(page, "older")
            for _ in range(60):
                if stalled:
                    break
                page.wait_for_timeout(20)
            assert len(stalled) == 1
            expect(results.get_by_role("status")).to_have_text("正在查找笔记…")
            expect(results.locator("[aria-busy=true]")).to_have_count(1)
            expect(page.get_by_role("heading", name=note["title"])).to_have_count(0)
            fill(page, "分页条目")
            field.press("Enter")
            expect(page.get_by_role("heading", name="分页条目 00")).to_be_visible()
            assert any("search=older" in url for url in dropped), dropped
            try:
                stalled[0].abort()
            except Error:
                # The application has already cancelled this browser request.
                pass
            page.goto(search_url(q="100%"))
            expect(page.get_by_role("heading", name=note["title"])).to_be_visible()
            field.dispatch_event("compositionstart")
            fill(page, "zho")
            page.wait_for_timeout(540)
            assert "zho" not in page.url
            assert not page.locator(".lw-search-card").count()
            fill(page, "没有这条资料")
            field.dispatch_event("compositionend")
            field.press("Enter")
            expect(results.get_by_role("status")).to_have_text("共 0 条笔记")
            expect(results.get_by_text("未找到与「没有这条资料」相关的笔记")).to_be_visible()
            if evidence:
                page.screenshot(path=evidence / f"candidate-empty-{viewport['width']}.png", full_page=True)
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth"), viewport
            results.get_by_role("button", name="清除关键词", exact=True).press("Enter")
            expect(field).to_be_focused()
            expect(field).to_have_value("")
            expect(page.get_by_role("heading", name="浏览笔记")).to_be_visible()

            page.goto(search_url(q="[a+b]*"))
            expect(results.get_by_role("heading", name="资料 00042")).to_be_visible()
            expect(results.locator("mark")).to_have_text("[a+b]*")
            assert results.locator(".lw-search-excerpt").inner_text().startswith("…")
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth"), viewport

            # StrictMode in dev can mount the effect twice. Keep the fault until the retry.
            page.route("**/api/forum/categories", lambda route: route.abort())
            page.goto(search_url(q="线性代数", tab="forum"))
            expect(page.get_by_role("heading", name="线性代数较新帖子")).to_be_visible()
            retry = page.get_by_role("button", name="重新加载分类", exact=True)
            expect(retry).to_be_visible()
            page.unroute("**/api/forum/categories")
            retry.press("Enter")
            expect(filters.get_by_role("button", name="问题求助", exact=True)).to_be_visible()
            expect(retry).to_have_count(0)
            assert not failures, failures
            assert not unexpected, unexpected
            pages.append(viewport)
            page.close()
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        extra_failures = []
        page.on("pageerror", lambda err: extra_failures.append(str(err)))
        page.goto(base + f'/notes/{formula["id"]}')
        expect(page.get_by_role("heading", name="数学排版验收")).to_be_visible()
        expect(page.locator(".katex .katex-mathml math")).to_have_count(2)
        expect(page.locator(".katex-display .katex-mathml math")).to_have_count(1)
        expect(page.locator("annotation").first).to_have_text("x^2")

        page.goto(base + "/forum")
        expect(page.get_by_role("heading", name="社区论坛")).to_be_visible()
        expect(page.locator('a').filter(has_text="线性代数热门帖子").last).to_be_visible()
        page.get_by_placeholder("搜索帖子...").fill("较新")
        expect(page.locator("h3").filter(has_text="线性代数较新帖子")).to_be_visible()
        expect(page.locator("h3").filter(has_text="线性代数热门帖子")).to_have_count(0)

        page.goto(base + "/login")
        page.locator("#account").fill("search-fixture")
        page.locator("#password").fill(password)
        page.get_by_role("button", name="登录", exact=True).click()
        page.wait_for_url(base + "/")
        page.goto(base + "/admin")
        expect(page.get_by_text("笔记总数", exact=True).locator("..").get_by_text("25016", exact=True)).to_be_visible()
        expect(page.get_by_text("帖子总数", exact=True).locator("..").get_by_text("2", exact=True)).to_be_visible()
        page.get_by_role("button", name="用户管理", exact=True).click()
        page.get_by_placeholder("搜索...").fill("search-fixture")
        expect(page.get_by_text("local-fixture@example.test", exact=True)).to_be_visible()

        page.goto(base + "/profile")
        expect(page.get_by_text("笔记", exact=True).locator("..").get_by_text("25016", exact=True).first).to_be_visible()
        page.route("**/api/users/*/stats", lambda route: route.abort())
        page.reload()
        expect(page.get_by_text("笔记", exact=True).locator("..").get_by_text("0", exact=True).first).to_be_visible()
        page.unroute("**/api/users/*/stats")

        page.goto(base + f'/notes/{note["id"]}/edit')
        toggle = page.get_by_role("switch", name="公开笔记")
        expect(toggle).to_have_attribute("aria-checked", "true")
        page.get_by_placeholder("用逗号分隔多个标签").fill("矩阵,  线性代数")
        toggle.click()
        expect(toggle).to_have_attribute("aria-checked", "false")
        page.get_by_role("button", name="保存修改", exact=True).click()
        page.wait_for_url(base + "/profile")
        edited = check_json(base, f'/api/notes/{note["id"]}',
                            token=page.evaluate("localStorage.getItem('token')"))
        assert edited["is_public"] == 0 and edited["tags"] == "矩阵,线性代数"
        page.goto(base + f'/notes/{note["id"]}/edit')
        expect(toggle).to_have_attribute("aria-checked", "false")
        toggle.click()
        page.get_by_role("button", name="保存修改", exact=True).click()
        page.wait_for_url(base + "/profile")
        assert check_json(base, f'/api/notes/{note["id"]}')["is_public"] == 1
        assert not extra_failures, extra_failures
        version = browser.version
        browser.close()
    return {"chromium": version, "verified_viewports": pages, "non_loopback_requests": 0}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", required=True, help="path to a local Chromium executable")
    parser.add_argument("--evidence", type=Path, help="optional directory to save synthetic fixture screenshots")
    parser.add_argument("--dev", action="store_true", help="test Vite development mode, not preview")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    if args.evidence:
        args.evidence.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="learnweb-check-") as sandbox:
        temp = Path(sandbox)
        db = temp / "data" / "fixture.sqlite"
        api_port, web_port = unused_port(), unused_port()
        while web_port == api_port:
            web_port = unused_port()
        api, web = f"http://127.0.0.1:{api_port}", f"http://127.0.0.1:{web_port}"
        env = dict(os.environ, PORT=str(api_port), HOST="127.0.0.1", DB_PATH=str(db),
                   JWT_SECRET=secrets.token_urlsafe(32), LEARNWEB_API_PORT=str(api_port),
                   LEARNWEB_WEB_ORIGIN=web)
        procs = []
        with (temp / "api.log").open("w+") as api_log, (temp / "web.log").open("w+") as web_log:
            try:
                server = temp / "server"
                server.mkdir()
                if args.dev:
                    shutil.copytree(root / "server/src", server / "src")
                    shutil.copyfile(root / "server/tsconfig.json", server / "tsconfig.json")
                    server_cmd = ["node", "node_modules/ts-node-dev/lib/bin.js",
                                  "--respawn", "--transpile-only", "src/index.ts"]
                else:
                    shutil.copytree(root / "server/dist", server / "dist")
                    server_cmd = ["node", "dist/index.js"]
                (server / "node_modules").symlink_to(root / "server/node_modules", target_is_directory=True)
                procs.append(subprocess.Popen(server_cmd, cwd=server, env=env, start_new_session=os.name == "posix",
                                              stdout=api_log, stderr=subprocess.STDOUT))
                healthy(api, "/api/health", procs[0])
                cmd = ["node", "node_modules/vite/bin/vite.js"]
                if not args.dev:
                    cmd.append("preview")
                cmd += ["--port", str(web_port)]
                procs.append(subprocess.Popen(cmd, cwd=root / "client", env=env,
                                              stdout=web_log, stderr=subprocess.STDOUT))
                healthy(web, "/", procs[1])
                note, token, older, newer, formula, password = fixture(api, db)
                assert len(check_json(api, "/api/notes?search=100%25", token=token)["notes"]) == 2
                output = {"mode": "development" if args.dev else "built preview",
                          "browser": browser_checks(web, args.chromium, note, formula, password, args.evidence),
                          "http_pressure": pressure(web, note, older, newer),
                          "synthetic_background_notes": 25000}
                print(json.dumps(output, ensure_ascii=False, indent=2))
            except Exception:
                api_log.seek(0)
                web_log.seek(0)
                print("api log tail:", api_log.read()[-4000:])
                print("web log tail:", web_log.read()[-4000:])
                raise
            finally:
                for proc in reversed(procs):
                    try:
                        if os.name == "posix" and proc is procs[0]:
                            os.killpg(proc.pid, signal.SIGTERM)
                        else:
                            proc.terminate()
                    except ProcessLookupError:
                        pass
                    try:
                        proc.wait(timeout=5)
                    except subprocess.TimeoutExpired:
                        proc.kill()
                        proc.wait(timeout=5)


if __name__ == "__main__":
    main()
