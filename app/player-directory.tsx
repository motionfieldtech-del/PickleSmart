import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { useActivitySession } from "@/lib/activity-session";
import type { Player } from "@/lib/grouping";
import { useI18n } from "@/lib/i18n";

function PlayerRow({ player, isInActivity, onAdd, disabled, tr }: { player: Player; isInActivity: boolean; onAdd: () => void; disabled: boolean; tr: (text: string) => string }) {
  return (
    <View style={styles.playerRow}>
      <View style={[styles.avatar, player.gender === "女" ? styles.avatarFemale : styles.avatarMale]}><Text style={styles.avatarText}>{player.name.slice(0, 1)}</Text></View>
      <View style={styles.playerDetails}>
        <Text style={styles.playerName}>{player.name}</Text>
        <Text style={styles.playerMeta}>{player.skillLevel.toFixed(1)} · {tr(player.gender)}</Text>
      </View>
      <Pressable accessibilityLabel={`${player.name}${isInActivity ? "已在本場活動" : "加入下一場活動"}`} accessibilityRole="button" disabled={disabled || isInActivity} onPress={onAdd} style={[styles.addButton, (disabled || isInActivity) && styles.addButtonDisabled]}>
        <Text style={[styles.addButtonText, (disabled || isInActivity) && styles.addButtonTextDisabled]}>{tr(isInActivity ? "已加入" : disabled ? "名單已鎖定" : "加入活動")}</Text>
      </Pressable>
    </View>
  );
}

export default function PlayerDirectoryScreen() {
  const router = useRouter();
  const { tr } = useI18n();
  const { savedPlayers, todayPlayers, rosterConfirmed, addSavedPlayerToActivity } = useActivitySession();

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <Pressable accessibilityLabel="返回首頁" accessibilityRole="button" onPress={() => router.replace("/")} style={styles.backButton}><MaterialCommunityIcons color="#0F766E" name="arrow-left" size={25} /></Pressable>
          <View style={styles.titleGroup}><Text style={styles.title}>{tr("球友資料")}</Text><Text style={styles.subtitle}>{tr("已保留球友可手動加入下一場活動")}</Text></View>
        </View>
        <View style={styles.infoCard}><MaterialCommunityIcons color="#0F766E" name="account-heart-outline" size={24} /><Text style={styles.infoText}>{tr("球友資料庫共有")} {savedPlayers.length} {tr("位")}。{tr("球友不會自動參加下一場，請在此主動加入。")}</Text></View>
        {savedPlayers.length === 0 ? (
          <View style={styles.emptyCard}><MaterialCommunityIcons color="#76928C" name="account-multiple-outline" size={36} /><Text style={styles.emptyTitle}>{tr("尚未保留球友")}</Text><Text style={styles.emptyText}>{tr("結束正式活動時選擇「保留球友」，資料才會出現在這裡。")}</Text></View>
        ) : savedPlayers.map((player) => <PlayerRow disabled={rosterConfirmed} isInActivity={todayPlayers.some((activityPlayer) => activityPlayer.id === player.id)} key={player.id} onAdd={() => addSavedPlayerToActivity(player.id)} player={player} tr={tr} />)}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: 13, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 },
  topBar: { alignItems: "center", flexDirection: "row", minHeight: 52 },
  backButton: { alignItems: "center", backgroundColor: "#E3F1EC", borderRadius: 15, height: 48, justifyContent: "center", width: 48 },
  titleGroup: { flex: 1, marginLeft: 12 },
  title: { color: "#17312D", fontSize: 24, fontWeight: "800", lineHeight: 31 },
  subtitle: { color: "#5D716D", fontSize: 14, fontWeight: "600", lineHeight: 20 },
  infoCard: { alignItems: "flex-start", backgroundColor: "#EAF5F1", borderColor: "#BBDCD0", borderRadius: 17, borderWidth: 1, flexDirection: "row", gap: 9, padding: 15 },
  infoText: { color: "#315D55", flex: 1, fontSize: 15, fontWeight: "600", lineHeight: 22 },
  playerRow: { alignItems: "center", backgroundColor: "#FFFFFF", borderColor: "#D7E5E0", borderRadius: 17, borderWidth: 1, flexDirection: "row", gap: 10, padding: 13 },
  avatar: { alignItems: "center", borderRadius: 999, height: 43, justifyContent: "center", width: 43 },
  avatarFemale: { backgroundColor: "#E9E6FA" }, avatarMale: { backgroundColor: "#DCEFF9" }, avatarText: { color: "#28534D", fontSize: 18, fontWeight: "800", lineHeight: 24 },
  playerDetails: { flex: 1 }, playerName: { color: "#17312D", fontSize: 17, fontWeight: "800", lineHeight: 23 }, playerMeta: { color: "#617975", fontSize: 13, fontWeight: "700", lineHeight: 19 },
  addButton: { alignItems: "center", backgroundColor: "#0F766E", borderRadius: 11, justifyContent: "center", minHeight: 43, paddingHorizontal: 10 }, addButtonDisabled: { backgroundColor: "#E6EEEB" },
  addButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800", lineHeight: 20 }, addButtonTextDisabled: { color: "#5D716D" },
  emptyCard: { alignItems: "center", backgroundColor: "#FFFFFF", borderColor: "#D7E5E0", borderRadius: 19, borderWidth: 1, gap: 8, padding: 28 }, emptyTitle: { color: "#17312D", fontSize: 20, fontWeight: "800", lineHeight: 28 }, emptyText: { color: "#5D716D", fontSize: 15, fontWeight: "600", lineHeight: 22, textAlign: "center" },
});
