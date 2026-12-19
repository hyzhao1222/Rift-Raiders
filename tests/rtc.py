"""Run with Python Playwright and system Chromium. No production services required."""
import os,json,re,sys
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright
base=os.environ.get("GAME_URL","http://127.0.0.1:8181/")
peers={}
def pairing(ws):
    who=parse_qs(urlparse(ws.url).query)['id'][0]
    peers[who]=ws
    def route(data):
        msg=json.loads(data)
        if msg.get('dst') in peers:
            peers[msg['dst']].send(json.dumps({**msg,'src':who}))
    ws.on_message(route)
    ws.send('{"type":"OPEN"}')
def check(p,expr):
    p.wait_for_function(expr,timeout=13000)
def play(mode,manual):
    with sync_playwright() as pw:
        pages=[]
        for i in range(2):
            b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--disable-background-timer-throttling','--disable-renderer-backgrounding'])
            page=b.new_page(viewport={'width':1280,'height':800})
            page.set_default_timeout(12500)
            page.on('pageerror',lambda err: print('Error',err))
            if not manual:page.route_web_socket('wss://0.peerjs.com/**',pairing)
            pages.append(page)
        h,g=pages
        try:
            h.goto(base);h.click('#online');h.click('#'+mode+'Net')
            h.click('#manual' if manual else '#roomCreate')
            if manual:
                invite=h.input_value('#shareText')
            else:
                h.wait_for_function('document.querySelector("#roomStatus").textContent.includes("就绪")')
                invite=base+'#join='+h.inner_text('.roomCode')
            g.goto(invite);g.click('.invite button')
            if manual:
                reply=g.input_value('#shareText')
                print('Manual ticket lengths',len(invite),len(reply))
                h.fill('#response',reply);h.click('.response button')
            h.wait_for_selector('#netStart:visible')
            h.click('#netStart');check(g,'phase==="play"')
            check(g,'document.querySelector("#netStats").textContent.includes("ms")')
            print(mode,manual,g.inner_text('#netStats'))
            assert h.evaluate("mode")==g.evaluate("mode")==mode
            g.keyboard.down('a');g.keyboard.down('w');g.keyboard.down('Space')
            x=642 if mode=='duel' else 115
            check(h,f'P[1].x<{x}-4 && P[1].y<240 && P[1].cd>0')
            check(g,f'P[1].x<{x}-4 && P[1].y<240 && P[1].cd>0')
            for key in ['a','w','Space']:g.keyboard.up(key)
            h.keyboard.down('d');h.keyboard.down('Space')
            check(g,'P[0].x>80 && P[0].cd>0')
            h.keyboard.up('d');h.keyboard.up('Space')
            g.keyboard.press('Escape');check(h,"phase==='menu'");check(g,"phase==='menu'")
            h.keyboard.press('Escape');check(g,"phase==='play'")
            print('movement, jump, shooting and pause passed')
            if mode=='coop':
                h.evaluate("reset(7,'coop')");check(g,'lv===7 && tick>1')
                print('stage change passed')
            g.click('#online');g.click('#quit')
            check(h,'!net.active()')
            print('explicit exit passed')
        except Exception:
            for p in pages:
                print(p.evaluate("document.body.innerText").replace('\n',' ')[:300])
                p.screenshot(path='/tmp/check'+str(pages.index(p))+'.png')
            raise
        finally:
            for p in pages:p.context.browser.close()
if __name__=='__main__':
    if 'manual' not in sys.argv:play('coop',False)
    if 'auto' not in sys.argv:play('duel',True)
