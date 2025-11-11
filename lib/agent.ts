export type AgentRole = "agent" | "caller" | "system";

export interface AgentMessage {
  id: string;
  role: AgentRole;
  content: string;
  timestamp: number;
}

export interface ScenarioSlot {
  id: string;
  label: string;
  question: string;
  fallback?: string;
  summaryTemplate?: string;
  expectedType?: "text" | "boolean" | "time" | "number";
}

export interface AgentScenario {
  id: string;
  title: string;
  description: string;
  opening: string;
  slots: ScenarioSlot[];
  closingTemplate: string;
  escalationMessage?: string;
}

export interface AgentState {
  scenario: AgentScenario;
  slotIndex: number;
  slots: Record<string, string>;
  completed: boolean;
}

export const scenarios: AgentScenario[] = [
  {
    id: "demo-qualification",
    title: "Product Demo Qualification",
    description:
      "Qualify prospects calling in for a software demo and schedule the meeting.",
    opening:
      "Hello! This is Aster from Nimbus AI. Thanks for reaching out. I'd love to get you set up with a product demo. Can I start with your name?",
    slots: [
      {
        id: "name",
        label: "Prospect Name",
        question:
          "Great to meet you, {name}! What's the best email address to send the invite to?",
        fallback:
          "No problem. Could you tell me the best email address to send the invite?",
        expectedType: "text"
      },
      {
        id: "email",
        label: "Email",
        question:
          "Perfect. Which team are you with, and what's your role there?",
        fallback:
          "Got it. I'd love to note the team you're with and your role—what should I put down?",
        expectedType: "text"
      },
      {
        id: "role",
        label: "Role",
        question:
          "Thanks! What are you hoping to explore in the demo so we can tailor it to you?",
        fallback:
          "No worries. Tell me a bit about your goals or challenges so the demo hits the mark.",
        expectedType: "text"
      },
      {
        id: "topic",
        label: "Focus Area",
        question:
          "Amazing. I can get you on the calendar this week. Do you prefer mornings or afternoons?",
        fallback:
          "I can make that work. Should we look at morning or afternoon slots?",
        expectedType: "text"
      },
      {
        id: "time",
        label: "Preferred Time",
        question:
          "Perfect. I'll send over a calendar invite shortly. Is there anything else you'd like us to prepare?",
        fallback:
          "All set. Any additional details you'd like us to have ready?",
        expectedType: "time",
        summaryTemplate: "{value}"
      },
      {
        id: "extras",
        label: "Extras",
        question:
          "Wonderful! That's everything I need. I'll send the invite to {email}. If anything comes up you can reply directly to that email. It's been great speaking with you!",
        fallback:
          "That's all from me—I'll send the invite to {email}. Thanks for calling!",
        expectedType: "text"
      }
    ],
    closingTemplate:
      "Thanks again, {name}! You'll see a confirmation in your inbox at {email}. Looking forward to the conversation."
  },
  {
    id: "appointment-reminder",
    title: "Appointment Reminder",
    description:
      "Confirm details with a patient calling to reschedule a healthcare appointment.",
    opening:
      "Hi, this is Ava with Brightside Health calling about your upcoming appointment. Am I speaking with {name}?",
    slots: [
      {
        id: "name",
        label: "Patient Name",
        question:
          "Thank you, {name}. I see you have an appointment on file. Are you calling to confirm or reschedule?",
        fallback:
          "No problem. Are you planning to keep your current appointment or would you like to reschedule?",
        expectedType: "text"
      },
      {
        id: "intent",
        label: "Call Intent",
        question:
          "Got it. What day works best for you to come in? We have openings later this week.",
        fallback:
          "Understood. Could you share another day that fits better for you?",
        expectedType: "text"
      },
      {
        id: "day",
        label: "Preferred Day",
        question:
          "Thanks! We can do {day} at either 10 AM or 2 PM. Which do you prefer?",
        fallback:
          "Sure thing. We have morning and afternoon availability—what works best?",
        expectedType: "text"
      },
      {
        id: "time",
        label: "Preferred Time",
        question:
          "Perfect. I've penciled you in for {day} at {time}. Does that match your schedule?",
        fallback:
          "Alright. Let me confirm—does {day} at {time} work for you?",
        expectedType: "boolean"
      },
      {
        id: "confirm",
        label: "Confirmation",
        question:
          "Wonderful. We'll send a reminder the day before. Before we wrap up, is there anything else you need?",
        fallback:
          "Alright. Any other questions I can help answer while we're on the call?",
        expectedType: "text"
      }
    ],
    closingTemplate:
      "Thank you, {name}. You're confirmed for {day} at {time}. Have a great rest of your day!"
  },
  {
    id: "support-triage",
    title: "Support Triage",
    description:
      "Handle an inbound support call and capture key details before escalating.",
    opening:
      "Hi there! You've reached Atlas Support. I'm Novy, an AI assistant. What can I help you with today?",
    slots: [
      {
        id: "issue_summary",
        label: "Issue Summary",
        question:
          "Thanks for sharing. How long has this been going on, and how is it impacting your team?",
        fallback:
          "Got it. Any details on how long this has been happening or the impact will help.",
        expectedType: "text"
      },
      {
        id: "impact",
        label: "Impact",
        question:
          "Understood. Have you already tried any troubleshooting steps? If so, what was the outcome?",
        fallback:
          "No worries. Any troubleshooting steps you've tried so far?",
        expectedType: "text"
      },
      {
        id: "urgency",
        label: "Urgency",
        question:
          "Thank you. On a scale of 1-3 where 1 is minor and 3 is critical, how urgent is this issue?",
        fallback:
          "Almost done. Could you rate the urgency from 1 (minor) to 3 (critical)?",
        expectedType: "number",
        summaryTemplate: "Urgency level {value}"
      },
      {
        id: "contact",
        label: "Best Contact",
        question:
          "Appreciate that. What's the best email or phone number for us to follow up?",
        fallback:
          "No problem. Could you share the best contact info so our team can reach you?",
        expectedType: "text"
      }
    ],
    closingTemplate:
      "Thanks again for the details! I've packaged your request for our specialists and they'll follow up via {contact} shortly.",
    escalationMessage:
      "I'm escalating this to a support specialist now so they can pick it up from here."
  }
];

export function createInitialState(scenario: AgentScenario): AgentState {
  return {
    scenario,
    slotIndex: 0,
    slots: {},
    completed: false
  };
}

export function formatTemplate(
  template: string,
  slots: Record<string, string>
): string {
  return template.replace(/\{(.*?)\}/g, (_, key) => slots[key] ?? "—");
}

function normalize(input: string): string {
  return input.trim().toLowerCase();
}

function isAffirmative(input: string): boolean {
  return /\b(yes|yep|sure|correct|sounds good|okay|ok|affirmative)\b/i.test(
    input
  );
}

function extractTime(input: string): string | null {
  const timeMatch = input.match(
    /\b((1[0-2]|0?[1-9]):?[0-5]?\d?\s?(am|pm))\b/i
  );
  if (timeMatch) return timeMatch[0];
  const altMatch = input.match(/\b(morning|afternoon|evening|night)\b/i);
  return altMatch ? altMatch[0] : null;
}

function extractNumber(input: string): string | null {
  const numberMatch = input.match(/\b([1-5])\b/);
  return numberMatch ? numberMatch[0] : null;
}

export function integrateCallerReply(
  state: AgentState,
  message: string
): AgentState {
  const { scenario, slotIndex } = state;
  if (state.completed) {
    return state;
  }

  const currentSlot = scenario.slots[slotIndex];
  if (!currentSlot) {
    return {
      ...state,
      completed: true
    };
  }

  let value: string | null = null;
  switch (currentSlot.expectedType) {
    case "boolean":
      value = isAffirmative(message) ? "Yes" : message;
      break;
    case "time":
      value = extractTime(message) ?? message;
      break;
    case "number":
      value = extractNumber(message) ?? message;
      break;
    default:
      value = message.trim();
      break;
  }

  const updatedSlots = {
    ...state.slots,
    [currentSlot.id]: value
  };

  const nextIndex = slotIndex + 1;
  const completed = nextIndex >= scenario.slots.length;

  return {
    scenario,
    slotIndex: nextIndex,
    slots: updatedSlots,
    completed
  };
}

export function getNextAgentPrompt(state: AgentState): string {
  if (state.completed) {
    return formatTemplate(state.scenario.closingTemplate, state.slots);
  }

  const slot = state.scenario.slots[state.slotIndex];
  if (!slot) {
    return formatTemplate(state.scenario.closingTemplate, state.slots);
  }

  if (slot.id === "name" && !state.slots.name) {
    return state.scenario.opening;
  }

  const key = slot.question.includes("{")
    ? formatTemplate(slot.question, {
        ...state.slots,
        [slot.id]: state.slots[slot.id] ?? ""
      })
    : slot.question;

  return key;
}

export function isEscalationRequired(state: AgentState, message: string): boolean {
  if (!state.scenario.escalationMessage) return false;
  return /\b(agent|human|supervisor|manager|representative)\b/i.test(message);
}

export function buildSummary(state: AgentState): string {
  const { scenario, slots } = state;
  const summaries = scenario.slots
    .map((slot) => {
      if (!slots[slot.id]) return null;
      if (slot.summaryTemplate) {
        return formatTemplate(slot.summaryTemplate, {
          ...slots,
          value: slots[slot.id]
        });
      }
      return `${slot.label}: ${slots[slot.id]}`;
    })
    .filter(Boolean)
    .join("\n");

  return summaries || "No structured data captured yet.";
}

export function createMessage(
  role: AgentRole,
  content: string
): AgentMessage {
  const uuid =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2);
  return {
    id: `${role}-${uuid}`,
    role,
    content,
    timestamp: Date.now()
  };
}
