/** The clickable shortcuts under the command field. */
import type { ActionType } from "@/types/body";

export interface Preset {
  id: string;
  emoji: string;
  label: string;
  /** Written exactly as a user would type it, so the field stays teachable. */
  instruction: string;
  action: ActionType;
}

export const PRESETS: Preset[] = [
  { id: "fever", emoji: "🔥", label: "Fièvre", action: "FEVER", instruction: "Donne-lui 39,5 °C de fièvre pendant 6 heures" },
  { id: "run", emoji: "🏃", label: "Course", action: "EXERCISE", instruction: "Fais-le courir pendant 30 minutes" },
  { id: "dehydration", emoji: "💧", label: "Déshydratation", action: "DEHYDRATION", instruction: "Il n'a pas bu depuis 12 heures" },
  { id: "sugar", emoji: "🍬", label: "Excès de sucre", action: "SUGAR_INTAKE", instruction: "Fais-lui manger 90 g de sucre" },
  { id: "fatigue", emoji: "😴", label: "Fatigue", action: "FATIGUE", instruction: "Il est très fatigué depuis 3 heures" },
  { id: "pushups", emoji: "💪", label: "Exercice", action: "EXERCISE", instruction: "Fais-lui faire 50 pompes" },
  { id: "water", emoji: "🥤", label: "Hydratation", action: "HYDRATION", instruction: "Fais-le boire 2 litres d'eau" },
  { id: "sleep", emoji: "🌙", label: "Sommeil", action: "SLEEP", instruction: "Fais-le dormir 8 heures" },
];
