/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { OsWindow } from "@/components/os/OsWindow";
import { ShieldAlert, Sparkles, Activity } from "lucide-react";

interface AdvancedAnalysisProps {
  advancedAnalysis: any;
}

export default function AdvancedAnalysisSection({
  advancedAnalysis,
}: AdvancedAnalysisProps) {
  if (!advancedAnalysis) return null;

  const allYogas = [
    ...(advancedAnalysis.panch_mahapurusha || []).map((y: any) => ({
      ...y,
      type: "Panch Mahapurusha",
    })),
    ...(advancedAnalysis.dhana_yogas || []).map((y: any) => ({
      ...y,
      type: "Dhana Yoga",
    })),
    ...(advancedAnalysis.raja_yogas || []).map((y: any) => ({
      ...y,
      type: "Raja Yoga",
    })),
    ...(advancedAnalysis.viparita_raja_yogas || []).map((y: any) => ({
      ...y,
      type: "Viparita Raja Yoga",
    })),
    ...(advancedAnalysis.neecha_bhanga || []).map((y: any) => ({
      ...y,
      name: `Neecha Bhanga (${y.planet})`,
      description: y.reasons?.join("; "),
      type: "Neecha Bhanga",
    })),
    ...(advancedAnalysis.sun_yogas || []).map((y: any) => ({
      ...y,
      type: "Sun Yoga",
    })),
    ...(advancedAnalysis.moon_yogas || []).map((y: any) => ({
      ...y,
      type: "Moon Yoga",
    })),
    ...(advancedAnalysis.amala_yoga || []).map((y: any) => ({
      ...y,
      description: `Benefics in the 10th from Moon/Lagna: ${y.planets?.join(", ")}`,
      type: "Amala Yoga",
    })),
  ];

  const manglik = advancedAnalysis.manglik_dosha;
  const kaalSarp = advancedAnalysis.kaal_sarp_dosha;
  const sadeSati = advancedAnalysis.sade_sati;

  const getStrengthCellClass = (score: number) => {
    if (score >= 3) return "bg-[#002B6B] text-white";
    if (score >= 1) return "bg-[#00429D] text-white";
    if (score === 0) return "bg-[#DCE7F9] text-[#0D1117]";
    return "bg-white text-[#0D1117]";
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 mt-10">
      {/* Planetary Strength Matrix (Cobalt-to-White) */}
      <OsWindow
        title="PLANETARY-STRENGTHS.MATRIX"
        badge="SHADBALA / DIGNITY"
        variant="white"
      >
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-4 h-4 text-[#003F91]" />
          <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0D1117]">
            Cobalt Intensity Matrix — Higher Cobalt = Stronger Dignity
          </h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t-[1.5px] border-l-[1.5px] border-[#0D1117]">
          {advancedAnalysis.planet_strengths?.map((p: any, i: number) => {
            const cellStyle = getStrengthCellClass(Number(p.score || 0));
            const isDark = Number(p.score || 0) >= 1;
            return (
              <div
                key={i}
                className={`p-4 border-r-[1.5px] border-b-[1.5px] border-[#0D1117] flex flex-col justify-between gap-2 ${cellStyle}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold uppercase">
                    {p.planet}
                  </span>
                  <span
                    className={`px-2 py-0.5 font-mono text-xs font-bold border ${
                      p.score >= 0
                        ? isDark
                          ? "bg-white text-[#0E8A5F] border-white"
                          : "bg-[#ECFDF5] text-[#0E8A5F] border-[#0E8A5F]"
                        : "bg-[#FEF2F2] text-[#C82333] border-[#C82333]"
                    }`}
                  >
                    {p.score > 0 ? `+${p.score}` : p.score}
                  </span>
                </div>

                <p className="text-sm font-semibold">{p.disposition}</p>

                {p.factors?.length > 0 && (
                  <ul
                    className={`text-xs space-y-0.5 list-disc list-inside ${
                      isDark ? "text-white/85" : "text-slate-600"
                    }`}
                  >
                    {p.factors.map((f: string, idx: number) => (
                      <li key={idx}>{f}</li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </OsWindow>

      {/* Dosha Analysis Window */}
      <OsWindow
        title="DOSHA-DIAGNOSTICS.LOG"
        badge="3 CHECKS"
        variant="white"
      >
        <div className="flex items-center gap-2 mb-4">
          <ShieldAlert className="w-4 h-4 text-[#C97A00]" />
          <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0D1117]">
            Dosha & Affliction Verification
          </h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Manglik */}
          <div className="border-[1.5px] border-[#0D1117] bg-[#F5F6F8] p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-sm text-[#0D1117]">
                  Manglik Dosha
                </span>
                <span
                  className={`px-2 py-0.5 border font-mono text-[10px] font-bold uppercase ${
                    manglik?.is_manglik
                      ? "bg-[#FEF2F2] text-[#C82333] border-[#C82333]"
                      : "bg-[#ECFDF5] text-[#0E8A5F] border-[#0E8A5F]"
                  }`}
                >
                  {manglik?.is_manglik ? "Present" : "Clear"}
                </span>
              </div>
              {manglik?.is_manglik ? (
                <div className="text-xs text-slate-700 space-y-1.5">
                  <p>
                    Severity:{" "}
                    <strong className="text-[#C82333]">{manglik.severity}</strong>
                  </p>
                  {manglik.is_cancelled && (
                    <p className="text-[#0E8A5F] font-bold">
                      ✓ Cancelled / Neutralized in chart
                    </p>
                  )}
                  {manglik.detailed_description && (
                    <p className="text-slate-600">{manglik.detailed_description}</p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-600">
                  Mars placement does not trigger Kuja Dosha tension.
                </p>
              )}
            </div>
          </div>

          {/* Kaal Sarp */}
          <div className="border-[1.5px] border-[#0D1117] bg-[#F5F6F8] p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-sm text-[#0D1117]">
                  Kaal Sarp Dosha
                </span>
                <span
                  className={`px-2 py-0.5 border font-mono text-[10px] font-bold uppercase ${
                    kaalSarp?.is_present
                      ? "bg-[#FFFBEB] text-[#C97A00] border-[#C97A00]"
                      : "bg-[#ECFDF5] text-[#0E8A5F] border-[#0E8A5F]"
                  }`}
                >
                  {kaalSarp?.is_present ? "Present" : "Clear"}
                </span>
              </div>
              {kaalSarp?.is_present ? (
                <div className="text-xs text-slate-700 space-y-1.5">
                  <p>
                    Type:{" "}
                    <strong className="text-[#C97A00]">{kaalSarp.type}</strong>
                  </p>
                  {kaalSarp.detailed_description && (
                    <p className="text-slate-600">{kaalSarp.detailed_description}</p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-600">
                  Planets span outside the Rahu-Ketu nodal axis hem.
                </p>
              )}
            </div>
          </div>

          {/* Sade Sati */}
          <div className="border-[1.5px] border-[#0D1117] bg-[#F5F6F8] p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-sm text-[#0D1117]">
                  Sade Sati (Natal)
                </span>
                <span
                  className={`px-2 py-0.5 border font-mono text-[10px] font-bold uppercase ${
                    sadeSati?.is_active
                      ? "bg-[#FFFBEB] text-[#C97A00] border-[#C97A00]"
                      : "bg-[#ECFDF5] text-[#0E8A5F] border-[#0E8A5F]"
                  }`}
                >
                  {sadeSati?.is_active ? "Active" : "Clear"}
                </span>
              </div>
              {sadeSati?.is_active ? (
                <div className="text-xs text-slate-700 space-y-1.5">
                  <p>
                    Phase:{" "}
                    <strong className="text-[#003F91]">{sadeSati.phase}</strong>
                  </p>
                  {sadeSati.detailed_description && (
                    <p className="text-slate-600">{sadeSati.detailed_description}</p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-600">
                  Natal Saturn is not positioned in the 12th, 1st, or 2nd from Moon.
                </p>
              )}
            </div>
          </div>
        </div>
      </OsWindow>

      {/* Advanced Yogas */}
      {allYogas.length > 0 && (
        <OsWindow
          title="ADVANCED-YOGAS.BIN"
          badge={`${allYogas.length} FORMATIONS`}
          variant="white"
        >
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-[#003F91]" />
            <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0D1117]">
              Detected Raja, Dhana & Classical Formations
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allYogas.map((yoga: any, i: number) => (
              <div
                key={i}
                className="border-[1.5px] border-[#0D1117] bg-[#F5F6F8] p-4 space-y-2"
              >
                <div className="flex justify-between items-start gap-2">
                  <span className="font-bold text-sm text-[#003F91]">
                    {yoga.name}
                  </span>
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-[#003F91] text-white border border-[#0D1117] uppercase shrink-0">
                    {yoga.type}
                  </span>
                </div>
                {yoga.planet && (
                  <p className="font-mono text-xs text-[#0D1117]">
                    Catalyst: <strong>{yoga.planet}</strong>
                  </p>
                )}
                <p className="text-xs text-slate-700 leading-relaxed">
                  {yoga.description || yoga.detailed_description}
                </p>
                {yoga.detailed_description && yoga.description && (
                  <p className="text-[11px] text-slate-600 italic border-t border-[#E2E6EE] pt-2">
                    {yoga.detailed_description}
                  </p>
                )}
              </div>
            ))}
          </div>
        </OsWindow>
      )}
    </div>
  );
}
