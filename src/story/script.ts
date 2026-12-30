/**
 * Everything that is spoken in the game: the talks, in the order of the story, and the two papers that Grandma reads aloud.
 * `mind` = what the hero thinks when nobody can hear it, `little` = Samy as a small child.
 * Every line has a recording (scripts/voices); a changed line needs a new one.
 */
import type { Who } from '../island/mentor';

/** How it is spoken; without one: in the plain voice of whoever says it. */
export type Mood = 'quiet' | 'urgent' | 'warm' | 'fear' | 'joy' | 'worn';
export type Line = [who: Who, text: string, mood?: Mood];
const talks = <T extends Record<string, Line[]>>(t: T) => t;
export const SCRIPT = talks({
  /* ---- the night of the stars, eleven years ago ---- */
  'star-floor': [['little', "It's under the floor.", 'fear'], ['mira', "It's the wind, my love.", 'quiet']],
  'star-dark': [['mira', 'The dark is only a place where no light has been yet. Here. You do it.', 'quiet']],
  'star-again': [['little', 'Again!', 'joy']],
  'star-last': [['mind', 'That was our last summer on the island. In autumn, Grandpa turned off his light. He never told us why.', 'quiet']],
  /* ---- the kitchen at home ---- */
  'home-window': [['mind', "He does this every evening. He doesn't know that we see it.", 'quiet'], ['mira', "Don't tell me you still want to go to the island."]],
  'home-roof': [['tamo', "The roof won't take another winter.", 'quiet'], ['mira', "Then it falls. It's a house, Adam."], ['tamo', 'Your books are in that house.', 'warm']],
  'home-box': [['mira', 'Four books, and the iron box. Thirty years of work, and I left them on a shelf like old newspapers.', 'quiet'], ['tamo', "I'll go and get them."]],
  'home-go': [['tamo', "I think my knees won't bring me back to that island.", 'quiet'], ['hero', "I'll go."], ['tamo', "It's a long way for one.", 'quiet'], ['hero', 'You taught me to sail.'], ['tamo', 'In summer.', 'warm'], ['hero', "Then I'll go before winter."]],
  'home-howl': [['cousin', 'It howls there at night. I heard it.', 'quiet'], ['tamo', 'That was the wind.'], ['cousin', "The wind doesn't keep time. I counted.", 'quiet']],
  'home-why': [['hero', 'Grandma, why now?'], ['tamo', 'Somebody wrote to us...', 'quiet'], ['mira', 'Adam. Bread?']],
  /* ---- the harbour ---- */
  'pier-basket': [['mira', "Bring the box home closed. And if something isn't where it should be, start at the top."], ['hero', 'At the top of what?'], ['mira', "You'll see. Did you pack a warm sweater?"]],
  'pier-tooth': [['tamo', "Be on the beach before dark. There are rocks at the mouth of the bay. We called the pointed one the Tooth."], ['hero', 'I remember the Tooth.'], ['tamo', 'You remember it with a light on it.', 'quiet']],
  'pier-lantern': [['cousin', 'Take it. Before I think about it.'], ['cousin', 'And look for my marble. The blue one.', 'quiet']],
  'pier-off': [['tamo', 'Off you go, Captain.', 'warm']],
  'pier-captain': [['mind', "He hasn't called me that since I was six.", 'quiet']],
  /* ---- the crossing ---- */
  'sea-feel': [['tamo', 'How does she feel?', 'warm'], ['hero', 'She pulls to the left.'], ['tamo', "She always did. Don't fight her. Give her a little.", 'warm']],
  'sea-now': [['tamo', "There. Now you're sailing.", 'warm']],
  'sea-land': [['mind', 'There it is. I thought it would be bigger.', 'quiet']],
  'sky-wind': [['hero', 'Grandpa? The wind is gone.'], ['tamo', 'What does the west look like?', 'urgent'], ['hero', 'Dark.'], ['tamo', 'Too far to turn back. Make the sail small and go for the beach. Do you hear me? Not the pier. The...', 'urgent']],
  'sky-stay': [['hero', 'Stay down. Stay with me.', 'worn']],
  'row-light': [['mind', 'Where is the light? There was always a light.', 'worn']],
  'row-eleven': [['mind', 'Right. Eleven years.', 'worn']],
  'land-dog': [['hero', 'Good dog. Good, good dog.', 'worn']],
  'land-radio': [['hero', "Grandpa? I'm on the beach.", 'worn']],
  'land-window': [['mind', "He's standing at the window now. He can't see me either.", 'quiet']],
  /* ---- the first night ---- */
  'path-run': [['mind', 'I used to run up here. It took me ten seconds.', 'worn']],
  'path-howl': [['mind', "Samy's ghost. Hello to you too.", 'quiet']],
  'door-open': [['mind', 'Grandpa never left something open behind him. Someone did this, and not long ago.', 'quiet']],
  'door-hello': [['hero', 'Hello?']],
  'night-silver': [['mind', 'Who breaks in and leaves the silver?', 'quiet']],
  'night-mess': [['mind', 'What a mess. I guess we have some company.', 'quiet']],
  'night-light': [['mind', "If I don't fix that window, we'll end up in the dark.", 'quiet']],
  'night-wet': [['mind', "If we sleep here, we'll be wet by morning. Let's find a warm place.", 'worn']],
  'night-holes': [['mind', 'Three holes. He was right about the roof.', 'quiet']],
  'night-hungry': [['hero', 'Are you hungry?', 'warm']],
  'night-eat': [['hero', "Me too. Let's eat.", 'warm']],
  'night-photo': [['mind', 'Grandpa made that frame. It covers one side of the picture. He never measures anything wrong.', 'quiet']],
  'night-still': [['mind', 'The wind is gone.', 'quiet']],
  'night-keep': [['mind', "Let's keep you for tomorrow.", 'quiet']],
  'night-time': [['mind', "The wind doesn't keep time.", 'quiet']],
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
/** Whose recordings a line needs: the hero has two. */
export const voicesOf = (who: Who) => (who === 'hero' || who === 'mind' ? ['girl', 'boy'] : [who]);
/** The name of a recording: who says it (the hero is `boy` or `girl`), and a number made from the words. */
export function keyOf(voice: string, text: string): string { let n = 0x811c9dc5; for (const c of text) n = Math.imul(n ^ c.codePointAt(0)!, 0x01000193); return `${voice}-${(n >>> 0).toString(36)}`; }
