// Try celebrations. p is the exact chance (they add up to 100). d is how long it runs, s is the best moment for a photo.
const CELEBS = [
  { k: 'arrow', n: 'The Arrow', p: 14, d: 3, s: 1, i: 'Bow and arrow, straight at the stands', t: w => `${w} draws, aims, fires!` },
  { k: 'high', n: 'High fives all round', p: 12, d: 3.4, s: 1.6, i: 'Down the line, nobody missed', t: w => `High fives all round for ${w}.` },
  { k: 'jump', n: 'Jump for joy', p: 10, d: 3, s: 1.1, i: 'Chest bump in mid-air', t: w => `${w} goes up for the chest bump!` },
  { k: 'hug', n: 'Group hug', p: 8, d: 3, s: 1.8, i: 'Everybody in', t: w => `${w} disappears under his mates.` },
  { k: 'point', n: 'Point to the sky', p: 7, d: 2.8, s: 1.5, i: 'One for someone special', t: w => `${w} points to the sky.` },
  { k: 'plane', n: 'The aeroplane', p: 7, d: 3.4, s: 1.4, i: 'Arms out, coming in to land', t: w => `${w} is cleared for take-off.` },
  { k: 'slide', n: 'Knee slide', p: 6, d: 3, s: 1.2, i: 'The football classic', t: w => `Knee slide from ${w}!` },
  { k: 'shuffle', n: 'The shuffle', p: 4, d: 3.7, s: 1.5, i: 'Fast feet all the way to the line', t: w => `${w} breaks out the shuffle!` },
  { k: 'bowling', n: 'Ten-pin bowling', p: 4, d: 3.7, s: 1.85, i: 'Teammates are the skittles', t: w => `${w} sends one down the lane...` },
  { k: 'shine', n: 'Shoe shine', p: 4, d: 3.7, s: 1.6, i: 'A teammate polishes the boot', t: w => `Get those boots shined, ${w}!` },
  { k: 'row', n: 'The rowing crew', p: 3, d: 3.6, s: 1.6, i: 'The whole crew pulls together', t: w => `${w} strokes the eight. Stroke! Stroke!` },
  { k: 'robot', n: 'The robot', p: 3, d: 3.4, s: 1.5, i: 'Beep boop', t: w => `${w} is malfunctioning. The robot!` },
  { k: 'spike', n: 'The spike', p: 3, d: 2.8, s: 1, i: 'Ball into the turf', t: w => `${w} spikes it into next week!` },
  { k: 'night', n: 'Lights out', p: 3, d: 3.4, s: 1.4, i: 'Puts the game to bed', t: w => `Lights out! ${w} puts the game to bed.` },
  { k: 'crowd', n: 'Into the crowd', p: 3.5, d: 3.8, s: 2.2, i: 'Over the fence and into the fans', t: w => `${w} jumps into the crowd!` },
  { k: 'box', n: 'Corner post boxing', p: 3, d: 3.4, s: 1.5, i: 'Three rounds with the corner post', t: w => `${w} goes a few rounds with the corner post.` },
  { k: 'selfie', n: 'Team selfie', p: 2.5, d: 3.4, s: 1.9, i: 'Everyone say try', t: w => `${w} lines up the team selfie.` },
  { k: 'bestseat', n: 'Best seat in the house', p: 1.25, d: 4.4, s: 3, i: 'Sits in the crowd and applauds himself', t: w => `${w} takes a seat in the crowd and applauds himself!` },
  { k: 'flip', n: 'Backflip', p: 1.25, d: 3.4, s: 1.12, i: 'Do not try this at home', t: w => `Backflip from ${w}!` },
  { k: 'invade', n: 'Pitch invasion', p: .5, d: 6, s: 4.2, i: 'The crowd floods the field', t: w => `They're over the fence! The crowd is on the field for ${w}!` }
];
const RARITY = [['Common', 6], ['Uncommon', 3], ['Rare', 2.5], ['Epic', 1.25], ['Legendary', 0]], rarity = c => ['crowd', 'box', 'selfie'].includes(c.k) ? 'Rare' : RARITY.find(r => c.p >= r[1])[0], CEL = Object.fromEntries(CELEBS.map(c => [c.k, c]));
const rollCel = () => { let r = R() * CELEBS.reduce((s, c) => s + c.p, 0); for (const c of CELEBS) if ((r -= c.p) < 0) return c; return CELEBS[0]; };
