import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { ResearchQrCode } from "@/components/research-qr-code";
import { useActivitySession } from "@/lib/activity-session";
import { buildFeedbackUrl } from "@/lib/research-types";
import { useI18n } from "@/lib/i18n";

export default function ActivityCompleteScreen() {
  const router = useRouter();
  const { tr } = useI18n();
  const { completedActivitySummary, completedResearchActivity, savedPlayers, clearCompletedActivitySummary } = useActivitySession();
  const researchActivity = completedResearchActivity;
  const feedbackUrl = researchActivity?.feedbackToken ? buildFeedbackUrl(researchActivity.feedbackToken) : null;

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

        {completedActivitySummary?.afsResult ? (
          <View style={styles.afsCard} testID="afs-summary-card">
            <Text style={styles.afsTitle}>本次活動 AFS</Text>
            <Text style={styles.afsScore} testID="afs-score">
              {completedActivitySummary.afsResult.afsScore === null ? "目前無法產生有效 AFS" : completedActivitySummary.afsResult.afsScore.toFixed(2)}
            </Text>
            {completedActivitySummary.afsResult.afsScore === null ? <Text style={styles.afsUnavailable}>目前資料不足，尚無法計算有效 AFS。</Text> : null}
            <View style={styles.afsMetricsRow}>
              <SummaryItem icon="check-circle" label="PASS" value={`${completedActivitySummary.afsResult.passCount}`} />
              <SummaryItem icon="close-circle" label="FAIL" value={`${completedActivitySummary.afsResult.failCount}`} />
              <SummaryItem icon="help-circle" label="NOT EVALUATED" value={`${completedActivitySummary.afsResult.notEvaluatedCount}`} />
              <SummaryItem icon="calculator" label="Evaluated" value={`${completedActivitySummary.afsResult.evaluatedCount}`} />
            </View>
            <View style={styles.afsRuleList}>
              {completedActivitySummary.afsResult.ruleResults.map((item) => (
                <View key={item.ruleId} style={styles.afsRuleRow}>
                  <Text style={styles.afsRuleName}>{item.ruleId} {item.name}</Text>
                  <Text style={[styles.afsRuleStatus, item.status === "PASS" ? styles.afsPass : item.status === "FAIL" ? styles.afsFail : styles.afsNotEvaluated]}>{item.status}</Text>
                  <Text style={styles.afsReason}>{item.reason}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {researchActivity && feedbackUrl ? (
          <View style={styles.feedbackCard} testID="research-feedback-card">
            <Text style={styles.feedbackTitle}>活動後研究回饋</Text>
            <Text style={styles.feedbackDescription}>請使用手機相機掃描 QR Code，開啟本次活動的回饋問卷。</Text>
            <Text style={styles.feedbackMeta}>活動編號：{researchActivity.activityId}</Text>
            <Text style={styles.feedbackMeta}>活動日期：{researchActivity.activityDate}　場域：{researchActivity.siteCode}</Text>
            <Text style={styles.feedbackMeta}>Session：{researchActivity.sessionNumber}　排程條件：{researchActivity.condition}</Text>
            <ResearchQrCode value={feedbackUrl} />
            <Text selectable style={styles.feedbackUrl}>{feedbackUrl}</Text>
            <Pressable accessibilityRole="button" onPress={() => Share.share({ message: feedbackUrl })} style={({ pressed }) => [styles.secondaryButton, pressed && styles.buttonPressed]} testID="share-feedback-qr-button">
              <MaterialCommunityIcons color="#0F766E" name="share-variant" size={22} />
              <Text style={styles.secondaryButtonText}>分享 QR Code</Text>
            </Pressable>
          </View>
        ) : null}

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
  feedbackCard: { alignItems: "center", backgroundColor: "#F0F7F4", borderColor: "#BBDCD0", borderRadius: 20, borderWidth: 1, gap: 10, padding: 16 },
  feedbackTitle: { color: "#17312D", fontSize: 21, fontWeight: "800", lineHeight: 29, textAlign: "center" },
  feedbackDescription: { color: "#315D55", fontSize: 15, fontWeight: "600", lineHeight: 22, textAlign: "center" },
  feedbackMeta: { alignSelf: "stretch", color: "#42645E", fontSize: 13, lineHeight: 20 },
  feedbackUrl: { color: "#0F766E", fontSize: 12, lineHeight: 17, textAlign: "center" },
  afsCard: { backgroundColor: "#FFFFFF", borderColor: "#BBDCD0", borderRadius: 20, borderWidth: 1, gap: 10, padding: 16 },
  afsTitle: { color: "#17312D", fontSize: 21, fontWeight: "800", lineHeight: 29, textAlign: "center" },
  afsScore: { color: "#0F766E", fontSize: 30, fontWeight: "900", lineHeight: 38, textAlign: "center" },
  afsUnavailable: { color: "#9B6200", fontSize: 14, fontWeight: "700", lineHeight: 20, textAlign: "center" },
  afsMetricsRow: { flexDirection: "row" },
  afsRuleList: { borderTopColor: "#DDE9E5", borderTopWidth: 1, gap: 8, paddingTop: 10 },
  afsRuleRow: { gap: 3 },
  afsRuleName: { color: "#315D55", fontSize: 14, fontWeight: "700", lineHeight: 20 },
  afsRuleStatus: { fontSize: 13, fontWeight: "900", lineHeight: 18 },
  afsReason: { color: "#6B7D78", fontSize: 12, lineHeight: 17 },
  afsPass: { color: "#167A5A" },
  afsFail: { color: "#C84444" },
  afsNotEvaluated: { color: "#9B6200" },
  primaryButton: { alignItems: "center", backgroundColor: "#0F766E", borderRadius: 18, flexDirection: "row", gap: 8, justifyContent: "center", minHeight: 60 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 19, fontWeight: "800", lineHeight: 26 },
  secondaryButton: { alignItems: "center", backgroundColor: "#FFFFFF", borderColor: "#0F766E", borderRadius: 18, borderWidth: 1.5, flexDirection: "row", gap: 8, justifyContent: "center", minHeight: 58 },
  secondaryButtonText: { color: "#0F766E", fontSize: 18, fontWeight: "800", lineHeight: 25 },
  buttonPressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
});
