/**
 * Offline instruction parser — the DEMO brain.
 *
 * Runs entirely in the browser so the whole app can be tried with no backend
 * and no API key. When the backend is reachable it takes over; this stays as
 * the fallback, so a network failure degrades the feature instead of the app.
 */
import type { ActionType, ParsedCommand } from "@/types/body";
import { sanitizeCommand } from "./validation";

export const ACTION_LABELS: Record<ActionType, string> = {
  FEVER: "Fièvre",
  EXERCISE: "Exercice",
  DEHYDRATION: "Déshydratation",
  HYDRATION: "Hydratation",
  SUGAR_INTAKE: "Apport de sucre",
  REST: "Repos",
  SLEEP: "Sommeil",
  FATIGUE: "Fatigue",
  COLD_EXPOSURE: "Exposition au froid",
  RESET: "Réinitialisation",
  UNKNOWN: "Instruction non reconnue",
};

export const ACTION_EXPLANATIONS: Record<ActionType, string> = {
  FEVER:
    "Le point de consigne thermique monte : le cœur et la respiration accélèrent, la transpiration augmente et l'hydratation baisse.",
  EXERCISE:
    "L'effort augmente la demande en oxygène : pouls, respiration et température montent, glycémie et énergie descendent.",
  DEHYDRATION:
    "Sans apport d'eau, le volume hydrique baisse progressivement et le cœur compense en accélérant.",
  HYDRATION: "L'apport hydrique fait remonter l'hydratation et allège la charge cardiaque.",
  SUGAR_INTAKE:
    "La glycémie monte rapidement puis revient vers sa valeur de repos, avec un léger contrecoup sur la fatigue.",
  REST: "Au repos, pouls et respiration redescendent et la fatigue se dissipe lentement.",
  SLEEP:
    "Le sommeil ralentit le métabolisme : température, pouls et respiration descendent, l'énergie remonte.",
  FATIGUE: "La fatigue accumulée pèse sur l'énergie disponible et fait légèrement monter le pouls.",
  COLD_EXPOSURE:
    "L'exposition au froid tire la température vers le bas ; l'organisme compense en accélérant le pouls.",
  RESET: "Retour à l'état de repos de référence.",
  UNKNOWN: "Instruction non comprise. Essayez par exemple « 39,5 °C de fièvre pendant 6 heures ».",
};

/** Order matters: negated forms are tested before the positive ones. */
const KEYWORDS: [ActionType, string[]][] = [
  ["RESET", ["reset", "reinitialis", "a zero", "remet tout", "remets tout"]],
  ["FEVER", ["fievre", "fever", "febrile", "hyperthermie"]],
  ["DEHYDRATION", ["deshydrat", "dehydrat", "pas bu", "rien bu", "sans boire", "sans eau", "soif", "thirst"]],
  ["HYDRATION", ["boire", "boit", "bu", "hydrat", "drink", "water", "eau", "verre", "gorgee"]],
  ["SUGAR_INTAKE", ["sucre", "sugar", "glucose", "soda", "bonbon", "dessert", "glucide"]],
  ["SLEEP", ["dormir", "dort", "sommeil", "sleep", "nuit", "sieste", "nap"]],
  ["REST", ["repos", "repose", "rest", "recupere", "calme"]],
  ["FATIGUE", ["fatigue", "epuise", "tired", "exhaust", "creve"]],
  ["COLD_EXPOSURE", ["froid", "cold", "gel", "neige", "glace"]],
  [
    "EXERCISE",
    [
      "cour", "run", "jog", "sprint", "pompe", "push-up", "pushup", "squat", "exercice",
      "exercise", "sport", "muscul", "velo", "bike", "nage", "swim", "marche", "walk",
      "entrain", "workout", "abdo", "traction",
    ],
  ],
];

const fold = (text: string): string =>
  text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const numberFrom = (match: RegExpMatchArray | null): number | null =>
  match ? Number.parseFloat(match[1].replace(",", ".")) : null;

function durationHours(text: string, fallback: number): number {
  const hours = numberFrom(text.match(/(\d+(?:[.,]\d+)?)\s*(?:h\b|heure|hour)/));
  if (hours !== null) return hours;
  const minutes = numberFrom(text.match(/(\d+(?:[.,]\d+)?)\s*(?:min|minute)/));
  if (minutes !== null) return minutes / 60;
  const days = numberFrom(text.match(/(\d+(?:[.,]\d+)?)\s*(?:j\b|jour|day)/));
  if (days !== null) return days * 24;
  return fallback;
}

function detect(text: string): ActionType {
  for (const [action, needles] of KEYWORDS) {
    // \b keeps "eau" out of "beaucoup" and "bu" out of "but"
    if (needles.some((needle) => new RegExp(`\\b${needle}`).test(text))) return action;
  }
  const bare = numberFrom(text.match(/(-?\d+(?:[.,]\d+)?)\s*(?:°|deg|c\b)/));
  if (bare !== null) return bare >= 37.5 ? "FEVER" : "COLD_EXPOSURE";
  return "UNKNOWN";
}

export function parseInstruction(instruction: string): ParsedCommand {
  const text = fold(instruction);
  const type = detect(text);
  const numbers = (text.match(/-?\d+(?:[.,]\d+)?/g) ?? []).map((n) =>
    Number.parseFloat(n.replace(",", ".")),
  );
  const parameters: Record<string, number> = {};
  let duration = 1;

  switch (type) {
    case "FEVER": {
      const degrees = numbers.find((n) => n >= 35 && n <= 45);
      parameters.temperature = degrees ?? 39;
      duration = durationHours(text, 6);
      break;
    }
    case "EXERCISE": {
      const reps = text.match(/(\d+)\s*(?:pompe|push|squat|abdo|traction|rep)/);
      const timed = /(\d+(?:[.,]\d+)?)\s*(?:min|minute|h\b|heure)/.test(text);
      duration = durationHours(text, 0.5);
      let intensity = 0.6;
      if (reps && !timed) {
        parameters.repetitions = Number.parseFloat(reps[1]);
        duration = Math.max(0.05, (parameters.repetitions * 2.5) / 3600); // ~2.5 s per rep
        intensity = 0.75;
      } else if (/\b(marche|walk|leger|tranquille|doux)/.test(text)) {
        intensity = 0.25;
      } else if (/\b(cour|run|jog)/.test(text)) {
        intensity = 0.7;
      }
      if (/\b(sprint|hiit|intense|a fond)/.test(text)) intensity = 0.95;
      parameters.intensity = intensity;
      parameters.durationMinutes = duration * 60;
      break;
    }
    case "DEHYDRATION": {
      duration = durationHours(text, 12);
      parameters.hoursWithoutWater = duration;
      break;
    }
    case "HYDRATION": {
      const litres = numberFrom(text.match(/(\d+(?:[.,]\d+)?)\s*(?:l\b|litre|liter)/));
      const centilitres = numberFrom(text.match(/(\d+(?:[.,]\d+)?)\s*cl/));
      const millilitres = numberFrom(text.match(/(\d+(?:[.,]\d+)?)\s*ml/));
      parameters.volumeMl =
        litres !== null
          ? litres * 1000
          : centilitres !== null
            ? centilitres * 10
            : (millilitres ?? 500);
      duration = durationHours(text, 0.5);
      break;
    }
    case "SUGAR_INTAKE": {
      const grams = numbers.find((n) => n >= 1 && n <= 300);
      parameters.grams = grams ?? 80;
      duration = durationHours(text, 2);
      break;
    }
    case "FATIGUE": {
      let level = 70;
      if (/\b(tres|extreme|epuise|completement|very)/.test(text)) level = 90;
      else if (/\b(un peu|leger|slightly)/.test(text)) level = 40;
      parameters.level = level;
      duration = durationHours(text, 1);
      break;
    }
    case "REST":
      duration = durationHours(text, 1);
      break;
    case "SLEEP":
      duration = durationHours(text, 8);
      break;
    case "COLD_EXPOSURE": {
      const ambient = numbers.find((n) => n >= -20 && n <= 15);
      parameters.ambientTemperature = ambient ?? 5;
      duration = durationHours(text, 1);
      break;
    }
    default:
      break;
  }

  return sanitizeCommand({
    type,
    parameters,
    durationHours: duration,
    label: ACTION_LABELS[type],
    explanation: ACTION_EXPLANATIONS[type],
  });
}
