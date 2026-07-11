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
      "Classic 2–4 player Ludo. Capture rivals, stack blocks, ride safe stars — finish all four.",
    thumbnail: "/games/ludo/thumbnail.svg",
    players: "2–4 players",
    status: "live",
    accentColor: "#E85D75",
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
    slug: "pong",
    title: "Arena Pong",
    tagline: "Rally until the void wins.",
    description: "Real-time multiplayer pong with the same room system. Coming soon.",
    thumbnail: "/games/placeholders/pong.svg",
    players: "2 players",
    status: "coming-soon",
    accentColor: "#F2A65A",
  },
];

export function getGame(slug: string): GameEntry | undefined {
  return games.find((g) => g.slug === slug);
}
