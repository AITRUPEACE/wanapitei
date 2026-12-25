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
        assert step("pad(0);pad(2,5)", "wan.mode") == "play"
        assert step("pad(2)", "wan.world.camp===null")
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

        # Walk the evening from spawn using only sampled stick and button values.
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("!!window.paint", polling=50)
        step('draw();pad(0,0);pad(1)')
        step('pad(0);pad(1,0)')
        assert step('pad(1);pad(0,0)', 'wan.world.shot') == 'arrival'
        assert step('pad(0);draw();pad(1,0)', 'wan.world.shot') is None
        assert step('pad(1);pad(0,3)', '!document.getElementById("list").hidden')
        step('pad(0);draw();pad(1,3)')
        step("""pad(1)
            window.w=wan.world
            window.advance=n=>{wan.devices.scan(pads);skip(n)}
            window.walk=(x,z,seat=1)=>{
              const p=w.ps[seat],c=Math.cos(.335),s=Math.sin(.335)
              for(let i=0;i<200;i++){
                const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
                if(d<.045)break
                const speed=(.19+.81*Math.min(1,d*4))/d
                pad(seat,-1,(dx*c-dz*s)*speed,(dx*s+dz*c)*speed)
                advance(1)
              }
              pad(seat);advance(12)
              if(Math.hypot(x-p.x,z-p.z)>.12)throw Error('Cannot walk to '+[x,z])
            }
            window.work=n=>{pad(1,0);advance(n);pad(1);advance(1)}
        """)
        assert step('advance(150)', '!document.querySelector("#bubble").hidden && document.querySelector("#speaker").textContent==="Mish"')
        assert step('pad(0,0);work(1);pad(0);advance(1)', '[w.tackle.state.boxes,w.tackle.state.bait,w.camp.wood]')==[[11,12],[True,False],[False,True]]
        assert step("""pad(0,0);advance(39);pad(0);advance(1)
                 walk(-4.68,-.68);work(1);work(1);walk(-4.68,-2.47);work(48);work(46)
                 walk(-5.84,-2.57);walk(-5.84,-6.54);walk(-2.19,-6.62);walk(-2.32,-4.68);work(45)""",
                    '[w.camp.wood,w.camp.tents,w.craft.state.pins]') == [[True,True],[True,False],3]
        assert step("""walk(.28,-2.86);work(48);walk(-.74,-3.13);work(45);walk(1.42,-3.45);work(45)
                    walk(1.42,-.68);walk(1.65,2.65);work(1);walk(1.34,-.57);walk(4.68,-.69);work(1)""",
                    '[w.camp.tents,w.craft.gathered,w.ps[0].f.phase]') == [[True,True],6,'bite']
        # These are views of the playable world. A bite should still be waiting after all five.
        before_look=step('pad(1);pad(0,8)', '[wan.ticks,w.ps[0].f.age,w.ps[1].x,w.ps[1].z]')
        assert page.locator('#sight').text_content() == 'At the firepit'
        # Our simulation advances without a real animation frame. Wait for each scenic
        # render to reach the compositor so a later reload never races queued GPU work.
        def presented_view():
            frame = page.screenshot(type='jpeg', quality=74)
            assert len(frame) > 15000, "Empty river view"
            return frame
        views = [presented_view()]
        for label in ['The granite point','Across the rapids','Into the lake','Camp from above','At the firepit']:
            assert step('pad(0);pad(1);draw();pad(1,15)', 'document.querySelector("#sight").textContent') == label
            if label != 'At the firepit':
                views.append(presented_view())
        assert len(set(views)) == 5
        assert step('pad(1)', '[wan.ticks,w.ps[0].f.age,w.ps[1].x,w.ps[1].z]') == before_look
        assert step('pad(0,1)', 'document.querySelector("#sights").hidden && w.ps[0].f.phase==="bite"')
        step('pad(0)')
        assert step('walk(-.92,-1.76);work(148);work(134)', '[w.craft.state.ring,w.craft.state.logs,w.camp.fireLit]')==[6,4,False]
        assert step('pad(0,0);work(60)', 'w.camp.fireLit')
        assert step('advance(2000);pad(0)', 'w.ps[0].f.phase') == 'land'
        assert step('pad(0,0);advance(1);pad(0);advance(1);work(118)',
                    '[w.camp.supper,w.cooked,w.stock]') == [True,1,0]
        assert page.evaluate('JSON.parse(localStorage.getItem("wanapitei.camp.v1")).spawn')=='hearth'
        # A fresh worm, an independent second cast and a fresh confirmation after the close-up.
        assert step('pad(0,0);advance(1);pad(0);advance(2);pad(0,0);advance(37);pad(0);advance(210)', 'w.ps[0].f.phase')=='bite'
        assert step('pad(0,0);advance(450)', '[w.tackle.state.luck,w.cooked,w.stock,w.ps[0].caught]')==['show',1,0,1]
        assert step('advance(7200);work(1)', 'w.tackle.showing&&!document.querySelector("#ending").hidden')
        assert step('pad(0);advance(3);pad(0,0);advance(1);pad(0);advance(3)', 'w.tackle.state.luck')=='found'
        assert step('walk(.28,-2.86);work(1)','w.invited')
        assert 'wants to sleep' in page.locator('#notice').text_content()
        assert not step('pad(0,1)', 'w.invited')
        assert step('pad(0);work(1);pad(0,0)', 'w.shot') == 'sleep'
        assert step('pad(0);advance(265)', 'w.shot') == 'sleep'
        assert step('advance(100)', 'w.shot') == 'dawn'
        assert page.locator('#sceneTitle').text_content() == 'Good morning'
        assert step('pad(1,0)', '[w.shot,w.camp.phase,w.ps[0].f]') == [None,'morning',None]
        assert step('pad(1);pad(0,0)', 'w.tackle.state.bait[0]')
        assert step('pad(0);advance(1);pad(0,0)', 'w.ps[0].f.phase') == 'aim'
        assert not errors and not remote, (errors,remote)
        print('Trip passed. Two virtual pads from spawn through a catch, supper, two invitations, dawn and a fresh rod.')
        # Reload the actual saved game from the same offline URL.
        def reload_game():
            page.reload(wait_until='domcontentloaded')
            page.wait_for_function("!!window.paint", polling=50)
            step("draw();window.w=wan.world")
        assert step('pad(0)', 'JSON.parse(localStorage.getItem("wanapitei.camp.v1")).spawn')=='bank'

        # Keep the dawn save to independently check restart below. Walk both seats to the boat.
        morning = page.evaluate('localStorage.getItem("wanapitei.camp.v1")')
        assert step("""pad(0,1);advance(1);pad(0);advance(2)
            for(const i of [0,1]){
              for(const [x,z] of [[2.2,-.82],[3.95,-1.19],[4.68,-.69],[5.74,-.68],[7.45,-.74],[8.9+i*.91,.45]])
                walk(x,z,i)
            }
            pad(1,0)""", 'w.journey.request')=='board'
        assert step('pad(1);pad(0,0)', 'w.journey.stage')=='ride'
        assert step('pad(0,0,-.4);advance(850)', 'w.journey.boat.s>35 && !document.querySelector("#voyage").hidden')
        assert step('pad(0,9)', 'wan.mode==="pause"&&!document.querySelector("#quick").hidden')
        assert step('pad(0,6)', 'wan.mode==="play"&&w.journey.boat.assist')
        assert step('pad(0);advance(2200)','[w.journey.stage,w.ps[0].f]')==['pier',None]
        assert step('pad(0,8)', 'document.querySelector("#sight").textContent')=='Under the pines'
        step('pad(0);draw();pad(0,1);draw();pad(0)')
        assert step('advance(680)','w.journey.line').endswith('Be right there, darling!')
        assert step('pad(0,0);advance(36);pad(0);advance(55)','w.journey.hooked')==0
        assert step('pad(0,0)','w.journey.key')
        assert step("""pad(0);advance(2)
            walk(2.06,1.58);walk(2.06,-.35);walk(.36,-3.38);walk(.24,-4.72);work(1)
            pad(0,0)""", 'w.journey.stage')=='room'
        assert step('pad(0);advance(5);walk(-.71,-.91,0);walk(.71,-.91,1);pad(0,0)', 'w.journey.request')=='box'
        assert step('pad(1,0);advance(300)', 'w.journey.stage==="gift"&&!document.querySelector("#ending").hidden')
        assert step('advance(7200)', 'w.journey.stage')=='gift'
        assert step('pad(0);advance(2);pad(0,0)', '[w.journey.stage,w.journey.key,w.ps[0].f]')==['pier',True,None]
        assert step('pad(0);advance(2)', 'w.tackle.state.bait[0]')  # Retrieving the key left the worm on the hook.
        assert step('pad(0,0)', 'w.ps[0].f.phase')=='aim'
        assert not errors and not remote,(errors,remote)
        print('Trip continued through boarding, paddling, assist, the dock, key cast, entry, shared ending and more fishing.')
        page.evaluate('save=>localStorage.setItem("wanapitei.camp.v1",save)', morning)
        reload_game()
        assert page.locator('#start').text_content().startswith('Continue')
        page.keyboard.press('Enter')
        assert step('','[w.camp.phase,w.shot,w.stock,w.ps[0].caught,w.ps[0].f]')==['morning','dawn',0,1,None]
        page.keyboard.press('Space')
        step('')
        page.keyboard.press('Escape')
        page.keyboard.press('n')
        assert page.locator('#confirmTrip').is_visible()
        page.keyboard.press('Escape')
        assert step('','wan.mode==="pause"&&w.camp.phase==="morning"')
        page.keyboard.press('n')
        page.keyboard.press('Enter')
        assert step('', '[w.shot,w.ps[0].caught,w.camp.wood,localStorage.getItem("wanapitei.camp.v1")]')==['arrival',0,[False,False],None]
        assert not errors and not remote,(errors,remote)
        print('River views, reload at dawn, restart cancellation and confirmed reset passed.')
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
        page.wait_for_selector('#story',state='visible')
        page.keyboard.press('Space')
        page.wait_for_selector('#hud',state='visible')
        page.keyboard.press('i')
        page.wait_for_selector('#sights',state='visible')
        page.keyboard.press('ArrowLeft')
        page.wait_for_function("document.querySelector('#sight').textContent==='Camp from above'")
        page.keyboard.press('i')
        page.wait_for_selector('#hud',state='visible')
        page.keyboard.press('x')
        page.wait_for_function("document.querySelector('#keys0').textContent.includes('baited')")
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
