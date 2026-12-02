/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Users,
  Bot,
  Clock,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Moon,
  Compass,
  Trash2,
  Edit3,
  ArrowRight,
  BookmarkCheck,
  RotateCcw,
} from "lucide-react";
import { OsNavbar } from "@/components/os/OsNavbar";
import { OsWindow } from "@/components/os/OsWindow";
import { OsButton } from "@/components/os/OsButton";
import UserInputForm from "@/components/ui/UserInputForm";
import { LoadingSpinner } from "@/components/ui/Loading";
import NorthIndianChart from "@/components/charts/NorthIndianChart";
import AdvancedAnalysisSection from "@/components/ui/AdvancedAnalysisSection";
import KPDataSection from "@/components/ui/KPDataSection";
import DeterministicDashboard from "@/components/ui/DeterministicDashboard";
import TimelineView from "@/components/ui/TimelineView";
import { useUser } from "@/context/UserContext";
import { useChartHistory, SavedChart } from "@/hooks/useChartHistory";
import {
  apiPost,
  toBirthDataPayload,
  getSignName,
  getD10AscendantSign,
  mapChartToNorthIndianHouses,
} from "@/lib/api";

type VargaId = "D1" | "D2" | "D9" | "D10" | "D12" | "D60";
type WorkbenchTab = "all" | "vargas" | "system" | "moon" | "synthesis" | "dasha";

const VARGAS: Array<{ id: VargaId; name: string; sub: string; desc: string; div: number }> = [
  {
    id: "D1",
    name: "D1 · Rasi",
    sub: "Core Natal Blueprint",
    desc: "The primary birth chart showing physical vitality, planetary placements across the 12 houses, and core destiny.",
    div: 1,
  },
  {
    id: "D2",
    name: "D2 · Hora",
    sub: "Wealth & Assets",
    desc: "Divides each sign into Solar (Sun) and Lunar (Moon) Horas to evaluate financial capacity, liquidity, and accumulated resources.",
    div: 2,
  },
  {
    id: "D9",
    name: "D9 · Navamsa",
    sub: "Marriage & Soul Fruit",
    desc: "The critical 9th-division chart revealing internal planetary strength (Vargottama/Pushkara), marriage harmony, and late-life fruition.",
    div: 9,
  },
  {
    id: "D10",
    name: "D10 · Dashamsha",
    sub: "Career & Authority",
    desc: "The 10th-division chart governing profession, public status, leadership capability, and career peaks.",
    div: 10,
  },
  {
    id: "D12",
    name: "D12 · Dwadasamsa",
    sub: "Parents & Lineage",
    desc: "The 12th-division chart reflecting ancestral heritage, parental blessings, and inherited karmic patterns.",
    div: 12,
  },
  {
    id: "D60",
    name: "D60 · Shastiamsa",
    sub: "Subtle Karma",
    desc: "High-resolution 60th division used for fine-grained destiny differentiation and root karmic tendencies.",
    div: 60,
  },
];

const SAMPLE_DEMO_FORM = {
  name: "Aarav Sharma",
  gender: "Male",
  year: 1995,
  month: 8,
  day: 15,
  utc_hour: 4,
  utc_minute: 0,
  latitude: 28.6139,
  longitude: 77.209,
  ayanamsa_type: "kp",
  preferred_system: "kp",
  local_date: "1995-08-15",
  local_time: "09:30",
  timezone_offset: 5.5,
  location_name: "New Delhi, Delhi, India",
};

export default function Home() {
  const [viewMode, setViewMode] = useState<"launchpad" | "individual">("launchpad");
  const [editingValues, setEditingValues] = useState<any>(null);
  const { history, saveChart, removeChart } = useChartHistory();
  const [isLoading, setIsLoading] = useState(false);
  const [chartData, setChartData] = useState<any>(null);
  const [predictions, setPredictions] = useState<any>(null);
  const [lastSubmittedFormData, setLastSubmittedFormData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeVarga, setActiveVarga] = useState<VargaId>("D1");
  const [chartSystem, setChartSystem] = useState<"kp" | "vedic">("kp");
  const [workbenchTab, setWorkbenchTab] = useState<WorkbenchTab>("all");

  const { setPrimaryProfile } = useUser();
  const router = useRouter();

  const fetchChart = async (rawFormData: any) => {
    setIsLoading(true);
    setChartData(null);
    setPredictions(null);
    setError(null);
    setLastSubmittedFormData(rawFormData);

    // Save normalized entry to recent chart history
    saveChart(rawFormData);

    const apiPayload = toBirthDataPayload(rawFormData);
    setChartSystem(apiPayload.ayanamsa_type === "kp" ? "kp" : "vedic");

    try {
      const [chartRes, predRes] = await Promise.all([
        apiPost("/api/v1/chart", apiPayload),
        apiPost("/api/v1/predictions", apiPayload),
      ]);

      setChartData(chartRes);
      setPredictions(predRes);
      setActiveVarga("D1");
      setWorkbenchTab("all");
    } catch (err: any) {
      setError(err?.message || "Failed to connect to the Astro-Naught API backend.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadHistoryChart = (chart: SavedChart) => {
    setViewMode("individual");
    fetchChart(chart);
  };

  const handleEditHistoryChart = (e: React.MouseEvent, chart: SavedChart) => {
    e.stopPropagation();
    setEditingValues(chart);
    setChartData(null);
    setPredictions(null);
    setViewMode("individual");
  };

  const handleNextVarga = () => {
    const idx = VARGAS.findIndex((v) => v.id === activeVarga);
    setActiveVarga(VARGAS[(idx + 1) % VARGAS.length].id);
  };

  const handlePrevVarga = () => {
    const idx = VARGAS.findIndex((v) => v.id === activeVarga);
    setActiveVarga(VARGAS[(idx - 1 + VARGAS.length) % VARGAS.length].id);
  };

  const activeVargaMeta = VARGAS.find((v) => v.id === activeVarga) || VARGAS[0];

  const getHistoryDisplayDate = (c: SavedChart) => {
    if (c.local_date) return c.local_date;
    if (c.date) return c.date;
    if (c.year && c.month && c.day) {
      return `${c.year}-${String(c.month).padStart(2, "0")}-${String(c.day).padStart(2, "0")}`;
    }
    return "Date set";
  };

  const getHistoryDisplayTime = (c: SavedChart) => {
    if (c.local_time) return c.local_time;
    if (c.time) return c.time;
    if (c.utc_hour !== undefined && c.utc_minute !== undefined) {
      return `${String(Math.floor(Number(c.utc_hour))).padStart(2, "0")}:${String(
        Math.floor(Number(c.utc_minute))
      ).padStart(2, "0")} UTC`;
    }
    return "";
  };

  const showVargas = workbenchTab === "all" || workbenchTab === "vargas";
  const showSystem = workbenchTab === "all" || workbenchTab === "system";
  const showMoon = workbenchTab === "all" || workbenchTab === "moon";
  const showSynthesis = workbenchTab === "all" || workbenchTab === "synthesis";
  const showDasha = workbenchTab === "all" || workbenchTab === "dasha";

  return (
    <div className="min-h-screen flex flex-col">
      <OsNavbar
        currentPath="/"
        pageLabel={
          chartData
            ? `${chartData.personal_info?.name || "CHART"}`
            : viewMode === "individual"
            ? "COMPUTE-CHART"
            : "LAUNCHPAD"
        }
      />

      <main className="flex-1 pb-20">
        {/* ==================== LAUNCHPAD VIEW ==================== */}
        {!chartData && !isLoading && viewMode === "launchpad" && (
          <>
            {/* Deep Cobalt Hero Band */}
            <section className="bg-cobalt-blueprint border-b-[2px] border-[#0D1117] relative overflow-hidden">
              {/* Atmospheric geometric accents */}
              <div
                aria-hidden="true"
                className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10 pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute -bottom-20 -left-16 w-56 h-56 rounded-full bg-[#001B44]/60 border border-white/15 pointer-events-none"
              />

              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Stacked Primary OS Window */}
                <div className="lg:col-span-7">
                  <OsWindow
                    title="ASTRO-NAUGHT.KERNEL v2.0"
                    badge="DETERMINISTIC"
                    variant="white"
                    stacked
                    showScrollbar
                  >
                    <div className="space-y-5">
                      <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#E8EFFA] border border-[#0D1117] font-mono text-[11px] font-bold uppercase text-[#003F91]">
                        <Compass className="w-3.5 h-3.5" />
                        Vedic Jyotish · KP Placidus · Swiss/Ephem Math
                      </div>

                      <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0D1117] leading-[1.08]">
                        Deterministic Logic Meets Celestial Mechanics.
                      </h1>

                      <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-xl">
                        Compute high-precision D1–D60 divisional charts, KP Sub-Lord promise
                        matrices, 36-Guna Ashtakoot synastry, daily Muhurat almanacs, Prashna
                        horary charts, and multi-agent council guidance.
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <OsButton
                          variant="primary"
                          size="lg"
                          onClick={() => {
                            setEditingValues(null);
                            setViewMode("individual");
                          }}
                        >
                          <User className="w-4 h-4" /> Compute Birth Chart
                        </OsButton>

                        <OsButton
                          variant="secondary"
                          size="lg"
                          onClick={() => {
                            setViewMode("individual");
                            fetchChart(SAMPLE_DEMO_FORM);
                          }}
                        >
                          <Sparkles className="w-4 h-4 text-[#003F91]" /> Load Demo Chart
                        </OsButton>
                      </div>
                    </div>
                  </OsWindow>
                </div>

                {/* 4-Tile Launchpad Modules */}
                <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingValues(null);
                      setViewMode("individual");
                    }}
                    className="text-left bg-white border-[1.5px] border-[#0D1117] p-4 shadow-[4px_4px_0px_#001B44] hover:-translate-y-0.5 transition-transform cursor-pointer group"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="p-2 bg-[#003F91] text-white border border-[#0D1117]">
                        <User className="w-5 h-5" />
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#003F91] group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <h2 className="font-bold text-base text-[#0D1117]">
                      Individual Chart
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">
                      D1–D60 Vargas, KP Significators, Bhava Vichar & 120-year Dasha.
                    </p>
                  </button>

                  <Link
                    href="/match"
                    className="bg-white border-[1.5px] border-[#0D1117] p-4 shadow-[4px_4px_0px_#001B44] hover:-translate-y-0.5 transition-transform group block"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="p-2 bg-[#003F91] text-white border border-[#0D1117]">
                        <Users className="w-5 h-5" />
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#003F91] group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <h2 className="font-bold text-base text-[#0D1117]">
                      Partner Match
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">
                      Ashtakoot 36-Guna matrix, social synastry & composite chart.
                    </p>
                  </Link>

                  <Link
                    href="/prashna"
                    className="bg-white border-[1.5px] border-[#0D1117] p-4 shadow-[4px_4px_0px_#001B44] hover:-translate-y-0.5 transition-transform group block"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="p-2 bg-[#003F91] text-white border border-[#0D1117]">
                        <Clock className="w-5 h-5" />
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#003F91] group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <h2 className="font-bold text-base text-[#0D1117]">
                      Prashna Horary
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">
                      Instant question chart & 5 KP Ruling Planets timing engine.
                    </p>
                  </Link>

                  <Link
                    href="/oracle"
                    className="bg-white border-[1.5px] border-[#0D1117] p-4 shadow-[4px_4px_0px_#001B44] hover:-translate-y-0.5 transition-transform group block"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="p-2 bg-[#003F91] text-white border border-[#0D1117]">
                        <Bot className="w-5 h-5" />
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#003F91] group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <h2 className="font-bold text-base text-[#0D1117]">
                      Celestial Oracle
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">
                      Multi-agent astrological council grounded in your live transits.
                    </p>
                  </Link>
                </div>
              </div>
            </section>

            {/* Recent Charts Grid on Blueprint Paper */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
              <OsWindow
                title="RECENT-CHARTS.CACHE"
                badge={`${history.length} SAVED`}
                variant="white"
              >
                {history.length === 0 ? (
                  <div className="py-8 text-center space-y-3">
                    <p className="font-mono text-xs uppercase text-slate-600">
                      No cached charts yet. Compute a chart or load a quick demo above.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {history.map((chart) => (
                      <div
                        key={chart.id}
                        onClick={() => handleLoadHistoryChart(chart)}
                        className="border-[1.5px] border-[#0D1117] bg-[#F5F6F8] hover:bg-[#E8EFFA] p-4 cursor-pointer transition-colors flex flex-col justify-between gap-3 group"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-bold text-base text-[#0D1117] truncate">
                              {chart.name}
                            </h3>
                            <span className="px-2 py-0.5 bg-[#003F91] text-white font-mono text-[10px] font-bold uppercase shrink-0">
                              {(chart.ayanamsa_type || "kp").toUpperCase()}
                            </span>
                          </div>
                          <p className="font-mono text-xs text-slate-700 mt-1">
                            {getHistoryDisplayDate(chart)} · {getHistoryDisplayTime(chart)}
                          </p>
                          {(chart.locationName || chart.location_name) && (
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              {chart.locationName || chart.location_name}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[#E2E6EE]">
                          <span className="font-mono text-[11px] font-bold text-[#003F91] group-hover:underline">
                            Open Chart →
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => handleEditHistoryChart(e, chart)}
                              className="p-1.5 border border-[#0D1117] bg-white hover:bg-[#003F91] hover:text-white transition-colors cursor-pointer"
                              title="Edit Birth Data"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeChart(chart.id);
                              }}
                              className="p-1.5 border border-[#0D1117] bg-white hover:bg-[#C82333] hover:text-white transition-colors cursor-pointer"
                              title="Delete Chart"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </OsWindow>
            </section>
          </>
        )}

        {/* ==================== INDIVIDUAL FORM VIEW ==================== */}
        {!chartData && !isLoading && viewMode === "individual" && !error && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
            <div className="flex items-center justify-between">
              <OsButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  setViewMode("launchpad");
                  setEditingValues(null);
                }}
              >
                <ChevronLeft className="w-4 h-4" /> Back to Launchpad
              </OsButton>
              <span className="font-mono text-xs font-bold uppercase text-[#003F91]">
                Worldwide Coordinates & Timezone Aware
              </span>
            </div>

            <UserInputForm
              key={editingValues?.id || "fresh-form"}
              onSubmit={fetchChart}
              isLoading={isLoading}
              initialValues={editingValues}
            />
          </div>
        )}

        {/* ==================== LOADING ==================== */}
        {isLoading && (
          <div className="max-w-3xl mx-auto px-4 pt-12">
            <LoadingSpinner message="CALCULATING EPHEMERIS, VARGAS & KP SUB-LORDS..." />
          </div>
        )}

        {/* ==================== ERROR ==================== */}
        {error && !isLoading && (
          <div className="max-w-lg mx-auto px-4 pt-12">
            <OsWindow title="KERNEL-ERROR.LOG" badge="ERR" variant="white" stacked>
              <div className="space-y-4">
                <p className="font-mono text-xs sm:text-sm text-[#C82333] font-bold">
                  {error}
                </p>
                <div className="flex gap-3">
                  <OsButton
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setError(null);
                      setViewMode("individual");
                    }}
                  >
                    Return to Form
                  </OsButton>
                  <OsButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setError(null);
                      setViewMode("launchpad");
                    }}
                  >
                    Launchpad
                  </OsButton>
                </div>
              </div>
            </OsWindow>
          </div>
        )}

        {/* ==================== RESULTS WORKBENCH ==================== */}
        {chartData && predictions && !isLoading && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
            {/* Profile Banner */}
            <OsWindow
              title={`NATAL-BLUEPRINT://${(
                chartData.personal_info?.name || "SEEKER"
              ).toUpperCase()}`}
              badge={`${chartData.ascendant?.sign || ""} LAGNA`}
              variant="cobalt"
              stacked
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2">
                  <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                    {chartData.personal_info?.name || "Seeker"}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-white/90">
                    <span className="px-2 py-0.5 bg-[#001B44] border border-white/40">
                      {chartData.personal_info?.gender || "—"}
                    </span>
                    <span className="px-2 py-0.5 bg-[#001B44] border border-white/40">
                      Ascendant: {chartData.ascendant?.sign} (
                      {Number(chartData.ascendant?.degree || 0).toFixed(2)}°)
                    </span>
                    {lastSubmittedFormData?.local_date && (
                      <span className="px-2 py-0.5 bg-[#001B44] border border-white/40">
                        {lastSubmittedFormData.local_date}{" "}
                        {lastSubmittedFormData.local_time}
                      </span>
                    )}
                    {lastSubmittedFormData?.location_name && (
                      <span className="px-2 py-0.5 bg-[#001B44] border border-white/40">
                        {lastSubmittedFormData.location_name}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <OsButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const profilePayload = {
                        ...lastSubmittedFormData,
                        preferred_system: chartSystem,
                      };
                      setPrimaryProfile(profilePayload);
                      router.push("/dashboard");
                    }}
                  >
                    <BookmarkCheck className="w-4 h-4 text-[#003F91]" />
                    Save Profile & Open Dashboard
                  </OsButton>

                  <OsButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setChartData(null);
                      setPredictions(null);
                      setViewMode("launchpad");
                    }}
                  >
                    <RotateCcw className="w-4 h-4" />
                    New Chart
                  </OsButton>
                </div>
              </div>
            </OsWindow>

            {/* System Toggle & Section Filter Bar */}
            <div className="border-[1.5px] border-[#0D1117] bg-white p-3 sm:p-4 shadow-[3px_3px_0px_#0D1117] flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* System Switch */}
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-bold uppercase text-slate-600 mr-1">
                  System:
                </span>
                <button
                  type="button"
                  onClick={() => setChartSystem("kp")}
                  className={`px-3 py-1.5 font-mono text-xs font-bold uppercase border-[1.5px] border-[#0D1117] cursor-pointer transition-colors ${
                    chartSystem === "kp"
                      ? "bg-[#003F91] text-white shadow-[2px_2px_0px_#0D1117]"
                      : "bg-[#F5F6F8] text-[#0D1117] hover:bg-[#E8EFFA]"
                  }`}
                >
                  KP (Placidus)
                </button>
                <button
                  type="button"
                  onClick={() => setChartSystem("vedic")}
                  className={`px-3 py-1.5 font-mono text-xs font-bold uppercase border-[1.5px] border-[#0D1117] cursor-pointer transition-colors ${
                    chartSystem === "vedic"
                      ? "bg-[#003F91] text-white shadow-[2px_2px_0px_#0D1117]"
                      : "bg-[#F5F6F8] text-[#0D1117] hover:bg-[#E8EFFA]"
                  }`}
                >
                  Vedic (Whole Sign)
                </button>
              </div>

              {/* Workbench Tabs */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "all", label: "All Sections" },
                  { id: "vargas", label: "D1–D60 Vargas" },
                  {
                    id: "system",
                    label: chartSystem === "kp" ? "KP Engine" : "12 Houses & Yogas",
                  },
                  { id: "moon", label: "Moon Profile" },
                  { id: "synthesis", label: "Event Synthesis" },
                  { id: "dasha", label: "Dasha Timeline" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setWorkbenchTab(tab.id as WorkbenchTab)}
                    className={`px-2.5 py-1 font-mono text-[11px] font-bold uppercase border cursor-pointer transition-colors ${
                      workbenchTab === tab.id
                        ? "bg-[#0D1117] text-white border-[#0D1117]"
                        : "bg-[#F5F6F8] text-[#0D1117] border-[#0D1117] hover:bg-[#E8EFFA]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ==================== VARGA DECK (D1, D2, D9, D10, D12, D60) ==================== */}
            {showVargas && (
              <OsWindow
                title={`VARGA-EXPLORER://${activeVargaMeta.name.toUpperCase()}`}
                badge={activeVargaMeta.sub}
                variant="white"
                showScrollbar
              >
                {/* Varga Pills + Prev/Next */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b-[1.5px] border-[#0D1117]">
                  <div className="flex flex-wrap items-center gap-2">
                    {VARGAS.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setActiveVarga(v.id)}
                        className={`px-3 py-1.5 font-mono text-xs font-bold uppercase border-[1.5px] border-[#0D1117] cursor-pointer transition-all ${
                          activeVarga === v.id
                            ? "bg-[#003F91] text-white shadow-[2px_2px_0px_#0D1117]"
                            : "bg-[#F5F6F8] text-[#0D1117] hover:bg-[#E8EFFA]"
                        }`}
                      >
                        {v.name}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <OsButton variant="secondary" size="sm" onClick={handlePrevVarga}>
                      <ChevronLeft className="w-4 h-4" /> Prev
                    </OsButton>
                    <OsButton variant="secondary" size="sm" onClick={handleNextVarga}>
                      Next <ChevronRight className="w-4 h-4" />
                    </OsButton>
                  </div>
                </div>

                {/* Chart + Division Table */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-5 flex flex-col items-center">
                    <NorthIndianChart
                      title={`${activeVargaMeta.name} (${
                        activeVarga === "D1" ? chartSystem.toUpperCase() : "DIVISIONAL"
                      })`}
                      houses={mapChartToNorthIndianHouses(
                        chartData,
                        activeVarga,
                        chartSystem
                      )}
                    />
                  </div>

                  <div className="lg:col-span-7 space-y-4">
                    <div className="border-[1.5px] border-[#0D1117] bg-[#F5F6F8] p-4">
                      <h3 className="font-bold text-base text-[#003F91] mb-1">
                        {activeVargaMeta.name} — {activeVargaMeta.sub}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                        {activeVargaMeta.desc}
                      </p>
                    </div>

                    <div className="overflow-x-auto border-[1.5px] border-[#0D1117]">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#003F91] text-white font-mono text-[11px] uppercase">
                            <th className="py-2.5 px-3 border-r border-b border-[#0D1117]">
                              Body
                            </th>
                            <th className="py-2.5 px-3 border-r border-b border-[#0D1117]">
                              D1 Sign
                            </th>
                            <th className="py-2.5 px-3 border-r border-b border-[#0D1117]">
                              {activeVarga} Sign
                            </th>
                            <th className="py-2.5 px-3 border-r border-b border-[#0D1117]">
                              Deg / House
                            </th>
                            <th className="py-2.5 px-3 border-b border-[#0D1117]">
                              Dignity & Flags
                            </th>
                          </tr>
                        </thead>
                        <tbody className="font-mono text-xs">
                          {/* Ascendant Row */}
                          {(() => {
                            const ascSignNum =
                              activeVarga === "D1"
                                ? chartData.ascendant.sign_number
                                : activeVarga === "D10"
                                ? getD10AscendantSign(chartData.ascendant)
                                : chartData.ascendant[
                                    `${activeVarga.toLowerCase()}_sign_number`
                                  ] || chartData.ascendant.sign_number;
                            return (
                              <tr className="border-b border-[#0D1117] bg-[#E8EFFA]">
                                <td className="py-2.5 px-3 font-bold border-r border-[#0D1117]">
                                  Ascendant
                                </td>
                                <td className="py-2.5 px-3 border-r border-[#0D1117]">
                                  {chartData.ascendant.sign}
                                </td>
                                <td className="py-2.5 px-3 font-bold text-[#003F91] border-r border-[#0D1117]">
                                  {getSignName(ascSignNum)}
                                </td>
                                <td className="py-2.5 px-3 border-r border-[#0D1117]">
                                  {Number(chartData.ascendant.degree_in_sign || 0).toFixed(
                                    1
                                  )}
                                  ° · H1
                                </td>
                                <td className="py-2.5 px-3">
                                  {activeVarga === "D9" &&
                                    chartData.ascendant.is_vargottama && (
                                      <span className="px-1.5 py-0.5 bg-[#003F91] text-white text-[10px] font-bold">
                                        ★ VARGOTTAMA
                                      </span>
                                    )}
                                </td>
                              </tr>
                            );
                          })()}

                          {Object.entries(chartData.planets).map(
                            ([planet, p]: [string, any]) => {
                              const vKey = activeVarga.toLowerCase();
                              const vSignName =
                                activeVarga === "D1"
                                  ? p.sign
                                  : p[`${vKey}_sign`] ||
                                    getSignName(p[`${vKey}_sign_number`]);
                              const houseNum =
                                chartSystem === "kp"
                                  ? p.house_kp || p.house
                                  : p.house_vedic || p.house;

                              return (
                                <tr
                                  key={planet}
                                  className="border-b border-[#E2E6EE] hover:bg-[#F5F6F8]"
                                >
                                  <td className="py-2.5 px-3 font-bold border-r border-[#0D1117]">
                                    {planet}
                                  </td>
                                  <td className="py-2.5 px-3 border-r border-[#0D1117]">
                                    {p.sign}
                                  </td>
                                  <td className="py-2.5 px-3 font-bold text-[#003F91] border-r border-[#0D1117]">
                                    {vSignName}
                                  </td>
                                  <td className="py-2.5 px-3 border-r border-[#0D1117]">
                                    {Number(p.degree_in_sign || 0).toFixed(1)}° · H
                                    {houseNum}
                                  </td>
                                  <td className="py-2.5 px-3 flex flex-wrap gap-1">
                                    {activeVarga === "D9" && p.is_vargottama && (
                                      <span className="px-1.5 py-0.5 bg-[#003F91] text-white text-[10px] font-bold">
                                        ★ VARGOTTAMA
                                      </span>
                                    )}
                                    {((activeVarga === "D9" && p.is_navamsa_exalted) ||
                                      (activeVarga !== "D9" && p.is_exalted)) && (
                                      <span className="px-1.5 py-0.5 bg-[#ECFDF5] text-[#0E8A5F] border border-[#0E8A5F] text-[10px] font-bold">
                                        ↑ EXALTED
                                      </span>
                                    )}
                                    {((activeVarga === "D9" && p.is_navamsa_debilitated) ||
                                      (activeVarga !== "D9" && p.is_debilitated)) && (
                                      <span className="px-1.5 py-0.5 bg-[#FEF2F2] text-[#C82333] border border-[#C82333] text-[10px] font-bold">
                                        ↓ DEBILITATED
                                      </span>
                                    )}
                                    {p.is_combust && (
                                      <span className="px-1.5 py-0.5 bg-[#FFFBEB] text-[#C97A00] border border-[#C97A00] text-[10px] font-bold">
                                        COMBUST
                                      </span>
                                    )}
                                    {activeVarga === "D9" && p.is_pushkara && (
                                      <span className="px-1.5 py-0.5 bg-[#FFFBEB] text-[#C97A00] border border-[#C97A00] text-[10px] font-bold">
                                        ◆ PUSHKARA
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            }
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </OsWindow>
            )}

            {/* ==================== MOON NAKSHATRA PROFILE (BOTH KP & VEDIC) ==================== */}
            {showMoon && predictions.moon_profile && (
              <OsWindow
                title="MOON-NAKSHATRA.PROFILE"
                badge={`${predictions.moon_profile.nakshatra} · PADA ${predictions.moon_profile.pada}`}
                variant="white"
              >
                <div className="flex items-center gap-2 mb-4">
                  <Moon className="w-5 h-5 text-[#003F91]" />
                  <h2 className="text-xl font-bold text-[#0D1117]">
                    Moon Attributes & Janma Nakshatra
                  </h2>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
                  {[
                    {
                      label: "Nakshatra",
                      value: predictions.moon_profile.nakshatra,
                      sub: `Pada ${predictions.moon_profile.pada}`,
                    },
                    { label: "Gana", value: predictions.moon_profile.gana },
                    { label: "Varna", value: predictions.moon_profile.varna },
                    { label: "Yoni", value: predictions.moon_profile.yoni },
                    { label: "Nadi", value: predictions.moon_profile.nadi },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="p-3 border-[1.5px] border-[#0D1117] bg-[#F5F6F8]"
                    >
                      <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 block">
                        {item.label}
                      </span>
                      <span className="text-base font-bold text-[#003F91] block mt-0.5">
                        {item.value || "—"}
                      </span>
                      {item.sub && (
                        <span className="font-mono text-[10px] text-slate-600">
                          {item.sub}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs sm:text-sm">
                  {predictions.moon_profile.gana_description && (
                    <div className="p-3.5 border border-[#0D1117] bg-white">
                      <strong className="font-mono text-xs uppercase text-[#003F91] block mb-1">
                        Gana ({predictions.moon_profile.gana})
                      </strong>
                      <p className="text-slate-700 leading-relaxed">
                        {predictions.moon_profile.gana_description}
                      </p>
                    </div>
                  )}
                  {predictions.moon_profile.varna_description && (
                    <div className="p-3.5 border border-[#0D1117] bg-white">
                      <strong className="font-mono text-xs uppercase text-[#003F91] block mb-1">
                        Varna ({predictions.moon_profile.varna})
                      </strong>
                      <p className="text-slate-700 leading-relaxed">
                        {predictions.moon_profile.varna_description}
                      </p>
                    </div>
                  )}
                  {predictions.moon_profile.yoni_description && (
                    <div className="p-3.5 border border-[#0D1117] bg-white">
                      <strong className="font-mono text-xs uppercase text-[#003F91] block mb-1">
                        Yoni ({predictions.moon_profile.yoni})
                      </strong>
                      <p className="text-slate-700 leading-relaxed">
                        {predictions.moon_profile.yoni_description}
                      </p>
                    </div>
                  )}
                </div>
              </OsWindow>
            )}

            {/* ==================== KP OR VEDIC SYSTEM ANALYSIS ==================== */}
            {showSystem && chartSystem === "kp" && predictions.kp_analysis && (
              <KPDataSection
                kpAnalysis={predictions.kp_analysis}
                chartData={chartData}
              />
            )}

            {showSystem && chartSystem === "vedic" && (
              <div className="space-y-8">
                {/* 12 Houses Bhava Vichar */}
                <OsWindow
                  title="BHAVA-VICHAR.12-HOUSES"
                  badge="PARASHARI WHOLE SIGN"
                  variant="white"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Object.entries(predictions)
                      .filter(([key]) => key.startsWith("house_"))
                      .sort(
                        ([a], [b]) =>
                          parseInt(a.split("_")[1]) - parseInt(b.split("_")[1])
                      )
                      .map(([key, data]: [string, any]) => (
                        <div
                          key={key}
                          className="border-[1.5px] border-[#0D1117] bg-[#F5F6F8] p-4 space-y-3"
                        >
                          <div className="border-b border-[#E2E6EE] pb-2">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="font-bold text-base text-[#003F91]">
                                House {data.house}
                                {data.house_name ? ` — ${data.house_name}` : ""}
                              </h3>
                              {data.lord_analysis?.lord && (
                                <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-white border border-[#0D1117]">
                                  Lord: {data.lord_analysis.lord} → H
                                  {data.lord_analysis.placement_house}
                                </span>
                              )}
                            </div>
                            {data.house_domain && (
                              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-600 mt-0.5">
                                {data.house_domain}
                              </p>
                            )}
                          </div>

                          <div className="space-y-2 text-xs sm:text-sm text-[#0D1117]">
                            {data.occupants?.length > 0 ? (
                              data.occupants.map((occ: any, i: number) => (
                                <div key={i} className="bg-white border border-[#0D1117] p-2.5">
                                  <span className="font-mono text-xs font-bold text-[#003F91]">
                                    {occ.planet} Placed:
                                  </span>{" "}
                                  <span>{occ.reading}</span>
                                  {occ.is_combust && (
                                    <span className="ml-2 px-1.5 py-0.5 bg-[#FEF2F2] text-[#C82333] border border-[#C82333] font-mono text-[10px] font-bold">
                                      COMBUST
                                    </span>
                                  )}
                                </div>
                              ))
                            ) : (
                              <p className="font-mono text-xs text-slate-500 italic">
                                Empty house — governed by lord placement & aspects.
                              </p>
                            )}

                            {data.lord_analysis?.reading && (
                              <p className="text-xs text-slate-700 leading-relaxed">
                                <strong className="text-[#0D1117]">
                                  {data.lord_analysis.lord} (Lord in H
                                  {data.lord_analysis.placement_house}{" "}
                                  {data.lord_analysis.placement_sign}):{" "}
                                </strong>
                                {data.lord_analysis.reading}
                              </p>
                            )}

                            {data.aspects?.length > 0 && (
                              <p className="font-mono text-[11px] text-[#0E8A5F] font-bold">
                                Aspects from: {data.aspects.join(", ")}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </OsWindow>

                {/* Classical Yogas */}
                {predictions.classical_yogas &&
                  predictions.classical_yogas.length > 0 && (
                    <OsWindow
                      title="CLASSICAL-YOGAS.BIN"
                      badge={`${predictions.classical_yogas.length} FOUND`}
                      variant="white"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {predictions.classical_yogas.map((yoga: any, i: number) => (
                          <div
                            key={i}
                            className="border-[1.5px] border-[#0D1117] bg-[#E8EFFA] p-4 space-y-1"
                          >
                            <span className="font-bold text-sm text-[#003F91] block">
                              {yoga.name}
                            </span>
                            <p className="text-xs sm:text-sm text-[#0D1117] leading-relaxed">
                              {yoga.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </OsWindow>
                  )}

                {/* Advanced Jyotish */}
                {predictions.advanced_analysis && (
                  <AdvancedAnalysisSection
                    advancedAnalysis={predictions.advanced_analysis}
                  />
                )}
              </div>
            )}

            {/* ==================== EVENT SYNTHESIS ==================== */}
            {showSynthesis && predictions.event_synthesis && (
              <DeterministicDashboard
                eventSynthesis={predictions.event_synthesis}
                chartData={chartData}
                formData={lastSubmittedFormData}
              />
            )}

            {/* ==================== DASHA TIMELINE ==================== */}
            {showDasha && predictions.dasha_timeline && (
              <TimelineView timeline={predictions.dasha_timeline} />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
