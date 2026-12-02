/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { Info, CheckCircle2, XCircle, Compass } from "lucide-react";
import { OsWindow } from "@/components/os/OsWindow";

interface KPDataSectionProps {
  kpAnalysis: any;
  chartData: any;
}

export default function KPDataSection({
  kpAnalysis,
  chartData,
}: KPDataSectionProps) {
  if (!kpAnalysis || !chartData) return null;

  const significators = kpAnalysis.significators || {};
  const cusps = kpAnalysis.cusps || {};
  const planets = chartData.planets || {};
  const promises = kpAnalysis.promise_analysis || {};
  const rulingPlanets = kpAnalysis.ruling_planets || {};

  const promiseEntries = Object.entries(promises);

  const getSignificatorDensityStyle = (sigs: any) => {
    const count =
      (sigs.L1?.length || 0) +
      (sigs.L2?.length || 0) +
      (sigs.L3?.length || 0) +
      (sigs.L4?.length || 0);
    if (count >= 6) return "bg-[#003F91] text-white";
    if (count >= 4) return "bg-[#DCE7F9] text-[#0D1117]";
    return "bg-white text-[#0D1117]";
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 mt-8">
      {/* Header Banner */}
      <div className="border-[1.5px] border-[#0D1117] bg-[#003F91] text-white p-5 shadow-[4px_4px_0px_#0D1117] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-white/80">
            KRISHNAMURTI PADDHATI · STELLAR SUB-LORD ARCHITECTURE
          </p>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight mt-0.5">
            KP Astrology Engine
          </h3>
        </div>
        <span className="px-3 py-1 bg-white text-[#003F91] font-mono text-xs font-bold uppercase border border-[#0D1117] self-start sm:self-center">
          PLACIDUS CUSPS
        </span>
      </div>

      {/* Ruling Planets Strip */}
      {rulingPlanets && rulingPlanets.day_lord && (
        <OsWindow
          title="RULING-PLANETS.SYS"
          badge="5 DIVINE WITNESSES"
          variant="white"
        >
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: "Day Lord", val: rulingPlanets.day_lord },
              { label: "Moon Sign Lord", val: rulingPlanets.moon_sign_lord },
              { label: "Moon Star Lord", val: rulingPlanets.moon_star_lord },
              { label: "Lagna Sign Lord", val: rulingPlanets.lagna_sign_lord },
              { label: "Lagna Star Lord", val: rulingPlanets.lagna_star_lord },
            ].map((item) => (
              <div
                key={item.label}
                className="p-3 border-[1.5px] border-[#0D1117] bg-[#F5F6F8] flex flex-col justify-between"
              >
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-600">
                  {item.label}
                </span>
                <span className="font-mono text-sm sm:text-base font-bold text-[#003F91] mt-1">
                  {item.val || "—"}
                </span>
              </div>
            ))}
          </div>

          {rulingPlanets.unique_ruling_planets?.length > 0 && (
            <div className="mt-4 pt-3 border-t border-[#E2E6EE] flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-bold uppercase text-[#0D1117] mr-1">
                Active Filter Set:
              </span>
              {rulingPlanets.unique_ruling_planets.map((p: string) => (
                <span
                  key={p}
                  className="px-2.5 py-0.5 bg-[#003F91] text-white font-mono text-xs font-bold border border-[#0D1117]"
                >
                  {p}
                </span>
              ))}
            </div>
          )}
        </OsWindow>
      )}

      {/* KP Cusp Promise Cards */}
      {promiseEntries.length > 0 && (
        <OsWindow
          title="KP-PROMISE-MATRIX.BIN"
          badge={`${promiseEntries.length} QUERIES`}
          variant="white"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {promiseEntries.map(([queryKey, qData]: [string, any]) => {
              const isPromised = Boolean(qData.is_promised);
              return (
                <div
                  key={queryKey}
                  className="border-[1.5px] border-[#0D1117] bg-[#F5F6F8] p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h4 className="font-bold text-sm text-[#0D1117] capitalize">
                        {qData.title || queryKey.replace(/_/g, " ")}
                      </h4>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 border font-mono text-[10px] font-bold uppercase shrink-0 ${
                          isPromised
                            ? "bg-[#ECFDF5] text-[#0E8A5F] border-[#0E8A5F]"
                            : "bg-[#FEF2F2] text-[#C82333] border-[#C82333]"
                        }`}
                      >
                        {isPromised ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <XCircle className="w-3 h-3" />
                        )}
                        {qData.strength || (isPromised ? "Promised" : "Denied")}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed mb-3">
                      {qData.verdict || qData.cusp_reading}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#E2E6EE] flex flex-wrap gap-2 font-mono text-[10px]">
                    <span className="px-1.5 py-0.5 bg-[#ECFDF5] text-[#0E8A5F] border border-[#0E8A5F]/40">
                      + Houses:{" "}
                      {qData.favorable_connections?.length
                        ? qData.favorable_connections.join(", ")
                        : "None"}
                    </span>
                    <span className="px-1.5 py-0.5 bg-[#FEF2F2] text-[#C82333] border border-[#C82333]/40">
                      - Houses:{" "}
                      {qData.unfavorable_connections?.length
                        ? qData.unfavorable_connections.join(", ")
                        : "None"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </OsWindow>
      )}

      {/* 4-Level Significators Cobalt Matrix Table */}
      <OsWindow
        title="4-FOLD-SIGNIFICATORS.MATRIX"
        badge="L1 → L4 HIERARCHY"
        variant="white"
        showScrollbar
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse border-[1.5px] border-[#0D1117]">
            <thead>
              <tr className="bg-[#003F91] text-white font-mono text-[11px] uppercase tracking-wider">
                <th className="py-3 px-3 border-r border-b border-[#0D1117]">
                  House
                </th>
                <th className="py-3 px-3 border-r border-b border-[#0D1117]">
                  L1 (Star of Occ.)
                </th>
                <th className="py-3 px-3 border-r border-b border-[#0D1117]">
                  L2 (Occupant)
                </th>
                <th className="py-3 px-3 border-r border-b border-[#0D1117]">
                  L3 (Star of Owner)
                </th>
                <th className="py-3 px-3 border-r border-b border-[#0D1117]">
                  L4 (Owner)
                </th>
                <th className="py-3 px-3 border-b border-[#0D1117]">
                  Strongest
                </th>
              </tr>
            </thead>
            <tbody className="font-mono text-xs">
              {Object.entries(significators).map(([num, sigs]: [string, any]) => (
                <tr
                  key={num}
                  className="border-b border-[#0D1117] hover:bg-[#E8EFFA] transition-colors"
                >
                  <td
                    className={`py-2.5 px-3 font-bold border-r border-[#0D1117] ${getSignificatorDensityStyle(
                      sigs
                    )}`}
                  >
                    House {num}
                  </td>
                  <td className="py-2.5 px-3 border-r border-[#0D1117] font-bold text-[#003F91]">
                    {sigs.L1?.join(", ") || "—"}
                  </td>
                  <td className="py-2.5 px-3 border-r border-[#0D1117]">
                    {sigs.L2?.join(", ") || "—"}
                  </td>
                  <td className="py-2.5 px-3 border-r border-[#0D1117]">
                    {sigs.L3?.join(", ") || "—"}
                  </td>
                  <td className="py-2.5 px-3 border-r border-[#0D1117]">
                    {sigs.L4?.join(", ") || "—"}
                  </td>
                  <td className="py-2.5 px-3 font-bold text-[#0E8A5F]">
                    {sigs.strongest || sigs.ordered?.[0] || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 font-mono text-[11px] text-slate-600 flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#003F91]" />
          L1 (Star Lord of House Occupant) carries the highest predictive priority in KP rules.
        </p>
      </OsWindow>

      {/* Cusps & Planetary Sub-Lords */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <OsWindow title="HOUSE-CUSPS-PLACIDUS.DAT" badge="12 CUSPS" variant="white">
          <div className="space-y-2">
            {Object.entries(cusps).map(([num, data]: [string, any]) => (
              <div
                key={num}
                className="flex items-center justify-between p-2.5 border border-[#0D1117] bg-[#F5F6F8] hover:bg-[#E8EFFA] transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold bg-[#003F91] text-white px-1.5 py-0.5">
                      C{num}
                    </span>
                    <span className="font-bold text-sm text-[#0D1117]">
                      {data.sign} {Math.floor((data.degree || 0) % 30)}°
                    </span>
                  </div>
                  <p className="font-mono text-[10px] text-slate-500 mt-0.5">
                    {data.nakshatra} · KP #{data.kp_number || "—"}
                  </p>
                </div>

                <div className="flex gap-3 font-mono text-xs">
                  <div className="text-center">
                    <span className="block text-[9px] uppercase text-slate-500">
                      Star
                    </span>
                    <span className="font-bold text-[#003F91]">
                      {data.star_lord}
                    </span>
                  </div>
                  <div className="text-center">
                    <span className="block text-[9px] uppercase text-slate-500">
                      Sub
                    </span>
                    <span className="font-bold text-[#0E8A5F]">
                      {data.sub_lord}
                    </span>
                  </div>
                  <div className="text-center">
                    <span className="block text-[9px] uppercase text-slate-500">
                      Sub-Sub
                    </span>
                    <span className="font-bold text-[#C97A00]">
                      {data.sub_sub_lord || "—"}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </OsWindow>

        <OsWindow title="PLANETARY-SUBLORDS.DAT" badge="9 GRAHAS" variant="white">
          <div className="space-y-2">
            {Object.entries(planets).map(([name, data]: [string, any]) => (
              <div
                key={name}
                className="flex items-center justify-between p-2.5 border border-[#0D1117] bg-[#F5F6F8] hover:bg-[#E8EFFA] transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 flex items-center justify-center bg-[#003F91] text-white border border-[#0D1117] font-mono text-xs font-bold">
                    {name.substring(0, 2).toUpperCase()}
                  </span>
                  <div>
                    <span className="font-bold text-sm text-[#0D1117] flex items-center gap-1.5">
                      {name}
                      {data.is_exalted && (
                        <span className="text-[10px] font-mono px-1 bg-[#ECFDF5] text-[#0E8A5F] border border-[#0E8A5F]">
                          EXALT
                        </span>
                      )}
                      {data.is_debilitated && (
                        <span className="text-[10px] font-mono px-1 bg-[#FEF2F2] text-[#C82333] border border-[#C82333]">
                          DEBIL
                        </span>
                      )}
                    </span>
                    <p className="font-mono text-[10px] text-slate-500">
                      {data.sign} {Math.floor(data.degree_in_sign || 0)}° · KP H
                      {data.house_kp || data.house}
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 font-mono text-xs">
                  <div className="text-center">
                    <span className="block text-[9px] uppercase text-slate-500">
                      Star
                    </span>
                    <span className="font-bold text-[#003F91]">
                      {data.kp_star_lord}
                    </span>
                  </div>
                  <div className="text-center">
                    <span className="block text-[9px] uppercase text-slate-500">
                      Sub
                    </span>
                    <span className="font-bold text-[#0E8A5F]">
                      {data.kp_sub_lord}
                    </span>
                  </div>
                  <div className="text-center">
                    <span className="block text-[9px] uppercase text-slate-500">
                      Sub-Sub
                    </span>
                    <span className="font-bold text-[#C97A00]">
                      {data.kp_sub_sub_lord}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-[#E2E6EE] flex items-center gap-2 font-mono text-[11px] text-slate-600">
            <Compass className="w-3.5 h-3.5 text-[#003F91]" />
            <span>
              In KP, a planet delivers the results of its Star Lord as modified by its Sub-Lord.
            </span>
          </div>
        </OsWindow>
      </div>
    </div>
  );
}
