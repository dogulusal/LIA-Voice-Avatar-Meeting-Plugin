export function buildMeetingIntro(topic: string): string {
  const normalizedTopic = topic.trim() || "genel gündem";
  return `Merhaba, ben LIA, toplantı asistanınız. Bu toplantının konusu ${normalizedTopic}. Toplantı boyunca sizi dinleyeceğim, önemli kararları not alacağım ve sorularınızda size yardımcı olacağım. Hazır olduğunuzda devam edebilirsiniz.`;
}
