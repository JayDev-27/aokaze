print("""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Ink,Baskerville,80,&H00ECF8FF,&H00FFFFFF,&H49150B04,&H82150C04,0,0,0,0,100,100,0,0,1,1.5,3,5,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text""")


def fmt(t):
    return "0:00:%05.2f" % t


def line(a, b, x, y, txt, sty="", l=1, fade="250,240"):
    print(
        r"Dialogue: %d,%s,%s,Ink,,0,0,0,,{\pos(%d,%d)\fad(%s)%s}%s"
        % (l, fmt(a), fmt(b), x, y, fade, sty, txt)
    )


gold = r"\1c&HA8E0FF&"


def shade(a, b, x, y, w, h):
    line(
        a,
        b,
        x,
        y,
        "m 0 0 l %d 0 %d %d 0 %d" % (w, w, h, h),
        r"\an7\p1\bord0\shad0\blur84\1c&H1C0D08&\1a&H61&",
        0,
    )


def diamond(a, b, x, y, size=11, fade="200,220"):
    line(
        a,
        b,
        x,
        y,
        "m 0 %d l %d 0 %d %d %d %d" % (size, size, 2 * size, size, size, 2 * size),
        r"\p1\shad0\bord1\blur0.6" + gold,
        2,
        fade,
    )


def title(a, b, close=False):
    y = 675 if close else 763
    shade(a, b, 180, y - 140, 1560, 630)
    line(a, b, 971, y, "AOKAZE", r"\fs177\fsp23\blur1.2\bord2\t(0,2900,\fsp32)")
    line(
        a + 0.18,
        b,
        965,
        y + 125,
        "THE WIND ISLES",
        r"\fnAvenir Next\b600\fs47\fsp12\blur.7" + gold,
    )
    for sign in [1, -1]:
        diamond(a + 0.22, b, 960 + sign * 325, y + 125)
        line(
            a + 0.22,
            b,
            960 + sign * 432,
            y + 125,
            "m 0 0 l 154 0 154 2 0 2",
            r"\bord0\shad0\p1" + gold,
        )
    if close:
        line(
            a + 0.4,
            b,
            961,
            y + 237,
            "A THREE.JS BROWSER ADVENTURE",
            r"\fnAvenir Next\b600\fs35\fsp5\blur.6",
        )


def label(a, b, sub, title):
    shade(a, b, -220, 736, 1100, 550)
    diamond(a, b, 129, 852, 10)
    line(a, b, 159, 852, sub, r"\an4\fnAvenir Next\b600\fs34\fsp5\blur0.6" + gold)
    line(a, b, 112, 930, title, r"\an4\fs87\blur0.75")


title(2.53, 5.99)


def sigils(a, b, start, events):
    shade(a, b, -250, -160, 1060, 477)
    line(a, b, 108, 114, "Echoes of the Wind", r"\an4\fs70\blur0.8")
    line(
        a,
        b,
        111,
        184,
        "GATHER WIND SIGILS" if not start else "NORTH GATE OPEN",
        r"\an4\fnAvenir Next\fs30\b600\fsp4\blur0.65" + gold,
    )
    for j in range(5):
        x = 126 + 60 * j
        line(
            a,
            b,
            x,
            242,
            "m 0 17 l 17 0 34 17 17 34",
            r"\p1\shad1\bord3\3c&HE6F4FF&\1c&H28160A&\1a&H4A&",
        )
        if j < start:
            diamond(a, b, x, 242, 12)
        elif j < len(events):
            diamond(events[j], b, x, 242, 12, "40,220")


sigils(8.04, 13.99, 0, [10.43, 13.27])
label(16.08, 19.92, "HIDDEN TREASURES", "The Golden Crane")
label(29.08, 32.91, "BENEATH THE LAKE", "The Sunken Garden")
label(36.05, 38.98, "WESTERN ISLE", "Cherry Grove")
sigils(43.01, 44.99, 5, [])
title(53.02, 55.98, True)
