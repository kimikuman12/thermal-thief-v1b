#!/usr/bin/env python3
"""Render THERMAL THIEF screenshots: the same staged scenes/HUD/entities as the
canvas game (patchwork Vardane Vale, labelled thermal spirals, rival gliders,
wake-steal readout, lit instrument strip), drawn at 2x and downscaled."""
import math, random, os
from PIL import Image, ImageDraw, ImageFont

SS = 2  # supersample
W, H = 1280, 800
OUT = os.path.join(os.path.dirname(__file__), "..", "screenshots")
FB = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
FR = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"
def font(size, bold=True):
    return ImageFont.truetype(FB if bold else FR, int(size * SS))

FIELDS = [(126,200,80),(168,217,78),(232,212,77),(217,164,65),(92,184,92),(200,230,77),
          (143,209,79),(230,194,90),(111,191,115),(181,217,78),(240,208,96),(77,166,83),
          (212,184,74),(147,204,94),(201,168,106),(122,182,72),(160,220,110),(245,222,120)]
RIVALS = [("Mara Voss",(227,63,78)),("Ilya Petrenko",(245,130,31)),("Sana Qureshi",(255,210,63)),
          ("Elke Brandt",(31,182,166)),("Jun-ho Park",(47,127,224)),("Priya Nair",(123,79,224)),
          ("Freya Lind",(245,245,245)),("Aiko Tanaka",(255,143,171)),("Owen Cadwall",(224,79,168)),
          ("Tomas Rivera",(63,191,90)),("Noor Haddad",(0,137,123)),("Hana Kim",(171,71,188))]

class Canvas:
    def __init__(self):
        self.im = Image.new("RGB", (W*SS, H*SS), (93,185,245))
        self.d = ImageDraw.Draw(self.im, "RGBA")
        self.rng = random.Random(20261219)
    def save(self, name):
        im = self.im.resize((W, H), Image.LANCZOS)
        im = im.quantize(colors=256, method=Image.Quantize.MAXCOVERAGE,
                         dither=Image.Dither.FLOYDSTEINBERG)
        path = os.path.join(OUT, name)
        im.save(path, optimize=True)
        print(name, os.path.getsize(path))
    # scaled primitives
    def poly(self, pts, fill=None, outline=None, width=1):
        p = [(x*SS, y*SS) for x, y in pts]
        if fill: self.d.polygon(p, fill=fill)
        if outline: self.d.line(p + [p[0]], fill=outline, width=int(width*SS), joint="curve")
    def line(self, pts, fill, width=2):
        self.d.line([(x*SS, y*SS) for x, y in pts], fill=fill, width=int(width*SS), joint="curve")
    def ellipse(self, box, fill=None, outline=None, width=1):
        b = [v*SS for v in box]
        if fill: self.d.ellipse(b, fill=fill)
        if outline: self.d.ellipse(b, outline=outline, width=int(width*SS))
    def rect(self, box, fill=None, outline=None, width=1, radius=0):
        b = [v*SS for v in box]
        if radius: self.d.rounded_rectangle(b, radius=radius*SS, fill=fill, outline=outline, width=int(width*SS))
        else: self.d.rectangle(b, fill=fill, outline=outline, width=int(width*SS))
    def text(self, xy, s, size=16, fill=(255,255,255), anchor="la", bold=True, shadow=True):
        x, y = xy[0]*SS, xy[1]*SS
        if shadow: self.d.text((x+SS, y+SS), s, font=font(size, bold), fill=(8,40,60,200), anchor=anchor)
        self.d.text((x, y), s, font=font(size, bold), fill=fill, anchor=anchor)
    def textw(self, s, size=16, bold=True):
        return self.d.textlength(s, font=font(size, bold)) / SS
    def pill(self, cx, y, s, size=16, fill=(10,62,92,235), fg=(255,224,130), pad=12):
        w = self.textw(s, size) + pad*2
        self.rect([cx-w/2, y, cx+w/2, y+size+14], fill=fill, outline=(255,255,255,160), width=1.5, radius=9)
        self.text((cx, y+7), s, size, fg, anchor="ma", shadow=False)
        return w
    def panel(self, box, fill=(11,66,98,238)):
        self.rect(box, fill=fill, outline=(255,255,255,150), width=1.5, radius=12)

def sky(c, horizon=118, sun=(1120, 62)):
    for i in range(60):
        t = i/60
        col = (int(74+120*t), int(168+62*t), int(242+10*t))
        c.rect([0, horizon*t, W, horizon*(t+1/60)+1], fill=col)
    # sun glow
    for r, a in [(86,40),(58,60),(36,90)]:
        c.ellipse([sun[0]-r, sun[1]-r, sun[0]+r, sun[1]+r], fill=(255,244,180,a))
    c.ellipse([sun[0]-24, sun[1]-24, sun[0]+24, sun[1]+24], fill=(255,250,205))
    # clouds with shaded bellies
    rng = random.Random(7)
    for i in range(11):
        cx, cy = rng.uniform(0, W), rng.uniform(14, horizon-26)
        s = rng.uniform(0.6, 1.5)
        for dx, dy, rx, ry in [(-52,6,58,15),(0,0,74,20),(54,7,56,14),(18,-12,48,16)]:
            c.ellipse([cx+(dx-rx)*s, cy+(dy-ry)*s, cx+(dx+rx)*s, cy+(dy+ry)*s], fill=(255,255,255,235))
        c.ellipse([cx-70*s, cy+8*s, cx+78*s, cy+24*s], fill=(196,226,245,120))
    # distant ridge silhouette
    pts = [(0, horizon)]
    for x in range(0, W+80, 80):
        pts.append((x, horizon - 14 - 26*abs(math.sin(x/230.0)) - (18 if x > 980 else 0)))
    pts += [(W, horizon)]
    c.poly(pts, fill=(96,150,110))
    pts2 = [(0, horizon)] + [(x, horizon-6-12*abs(math.sin(x/170.0+2))) for x in range(0, W+80, 80)] + [(W, horizon)]
    c.poly(pts2, fill=(122,178,96))

def ground(c, horizon=118, camx=3200, camy=2500, heading=0.32, alt=660, lake=None, seed=3, strip=None):
    """Perspective patchwork: project a field grid like the game's chase camera."""
    rng = random.Random(seed)
    FOCAL = 880.0
    def proj(x, y, z=0):
        dx, dy = x-camx, y-camy
        s, co = math.sin(-heading), math.cos(-heading)
        right, fwd = dx*co-dy*s, dx*s+dy*co
        if fwd < 16: return None
        return (W/2 + right/fwd*FOCAL, horizon + (alt+26-z)/fwd*FOCAL, fwd)
    # distant valley floor: hazy mini-patchwork bands from ridge to near fields
    rngb = random.Random(seed+99)
    y = horizon
    band = 0
    while y < horizon + 215:
        bh = 5 + band*band*1.15
        seg = 26 + band*13
        x = -((band*37) % seg)
        while x < W:
            col = FIELDS[rngb.randrange(len(FIELDS))]
            hz = max(0.12, 0.55-band*0.055)
            col = tuple(int(v*(1-hz)+208*hz) for v in col)
            c.rect([x, y, x+seg, y+bh+1], fill=col, outline=(80,130,70,120), width=0.8)
            x += seg
        y += bh; band += 1
    CELL = 320
    cells = []
    for cx in range(int((camx-3400)//CELL), int((camx+3400)//CELL)+1):
        for cy in range(int((camy-400)//CELL), int((camy+3400)//CELL)+1):
            wx, wy = cx*CELL, cy*CELL
            d = math.hypot(wx+CELL/2-camx, wy+CELL/2-camy)
            if d < 3400: cells.append((d, cx, cy, wx, wy))
    cells.sort(reverse=True)
    for d, cx, cy, wx, wy in cells:
        corners = [proj(wx, wy), proj(wx+CELL, wy), proj(wx+CELL, wy+CELL), proj(wx, wy+CELL)]
        if any(p is None for p in corners): continue
        pts = [(p[0], p[1]) for p in corners]
        if max(p[1] for p in pts) < horizon-4: continue
        col = FIELDS[(cx*7+cy*13) % len(FIELDS)]
        # distance haze
        hz = min(0.45, d/3400*0.5)
        col = tuple(int(v*(1-hz)+205*hz) for v in col)
        c.poly(pts, fill=col, outline=(52,102,48), width=1.2)
        # crop rows
        if d < 2100:
            rows = 7 if d < 1100 else 4
            for i in range(1, rows):
                a = proj(wx+CELL*i/rows, wy); b = proj(wx+CELL*i/rows, wy+CELL)
                if a and b:
                    shade = (255,255,255,52) if i % 2 else (30,80,30,44)
                    c.line([(a[0],a[1]),(b[0],b[1])], shade, width=1.4 if d < 1100 else 1)
        # speckle texture
        if d < 1500:
            for _ in range(14):
                fx, fy = rng.random(), rng.random()
                px = pts[0][0]+(pts[1][0]-pts[0][0])*fx+(pts[3][0]-pts[0][0])*fy
                py = pts[0][1]+(pts[1][1]-pts[0][1])*fx+(pts[3][1]-pts[0][1])*fy
                s = rng.uniform(1.5, 4.5)
                c.ellipse([px-s, py-s*0.6, px+s, py+s*0.6],
                          fill=(rng.choice([(255,255,240),(40,110,40),(255,220,90),(90,160,60)])+(110,)))
    # river meander + roads
    for width, col, off in [(30,(63,167,214),0),(9,(242,227,179),210),(7,(232,220,192),-300)]:
        pts = []
        for x in range(int(camx-3300), int(camx+3300), 130):
            y = 2050 + math.sin(x/900)*420 + math.sin(x/310)*90 + off
            p = proj(x, y)
            if p: pts.append((p[0], p[1], p[2]))
        for a, b in zip(pts, pts[1:]):
            wpx = max(1.2, width*FOCAL/max(a[2],1)*0.5)
            c.line([(a[0],a[1]),(b[0],b[1])], col, width=wpx)
    if lake:
        lx, ly, lr = lake
        p = proj(lx, ly)
        if p:
            rx = lr*FOCAL/p[2]
            c.ellipse([p[0]-rx, p[1]-rx*0.30, p[0]+rx, p[1]+rx*0.30], fill=(64,170,220))
            c.ellipse([p[0]-rx*0.82, p[1]-rx*0.24, p[0]+rx*0.82, p[1]+rx*0.24], fill=(96,196,235))
            c.ellipse([p[0]-rx*1.04, p[1]-rx*0.34, p[0]+rx*1.04, p[1]+rx*0.34], outline=(232,214,160), width=7)
            for i in range(90):  # sparkle + shore reeds
                a = rng.uniform(0, 6.28); rr = rng.uniform(0.15, 0.95)
                px, py = p[0]+math.cos(a)*rx*rr, p[1]+math.sin(a)*rx*0.3*rr
                c.line([(px-7,py),(px+7,py)], (255,255,255,150), width=1.6)
    # villages: houses with roofs + church spire
    for vx, vy, n, name in [(1250,2800,0,""),(2500,3350,14,"Stork Hollow"),(4050,2250,12,"Fenwick"),
                            (4900,3100,20,"Vardane Town"),(2150,2550,11,"Otter Ford"),(5300,2750,12,"Larch Combe"),
                            (3200,3200,9,"Slate Quarry"),(3750,3450,8,"High Pasture")]:
        if not n: continue
        base = proj(vx, vy)
        if not base or base[2] > 3000: continue
        for i in range(n):
            hx = vx + rng.uniform(-190,190); hy = vy + rng.uniform(-160,160)
            p = proj(hx, hy)
            if not p: continue
            s = max(2.5, 17*FOCAL/p[2])
            wall = rng.choice([(255,255,255),(247,232,201),(243,217,176),(232,238,242),(250,240,220)])
            roof = rng.choice([(192,57,43),(160,82,45),(125,60,46),(181,101,29),(90,90,110)])
            c.rect([p[0]-s/2, p[1]-s*0.72, p[0]+s/2, p[1]], fill=wall, outline=(90,80,70), width=0.8)
            c.poly([(p[0]-s*0.64,p[1]-s*0.72),(p[0],p[1]-s*1.22),(p[0]+s*0.64,p[1]-s*0.72)], fill=roof,
                   outline=(70,40,30), width=0.8)
            if s > 9: c.rect([p[0]-s*0.12, p[1]-s*0.45, p[0]+s*0.12, p[1]-s*0.15], fill=(70,110,150))
        # spire
        p = proj(vx+40, vy+30)
        if p:
            s = max(3, 20*FOCAL/p[2])
            c.rect([p[0]-s*0.22, p[1]-s*1.5, p[0]+s*0.22, p[1]], fill=(245,240,228), outline=(90,80,70), width=0.8)
            c.poly([(p[0]-s*0.34,p[1]-s*1.5),(p[0],p[1]-s*2.5),(p[0]+s*0.34,p[1]-s*1.5)], fill=(70,90,120))
        if name and base[2] < 2300:
            c.pill(base[0], base[1]-30*FOCAL/base[2]-16, name, 12.5, fill=(10,55,85,205), fg=(255,255,255), pad=8)
    # hedgerow trees
    for i in range(240):
        tx, ty = camx+rng.uniform(-1900,1900), camy+rng.uniform(-150,2900)
        p = proj(tx, ty)
        if not p or p[2] > 2600 or p[1] > H+20: continue
        s = max(1.6, 12*FOCAL/p[2])
        col = rng.choice([(46,125,50),(67,160,71),(56,142,60),(27,94,32)])
        c.ellipse([p[0]-s*0.55, p[1]-s*1.25, p[0]+s*0.55, p[1]-s*0.1], fill=col)
        c.ellipse([p[0]-s*0.3, p[1]-s*1.35, p[0]+s*0.25, p[1]-s*0.7], fill=(110,190,90))
    # cloud shadows
    for i in range(7):
        px, py = rng.uniform(60, W-60), rng.uniform(horizon+70, H-130)
        rx = rng.uniform(90, 190)
        c.ellipse([px-rx, py-rx*0.16, px+rx, py+rx*0.16], fill=(30,70,50,42))
    return proj

def thermal(c, cx, top_y, base_y, rx, colour=(255,196,64), label=None, birds=0, seed=1):
    rng = random.Random(seed)
    n = 9
    for i in range(n):
        t = i/(n-1)
        y = base_y - (base_y-top_y)*t
        r = rx*(1-0.42*t)
        xoff = math.sin(t*5.2+seed)*rx*0.16
        alpha = int(215-110*t)
        # spiral arc, two strokes for glow
        box = [(cx+xoff-r)*SS, (y-r*0.24)*SS, (cx+xoff+r)*SS, (y+r*0.24)*SS]
        c.d.arc(box, start=8, end=322, fill=colour+(alpha//3,), width=int(11*SS))
        c.d.arc(box, start=8, end=322, fill=colour+(alpha,), width=int(4.5*SS))
        # rising motes on the spiral
        for k in range(3):
            a = t*9 + k*2.1 + seed
            px, py = cx+xoff+math.cos(a)*r*0.92, y+math.sin(a)*r*0.22
            s = 3.2-1.4*t
            c.ellipse([px-s, py-s, px+s, py+s], fill=(255,240,190,220))
    # core column wash
    c.poly([(cx-rx*0.55, base_y),(cx-rx*0.3, top_y),(cx+rx*0.3, top_y),(cx+rx*0.55, base_y)],
           fill=colour+(26,))
    if birds:
        for i in range(birds):
            t = i/max(1,birds-1)
            a = t*10.5 + seed*2
            y = base_y-30-(base_y-top_y-60)*t
            px, py = cx+math.cos(a)*rx*(0.95-0.4*t), y+math.sin(a)*rx*0.2
            s = 13-6*t
            c.line([(px-s,py-s*0.38),(px,py),(px+s,py-s*0.38)], (38,50,56), width=2.6)
            c.ellipse([px-s*0.34, py-s*0.2, px+s*0.34, py+s*0.2], fill=(255,255,255), outline=(38,50,56), width=1)
            c.line([(px+s*0.3,py),(px+s*0.62,py+s*0.08)], (245,130,31), width=2)
    if label:
        c.pill(cx, top_y-44, label, 17)

def ring(c, cx, cy, rx, label=None, active=True):
    col = (255,112,67) if active else (255,255,255)
    c.ellipse([cx-rx, cy-rx*0.94, cx+rx, cy+rx*0.94], outline=col+(90,), width=17)
    c.ellipse([cx-rx, cy-rx*0.94, cx+rx, cy+rx*0.94], outline=col, width=10)
    c.ellipse([cx-rx*0.87, cy-rx*0.82, cx+rx*0.87, cy+rx*0.82], outline=(255,224,130), width=4)
    # checkered flags on the rim
    for i in range(12):
        a = i/12*math.pi*2
        px, py = cx+math.cos(a)*rx, cy+math.sin(a)*rx*0.94
        c.rect([px-6, py-6, px+6, py+6], fill=(20,30,45) if i % 2 else (255,255,255), outline=(20,30,45), width=1)
    if label: c.pill(cx, cy-rx*0.94-42, label, 16, fill=(160,52,10,240), fg=(255,255,255))

def glider(c, cx, cy, s, bank, wing, body=(255,255,255), name=None, stripe=None):
    """Sailplane from behind-above: long tapered wing, fuselage, canopy, T-tail."""
    ca, sa = math.cos(bank), math.sin(bank)
    def P(x, y): return (cx + (x*ca-y*sa)*s, cy + (x*sa+y*ca)*s)
    # shadow-side wing underside
    c.poly([P(-2.75,-0.30),P(-0.28,0.10),P(0.28,0.10),P(2.75,-0.30),P(2.62,0.02),P(-2.62,0.02)],
           fill=tuple(int(v*0.78) for v in wing), outline=(18,32,52), width=max(1, s*0.045))
    # wing top with dihedral highlight + tip winglets
    c.poly([P(-2.75,-0.42),P(-0.28,-0.06),P(0.28,-0.06),P(2.75,-0.42),P(2.75,-0.30),P(0.28,0.10),P(-0.28,0.10),P(-2.75,-0.30)],
           fill=wing, outline=(18,32,52), width=max(1, s*0.04))
    for sx in (-1, 1):
        c.poly([P(sx*2.75,-0.42),P(sx*2.86,-0.78),P(sx*2.60,-0.34)], fill=wing, outline=(18,32,52), width=max(1,s*0.04))
        # aileron line + registration stripe
        c.line([P(sx*0.5,-0.02),P(sx*2.55,-0.30)], (18,32,52,140), width=max(1,s*0.03))
        if stripe:
            c.poly([P(sx*1.55,-0.30),P(sx*1.95,-0.36),P(sx*1.95,-0.10),P(sx*1.55,-0.04)], fill=stripe)
    # fuselage
    pts = [P(0.30*math.sin(a), -0.95+1.95*(1-math.cos(a))/2) for a in [i/16*math.pi for i in range(17)]]
    pts += [P(-0.30*math.sin(a), -0.95+1.95*(1-math.cos(a))/2) for a in [i/16*math.pi for i in range(16,-1,-1)]]
    c.poly(pts, fill=body, outline=(18,32,52), width=max(1, s*0.04))
    c.line([P(0,-0.9),P(0,0.95)], (120,150,175,120), width=max(1,s*0.03))
    # canopy with pilot helmet
    can = [P(0.20*math.sin(a), -0.78+0.85*(1-math.cos(a))/2) for a in [i/12*math.pi for i in range(13)]]
    can += [P(-0.20*math.sin(a), -0.78+0.85*(1-math.cos(a))/2) for a in [i/12*math.pi for i in range(12,-1,-1)]]
    c.poly(can, fill=(23,58,94), outline=(10,25,45), width=max(1,s*0.035))
    hx, hy = P(0, -0.42)
    c.ellipse([hx-s*0.11, hy-s*0.11, hx+s*0.11, hy+s*0.11], fill=(255,213,79), outline=(120,80,10), width=1)
    gx, gy = P(-0.07, -0.62)
    c.ellipse([gx-s*0.07, gy-s*0.13, gx+s*0.07, gy+s*0.13], fill=(191,230,255,200))
    # tailplane + fin
    c.poly([P(-0.88,1.02),P(0,0.84),P(0.88,1.02),P(0.82,1.20),P(-0.82,1.20)], fill=wing,
           outline=(18,32,52), width=max(1,s*0.04))
    c.poly([P(-0.07,0.78),P(0,0.45),P(0.07,0.78)], fill=wing, outline=(18,32,52), width=max(1,s*0.03))
    if name:
        c.pill(cx, cy-s*1.28-26, name, 14, fill=(10,50,78,232), fg=(255,255,255), pad=9)

def dial(c, x, y, r, label, value, frac, colour):
    c.ellipse([x-r, y-r, x+r, y+r], fill=(13,44,70), outline=(255,224,130), width=2.5)
    for i in range(11):
        a = math.pi*0.75 + i/10*math.pi*1.5
        c.line([(x+math.cos(a)*r*0.76, y+math.sin(a)*r*0.76),
                (x+math.cos(a)*r*0.90, y+math.sin(a)*r*0.90)], (207,232,255), width=2.4 if i % 5 == 0 else 1.2)
    a = math.pi*0.75 + max(0, min(1, frac))*math.pi*1.5
    c.line([(x, y), (x+math.cos(a)*r*0.78, y+math.sin(a)*r*0.78)], colour, width=4)
    c.ellipse([x-4.5, y-4.5, x+4.5, y+4.5], fill=(255,255,255))
    c.text((x, y+r*0.30), value, 17, (255,255,255), anchor="ma", shadow=False)
    c.text((x, y+r+6), label, 11.5, (255,224,130), anchor="ma", shadow=False)

def instruments(c, alt, vario, spd, hdg, bank_m, x0=288, y0=678):
    c.panel([x0, y0, x0+704, y0+106], fill=(10,52,82,242))
    dial(c, x0+80,  y0+44, 38, "ALT m", f"{alt}", alt/1300, (141,255,122))
    dial(c, x0+220, y0+44, 38, "VARIO", f"{vario:+.1f}", (vario+4)/9, (255,213,79))
    dial(c, x0+360, y0+44, 38, "SPD m/s", f"{spd}", spd/62, (127,212,255))
    dial(c, x0+500, y0+44, 38, "HDG", f"{hdg:03d}°", hdg/360, (255,158,128))
    dial(c, x0+630, y0+44, 38, "HEIGHT BANK", f"{bank_m} m", bank_m/900, (197,225,165))

def hud_top(c, sortie, rings, thermal_txt, lift_txt, wake_txt, wake_hot=True):
    c.panel([14, 12, 574, 70])
    c.text((28, 18), sortie, 21, (255,224,130))
    c.text((28, 46), rings, 16, (255,255,255))
    c.panel([W-386, 12, W-14, 116])
    c.text((W-370, 18), thermal_txt, 17, (174,226,255))
    c.text((W-370, 40), lift_txt, 31, (141,255,122))
    c.text((W-370, 82), wake_txt, 19, (255,213,79) if wake_hot else (150,190,220))

def shot1():
    c = Canvas()
    sky(c)
    ground(c, camx=2350, camy=2380, heading=0.30, alt=640, seed=11)
    # far thermals first
    thermal(c, 150, 210, 470, 74, (140,220,255), "RIVER THIEF +2.2", birds=0, seed=5)
    thermal(c, 1135, 196, 500, 92, (255,170,90), "TOWN ROOF +3.0", birds=5, seed=9)
    # hero thermal, centre-left, with the whole gaggle circling it
    thermal(c, 452, 168, 618, 196, (255,196,64), "STORK STAIR +3.2 m/s", birds=9, seed=2)
    # target ring ahead, right of the thermal
    ring(c, 858, 318, 104, "RING 4 / 7")
    ring(c, 1064, 238, 46, None, active=False)
    # rival gliders circling the same lift, distinct colours/sizes
    spots = [(300, 300, 30, -0.55, 0, "Mara Voss"), (618, 262, 26, 0.5, 1, None),
             (352, 452, 36, 0.42, 3, "Elke Brandt"), (596, 428, 30, -0.48, 4, None),
             (452, 196, 20, 0.6, 5, None), (252, 392, 24, -0.35, 2, None),
             (700, 340, 22, 0.38, 6, None), (560, 540, 27, -0.52, 7, None)]
    for x, y, s, bank, ri, name in spots:
        glider(c, x, y, s, bank, RIVALS[ri][1], name=name, stripe=(255,255,255))
    # wake streamlines stolen from Mara down to our glider
    for i in range(-2, 3):
        pts = [(640+i*30, 486), (560+i*44, 420), (430+i*36, 356), (318+i*22, 318)]
        c.line(pts, (255,213,79,190), width=3.2)
        c.line(pts, (255,255,255,120), width=1.2)
    # own glider, large, lower centre, banking in the lift
    glider(c, 640, 592, 66, -0.30, (255,207,63), stripe=(227,63,78))
    c.pill(640, 646, "YOU — NO ENGINE", 14, fill=(120,72,0,235), fg=(255,255,255), pad=10)
    hud_top(c, "3. Kettle Run — Vardane Vale", "Rings 3/5    Rivals beaten 4/7    Wind 2.1 m/s",
            "THERMAL  STORK STAIR", "+3.2 m/s", "WAKE +2.1 STEALING Mara Voss")
    # glide-ratio panel
    c.panel([14, 82, 344, 148])
    c.text((28, 90), "To ring 4: 1 240 m", 16, (255,255,255))
    c.text((28, 114), "Glide needed 9.4 : 1   you have 28 : 1", 18, (141,255,122))
    # feat toast + target arrow
    c.pill(778, 128, "FEAT EARNED: Wake Robber  +2 pts", 17, fill=(27,94,32,240), fg=(255,255,255))
    c.poly([(640,176),(654,208),(640,200),(626,208)], fill=(255,112,67), outline=(120,40,0), width=1.5)
    instruments(c, 842, 3.2, 27, 42, 618)
    c.text((16, 772), "Arrows bank/pitch · SPACE brake", 13.5, (255,255,255))
    c.save("1-core.png")

def shot2():
    c = Canvas()
    sky(c, sun=(150, 58))
    ground(c, camx=4150, camy=2050, heading=-0.22, alt=560, lake=(3750, 3050, 620), seed=23)
    # ridge lift band on the right with rising arrows
    thermal(c, 1090, 250, 560, 120, (120,220,255), None, birds=0, seed=4)
    c.pill(1090, 572, "EAST RIDGE +3.4", 15)
    thermal(c, 210, 250, 520, 96, (255,196,64), "REED KETTLE +2.8", birds=7, seed=6)
    # ring sequence receding
    ring(c, 905, 300, 78, "RING 6 / 8")
    ring(c, 1035, 232, 44, None, active=False)
    ring(c, 1125, 192, 26, None, active=False)
    # the victim: named rival large, directly ahead
    glider(c, 648, 352, 52, 0.34, RIVALS[0][1], name="Mara Voss — rob her wake!", stripe=(255,255,255))
    glider(c, 330, 300, 28, -0.5, RIVALS[4][1], name="Jun-ho Park", stripe=(255,255,255))
    glider(c, 955, 452, 30, 0.45, RIVALS[9][1], name=None, stripe=(255,255,255))
    glider(c, 452, 210, 20, 0.55, RIVALS[2][1], name=None)
    # wake cone: translucent gold wedge + streamlines into our wing
    c.poly([(560,392),(736,392),(880,640),(400,640)], fill=(255,213,79,52))
    for i in range(-3, 4):
        pts = [(648+i*16, 396), (648+i*52, 500), (640+i*86, 612)]
        c.line(pts, (255,213,79,210), width=3.4)
        c.line(pts, (255,255,255,130), width=1.2)
    # own glider lower centre
    glider(c, 640, 600, 68, 0.22, (255,207,63), stripe=(227,63,78))
    c.pill(640, 646, "YOU — TAILGATING FOR LIFT", 14, fill=(120,72,0,235), fg=(255,255,255), pad=10)
    hud_top(c, "9. Rival's Shadow — Vardane Vale", "Rings 5/8    Rivals beaten 7/12    Wind 2.8 m/s",
            "THERMAL  REED KETTLE", "+2.8 m/s", "WAKE +2.1 m/s — STEALING!")
    # decay timer + wind arrows panel
    c.panel([14, 82, 360, 176])
    c.text((28, 90), "REED KETTLE dies in 0:47", 17, (255,224,130))
    c.rect([28, 118, 346, 134], fill=(20,60,90), outline=(255,255,255,140), width=1, radius=6)
    c.rect([28, 118, 28+318*0.62, 134], fill=(255,170,40), radius=6)
    c.text((28, 142), "Wind →→→ 2.8 m/s pushing lift east", 15, (255,255,255))
    for i in range(3):
        x = 250+i*34
        c.line([(x,166),(x+24,166)], (127,212,255), width=3)
        c.poly([(x+24,160),(x+34,166),(x+24,172)], fill=(127,212,255))
    c.pill(640, 128, "Stolen this wake: 214 m and climbing", 17, fill=(120,72,0,240), fg=(255,255,255))
    instruments(c, 706, 4.9, 31, 96, 512)
    c.text((16, 772), "Sit behind + below a rival: their climb becomes yours", 14, (255,255,255))
    c.save("2-wake.png")

REFIT_CARDS = [("Longer Tips","sink -0.08 m/s","2 pts"),("Polished Gelcoat","glide +1.5 ratio","2 pts"),
    ("Winglets","turn +12%","3 pts"),("Water Ballast","dive speed +6 m/s","3 pts"),
    ("Wake Scoop","wake steal +35%","4 pts"),("Sensitive Vario","lift sense +180 m","3 pts"),
    ("Flap Kit","sink -0.12 m/s","4 pts"),("Tapered Spar","glide +2.0 ratio","4 pts"),
    ("Rudder Trim","turn +10%","3 pts"),("Dive Brakes","landing control +30%","3 pts"),
    ("Bird Radio","kettle lift +0.5 m/s","4 pts"),("Thermal Sniffer","lift sense +260 m","5 pts"),
    ("Carbon Skin","sink -0.15 m/s","6 pts"),("Slotted Flaps","turn +15%, sink -0.05","5 pts"),
    ("Wake Funnel","wake steal +50%","6 pts"),("Ridge Hook","ridge lift +0.6 m/s","5 pts"),
    ("Feather Ballast","glide +2.5, dive +4","5 pts"),("Thief's Wing","sink -0.18, wake +40%","8 pts")]
SORTIE_NODES = [("First Theft","S"),("River Toll","A"),("Kettle Run","A"),("Wake Rider","B"),
    ("Quarry Teeth","B"),("Cloud Street","·"),("The Long Sink","·"),("Dust Devil Alley","·"),
    ("Rival's Shadow","·"),("Evening Glass","·"),("Vale Circuit","·"),("Thief's Crown","·")]
FEAT_NAMES = ["First Theft","Wake Robber","Grand Larceny","Ring Runner","Perfect Circuit","Height Banker",
    "Threadbare","Kettle Dancer","Devil Rider","Ridge Runner","Rival Beater","Vale Champion","Long Glide",
    "Speed Merchant","Slow Hand","Season Pilot","Crown Thief","Clean Sheet","No Engine, No Fear","The Whole Sky"]

def shot3():
    c = Canvas()
    sky(c, horizon=104)
    ground(c, horizon=104, camx=3200, camy=600, heading=0.05, alt=900, seed=31)
    # title band
    c.panel([290, 14, 990, 84], fill=(10,52,82,245))
    c.text((640, 22), "THERMAL THIEF — SEASON IN VARDANE VALE", 27, (255,255,255), anchor="ma", shadow=False)
    c.text((640, 56), "12 sorties · 18 refits · 20 feats · 24 rivals · 9 feat points to spend", 17, (255,224,130), anchor="ma", shadow=False)
    # valley map, left
    c.panel([22, 104, 402, 560], fill=(238,248,225,248))
    c.text((212, 112), "VALLEY MAP — 12 SORTIES", 17, (18,60,40), anchor="ma", shadow=False)
    rng = random.Random(4)
    for i in range(9):
        for j in range(11):
            col = FIELDS[(i*5+j*3) % len(FIELDS)]
            c.rect([34+i*40, 142+j*36, 34+i*40+40, 142+j*36+36], fill=col+(215,), outline=(70,120,60,140), width=1)
    river = [(34+i*40, 330+math.sin(i/1.7)*52) for i in range(10)]
    c.line(river, (63,167,214), width=9)
    nodes = []
    for i, (name, grade) in enumerate(SORTIE_NODES):
        x = 78 + (i % 4)*82 + (20 if (i//4) % 2 else 0)
        y = 196 + (i//4)*118 + (i % 2)*22
        nodes.append((x, y))
    c.line(nodes, (160,52,10), width=3.5)
    for i, ((x, y), (name, grade)) in enumerate(zip(nodes, SORTIE_NODES)):
        done = grade != "·"
        c.ellipse([x-17, y-17, x+17, y+17], fill=(27,140,60) if done else (255,255,255),
                  outline=(18,60,40), width=2.5)
        c.text((x, y-11), grade if done else str(i+1), 17, (255,255,255) if done else (18,60,40),
               anchor="ma", shadow=False)
        c.text((x, y+20), name, 12.5, (18,50,35), anchor="ma", shadow=False)
    for name, x, y in [("Kestrel Ridge",84,158),("Crown Field",338,158)]:
        c.text((x, y), name, 12, (90,60,20), anchor="ma", shadow=False)
    # refit cards, right: 6 x 3
    wing_cols = [(255,207,63),(227,63,78),(47,127,224),(63,191,90),(224,79,168),(245,130,31)]
    for i, (name, eff, cost) in enumerate(REFIT_CARDS):
        x = 418 + (i % 6)*140; y = 104 + (i//6)*154
        owned = i in (0, 2, 4, 6)
        c.panel([x, y, x+132, y+146], fill=(27,110,50,246) if owned else (11,66,98,246))
        glider(c, x+66, y+34, 16, (i % 5-2)*0.20, wing_cols[i % 6], stripe=(255,255,255))
        # wrap name to two lines max
        words, lines, cur = name.split(), [], ""
        for w in words:
            if len(cur+" "+w) > 15 and cur: lines.append(cur); cur = w
            else: cur = (cur+" "+w).strip()
        lines.append(cur)
        for li, ln in enumerate(lines[:2]):
            c.text((x+66, y+62+li*17), ln, 14.5, (255,224,130), anchor="ma", shadow=False)
        c.text((x+66, y+62+len(lines[:2])*17+2), eff, 12, (255,255,255), anchor="ma", shadow=False)
        c.text((x+66, y+122), "FITTED" if owned else cost, 14,
               (160,255,160) if owned else (255,213,79), anchor="ma", shadow=False)
    # feat wall + rival roster bottom band
    c.panel([22, 572, 1258, 786], fill=(11,66,98,246))
    c.text((38, 580), "FEAT WALL — 7/20 earned", 17, (255,224,130), shadow=False)
    for i, name in enumerate(FEAT_NAMES):
        x = 38 + (i % 10)*122; y = 608 + (i//10)*44
        got = i in (0, 1, 3, 5, 7, 10, 18)
        c.rect([x, y, x+114, y+38], fill=(27,110,50) if got else (18,84,120),
               outline=(255,255,255,110), width=1, radius=7)
        star = [(x+16+ (9 if k % 2 == 0 else 4)*math.cos(-math.pi/2+k*math.pi/5),
                 y+19+ (9 if k % 2 == 0 else 4)*math.sin(-math.pi/2+k*math.pi/5)) for k in range(10)]
        c.poly(star, fill=(255,213,79) if got else (90,130,160), outline=(120,85,0), width=1)
        size = 12.5 if len(name) <= 11 else 11 if len(name) <= 14 else 8.8
        c.text((x+28, y+12), name, size, (255,255,255), shadow=False)
    c.text((38, 700), "RIVAL ROSTER — 24 gliders steal the same sky:", 15, (174,226,255), shadow=False)
    roster = RIVALS + [("Bram De Vries",(139,195,74)),("Lucia Mendez",(0,172,193)),("Henrik Aas",(94,53,177)),
        ("Zainab Ali",(251,140,0)),("Petr Novak",(67,160,71)),("Ines Duarte",(216,27,96)),
        ("Callum Reid",(57,73,171)),("Viktor Szabo",(141,110,99)),("Diego Fuentes",(239,108,0)),
        ("Astrid Holm",(38,166,154)),("Ravi Menon",(126,87,194)),("Mateo Rossi",(192,57,43))]
    for i, (name, col) in enumerate(roster):
        x = 452 + (i % 12)*66; y = 730 + (i//12)*30
        glider(c, x, y, 8.5, (i % 5-2)*0.18, col)
    c.text((452, 700), "Mara · Ilya · Sana · Elke · Jun-ho · Priya · Freya · Aiko · Owen · Tomas · Noor · Hana + 12 more",
           13, (255,255,255), shadow=False)
    c.save("3-hangar.png")

def shot4():
    c = Canvas()
    sky(c, sun=(180, 54))
    ground(c, camx=5200, camy=2500, heading=0.18, alt=300, seed=41)
    thermal(c, 240, 200, 500, 104, (255,196,64), "CROWN THERMAL +3.5", birds=8, seed=3)
    ring(c, 1020, 262, 66, "FINAL RING DONE")
    glider(c, 380, 300, 30, -0.5, RIVALS[8][1], name="Freya Lind", stripe=(255,255,255))
    glider(c, 920, 420, 34, 0.4, RIVALS[0][1], name="Mara Voss", stripe=(255,255,255))
    # striped landing field, big perspective trapezoid
    field = [(430,800),(850,800),(742,468),(548,468)]
    c.poly(field, fill=(104,190,84), outline=(255,255,255), width=4)
    for i in range(9):  # mow stripes converging
        t0, t1 = i/9, (i+1)/9
        def L(a, b, t): return (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t)
        quad = [L(field[0],field[1],t0), L(field[0],field[1],t1), L(field[3],field[2],t1), L(field[3],field[2],t0)]
        if i % 2: c.poly(quad, fill=(88,172,72))
    for i in range(6):  # threshold piano keys
        t = i/6
        x0 = 548+(742-548)*t; x1 = 548+(742-548)*(t+1/6)
        if i % 2 == 0: c.poly([(x0,468),(x1,468),(x1+8,506),(x0+8,506)], fill=(255,255,255))
    c.line([(640,520),(640,800)], (255,255,255,220), width=5)
    for y in range(540, 800, 52):
        c.line([(640,y),(640,y+26)], (255,213,79), width=7)
    c.pill(645, 424, "CROWN FIELD — LAND HERE", 18, fill=(27,110,50,242), fg=(255,255,255))
    # windsock + cones + parked gliders
    c.line([(862,640),(862,560)], (90,90,90), width=4)
    c.poly([(862,560),(918,572),(862,586)], fill=(245,130,31), outline=(160,80,10), width=1.5)
    c.poly([(880,564),(898,568),(880,582)], fill=(255,255,255))
    for x, y in [(452,700),(478,612),(826,700),(800,612)]:
        c.poly([(x-11,y),(x,y-26),(x+11,y)], fill=(255,112,67), outline=(160,60,20), width=1.2)
        c.rect([x-8,y-13,x+8,y-7], fill=(255,255,255))
    glider(c, 300, 660, 30, 0.12, (47,127,224), stripe=(255,255,255))
    glider(c, 985, 668, 30, -0.1, (227,63,78), stripe=(255,255,255))
    # own glider on final glide
    glider(c, 640, 560, 62, -0.18, (255,207,63), stripe=(227,63,78))
    # grade banner
    c.panel([390, 108, 890, 196], fill=(27,110,50,248))
    c.text((640, 118), "GRADE  S  —  CROWN FIELD", 34, (255,255,255), anchor="ma", shadow=False)
    c.text((640, 160), "142 m height spare (par 60) · beat 11/16 rivals · all 12 rings", 17,
           (220,255,220), anchor="ma", shadow=False)
    hud_top(c, "12. Thief's Crown — Vardane Vale", "Rings 12/12    Rivals beaten 11/16    Wind 3.2 m/s",
            "FINAL GLIDE", "142 m spare", "WAKE +0.0 — home free", wake_hot=False)
    # height-spare bar
    c.panel([14, 82, 344, 148])
    c.text((28, 90), "Height spare over par", 16, (255,255,255))
    c.rect([28, 116, 330, 134], fill=(20,60,90), outline=(255,255,255,140), width=1, radius=6)
    c.rect([28, 116, 28+302*0.86, 134], fill=(141,255,122), radius=6)
    instruments(c, 186, -0.8, 24, 28, 142)
    c.text((16, 772), "SPACE dive brake · flare over the stripes", 14, (255,255,255))
    c.save("4-landing.png")

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    shot1(); shot2(); shot3(); shot4()
