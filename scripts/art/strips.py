"""The picture of the boat (v-boat.webp) is a sheet of long strips that repeat to the right: from, to (parts of its height). One picture is WIDE metres wide."""
WIDE = 2.6; _at = 0.; STRIPS = {}
for _name, _high in dict(red=.16, teal=.16, teal2=.16, cream=.16, cream2=.16, varnish=.3, old=.32, floor=.3, raw=.28, canvas=.28, net=.1, iron=.08, rope=.06, tar=.04).items(): STRIPS[_name] = (_at / WIDE, (_at + _high) / WIDE); _at += _high
assert _at <= WIDE + 1e-9
