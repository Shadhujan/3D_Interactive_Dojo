import type { Destination } from './config';

// Every segment follows walkable ground. The tour pauses at each stop.
export const journey: { title: string; text: string; destination: Destination; path: [number, number][]; look: [number, number] }[] = [
  { title: 'Arrive at the gate', text: 'A small pause before entering. Try ringing the bell.', destination: 'garden', path: [[0, 19], [0, 12]], look: [3.5, 7.65] },
  { title: 'The practice hall', text: 'Slide the doors, read the scroll, or sit on a cushion.', destination: 'dojo', path: [[0, 8], [0, 3.6]], look: [0, -3] },
  { title: 'Meet the koi', text: 'Feed the koi. Each drop of food gives them a fresh place to gather.', destination: 'pond', path: [[0, 8.8], [-2.7, 8.8], [-5, 8.1], [-8.8, 7.5]], look: [-11, 3] },
  { title: 'Over the stream', text: 'Water moves beneath the timber bridge. Take a moment to listen.', destination: 'pond', path: [[-13, 8.2], [-14.5, 8.3], [-14.5, 10.75]], look: [-19, 10.07] },
  { title: 'Tea beneath the trees', text: 'Pour a cup, then choose a bench. The flute is clearest here.', destination: 'retreat', path: [[-14.5, 13.2], [-18, 16], [-20, 17.4]], look: [-22, 16] },
];
