"use client";

import { useState, useRef, useEffect, type ReactNode } from "react";
import Link from "next/link";
import {
  Send,
  User,
  Bot,
  BrainCircuit,
  Trash2,
  Save,
  Sparkles,
  Layers,
  Clock,
  Compass,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Check,
} from "lucide-react";
import { OsNavbar } from "@/components/os/OsNavbar";
import { OsWindow } from "@/components/os/OsWindow";
import { OsButton } from "@/components/os/OsButton";
import { useUser } from "@/context/UserContext";
import { apiPost, toBirthDataPayload } from "@/lib/api";

interface AgentTraceItem {
  agent_id?: string;
  name: string;
  role?: string;
  focus?: string;
  verdict?: string;
  key_findings?: string[] | string;
  confidence?: number | string;
}

interface OracleApiResponse {
  answer: string;
  updated_summary?: string;
  intent_detected?: string;
  synthesis_mode?: string;
  agent_trace?: AgentTraceItem[];
}

interface Message {
  role: "user" | "oracle";
  content: string;
  intent_detected?: string;
  synthesis_mode?: string;
  agent_trace?: AgentTraceItem[];
}

const SUGGESTED_INQUIRIES = [
  {
    label: "Marriage Timing Window",
    prompt: "When will I likely meet my life partner or get married?",
  },
  {
    label: "Career Shift & Relief",
    prompt: "Why is my career feeling so stuck right now and when will it shift?",
  },
  {
    label: "Mental Peace & Transits",
    prompt: "Why am I experiencing restlessness lately and what transits are active?",
  },
  {
    label: "Wealth & Dasha Outlook",
    prompt: "What does my current Vimshottari Dasha say about wealth and stability?",
  },
];

function getSpecialistIcon(agent: AgentTraceItem) {
  const key = `${agent.agent_id || ""} ${agent.name}`.toLowerCase();
  if (key.includes("kp") || key.includes("sub-lord")) return Compass;
  if (key.includes("chronos") || key.includes("dasha") || key.includes("transit"))
    return Clock;
  if (key.includes("remedy") || key.includes("chakra")) return ShieldCheck;
  return Layers;
}

function getSpecialistShortName(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("parashari")) return "Parashari & Jaimini";
  if (lower.includes("kp")) return "KP Sub-Lord";
  if (lower.includes("chronos") || lower.includes("dasha")) return "Chronos Dasha";
  if (lower.includes("remedy") || lower.includes("chakra")) return "Remedy & Chakra";
  return name;
}

function getVerdictBadgeStyle(verdict?: string): string {
  const v = (verdict || "").toUpperCase();
  if (
    v.includes("FAVOR") ||
    v.includes("STRONG") ||
    v.includes("YES") ||
    v.includes("SUPPORT") ||
    v.includes("ACTIVE")
  ) {
    return "bg-[#0E8A5F] text-white border-[#0D1117]";
  }
  if (
    v.includes("CAUTION") ||
    v.includes("DELAY") ||
    v.includes("CHALLENG") ||
    v.includes("FRICTION") ||
    v.includes("BLOCK")
  ) {
    return "bg-[#C82333] text-white border-[#0D1117]";
  }
  if (v.includes("MIXED") || v.includes("TRANSIT") || v.includes("MODERATE")) {
    return "bg-[#C97A00] text-white border-[#0D1117]";
  }
  return "bg-[#003F91] text-white border-[#0D1117]";
}

function formatConfidence(confidence?: number | string): string | null {
  if (confidence === undefined || confidence === null || confidence === "")
    return null;
  const num = Number(confidence);
  if (!Number.isFinite(num)) return String(confidence);
  const pct = num <= 1 ? Math.round(num * 100) : Math.round(num);
  return `${pct}%`;
}

function renderInlineFormatting(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[#0D1117]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderMessageContent(content: string, isUser: boolean) {
  const lines = content.split("\n");
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("### ") || trimmed.startsWith("## ")) {
      const heading = trimmed.replace(/^#{2,3}\s+/, "");
      return (
        <h4
          key={idx}
          className={`font-mono text-xs sm:text-sm font-extrabold uppercase tracking-wider mt-4 mb-2 pb-1 border-b-[1.5px] ${
            isUser
              ? "text-white border-white/30"
              : "text-[#003F91] border-[#E2E6EE]"
          }`}
        >
          {heading}
        </h4>
      );
    }
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      return (
        <li
          key={idx}
          className={`ml-4 list-disc my-1 leading-relaxed ${
            isUser ? "text-white/95" : "text-[#0D1117]"
          }`}
        >
          {renderInlineFormatting(trimmed.slice(2))}
        </li>
      );
    }
    if (!trimmed) {
      return <div key={idx} className="h-2" />;
    }
    return (
      <p
        key={idx}
        className={`my-1.5 leading-relaxed ${
          isUser ? "text-white" : "text-[#0D1117]"
        }`}
      >
        {renderInlineFormatting(line)}
      </p>
    );
  });
}

export default function OraclePage() {
  const { primaryProfile } = useUser();

  const [messages, setMessages] = useState<Message[]>([
    {
      role: "oracle",
      content:
        "Namaste. I am the Multi-Agent Celestial Council of Astro-Naught. Speak openly of your career, relationships, timing, or inner storms. Four deterministic specialists — Parashari & Jaimini, KP Sub-Lord, Chronos Dasha/Transits, and Remedy Counsel — deliberate on your chart before answering.",
    },
  ]);

  const [summary, setSummary] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("astro_summary") || "";
    }
    return "";
  });
  const [draftSummary, setDraftSummary] = useState<string>("");
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [dossierSavedBanner, setDossierSavedBanner] = useState(false);
  const [selectedTraceByMsg, setSelectedTraceByMsg] = useState<
    Record<number, number | "ALL" | null>
  >({});

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const openDossierModal = () => {
    setDraftSummary(summary);
    setDossierSavedBanner(false);
    setShowSummaryModal(true);
  };

  const saveMemory = () => {
    const cleaned = draftSummary.trim();
    setSummary(cleaned);
    if (typeof window !== "undefined") {
      if (cleaned) {
        localStorage.setItem("astro_summary", cleaned);
      } else {
        localStorage.removeItem("astro_summary");
      }
    }
    setDossierSavedBanner(true);
    setTimeout(() => setDossierSavedBanner(false), 2500);
  };

  const clearMemory = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("astro_summary");
    }
    setSummary("");
    setDraftSummary("");
    setMessages([
      {
        role: "oracle",
        content:
          "The cosmic dossier has been cleared. What life situation or planetary cycle would you like the Council to inspect today?",
      },
    ]);
    setSelectedTraceByMsg({});
    setShowSummaryModal(false);
  };

  const handleSend = async (customPrompt?: string) => {
    const textToSend = (customPrompt ?? input).trim();
    if (!textToSend || !primaryProfile || isTyping) return;
    if (textToSend.length < 3) return;

    const updatedHistory: Message[] = [
      ...messages,
      { role: "user", content: textToSend },
    ];
    setMessages(updatedHistory);
    setInput("");
    setIsTyping(true);

    try {
      const cleanPerson = toBirthDataPayload(primaryProfile);
      const historyPayload = updatedHistory.slice(-6).map((m) => ({
        role: m.role,
        content: m.content.slice(0, 1950),
      }));

      const data = await apiPost<OracleApiResponse>("/api/v1/oracle", {
        person: cleanPerson,
        question: textToSend.slice(0, 500),
        history: historyPayload,
        summary,
      });

      const newMsgIndex = updatedHistory.length;
      setMessages((prev) => [
        ...prev,
        {
          role: "oracle",
          content: data.answer,
          intent_detected: data.intent_detected,
          synthesis_mode: data.synthesis_mode,
          agent_trace: Array.isArray(data.agent_trace) ? data.agent_trace : undefined,
        },
      ]);

      // Automatically surface the first specialist tab when trace arrives so it's immediately inspectable or collapsible.
      if (Array.isArray(data.agent_trace) && data.agent_trace.length > 0) {
        setSelectedTraceByMsg((prev) => ({
          ...prev,
          [newMsgIndex]: 0,
        }));
      }

      if (data.updated_summary !== undefined && data.updated_summary !== null) {
        setSummary(data.updated_summary);
        if (typeof window !== "undefined") {
          localStorage.setItem("astro_summary", data.updated_summary);
        }
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to reach the Astro-Naught Oracle endpoint.";
      setMessages((prev) => [
        ...prev,
        {
          role: "oracle",
          content: `### Connection Advisory\nPlanetary telemetry could not be synthesized (${msg}). Verify your backend server and API key / Ollama status and try again.`,
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const toggleSpecialist = (msgIdx: number, agentIdx: number) => {
    setSelectedTraceByMsg((prev) => {
      const current = prev[msgIdx];
      if (current === agentIdx) {
        return { ...prev, [msgIdx]: null };
      }
      return { ...prev, [msgIdx]: agentIdx };
    });
  };

  const toggleExpandAllTrace = (msgIdx: number) => {
    setSelectedTraceByMsg((prev) => ({
      ...prev,
      [msgIdx]: prev[msgIdx] === "ALL" ? null : "ALL",
    }));
  };

  if (!primaryProfile) {
    return (
      <main className="min-h-screen bg-[#F5F6F8] bg-blueprint-grid text-[#0D1117] flex flex-col">
        <OsNavbar currentPath="/oracle" pageLabel="astro-naught.os/oracle" />
        <div className="flex-1 flex items-center justify-center p-4">
          <OsWindow
            title="ORACLE-COUNCIL.AUTH"
            badge="PROFILE REQUIRED"
            variant="white"
            stacked
            className="max-w-lg w-full"
          >
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-[#0D1117]">
                Initialize Your Natal Chart First
              </h2>
              <p className="text-sm text-[#0D1117]/80 leading-relaxed">
                The Multi-Agent Celestial Council requires an active natal profile
                to compute your Vimshottari Dasha, KP cusps, and live transits.
              </p>
              <Link href="/" className="inline-block">
                <OsButton variant="cobalt" size="md">
                  Compute Birth Chart →
                </OsButton>
              </Link>
            </div>
          </OsWindow>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen h-screen bg-[#F5F6F8] bg-blueprint-grid text-[#0D1117] flex flex-col overflow-hidden">
      <OsNavbar currentPath="/oracle" pageLabel="astro-naught.os/oracle" />

      {/* Console Sub-Header Strip */}
      <div className="w-full bg-white border-b-[1.5px] border-[#0D1117] shrink-0">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-2.5 py-1 bg-[#003F91] text-white font-mono text-[11px] font-bold uppercase tracking-wider border border-[#0D1117]">
              COUNCIL CONSOLE
            </span>
            <span className="font-mono text-xs font-bold text-[#0D1117]">
              Seeker: {primaryProfile.name}
            </span>
            <span className="hidden sm:inline font-mono text-[11px] text-[#0E8A5F] font-bold">
              ● 4-Specialist Deliberation Active
            </span>
          </div>

          <OsButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={openDossierModal}
          >
            <BrainCircuit className="w-3.5 h-3.5 text-[#003F91]" />
            <span>Cosmic Memory</span>
            {summary && (
              <span
                className="w-2 h-2 rounded-full bg-[#0E8A5F] border border-[#0D1117]"
                title="Dossier memory active"
              />
            )}
          </OsButton>
        </div>
      </div>

      {/* Scrollable Retro-OS Console Messages */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-5">
        <div className="max-w-5xl mx-auto space-y-5 pb-6">
          {messages.map((msg, idx) => {
            const isUser = msg.role === "user";
            const trace = msg.agent_trace || [];
            const hasTrace = !isUser && (trace.length > 0 || msg.intent_detected || msg.synthesis_mode);
            const expandedSelection = selectedTraceByMsg[idx];

            return (
              <div
                key={idx}
                className={`flex ${isUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`w-full max-w-[95%] sm:max-w-[86%] border-[1.5px] border-[#0D1117] overflow-hidden ${
                    isUser
                      ? "bg-[#00429D] text-white shadow-[4px_4px_0px_#001B44]"
                      : "bg-white text-[#0D1117] shadow-[4px_4px_0px_#0D1117]"
                  }`}
                >
                  {/* Retro Window Titlebar on each Console Bubble */}
                  <div
                    className={`px-3.5 py-2 border-b-[1.5px] border-[#0D1117] flex flex-wrap items-center justify-between gap-2 ${
                      isUser ? "bg-[#002B6B] text-white" : "bg-[#F5F6F8] text-[#0D1117]"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1" aria-hidden="true">
                        <span
                          className={`w-2 h-2 rounded-full border ${
                            isUser ? "border-white/80" : "border-[#0D1117]"
                          }`}
                        />
                        <span
                          className={`w-2 h-2 rounded-full border ${
                            isUser ? "border-white/80" : "border-[#0D1117]"
                          }`}
                        />
                        <span
                          className={`w-2 h-2 rounded-full border ${
                            isUser ? "border-white/80" : "border-[#0D1117]"
                          }`}
                        />
                      </div>
                      {isUser ? (
                        <User className="w-3.5 h-3.5 text-white" />
                      ) : (
                        <Bot className="w-3.5 h-3.5 text-[#003F91]" />
                      )}
                      <span className="font-mono text-[11px] font-bold uppercase tracking-wider">
                        {isUser
                          ? `QUERENT // ${primaryProfile.name}`
                          : "CELESTIAL COUNCIL // ASTRO-ORACLE"}
                      </span>
                    </div>

                    {!isUser && (msg.intent_detected || msg.synthesis_mode) && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {msg.intent_detected && (
                          <span className="px-2 py-0.5 bg-[#003F91] text-white font-mono text-[10px] font-bold uppercase border border-[#0D1117]">
                            {msg.intent_detected}
                          </span>
                        )}
                        {msg.synthesis_mode && (
                          <span className="px-2 py-0.5 bg-white text-[#0D1117] font-mono text-[10px] font-bold uppercase border border-[#0D1117]">
                            {msg.synthesis_mode}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Multi-Agent Council Deliberation Trace Strip */}
                  {hasTrace && trace.length > 0 && (
                    <div className="bg-[#E8EFFA] border-b-[1.5px] border-[#0D1117] p-3 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#003F91] flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          Council Deliberation Trace ({trace.length} Specialists)
                        </span>

                        <OsButton
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => toggleExpandAllTrace(idx)}
                          className="py-1 px-2 text-[10px]"
                        >
                          {expandedSelection === "ALL" ? (
                            <>
                              <ChevronUp className="w-3 h-3" /> Collapse All
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-3 h-3" /> Inspect All
                            </>
                          )}
                        </OsButton>
                      </div>

                      {/* 4 Specialist Chips */}
                      <div className="flex flex-wrap gap-2">
                        {trace.map((agent, aIdx) => {
                          const Icon = getSpecialistIcon(agent);
                          const isSelected =
                            expandedSelection === "ALL" ||
                            expandedSelection === aIdx;
                          const confStr = formatConfidence(agent.confidence);

                          return (
                            <button
                              key={`${agent.agent_id || agent.name}-${aIdx}`}
                              type="button"
                              onClick={() => toggleSpecialist(idx, aIdx)}
                              className={`px-2.5 py-1.5 border-[1.5px] border-[#0D1117] font-mono text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                                isSelected
                                  ? "bg-[#003F91] text-white shadow-[2px_2px_0px_#0D1117]"
                                  : "bg-white text-[#0D1117] hover:bg-[#DCE7F9]"
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5 shrink-0" />
                              <span>{getSpecialistShortName(agent.name)}</span>
                              {agent.verdict && (
                                <span
                                  className={`px-1.5 py-0.5 text-[9px] uppercase border ${
                                    isSelected
                                      ? "bg-white text-[#003F91] border-white"
                                      : getVerdictBadgeStyle(agent.verdict)
                                  }`}
                                >
                                  {agent.verdict}
                                </span>
                              )}
                              {confStr && (
                                <span className="opacity-80 text-[10px]">
                                  {confStr}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Expanded Specialist Card(s) */}
                      {expandedSelection !== null &&
                        expandedSelection !== undefined && (
                          <div
                            className={`grid gap-3 ${
                              expandedSelection === "ALL"
                                ? "grid-cols-1 md:grid-cols-2"
                                : "grid-cols-1"
                            }`}
                          >
                            {trace.map((agent, aIdx) => {
                              if (
                                expandedSelection !== "ALL" &&
                                expandedSelection !== aIdx
                              ) {
                                return null;
                              }

                              const findings = Array.isArray(agent.key_findings)
                                ? agent.key_findings
                                : agent.key_findings
                                ? [agent.key_findings]
                                : [];
                              const confStr = formatConfidence(agent.confidence);

                              return (
                                <div
                                  key={`detail-${agent.agent_id || aIdx}`}
                                  className="bg-white border-[1.5px] border-[#0D1117] p-3 shadow-[2px_2px_0px_#0D1117] space-y-2"
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E2E6EE] pb-2">
                                    <div>
                                      <h5 className="font-mono text-xs font-extrabold uppercase text-[#003F91]">
                                        {agent.name}
                                      </h5>
                                      {(agent.role || agent.focus) && (
                                        <p className="font-mono text-[10px] text-slate-600 mt-0.5">
                                          {[agent.role, agent.focus]
                                            .filter(Boolean)
                                            .join(" · ")}
                                        </p>
                                      )}
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                      {agent.verdict && (
                                        <span
                                          className={`px-2 py-0.5 font-mono text-[10px] font-bold uppercase border ${getVerdictBadgeStyle(
                                            agent.verdict
                                          )}`}
                                        >
                                          {agent.verdict}
                                        </span>
                                      )}
                                      {confStr && (
                                        <span className="px-2 py-0.5 bg-[#F5F6F8] border border-[#0D1117] font-mono text-[10px] font-bold text-[#0D1117]">
                                          {confStr}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {findings.length > 0 ? (
                                    <ul className="space-y-1 text-xs text-[#0D1117]">
                                      {findings.map((finding, fIdx) => (
                                        <li
                                          key={fIdx}
                                          className="flex items-start gap-1.5 leading-snug"
                                        >
                                          <span className="font-mono font-bold text-[#003F91]">
                                            ▸
                                          </span>
                                          <span>{finding}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  ) : (
                                    <p className="font-mono text-[11px] text-slate-500">
                                      No specialist findings emitted.
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                    </div>
                  )}

                  {/* Message Content Body */}
                  <div className="p-4 sm:p-5 text-sm sm:text-base">
                    {renderMessageContent(msg.content, isUser)}
                  </div>
                </div>
              </div>
            );
          })}

          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-white border-[1.5px] border-[#0D1117] shadow-[4px_4px_0px_#0D1117] p-4 flex items-center gap-3">
                <div className="w-4 h-4 border-2 border-[#003F91] border-t-transparent rounded-full animate-spin" />
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#003F91]">
                  4 Specialists Deliberating (Parashari, KP, Dasha, Remedies)...
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Bottom Suggested Inquiries & Console Input Dock */}
      <div className="w-full bg-white border-t-[2px] border-[#0D1117] shrink-0 px-3 sm:px-6 py-3">
        <div className="max-w-5xl mx-auto space-y-2.5">
          {/* Quick Suggested Queries Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {SUGGESTED_INQUIRIES.map((chip) => (
              <button
                key={chip.label}
                type="button"
                disabled={isTyping}
                onClick={() => handleSend(chip.prompt)}
                className="px-3 py-1.5 bg-[#F5F6F8] hover:bg-[#E8EFFA] border-[1.5px] border-[#0D1117] font-mono text-[11px] font-bold text-[#0D1117] shrink-0 cursor-pointer transition-colors disabled:opacity-50"
              >
                + {chip.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask the Celestial Council (e.g., When does my career momentum peak?)"
              className="flex-1 bg-[#F5F6F8] border-[1.5px] border-[#0D1117] px-3.5 py-2.5 font-sans text-sm sm:text-base text-[#0D1117] placeholder:text-slate-500 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#003F91]"
            />
            <OsButton
              type="submit"
              variant="cobalt"
              size="md"
              disabled={isTyping || input.trim().length < 3}
              className="shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Consult</span>
            </OsButton>
          </form>
        </div>
      </div>

      {/* Cosmic Memory / Client Dossier Retro-OS Modal */}
      {showSummaryModal && (
        <div
          className="fixed inset-0 bg-[#0D1117]/60 backdrop-blur-[2px] z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Cosmic Memory Client Dossier"
        >
          <OsWindow
            title="CLIENT-DOSSIER.MEM"
            badge="COSMIC MEMORY"
            variant="white"
            stacked
            className="max-w-xl w-full"
          >
            <div className="space-y-4">
              <p className="font-mono text-xs text-[#0D1117]/80 leading-relaxed">
                This rolling astrological dossier persists across Oracle turns so
                the 4-Agent Council remembers your ongoing life context, past
                predictions, and core questions.
              </p>

              <textarea
                rows={7}
                value={draftSummary}
                onChange={(e) => setDraftSummary(e.target.value)}
                placeholder="No prior history recorded yet. Type notes or let the Oracle compact your consultation history automatically..."
                className="w-full bg-[#F5F6F8] border-[1.5px] border-[#0D1117] p-3 font-mono text-xs text-[#0D1117] leading-relaxed focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#003F91]"
              />

              {dossierSavedBanner && (
                <div className="bg-[#E8F7F1] border border-[#0E8A5F] px-3 py-1.5 font-mono text-xs font-bold text-[#0E8A5F] flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  Client dossier updated in local memory.
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t-[1.5px] border-[#E2E6EE]">
                <OsButton
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={clearMemory}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear Memory
                </OsButton>

                <div className="flex items-center gap-2">
                  <OsButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowSummaryModal(false)}
                  >
                    Close
                  </OsButton>
                  <OsButton
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={saveMemory}
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save
                  </OsButton>
                </div>
              </div>
            </div>
          </OsWindow>
        </div>
      )}
    </main>
  );
}
