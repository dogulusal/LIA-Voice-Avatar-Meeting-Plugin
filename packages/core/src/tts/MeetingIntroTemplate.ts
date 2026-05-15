export function buildMeetingIntro(topic: string): string {
  const normalizedTopic = topic.trim() || "genel gündem";
  return `Merhaba, ben LIA. Bu toplantının konusu ${normalizedTopic}. Konuşmaları dinleyip notlar alacağım, kararları ve aksiyon maddelerini takip edeceğim.`;
}
