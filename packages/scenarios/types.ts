export type ScenarioEvent = {
  t: number;
  type: "transcript";
  payload: {
    speaker: string;
    text: string;
    segmentId: string;
  };
};

export type Scenario = {
  name: string;
  description: string;
  meetingTopic: string;
  expectedOutcome: string;
  tags: string[];
  events: ScenarioEvent[];
};
