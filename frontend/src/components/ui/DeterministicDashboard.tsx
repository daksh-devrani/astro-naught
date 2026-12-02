/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Share2,
  Check,
  X,
} from "lucide-react";
import { OsWindow } from "@/components/os/OsWindow";
import { OsButton } from "@/components/os/OsButton";
import { apiPost } from "@/lib/api";

interface DeterministicDashboardProps {
  eventSynthesis: Record<string, any>;
  chartData?: any;
  formData?: any;
  isSharedView?: boolean;
}

export default function DeterministicDashboard({
  eventSynthesis,
  chartData,
  formData,
  isSharedView = false,
}: DeterministicDashboardProps) {
  const [isSharing, setIsSharing] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [explainingTopic, setExplainingTopic] = useState<string | null>(null);
  const [explanationResult, setExplanationResult] = useState<string | null>(
    null
  );

  if (!eventSynthesis) return null;

  const handleExplain = async (topic: string, context: string) => {
    setExplainingTopic(topic);
    setExplanationResult(null);
    try {
      const data = await apiPost("/api/v1/explain", { topic, context });
      setExplanationResult(data.explanation);
    } catch (err: any) {
      setExplanationResult(
        err?.message ||
          "The AI Translator is offline right now. Configure GEMINI_API_KEY or GROQ_API_KEY on backend."
      );
    }
  };

  const handleShare = async () => {
    setIsSharing(true);
    setShareError(null);
    try {
      const payloadType = chartData ? "single" : "synthesis";
      const resultPayload = chartData
        ? { chartData, eventSynthesis }
        : { eventSynthesis };

      const data = await apiPost("/api/v1/share", {
        type: payloadType,
        input_payload: formData || {},
        result_payload: resultPayload,
      });

      const shareUrl = `${window.location.origin}/r/${data.short_code}`;
      await navigator.clipboard.writeText(shareUrl);
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 3500);
    } catch (err: any) {
      setShareError(err?.message || "Failed to create share link.");
    } finally {
      setIsSharing(false);
    }
  };

  const getConfidenceBadge = (score: number) => {
    const pct = Math.round((score || 0) * 100);
    if (score >= 0.8) {
      return {
        pct,
        cls: "bg-[#ECFDF5] text-[#0E8A5F] border-[#0E8A5F]",
      };
    }
    if (score >= 0.5) {
      return {
        pct,
        cls: "bg-[#FFFBEB] text-[#C97A00] border-[#C97A00]",
      };
    }
    return {
      pct,
      cls: "bg-[#FEF2F2] text-[#C82333] border-[#C82333]",
    };
  };

  return (
    <section className="w-full max-w-6xl mx-auto space-y-6 mt-12">
      {/* Header Bar */}
      <div className="border-[1.5px] border-[#0D1117] bg-[#003F91] text-white p-5 sm:p-6 shadow-[4px_4px_0px_#0D1117] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-white/80">
            EVENT SYNTHESIZER · VEDIC + KP + DASHA FUSION
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2 mt-0.5">
            <Sparkles className="w-6 h-6" />
            Deterministic Life Synthesis
          </h2>
        </div>

        {!isSharedView && (
          <div className="flex flex-col items-start sm:items-end gap-1">
            <OsButton
              variant={shareSuccess ? "emerald" : "secondary"}
              size="sm"
              onClick={handleShare}
              disabled={isSharing}
            >
              {isSharing ? (
                "Generating Link..."
              ) : shareSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Link Copied!
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" /> Share Blueprint
                </>
              )}
            </OsButton>
            {shareError && (
              <span className="font-mono text-[10px] text-[#FEF2F2]">
                {shareError}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Topic Windows */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {Object.entries(eventSynthesis).map(
          ([key, event]: [string, any], index: number) => {
            const badge = getConfidenceBadge(event.confidence_score);
            return (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <OsWindow
                  title={`TOPIC://${key.toUpperCase()}`}
                  badge={`${badge.pct}% CONF`}
                  variant="white"
                  className="h-full"
                  bodyClassName="flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-xl font-bold text-[#0D1117]">
                        {event.topic || key.replace(/_/g, " ")}
                      </h3>
                      <span
                        className={`px-2.5 py-1 border font-mono text-[11px] font-bold uppercase shrink-0 ${badge.cls}`}
                      >
                        {badge.pct}% Confidence
                      </span>
                    </div>

                    {/* Reasoning */}
                    {event.reasoning && event.reasoning.length > 0 && (
                      <div className="border-[1.5px] border-[#0D1117] bg-[#F5F6F8] p-3.5 space-y-2">
                        <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-[#003F91]">
                          <CheckCircle className="w-3.5 h-3.5" />
                          Strengths & Indicators
                        </div>
                        <ul className="space-y-1.5">
                          {event.reasoning.map((r: string, i: number) => (
                            <li
                              key={i}
                              className="text-xs sm:text-sm text-[#0D1117] flex items-start gap-2"
                            >
                              <span className="font-mono text-[#003F91] font-bold">
                                ■
                              </span>
                              <span className="leading-relaxed">{r}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Path A & Path B */}
                    {event.path_a && (
                      <div className="border-[1.5px] border-[#0E8A5F] bg-[#ECFDF5] p-3.5 space-y-1">
                        <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-[#0E8A5F]">
                          <TrendingUp className="w-3.5 h-3.5" /> Ideal Path
                        </div>
                        <p className="text-xs sm:text-sm text-[#0D1117] leading-relaxed">
                          {event.path_a}
                        </p>
                      </div>
                    )}

                    {event.path_b && (
                      <div className="border-[1.5px] border-[#C82333] bg-[#FEF2F2] p-3.5 space-y-1">
                        <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-[#C82333]">
                          <AlertTriangle className="w-3.5 h-3.5" /> Pitfalls to Avoid
                        </div>
                        <p className="text-xs sm:text-sm text-[#0D1117] leading-relaxed">
                          {event.path_b}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 pt-2 border-t border-[#E2E6EE]">
                    <OsButton
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        handleExplain(
                          event.topic || key,
                          event.reasoning?.join(" ") || ""
                        )
                      }
                      className="w-full"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#003F91]" />
                      Explain This Plainly
                    </OsButton>

                    {event.technical_details && (
                      <p className="font-mono text-[10px] text-slate-600 uppercase tracking-tight">
                        DATA: {event.technical_details} | KP:{" "}
                        {event.kp_verdict || "EVALUATED"}
                      </p>
                    )}
                  </div>
                </OsWindow>
              </motion.div>
            );
          }
        )}
      </div>

      {/* Retro-OS Explanation Modal */}
      <AnimatePresence>
        {explainingTopic && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#0D1117]/70 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 12 }}
              className="w-full max-w-lg"
            >
              <OsWindow
                title={`AI-TRANSLATOR://${explainingTopic.toUpperCase()}`}
                variant="white"
                stacked
                headerRight={
                  <button
                    type="button"
                    onClick={() => setExplainingTopic(null)}
                    className="p-1 hover:bg-[#E8EFFA] border border-[#0D1117] cursor-pointer"
                    aria-label="Close modal"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                }
              >
                {!explanationResult ? (
                  <div className="flex flex-col items-center justify-center py-10 gap-3">
                    <div className="w-7 h-7 border-[3px] border-[#003F91] border-t-transparent rounded-full animate-spin" />
                    <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#003F91]">
                      Translating celestial math...
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="border-[1.5px] border-[#0D1117] bg-[#F5F6F8] p-4 text-sm sm:text-base leading-relaxed text-[#0D1117]">
                      {explanationResult}
                    </div>
                    <div className="flex justify-end">
                      <OsButton
                        variant="primary"
                        size="sm"
                        onClick={() => setExplainingTopic(null)}
                      >
                        Close Window
                      </OsButton>
                    </div>
                  </div>
                )}
              </OsWindow>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
