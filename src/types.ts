export const TARGETS = [
  "eyes",
  "ears",
  "nose",
  "mouth",
  "cheeks",
  "head",
  "shoulders",
  "knees",
  "feet",
  "hands_up",
  "one_hand_up",
  "arms_wide",
  "clap",
  "self_hug",
  "hands_to_chest",
  "wave"
] as const;

export type Target = (typeof TARGETS)[number];
export type Category = "body" | "movement";

export type Activity = {
  id: string;
  category: Category;
  target: Target;
  emoji: string;
  title: string;
  childPrompt: string;
  parentPrompt: string;
  offlineFollowUp: string;
  framing: "face" | "full";
};

export type CameraStatus = "off" | "starting" | "loading" | "ready" | "preview" | "error";
