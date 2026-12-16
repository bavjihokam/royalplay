import {
  Trophy,
  Flame,
  CircleDot,
  Target,
  Activity,
  Swords,
  Gamepad2,
  Zap,
} from "lucide-react";

export function SportIcon({ slug, className = "w-4 h-4" }) {
  switch (slug) {
    case "cricket":
      return <Flame className={className} />;
    case "football":
      return <CircleDot className={className} />;
    case "tennis":
      return <Target className={className} />;
    case "basketball":
      return <Activity className={className} />;
    case "volleyball":
      return <Zap className={className} />;
    case "hockey":
      return <Swords className={className} />;
    case "badminton":
      return <Trophy className={className} />;
    case "esports":
      return <Gamepad2 className={className} />;
    default:
      return <Trophy className={className} />;
  }
}

export function sportAccentColor(slug) {
  switch (slug) {
    case "cricket":
      return "text-rp-green bg-rp-green/15 border-rp-green/30";
    case "football":
      return "text-rp-blue bg-rp-blue/15 border-rp-blue/30";
    case "tennis":
      return "text-amber-400 bg-amber-400/15 border-amber-400/30";
    case "basketball":
      return "text-orange-400 bg-orange-400/15 border-orange-400/30";
    case "volleyball":
      return "text-cyan-400 bg-cyan-400/15 border-cyan-400/30";
    case "hockey":
      return "text-indigo-400 bg-indigo-400/15 border-indigo-400/30";
    case "badminton":
      return "text-pink-400 bg-pink-400/15 border-pink-400/30";
    case "esports":
      return "text-purple-400 bg-purple-400/15 border-purple-400/30";
    default:
      return "text-rp-green bg-rp-green/15 border-rp-green/30";
  }
}
