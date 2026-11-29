/** "My diet": daily targets and tips, from the survey. */
import { View } from "react-native";
import { useRouter } from "expo-router";
import { errorMessage } from "@/api/hooks";
import { Advice } from "@/components/coaching/advice";
import { Button } from "@/components/ui/controls";
import { Card, EmptyState, ErrorState, Skel } from "@/components/ui/extra";
import { Label, Num, Text } from "@/components/ui/text";
import { usePlan } from "@/lib/plan";

export function DietPlan() {
  const router = useRouter();
  const plan = usePlan();
  if (plan.initialLoading) return <View style={{ marginTop: 14 }}><Skel h={240} r={32} /></View>;
  if (plan.error && !plan.data) return <View style={{ marginTop: 14 }}><ErrorState message={errorMessage(plan.error)} onRetry={plan.refetch} /></View>;
  if (!plan.data) {
    return <View style={{ marginTop: 14 }}><EmptyState title="No diet plan yet" body="Answer a few questions to get targets." action="Answer the questions" onAction={() => router.push("/onboarding")} /></View>;
  }
  const { nutrition, evidence } = plan.data;
  const t = nutrition.targets;
  return (
    <View style={{ marginTop: 14, gap: 14 }}>
      <Card variant="hero" style={{ marginBottom: 0 }}>
        <Label>DAILY TARGETS</Label>
        {t ? (
          <View style={{ marginTop: 8, gap: 6 }}>
            <Num size={34}>{t.calories} kcal</Num>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 6 }}>
              {([["Protein", t.proteinGrams], ["Carbs", t.carbGrams], ["Fat", t.fatGrams], ["Fiber", t.fiberGrams]] as const).map(([name, grams]) => (
                <View key={name}>
                  <Num size={18}>{grams} g</Num>
                  <Text variant="meta" color="tertiary">{name}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <Text color="secondary" style={{ marginTop: 8 }}>{nutrition.withheld}</Text>
        )}
      </Card>
      <Advice title="TIPS" items={nutrition.recommendations} evidence={evidence} />
      <Text variant="meta" color="tertiary" style={{ textAlign: "center" }}>Estimates, not medical advice.</Text>
      <Button label="Change my answers" variant="ghost" onPress={() => router.push("/onboarding")} />
    </View>
  );
}
