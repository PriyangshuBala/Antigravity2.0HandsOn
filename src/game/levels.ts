export interface Level {
  id: number;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Expert';
  theme: 'overworld' | 'underground' | 'castle' | 'sky';
  bgColor: string;
  grid: string[];
}

// Legend for grid characters:
// ' ' = Air
// 'g' = Ground block (green grass top, brown dirt)
// 'd' = Solid brick (indestructible stone)
// 'b' = Breakable brick block
// '?' = Coin Mystery Block
// 'm' = Mushroom Mystery Block
// 'f' = Fire Flower Mystery Block
// 'c' = Floating Coin
// '[' = Pipe Top Left
// ']' = Pipe Top Right
// '|' = Pipe Body Left
// '\' = Pipe Body Right (using '\\' in string)
// 'x' = Spike (hurts player)
// 'l' = Lava (instant death)
// 'H' = Flagpole
// 'F' = Flag
// 'C' = Castle wall block
// 'D' = Castle Door (exit)
// 'E' = Goomba spawn (replaced with air and adds Goomba)
// 'K' = Koopa spawn (replaced with air and adds Koopa)

export const LEVELS: Level[] = [
  // LEVEL 1: Sunny Fields (Easy)
  {
    id: 1,
    title: "Sunny Fields",
    difficulty: "Easy",
    theme: "overworld",
    bgColor: "#a5f3fc", // Bright sky blue
    grid: [
      "                                                                                                    ",
      "                                                                                                    ",
      "                                                                                                    ",
      "                                                                                                    ",
      "                                                                                                    ",
      "                   ??                                                                               ",
      "                                                                                                    ",
      "             b?bmb?b                                                                                ",
      "                                                []                                                  ",
      "                                                ||             b?b      H                           ",
      "          E                 E            E      ||                    F F                           ",
      "      d   b   b   d                     bbbb    ||                     H     C C C                  ",
      "     dd           dd                                                   H     C D C                  ",
      "gggggggggggggggggggggg   ggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggg",
      "gggggggggggggggggggggg   ggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggg"
    ]
  },
  // LEVEL 2: Underground Cavern (Easy)
  {
    id: 2,
    title: "Underground Cavern",
    difficulty: "Easy",
    theme: "underground",
    bgColor: "#1e1b4b", // Dark indigo
    grid: [
      "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
      "                                                                                                    ",
      "                                                                                                    ",
      "                                                    c c c                                           ",
      "             ccccccc                              bbbbbbbbb                                         ",
      "            bbbbbbbbb                                                                               ",
      "                                     d d                                                            ",
      "        b?b             ?           dd dd                                                           ",
      "                       bb          ddd ddd                                    H                     ",
      "     []               bbb         dddd dddd            []                    F F                    ",
      "     ||              bbbb         dddd dddd  E         ||                     H     C C C           ",
      "     ||    K        bbbbb    E    dddd dddddbbbb       ||                     H     C D C           ",
      "     ||   dd       bbbbbb   dd    dddd ddddddddd       ||    K                H     C C C           ",
      "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
      "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd"
    ]
  },
  // LEVEL 3: Pipe Heights (Easy)
  {
    id: 3,
    title: "Pipe Heights",
    difficulty: "Easy",
    theme: "overworld",
    bgColor: "#bae6fd",
    grid: [
      "                                                                                                    ",
      "                                                                                                    ",
      "                                              c c c                                                 ",
      "                                             bbbbbbb                                                ",
      "                                                                                                    ",
      "                                 []                                                                 ",
      "                     []          ||                                                                 ",
      "          []         ||          ||          b?m?b                                                  ",
      "          ||         ||          ||                                                                 ",
      "          ||   E     ||          ||                        []                 H                     ",
      "          ||  bbbb   ||          ||    K                   ||                F F                    ",
      "          ||         ||     E    ||   dd                   ||                 H     C C C           ",
      "          ||         ||    dd    ||  ddd                   ||    E            H     C D C           ",
      "gggggggggggggggggggggggggggggggggggggggggggggggggggg   ggggggggggggggggggggggggggggggggggggggggggggg",
      "gggggggggggggggggggggggggggggggggggggggggggggggggggg   ggggggggggggggggggggggggggggggggggggggggggggg"
    ]
  },
  // LEVEL 4: The Great Abyss (Medium)
  {
    id: 4,
    title: "The Great Abyss",
    difficulty: "Medium",
    theme: "overworld",
    bgColor: "#bae6fd",
    grid: [
      "                                                                                                    ",
      "                                                                                                    ",
      "                                                                                                    ",
      "                                                                                                    ",
      "                  c c                                     c c                                       ",
      "                 bbbbb                                   bbbbb                                      ",
      "                                      ?f?                                                           ",
      "             d                     bbbbbbbbb                  b?b                                   ",
      "            dd                                                                                      ",
      "           ddd           []                                            []             H             ",
      "          dddd           ||                                            ||            F F            ",
      "         ddddd     E     ||       K                       K            ||             H    C C C    ",
      "        dddddd    dd     ||      dd                      dd            ||    E        H    C D C    ",
      "ggggggggggggggggggggg   ggggggggggggg   ggggggggg    ggggggggg     ggggggggggggggggggggggggggggggggg",
      "ggggggggggggggggggggg   ggggggggggggg   ggggggggg    ggggggggg     ggggggggggggggggggggggggggggggggg"
    ]
  },
  // LEVEL 5: Goomba Brigade (Medium)
  {
    id: 5,
    title: "Goomba Brigade",
    difficulty: "Medium",
    theme: "overworld",
    bgColor: "#e0f2fe",
    grid: [
      "                                                                                                    ",
      "                                                                                                    ",
      "                                                                                                    ",
      "                                                                                                    ",
      "                                                                                                    ",
      "            bb?bb            bbbbb             bbbbb             bbbbb                              ",
      "                                                                                                    ",
      "                                                                                                    ",
      "                                                                                                    ",
      "                                                                                      H             ",
      "          E   E   E        E   E   E         E   E   E         E   E   E             F F            ",
      "       bbbbbbbbbbbbb    bbbbbbbbbbbbb     bbbbbbbbbbbbb     bbbbbbbbbbbbb             H    C C C    ",
      "      ddddddddddddddd  ddddddddddddddd   ddddddddddddddd   ddddddddddddddd            H    C D C    ",
      "gggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggg",
      "gggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggg"
    ]
  },
  // LEVEL 6: Skyward Path (Medium)
  {
    id: 6,
    title: "Skyward Path",
    difficulty: "Medium",
    theme: "sky",
    bgColor: "#0c4a6e", // Deep sky blue/dark night sky
    grid: [
      "                                                                                                    ",
      "                                                                                                    ",
      "                     bb?bb                     bbbbb                                                ",
      "                                                                                                    ",
      "                                   bb?bb                                                            ",
      "                                                                    bb?bb                           ",
      "             bbbbb                                                                                  ",
      "                                             ccccccccccc                                            ",
      "                                            bbbbbbbbbbbbb                                           ",
      "                                                                                      H             ",
      "         K          []             K                                    []           F F            ",
      "       bbbbb        ||           bbbbb                                  ||            H    C C C    ",
      "      ddddddd       ||          ddddddd                                 ||   K        H    C D C    ",
      "gggggg       ggggggggggggggggggg       gggggggggggggggggggggggggg     gggggggggggggggggggggggggggggg",
      "gggggg       ggggggggggggggggggg       gggggggggggggggggggggggggg     gggggggggggggggggggggggggggggg"
    ]
  },
  // LEVEL 7: Spike Dungeon (Medium)
  {
    id: 7,
    title: "Spike Dungeon",
    difficulty: "Medium",
    theme: "underground",
    bgColor: "#111827", // Almost black
    grid: [
      "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
      "d                                                                                                  d",
      "d                                                                                                  d",
      "d        xxxxxxxxx                                     xxxxxxxxx                                   d",
      "d        ddddddddd                                     ddddddddd                                   d",
      "d                                 ccc                                                              d",
      "d                                bbbbb                                                             d",
      "d                                                                                                  d",
      "d             b?f?b                                                 b?b                            d",
      "d                                        dd     dd                                    H            d",
      "d      []                      E        ddd     ddd                  []              F F           d",
      "d      ||    K                dd       dddd     dddd                 ||               H    C C C   d",
      "d      ||   dd               ddd       ddddxxxxxdddd    E            ||   K           H    C D C   d",
      "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
      "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd"
    ]
  },
  // LEVEL 8: Lava Keep (Hard)
  {
    id: 8,
    title: "Lava Keep",
    difficulty: "Hard",
    theme: "castle",
    bgColor: "#450a0a", // Deep red/brown
    grid: [
      "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
      "d                                                                                                  d",
      "d                                                                                                  d",
      "d                                                                                                  d",
      "d            cccccc                                       cccccc                                   d",
      "d            dddddd                                       dddddd                                   d",
      "d                                                                                                  d",
      "d        dd                                           dd                                           d",
      "d       ddd          b?m?b                           ddd          b?b                              d",
      "d      dddd                                         dddd                               H           d",
      "d     ddddd                                        ddddd                              F F          d",
      "d    dddddd     K                 K               dddddd                 K             H   C C C   d",
      "d   ddddddd    dd                dd              ddddddd                dd             H   C D C   d",
      "ddddd lllllll ddddddd llllllllll ddddddd llllllll ddddddd lllllllllllll dddddddddddddddddddddddddddd",
      "ddddd lllllll ddddddd llllllllll ddddddd llllllll ddddddd lllllllllllll dddddddddddddddddddddddddddd"
    ]
  },
  // LEVEL 9: Cloud Hopper (Hard)
  {
    id: 9,
    title: "Cloud Hopper",
    difficulty: "Hard",
    theme: "sky",
    bgColor: "#0f172a", // Sky night
    grid: [
      "                                                                                                    ",
      "                                                                                                    ",
      "                     bb?bb                     bbbbb                                                ",
      "                                                                                                    ",
      "                                   bb?bb                                                            ",
      "                                                                    bb?bb                           ",
      "             bbbbb                                                                                  ",
      "                                             ccccccccccc                                            ",
      "                                            bbbbbbbbbbbbb                                           ",
      "                                                                                      H             ",
      "                    []                                                  []           F F            ",
      "       bbbbb        ||           bbbbb                                  ||            H    C C C    ",
      "      ddddddd       ||          ddddddd                                 ||            H    C D C    ",
      "gggggg       ggggggg  gggggggggg       gggggggggg       gggggggggg      dddddddddddddddddddddddddddd",
      "gggggg       ggggggg  gggggggggg       gggggggggg       gggggggggg      dddddddddddddddddddddddddddd"
    ]
  },
  // LEVEL 10: Twin Pipe Maze (Hard)
  {
    id: 10,
    title: "Twin Pipe Maze",
    difficulty: "Hard",
    theme: "underground",
    bgColor: "#0f172a",
    grid: [
      "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
      "d                                                                                                  d",
      "d                                                                                                  d",
      "d                                                                                                  d",
      "d         bbbbbbbbbbbbbbbb                  bbbbbbbbbbbbbbbb                                       d",
      "d                                                                                                  d",
      "d                     []                                        []                                 d",
      "d                     ||                                        ||                                 d",
      "d                     ||         b?m?b                          ||                                 d",
      "d         []          ||                                        ||          []        H            d",
      "d         ||          ||    E                         E         ||          ||       F F           d",
      "d         ||          ||   dd                        dd         ||          ||        H    C C C   d",
      "d         ||    K     ||  ddd                        ddd        ||    K     ||        H    C D C   d",
      "dddddddddddddddddddddddddddddddddddddd    dddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
      "dddddddddddddddddddddddddddddddddddddd    dddddddddddddddddddddddddddddddddddddddddddddddddddddddddd"
    ]
  },
  // LEVEL 11: Spiky Fortress (Hard)
  {
    id: 11,
    title: "Spiky Fortress",
    difficulty: "Hard",
    theme: "castle",
    bgColor: "#2d0606",
    grid: [
      "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
      "d                                                                                                  d",
      "d        xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx                  d",
      "d        dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd                  d",
      "d                                                                                                  d",
      "d                                                                                                  d",
      "d              bb?f?bb                  bb?m?bb                  bb?b                              d",
      "d                                                                                                  d",
      "d                                                                                     H            d",
      "d       E                              E                        E                    F F           d",
      "d     ddddd                          ddddd                    ddddd                   H    C C C   d",
      "d    ddddddd     K                  ddddddd     K            ddddddd     K            H    C D C   d",
      "d   ddddddddd   dd                 ddddddddd   dd           ddddddddd   dd            H    C C C   d",
      "ddddddddddddddxxxxxddddddddddddddddddddddddddxxxxxddddddddddddddddddddddxxxxxddddddddddddddddddddddd",
      "ddddddddddddddxxxxxddddddddddddddddddddddddddxxxxxddddddddddddddddddddddxxxxxddddddddddddddddddddddd"
    ]
  },
  // LEVEL 12: Koopa Castle (Hard)
  {
    id: 12,
    title: "Koopa Castle",
    difficulty: "Hard",
    theme: "castle",
    bgColor: "#3b0712",
    grid: [
      "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
      "d                                                                                                  d",
      "d                                                                                                  d",
      "d                                                                                                  d",
      "d        bbbbbbbb                 bbbbbbbb                 bbbbbbbb                                d",
      "d                                                                                                  d",
      "d                                                                                                  d",
      "d                                                                                                  d",
      "d                   bbbbbbbbb                bbbbbbbbb                                             d",
      "d                                                                                     H            d",
      "d         K    K                         K    K                        K    K        F F           d",
      "d       dddddddddd                     dddddddddd                    dddddddddd       H    C C C   d",
      "d      dddddddddddd      E            dddddddddddd      E           dddddddddddd      H    C D C   d",
      "dddddddddddddddddddd   ddddd   dddddddddddddddddddd   ddddd   dddddddddddddddddddddddddddddddddddddd",
      "dddddddddddddddddddd   ddddd   dddddddddddddddddddd   ddddd   dddddddddddddddddddddddddddddddddddddd"
    ]
  },
  // LEVEL 13: Abyss Castle (Expert)
  {
    id: 13,
    title: "Abyss Castle",
    difficulty: "Expert",
    theme: "castle",
    bgColor: "#450a0a",
    grid: [
      "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
      "d                                                                                                  d",
      "d                                                                                                  d",
      "d                                                                                                  d",
      "d          ccccc                                      ccccc                                        d",
      "d          ddddd                                      ddddd                                        d",
      "d                                                                                                  d",
      "d                                                                                                  d",
      "d                                                                                                  d",
      "d                     bb?m?b                                     bb?b                 H            d",
      "d                                                                                    F F           d",
      "d       K                                  K                                          H    C C C   d",
      "d      dddd                               dddd                                        H    C D C   d",
      "dddddd lllll ddddddd llllllllll ddddddddd lllll ddddddd llllllllll ddddddddddddddddddddddddddddddddd",
      "dddddd lllll ddddddd llllllllll ddddddddd lllll ddddddd llllllllll ddddddddddddddddddddddddddddddddd"
    ]
  },
  // LEVEL 14: The Gauntlet (Expert)
  {
    id: 14,
    title: "The Gauntlet",
    difficulty: "Expert",
    theme: "castle",
    bgColor: "#180000",
    grid: [
      "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
      "d                                                                                                  d",
      "d        xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx                  d",
      "d        dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd                  d",
      "d                                                                                                  d",
      "d                                                                                                  d",
      "d               []                                         []                                      d",
      "d               ||                                         ||                                      d",
      "d               ||            bb?f?bb                      ||            bb?b                      d",
      "d        []     ||                                  []     ||                               H      d",
      "d        ||     ||    E                             ||     ||    E                         F F     d",
      "d        ||     ||   dddd                           ||     ||   dddd                        H  C C C",
      "d        ||  K  ||  dddddd      K                   ||  K  ||  dddddd      K                H  C D C",
      "dddddddddddd llldddddddddddd   ddddd   ddddddddddddddd llldddddddddddd   ddddd   ddddddddddddddddddd",
      "dddddddddddd llldddddddddddd   ddddd   ddddddddddddddd llldddddddddddd   ddddd   ddddddddddddddddddd"
    ]
  },
  // LEVEL 15: Bowser's Final Castle (Expert)
  {
    id: 15,
    title: "Bowser's Final Castle",
    difficulty: "Expert",
    theme: "castle",
    bgColor: "#0f0000",
    grid: [
      "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
      "d                                                                                                  d",
      "d        xxxxxxxxxxxxxxxxxx                        xxxxxxxxxxxxxxxxxx                              d",
      "d        dddddddddddddddddd                        dddddddddddddddddd                              d",
      "d                                                                                                  d",
      "d                                                                                                  d",
      "d                                     cccccc                                                       d",
      "d                                     dddddd                                                       d",
      "d                                                                                                  d",
      "d                  b?m?b                                      b?f?b                   H            d",
      "d                                                                                    F F           d",
      "d        K    K                                  K    K                               H    C C C   d",
      "d       dddddddd                                dddddddd                              H    C D C   d",
      "ddddddd llllllll ddddddd llllllllllllll ddddddd llllllll ddddddd lllllllllllll ddddddddddddddddddddd",
      "ddddddd llllllll ddddddd llllllllllllll ddddddd llllllll ddddddd lllllllllllll ddddddddddddddddddddd"
    ]
  }
];
