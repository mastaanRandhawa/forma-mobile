/** "My plan": the week, the chosen day's session and the advice that goes with it. */
import { useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { api } from "@/api/client";
import type { CoachingPlan } from "@/api/coaching";
import { errorMessage, invalidateResource } from "@/api/hooks";
import type { Workout } from "@/api/types";
import { Advice } from "@/components/coaching/advice";
import { ExerciseThumb } from "@/components/exercise";
import { TourTarget } from "@/components/tour/tour";
import { Button } from "@/components/ui/controls";
import { Card, ErrorState, Skel } from "@/components/ui/extra";
import { PressScale } from "@/components/ui/pressable";
import { Label, Num, Text } from "@/components/ui/text";
import { toast } from "@/components/ui/toast";
import { todayInPlan } from "@/lib/plan";
import { WEEKDAYS } from "@/lib/profile-options";
import { fromKg, unitLabel, type Units } from "@/lib/workouts";
import { colors, radius } from "@/theme/tokens";

type Resource = { data: CoachingPlan | null; error: Error | null; initialLoading: boolean; refetch: () => void };

const target = (e: Workout["exercises"][number]) =>
  e.targetDurationSec
    ? `${e.targetSets} × ${e.targetDurationSec} s`
    : `${e.targetSets} × ${e.targetRepsMin ?? "—"}${e.targetRepsMax && e.targetRepsMax !== e.targetRepsMin ? `–${e.targetRepsMax}` : ""}`;

export function PlanView({ plan, units, busy, resuming, onStart }: { plan: Resource; units: Units; busy: string | null; resuming: boolean; onStart: (w: Workout) => void }) {
  const router = useRouter();
  const [picked, setPicked] = useState<number | null>(null);
  const [building, setBuilding] = useState(false);

  const rebuild = async () => {
    setBuilding(true);
    try {
      await api.coaching.build();
      invalidateResource();
      plan.refetch();
      toast.success("Your plan is rebuilt");
    } catch (e) {
      toast.error(errorMessage(e as Error));
    } finally {
      setBuilding(false);
    }
  };

  if (plan.initialLoading) return <View style={{ gap: 12 }}><Skel h={64} r={24} /><Skel h={260} r={32} /></View>;
  if (plan.error && !plan.data) return <ErrorState message={errorMessage(plan.error)} onRetry={plan.refetch} />;

  const data = plan.data;
  const program = data?.program;
  if (!data || !program) {
    return (
      <Card variant="hero" style={{ marginBottom: 0 }}>
        <Label>MY PLAN</Label>
        <Text variant="heading" style={{ marginTop: 6 }}>Get a plan built for you</Text>
        <Text color="secondary" style={{ marginTop: 2 }}>Training week and food targets, from a few questions.</Text>
        <View style={{ marginTop: 18, gap: 8 }}>
          <Button label={data ? "Build my plan" : "Answer the questions"} loading={building} onPress={data ? rebuild : () => router.push("/onboarding")} />
        </View>
      </Card>
    );
  }

  const now = new Date().getDay();
  const { today, next } = todayInPlan(data);
  const shown = program.days.find((d) => d.weekday === picked) ?? today ?? next ?? program.days[0];
  const done = program.days.filter((d) => d.done).length;
  const order = [1, 2, 3, 4, 5, 6, 0];

  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
          <Text variant="section">{program.name.replace("Your plan · ", "")}</Text>
          <Text variant="meta" color="tertiary">{done} of {program.days.length} done this week</Text>
        </View>
        <View style={{ flexDirection: "row", gap: 6 }}>
          {order.map((weekday) => {
            const day = program.days.find((d) => d.weekday === weekday);
            const cardio = !day && data.cardio.weekdays.includes(weekday);
            const on = !!day && day === shown;
            return (
              <PressScale key={weekday} disabled={!day} onPress={() => setPicked(weekday)} accessibilityLabel={`${WEEKDAYS[weekday]}: ${day ? `${day.workout.name}${day.done ? ", done" : ""}` : cardio ? "cardio" : "rest"}`} accessibilityState={{ selected: on }} style={{ flex: 1, alignItems: "center", paddingVertical: 8, gap: 4, borderRadius: radius.small, borderWidth: 1.5, borderColor: on ? colors.pink : "transparent", backgroundColor: day ? colors.surface : "transparent" }}>
                <Text variant="meta" color={weekday === now ? "primary" : "tertiary"}>{WEEKDAYS[weekday]}</Text>
                <Text variant="meta" color={day ? "pink" : "tertiary"} style={{ fontSize: 11 }}>{day ? (day.done ? "✓" : "Lift") : cardio ? "Cardio" : "Rest"}</Text>
              </PressScale>
            );
          })}
        </View>
      </View>

      {program.outdated ? (
        <Card variant="compact" style={{ marginBottom: 0 }}>
          <Text color="secondary">Your answers changed.</Text>
          <Button label="Rebuild plan" variant="text" loading={building} onPress={rebuild} />
        </Card>
      ) : null}

      {shown ? (
        <Card variant="hero" style={{ marginBottom: 0 }}>
          <Label>{shown.weekday === now ? (shown.done ? "TODAY · DONE" : "TODAY") : `${WEEKDAYS[shown.weekday].toUpperCase()}${shown.done ? " · DONE" : ""}`}</Label>
          <Text variant="heading" style={{ marginTop: 6 }}>{shown.workout.name}</Text>
          <Text color="secondary" style={{ marginTop: 2 }}>~{shown.workout.estimatedDurationMin ?? 45} min · {shown.workout.exercises.length} exercises</Text>
          <View style={{ marginTop: 14, gap: 10 }}>
            {shown.workout.exercises.map((e) => (
              <View key={e.id} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <ExerciseThumb uri={e.exercise.imageStartUrl} name={e.exercise.name} size={36} />
                <Text numberOfLines={2} style={{ flex: 1 }}>{e.exercise.name}</Text>
                <View style={{ alignItems: "flex-end" }}>
                  <Num size={14} color="secondary">{target(e)}</Num>
                  {e.targetWeightKg ? <Text variant="meta" color="tertiary">{fromKg(e.targetWeightKg, units)} {unitLabel(units)}</Text> : null}
                </View>
              </View>
            ))}
          </View>
          <TourTarget id="train-start" style={{ marginTop: 18 }}>
            <Button label={resuming ? "Resume workout" : "Start workout"} loading={busy === `start:${shown.workout.id}`} onPress={() => onStart(shown.workout)} />
          </TourTarget>
        </Card>
      ) : null}

      {shown ? <Advice title="THIS SESSION" items={shown.recommendations} evidence={data.evidence} /> : null}
      <Advice title="YOUR PLAN" items={data.recommendations} evidence={data.evidence} />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}><Button label="Change my answers" variant="ghost" onPress={() => router.push("/onboarding")} /></View>
        <View style={{ flex: 1 }}><Button label="Rebuild plan" variant="ghost" loading={building} onPress={rebuild} /></View>
      </View>
    </View>
  );
}
