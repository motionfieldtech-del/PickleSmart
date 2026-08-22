import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState, type ComponentProps } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { createSmartGroups, demoPlayers, type GroupingResult, type Player, type SmartGroup } from "@/lib/grouping";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

function PlayerCard({ player, compact = false }: { player: Player; compact?: boolean }) {
  return (
    <View style={[styles.playerCard, compact && styles.playerCardCompact]}>
      <View style={[styles.avatar, player.gender === "女" ? styles.avatarFemale : styles.avatarMale]}>
        <Text style={styles.avatarText}>{player.name.slice(0, 1)}</Text>
      </View>
      <View style={styles.playerInfo}>
        <Text style={styles.playerName}>{player.name}</Text>
        <View style={styles.playerTags}>
          <View style={styles.skillTag}>
            <MaterialCommunityIcons color="#9B6200" name="star" size={15} />
            <Text style={styles.skillTagText}>{player.skillLevel.toFixed(1)} 級</Text>
          </View>
          <View style={styles.genderTag}>
            <Text style={styles.genderTagText}>{player.gender}</Text>
          </View>
        </View>
      </View>
      <View style={styles.checkInTag}>
        <MaterialCommunityIcons color="#167A5A" name="check-circle" size={17} />
        <Text style={styles.checkInTagText}>{player.status}</Text>
      </View>
    </View>
  );
}

function Principle({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.principleRow}>
      <MaterialCommunityIcons color="#0F766E" name={icon} size={21} />
      <Text style={styles.principleText}>{label}</Text>
    </View>
  );
}

function GroupCard({ group }: { group: SmartGroup }) {
  return (
    <View style={[styles.groupCard, group.id === "A" ? styles.groupCardA : styles.groupCardB]}>
      <View style={styles.groupHeader}>
        <View>
          <Text style={styles.groupLabel}>{group.label}</Text>
          <Text style={styles.groupMeta}>
            {group.members.length} 位球友　平均球技 {group.averageSkill.toFixed(1)}
          </Text>
        </View>
        <View style={styles.mixTag}>
          <MaterialCommunityIcons color="#FFFFFF" name="account-group" size={17} />
          <Text style={styles.mixTagText}>女 {group.femaleCount}　男 {group.maleCount}</Text>
        </View>
      </View>
      <View style={styles.groupPlayerList}>
        {group.members.map((player) => (
          <PlayerCard compact key={player.id} player={player} />
        ))}
      </View>
    </View>
  );
}

export default function GroupingScreen() {
  const router = useRouter();
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<GroupingResult | null>(null);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [notice, setNotice] = useState("請先確認今日球員名單，再開始智慧分組。");

  const participantText = useMemo(() => `今日共 ${demoPlayers.length} 位球友已報到`, []);

  const handleSmartGrouping = () => {
    setRevision(0);
    setResult(createSmartGroups(demoPlayers, 0));
    setIsConfirmed(false);
    setNotice("已依球技、混合組隊與上一輪組別完成示範分組。");
  };

  const handleRegroup = () => {
    const nextRevision = revision + 1;
    setRevision(nextRevision);
    setResult(createSmartGroups(demoPlayers, nextRevision));
    setIsConfirmed(false);
    setNotice("已提供另一個平衡的示範分組方案。");
  };

  const handleConfirm = () => {
    setIsConfirmed(true);
    setNotice("今日分組已確認。本階段僅顯示示範資料，不會寫入資料庫。");
  };

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityLabel="返回首頁"
            accessibilityRole="button"
            onPress={() => router.replace("/")}
            style={({ pressed }) => [styles.backButton, pressed && styles.buttonPressed]}
            testID="back-home-button"
          >
            <MaterialCommunityIcons color="#0F766E" name="arrow-left" size={26} />
          </Pressable>
          <View style={styles.titleGroup}>
            <Text style={styles.pageTitle}>今日分組</Text>
            <Text style={styles.pageSubtitle}>社區晨間歡樂打</Text>
          </View>
          <View style={styles.demoBadge}>
            <Text style={styles.demoBadgeText}>示範</Text>
          </View>
        </View>

        {!result ? (
          <>
            <View style={styles.introCard}>
              <View style={styles.introIcon}>
                <MaterialCommunityIcons color="#FFFFFF" name="account-group-outline" size={29} />
              </View>
              <View style={styles.introTextGroup}>
                <Text style={styles.introTitle}>今日球員名單</Text>
                <Text style={styles.introDescription}>{participantText}</Text>
              </View>
            </View>

            <View style={styles.rosterGroup}>
              {demoPlayers.map((player) => (
                <PlayerCard key={player.id} player={player} />
              ))}
            </View>

            <View style={styles.ruleCard}>
              <Text style={styles.ruleTitle}>本次智慧分組原則</Text>
              <Principle icon="account-multiple-check-outline" label="兩組人數平均，每組 6 人" />
              <Principle icon="scale-balance" label="球技程度盡量平均" />
              <Principle icon="shuffle-variant" label="減少與上一輪重複同組" />
              <Principle icon="human-male-female" label="支援男女混合安排" />
            </View>

            <Pressable
              accessibilityLabel="開始智慧分組"
              accessibilityRole="button"
              onPress={handleSmartGrouping}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
              testID="smart-grouping-button"
            >
              <MaterialCommunityIcons color="#FFFFFF" name="auto-fix" size={24} />
              <Text style={styles.primaryButtonText}>智慧分組</Text>
            </Pressable>
          </>
        ) : (
          <>
            <View style={[styles.resultBanner, isConfirmed && styles.resultBannerConfirmed]}>
              <MaterialCommunityIcons color={isConfirmed ? "#167A5A" : "#0F766E"} name={isConfirmed ? "check-decagram" : "auto-fix"} size={26} />
              <View style={styles.resultBannerTextGroup}>
                <Text style={styles.resultBannerTitle}>{isConfirmed ? "今日分組已確認" : "智慧分組結果"}</Text>
                <Text style={styles.resultBannerDescription}>
                  {isConfirmed ? "此結果為本機示範，不會儲存至雲端。" : `已盡量降低連續同組：${result.repeatCount} 位保留上一輪組別`}
                </Text>
              </View>
            </View>

            {result.groups.map((group) => (
              <GroupCard group={group} key={group.id} />
            ))}

            {!isConfirmed ? (
              <View style={styles.buttonRow}>
                <Pressable
                  accessibilityLabel="重新分組"
                  accessibilityRole="button"
                  onPress={handleRegroup}
                  style={({ pressed }) => [styles.secondaryButton, pressed && styles.buttonPressed]}
                  testID="regroup-button"
                >
                  <MaterialCommunityIcons color="#0F766E" name="refresh" size={23} />
                  <Text style={styles.secondaryButtonText}>重新分組</Text>
                </Pressable>
                <Pressable
                  accessibilityLabel="確認分組"
                  accessibilityRole="button"
                  onPress={handleConfirm}
                  style={({ pressed }) => [styles.confirmButton, pressed && styles.buttonPressed]}
                  testID="confirm-grouping-button"
                >
                  <MaterialCommunityIcons color="#FFFFFF" name="check-circle-outline" size={23} />
                  <Text style={styles.confirmButtonText}>確認分組</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                accessibilityLabel="返回首頁"
                accessibilityRole="button"
                onPress={() => router.replace("/")}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
                testID="confirmed-back-home-button"
              >
                <MaterialCommunityIcons color="#FFFFFF" name="home-outline" size={24} />
                <Text style={styles.primaryButtonText}>返回首頁</Text>
              </Pressable>
            )}
          </>
        )}

        <View accessibilityLiveRegion="polite" style={styles.notice}>
          <MaterialCommunityIcons color="#0F766E" name="information-outline" size={20} />
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    gap: 16,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  topBar: {
    alignItems: "center",
    flexDirection: "row",
    minHeight: 52,
  },
  backButton: {
    alignItems: "center",
    backgroundColor: "#E3F1EC",
    borderRadius: 15,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  titleGroup: {
    flex: 1,
    marginLeft: 12,
  },
  pageTitle: {
    color: "#17312D",
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 31,
  },
  pageSubtitle: {
    color: "#5D716D",
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  demoBadge: {
    backgroundColor: "#FFF1C8",
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  demoBadgeText: {
    color: "#9B6200",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
  },
  introCard: {
    alignItems: "center",
    backgroundColor: "#155E58",
    borderRadius: 22,
    flexDirection: "row",
    gap: 14,
    padding: 20,
  },
  introIcon: {
    alignItems: "center",
    backgroundColor: "#287B73",
    borderRadius: 15,
    height: 54,
    justifyContent: "center",
    width: 54,
  },
  introTextGroup: {
    flex: 1,
  },
  introTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
    lineHeight: 28,
  },
  introDescription: {
    color: "#D6E4E0",
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 22,
  },
  rosterGroup: {
    backgroundColor: "#FFFFFF",
    borderColor: "#D7E5E0",
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
  },
  playerCard: {
    alignItems: "center",
    borderBottomColor: "#E5EEEA",
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 12,
    minHeight: 82,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  playerCardCompact: {
    backgroundColor: "#FFFFFF",
    borderBottomColor: "#ECF2EF",
    borderRadius: 14,
    borderBottomWidth: 0,
    minHeight: 70,
    paddingHorizontal: 12,
  },
  avatar: {
    alignItems: "center",
    borderRadius: 999,
    height: 45,
    justifyContent: "center",
    width: 45,
  },
  avatarFemale: {
    backgroundColor: "#E9E6FA",
  },
  avatarMale: {
    backgroundColor: "#DCEFF9",
  },
  avatarText: {
    color: "#28534D",
    fontSize: 19,
    fontWeight: "800",
    lineHeight: 25,
  },
  playerInfo: {
    flex: 1,
    gap: 4,
  },
  playerName: {
    color: "#17312D",
    fontSize: 19,
    fontWeight: "800",
    lineHeight: 26,
  },
  playerTags: {
    flexDirection: "row",
    gap: 6,
  },
  skillTag: {
    alignItems: "center",
    backgroundColor: "#FFF1C8",
    borderRadius: 8,
    flexDirection: "row",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  skillTagText: {
    color: "#805100",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
  },
  genderTag: {
    backgroundColor: "#EFF5F3",
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  genderTagText: {
    color: "#42645E",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
  },
  checkInTag: {
    alignItems: "center",
    flexDirection: "row",
    gap: 3,
  },
  checkInTagText: {
    color: "#167A5A",
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
  },
  ruleCard: {
    backgroundColor: "#F0F7F4",
    borderColor: "#CFE2DB",
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    padding: 17,
  },
  ruleTitle: {
    color: "#17312D",
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 25,
    marginBottom: 2,
  },
  principleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 9,
  },
  principleText: {
    color: "#315D55",
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 22,
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: "#0F766E",
    borderRadius: 18,
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    minHeight: 62,
    paddingHorizontal: 18,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 27,
  },
  resultBanner: {
    alignItems: "center",
    backgroundColor: "#E3F1EC",
    borderColor: "#BBDCD0",
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    gap: 11,
    padding: 16,
  },
  resultBannerConfirmed: {
    backgroundColor: "#E6F5EA",
    borderColor: "#BCE0C7",
  },
  resultBannerTextGroup: {
    flex: 1,
  },
  resultBannerTitle: {
    color: "#17312D",
    fontSize: 19,
    fontWeight: "800",
    lineHeight: 26,
  },
  resultBannerDescription: {
    color: "#42645E",
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  groupCard: {
    borderRadius: 21,
    gap: 12,
    padding: 15,
  },
  groupCardA: {
    backgroundColor: "#DDF1EE",
  },
  groupCardB: {
    backgroundColor: "#E8EEF9",
  },
  groupHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 3,
    paddingTop: 2,
  },
  groupLabel: {
    color: "#17312D",
    fontSize: 22,
    fontWeight: "800",
    lineHeight: 30,
  },
  groupMeta: {
    color: "#42645E",
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
  },
  mixTag: {
    alignItems: "center",
    backgroundColor: "#0F766E",
    borderRadius: 999,
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  mixTagText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
  },
  groupPlayerList: {
    gap: 8,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 10,
  },
  secondaryButton: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#0F766E",
    borderRadius: 18,
    borderWidth: 1.5,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 60,
    paddingHorizontal: 10,
  },
  secondaryButtonText: {
    color: "#0F766E",
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 24,
  },
  confirmButton: {
    alignItems: "center",
    backgroundColor: "#0F766E",
    borderRadius: 18,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 60,
    paddingHorizontal: 10,
  },
  confirmButtonText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 24,
  },
  notice: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderColor: "#D7E5E0",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  noticeText: {
    color: "#315D55",
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
});
