/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Sparkles, Heart, Eye, ArrowRight } from "lucide-react";
import { OsNavbar } from "@/components/os/OsNavbar";
import { OsWindow } from "@/components/os/OsWindow";
import { OsButton } from "@/components/os/OsButton";
import NorthIndianChart from "@/components/charts/NorthIndianChart";
import DeterministicDashboard from "@/components/ui/DeterministicDashboard";
import CompatibilityDashboard from "@/components/ui/CompatibilityDashboard";
import { LoadingSpinner } from "@/components/ui/Loading";
import { apiGet, mapChartToNorthIndianHouses } from "@/lib/api";

export default function SharedReportPage() {
  const params = useParams();
  const code = params.code as string;

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportData, setReportData] = useState<any>(null);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const data = await apiGet(`/api/v1/share/${code}`);
        setReportData(data);
      } catch (err: any) {
        setError(err?.message || "Report not found or link expired.");
      } finally {
        setIsLoading(false);
      }
    };

    if (code) {
      fetchReport();
    }
  }, [code]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <OsNavbar currentPath={`/r/${code}`} pageLabel="SHARED-REPORT" />
        <div className="flex-1 flex items-center justify-center">
          <LoadingSpinner message="RETRIEVING SHARED COSMIC BLUEPRINT..." />
        </div>
      </div>
    );
  }

  if (error || !reportData) {
    return (
      <div className="min-h-screen flex flex-col">
        <OsNavbar currentPath={`/r/${code}`} pageLabel="NOT-FOUND" />
        <div className="flex-1 flex items-center justify-center p-4">
          <OsWindow
            title="REPORT-NOT-FOUND.ERR"
            badge="404"
            variant="white"
            stacked
            className="max-w-md w-full"
          >
            <div className="space-y-4 text-center">
              <h2 className="text-2xl font-bold text-[#0D1117]">
                Blueprint Not Found
              </h2>
              <p className="text-sm text-slate-600">
                {error || "This shared Astro-Naught link is invalid or expired."}
              </p>
              <Link href="/" className="inline-block">
                <OsButton variant="primary">Return to Launchpad</OsButton>
              </Link>
            </div>
          </OsWindow>
        </div>
      </div>
    );
  }

  const { type, result_payload, input_payload, views } = reportData;

  return (
    <div className="min-h-screen flex flex-col pb-20">
      <OsNavbar currentPath={`/r/${code}`} pageLabel={`REPORT:${code}`} />

      {/* Cobalt Shared Report Conversion Strip */}
      <div className="bg-[#003F91] border-b-[2px] border-[#0D1117] text-white px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-mono text-xs sm:text-sm">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>
              Viewing a deterministic Astro-Naught OS shared report (Code:{" "}
              <strong>{code}</strong>).
            </span>
          </div>
          <Link href={type === "match" ? `/match?ref=${code}` : `/?ref=${code}`}>
            <OsButton variant="secondary" size="sm">
              {type === "match"
                ? "Compute Your Own Compatibility"
                : "Generate Your Own Chart"}
              <ArrowRight className="w-3.5 h-3.5" />
            </OsButton>
          </Link>
        </div>
      </div>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Single Chart Summary + D1 Chart */}
        {type === "single" && result_payload?.chartData && (
          <OsWindow
            title={`SHARED-BLUEPRINT://${(
              result_payload.chartData.personal_info?.name || "SEEKER"
            ).toUpperCase()}`}
            badge={`${result_payload.chartData.ascendant?.sign || ""} LAGNA`}
            variant="white"
            stacked
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 flex justify-center">
                <NorthIndianChart
                  title="D1 Natal Blueprint"
                  houses={mapChartToNorthIndianHouses(
                    result_payload.chartData,
                    "D1",
                    "kp"
                  )}
                />
              </div>
              <div className="lg:col-span-7 space-y-4">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[#003F91] font-bold">
                    VERIFIED NATAL SNAPSHOT
                  </span>
                  <h1 className="text-3xl font-extrabold text-[#0D1117] mt-1">
                    {result_payload.chartData.personal_info?.name}
                  </h1>
                  <p className="font-mono text-xs text-slate-600 mt-1">
                    {result_payload.chartData.personal_info?.gender} ·{" "}
                    {result_payload.chartData.ascendant?.sign} Ascendant (
                    {Number(
                      result_payload.chartData.ascendant?.degree || 0
                    ).toFixed(2)}
                    °)
                  </p>
                </div>

                {result_payload.chartData.moon_attributes && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      {
                        label: "Nakshatra",
                        val: result_payload.chartData.moon_attributes.nakshatra,
                      },
                      {
                        label: "Pada",
                        val: result_payload.chartData.moon_attributes.pada,
                      },
                      {
                        label: "Gana",
                        val: result_payload.chartData.moon_attributes.gana,
                      },
                      {
                        label: "Nadi",
                        val: result_payload.chartData.moon_attributes.nadi,
                      },
                    ].map((m) => (
                      <div
                        key={m.label}
                        className="p-2.5 border border-[#0D1117] bg-[#F5F6F8]"
                      >
                        <span className="font-mono text-[10px] text-slate-500 uppercase block">
                          {m.label}
                        </span>
                        <span className="font-mono text-xs font-bold text-[#003F91]">
                          {m.val}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </OsWindow>
        )}

        {/* Single / Synthesis Event Cards */}
        {(type === "single" || type === "synthesis") &&
          result_payload?.eventSynthesis && (
            <DeterministicDashboard
              eventSynthesis={result_payload.eventSynthesis}
              isSharedView={true}
            />
          )}

        {/* Match Report */}
        {type === "match" && result_payload?.match_report && (
          <div className="space-y-6">
            <div className="border-[1.5px] border-[#0D1117] bg-white p-5 shadow-[4px_4px_0px_#0D1117] flex items-center justify-center gap-3">
              <Heart className="w-5 h-5 text-[#C82333]" />
              <h1 className="text-2xl font-bold text-[#0D1117]">
                Shared Synastry & Compatibility Report
              </h1>
              <Heart className="w-5 h-5 text-[#C82333]" />
            </div>

            <CompatibilityDashboard
              report={result_payload.match_report}
              personAInfo={result_payload.person_a_info}
              personBInfo={result_payload.person_b_info}
              formData={input_payload}
              isSharedView={true}
            />
          </div>
        )}

        {/* Footer View Stats */}
        <div className="pt-8 border-t-[1.5px] border-[#0D1117] flex items-center justify-between font-mono text-xs text-slate-600">
          <span>ASTRO-NAUGHT OS · DETERMINISTIC REPORT SNAPSHOT</span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#0D1117] font-bold text-[#003F91]">
            <Eye className="w-3.5 h-3.5" /> {views} Views
          </span>
        </div>
      </main>
    </div>
  );
}
