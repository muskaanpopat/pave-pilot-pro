import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import {
  Activity, AlertTriangle, Eye, MapPin, ShieldAlert,
  RefreshCw, Layers, ExternalLink, Info, UserCheck, Cpu, CheckCircle
} from "lucide-react";
import StatsCard from "@/components/StatsCard";
import { BACKEND_URL } from "@/lib/apiConfig";

// ============================================================
// TYPES
// ============================================================
interface AnalyticsData {
  summary: {
    total_mapped_potholes: number;
    total_observations: number;
    severe_potholes: number;
    average_road_health: number;
  };
  severity_distribution: {
    minor: number;
    moderate: number;
    severe: number;
  };
  road_health_distribution: {
    good: number;
    fair: number;
    poor: number;
    excellent?: number;
    critical?: number;
  };
  observation_sources: {
    ai_detections: number;
    user_reports: number;
    ai_percentage: number;
    user_percentage: number;
  };
  observations_over_time: Array<{
    date: string;
    count: number;
  }>;
  detection_confidence: {
    average_confidence: number;
    high_confidence_count: number;
    medium_confidence_count: number;
    low_confidence_count: number;
  };
  hotspots: Array<{
    id: string;
    latitude: number;
    longitude: number;
    severity: "minor" | "moderate" | "severe";
    confidence: number;
    detections_count: number;
    street: string;
    source: string;
    created_at?: string;
  }>;
  data_confidence: {
    level: "HIGH" | "MEDIUM" | "LOW" | "INSUFFICIENT DATA";
    description: string;
    observation_count: number;
  };
  crack_analytics: {
    available: boolean;
    status: string;
    message: string;
    target_classes: string[];
    crack_count: number;
  };
}

const tooltipStyle = {
  backgroundColor: "hsl(220 18% 11%)",
  border: "1px solid hsl(220 15% 20%)",
  borderRadius: "8px",
  color: "hsl(210 30% 92%)",
  fontSize: 12,
  fontFamily: "Space Mono, monospace",
};

const SOURCE_COLORS = ["#06b6d4", "#f59e0b"]; // Cyan for AI, Amber for User

export default function Analytics() {
  const navigate = useNavigate();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/analytics/summary`);
      if (!res.ok) {
        throw new Error(`Failed to fetch analytics (${res.status})`);
      }
      const json = await res.json();
      if (!json.success) {
        throw new Error(json.error || "Failed to load analytics data.");
      }
      setData(json);
    } catch (err: any) {
      console.error("Error loading analytics:", err);
      setError(err.message || "Failed to connect to backend server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-background pt-16 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-cyan-400">
          <RefreshCw size={28} className="animate-spin text-cyan-400" />
          <p className="text-sm font-mono">Loading real-time INFRASCAN analytics...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background pt-16">
        <div className="container py-8 max-w-xl mx-auto text-center">
          <div className="bg-red-950/40 border border-red-500/40 rounded-2xl p-6 space-y-4">
            <AlertTriangle size={32} className="mx-auto text-red-400" />
            <h2 className="text-lg font-bold text-red-300">Analytics Load Error</h2>
            <p className="text-xs text-gray-400">{error || "Could not retrieve operational analytics data."}</p>
            <button
              onClick={fetchAnalytics}
              className="px-4 py-2 bg-red-500 hover:bg-red-400 text-black font-semibold rounded-lg text-xs transition"
            >
              Retry Loading Data
            </button>
          </div>
        </div>
      </div>
    );
  }

  const {
    summary,
    severity_distribution,
    road_health_distribution,
    observation_sources,
    observations_over_time,
    detection_confidence,
    hotspots,
    data_confidence,
    crack_analytics,
  } = data;

  // Prepare chart data objects
  const severityChartData = [
    { name: "Minor", count: severity_distribution.minor, color: "#22c55e" },
    { name: "Moderate", count: severity_distribution.moderate, color: "#eab308" },
    { name: "Severe", count: severity_distribution.severe, color: "#ef4444" },
  ];

  const sourceChartData = [
    { name: "AI Detections", value: observation_sources.ai_detections, pct: observation_sources.ai_percentage },
    { name: "User Reports", value: observation_sources.user_reports, pct: observation_sources.user_percentage },
  ];

  const healthTierData = [
    {
      name: "GOOD (60–100)",
      count: (road_health_distribution.good || 0) + (road_health_distribution.excellent || 0),
      color: "#22c55e",
    },
    {
      name: "FAIR (40–59)",
      count: road_health_distribution.fair || 0,
      color: "#eab308",
    },
    {
      name: "POOR (0–39)",
      count: (road_health_distribution.poor || 0) + (road_health_distribution.critical || 0),
      color: "#ef4444",
    },
  ];

  const totalHealthTierPotholes = healthTierData.reduce((a, b) => a + b.count, 0);

  return (
    <div className="min-h-screen bg-background pt-16 pb-12">
      <div className="container py-6 space-y-6">
        {/* ================================================== */}
        {/* HEADER */}
        {/* ================================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
              <Activity className="w-6 h-6 text-primary" />
              INFRASCAN Road Health Analytics
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Real-time operational analytics derived exclusively from mapped road observations & MySQL records.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              Live Database Verified
            </span>
            <button
              onClick={fetchAnalytics}
              className="p-2 rounded-lg bg-surface-1 border border-border text-gray-400 hover:text-white hover:border-cyan-500 transition"
              title="Refresh Data"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>

        {/* ================================================== */}
        {/* ROW 1: TOP STATS CARDS */}
        {/* ================================================== */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Total Mapped Potholes"
            value={summary.total_mapped_potholes}
            unit="unique"
            icon={MapPin}
            accent="cyan"
            trend={{ value: "Unique GPS locations" }}
          />
          <StatsCard
            title="Total Observations"
            value={summary.total_observations}
            unit="records"
            icon={Eye}
            accent="cyan"
            trend={{ value: "AI + User observations" }}
          />
          <StatsCard
            title="Severe Potholes"
            value={summary.severe_potholes}
            unit="severe"
            icon={ShieldAlert}
            accent="orange"
            trend={{ value: "High risk locations" }}
          />
          <StatsCard
            title="Average Road Health"
            value={summary.average_road_health}
            unit="/100"
            icon={Activity}
            accent={summary.average_road_health < 40 ? "orange" : "green"}
            trend={{
              value: summary.average_road_health < 40 ? "Critical Condition" : "Operational Condition"
            }}
          />
        </div>

        {/* ================================================== */}
        {/* ROW 2: SEVERITY DISTRIBUTION & ROAD HEALTH OVERVIEW */}
        {/* ================================================== */}
        <div className="grid lg:grid-cols-2 gap-5">
          {/* Pothole Severity Distribution */}
          <div className="rounded-xl border border-border bg-surface-1 p-5 space-y-4">
            <div>
              <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider flex items-center gap-2">
                <ShieldAlert size={16} className="text-cyan-400" />
                Pothole Severity Distribution
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Breakdown of unique potholes categorized by physical severity
              </p>
            </div>

            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={severityChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 15% 20%)" />
                  <XAxis dataKey="name" tick={{ fill: "hsl(215 15% 55%)", fontSize: 11 }} />
                  <YAxis tick={{ fill: "hsl(215 15% 55%)", fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {severityChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/50 text-center">
              <div className="p-2 rounded-lg bg-green-500/10 border border-green-500/20">
                <span className="text-[10px] text-gray-400 uppercase font-medium">Minor</span>
                <p className="text-lg font-bold text-green-400">{severity_distribution.minor}</p>
              </div>
              <div className="p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                <span className="text-[10px] text-gray-400 uppercase font-medium">Moderate</span>
                <p className="text-lg font-bold text-yellow-400">{severity_distribution.moderate}</p>
              </div>
              <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/20">
                <span className="text-[10px] text-gray-400 uppercase font-medium">Severe</span>
                <p className="text-lg font-bold text-red-400">{severity_distribution.severe}</p>
              </div>
            </div>
          </div>

          {/* Road Health Distribution */}
          <div className="rounded-xl border border-border bg-surface-1 p-5 space-y-4">
            <div>
              <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider flex items-center gap-2">
                <Activity size={16} className="text-cyan-400" />
                Road Health Tier Overview
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Calculated condition index distribution across mapped road segments
              </p>
            </div>

            {totalHealthTierPotholes > 0 ? (
              <div className="space-y-3 pt-1">
                {healthTierData.map(({ name, count, color }) => {
                  const pct = totalHealthTierPotholes > 0 ? Math.round((count / totalHealthTierPotholes) * 100) : 0;
                  return (
                    <div key={name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-300 font-medium">{name}</span>
                        <span className="font-mono text-gray-400 font-bold">{count} potholes ({pct}%)</span>
                      </div>
                      <div className="h-2 bg-surface-3 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, backgroundColor: color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="h-[200px] flex items-center justify-center border border-dashed border-border rounded-lg text-xs text-muted-foreground">
                Insufficient Data available for road health distribution.
              </div>
            )}
          </div>
        </div>

        {/* ================================================== */}
        {/* ROW 3: OBSERVATIONS OVER TIME & SOURCES */}
        {/* ================================================== */}
        <div className="grid lg:grid-cols-2 gap-5">
          {/* Pothole Observations Over Time */}
          <div className="rounded-xl border border-border bg-surface-1 p-5 space-y-4">
            <div>
              <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider flex items-center gap-2">
                <Layers size={16} className="text-cyan-400" />
                Pothole Observations Over Time
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Timeline of observations recorded in the database by creation date
              </p>
            </div>

            {observations_over_time.length > 0 ? (
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={observations_over_time} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="obsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(186 100% 44%)" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="hsl(186 100% 44%)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 15% 20%)" />
                    <XAxis dataKey="date" tick={{ fill: "hsl(215 15% 55%)", fontSize: 11 }} />
                    <YAxis tick={{ fill: "hsl(215 15% 55%)", fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Area
                      type="monotone"
                      dataKey="count"
                      stroke="hsl(186 100% 44%)"
                      strokeWidth={2}
                      fill="url(#obsGrad)"
                      name="Observations"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[220px] flex items-center justify-center border border-dashed border-border rounded-lg text-xs text-muted-foreground">
                No historical observation timeline recorded.
              </div>
            )}
          </div>

          {/* Observation Source Analytics */}
          <div className="rounded-xl border border-border bg-surface-1 p-5 space-y-4">
            <div>
              <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider flex items-center gap-2">
                <UserCheck size={16} className="text-cyan-400" />
                Observation Sources (AI vs User)
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Origin breakdown of recorded pothole observations
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 items-center h-[200px]">
              <div className="h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sourceChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {sourceChartData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={SOURCE_COLORS[index % SOURCE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-4">
                <div className="p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/20 space-y-1">
                  <div className="flex items-center gap-2">
                    <Cpu size={14} className="text-cyan-400" />
                    <span className="text-xs font-semibold text-gray-300">AI Detections</span>
                  </div>
                  <p className="text-xl font-bold text-cyan-400">{observation_sources.ai_detections}</p>
                  <p className="text-[11px] font-mono text-cyan-300/80">{observation_sources.ai_percentage}% of total</p>
                </div>

                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 space-y-1">
                  <div className="flex items-center gap-2">
                    <UserCheck size={14} className="text-amber-400" />
                    <span className="text-xs font-semibold text-gray-300">User Reports</span>
                  </div>
                  <p className="text-xl font-bold text-amber-400">{observation_sources.user_reports}</p>
                  <p className="text-[11px] font-mono text-amber-300/80">{observation_sources.user_percentage}% of total</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================================================== */}
        {/* ROW 4: SEVERE HOTSPOTS & DETECTION CONFIDENCE */}
        {/* ================================================== */}
        <div className="grid lg:grid-cols-2 gap-5">
          {/* Known Pothole Hotspots */}
          <div className="rounded-xl border border-border bg-surface-1 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider flex items-center gap-2">
                  <MapPin size={16} className="text-cyan-400" />
                  Known Severe Pothole Hotspots
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  High severity & high density observation clusters
                </p>
              </div>

              <button
                onClick={() => navigate("/detect")}
                className="text-xs text-cyan-400 hover:underline flex items-center gap-1 font-medium"
              >
                View Map <ExternalLink size={12} />
              </button>
            </div>

            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
              {hotspots.length > 0 ? (
                hotspots.map((h) => (
                  <div key={h.id} className="p-3 rounded-lg bg-gray-900 border border-gray-800 flex items-center justify-between gap-3 text-xs">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-cyan-400">{h.id}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                          h.severity === "severe" ? "bg-red-500/20 text-red-400 border border-red-500/30" :
                          h.severity === "moderate" ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30" :
                          "bg-green-500/20 text-green-400 border border-green-500/30"
                        }`}>
                          {h.severity}
                        </span>
                      </div>
                      <p className="text-gray-400 truncate text-[11px]">{h.street}</p>
                      <p className="font-mono text-[10px] text-gray-500">
                        {h.latitude.toFixed(5)}, {h.longitude.toFixed(5)}
                      </p>
                    </div>

                    <div className="text-right flex-shrink-0 space-y-1">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                        Obs: {h.detections_count}
                      </span>
                      <p className="text-[10px] text-gray-400 font-mono">Conf: {(h.confidence * 100).toFixed(0)}%</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-xs text-muted-foreground border border-dashed border-border rounded-lg">
                  No mapped severe hotspots recorded in database.
                </div>
              )}
            </div>
          </div>

          {/* Detection Confidence Analytics */}
          <div className="rounded-xl border border-border bg-surface-1 p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider flex items-center gap-2">
                  <Cpu size={16} className="text-cyan-400" />
                  YOLO Detection Confidence
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Average YOLO Detection Confidence breakdown for recorded pothole predictions
                </p>
              </div>

              <div className="p-4 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-between">
                <div>
                  <span className="text-xs text-gray-400 uppercase font-semibold font-mono">Average Model Confidence</span>
                  <p className="text-2xl font-bold text-cyan-400 mt-0.5">
                    {(detection_confidence.average_confidence * 100).toFixed(1)}%
                  </p>
                </div>
                <CheckCircle size={32} className="text-cyan-400/60" />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-lg bg-gray-900 border border-gray-800">
                  <span className="text-gray-400 font-medium">High (&ge;80%)</span>
                  <p className="text-base font-bold text-green-400 mt-1">{detection_confidence.high_confidence_count}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-gray-900 border border-gray-800">
                  <span className="text-gray-400 font-medium">Medium (50-79%)</span>
                  <p className="text-base font-bold text-yellow-400 mt-1">{detection_confidence.medium_confidence_count}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-gray-900 border border-gray-800">
                  <span className="text-gray-400 font-medium">Low (&lt;50%)</span>
                  <p className="text-base font-bold text-red-400 mt-1">{detection_confidence.low_confidence_count}</p>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-gray-950 border border-gray-800 text-[11px] text-gray-400 flex items-start gap-2">
              <Info size={16} className="text-cyan-400 shrink-0 mt-0.5" />
              <span>
                <strong>Note:</strong> Detection Confidence measures YOLO model confidence on individual image predictions. This is distinct from <strong>Data Confidence</strong> which measures geographical sampling density.
              </span>
            </div>
          </div>
        </div>

        {/* ================================================== */}
        {/* ROW 5: DATA CONFIDENCE & ADDITIONAL ROAD DAMAGE */}
        {/* ================================================== */}
        <div className="grid lg:grid-cols-2 gap-5">
          {/* Data Confidence / Coverage */}
          <div className="rounded-xl border border-primary/20 bg-surface-1 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider flex items-center gap-2">
                <Layers size={16} className="text-cyan-400" />
                Data Coverage & Confidence
              </h3>
              <span className={`px-2.5 py-1 rounded text-xs font-mono font-bold uppercase border ${
                data_confidence.level === "HIGH" ? "bg-green-500/20 text-green-400 border-green-500/30" :
                data_confidence.level === "MEDIUM" ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" :
                "bg-red-500/20 text-red-400 border-red-500/30"
              }`}>
                {data_confidence.level}
              </span>
            </div>

            <p className="text-xs text-gray-300 leading-relaxed">
              {data_confidence.description}
            </p>

            <div className="pt-2 text-[11px] text-gray-400 italic border-t border-border/50">
              Preserved Principle: "No known potholes in an unmapped area does not imply a damage-free road."
            </div>
          </div>

          {/* Additional Road Damage Detection */}
          <div className="rounded-xl border border-border bg-surface-1 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider flex items-center gap-2">
                <ShieldAlert size={16} className="text-cyan-400" />
                Additional Road Damage Detection
              </h3>
              <span className="px-2.5 py-1 rounded text-[10px] font-mono font-bold uppercase bg-amber-500/10 text-amber-400 border border-amber-500/30">
                {crack_analytics.status === "active" ? "ACTIVE" : "STANDBY"}
              </span>
            </div>

            <p className="text-xs text-gray-300 leading-relaxed">
              {crack_analytics.message}
            </p>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] font-medium text-gray-500 mr-1">Target Damage Classes:</span>
              {crack_analytics.target_classes.map((cls) => (
                <span key={cls} className="text-[10px] font-mono px-2 py-0.5 rounded bg-gray-900 text-gray-300 border border-gray-800">
                  {cls}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
