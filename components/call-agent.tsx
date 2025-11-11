"use client";

import {
  type ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

import {
  type AgentMessage,
  type AgentScenario,
  createInitialState,
  createMessage,
  getNextAgentPrompt,
  integrateCallerReply,
  isEscalationRequired,
  scenarios,
  buildSummary
} from "@/lib/agent";

type RecognitionInstance =
  | (SpeechRecognition & { lang?: string })
  | (webkitSpeechRecognition & { lang?: string });

const recognitionFactory = () => {
  if (typeof window === "undefined") return null;
  const Rec =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!Rec) return null;
  const recognition: RecognitionInstance = new Rec();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = "en-US";
  return recognition;
};

export function CallAgent() {
  const [scenario, setScenario] = useState<AgentScenario>(scenarios[0]);
  const [agentState, setAgentState] = useState(() =>
    createInitialState(scenarios[0])
  );
  const [messages, setMessages] = useState<AgentMessage[]>(() => [
    createMessage("agent", scenarios[0].opening)
  ]);
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(false);
  const recognitionRef = useRef<RecognitionInstance | null>(null);
  const conversationRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (conversationRef.current) {
      conversationRef.current.scrollTop = conversationRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setSpeechEnabled("speechSynthesis" in window);
  }, []);

  useEffect(() => {
    if (!speechEnabled) return;
    const latest = messages[messages.length - 1];
    if (latest?.role !== "agent") return;
    const utterance = new SpeechSynthesisUtterance(latest.content);
    utterance.rate = 1;
    utterance.pitch = 1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }, [messages, speechEnabled]);

  const handleScenarioChange = useCallback(
    (nextScenario: AgentScenario) => {
      setScenario(nextScenario);
      const initial = createInitialState(nextScenario);
      setAgentState(initial);
      const intro = createMessage("agent", nextScenario.opening);
      setMessages([intro]);
    },
    []
  );

  const sendCallerMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      setMessages((prev) => [...prev, createMessage("caller", trimmed)]);

      setAgentState((prevState) => {
        const updatedState = integrateCallerReply(prevState, trimmed);
        const escalation =
          isEscalationRequired(prevState, trimmed) &&
          prevState.scenario.escalationMessage;

        const nextPrompt = getNextAgentPrompt(updatedState);
        setMessages((prevMsgs) => {
          const appended = [...prevMsgs];
          if (escalation) {
            appended.push(createMessage("system", prevState.scenario.escalationMessage!));
          }
          appended.push(createMessage("agent", nextPrompt));
          return appended;
        });
        return updatedState;
      });
    },
    []
  );

  const handleSubmit = useCallback(() => {
    sendCallerMessage(input);
    setInput("");
  }, [input, sendCallerMessage]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit]
  );

  useEffect(() => {
    recognitionRef.current = recognitionFactory();
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleVoiceInput = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    if (listening) {
      recognition.stop();
      setListening(false);
      return;
    }
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join(" ");
      setInput(transcript);
      setListening(false);
    };
    recognition.onerror = () => {
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
    };
    recognition.start();
    setListening(true);
  }, [listening]);

  const summary = useMemo(() => buildSummary(agentState), [agentState]);

  const handleInputChange = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => {
      setInput(event.target.value);
    },
    []
  );

  return (
    <div className="flex min-h-screen flex-col gap-6 p-6 lg:flex-row">
      <div className="flex-1 rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-brand-900/40 backdrop-blur">
        <header className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-white">Agentic Caller</h1>
            <p className="text-sm text-slate-300">
              A self-steering call agent that captures structured details and keeps
              the conversation flowing.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs uppercase tracking-wide text-slate-400">
              Scenario
            </label>
            <select
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 shadow-inner focus:border-brand-500 focus:outline-none"
              value={scenario.id}
              onChange={(event) => {
                const next = scenarios.find((s) => s.id === event.target.value);
                if (next) handleScenarioChange(next);
              }}
            >
              {scenarios.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </div>
        </header>

        <div
          ref={conversationRef}
          className="flex h-[55vh] flex-col gap-3 overflow-y-auto rounded-2xl bg-slate-950/70 p-4"
        >
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === "caller" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={[
                  "max-w-[80%] rounded-2xl px-4 py-3 text-sm shadow-lg",
                  message.role === "agent" && "bg-brand-500/20 text-brand-100",
                  message.role === "caller" && "bg-slate-800 text-slate-100",
                  message.role === "system" && "bg-amber-500/20 text-amber-100"
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <p className="font-medium capitalize text-xs text-slate-300">
                  {message.role}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-base leading-relaxed">
                  {message.content}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-3">
          <textarea
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Respond as the caller…"
            className="min-h-[110px] resize-none rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-base text-slate-100 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/60"
          />
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handleSubmit}
              className="rounded-full bg-brand-500 px-6 py-2 text-sm font-semibold text-white transition hover:bg-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-300"
            >
              Send
            </button>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <button
                type="button"
                disabled={!recognitionRef.current}
                onClick={toggleVoiceInput}
                className="flex items-center gap-2 rounded-full border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-brand-500 hover:text-brand-200 disabled:opacity-30"
              >
                <span
                  className={`inline-flex h-2 w-2 rounded-full ${
                    listening ? "bg-rose-500 animate-pulse" : "bg-slate-500"
                  }`}
                />
                {listening ? "Listening…" : "Voice Capture"}
              </button>
              {speechEnabled && (
                <span className="rounded-full bg-slate-800 px-3 py-1">
                  Agent voice enabled
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <aside className="w-full max-w-sm self-stretch rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg">
        <h2 className="text-xl font-semibold text-white">Call Brief</h2>
        <p className="mt-2 text-sm text-slate-300">{scenario.description}</p>

        <div className="mt-6">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            Structured Insights
          </h3>
          <pre className="mt-3 max-h-[240px] overflow-y-auto rounded-2xl bg-slate-950/80 p-4 text-xs leading-relaxed text-slate-200">
{summary}
          </pre>
        </div>

        <div className="mt-6 space-y-3 text-sm">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
            <h4 className="text-xs uppercase tracking-wide text-slate-400">
              Agent Strategy
            </h4>
            <p className="mt-2 text-slate-200">
              The agent collects slot-by-slot context using lightweight heuristics.
              Use the toggles above to try different industry call flows, or type
              “connect me to a human” to trigger an escalation hand-off.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
            <h4 className="text-xs uppercase tracking-wide text-slate-400">
              Tips
            </h4>
            <ul className="mt-2 space-y-1 text-slate-200">
              <li>• Speak or type naturally; the agent adapts each prompt.</li>
              <li>• Try leading with objections to test recovery scripts.</li>
              <li>• Review the structured output for CRM-ready summaries.</li>
            </ul>
          </div>
        </div>
      </aside>
    </div>
  );
}
