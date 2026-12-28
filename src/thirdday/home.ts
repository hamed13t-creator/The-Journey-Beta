/** The last evening of part one: a call home, in which the hero gets an honest answer, and a picture that is not on its nail. */
import type { DayCtx } from '../firstday';
import type { OnOpen } from '../firstday/outside';
import { finished } from '../firstday/day';
import { h } from '../game/dom';
import { RADIO, call, indoors } from '../house/indoors';
import { openBack, openWhole } from '../house/photo';
import { SEEN } from '../house/plan';
import { hear } from '../stage/sound';

export async function lastEvening(ctx: DayCtx, onOpen: OnOpen): Promise<void> {
  const { p, s } = await indoors(ctx, onOpen, { hour: 'night', dry: finished({ day: ctx.day, tale: ctx.tale() }, 'roof'), open: true }), { mentor } = p.hud, hide = () => mentor.hide(), one = (f: () => Promise<void>) => new Promise<void>((done) => { p.act = async () => { await f(); done(); }; });
  s.picture.visible = false; void p.hud.dim(false, 1200); await p.wait(1.4); p.list = () => [RADIO]; p.help = () => ({ x: RADIO.stand![0], z: RADIO.stand![1], think: p.by('The radio is on the table!', 'The radio stands on the table, where it always stands.'), radio: 'Hello? Is somebody there? We are sitting next to the radio.' });
  const called = one(() => call(p, async () => {
    await p.say('hero', p.by('I found a ship!', 'I found a ship.')); hide(); for (let i = 0; i < 3; i++) { hear.hiss(); await p.wait(1.1); }
    await p.say('tamo', p.by('So you have found her.', '... So you have found her.')); await p.say('hero', p.by('What is behind the door, Grandpa?', 'What is behind the door, Grandpa?')); await p.say('tamo', 'Krrr. Bad line. Krrrr.'); await p.say('mira', 'Adam, you are doing that with your mouth.'); hide(); await p.wait(1);
    await p.say('mira', p.by('Adam! Everybody can hear us.', 'Adam. Everybody can hear us.')); await p.say('tamo', p.by('Then everybody may hear it.', 'Then everybody may hear it.')); hide(); await p.wait(0.6);
    await p.say('tamo', p.by('We do not know. We looked for twenty years!', "We don't know. That is the truth. We looked for twenty years, and we never got it open. We became old in front of that door.")); await p.say('mira', p.by('We wanted to see if YOU want to know.', "We didn't want you to do it for us. We wanted to see if you would want to."));
    await p.say('tamo', p.by('Sleep now. Good work, Captain.', 'Sleep now. And... good work, Captain.')); hide(); await p.wait(0.8);
  })); p.free(true); await called; p.begin();

  /* ---- the picture ---- */
  hear.click(); s.closeWindow(false); s.blow(0.35); await p.wait(1.4); hear.creak(0.8); s.look({ x: SEEN.picture.x, y: SEEN.picture.y, z: SEEN.picture.z + 0.3, dist: 3.4 }, 1); await p.wait(1.6); await p.say('hero', p.by('The picture! It is not on its nail.', 'Captain. ... The kitchen picture is not on its nail. When I left, it was.')); hide(); s.look(null);
  p.list = () => [{ ...RADIO, id: 'photo', icon: '🖼️', label: 'What lies there on the table?' }]; p.help = () => ({ x: RADIO.stand![0], z: RADIO.stand![1], think: 'Something lies on the table, beside the radio.', radio: '...' });
  const read = one(async () => { s.hero.hold('use'); await p.say('hero', p.by('No frame. And something on the back!', 'It lies there without its frame. And on the back somebody has written something.')); hide(); await openBack(p.hud.el); await openWhole(p.hud.el); hear.whine(); await p.say('hero', p.by('Five people smile. Who is the sixth?', 'Five smiling faces. And at the edge, where the frame always was, a sixth person. Nobody has ever said a word about a sixth person.')); hide(); s.hero.hold(null); });
  p.free(true); await read; p.begin(); await p.wait(0.6); hear.breath(true); await p.wait(1.6); hear.breath(false); await p.wait(1.8); await p.say('hero', p.by('Grandma? Are you still awake?', '... Grandma? Are you still awake?'), ['...']); hide(); await p.hud.dim(true, 500);
  await new Promise<void>((done) => p.hud.el.append(h('div.tw-end.th-end', { role: 'dialog', 'aria-label': 'End of part one' }, h('i.th-beam', { 'aria-hidden': 'true' }), h('h2', 'End of part one'), h('p.th-thanks', p.by('The story goes on in part two. Until then: play in the days before the voyage!', 'Part two begins on this night. Until then the island belongs to you: the days before the voyage, as many as you like.')), h('button.mt-btn.go', { type: 'button', 'data-act': 'end', onclick: () => done() }, 'To the island ▸')))); p.end();
}
