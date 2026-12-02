"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Archive, RotateCcw } from "lucide-react";
import { OsNavbar } from "@/components/os/OsNavbar";
import { OsWindow } from "@/components/os/OsWindow";
import { OsButton } from "@/components/os/OsButton";
import MatchForm from "@/components/ui/MatchForm";
import CompatibilityDashboard from "@/components/ui/CompatibilityDashboard";
import { useUser } from "@/context/UserContext";
import { apiPost, type BirthDataPayload } from "@/lib/api";

interface MatchApiResponse {
  person_a_info: { name: string; ascendant?: string };
  person_b_info: { name: string; ascendant?: string };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  match_report: any;
}

function MatchPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const matchId = searchParams.get("id");
  const { primaryProfile, savedMatches } = useUser();

  const [isLoading, setIsLoading] = useState(false);
  const [matchData, setMatchData] = useState<MatchApiResponse | null>(null);
  const [submittedData, setSubmittedData] = useState<{
    person_a: BirthDataPayload;
    person_b: BirthDataPayload;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const savedRecord = useMemo(() => {
    if (!matchId) return null;
    return savedMatches.find((m) => m.id === matchId) ?? null;
  }, [matchId, savedMatches]);

  const activeMatchData: MatchApiResponse | null = useMemo(() => {
    if (matchData) return matchData;
    if (savedRecord) {
      return {
        person_a_info: {
          name: primaryProfile?.name || "Partner 1",
          ascendant:
            savedRecord.report?.person_a_ascendant ||
            savedRecord.report?.person_a_info?.ascendant ||
            "Natal",
        },
        person_b_info: {
          name: savedRecord.name || savedRecord.personInfo?.name || "Partner 2",
          ascendant:
            savedRecord.report?.person_b_ascendant ||
            savedRecord.report?.person_b_info?.ascendant ||
            "Partner",
        },
        match_report: savedRecord.report,
      };
    }
    return null;
  }, [matchData, savedRecord, primaryProfile]);

  const activeFormData = useMemo(() => {
    if (submittedData) return submittedData;
    if (savedRecord) {
      return {
        person_a: primaryProfile || null,
        person_b: savedRecord.personInfo || null,
      };
    }
    return null;
  }, [submittedData, savedRecord, primaryProfile]);

  const fetchMatch = async (formData: {
    person_a: BirthDataPayload;
    person_b: BirthDataPayload;
  }) => {
    setIsLoading(true);
    setMatchData(null);
    setSubmittedData(formData);
    setError(null);

    try {
      const data = await apiPost<MatchApiResponse>("/api/v1/match", formData);
      setMatchData(data);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to calculate synastry compatibility.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setMatchData(null);
    setSubmittedData(null);
    setError(null);
    if (matchId) {
      router.replace("/match");
    }
  };

  const isViewingMissingArchive = Boolean(matchId && !savedRecord && !matchData);

  return (
    <main className="min-h-screen bg-[#F5F6F8] bg-blueprint-grid text-[#0D1117] flex flex-col">
      <OsNavbar currentPath="/match" pageLabel="astro-naught.os/match" />

      <div className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-10 space-y-6">
        {isViewingMissingArchive && (
          <OsWindow
            title="ARCHIVE-LOOKUP.WARN"
            badge="NOT FOUND"
            variant="white"
            stacked
            className="max-w-xl mx-auto"
          >
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 text-sm text-[#0D1117]">
                <AlertCircle className="w-5 h-5 text-[#C97A00] shrink-0 mt-0.5" />
                <p>
                  Saved match record <span className="font-mono font-bold">#{matchId}</span>{" "}
                  was not found in local storage. Start a fresh synastry calculation below.
                </p>
              </div>
              <OsButton variant="primary" size="sm" onClick={handleReset}>
                Start New Match
              </OsButton>
            </div>
          </OsWindow>
        )}

        {savedRecord && !matchData && (
          <div className="max-w-6xl mx-auto bg-white border-[1.5px] border-[#0D1117] px-4 py-3 shadow-[3px_3px_0px_#0D1117] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-mono text-xs">
              <Archive className="w-4 h-4 text-[#003F91]" />
              <span className="font-bold uppercase text-[#003F91]">
                Loaded Saved Match:
              </span>
              <span>
                {savedRecord.name} ({savedRecord.overall_score}%) · Saved{" "}
                {savedRecord.date_saved}
              </span>
            </div>
            <OsButton variant="secondary" size="sm" onClick={handleReset}>
              <RotateCcw className="w-3.5 h-3.5" />
              New Calculation
            </OsButton>
          </div>
        )}

        {error && (
          <OsWindow
            title="SYNASTRY-ENGINE.ERR"
            badge="ERROR"
            variant="white"
            className="max-w-2xl mx-auto"
          >
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 text-[#C82333] font-mono text-xs sm:text-sm font-bold">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p>{error}</p>
              </div>
              <OsButton
                variant="secondary"
                size="sm"
                onClick={() => setError(null)}
              >
                Dismiss &amp; Retry
              </OsButton>
            </div>
          </OsWindow>
        )}

        {!activeMatchData && !isViewingMissingArchive && (
          <MatchForm onSubmit={fetchMatch} isLoading={isLoading} />
        )}

        {activeMatchData && !isLoading && (
          <div className="space-y-6">
            <CompatibilityDashboard
              report={activeMatchData.match_report}
              personAInfo={activeMatchData.person_a_info}
              personBInfo={activeMatchData.person_b_info}
              formData={activeFormData}
              isSharedView={Boolean(savedRecord && !matchData)}
            />

            <div className="flex justify-center pb-8">
              <OsButton variant="secondary" size="lg" onClick={handleReset}>
                <RotateCcw className="w-4 h-4" />
                Calculate Another Match
              </OsButton>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default function MatchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F5F6F8] bg-blueprint-grid text-[#0D1117]">
          <OsNavbar currentPath="/match" pageLabel="astro-naught.os/match" />
          <div className="max-w-xl mx-auto px-4 py-16">
            <OsWindow title="SYNASTRY-ENGINE.BOOT" variant="cobalt" stacked>
              <p className="font-mono text-xs uppercase tracking-wider text-white">
                Loading Synastry Workstation...
              </p>
            </OsWindow>
          </div>
        </div>
      }
    >
      <MatchPageContent />
    </Suspense>
  );
}
