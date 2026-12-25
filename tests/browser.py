"""Exercise browser polling with two virtual controllers. Run npm run build and node build.mjs --test first."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright


def drive():
    with sync_playwright() as playwright:
        opts = {"headless": True, "args": ["--enable-unsafe-swiftshader"]}
        if os.getenv("CHROMIUM_PATH"):
            opts["executable_path"] = os.environ["CHROMIUM_PATH"]
            opts["args"] += ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl",
                             "--ignore-gpu-blocklist", "--in-process-gpu", "--disable-dev-shm-usage",
                             "--no-zygote"]
        browser = playwright.chromium.launch(**opts)
        errors, remote = [], []
        page = browser.new_page(viewport={"width": 1024, "height": 576})
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text[:400]) if m.type == "error" else None)
        page.on("request", lambda r: remote.append(r.url) if r.url.startswith("http") else None)
        page.add_init_script("""
            window.pads=[null,null,null]
            window.pad=(index,btn=-1,x=0,y=0)=>pads[index]={index,id:'Xbox Wireless Controller',
              mapping:'standard',connected:true,axes:[x,y],
              buttons:Array.from({length:17},(_,i)=>({pressed:btn===i,value:Number(btn===i)}))}
            Object.defineProperty(navigator,'getGamepads',{value:()=>pads})
            // Deterministic presentation at 30 Hz, independent of software WebGL throughput.
            window.ms=50
            window.requestAnimationFrame=fn=>{window.paint=fn;return 1}
            window.draw=(n=1)=>{while(n-->0)paint(ms+=1000/30)}
            window.skip=(n)=>{while(n-->0){wan.world.step(wan.devices.edges);wan.devices.consume()}}
        """)
        page.goto(Path("test.html").resolve().as_uri(), wait_until="domcontentloaded")
        page.wait_for_function("!!window.paint", polling=50)
        def step(js, read="true"):
            return page.evaluate("()=>{" + js + ";draw();return " + read + "}")

        phases = "ps.map(p=>p.f?.phase)"
        assert step("draw();pad(2,0);pad(0)", "wan.devices.slots") == [2, None]
        assert step("pad(2);pad(0,0)", "wan.devices.slots") == [2, 0]
        step("pad(2,-1,.7,0);pad(0,-1,-.8,0)")
        assert page.locator("#tip").text_content().startswith("Both sticks checked")
        assert step("pad(0,2);pad(2)", "wan.guide")
        assert not step("pad(0,1)", "wan.guide")
        assert step("pad(0);pad(2,0)", "wan.mode") == "play"
        page.keyboard.press("1")
        start = step("window.ps=wan.world.ps;pad(2)", "ps.map(p=>p.x)")
        moved = step("pad(2,-1,-1);pad(0,-1,1);draw(2)", "ps.map(p=>p.x)")
        assert start[0] > moved[0] and start[1] < moved[1]
        step("""pad(0);pad(2);for(let i=0;i<2;i++){
               const p=ps[i];p.px=p.x=1.66+i*.82;p.pz=p.z=4.17;p.vx=p.vz=0}""")
        assert step("pad(2,0);pad(0,0)", phases) == ["aim","aim"]
        assert step("draw(5)", phases) == ["charge","charge"]
        assert step("pads[2]=null", "wan.mode") == "pause"
        assert step("pad(1,0);pad(0)", "wan.devices.slots") == [1,0]
        step("pad(1)")
        assert step("pad(0,0)", "wan.mode") == "play"
        assert step("draw(2);pad(0)", phases) == ["aim","aim"]
        step("pad(1,0,-.63,.77);pad(0,0,.68,.73);draw(2);skip(26)")
        assert step("", "ps[0].dir<0&&ps[1].dir>.63")
        assert step("pad(1)", phases) == ["flight","charge"]
        step("skip(38)")
        assert step("pad(0)", phases) == ["drift","flight"]
        casts = step("", "ps.map(p=>p.f.cast)")
        assert casts[1] > casts[0] + 1
        assert step("skip(280)", phases) == ["bite","bite"]
        assert step("pad(1,0)", phases) == ["reel","bite"]
        assert step("pad(0,0)", phases) == ["reel","reel"]
        assert step("pad(1,0,-1);pad(0,0,1);draw();skip(15)", "ps[0].f.rod<-.8&&ps[1].f.rod>.8")
        assert page.locator(".arrow.correct").count() == 2
        assert step("pad(1);pad(0);draw();skip(31);pad(1,0);pad(0,0);draw();skip(2000)", phases) == ["land","land"]
        step("pad(1);pad(0)")
        assert step("pad(1,0);pad(0,1)", "ps.map(p=>[p.caught,p.kept])") == [[1,1],[1,0]]
        assert step("pad(0);pad(1);window.dispatchEvent(new Event('blur'))","wan.mode") == "pause"
        # The tour uses a separate camera and must leave the paused game intact.
        before = step("pad(0);pad(1)", "[wan.ticks,ps.map(p=>[p.x,p.z,p.caught,p.kept])]")
        title = "document.querySelector('#placeTitle').textContent"
        assert step("pad(0,8)", title) == "The riverbank"
        assert step("pad(0,15)", title) == "Into the lake"
        assert step("pad(0);draw();pad(1,15)", title) == "The camper"
        assert step("pad(1,0)", "document.querySelector('#freeze').textContent") == "Play"
        assert step("pad(1);wan.shot(24)", "document.querySelector('#quote').style.opacity") == "1"
        assert step("wan.shot(26)", "document.querySelector('#freeze').textContent") == "Replay"
        assert step("pad(1,0)", title) == "The riverbank"
        assert step("pad(1,1)", "document.querySelector('#travel').hidden && wan.mode==='pause'")
        assert step("pad(1)", "[wan.ticks,ps.map(p=>[p.x,p.z,p.caught,p.kept])]") == before
        assert step("pad(0,0)", "wan.mode") == "play"
        assert step("pad(0);draw()", phases) == [None,None]
        assert not errors and not remote, (errors,remote)
        print("Dual pad test passed. Casts in metres", casts)
        page.close()

        # Check the final offline file separately with real keyboard events.
        page=browser.new_page(viewport={'width':1366,'height':768},offline=True)
        remote=[];errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        page.on('request',lambda r:remote.append(r.url) if r.url.startswith('http') else None)
        page.goto(Path('Wanapitei.html').resolve().as_uri(),wait_until='domcontentloaded')
        page.wait_for_selector('#start',state='visible')
        assert page.evaluate('window.wan===undefined')
        page.keyboard.press('t')
        page.wait_for_selector('#travel',state='visible')
        page.keyboard.press('Space')
        page.keyboard.press('ArrowRight')
        page.wait_for_function("document.querySelector('#placeTitle').textContent==='Into the lake'")
        page.locator('#chapters button').nth(2).click()
        page.wait_for_function("document.querySelector('#placeTitle').textContent==='The camper'")
        page.keyboard.press('Escape')
        page.wait_for_selector('#start',state='visible')
        page.keyboard.press('Enter')
        page.wait_for_selector('#hud',state='visible')
        page.keyboard.press('x')
        page.wait_for_function("document.querySelector('#act0').textContent.includes('Hold')&&document.querySelector('#meter0').hidden===false")
        page.keyboard.down('x')
        page.wait_for_function("document.querySelector('#act0').textContent.includes('Release')")
        page.keyboard.up('x')
        page.wait_for_function("document.querySelector('#act0').textContent.includes('Watch')||document.querySelector('#act0').textContent.includes('Bite')")
        page.keyboard.press('Escape')
        page.wait_for_selector('#start',state='visible')
        assert page.locator('#title').text_content()=='Paused'
        assert not errors and not remote,(errors,remote)
        print('Offline release passed. Three scenes, menu return, play, keyboard cast, pause. No test state, no remote requests, no page errors.')
        browser.close()


if __name__ == "__main__":
    drive()
