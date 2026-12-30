"""
Movements that the animation pack does not have, keyed by hand on a control rig and added to public/art/moves.bin.

Run:  node scripts/art/build-moves.mjs first (the clips of the pack), then
      python scripts/art/moves.py public/art/moves.bin public/art/people.bin [moves.blend]      (needs: pip install bpy)

How it is made, one part after the other:
  1. RIG    the skeleton of the game (22 bones) with four controls: hands and feet pull elbows and knees (IK), back, neck and shoulders turn by themselves (FK).
  2. KEY    `Clip.at(t, channel=value ...)` sets keys only for the channels it names, so hips, chest, head and hands can start and stop at different
            moments. That is what makes weight visible. Curves are Bezier; a loop gets its own keys again before and after, so that it closes without a jump.
  3. CLIPS  one function for each movement. Nothing else needs to change for a new one.
  4. BAKE   fifteen pictures a second, every bone as a turn against its parent, like all the other clips.

Numbers are in the space of the game: x = to the left hand, y = up, z = forward, a grown-up is 2.2 high. Turns are degrees: (nod forward, turn left, tip to the right).
"""
import gzip, json, math, struct, sys
import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

FPS = 15
BIN, PEOPLE, BLEND = sys.argv[1], sys.argv[2], (sys.argv[3] if len(sys.argv) > 3 else None)
raw = open(BIN, 'rb').read(); size = struct.unpack('<I', raw[:4])[0]; HEAD = json.loads(raw[4:4 + size]); BODY = raw[(4 + size + 3) & ~3:]
people = open(PEOPLE, 'rb').read(); people = gzip.decompress(people) if people[:2] == b'\x1f\x8b' else people
REST = json.loads(people[4:4 + struct.unpack('<I', people[:4])[0]])['rest']['f']; BONES, PAR = HEAD['bones'], HEAD['par']; JOINT = dict(zip(BONES, REST))
TURN = Matrix.Rotation(math.pi / 2, 3, 'X')                                                  # game (y up) to Blender (z up)
b3 = lambda p: TURN @ Vector(p)
def turned(deg):
    """Nod, turn and tip as one turn in the space of Blender."""
    x, y, z = (math.radians(d) for d in deg); q = Quaternion((0, 1, 0), y) @ Quaternion((1, 0, 0), x) @ Quaternion((0, 0, 1), z); return (TURN @ q.to_matrix() @ TURN.transposed()).to_quaternion()

# ---------------------------------------------------------------- 1. RIG
bpy.ops.wm.read_factory_settings(use_empty=True); SCENE = bpy.context.scene; SCENE.render.fps = FPS
arm = bpy.data.armatures.new('islander'); rig = bpy.data.objects.new('islander', arm); SCENE.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig; arm.display_type = 'OCTAHEDRAL'; rig.show_in_front = True
TAIL = {'pelvis': 'spine_01', 'spine_01': 'spine_02', 'spine_02': 'spine_03', 'spine_03': 'neck_01', 'neck_01': 'Head', **{f'{a}_{s}': f'{b}_{s}' for s in 'lr' for a, b in [('clavicle', 'upperarm'), ('upperarm', 'lowerarm'), ('lowerarm', 'hand'), ('thigh', 'calf'), ('calf', 'foot'), ('foot', 'ball')]}}
END = {'Head': (0, .25, 0), 'hand_l': (.17, 0, 0), 'hand_r': (-.17, 0, 0), 'ball_l': (0, 0, .1), 'ball_r': (0, 0, .1)}
bpy.ops.object.mode_set(mode='EDIT')
for name, p in JOINT.items():
    e = arm.edit_bones.new(name); e.head = b3(p); e.tail = b3(JOINT[TAIL[name]]) if name in TAIL else b3([a + b for a, b in zip(p, END[name])])
for i, name in enumerate(BONES):
    if PAR[i] >= 0: arm.edit_bones[name].parent = arm.edit_bones[BONES[PAR[i]]]
CTL = {f'{part}_{s}': None for part in ('hand', 'foot', 'elbow', 'knee') for s in 'lr'}
for name in CTL: e = arm.edit_bones.new('ctl_' + name); e.head = (0, 0, 0); e.tail = (0, 0, .08); e.use_deform = False
bpy.ops.object.mode_set(mode='POSE')
P = rig.pose.bones
for b in P: b.rotation_mode = 'QUATERNION'
for s in 'lr':
    for limb, root, hold, pole, way in [(f'lowerarm_{s}', f'upperarm_{s}', f'hand_{s}', f'elbow_{s}', (0, 0, -1)), (f'calf_{s}', f'thigh_{s}', f'foot_{s}', f'knee_{s}', (0, 0, 1))]:
        c = P[limb].constraints.new('IK'); c.target = c.pole_target = rig; c.subtarget, c.pole_subtarget = 'ctl_' + hold, 'ctl_' + pole; c.chain_count = 2; c.iterations = 120
        a, k = arm.bones[root], arm.bones[limb]; axis = (a.tail_local - a.head_local).normalized(); out = ((k.tail_local - a.head_local).cross(b3(way))).cross(axis); x = a.matrix_local.to_3x3().col[0]; ang = x.angle(out); c.pole_angle = -ang if x.cross(out).angle(axis) < 1 else ang
    for b in (f'hand_{s}', f'foot_{s}'): arm.bones[b].use_inherit_rotation = False                # hands and feet keep their own direction, whatever the arm does
DEF = {n: arm.bones[n].matrix_local.to_quaternion() for n in BONES}

# ---------------------------------------------------------------- 2. KEY
STAND = dict(hips=(0, 1.11, -.05), hipsT=(0, 0, 0), back=(0, 0, 0), head=(0, 0, 0), liftL=0, liftR=0, handL=(.27, 1.13, .04), handR=(-.27, 1.13, .04), handLT=(75, 0, 0), handRT=(75, 0, 0), elbowL=(.5, 1.3, -.8), elbowR=(-.5, 1.3, -.8),
             footL=(.14, .095, -.05), footR=(-.14, .095, -.09), footLT=(0, 8, 0), footRT=(0, 8, 0), kneeL=(.18, .7, 1.5), kneeR=(-.18, .7, 1.5))
SIT = dict(hips=(0, .66, -.4), footL=(.17, .1, .1), footR=(-.19, .1, .06), handL=(.17, .8, -.05), handR=(-.17, .8, -.05), handLT=(10, 10, 0), handRT=(10, 10, 0), elbowL=(.9, .9, -.7), elbowR=(-.9, .9, -.7), back=(6, 0, 0))
FLOOR = dict(hips=(0, .2, -.34), hipsT=(-8, 0, 0), back=(20, 0, 0), footL=(.12, .095, .2), footR=(-.14, .095, .16), kneeL=(.16, 1.4, .5), kneeR=(-.16, 1.4, .5), handL=(-.07, .5, .2), handR=(.07, .46, .22), handLT=(20, 60, 0), handRT=(20, 60, 0), elbowL=(.9, .5, -.2), elbowR=(-.9, .5, -.2))
class Clip:
    def __init__(self, name, long, loop=True, base=None):
        self.name, self.long, self.loop, self.keys, self.now = name, long, loop, {}, {}; self.at(0, **{**STAND, **(base or {})})
    def at(self, t, **channels):
        for c, v in channels.items(): self.keys.setdefault(c, []).append((t, v)); self.now[c] = v
        return self
    def shake(self, channel, start, end, size, every=1 / FPS, seed=1):
        """Small quick trembling around where the channel is now; it grows and ebbs."""
        base = self.now[channel]; t, i = start, seed
        while t <= end: k = math.sin(math.pi * (t - start) / max(end - start, .01)); self.at(t, **{channel: tuple(b + s * k * math.sin(i * 12.9898 + m * 4.1) for m, (b, s) in enumerate(zip(base, size)))}); t += every; i += 1
        return self.at(end + every, **{channel: base})
def curve(bone, path, keys, long, loop):
    """Write one channel as Bezier curves. A loop repeats its keys on both sides, so that it closes smoothly."""
    keys = sorted(dict(keys).items())
    if loop: keys = [k for k in keys if k[0] < long - 1e-4]; keys = [(t + n * long, v) for n in (-1, 0, 1, 2) for t, v in keys]
    last = None
    for t, v in keys:
        if path == 'rotation_quaternion':
            if last is not None and last.dot(v) < 0: v = -v
            last = v
        setattr(P[bone], path, v); P[bone].keyframe_insert(path, frame=t * FPS)
def write(c):
    act = bpy.data.actions.new(c.name); act.use_fake_user = True; rig.animation_data_create(); rig.animation_data.action = act; L, loop = c.long, c.loop
    local = lambda b, q: DEF[b].inverted() @ q @ DEF[b]
    put = lambda b, ch, f, path='rotation_quaternion': curve(b, path, [(t, f(v)) for t, v in c.keys[ch]], L, loop)
    put('pelvis', 'hips', lambda v: DEF['pelvis'].inverted() @ (b3(v) - b3(JOINT['pelvis'])), 'location'); put('pelvis', 'hipsT', lambda v: local('pelvis', turned(v)))
    for b, k in (('spine_01', .3), ('spine_02', .35), ('spine_03', .35)): put(b, 'back', lambda v, b=b, k=k: local(b, turned([x * k for x in v])))
    for b, k in (('neck_01', .4), ('Head', .6)): put(b, 'head', lambda v, b=b, k=k: local(b, turned([x * k for x in v])))
    for s, S, m in (('l', 'L', 1), ('r', 'R', -1)):
        put('clavicle_' + s, 'lift' + S, lambda v, m=m, s=s: local('clavicle_' + s, turned((0, 0, v * m))))
        for part in ('hand', 'elbow', 'foot', 'knee'): b = f'ctl_{part}_{s}'; q = arm.bones[b].matrix_local.to_quaternion().inverted(); put(b, part + S, lambda v, q=q: q @ b3(v), 'location')
        ahead = turned((0, -90 * m, 0)); put('hand_' + s, f'hand{S}T', lambda v, m=m, s=s, ahead=ahead: local('hand_' + s, turned((v[0], -v[1] * m, -v[2] * m)) @ ahead)); put('foot_' + s, f'foot{S}T', lambda v, m=m, s=s: local('foot_' + s, turned((v[0], v[1] * m, v[2] * m))))
    for bag in (l for layer in act.layers for l in layer.strips[0].channelbags):
        for f in bag.fcurves:
            for k in f.keyframe_points: k.interpolation = 'BEZIER'; k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'
            f.update()
    return act

# ---------------------------------------------------------------- 3. CLIPS
def row():
    """Rowing. The legs push, then the back opens, then the arms bend: the whole body pulls, the hands only finish. Slow way back."""
    c = Clip('row', 2.8, base={**SIT, 'footL': (.15, .14, .3), 'footR': (-.15, .14, .3), 'footLT': (-28, 4, 0), 'footRT': (-28, 4, 0), 'elbowL': (1, .8, -1.1), 'elbowR': (-1, .8, -1.1)})
    c.at(0, hips=(0, .66, -.34), hipsT=(9, 0, 0), back=(26, 0, 0), head=(-22, 0, 0), handL=(.2, 1.03, .4), handR=(-.2, 1.03, .4), handLT=(4, 6, 0), handRT=(4, 6, 0), liftL=2, liftR=2)
    c.at(.16, handL=(.2, 1.09, .4), handR=(-.2, 1.09, .4)).at(.62, hips=(0, .665, -.44), hipsT=(-4, 0, 0), handL=(.2, 1.06, .2), handR=(-.2, 1.06, .2), liftL=-3, liftR=-3)
    c.at(1.05, back=(-14, 0, 0), head=(8, 0, 0), hipsT=(-10, 0, 0)).at(1.18, handL=(.17, 1.04, -.24), handR=(-.17, 1.04, -.24), liftL=5, liftR=5).at(1.4, handL=(.18, .93, -.2), handR=(-.18, .93, -.2), handLT=(-14, 6, 0), handRT=(-14, 6, 0))
    return c.at(1.95, handL=(.2, .93, .14), handR=(-.2, .93, .14), back=(2, 0, 0), hips=(0, .665, -.44)).at(2.55, back=(26, 0, 0), handL=(.2, .97, .38), handR=(-.2, .97, .38), hips=(0, .66, -.35))
def steer():
    """At the tiller: one hand behind, the other on the edge of the boat, the body gives way to every wave."""
    c = Clip('steer', 5, base={**SIT, 'back': (4, -10, 3), 'handR': (-.34, .9, -.62), 'handRT': (6, -150, 0), 'elbowR': (-1.2, 1.3, -.6), 'handL': (.2, .76, .02), 'head': (-4, 12, 0)})
    return c.at(1.7, back=(6, -8, -3), hipsT=(0, 0, -1.5), handR=(-.3, .9, -.63), head=(-3, 9, 2)).at(2.9, handR=(-.38, .9, -.6)).at(3.6, back=(3, -12, 4), hipsT=(0, 0, 1.5), head=(-5, 14, -2))
def brace():
    """A wave comes: down, both hands at the boat, the chin on the chest."""
    c = Clip('brace', 1.5, base={**SIT, 'hips': (0, .64, -.42), 'back': (38, 0, 0), 'head': (18, 0, 0), 'liftL': 12, 'liftR': 12, 'handL': (.5, .76, -.06), 'handR': (-.5, .76, -.06), 'handLT': (30, -40, 0), 'handRT': (30, -40, 0)})
    return c.at(.45, back=(42, 4, 6), hipsT=(0, 0, 3), head=(20, -4, -4)).at(1.05, back=(36, -4, -6), hipsT=(0, 0, -3), head=(16, 4, 5))
def grab():
    """The hat is gone: the hand goes up too late, stays open in the air, and sinks."""
    c = Clip('grab', 2.6, False, {**SIT, 'back': (38, 0, 0), 'head': (18, 0, 0), 'handL': (.5, .76, -.06), 'handR': (-.5, .76, -.06), 'handLT': (30, -40, 0), 'handRT': (30, -40, 0)})
    c.at(.12, handR=(-.5, .8, -.04)).at(.42, back=(-10, -18, -5), head=(-26, -14, 0), hips=(0, .7, -.38)).at(.5, handR=(-.42, 1.72, -.12), handRT=(-62, -20, 0), liftR=22, elbowR=(-1.2, 1.2, -.3)).at(1.25, handR=(-.46, 1.7, -.02), handRT=(-50, -26, 0))
    return c.at(1.6, liftR=8, head=(-14, -12, 0)).at(2.5, handR=(-.2, .82, -.02), handRT=(10, 10, 0), liftR=0, elbowR=(-.9, .9, -.7), back=(16, 0, 0), head=(12, 0, 0), hips=(0, .66, -.4))
def haul():
    """Pulling something heavy with a rope: hands go forward, the body falls back, and only then does the load move."""
    c = Clip('haul', 1.9, base=dict(hips=(0, .98, -.12), back=(30, 0, 0), head=(-18, 0, 0), footL=(.16, .095, .3), footR=(-.18, .095, -.34), footRT=(0, 30, 0), handL=(.07, 1.02, .52), handR=(-.05, 1.06, .36), handLT=(12, 20, 60), handRT=(12, 20, 60), elbowL=(1, .9, -.8), elbowR=(-1, .9, -.8)))
    c.at(.18, handL=(.07, 1.04, .54)).at(.6, hips=(0, .9, -.36), hipsT=(-10, 0, 0), back=(-6, 0, 0)).at(.75, handL=(.07, 1.05, .2), handR=(-.05, 1.09, .04), liftL=8, liftR=8, head=(6, 0, 0)).at(1.1, hips=(0, .9, -.38), handL=(.07, 1.05, .18), handR=(-.05, 1.09, .02))
    return c.at(1.55, hips=(0, .97, -.16), hipsT=(0, 0, 0), back=(22, 0, 0), liftL=0, liftR=0, handL=(.07, 1.03, .42), handR=(-.05, 1.07, .28))
def puff():
    """Hands on the knees after a hard run: the whole back breathes."""
    c = Clip('puff', 1.7, base=dict(hips=(0, .98, -.24), hipsT=(14, 0, 0), back=(48, 0, 0), head=(-20, 0, 0), footL=(.2, .095, -.03), footR=(-.2, .095, -.09), footLT=(0, 16, 0), footRT=(0, 16, 0), handL=(.2, .74, .06), handR=(-.2, .74, .04), handLT=(40, 20, 0), handRT=(40, 20, 0), elbowL=(1, 1, -.4), elbowR=(-1, 1, -.4)))
    return c.at(.62, back=(38, 0, 0), liftL=9, liftR=9, head=(-13, 0, 0), hips=(0, 1, -.24)).at(.8, back=(38, 0, 0), liftL=9, liftR=9)
def shiver():
    """Both arms around the body, shoulders up. A wave of trembling runs through it, then a breath without."""
    c = Clip('shiver', 3.2, base=dict(hips=(0, 1.08, -.06), back=(13, 0, 0), head=(14, 0, 0), liftL=13, liftR=13, handL=(-.16, 1.5, .17), handR=(.15, 1.41, .2), handLT=(-8, 105, 80), handRT=(-8, 105, 80), elbowL=(.6, .5, .5), elbowR=(-.6, .5, .5)))
    c.shake('back', .3, 1.6, (1.6, 1.4, 1.8)).shake('head', .35, 1.7, (2, 2.6, 1.6), seed=7); c.shake('back', 2.2, 2.7, (1, .9, 1.2), seed=3)
    return c.at(1.7, liftL=13, liftR=13).at(2.0, liftL=8, liftR=8, back=(9, 0, 0)).at(2.9, liftL=13, liftR=13, back=(13, 0, 0))
def ears():
    """A child in bed who does not want to hear it: knees up, hands over the ears."""
    c = Clip('ears', 2.6, base={**FLOOR, 'back': (30, 0, 0), 'head': (22, 0, 0), 'liftL': 14, 'liftR': 14, 'handL': (.17, .93, -.02), 'handR': (-.17, .93, -.02), 'handLT': (-78, 40, -80), 'handRT': (-78, 40, -80), 'elbowL': (.8, .3, .5), 'elbowR': (-.8, .3, .5)})
    return c.shake('back', .2, 1.5, (1.6, 1.2, 1.6)).shake('head', .2, 1.6, (1.6, 1.8, 1.2), seed=5)
def knees():
    """On the floor or on a bed, the arms around the knees. Awake, and listening."""
    return Clip('knees', 4.2, base=FLOOR).at(1.9, back=(16, 0, 0), liftL=3, liftR=3, hipsT=(-6, 0, 0)).at(3, back=(21, 0, 1))
def warm():
    """On the knees in front of the fire: hold the hands to it, turn them, rub them."""
    c = Clip('warm', 5.4, base=dict(hips=(0, .4, -.24), hipsT=(6, 0, 0), back=(14, 0, 0), head=(4, 0, 0), footL=(.12, .12, -.5), footR=(-.12, .12, -.52), footLT=(72, -8, 0), footRT=(72, -8, 0), kneeL=(.2, 0, 1.6), kneeR=(-.2, 0, 1.6), handL=(.15, .78, .4), handR=(-.15, .8, .38), handLT=(-55, 6, 0), handRT=(-55, 6, 0), elbowL=(.9, .4, -.5), elbowR=(-.9, .4, -.5), liftL=4, liftR=4))
    c.at(1.7, back=(17, 0, 0), handL=(.15, .8, .43), handR=(-.15, .79, .41)).at(2.2, handLT=(-55, 6, 0), handRT=(-55, 6, 0)).at(2.7, handL=(.035, .82, .24), handR=(-.035, .82, .24), handLT=(-20, 10, 90), handRT=(-20, 10, 90), back=(12, 0, 0), head=(12, 0, 0))
    for i in range(6): c.at(2.95 + i * .2, handL=(.035, .82, .24 + (.05 if i % 2 else -.05)), handR=(-.035, .82, .24 - (.05 if i % 2 else -.05)))
    return c.at(4.3, handL=(.035, .82, .24), handR=(-.035, .82, .24), handLT=(-20, 10, 90), handRT=(-20, 10, 90)).at(4.95, handL=(.15, .78, .39), handR=(-.15, .8, .37), handLT=(-55, 6, 0), handRT=(-55, 6, 0))
def kneel():
    """Down on one knee beside somebody small, one hand on the floor."""
    c = Clip('kneel', 4.4, base=dict(hips=(0, .6, -.1), hipsT=(8, 0, 0), back=(20, -6, 0), head=(-6, 0, 0), footL=(.16, .095, .3), footR=(-.13, .13, -.6), footRT=(68, 0, 0), kneeR=(-.2, -.2, 1.5), handL=(.15, .72, .3), handLT=(20, 20, 0), handR=(-.3, .13, .3), handRT=(-4, 10, 0), elbowR=(-1, .8, -.5)))
    return c.at(2, back=(17, -5, 1), liftL=3, liftR=2).at(3.1, back=(21, -6, 0), head=(-4, 3, 0))
def feel():
    """At the window: the hand goes to the wall for a switch that is not there. It looks for it, waits, and comes down again."""
    c = Clip('feel', 5.6, False, dict(back=(-1, 0, 0)))
    c.at(.35, handR=(-.27, 1.13, .04), handRT=(75, 0, 0)).at(.7, handR=(-.36, 1.36, .26), handRT=(10, 0, 0)).at(1.3, handR=(-.42, 1.68, .4), handRT=(-58, 0, 0), liftR=12, back=(2, -5, -2), elbowR=(-1.3, .8, -.2)).at(1.4, head=(-3, -9, 0))
    c.at(1.75, handR=(-.47, 1.7, .4)).at(2.15, handR=(-.4, 1.63, .41)).at(2.55, handR=(-.45, 1.61, .41)).at(3.5, handR=(-.45, 1.6, .4), handRT=(-54, 0, 0), liftR=11, head=(-2, -8, 0)).at(3.9, head=(13, -3, 0), back=(5, -2, 0), liftR=2)
    return c.at(4.4, handR=(-.38, 1.35, .3), handRT=(0, 0, 0)).at(5.3, handR=(-.27, 1.13, .04), handRT=(75, 0, 0), elbowR=(-.5, 1.3, -.8), back=(4, 0, 0), head=(10, 0, 0), liftR=0)
TABLE = {**SIT, 'back': (12, 0, 0), 'handL': (.17, .985, .06), 'handR': (-.17, .985, .06), 'handLT': (0, 34, 0), 'handRT': (0, 34, 0), 'elbowL': (1.1, .7, -.3), 'elbowR': (-1.1, .7, -.3)}
def table():
    """Sitting at a table, the arms on the wood."""
    return Clip('table', 5, base=TABLE).at(1.8, back=(9, 2, 1), liftL=3, liftR=3, head=(-2, 3, 0)).at(3.4, back=(13, -1, -1), head=(3, -2, 0), handR=(-.16, .985, .09))
def rise():
    """Adam wants to stand up. He leans on the table, gets up, the right knee gives way; he sits down slowly, as if that had been the plan."""
    c = Clip('rise', 5.2, False, TABLE); wide = dict(handL=(.27, .99, .2), handR=(-.27, .99, .2), handLT=(-4, 14, 0), handRT=(-4, 14, 0))
    c.at(.3, back=(10, 0, 0), head=(-6, 0, 0)).at(.55, **wide).at(.85, back=(36, 0, 0), hips=(0, .67, -.32), hipsT=(16, 0, 0), liftL=9, liftR=9).at(1.65, hips=(.01, .95, -.16), hipsT=(12, 0, 0), back=(26, 0, 0), head=(-14, 0, 0))
    c.at(1.95, hips=(.0, .96, -.15), kneeR=(-.18, .7, 1.5)).at(2.13, hips=(-.09, .83, -.2), hipsT=(16, 5, 9), back=(30, -4, -9), head=(8, 0, -6), kneeR=(.35, .5, 1.4), liftL=17, liftR=15).at(2.5, hips=(-.07, .85, -.21), hipsT=(15, 4, 7), head=(10, 0, -3))
    c.at(3.3, hips=(-.02, .75, -.34), hipsT=(10, 1, 2), back=(26, 0, -2), kneeR=(-.1, .6, 1.5), liftL=10, liftR=10).at(3.95, hips=(0, .655, -.4), hipsT=(0, 0, 0), kneeR=(-.18, .7, 1.5)).at(4.1, back=(17, 0, 0), head=(12, 0, 0), liftL=2, liftR=2)
    return c.at(4.3, **wide).at(5, back=(14, 0, 0), **{k: TABLE[k] for k in wide})
def stir():
    """A spoon goes round in a pot. The other hand rests on the edge."""
    c = Clip('stir', 2.2, base=dict(back=(9, 0, 0), head=(16, 0, 0), handL=(.3, 1.2, .3), handLT=(10, 20, 0), elbowR=(-1.1, 1.1, -.3), handRT=(35, 20, 30)))
    for i in range(8): a = i / 8 * 2 * math.pi; c.at(i / 8 * 2.2, handR=(-.08 + .07 * math.cos(a), 1.42 + .01 * math.sin(a), .4 + .055 * math.sin(a)), back=(9 + math.sin(a), 1.5 * math.cos(a), 0))
    return c
def offer():
    """Holds something out, and does not want to let go."""
    c = Clip('offer', 3.4, base=dict(back=(9, 6, 0), head=(-4, 0, 0), handR=(-.12, 1.28, .5), handRT=(0, 8, 70), elbowR=(-.9, .7, -.2), footL=(.15, .095, .06)))
    return c.at(1.2, handR=(-.12, 1.27, .46), back=(7, 5, 0)).at(2.3, handR=(-.12, 1.29, .5), back=(10, 6, 0))
def lantern():
    """A light in the left hand, held high enough to see; a long piece of wood in the right one."""
    return Clip('lantern', 3.6, base=dict(handL=(.24, 1.44, .44), handLT=(-10, 6, 0), elbowL=(1, .9, -.4), handR=(-.3, 1.28, .2), handRT=(6, 10, 88), elbowR=(-1, .9, -.6), back=(4, 0, 0))).at(1.8, handL=(.25, 1.42, .43), handR=(-.3, 1.27, .21))
def lift():
    """Something small and bright, brought up with both hands."""
    return Clip('lift', 3.2, base=dict(handL=(.07, 1.95, .3), handR=(-.07, 1.95, .3), handLT=(-70, 0, 60), handRT=(-70, 0, 60), elbowL=(.9, 1.2, .3), elbowR=(-.9, 1.2, .3), back=(-7, 0, 0), head=(-26, 0, 0), liftL=18, liftR=18)).at(1.6, back=(-8, 0, 0), handL=(.07, 1.97, .3), handR=(-.07, 1.97, .3))
def pushoff():
    """Standing in a boat, an oar in both hands, its blade against the pier: down into the knees first, then the legs push, and the arms only at the end."""
    c = Clip('pushoff', 3.4, False, dict(hips=(0, 1.03, -.12), back=(6, -14, 0), footL=(.17, .095, .2), footR=(-.2, .095, -.32), footRT=(0, 34, 0), handL=(.02, 1.3, .5), handR=(-.12, 1.24, .1), handLT=(0, 10, 84), handRT=(0, 10, 84), elbowL=(.9, .8, -.2), elbowR=(-1, 1, -.9)))
    c.at(.55, hips=(0, .93, -.2), hipsT=(4, 0, 0), back=(14, -18, 0), head=(-6, 8, 0), liftL=6, liftR=8, handL=(.02, 1.27, .42), handR=(-.12, 1.2, .02)).at(1.35, hips=(0, .97, .05), hipsT=(12, 0, 0), back=(22, -10, 0))
    c.at(1.6, handL=(.02, 1.26, .86), handR=(-.08, 1.24, .46), liftL=10, liftR=12, head=(-20, 6, 0)).at(2.15, hips=(0, .97, .06), back=(26, -8, 0), handL=(.02, 1.25, .9), handR=(-.08, 1.23, .5))
    return c.at(3.2, hips=(0, 1.05, -.08), hipsT=(0, 0, 0), back=(4, -8, 0), head=(0, 4, 0), liftL=0, liftR=0, handL=(.02, 1.3, .5), handR=(-.12, 1.24, .1))
def hoist():
    """Hand over hand at the rope of the sail: one pulls down with the weight of the body, the other one is already on its way up."""
    up, low = 1.98, 1.22; c = Clip('hoist', 1.7, base=dict(footL=(.17, .095, .1), footR=(-.17, .095, -.14), head=(-24, 0, 0), handL=(.03, up, .5), handR=(-.03, low, .44), handLT=(-20, 0, 84), handRT=(10, 0, 84), elbowL=(.9, 1.1, -.2), elbowR=(-.9, .9, -.4), liftL=16, hips=(0, 1.1, -.04), back=(-3, 4, 0)))
    c.at(.12, handL=(.03, up + .02, .5)).at(.6, hips=(0, 1.02, -.12), back=(8, -5, 0), liftL=0).at(.7, handL=(.03, low, .44), handLT=(10, 0, 84)).at(.38, handR=(-.05, 1.5, .3)).at(.78, handR=(-.03, up, .5), handRT=(-20, 0, 84), liftR=16, hips=(0, 1.09, -.05))
    return c.at(.97, handR=(-.03, up + .02, .5), back=(-3, -4, 0)).at(1.45, hips=(0, 1.02, -.12), back=(8, 5, 0), liftR=0).at(1.55, handR=(-.03, low, .44), handRT=(10, 0, 84)).at(1.23, handL=(.05, 1.5, .3))
def bar():
    """A long stick, held level: up over the hooks, forward, and down into them. Then the hands let go, one after the other."""
    c = Clip('bar', 3.2, False, dict(back=(3, 0, 0), handL=(.34, 1.12, .3), handR=(-.34, 1.12, .3), handLT=(-10, 14, 0), handRT=(-10, 14, 0), elbowL=(1, 1, -.6), elbowR=(-1, 1, -.6)))
    c.at(.25, hips=(0, 1.09, -.07)).at(.95, handL=(.36, 1.46, .4), handR=(-.36, 1.44, .4), liftL=8, liftR=8, back=(-2, 0, 0), hips=(0, 1.11, -.05)).at(1.4, handL=(.36, 1.44, .56), handR=(-.36, 1.42, .56), back=(8, 0, 0), head=(8, 0, 0))
    c.at(1.9, handL=(.36, 1.31, .57), handR=(-.36, 1.31, .57), liftL=2, liftR=2).at(2.15, handL=(.36, 1.29, .57), handR=(-.36, 1.31, .54)).at(2.45, handL=(.36, 1.3, .54), back=(5, 0, 0)).at(3.05, handR=(-.27, 1.13, .04), handRT=(75, 0, 0), elbowR=(-.5, 1.3, -.8))
    return c.at(3.15, handL=(.27, 1.13, .04), handLT=(75, 0, 0), elbowL=(.5, 1.3, -.8), back=(0, 0, 0), head=(0, 0, 0))
def snuff():
    """Sitting on the ground. The right hand goes to the lantern beside him, waits there a moment, and turns the flame down."""
    c = Clip('snuff', 4, False, {**FLOOR, 'handR': (-.12, .5, .2)}); far = dict(handRT=(-10, 0, 0), elbowR=(-1.1, .9, -.4))
    c.at(.3, head=(4, -10, 0)).at(1.0, back=(24, -24, -9), head=(10, -26, 0), handR=(-.55, .42, .2), **far).at(1.3, handR=(-.58, .34, .22)).at(2.1, handR=(-.58, .335, .22), handRT=(-10, 0, 0)).at(2.4, handRT=(-10, 0, 46), handR=(-.58, .33, .22)).at(2.7, back=(24, -24, -9), head=(12, -26, 0))
    return c.at(3.8, back=FLOOR['back'], head=(0, 0, 0), handR=(.07, .46, .22), handRT=(20, 60, 0), elbowR=FLOOR['elbowR'])
def sleep():
    """Asleep, half on the left side, one arm over something warm. (Upright here; the game lays the body down.) Only the breath moves."""
    c = Clip('sleep', 4.8, base=dict(hips=(0, 1.06, -.05), hipsT=(0, 26, 0), back=(9, 10, 0), head=(12, 22, 6), handL=(.52, 1.3, .2), handLT=(20, 30, 0), elbowL=(1, 1.5, .1), handR=(.12, 1.32, .3), handRT=(10, 80, 0), elbowR=(-.6, 1, .5), footL=(.2, .13, -.02), footR=(.02, .2, .06), footLT=(38, 20, 0), footRT=(38, 24, 0), kneeL=(.7, .7, 1.2), kneeR=(.5, .8, 1.4)))
    return c.at(2.1, back=(6, 10, 0), liftL=3, liftR=4, handL=(.52, 1.31, .23), handR=(.12, 1.33, .33)).at(2.6, back=(6, 10, 0), liftL=3, liftR=4)
def stoop():
    """An old woman bends down to a child: the knees a little, the back for the rest, and in both hands something that she gives."""
    c = Clip('stoop', 4.4, base=dict(hips=(0, .97, -.3), hipsT=(20, 0, 0), back=(36, 0, 0), head=(-30, 0, 0), footL=(.15, .095, .02), footR=(-.15, .095, -.12), handL=(.1, 1.06, .56), handLT=(6, 14, 0), elbowL=(.9, .7, -.3), handR=(-.1, 1.06, .56), handRT=(6, 14, 0), elbowR=(-.9, .7, -.3)))
    return c.at(2, back=(33, 0, 1), liftL=3, liftR=3, handL=(.1, 1.08, .55), handR=(-.1, 1.08, .55)).at(3.1, back=(37, -2, 0), head=(-29, 3, 0))
ALL = [row, steer, brace, grab, haul, puff, shiver, ears, knees, warm, kneel, feel, table, rise, stir, offer, lantern, lift, pushoff, hoist, bar, snuff, sleep, stoop]

# ---------------------------------------------------------------- 4. BAKE
out = bytearray(BODY[:min(c['q'] for n, c in HEAD['clips'].items() if n in [f.__name__ for f in ALL])] if any(f.__name__ in HEAD['clips'] for f in ALL) else BODY)      # clips of an earlier run are made again
game = lambda q: (q.x, q.z, -q.y, q.w)                                                        # a turn, from Blender back to the game
for make in ALL:
    c = make(); write(c); frames = round(c.long * FPS) + 1; quats, hips = [], []
    for f in range(frames):
        SCENE.frame_set(f); world = {n: P[n].matrix.to_quaternion() @ DEF[n].inverted() for n in BONES}
        for i, n in enumerate(BONES): q = world[n] if PAR[i] < 0 else world[BONES[PAR[i]]].inverted() @ world[n]; quats += [round(max(-1, min(1, x)) * 32767) for x in game(q.normalized())]
        p = TURN.transposed() @ P['pelvis'].head; hips += [(a - b) / JOINT['pelvis'][1] for a, b in zip(p, JOINT['pelvis'])]
    entry = {'v': 0, 'f': frames, 'd': round((frames - 1) / FPS, 3)}
    if not c.loop: entry['o'] = 1
    for key, data in (('q', struct.pack(f'<{len(quats)}h', *quats)), ('p', struct.pack(f'<{len(hips)}f', *hips))): out += b'\0' * (-len(out) % 4); entry[key] = len(out); out += data
    HEAD['clips'][make.__name__] = entry
text = json.dumps(HEAD, separators=(',', ':')).encode(); open(BIN, 'wb').write(struct.pack('<I', len(text)) + text + b'\0' * (-(4 + len(text)) % 4) + out); print(len(HEAD['clips']), 'movements,', len(out) // 1024, 'KB')
if BLEND: SCENE.frame_start, SCENE.frame_end = 0, 42; rig.animation_data.action = bpy.data.actions['row']; bpy.ops.wm.save_as_mainfile(filepath=BLEND)
