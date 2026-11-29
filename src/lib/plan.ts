import { api } from "@/api/client";
import type { CoachingPlan, PlanDay } from "@/api/coaching";
import { useResource } from "@/api/hooks";
import { useAuth } from "@/auth/auth-provider";

function weekStartISO(mondayFirst: boolean) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() - (mondayFirst ? 1 : 0) + 7) % 7));
  return d.toISOString();
}

export function usePlan() {
  const { user } = useAuth();
  const since = weekStartISO(user?.weekStartsMonday ?? true);
  return useResource<CoachingPlan | null>(`coaching-plan:${since}`, () => api.coaching.plan(since).then((r) => r.plan));
}

/** Today's session if there is one, and the next one still to do. */
export function todayInPlan(plan: CoachingPlan | null | undefined): { today: PlanDay | null; next: PlanDay | null } {
  const days = plan?.program?.days ?? [];
  const now = new Date().getDay();
  const away = (d: PlanDay) => (d.weekday - now + 7) % 7;
  const upcoming = [...days].sort((a, b) => away(a) - away(b));
  return { today: days.find((d) => d.weekday === now) ?? null, next: upcoming.find((d) => away(d) > 0) ?? null };
}
