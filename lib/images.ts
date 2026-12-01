// Funny holiday photos from Unsplash (free to use under the Unsplash License).
export type HolidayImage = {
  id: string;
  url: string;
  alt: string;
  credit: string;
  creditUrl: string;
  sourceUrl: string;
};

const u = (photo: string) => `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=1200&q=80`;

export const IMAGES: HolidayImage[] = [
  {
    id: "bunny-dog",
    url: u("photo-1607923432780-7a9c30adcb72"),
    alt: "Dog wearing a red and black bunny costume",
    credit: "Karsten Winegeart",
    creditUrl: "https://unsplash.com/@_karsten",
    sourceUrl: "https://unsplash.com/photos/nCk-Pb0Lll8",
  },
  {
    id: "standing-dog",
    url: u("photo-1703136678192-53fda2c5c602"),
    alt: "Dog in a costume standing on its hind legs",
    credit: "Karsten Winegeart",
    creditUrl: "https://unsplash.com/@_karsten",
    sourceUrl: "https://unsplash.com/photos/kxmrh4QMs70",
  },
  {
    id: "santa-pug",
    url: u("photo-1583513702439-2e611c58e93d"),
    alt: "Pug wearing a Santa hat",
    credit: "Karsten Winegeart",
    creditUrl: "https://unsplash.com/@_karsten",
    sourceUrl: "https://unsplash.com/photos/7UduWMpT618",
  },
  {
    id: "elf-on-shelf",
    url: u("photo-1511881721716-686204776e2b"),
    alt: "Two Elf on the Shelf figurines",
    credit: "erin mckenna",
    creditUrl: "https://unsplash.com/@epw615",
    sourceUrl: "https://unsplash.com/photos/kFbSKhukfIQ",
  },
  {
    id: "snowman-costume",
    url: u("photo-1576565754590-e5b67a704cfd"),
    alt: "Person wearing a snowman costume",
    credit: "Tim Mossholder",
    creditUrl: "https://unsplash.com/@timmossholder",
    sourceUrl: "https://unsplash.com/photos/VNTDtITkuB8",
  },
  {
    id: "elf-hug",
    url: u("photo-1765073833369-550810396c2f"),
    alt: "Elf doll hugging a wooden post",
    credit: "Yuky Y",
    creditUrl: "https://unsplash.com/@yuky0326",
    sourceUrl: "https://unsplash.com/photos/5aitZ7GvUrE",
  },
  {
    id: "cat-vs-mouse",
    url: u("photo-1766040844576-afbef92c03fe"),
    alt: "Ginger cat playing with a toy mouse near a Christmas tree",
    credit: "Luan Fonseca",
    creditUrl: "https://unsplash.com/@luanfonsecavisuals",
    sourceUrl: "https://unsplash.com/photos/eVH4KLgr89M",
  },
  {
    id: "santa-dog",
    url: u("photo-1608096299230-81c7b43d5dfc"),
    alt: "White and brown dog wearing a Santa hat",
    credit: "Karsten Winegeart",
    creditUrl: "https://unsplash.com/@_karsten",
    sourceUrl: "https://unsplash.com/photos/Fqr9Bq7Inz0",
  },
  {
    id: "car-tree",
    url: u("photo-1765111920677-b37901661563"),
    alt: "Red car with a Christmas tree strapped to it",
    credit: "Dmitry Kropachev",
    creditUrl: "https://unsplash.com/@kropachev",
    sourceUrl: "https://unsplash.com/photos/bR9FEYpIvjU",
  },
  {
    id: "lego-santa",
    url: u("photo-1542222378-eee3a7696dc9"),
    alt: "Santa Claus minifigure",
    credit: "Esteban López",
    creditUrl: "https://unsplash.com/@exxteban",
    sourceUrl: "https://unsplash.com/photos/ByaqWzGJKhg",
  },
];

export function findImage(id: string): HolidayImage | undefined {
  return IMAGES.find((i) => i.id === id);
}
