import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { useActivitySession } from "@/lib/activity-session";
import { useI18n } from "@/lib/i18n";

export default function ActivityCompleteScreen() {
  const router = useRouter();
  const { tr } = useI18n();
  const { completedActivitySummary, savedPlayers, clearCompletedActivitySummary } = useActivitySession();

  const handleHome = () => {
    clearCompletedActivitySummary();
    router.replace("/");
  };

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <View style={styles.flagCircle}>
            <MaterialCommunityIcons color="#FFFFFF" name="flag-checkered" size={32} />
          </View>
          <Text style={styles.title}>{tr("本次比賽已結束")}</Text>
          <Text style={styles.subtitle}>{tr("今日活動已完成，下一場活動會從空白名單重新開始。")}</Text>
        </View>

        <View style={styles.summaryCard}>
          <SummaryItem icon="account-group-outline" label={tr("本次參加")} value={`${completedActivitySummary?.participantCount ?? 0} ${tr("位")}`} />
          <View style={styles.divider} />
          <SummaryItem icon="sync" label={tr("完成輪數")} value={`${completedActivitySummary?.completedRoundCount ?? 0} ${tr("輪")}`} />
          <View style={styles.divider} />
          <SummaryItem icon="check-decagram" label={tr("活動狀態")} value={tr(completedActivitySummary?.status ?? "已結束")} />
        </View>

        <View style={styles.infoCard}>
          <MaterialCommunityIcons color="#0F766E" name="information-outline" size={23} />
          <Text style={styles.infoText}>{tr("已保留的球友共有")} {savedPlayers.length} {tr("位")}，{tr("僅存在本機球友資料中；他們不會自動成為下一場活動的參加者。")}</Text>
        </View>

        <Pressable accessibilityLabel="回到首頁" accessibilityRole="button" onPress={handleHome} style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]} testID="activity-complete-home-button">
          <MaterialCommunityIcons color="#FFFFFF" name="home-outline" size={23} />
          <Text style={styles.primaryButtonText}>{tr("回到首頁")}</Text>
        </Pressable>
        <Pressable accessibilityLabel="查看球友資料" accessibilityRole="button" onPress={() => router.push("/player-directory" as never)} style={({ pressed }) => [styles.secondaryButton, pressed && styles.buttonPressed]} testID="view-player-directory-button">
          <MaterialCommunityIcons color="#0F766E" name="account-multiple-outline" size={23} />
          <Text style={styles.secondaryButtonText}>{tr("查看球友資料")}</Text>
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

function SummaryItem({ icon, label, value }: { icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"]; label: string; value: string }) {
  return (
    <View style={styles.summaryItem}>
      <MaterialCommunityIcons color="#0F766E" name={icon} size={22} />
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: 16, justifyContent: "center", paddingHorizontal: 20, paddingVertical: 28 },
  heroCard: { alignItems: "center", backgroundColor: "#155E58", borderRadius: 24, gap: 10, paddingHorizontal: 22, paddingVertical: 28 },
  flagCircle: { alignItems: "center", backgroundColor: "#287B73", borderRadius: 999, height: 62, justifyContent: "center", width: 62 },
  title: { color: "#FFFFFF", fontSize: 25, fontWeight: "800", lineHeight: 34, textAlign: "center" },
  subtitle: { color: "#D6E4E0", fontSize: 15, fontWeight: "600", lineHeight: 22, textAlign: "center" },
  summaryCard: { alignItems: "stretch", backgroundColor: "#FFFFFF", borderColor: "#D7E5E0", borderRadius: 20, borderWidth: 1, flexDirection: "row", paddingVertical: 15 },
  summaryItem: { alignItems: "center", flex: 1, gap: 3 },
  summaryValue: { color: "#17312D", fontSize: 17, fontWeight: "800", lineHeight: 24, textAlign: "center" },
  summaryLabel: { color: "#5D716D", fontSize: 13, fontWeight: "700", lineHeight: 18, textAlign: "center" },
  divider: { backgroundColor: "#DDE9E5", width: 1 },
  infoCard: { alignItems: "flex-start", backgroundColor: "#EAF5F1", borderColor: "#BBDCD0", borderRadius: 17, borderWidth: 1, flexDirection: "row", gap: 9, padding: 15 },
  infoText: { color: "#315D55", flex: 1, fontSize: 15, fontWeight: "600", lineHeight: 22 },
  primaryButton: { alignItems: "center", backgroundColor: "#0F766E", borderRadius: 18, flexDirection: "row", gap: 8, justifyContent: "center", minHeight: 60 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 19, fontWeight: "800", lineHeight: 26 },
  secondaryButton: { alignItems: "center", backgroundColor: "#FFFFFF", borderColor: "#0F766E", borderRadius: 18, borderWidth: 1.5, flexDirection: "row", gap: 8, justifyContent: "center", minHeight: 58 },
  secondaryButtonText: { color: "#0F766E", fontSize: 18, fontWeight: "800", lineHeight: 25 },
  buttonPressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
});
