"""Run with Python Playwright and Chromium. Supply name=URL pairs for local builds."""
import argparse, pathlib, shutil, json
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser()
parser.add_argument("routes",nargs="+")
parser.add_argument("--out",default="review")
args=parser.parse_args()
out=pathlib.Path(args.out)
out.mkdir(parents=True, exist_ok=True)
issues=[]
with sync_playwright() as api:
    browser=api.chromium.launch(executable_path=shutil.which("chromium"))
    for route in args.routes:
        name,url=route.split("=",1)
        for width,height in [(1320,950),(768,1024),(390,844),(320,740)]:
            page=browser.new_page(viewport=dict(width=width,height=height),reduced_motion="reduce")
            page.on("pageerror",lambda exc:issues.append([name,width,str(exc)[:160]]))
            res=page.goto(url,wait_until='domcontentloaded',timeout=60000)
            if res and res.status>=400: issues.append([name,width,res.status])
            page.wait_for_timeout(450)
            page.evaluate("document.fonts.ready")
            page.add_style_tag(content="nextjs-portal{display:none!important}")
            size=page.evaluate("document.documentElement.scrollWidth")
            if size>width:issues.append([name,width,"overflow",size])
            page.screenshot(path=out/f"{name}-{width}.png",full_page=True,animations="disabled")
            page.keyboard.press("Tab")
            if not page.evaluate("document.activeElement!==document.body"):issues.append([name,width,"no focus"])
            page.close()
        print(name,flush=True)
(out/'issues.json').write_text(json.dumps(issues,indent=2))
print(issues)
raise SystemExit(bool(issues))
