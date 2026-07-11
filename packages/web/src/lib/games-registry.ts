/** Single source of truth for hub cards. Add a game = add one entry. */

export type GameStatus = "live" | "coming-soon";

export type GameEntry = {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  thumbnail: string;
  players: string;
  status: GameStatus;
  accentColor: string;
};

export const games: GameEntry[] = [
  {
    slug: "snake",
    title: "Snake Arena",
    tagline: "The floor is closing in.",
    description:
      "Up to 4-player battle-royale snake. Arena shrinks over time — last snake alive wins.",
    thumbnail: "/games/snake/thumbnail.svg",
    players: "1–4 players",
    status: "live",
    accentColor: "#5FD9C6",
  },
  {
    slug: "ludo",
    title: "Ludo Arena",
    tagline: "Roll six. Race home.",
    description:
      "Classic Ludo online with friends, or offline vs 1–3 computers. Capture, block, race home.",
    thumbnail: "/games/ludo/thumbnail.svg",
    players: "1–4 players",
    status: "live",
    accentColor: "#E85D75",
  },
  {
    slug: "tic-tac-toe",
    title: "Grid Tac Toe",
    tagline: "Three in a line. Zero mercy.",
    description:
      "Classic tic-tac-toe — play vs computer offline, or 1v1 online with room codes.",
    thumbnail: "/games/tic-tac-toe/thumbnail.svg",
    players: "1–2 players",
    status: "live",
    accentColor: "#5FD9C6",
  },
  {
    slug: "pong",
    title: "Arena Pong",
    tagline: "Rally until the void wins.",
    description:
      "Real-time pong — play vs computer offline, or 2-player online with room codes. First to 7.",
    thumbnail: "/games/pong/thumbnail.svg",
    players: "1–2 players",
    status: "live",
    accentColor: "#F2A65A",
  },
  {
    slug: "wave-dash",
    title: "Wave Dash",
    tagline: "Hold to rise. Release to fall.",
    description:
      "Geometry wave mode — auto-forward, 45° hold/release flight through neon spikes and blocks. Ten levels, offline.",
    thumbnail: "/games/wave-dash/thumbnail.svg",
    players: "1 player",
    status: "live",
    accentColor: "#5FD9C6",
  },
  {
    slug: "connect-four",
    title: "Connect Four",
    tagline: "Drop. Block. Connect.",
    description: "Classic 2-player grid battles with room codes. Coming soon.",
    thumbnail: "/games/placeholders/connect-four.svg",
    players: "2 players",
    status: "coming-soon",
    accentColor: "#8E7DE3",
  },
  {
    slug: "checkers",
    title: "Checkers Duel",
    tagline: "Jump. Crown. Conquer.",
    description:
      "Classic multiplayer checkers with forced jumps and king races. Coming soon.",
    thumbnail: "/games/placeholders/checkers.svg",
    players: "2 players",
    status: "coming-soon",
    accentColor: "#F2A65A",
  },
  {
    slug: "air-hockey",
    title: "Air Hockey",
    tagline: "Slap shots. Fast pads.",
    description:
      "Real-time air hockey table — first to the score limit wins. Coming soon.",
    thumbnail: "/games/placeholders/air-hockey.svg",
    players: "2 players",
    status: "coming-soon",
    accentColor: "#4EC6F0",
  },
  {
    slug: "memory",
    title: "Memory Flip",
    tagline: "Match pairs. Break minds.",
    description:
      "Turn-based memory match — vs computer, pass-and-play, or 2-player online with room codes.",
    thumbnail: "/games/memory/thumbnail.svg",
    players: "1–2 players",
    status: "live",
    accentColor: "#8E7DE3",
  },
  {
    slug: "tank-duel",
    title: "Tank Duel",
    tagline: "Tread lightly. Fire often.",
    description:
      "Top-down tank skirmish with destructible cover — vs computer offline, or 2-player online with room codes.",
    thumbnail: "/games/tank-duel/thumbnail.svg",
    players: "1–2 players",
    status: "live",
    accentColor: "#7CB342",
  },
];
