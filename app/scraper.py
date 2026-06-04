import asyncio
import json
import random
import re
from datetime import datetime

from playwright.async_api import async_playwright
from playwright_stealth import Stealth

from app import state


EXTRACT_PRODUCTS_JS = """() => {
    const tiles = document.querySelectorAll('rz-product-tile');
    const products = [];
    for (const tile of tiles) {
        const linkEl   = tile.querySelector('a.tile-image-host');
        const imgEl    = tile.querySelector('img.tile-image');
        const priceEl  = tile.querySelector('rz-tile-price')
                      || tile.querySelector('[class*="price"]');
        const titleEl  = tile.querySelector('.tile-title');

        const url       = linkEl  ? linkEl.href                            : '';
        const name      = linkEl  ? linkEl.title                           : titleEl?.innerText.trim() ?? '';
        const thumbnail = imgEl   ? (imgEl.src || imgEl.dataset.src || '') : '';
        const price     = priceEl ? priceEl.innerText.trim()               : '';

        if (name) products.push({ name, price, thumbnail, url });
    }
    return products;
}"""


def _build_url(category: str, filters: str, page: int) -> str:
    if page == 1:
        return f"{category}/{filters}/" if filters else f"{category}/"
    return f"{category}/page={page};{filters}/" if filters else f"{category}/page={page}/"


def _parse_url(url: str) -> tuple[str, str]:
    clean = url.rstrip("/")
    m = re.match(r"(https?://[^/]+/ua/[^/]+/c\d+)(.*)", clean)
    if not m:
        return clean, ""
    base = m.group(1)
    filters = re.sub(r"page=\d+;?", "", m.group(2).lstrip("/")).strip(";/")
    return base, filters


async def run(job_id: str) -> None:
    job = state.jobs[job_id]
    category, filters = _parse_url(job["url"])

    async def log(msg: str) -> None:
        line = f"[{datetime.now().strftime('%H:%M:%S')}] {msg}"
        job["log"].append(line)
        await state.broadcast(job_id, {"type": "log", "text": line})

    job["status"] = "running"
    await state.broadcast(job_id, {"type": "status", "status": "running"})
    await log(f"Starting: {job['url']}")

    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=False)
            ctx = await browser.new_context(
                viewport={"width": 1280, "height": 900},
                user_agent=(
                    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
                ),
                locale="uk-UA",
            )
            tab = await ctx.new_page()
            await Stealth().apply_stealth_async(tab)
            await tab.mouse.move(random.randint(100, 800), random.randint(100, 600))

            page_num = 1
            while True:
                if job["status"] == "cancelled":
                    await log("Cancelled by user.")
                    break
                if job["max_pages"] and page_num > job["max_pages"]:
                    break

                url = _build_url(category, filters, page_num)
                await log(f"Page {page_num}: {url}")
                await state.broadcast(job_id, {"type": "page_start", "page": page_num, "url": url})

                await tab.goto(url, wait_until="domcontentloaded", timeout=45_000)

                if "зачекайте" in (await tab.title()).lower():
                    await log("⚠️  Cloudflare challenge — waiting 15s...")
                    await asyncio.sleep(15)
                    await tab.goto(url, wait_until="domcontentloaded", timeout=45_000)

                try:
                    await tab.wait_for_selector("rz-product-tile", timeout=20_000)
                except Exception:
                    await log(f"Page {page_num}: no products found — stopping.")
                    break

                await tab.evaluate("window.scrollTo(0, document.body.scrollHeight)")
                await asyncio.sleep(random.uniform(1.5, 2.5))

                products = await tab.evaluate(EXTRACT_PRODUCTS_JS)

                if not products:
                    await log(f"Page {page_num}: 0 products extracted — stopping.")
                    break

                job["products"].extend(products)
                job["pages_done"] = page_num
                job["total_products"] = len(job["products"])

                await log(f"Page {page_num}: {len(products)} products (total {job['total_products']})")
                await state.broadcast(job_id, {
                    "type": "page_done",
                    "page": page_num,
                    "count": len(products),
                    "total": job["total_products"],
                    "products": products,
                })

                page_num += 1
                delay = random.uniform(3, 6)
                await log(f"Sleeping {delay:.1f}s...")
                await asyncio.sleep(delay)

            await browser.close()

        if job["status"] != "cancelled":
            job["status"] = "done"
        job["finished_at"] = datetime.now().isoformat()

        out = f"results_{job_id[:8]}.json"
        with open(out, "w", encoding="utf-8") as f:
            json.dump(job["products"], f, ensure_ascii=False, indent=2)

        await log(f"✅ Done! {job['total_products']} products saved → {out}")
        await state.broadcast(job_id, {
            "type": "status",
            "status": job["status"],
            "total": job["total_products"],
        })

    except Exception as exc:
        job["status"] = "error"
        job["finished_at"] = datetime.now().isoformat()
        await log(f"❌ Error: {exc}")
        await state.broadcast(job_id, {"type": "status", "status": "error", "error": str(exc)})
