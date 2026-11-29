/**
 * Full-screen failures: a render crash (Expo Router's ErrorBoundary) and a
 * launch where the saved session couldn't be checked. Plain React Native only,
 * so they still draw when a provider is what broke.
 */
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { ErrorBoundaryProps } from "expo-router";

type Action = { label: string; onPress: () => void };

function Shell({ title, body, primary, secondary }: { title: string; body: string; primary: Action; secondary?: Action }) {
  return (
    <View style={styles.root} accessibilityRole="alert">
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      <Pressable onPress={primary.onPress} accessibilityRole="button" style={styles.button}>
        <Text style={styles.buttonText}>{primary.label}</Text>
      </Pressable>
      {secondary ? (
        <Pressable onPress={secondary.onPress} accessibilityRole="button" hitSlop={12}>
          <Text style={styles.link}>{secondary.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function AppError({ error, retry }: ErrorBoundaryProps) {
  return (
    <Shell
      title="Something broke"
      body={__DEV__ ? error.message : "This screen hit a problem. Your saved workouts are safe."}
      primary={{ label: "Try again", onPress: () => void retry() }}
    />
  );
}

export function BootError({ message, onRetry, onSignOut }: { message: string; onRetry: () => void; onSignOut: () => void }) {
  return (
    <Shell
      title="Can't connect"
      body={`${message} You're still signed in.`}
      primary={{ label: "Try again", onPress: onRetry }}
      secondary={{ label: "Sign out", onPress: onSignOut }}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 16, backgroundColor: "#140810" },
  title: { color: "#fff", fontSize: 22, fontWeight: "700", textAlign: "center" },
  body: { color: "rgba(255,255,255,0.72)", fontSize: 15, textAlign: "center" },
  button: { alignSelf: "stretch", height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  buttonText: { color: "#140810", fontSize: 16, fontWeight: "600" },
  link: { color: "rgba(255,255,255,0.72)", fontSize: 15 },
});
