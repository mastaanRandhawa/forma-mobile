/** Tips as one-line titles; tap one for the detail and its source. */
import { useState } from "react";
import { Linking, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { CoachingPlan, Recommendation } from "@/api/coaching";
import { Card } from "@/components/ui/extra";
import { PressScale } from "@/components/ui/pressable";
import { Label, Text } from "@/components/ui/text";
import { colors } from "@/theme/tokens";

/** safety advice is never hidden behind a tap */
const ALWAYS_OPEN = new Set(["Check with a clinician first"]);

export function Advice({ title, items, evidence }: { title: string; items: Recommendation[]; evidence: CoachingPlan["evidence"] }) {
  const [open, setOpen] = useState<string | null>(null);
  if (!items.length) return null;
  return (
    <Card style={{ marginBottom: 0 }}>
      <Label style={{ marginBottom: 4 }}>{title}</Label>
      {items.map((r) => {
        const fixed = ALWAYS_OPEN.has(r.title);
        const shown = fixed || open === r.title;
        const source = r.evidence ? evidence[r.evidence] : undefined;
        return (
          <View key={r.title}>
            <PressScale disabled={fixed} onPress={() => setOpen(shown ? null : r.title)} to={0.99} accessibilityRole="button" accessibilityState={{ expanded: shown }} accessibilityLabel={r.title} style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 }}>
              <Text variant="cardTitle" style={{ flex: 1 }}>{r.title}</Text>
              {fixed ? null : <Ionicons name={shown ? "chevron-up" : "chevron-down"} size={16} color={colors.textTertiary} />}
            </PressScale>
            {shown ? (
              <View style={{ gap: 4, paddingBottom: 8 }}>
                <Text color="secondary">{r.body}</Text>
                {source ? (
                  <Text variant="meta" accessibilityRole="link" onPress={() => void Linking.openURL(source.url)} style={{ color: colors.pinkSoft }}>
                    View source
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}
