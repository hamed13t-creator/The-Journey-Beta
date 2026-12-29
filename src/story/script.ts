/**
 * Everything that is spoken in the game: the talks, in the order of the story, and the two papers that Grandma reads aloud.
 * Whoever is alone says nothing. Every line has a recording (scripts/voices); a changed line needs a new one.
 */
import type { Who } from '../island/mentor';

export type Line = [who: Who, text: string];
const talks = <T extends Record<string, Line[]>>(t: T) => t;
export const SCRIPT = talks({
  /* ---- before the island ---- */
  'soup-roof': [['tamo', 'Eleven winters that house has stood empty. One more, and the roof comes down.'], ['hero', "I'll go."]],
  'soup-box': [['mira', 'Four books and an iron box. Thirty years of our life. Bring the box home closed.'], ['hero', 'What is in it?'], ['mira', 'Eat your soup.']],
  'soup-howl': [['cousin', 'That island howls at night. I heard it.'], ['tamo', 'That was the wind.'], ['cousin', "The wind doesn't keep time. This did. I counted."]],
  'soup-why': [['hero', 'Why now? The books have waited eleven years.']],
  'soup-letter': [['tamo', 'Somebody wrote to us about the old...'], ['mira', 'Adam. Bread?']],
  'pier-lantern': [['cousin', 'Take it.'], ['hero', 'You sleep with it.'], ['cousin', 'Not this week. And bring my marble back. The blue one. I lost it there.']],
  'pier-light': [['tamo', 'Light on before it is dark, Captain. Somebody out there is always looking for it.'], ['hero', 'Your lamp has been dark for eleven years, Grandpa.'], ['tamo', 'I know.']],
  /* ---- the first day ---- */
  beach: [['hero', 'Come. Quick. Up to the house.']],
  /* ---- the second day ---- */
  morning: [['mira', 'There you are! Are you dry? Did you eat?'], ['hero', "I'm fine, Grandma. The boat isn't. She has a hole."], ['mira', 'Then mend her and come home.'], ['hero', 'Somebody was here. The door is broken, and your books are gone.']],
  basement: [['tamo', 'Are you alone now?'], ['hero', 'Only the dog and me.'], ['tamo', 'Did they get into the basement?'], ['hero', 'What basement?'], ['tamo', 'Good. The key is where the ships used to look for me at night. Not a word more. Everybody with a radio can hear us.'], ['mira', 'Leave the books, dear. Come home.'], ['hero', "Thirty years of your life, Grandma. I'm not leaving without them."]],
  steps: [['hero', 'Grandpa, four of your steps are missing.'], ['tamo', 'I know. I took them out myself.'], ['hero', 'Why?'], ['tamo', 'So that nobody climbs up there without a reason. You have one.']],
  door: [['mira', 'Is that wind in your radio?'], ['hero', 'The door to the roof. It howls.'], ['tamo', 'That door. I forgot to shut it once, in a storm. You two were so small, and the whole house howled. I never told anybody that it was my fault.']],
  'door-shut': [['hero', 'Tell Samy it was only a door!'], ['cousin', "I'm here. A door doesn't keep time."]],
  cabinet: [['hero', 'Your cabinet has a lock with numbers.'], ['tamo', 'Not on the radio. What did we catch on our first morning, you and I? The biggest first.']],
  lamp: [['tamo', 'And my lamp? Does it still...']],
  'lamp-dark': [['hero', "It's dark, Grandpa."], ['tamo', 'Yes. Of course it is.']],
  roof: [['mira', 'Think like a drop of rain. You come from above, and you want to get in.'], ['hero', 'Then I begin at the bottom.'], ['mira', 'That is my child.']],
  'dream-wind': [['mira', "Shh. It's only the wind."]],
  'dream-dark': [['mira', 'The dark is only a place where no light has been yet. You do it.']],
  'dream-stars': [['mira', 'You see? Such a small light, and the dark ran away.']],
  /* ---- the third day ---- */
  prints: [['hero', 'Somebody is still here. Small feet. And they bandaged the dog.'], ['tamo', 'Whoever bandages a dog does not come to hurt you.'], ['mira', 'And tonight you push the table in front of the door!']],
  wheel: [['hero', 'There is a new wheel for the well in your workshop.'], ['tamo', 'Take it. I dug that well myself, every stone of it.'], ['hero', 'How did you know there was water?'], ['tamo', "I didn't. I wasn't looking for water."], ['hero', 'What were you looking for?'], ['mira', 'Boil it before you drink it, dear.']],
  riddle: [['hero', 'Samy, what feeds a fire?'], ['cousin', 'Wood.'], ['hero', 'And never burns?'], ['cousin', "Then it isn't the wood. It's where the wood sleeps."]],
  hatch: [['cousin', 'Did you find it?'], ['hero', 'Everybody can hear us, Samy.'], ['cousin', 'So, yes.']],
  scratches: [['hero', 'Grandpa. Who scratched this door?']],
  'scratches-by': [['tamo', 'The door started it.'], ['mira', 'You have the books, dear. Now you can come home.']],
  'first-lamp': [['hero', 'First the lamp.']],
  wires: [['hero', 'The bulb is new, and it is still dark.'], ['tamo', 'It is the wires. I mixed them up on our last evening.'], ['hero', 'You did that?'], ['tamo', "I couldn't break it. And I couldn't leave it to a stranger. Whoever lights it must understand it."], ['hero', "I don't understand it."], ['tamo', 'You do. Every summer you stood beside me and held the lamp. Red switch off first. Always. Now close your eyes. What did my hands do?']],
  dusk: [['hero', "It's getting dark, Grandpa."], ['tamo', 'Then light it.']],
  'dusk-hand': [['hero', 'And if it stays dark?'], ['mira', 'What did I tell you, when you were small?'], ['hero', 'The dark is only a place where no light has been yet.'], ['mira', 'You do it.']],
  window: [['mira', 'Adam. Come to the window.']],
  eleven: [['tamo', 'Eleven years.']],
  'see-it': [['hero', 'Can you see it?'], ['tamo', 'Everybody can see it, Captain.']],
  ball: [['hero', 'Grandma? Where is our star ball?'], ['mira', 'Good night, dear.']],
  /* ---- the calm days ---- */
  letter: [['tamo', 'Somebody wrote to us last spring, about our old papers. Very polite. Too polite.'], ['hero', 'And what did you answer?'], ['mira', 'That you were coming.']],
  awake: [['cousin', 'Are you awake? I should have come with you.'], ['hero', 'You gave me your lantern.'], ['cousin', 'That was the easy part.']],
  /* ---- the north ---- */
  ways: [['tamo', 'You have everything, Captain. You can come home now.'], ['hero', 'What is on the other side of the island?']],
  'ways-rocks': [['tamo', 'Rocks. Read the water before you trust it.'], ['mira', 'Adam!']],
  'our-door': [['hero', 'Our door.']],
  'way-home': [['hero', 'Grandpa? I can see your light.'], ['tamo', 'Then come home, Captain.']],
  ship: [['hero', 'I found a ship.'], ['tamo', 'So you have found her.'], ['hero', 'What is behind the door, Grandpa?'], ['mira', 'Adam. Everybody can hear us.'], ['tamo', "Then everybody may hear it. We don't know. We looked for twenty years, and we never got it open."], ['hero', "Why didn't you tell me?"], ['mira', 'We wanted to see if you would want to know.'], ['tamo', 'Good night, Captain.']],
  end: [['hero', 'Grandma? Are you still awake?']],
});
export type Talk = keyof typeof SCRIPT;

/** What Grandma has written; for whoever cannot read yet she reads it aloud. */
export const LETTER: string[] = ['My dear child,', 'if you are reading this, you have climbed all the stairs. I knew it would be you.', 'The books are safe. The riddle tells you where.', 'Before you go home, look at the lamp. On our last evening he put it out himself. He did not speak until spring.', 'Grandma'];
export const RIDDLE: string[] = ['I feed the fire and never burn.', 'The cold sleeps under me.', 'Three rings, three numbers, and all of them are yours:', 'how old you were on the night of the stars,', 'how many steps were missing in my tower,', 'how many of us smile in the kitchen picture.'];
/** The name of a recording: who says it (the hero is `boy` or `girl`), and a number made from the words. */
export function keyOf(voice: string, text: string): string { let n = 0x811c9dc5; for (const c of text) n = Math.imul(n ^ c.codePointAt(0)!, 0x01000193); return `${voice}-${(n >>> 0).toString(36)}`; }
