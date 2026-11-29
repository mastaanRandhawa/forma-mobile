/** Types for /coaching: the survey answers and the plan built from them. */
import type { Workout } from "./types";

export type HealthFlag = "heart_or_bp" | "chest_pain" | "dizziness" | "chronic_condition" | "supervised_only" | "pregnant";
export type Allergy = "dairy" | "egg" | "nuts" | "gluten" | "soy" | "fish" | "shellfish";

export interface CoachingAnswers {
  healthFlags: HealthFlag[];
  trainingAge?: "none" | "under_6m" | "6_to_24m" | "over_2y";
  dailyActivity: "seated" | "mixed" | "on_feet" | "physical_job";
  sleep?: "under_6" | "6_to_7" | "7_to_8" | "over_8";
  stress?: "low" | "moderate" | "high";
  cardio: "walk" | "run" | "cycle" | "row" | "none";
  hasPullUpBar: boolean;
  preferredDays: number[];
  diet: "omnivore" | "vegetarian" | "vegan" | "pescatarian";
  allergies: Allergy[];
  mealsPerDay: number;
  eatingConcern: boolean;
  obstacle?: "time" | "motivation" | "knowledge" | "pain" | "consistency";
  motivation?: string;
  foodNotes?: string;
  dislikes?: string;
  shareWithCoach: boolean;
}

export interface Recommendation {
  title: string;
  body: string;
  evidence?: string;
}

export interface PlanDay {
  weekday: number;
  done: boolean;
  workout: Workout;
  recommendations: Recommendation[];
}

export interface CoachingPlan {
  program: { id: string; name: string; createdAt: string; weeks: number; days: PlanDay[]; outdated: boolean } | null;
  gentle: boolean;
  cardio: { activity: string; sessions: number; minutes: number; weekdays: number[] };
  recommendations: Recommendation[];
  nutrition: {
    targets: { calories: number; proteinGrams: number; carbGrams: number; fatGrams: number; fiberGrams: number } | null;
    withheld: string | null;
    recommendations: Recommendation[];
  };
  evidence: Record<string, { title: string; source: string; url: string; used: string; note?: string }>;
}
