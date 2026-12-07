/** All child- and parent-facing text. English only for the beta; other languages = another table. */
const EN: Record<string, string> = {
  'order.PV2': 'I need {target} planks!',
  'order.ADDR': 'I have {a} stones. Bring {b} more. How many in total?',
  'order.ARR': 'Plant {rows} rows of {cols} flowers!',
  'feedback.correct.0': 'Yay! Thank you!',
  'feedback.correct.1': 'Perfect! Just what I needed!',
  'feedback.correct.2': 'Wow, you did it!',
  'feedback.onesOnly': 'Thank you! Next time try the big rods of ten, they are faster!',
  'hint.check': "Hmm, let's check!",
  'hint.ghost': 'Look, I put some help in the crate.',
  'hint.ghostRow': 'Look, I showed you the first row.',
  'hint.typeTotal': 'How many in total? Type the number.',
  'hint.emptyBoard': 'Tap the squares to plant flowers!',
  'hint.movedOn': "Good try! Let's do a different one.",
  'worked.PV2': '{target} is {tens} tens and {ones} ones.\n{tens} tens make {tensValue}.\n{tensValue} + {ones} = {target}',
  'worked.ADDR': '{a} + {b}\nOnes first: {onesA} + {onesB} = {onesSum}.\nThat is 1 ten and {onesLeft} ones!\nTens: {tensA} + {tensB} + 1 = {tensTotal} tens.\nTotal: {sum}',
  'worked.ARR': '{rows} rows of {cols}:\n{addition} = {product}\nSo {rows} × {cols} = {product}',
  'grew': 'The {building} grew!',
  'built': 'The {building} is finished!',
  'unlocked': 'New place on the island: the {building}!',
  'end.title': 'Great work! Your island grew today.',
  'end.timeUp': 'Time to rest! Your island will wait for you.',
  'island.timeUp': 'Play time is over for today. See you tomorrow!',
  'island.complete': 'Your island is complete! Keep helping to earn stars.',
  'building.Sawmill': 'Sawmill',
  'building.Bridge': 'Bridge',
  'building.Garden': 'Garden',
};

export function t(key: string, args: Record<string, string | number> = {}): string {
  const s = EN[key];
  if (s === undefined) return `[${key}]`;
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in args ? String(args[k]) : `{${k}}`));
}

// extra lines added with the web version
Object.assign(EN, {
  'hint.emptyCrate': 'Put blocks in the crate, then press Deliver!',
  'hint.dragHere': 'Tap or drag blocks into the crate',
  'end.correct': 'You helped {n} times!',
  'button.deliver': 'Deliver',
  'button.hint': 'Help',
  'button.bundle': 'Bundle 10',
  'button.unbundle': 'Unbundle',
  'button.ok': 'OK',
  'button.playAgain': 'Play again',
  'button.island': 'Back to island',
  'button.play': 'Play',
});
