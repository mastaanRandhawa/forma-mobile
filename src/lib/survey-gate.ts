/** When to send someone to the survey. */
import type { User } from "@/api/types";

// "Do this later" lasts until the app is restarted
let skipped = false;
export const skipSurvey = () => {
  skipped = true;
};

export const needsSurvey = (user: User | null) =>
  !!user && (!user.onboardingCompletedAt || (user.fitnessProfile === null && !skipped));
