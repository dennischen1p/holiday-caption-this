// The photos for each round. Files live in /public/images.
// To change them: drop new files in public/images and edit this list.
// "alt" is optional (a short description read by screen readers).
export type GameImage = { id: string; src: string; alt?: string };

export const IMAGES: GameImage[] = [
  { id: "tree-dog-baby", src: "/images/tree-dog-baby.jpg", alt: "A baby and a giant dog staring at each other in front of a Christmas tree" },
  { id: "santa-snow-angel", src: "/images/santa-snow-angel.jpg", alt: "Santa lying in the snow making a snow angel" },
  { id: "santa-kitten", src: "/images/santa-kitten.jpg", alt: "Wide-eyed kitten in a Santa hat holding a tiny present" },
  { id: "grumpy-santa", src: "/images/grumpy-santa.jpg", alt: "A very grumpy Santa" },
  { id: "fancy-pooh", src: "/images/fancy-pooh.jpg", alt: "Winnie the Pooh meme: regular Pooh above, fancy tuxedo Pooh below" },
  { id: "office-christmas", src: "/images/office-christmas.jpg", alt: "Office coworkers around a sad little Christmas tree" },
  { id: "distracted-boyfriend", src: "/images/distracted-boyfriend.jpg", alt: "Distracted boyfriend meme" },
  { id: "disaster-girl", src: "/images/disaster-girl.jpg", alt: "Disaster girl meme: smiling girl in front of a burning house" },
];
