import { Link, Stack } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "@/constants/theme";

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: "ページがありません" }} />
      <View style={styles.container}>
        <Text style={styles.title}>この画面はまだありません。</Text>
        <Link href="/" style={styles.link}>
          <Text style={styles.linkText}>今日の3人へ戻る</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
    padding: 20,
  },
  title: { fontSize: 18, fontWeight: "700", color: colors.ink },
  link: { marginTop: 16 },
  linkText: { color: colors.accent, fontWeight: "700" },
});
