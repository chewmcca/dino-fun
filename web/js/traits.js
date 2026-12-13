// Per-dino traits for the Mystery Dino clues, keyed by dino id.
//
// legs:        2, 4, or 'fly'
// likesStroke: whether it enjoys being stroked
// peek:        [x, y] in the 200x160 art to centre the peek window on
// colour:      what the voice calls its colour

export const TRAITS = {
  trex: { legs: 2, likesStroke: true, peek: [165, 58], colour: 'orange' },
  triceratops: { legs: 4, likesStroke: true, peek: [176, 48], colour: 'blue' },
  stego: { legs: 4, likesStroke: false, peek: [98, 66], colour: 'green' },
  bronto: { legs: 4, likesStroke: true, peek: [150, 34], colour: 'purple' },
  ptero: { legs: 'fly', likesStroke: false, peek: [124, 58], colour: 'pink' },
  ankylo: { legs: 4, likesStroke: false, peek: [20, 110], colour: 'brown' },
  raptor: { legs: 2, likesStroke: false, peek: [132, 58], colour: 'blue-green' },
  parasaur: { legs: 4, likesStroke: true, peek: [118, 42], colour: 'yellow' },
  spino: { legs: 2, likesStroke: false, peek: [92, 54], colour: 'red' },
  pachy: { legs: 2, likesStroke: false, peek: [148, 40], colour: 'lime green' },
  dilo: { legs: 2, likesStroke: false, peek: [150, 36], colour: 'dark blue' },
  iguano: { legs: 4, likesStroke: true, peek: [132, 108], colour: 'grey' },
  therizino: { legs: 2, likesStroke: true, peek: [144, 122], colour: 'brown' },
  carno: { legs: 2, likesStroke: false, peek: [138, 36], colour: 'dark red' },
  pipo: { legs: 4, likesStroke: true, peek: [153, 78], colour: 'black and white' },
  milo: { legs: 4, likesStroke: false, peek: [153, 70], colour: 'ginger' },
};

/** How a dino's roar sounds: 'small', 'medium', 'big', or 'meow' for the cats. */
export function roarClass(dino) {
  if (dino.meow) return 'meow';
  if (dino.size < 0.95) return 'small';
  if (dino.size <= 1.15) return 'medium';
  return 'big';
}
