/**
 * The survey steps behind the plan: a short health screen, the shape of your
 * week, and food. The health questions are Forma's own screen, not the PAR-Q+.
 */
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Allergy, CoachingAnswers, HealthFlag } from "@/api/coaching";
import { Chip, Field } from "@/components/ui/controls";
import { Toggle } from "@/components/ui/extra";
import { PressScale } from "@/components/ui/pressable";
import { Label, Text } from "@/components/ui/text";
import { colors, radius } from "@/theme/tokens";

export const DEFAULT_ANSWERS: CoachingAnswers = {
  healthFlags: [],
  dailyActivity: "mixed",
  cardio: "walk",
  hasPullUpBar: false,
  preferredDays: [],
  diet: "omnivore",
  allergies: [],
  mealsPerDay: 3,
  eatingConcern: false,
  shareWithCoach: true,
};

type Props = { answers: CoachingAnswers; patch: (p: Partial<CoachingAnswers>) => void };

const HEALTH: { id: HealthFlag; label: string }[] = [
  { id: "heart_or_bp", label: "Heart condition or high blood pressure" },
  { id: "chest_pain", label: "Chest pain, at rest or active" },
  { id: "dizziness", label: "Fainting or dizzy falls this past year" },
  { id: "chronic_condition", label: "Long-term condition or medication" },
  { id: "supervised_only", label: "Told to exercise only with supervision" },
  { id: "pregnant", label: "Pregnant or recently gave birth" },
];

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const wrap = { flexDirection: "row", flexWrap: "wrap", gap: 8 } as const;

function Title({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text variant="title">{title}</Text>
      {sub ? <Text color="secondary">{sub}</Text> : null}
    </View>
  );
}

function Pick<T extends string | number>({ label, value, options, onPick }: { label: string; value: T | undefined; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Label>{label}</Label>
      <View style={wrap}>
        {options.map(([id, text]) => <Chip key={String(id)} label={text} active={value === id} onPress={() => onPick(id)} />)}
      </View>
    </View>
  );
}

function Check({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <PressScale onPress={onPress} haptic="select" accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: radius.medium, backgroundColor: colors.surface }}>
      <Ionicons name={on ? "checkbox" : "square-outline"} size={22} color={on ? colors.pink : colors.textTertiary} />
      <Text style={{ flex: 1, fontSize: 14 }}>{label}</Text>
    </PressScale>
  );
}

export function ScreeningStep({ answers, patch }: Props) {
  return (
    <View style={{ gap: 10 }}>
      <Title title="Health check" sub="Tick any that apply, or none." />
      {HEALTH.map((h) => <Check key={h.id} label={h.label} on={answers.healthFlags.includes(h.id)} onPress={() => patch({ healthFlags: toggle(answers.healthFlags, h.id) })} />)}
    </View>
  );
}

export function LifestyleStep({ answers, patch, showPullUpBar }: Props & { showPullUpBar: boolean }) {
  return (
    <View style={{ gap: 16 }}>
      <Title title="Your week"  />
      <Pick label="TRAINING SO FAR" value={answers.trainingAge} options={[["none", "Never"], ["under_6m", "Under 6 months"], ["6_to_24m", "6–24 months"], ["over_2y", "2+ years"]]} onPick={(trainingAge) => patch({ trainingAge })} />
      <Pick label="A NORMAL DAY" value={answers.dailyActivity} options={[["seated", "Mostly sitting"], ["mixed", "Mixed"], ["on_feet", "On my feet"], ["physical_job", "Physical job"]]} onPick={(dailyActivity) => patch({ dailyActivity })} />
      <Pick label="SLEEP A NIGHT" value={answers.sleep} options={[["under_6", "Under 6 h"], ["6_to_7", "6–7 h"], ["7_to_8", "7–8 h"], ["over_8", "8+ h"]]} onPick={(sleep) => patch({ sleep })} />
      <Pick label="STRESS" value={answers.stress} options={[["low", "Low"], ["moderate", "Moderate"], ["high", "High"]]} onPick={(stress) => patch({ stress })} />
      <Pick label="CARDIO YOU'D ACTUALLY DO" value={answers.cardio} options={[["walk", "Walking"], ["run", "Running"], ["cycle", "Cycling"], ["row", "Rowing"], ["none", "None, thanks"]]} onPick={(cardio) => patch({ cardio })} />
      <Pick label="WHAT GETS IN THE WAY" value={answers.obstacle} options={[["time", "Time"], ["motivation", "Motivation"], ["consistency", "Consistency"], ["knowledge", "Not knowing what to do"], ["pain", "Aches and pain"]]} onPick={(obstacle) => patch({ obstacle })} />
      {showPullUpBar ? <Check label="I have a pull-up bar" on={answers.hasPullUpBar} onPress={() => patch({ hasPullUpBar: !answers.hasPullUpBar })} /> : null}
      <Field label="why now? (optional)" value={answers.motivation ?? ""} onChangeText={(motivation) => patch({ motivation })} maxLength={300} />
      <Field label="exercises you dislike (optional)" value={answers.dislikes ?? ""} onChangeText={(dislikes) => patch({ dislikes })} maxLength={300} />
    </View>
  );
}

const ALLERGY: [Allergy, string][] = [["dairy", "Dairy"], ["egg", "Egg"], ["nuts", "Nuts"], ["gluten", "Gluten"], ["soy", "Soy"], ["fish", "Fish"], ["shellfish", "Shellfish"]];

export function FoodStep({ answers, patch }: Props) {
  return (
    <View style={{ gap: 16 }}>
      <Title title="Food"  />
      <Pick label="HOW YOU EAT" value={answers.diet} options={[["omnivore", "Everything"], ["pescatarian", "Pescatarian"], ["vegetarian", "Vegetarian"], ["vegan", "Vegan"]]} onPick={(diet) => patch({ diet })} />
      <View style={{ gap: 8 }}>
        <Label>ALLERGIES OR FOODS TO AVOID</Label>
        <View style={wrap}>{ALLERGY.map(([id, label]) => <Chip key={id} label={label} active={answers.allergies.includes(id)} onPress={() => patch({ allergies: toggle(answers.allergies, id) })} />)}</View>
      </View>
      <Pick label="MEALS A DAY" value={answers.mealsPerDay} options={[[2, "2"], [3, "3"], [4, "4"], [5, "5"]]} onPick={(mealsPerDay) => patch({ mealsPerDay })} />
      <Field label="anything else about food? (optional)" value={answers.foodNotes ?? ""} onChangeText={(foodNotes) => patch({ foodNotes })} maxLength={300} />
      <Check label="Hide calorie numbers" on={answers.eatingConcern} onPress={() => patch({ eatingConcern: !answers.eatingConcern })} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: radius.medium, backgroundColor: colors.surface }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 14 }}>Let Kai use my answers</Text>
          <Text variant="meta" color="tertiary">Sends them, health included, to our AI service.</Text>
        </View>
        <Toggle value={answers.shareWithCoach} onChange={(shareWithCoach) => patch({ shareWithCoach })} />
      </View>
    </View>
  );
}
