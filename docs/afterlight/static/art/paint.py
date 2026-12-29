"""Render the three original Afterlight lighthouse plates with Python and Pillow.

Run with python paint.py. No files, fonts, services, or models are read.
The three plates share all scenery. Only the optical layers change.
"""

from __future__ import annotations

from math import ceil
from pathlib import Path
from random import Random

from PIL import Image, ImageChops, ImageColor, ImageDraw, ImageFilter, ImageStat

ROOT = Path(__file__).resolve().parent
W, H, SCALE = 960, 540, 3
SIZE = W * SCALE, H * SCALE
LAMP = (704, 128)
ROI = (702, 126, 707, 131)  # exclusive high corner
SEA = 312
INK = "#0c1c32"
SHADOW = "#192d44"
IVORY = "#fff0c7"
CINNABAR = "#e45943"


def rgb(color):
    return ImageColor.getrgb(color) if isinstance(color, str) else color


def mix(a, b, t):
    t = max(0, min(1, t))
    return tuple(round(j + (k - j) * t) for j, k in zip(rgb(a), rgb(b)))


def s(x):
    return round(x * SCALE)


def coords(points):
    return [(s(x), s(y)) for x, y in points]


def polygon(draw, color, points):
    draw.polygon(coords(points), fill=color)


def line(draw, color, points, width=1):
    draw.line(coords(points), fill=color, width=max(1, s(width)), joint="curve")


def rect(draw, color, x, y, w, h):
    draw.rectangle((s(x), s(y), s(x + w) - 1, s(y + h) - 1), fill=color)


def ellipse(draw, color, x, y, rx, ry):
    draw.ellipse((s(x - rx), s(y - ry), s(x + rx), s(y + ry)), fill=color)


def gradient(draw, stops):
    for (y0, c0), (y1, c1) in zip(stops, stops[1:]):
        for j in range(s(y0), s(y1)):
            color = mix(c0, c1, (j - s(y0)) / s(y1 - y0))
            draw.line((0, j, SIZE[0], j), fill=color)


def glow(image, center, radii, color, alpha):
    """Elliptic glow with a soft falloff at the edge."""
    x, y = center
    rx, ry = radii
    mask = Image.new("L", SIZE)
    d = ImageDraw.Draw(mask)
    for j in reversed(range(1, 129)):
        f = j / 128
        ellipse(d, round(alpha * (1 - f * f) ** 2), x, y, rx * f, ry * f)
    image.paste(rgb(color), (0, 0, *SIZE), mask)


def cloud(draw, x, y, w, h, high, low, seed):
    """Long chiseled clouds with a little broken color along their lower edge."""
    r = Random(seed)
    tops = [(0, 0), (0.06, -.12), (.16, -.18), (.24, -.48),
            (.30, -.46), (.40, -.82), (.52, -1.00), (.57, -.92),
            (.63, -.58), (.68, -.56), (.77, -.32), (.85, -.27),
            (.89, -.09), (1, .06), (.72, .15), (.67, .24), (.35, .18)]
    body = [(x + w * t, y + h * a * r.uniform(.75, 1.1)) for t, a in tops]
    polygon(draw, high, body)
    polygon(draw, low, [(x, y), (x+.20*w, y-.04*h), (x+.50*w, y+.04*h),
                         (x+.64*w, y-.08*h), (x+w, y+.06*h),
                         (x+.63*w, y+.26*h), (x+.34*w, y+.20*h)])
    for _ in range(6):
        sx = x + r.uniform(-.14, .9) * w
        sy = y + h * r.uniform(.35, .85)
        span = w * r.uniform(.03, .26)
        polygon(draw, low, [(sx, sy), (sx+span, sy-.11*h),
                            (sx+.7*span, sy+.05*h)])


def gull(draw, x, y, size, bank, color):
    """Two tapered wings, offset for a small bank in the wind."""
    shape = [(-1, -.46), (-.63,-.43), (-.36, -.34), (0, -.09),
             (.22, -.33), (.46, -.47), (.74, -.50), (1, -.49),
             (.59, -.36), (.39, -.25), (.07, .09), (0, .19),
             (-.17, .02), (-.50, -.23)]
    polygon(draw, color, [(x+size*a, y+size*(b+a*bank)) for a, b in shape])


def sky(image):
    draw = ImageDraw.Draw(image)
    gradient(draw, [
        (0, "#102740"), (85, "#19445f"), (149, "#456785"),
        (186, "#897a8d"), (225, "#ce8382"), (260, "#ff996b"),
        (295, "#ffc17f"), (SEA+8, "#ffd78d")])
    glow(image, (254, 316), (346, 142), "#ff9548", 108)
    glow(image, (254, 316), (139, 120), "#ffcf70", 113)
    r = Random(487)
    for _ in range(118):
        x, y = r.uniform(0, W), r.uniform(0, 140)
        rad = r.choices([.33, .48, .63, .8, 1], [20,20,10,4,1])[0]
        color = mix("#95aeb6", "#fcdfb1", r.random())
        ellipse(draw, color, x, y, rad, rad)
        if rad > .85:
            line(draw, color, [(x, y-2.3), (x, y+2.3)], .5)
            line(draw, color, [(x-2.3, y), (x+2.3, y)], .5)
    # Cold cloud shadows at the top, warm rims close to the horizon.
    cloud(draw, -110, 108, 393, 29, "#284d69", "#6f768b", 48)
    cloud(draw, 780, 135, 320, 22, "#435c78", "#927888", 49)
    cloud(draw, 368, 175, 274, 16, "#6e738c", "#d78d86", 50)
    cloud(draw, -120, 208, 340, 34, "#875e76", "#f19b80", 51)
    cloud(draw, 269, 226, 155, 8, "#cd7475", "#ffae81", 52)
    cloud(draw, 733, 217, 335, 29, "#a76978", "#fb9870", 53)
    cloud(draw, 421, 247, 316, 17, "#c57371", "#ffb77e", 54)
    cloud(draw, 22, 251, 143, 8, "#e37f67", "#ffb976", 55)
    ellipse(draw, "#ffe1a0", 260, 305, 51, 51)
    ellipse(draw, "#ffedb5", 260, 305, 49, 49)
    for x, y, w, h, c in [(175,269,75,1.3,"#ffab6b"), (300,278,76,1.5,"#ffb96e"),
                           (180,285,61,1,"#ffb773"), (218,294,147,.8,"#ffc375"),
                           (206,300,118,1,"#ffc777"), (192,307,121,1.3,"#ffc777")]:
        polygon(draw, c, [(x, y), (x+w, y-.4), (x+.7*w, y+h), (x, y+h*.6)])
    for x, y, radius, bank in [(357,106,14,-.22), (405,87,8,.25),
                              (384,140,6,.30), (158,186,8,-.37), (128,175,5,.10)]:
        gull(draw, x, y, radius, bank, "#172d44")


def pine(draw, x, y, height, color, seed, lean=0):
    r = Random(seed)
    width = height * r.uniform(.12, .20)
    # Narrow conical crown broken into sloping, asymmetric boughs.
    topx, topy = x + height * lean, y - height
    polygon(draw, color, [(x-.032*height,y), (x+.026*height,y), (topx,topy)])
    for level in range(1, 10):
        t = level / 11
        bx, by = topx - height*lean*t, topy + height*t
        span = width * (t**.76)
        for side in (-1, 1):
            direction = side * span * r.uniform(.7, 1.16)
            drop = r.uniform(.04, .15) * height
            polygon(draw, color, [(bx,by-height*.11), (bx+.33*direction,by),
                                   (bx+direction,by+drop),
                                   (bx+direction*.46,by+drop*.79),
                                   (bx+direction*.64,by+drop*1.13),
                                   (bx-.03*direction,by+drop*.55)])
    polygon(draw, color, [(topx, topy), (topx-width*.18, topy+height*.15),
                           (topx+width*.2, topy+height*.18)])


def peaks(draw, points, color, seed, forest=0):
    """Broken coastline with a second level of detail at the ridge."""
    r = Random(seed)
    ridge = []
    for (ax,ay), (bx,by) in zip(points, points[1:]):
        n = max(2, ceil((bx-ax)/4))
        for j in range(n):
            t = j/n
            x = ax + (bx-ax)*t
            y = ay + (by-ay)*t + r.uniform(-1.6, 1.6)
            ridge.append((x, y))
            if forest and r.random() < .89:
                pine(draw, x, y+2, r.uniform(4, forest), color, r.randint(0, 30000))
    polygon(draw, color, ridge + [points[-1], (points[0][0], points[-1][1])])


def water(image):
    draw = ImageDraw.Draw(image)
    gradient(draw, [(SEA,"#70999b"), (338,"#398489"), (376,"#286677"),
                    (443,"#1a4d62"), (540,"#102a47")])
    r = Random(5672)
    # Choppy facets grow longer as they approach the viewer.
    for i in range(1700):
        y = SEA + 2 + 226*r.random()**1.45
        t = (y-SEA)/(H-SEA)
        x = r.uniform(-39, 977)
        w = r.uniform(2, 30) * (.38 + t*2.75)
        h = r.uniform(.35, 2) * (.45 + 1.2*t)
        c = r.choice(["#80b4b0", "#439ba2", "#2b7183", "#337586", "#20556e", "#124056"])
        c = mix(c, "#0c243e", min(.93, t*.82 + r.uniform(-.19,.18)))
        polygon(draw, c, [(x,y), (x+w*.47,y-h*.8), (x+w,y),
                          (x+w*.39,y+h), (x+w*.09,y+h*.6)])
    # A path of warm sunset on the water, growing less continuous near camera.
    for j in range(326):
        t = r.random()**2
        y = SEA + t*207
        x = r.gauss(260 + t*15, 30+t*47)
        w = r.uniform(2, 35) * (.58 + t)
        h = r.uniform(.35, 1.8) * (1 + t)
        if x < 176 and y < 322:
            continue
        lev = min(1, abs(x-260)/(68+68*t))
        c = mix("#fff0ab", "#f6835c", lev*.9 + t*.63)
        c = mix(c, "#1c5369", max(0, lev*.6+t*.54-.22))
        polygon(draw, c, [(x-w,y), (x-w*.15,y-h), (x+w, y),
                          (x+w*.31, y+h*.5), (x-w*.55,y+h*.8)])
    peaks(draw, [(0,228),(32,244),(62,238),(139,277),(161,275),(199,292),
                 (212,291),(251,313)], "#995868", 532)
    peaks(draw, [(299,313),(367,294),(391,297),(433,280),(456,282),(509,264),
                 (529,269),(603,244),(619,249),(663,230),(741,218),(830,270),
                 (912,291),(960,315)], "#ae666b", 504)
    peaks(draw, [(332,316),(417,304),(465,292),(478,296),(520,283),(534,286),
                 (613,262),(630,266),(713,236),(847,291),(960,320)], "#775d72", 505)
    peaks(draw, [(0,243),(41,267),(68,262),(117,281),(132,280),
                 (164,295),(178,298),(209,315)], "#654e65", 837)
    peaks(draw, [(0,266),(26,276),(62,280),(117,304),(149,306),
                 (173,319)], "#34465b", 67, 11)
    peaks(draw, [(462,323),(535,305),(582,304),(619,281),(698,271),
                 (798,240),(960,327)], "#435266", 900, 8)
    # Glints on the far shore.
    line(draw, "#ffdf94", [(202,312),(329,312)], 1.8)
    line(draw, "#f5bea0", [(318,313),(388,313)], .7)
    line(draw, "#a2cac0", [(114,319),(236,319)], 1)
    line(draw, "#acc6b4", [(370,320),(515,320)], 1)
    # A little boat gives the cove scale.
    x, y = 395, 383
    line(draw, INK, [(x, y), (x,y-53)], 1.5)
    polygon(draw, "#ffc283", [(x-2,y-48), (x-22,y-7), (x-2,y-6)])
    polygon(draw, IVORY, [(x+2,y-43), (x+5,y-38), (x+22,y-10), (x+2,y-8)])
    polygon(draw, "#fa7552", [(x,y-51), (x+11,y-48), (x,y-46)])
    polygon(draw, INK, [(x-29,y-4), (x+28,y-5), (x+19,y+2), (x-21,y+3)])
    for dx,dy,sz in [(0,6,22),(-4,10,16),(3,14,11),(-5,20,7)]:
        line(draw, "#193d57", [(x+dx-sz,y+dy),(x+dx+sz,y+dy)], 1.7)
    line(draw, "#9ad1ba", [(x-53,y+2),(x-23,y+3)], 1)
    line(draw, "#8bb4aa", [(x+17,y+4),(x+29,y+4)], 1)


def gem(draw, x, y, w, h, colors):
    # An irregular rock cut into a sunlit plane, a midtone and a shadow.
    pale, mid, dark = colors
    r = Random(x*273+y)
    summit = r.uniform(.39,.76)
    shoulder = r.uniform(.20, summit-.12)
    neck = r.uniform(.06,.27)
    sun = r.uniform(-.02,.2)
    split = r.uniform(.22,.6)
    points = [(0,1),(.025,r.uniform(.34,.69)),(shoulder,neck),
              (summit,0),(r.uniform(.78,1),r.uniform(.19,.61)),
              (1,.96),(r.uniform(.50,.86),1.05)]
    rock = [(x + a*w, y - h + b*h) for a,b in points]
    polygon(draw, dark, rock)
    polygon(draw, mid, [rock[0],rock[1],rock[2],rock[3],(x+w*(summit-sun),y-h*.29),
                        (x+w*split,y-h*.05),(x+w*shoulder*.8,y-h*.41)])
    polygon(draw, pale, [rock[1],rock[2],rock[3],(x+w*(summit-.09),y-h*.82),
                         (x+w*(shoulder+.045),y-h*(.78-neck)),
                         (x+w*shoulder*.8,y-h*.41),
                         (x+w*shoulder*.63,y-h*.62)])


def cliff(draw):
    r = Random(66)
    # Sparse windswept trees along the skyline.
    for x in range(744, 979, 5):
        y = 326 - (x-749)*.33
        pine(draw, x, y, r.uniform(11,44), "#293e4e", r.randrange(500), .06)
    for x,y,h in [(804,315,57),(829,304,77),(847,299,50),(867,291,90),
                  (881,288,66),(907,282,109),(940,269,76),(955,261,111)]:
        pine(draw, x, y, h, "#1c3444", 122+x, .07)
    polygon(draw, "#183243", [(740,325),(794,303),(834,286),(880,274),
                              (918,267),(960,244),(960,330)])
    # Fresh white water around the base.
    line(draw, "#a5c9bd", [(521,411),(603,396),(683,423),(813,437),(950,508)], 6)
    for _ in range(120):
        t = r.random()
        x = 484 + t*401
        y = 404 + t*t*67 + r.uniform(-1,17)
        w = r.uniform(4, 51)
        h = r.uniform(.4,3.5)
        polygon(draw, r.choice(["#78adab","#94c7ba","#407885","#bdd1bf"]),
                [(x,y),(x+w*.27,y-h),(x+w,y),(x+w*.5,y+h*.35)])
    # Contiguous cliff silhouette.
    polygon(draw, "#16283f", [(527,403),(559,382),(567,364),(610,346),(635,328),
                      (690,316),(777,313),(845,302),(930,277),(960,269),(960,506),
                      (887,483),(862,463),(839,465),(805,445),(765,447),(715,427),
                      (685,428),(651,410),(611,415),(590,407)])
    # Angular stratified cliffs.
    polygon(draw, "#44536a", [(557,384),(567,363),(632,332),(657,332),(611,381),
                               (590,398),(594,373)])
    polygon(draw, "#905962", [(560,379),(567,363),(613,344),(625,344),(591,364)])
    polygon(draw, "#263b51", [(597,399),(624,358),(665,331),(727,326),(691,383),
                               (652,401),(636,398),(650,378)])
    polygon(draw, "#705366", [(602,391),(626,358),(672,328),(716,323),(688,344),
                               (655,356),(645,375),(634,365)])
    polygon(draw, "#bf775f", [(622,365),(642,342),(663,337),(692,324),(716,324),
                               (670,344),(652,347),(641,359),(636,354)])
    polygon(draw, "#354459", [(658,410),(683,382),(710,337),(724,328),(770,324),
                               (761,347),(735,365),(709,409),(712,378)])
    polygon(draw, "#775161", [(681,384),(710,336),(740,322),(755,323),(714,357)])
    polygon(draw, "#32455a", [(728,407),(764,361),(784,325),(828,317),(820,356),
                               (793,366),(788,392),(782,380),(753,422)])
    polygon(draw, "#5a4b5f", [(763,363),(787,321),(831,315),(791,347),(790,338)])
    polygon(draw, "#354459", [(853,433),(851,374),(877,345),(918,315),(960,309),
                               (960,368),(915,430)])
    # Moss, rough grass and small outcrops over the lip.
    polygon(draw, "#4c514b", [(588,353),(634,326),(655,325),(676,315),(769,310),
                             (807,310),(843,298),(900,282),(942,288),(890,310),
                             (829,314),(789,322),(744,317),(713,327),(675,324),
                             (635,338),(617,338)])
    polygon(draw, "#cc8055", [(603,345),(633,326),(657,322),(674,315),
                               (712,314),(688,320),(671,320),(648,329),(635,330)])
    for _ in range(178):
        x = r.uniform(594,847)
        y = 317 + max(0,660-x)*.49 - max(0,x-786)*.22 + r.uniform(-3.8,5.7)
        w = r.uniform(1.1, 6)
        polygon(draw, r.choice(["#56594c","#976352","#273e43","#5e4e4b"]),
                [(x-w,y),(x+w*.22,y-w*.85),(x+w,y+.5)])
    for x,y,w,h in [(489,408,46,18),(526,405,57,16),(571,405,51,22),
                    (613,415,63,20),(664,423,58,19),(716,439,83,25),
                    (814,453,61,27),(868,471,65,26)]:
        gem(draw,x,y,w,h,("#815861","#304860",INK))


def house(draw):
    # A tiny keeper's cottage.
    polygon(draw, "#ca8a70", [(737,290),(752,273),(779,288),(779,316),(737,316)])
    rect(draw, "#72616a", 758, 288, 53, 28)
    rect(draw, "#5d4850", 787, 267, 6.5, 16)
    rect(draw, INK, 785, 266, 10.5, 3)
    polygon(draw, "#983e40", [(748,271),(799,271),(816,290),(761,290)])
    line(draw, INK, [(732,291),(748,270),(763,290),(815,290)], 3)
    rect(draw, INK, 744, 294, 8, 21)
    for x in (766,783,800):
        rect(draw, INK, x, 294, 7, 10)
        rect(draw, "#ffb36c", x+1, 295, 5, 8)
        line(draw, "#743d42", [(x+3.5,295),(x+3.5,303)], .8)
    for x in range(624,675,10):
        t = (x-624)/51
        line(draw, SHADOW, [(x,331-14*t),(x,320-14*t)], 1.6)
    line(draw, SHADOW, [(624,322),(642,317),(665,311),(676,310)], 1.4)


def tower(draw):
    # Many-sided taper with sunlit west face.
    polygon(draw, INK, [(686,154),(722,154),(741,319),(665,319)])
    polygon(draw, "#6d6876", [(686,157),(722,157),(739,316),(667,316)])
    polygon(draw, "#af9290", [(686,157),(711,157),(719,316),(667,316)])
    polygon(draw, "#ffd8a8", [(686,157),(698,157),(692,316),(667,316)])
    polygon(draw, "#fff1c7", [(686,158),(691,158),(680,316),(667,316)])
    # A broad vermilion belt distinguishes the tower at thumbnail size.
    polygon(draw, "#783841", [(679,216),(729,216),(734,261),(674,261)])
    polygon(draw, "#ac3e3d", [(679,216),(714,216),(716,261),(674,261)])
    polygon(draw, CINNABAR, [(679,216),(696,216),(694,261),(674,261)])
    polygon(draw, "#ff8c58", [(679,216),(686,216),(683,261),(674,261)])
    polygon(draw, "#484256", [(686,159),(722,159),(725,188),(705,174),(685,168)])
    # Windows and door.
    for x, y in [(697,188),(695,232),(712,273)]:
        rect(draw, INK, x, y, 6, 11)
        ellipse(draw, INK, x+3,y,3,3)
        rect(draw, "#f2ac73", x+.5,y+10.8,7.5,1.3)
    rect(draw, INK, 682,293,12,24)
    ellipse(draw, INK, 688,293,6,5)
    rect(draw, "#4f383c", 684,293,7,24)
    polygon(draw, "#3a3641", [(663,319),(665,312),(740,312),(742,319)])
    line(draw, "#f5aa78", [(664,312),(690,312)], 1.3)
    # Lantern and gallery.
    rect(draw, INK, 683, 107, 42, 43)
    rect(draw, "#223c50", 686, 111, 36, 32)
    rect(draw, "#1a2d40", 694, 111, 20, 32)
    rect(draw, "#345066", 687, 112, 5, 30)
    for x in (692,715):
        rect(draw, INK, x, 110, 2, 34)
    rect(draw, INK, 681, 142, 46, 9)
    polygon(draw, INK, [(676,108),(681,103),(692,96),(697,89),
                        (711,89),(715,96),(727,103),(732,108)])
    polygon(draw, "#b34a3b", [(680,105),(693,96),(698,90),(704,90),
                               (700,97),(697,105)])
    polygon(draw, "#eb7951", [(680,105),(692,96),(698,90),(699,90),
                               (695,98),(688,105)])
    line(draw, INK, [(704,92),(704,69)], 2)
    ellipse(draw, INK, 704,87,4.1,4.1)
    line(draw, "#d59a71", [(701,87),(702,84)], 1.5)
    rect(draw, INK, 675, 106, 58, 5)
    rect(draw, "#d4724e", 676, 106, 18, 2)
    rect(draw, INK, 672, 149, 64, 8)
    polygon(draw, INK, [(676,155),(732,155),(724,163),(684,163)])
    for x in range(673,737,7):
        line(draw, INK, [(x,149),(x,137)], 1.4)
    line(draw, INK, [(672,137),(736,137)], 2)
    line(draw, SHADOW, [(673,144),(735,144)], 1)
    line(draw, "#bc775a", [(672,149),(693,149)], 1.7)


def foreground(draw):
    # A shadowed, tree-lined headland close to the viewer.
    for x, y, h, lean in [(953,360,194,.09), (928,363,205,.02),
                          (894,355,143,.1), (860,360,119,.08),
                          (831,339,80,.08), (808,345,44,.12),
                          (878,378,112,.02), (912,393,103,.03)]:
        pine(draw, x, y, h, INK, x+55, lean)
    polygon(draw, INK, [(758,391),(792,366),(817,320),(834,315),
                         (868,302),(915,284),(960,252),(960,540),(887,540),
                         (851,522),(826,523),(817,503),(766,488),(800,439)])
    # Small shoals and overlapping boulders interrupt the silhouette.
    polygon(draw, "#1c3148", [(781,418),(818,367),(827,357),(848,324),(841,353),
                            (877,325),(853,363),(871,359),(828,394)])
    polygon(draw, "#28384f", [(782,417),(819,364),(836,346),(820,377),(819,385)])
    polygon(draw, "#182d47", [(865,437),(893,356),(911,330),(914,354),
                            (960,296),(960,334),(942,341),(934,378)])
    for x,y,w,h in [(757,475,91,43),(801,469,109,80),(863,499,138,141),
                   (895,501,105,75),(619,529,84,35),(673,534,121,50),
                   (778,520,145,44),(578,542,82,28)]:
        gem(draw,x,y,w,h,("#735061","#22364b", "#0b1a2d"))
    # Dark blades at the near right edge.
    r = Random(186)
    for _ in range(185):
        x = r.uniform(784,965)
        y = 532 - (x-784)*.20
        length = r.uniform(12,64)*(x-755)/205
        polygon(draw, INK, [(x-3,y+4),(x+r.uniform(-15,5),y-length),(x+4,y+7)])
    polygon(draw, INK, [(770,540),(793,527),(822,522),(862,504),
                        (922,479),(960,467),(960,540)])
    for x,y,w,h in [(-40,491,126,52),(18,510,107,39),(74,524,131,48),
                   (143,529,105,25),(202,547,117,26)]:
        gem(draw,x,y,w,h,("#476174","#19384c", INK))
    polygon(draw, INK, [(0,473),(64,497),(139,497),(173,513),
                        (191,507),(211,522),(259,527),(289,540),(0,540)])
    r = Random(111)
    for _ in range(140):
        x = r.uniform(0,216)
        y = 484 + x*.22
        length = r.uniform(7,29) * (1-x/275)
        polygon(draw, INK, [(x-2,y), (x+r.uniform(-3,11),y-length),(x+3,y+5)])


def beam(image):
    """The moving optical layer. Leave the entire layer out for the dark plate."""
    x, y = LAMP
    cone = Image.new("L", SIZE)
    d = ImageDraw.Draw(cone)
    # A fan of warmer edges and a soft, bright center.
    polygon(d, 140, [(x,y-9),(-1,126),(-1,366),(x,y+8)])
    polygon(d, 181, [(x,y-8),(-1,153),(-1,331),(x,y+7)])
    polygon(d, 213, [(x,y-5),(-1,183),(-1,283),(x,y+5)])
    polygon(d, 236, [(x,y-3),(-1,216),(-1,249),(x,y+4)])
    polygon(d, 182, [(x,y-9),(-1,126),(-1,133),(x,y-8)])
    polygon(d, 146, [(x,y+6),(-1,343),(-1,360),(x,y+8)])
    cone = cone.filter(ImageFilter.GaussianBlur(radius=s(.7)))
    falloff = Image.new("L", (SIZE[0], 1))
    falloff.putdata([round(255*(.20+.80*(min(1,i/s(x))**1.48)))
                     for i in range(SIZE[0])])
    mask = ImageChops.multiply(cone, falloff.resize(SIZE))
    image.paste(rgb("#ffe5a0"), (0,0,*SIZE), mask)
    glow(image, LAMP, (102,86), "#ff9d40", 68)
    glow(image, LAMP, (57,50), "#ffb441", 115)
    glow(image, LAMP, (33,32), "#ffcf5d", 167)
    d = ImageDraw.Draw(image)
    rect(d, "#ffd673", 689,114,30,25)
    rect(d, "#fff1a4", 694,113,20,27)
    ellipse(d, "#fff9d6", 704,128,11,11)
    for j in (692,715):
        line(d, "#ba6a34",[(j,112),(j,141)],1.5)
    line(d, "#ffe9a7", [(643,128),(750,128)],1)
    ellipse(d, "#fffce8", 704,128,6,6)
    # Small water glints along the fan's left edge.
    r = Random(11)
    for _ in range(43):
        u = r.random()
        xx, yy = r.uniform(0,144)*(1-u*.86), 326+u*38
        width = r.uniform(3,29)
        c = mix("#f9c875", "#43828c", r.uniform(.1,.67)+u*.2)
        line(d, c, [(xx,yy),(xx+width,yy-.45)],r.uniform(.45,1.42))


def gap(image):
    d = ImageDraw.Draw(image)
    rect(d, "#17293e", 684,110,40,35)
    # Cross-print registration hatch, clipped to the pane.
    patch = Image.new("RGB", (s(40),s(35)), "#17293e")
    p = ImageDraw.Draw(patch)
    for sx in range(-34,43,7):
        line(p, "#f1b77b", [(sx,35),(sx+35,0)],2)
    image.paste(patch,(s(684),s(110)))
    line(d, "#f4bf87", [(684,110),(724,110),(724,145),(684,145),(684,110)],1.1)


def paper():
    """Re-use one fixed paper texture for exact registration across plates."""
    r = Random(1297)
    # 4.2 levels of fine, centered luma noise plus softer paper flecks.
    fine = Image.new("L", (W,H))
    fine.putdata([round(128 + r.gauss(0, 4.2)) for _ in range(W*H)])
    rough = Image.new("L", (W//2,H//2))
    rough.putdata([round(128 + r.gauss(0, 2.4)) for _ in range((W//2)*(H//2))])
    texture = ImageChops.add(fine, rough.resize((W,H), Image.Resampling.BILINEAR), offset=-128)
    return Image.merge("RGB", (texture,texture,texture))


def main():
    base = Image.new("RGB", SIZE)
    sky(base)
    water(base)
    d = ImageDraw.Draw(base)
    cliff(d)
    house(d)
    tower(d)
    foreground(d)
    texture = paper()
    for name, layer in (("off", None), ("on", beam), ("gap", gap)):
        plate = base.copy()
        if layer:
            layer(plate)
        plate = plate.resize((W,H), Image.Resampling.LANCZOS)
        plate = ImageChops.add(plate, texture, offset=-128)
        plate.save(ROOT / f"light-{name}.png", compress_level=8)
        lamp = plate.crop(ROI).convert("L")
        print(f"{name.upper():3} | L mean {ImageStat.Stat(lamp).mean[0]:.2f} | range {lamp.getextrema()}")
        if name == "on":
            assert lamp.getextrema()[0] > 225
        if name == "off":
            assert lamp.getextrema()[1] < 60


if __name__ == "__main__":
    main()
