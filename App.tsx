
import React, { useState, useEffect, useCallback, useRef } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  SalesIntelInput,
  SalesIntelResponse,
  SalesRole,
  SalesModel,
  TrendDirection
} from './types';
import { CSV_TEMPLATE_HEADERS } from './constants';
import { analyzeSalesPerformance } from './grokService';
import { MetricCard } from './components/MetricCard';
import { RiskBadge } from './components/RiskBadge';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Cell,
  ReferenceLine
} from 'recharts';

const App: React.FC = () => {
  const [allReps, setAllReps] = useState<SalesIntelInput[]>([]);
  const [selectedRep, setSelectedRep] = useState<SalesIntelInput | null>(null);
  const [analysis, setAnalysis] = useState<SalesIntelResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSource, setShowSource] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const performAnalysis = useCallback(async (data: SalesIntelInput) => {
    setLoading(true);
    setError(null);
    try {
      const result = await analyzeSalesPerformance(data);
      setAnalysis(result);
    } catch (err: any) {
      const msg = err?.message || String(err);
      setError(msg);
      console.error("Analysis error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedRep) {
      performAnalysis(selectedRep);
    } else {
      setAnalysis(null);
    }
  }, [selectedRep, performAnalysis]);

  const mapRowToInput = (row: any): SalesIntelInput => ({
    organization_context: {
      industry: row.industry || "General",
      sales_model: (row.sales_model?.toLowerCase() as SalesModel) || "b2b",
      sales_cycle_days: Number(row.sales_cycle_days) || 0,
      team_size: Number(row.team_size) || 0,
    },
    time_window: {
      start_date: String(row.start_date || ""),
      end_date: String(row.end_date || ""),
      comparison_window: row.comparison_window || "previous_period",
    },
    rep_metrics: {
      rep_id: String(row.rep_id || Math.random()),
      name: row.name || "Unknown Rep",
      role: (row.role as SalesRole) || "AE",
      region: row.region || "Global",
      revenue_generated: Number(row.revenue_generated) || 0,
      deals_closed: Number(row.deals_closed) || 0,
      deals_lost: Number(row.deals_lost) || 0,
      conversion_rate: Number(row.conversion_rate) || 0,
      avg_deal_size: Number(row.avg_deal_size) || 0,
      calls_made: Number(row.calls_made) || 0,
      emails_sent: Number(row.emails_sent) || 0,
      meetings_booked: Number(row.meetings_booked) || 0,
      follow_up_time_hours: Number(row.follow_up_time_hours) || 0,
    },
    team_aggregates: {
      avg_revenue: Number(row.avg_revenue) || 0,
      avg_conversion_rate: Number(row.avg_conversion_rate) || 0,
      avg_follow_up_time_hours: Number(row.avg_follow_up_time_hours) || 0,
    },
    historical_trends: {
      revenue_trend: (row.revenue_trend?.toLowerCase() as TrendDirection) || "flat",
      conversion_trend: (row.conversion_trend?.toLowerCase() as TrendDirection) || "flat",
      activity_trend: (row.activity_trend?.toLowerCase() as TrendDirection) || "flat",
    }
  });

  const processParsedData = (data: any[]) => {
    const parsedReps = data.map(mapRowToInput);
    if (parsedReps.length > 0) {
      setAllReps(parsedReps);
      setSelectedRep(parsedReps[0]);
      setError(null);
    } else {
      setError("No valid data found in file.");
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const fileExt = file.name.split('.').pop()?.toLowerCase();

    if (fileExt === 'csv') {
      Papa.parse(file, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: (results) => processParsedData(results.data),
        error: (err) => setError(`CSV Parsing Error: ${err.message}`)
      });
    } else if (fileExt === 'xlsx' || fileExt === 'xls') {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet);
          processParsedData(jsonData);
        } catch (err: any) {
          setError(`Excel Parsing Error: ${err.message}`);
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      setError("Unsupported file format. Please upload .csv, .xlsx, or .xls");
    }
  };

  const downloadTemplate = () => {
    const csvContent = CSV_TEMPLATE_HEADERS.join(",") + "\n" +
      "SaaS,b2b,90,50,2024-01-01,2024-03-31,previous_quarter,REP001,John Doe,AE,East,500000,10,5,66,50000,200,500,25,2.4,450000,45,5.5,up,up,flat";
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = "leadgen_template.csv";
    a.click();
  };

  const radarData = selectedRep ? [
    { subject: 'Revenue', A: (selectedRep.rep_metrics.revenue_generated / (selectedRep.team_aggregates.avg_revenue || 1)) * 100, fullMark: 150 },
    { subject: 'Conversion', A: (selectedRep.rep_metrics.conversion_rate / (selectedRep.team_aggregates.avg_conversion_rate || 1)) * 100, fullMark: 150 },
    { subject: 'Activity', A: (selectedRep.rep_metrics.meetings_booked / (selectedRep.team_aggregates.avg_revenue ? 20 : 1)) * 100, fullMark: 150 },
    { subject: 'Velocity', A: (selectedRep.team_aggregates.avg_follow_up_time_hours / (selectedRep.rep_metrics.follow_up_time_hours || 1)) * 100, fullMark: 150 },
    { subject: 'Deal Size', A: (selectedRep.rep_metrics.avg_deal_size / (selectedRep.team_aggregates.avg_revenue / 10 || 1)) * 100, fullMark: 150 },
  ] : [];

  const varianceData = selectedRep ? [
    {
      metric: 'Revenue',
      variance: ((selectedRep.rep_metrics.revenue_generated - selectedRep.team_aggregates.avg_revenue) / (selectedRep.team_aggregates.avg_revenue || 1)) * 100
    },
    {
      metric: 'Conv Rate',
      variance: ((selectedRep.rep_metrics.conversion_rate - selectedRep.team_aggregates.avg_conversion_rate) / (selectedRep.team_aggregates.avg_conversion_rate || 1)) * 100
    },
    {
      metric: 'Follow-up',
      variance: ((selectedRep.team_aggregates.avg_follow_up_time_hours - selectedRep.rep_metrics.follow_up_time_hours) / (selectedRep.team_aggregates.avg_follow_up_time_hours || 1)) * 100
    },
  ] : [];

  const prettifyBasis = (basis: string) => basis.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <header className="bg-slate-900 text-white p-6 shadow-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-500 rounded-lg flex items-center justify-center font-bold text-xl shadow-lg shadow-indigo-500/30">LG</div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">LeadGen</h1>
              <p className="text-slate-400 text-xs font-medium uppercase tracking-widest">Autonomous Intelligence Engine</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-4 py-2 rounded-lg transition-all shadow-lg flex items-center gap-2 uppercase tracking-widest"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              Upload Dataset
            </button>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileUpload}
            />

            {allReps.length > 0 && (
              <select
                value={selectedRep?.rep_metrics.rep_id}
                onChange={(e) => setSelectedRep(allReps.find(r => r.rep_metrics.rep_id === e.target.value) || null)}
                className="bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded-lg border border-slate-700 outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {allReps.map(r => (
                  <option key={r.rep_metrics.rep_id} value={r.rep_metrics.rep_id}>{r.rep_metrics.name}</option>
                ))}
              </select>
            )}

            {selectedRep && (
              <button
                onClick={() => setShowSource(!showSource)}
                className="text-xs font-bold px-3 py-2 rounded bg-slate-800 border border-slate-700 hover:bg-slate-700 transition-colors uppercase tracking-widest text-slate-300"
              >
                {showSource ? 'Close Source' : 'View JSON'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {!selectedRep ? (
          <div className="py-24 flex flex-col items-center text-center animate-fade-in">
            <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-6 shadow-inner">
              <svg className="w-12 h-12 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 17v-2m3 2v-4m3 2v-6m0 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h2 className="text-3xl font-black text-slate-900 mb-2">No Dataset Loaded</h2>
            <p className="text-slate-500 max-w-md mb-8">The LeadGen Engine requires a structured CSV or XLSX data feed to begin autonomous analysis and performance auditing.</p>
            <div className="flex gap-4">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-xl shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-95 flex items-center gap-2"
              >
                Upload CSV or Excel
              </button>
              <button
                onClick={downloadTemplate}
                className="px-8 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 transition-all flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download Template
              </button>
            </div>
            {error && (
              <div className="mt-8 p-4 bg-rose-50 border border-rose-100 rounded-xl text-rose-600 text-sm font-medium">
                {error}
              </div>
            )}
          </div>
        ) : (
          <div className="animate-fade-in">
            {showSource && (
              <div className="mb-8 bg-slate-900 rounded-2xl border border-slate-800 p-6 overflow-hidden shadow-2xl">
                <h3 className="text-indigo-400 text-xs font-bold uppercase tracking-widest">Autonomous Data Feed (JSON Representation)</h3>
                <pre className="mono text-[11px] text-slate-300 overflow-x-auto p-4 bg-slate-950 rounded-lg border border-slate-800 max-h-[400px]">
                  {JSON.stringify(selectedRep, null, 2)}
                </pre>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-8">
                {/* Historical Trends Status Bar with Interactive Tooltips */}
                <div className="flex gap-4 p-4 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
                  {/* Revenue Trend Tooltip Group */}
                  <div className="group relative flex flex-col gap-1 min-w-[120px] cursor-help">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Revenue Trend</span>
                    <div className={`flex items-center gap-2 font-bold text-sm ${selectedRep.historical_trends.revenue_trend === 'up' ? 'text-emerald-600' :
                      selectedRep.historical_trends.revenue_trend === 'down' ? 'text-rose-600' : 'text-slate-500'
                      }`}>
                      <span className="text-lg">{selectedRep.historical_trends.revenue_trend === 'up' ? '↑' : selectedRep.historical_trends.revenue_trend === 'down' ? '↓' : '→'}</span>
                      {selectedRep.historical_trends.revenue_trend.toUpperCase()}
                    </div>
                    {/* Tooltip Popup */}
                    <div className="absolute bottom-full mb-2 left-0 hidden group-hover:block z-50">
                      <div className="bg-slate-900 text-white text-[10px] px-3 py-2 rounded-lg shadow-xl whitespace-nowrap border border-slate-800">
                        <div className="font-bold text-indigo-400 mb-1">DATA WINDOW</div>
                        <div className="font-medium">{selectedRep.time_window.start_date} → {selectedRep.time_window.end_date}</div>
                        <div className="mt-1 text-slate-400">Basis: {prettifyBasis(selectedRep.time_window.comparison_window)}</div>
                      </div>
                      <div className="w-2 h-2 bg-slate-900 rotate-45 ml-4 -mt-1 border-r border-b border-slate-800"></div>
                    </div>
                  </div>

                  <div className="w-px bg-slate-100 mx-2" />

                  {/* Conversion Trend Tooltip Group */}
                  <div className="group relative flex flex-col gap-1 min-w-[120px] cursor-help">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Conv Trend</span>
                    <div className={`flex items-center gap-2 font-bold text-sm ${selectedRep.historical_trends.conversion_trend === 'up' ? 'text-emerald-600' :
                      selectedRep.historical_trends.conversion_trend === 'down' ? 'text-rose-600' : 'text-slate-500'
                      }`}>
                      <span className="text-lg">{selectedRep.historical_trends.conversion_trend === 'up' ? '↑' : selectedRep.historical_trends.conversion_trend === 'down' ? '↓' : '→'}</span>
                      {selectedRep.historical_trends.conversion_trend.toUpperCase()}
                    </div>
                    {/* Tooltip Popup */}
                    <div className="absolute bottom-full mb-2 left-0 hidden group-hover:block z-50">
                      <div className="bg-slate-900 text-white text-[10px] px-3 py-2 rounded-lg shadow-xl whitespace-nowrap border border-slate-800">
                        <div className="font-bold text-indigo-400 mb-1">CONVERSION ANALYSIS</div>
                        <div className="font-medium">{selectedRep.time_window.start_date} → {selectedRep.time_window.end_date}</div>
                        <div className="mt-1 text-slate-400">Basis: {prettifyBasis(selectedRep.time_window.comparison_window)}</div>
                      </div>
                      <div className="w-2 h-2 bg-slate-900 rotate-45 ml-4 -mt-1 border-r border-b border-slate-800"></div>
                    </div>
                  </div>

                  <div className="w-px bg-slate-100 mx-2" />

                  {/* Activity Trend Tooltip Group */}
                  <div className="group relative flex flex-col gap-1 min-w-[120px] cursor-help">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Activity Trend</span>
                    <div className={`flex items-center gap-2 font-bold text-sm ${selectedRep.historical_trends.activity_trend === 'up' ? 'text-emerald-600' :
                      selectedRep.historical_trends.activity_trend === 'down' ? 'text-rose-600' : 'text-slate-500'
                      }`}>
                      <span className="text-lg">{selectedRep.historical_trends.activity_trend === 'up' ? '↑' : selectedRep.historical_trends.activity_trend === 'down' ? '↓' : '→'}</span>
                      {selectedRep.historical_trends.activity_trend.toUpperCase()}
                    </div>
                    {/* Tooltip Popup */}
                    <div className="absolute bottom-full mb-2 left-0 hidden group-hover:block z-50">
                      <div className="bg-slate-900 text-white text-[10px] px-3 py-2 rounded-lg shadow-xl whitespace-nowrap border border-slate-800">
                        <div className="font-bold text-indigo-400 mb-1">ACTIVITY VELOCITY</div>
                        <div className="font-medium">{selectedRep.time_window.start_date} → {selectedRep.time_window.end_date}</div>
                        <div className="mt-1 text-slate-400">Basis: {prettifyBasis(selectedRep.time_window.comparison_window)}</div>
                      </div>
                      <div className="w-2 h-2 bg-slate-900 rotate-45 ml-4 -mt-1 border-r border-b border-slate-800"></div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <MetricCard
                    label="Revenue Generated"
                    value={selectedRep.rep_metrics.revenue_generated}
                    comparison={selectedRep.team_aggregates.avg_revenue}
                    comparisonLabel="team avg"
                    trend={selectedRep.historical_trends.revenue_trend}
                    format="currency"
                  />
                  <MetricCard
                    label="Conversion Rate"
                    value={selectedRep.rep_metrics.conversion_rate}
                    comparison={selectedRep.team_aggregates.avg_conversion_rate}
                    comparisonLabel="team avg"
                    trend={selectedRep.historical_trends.conversion_trend}
                    format="percent"
                  />
                  <MetricCard
                    label="Follow-up Time"
                    value={selectedRep.rep_metrics.follow_up_time_hours}
                    comparison={selectedRep.team_aggregates.avg_follow_up_time_hours}
                    comparisonLabel="team avg (hrs)"
                    trend={selectedRep.rep_metrics.follow_up_time_hours < selectedRep.team_aggregates.avg_follow_up_time_hours ? 'up' : 'down'}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Performance DNA Radar */}
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-800 mb-6 flex items-center gap-2 uppercase tracking-widest">
                      <span className="w-1.5 h-6 bg-indigo-500 rounded-full"></span>
                      Performance DNA
                    </h3>
                    <div className="h-[280px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                          <PolarGrid stroke="#e2e8f0" />
                          <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }} />
                          <PolarRadiusAxis angle={30} domain={[0, 150]} tick={false} axisLine={false} />
                          <Radar
                            name={selectedRep.rep_metrics.name}
                            dataKey="A"
                            stroke="#4f46e5"
                            fill="#4f46e5"
                            fillOpacity={0.6}
                          />
                          <Tooltip
                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px' }}
                            formatter={(value: any) => [`${Math.round(value)}% of Team Avg`, 'Performance']}
                          />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Team Variance Bar Chart */}
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-800 mb-6 flex items-center gap-2 uppercase tracking-widest">
                      <span className="w-1.5 h-6 bg-slate-800 rounded-full"></span>
                      Team Variance (%)
                    </h3>
                    <div className="h-[280px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={varianceData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                          <XAxis type="number" domain={[-50, 50]} hide />
                          <YAxis dataKey="metric" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 600, fill: '#64748b' }} />
                          <Tooltip
                            cursor={{ fill: '#f8fafc' }}
                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                            formatter={(value: any) => [`${value.toFixed(1)}%`, 'Variance']}
                          />
                          <ReferenceLine x={0} stroke="#94a3b8" />
                          <Bar dataKey="variance" radius={[0, 4, 4, 0]}>
                            {varianceData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.variance >= 0 ? '#10b981' : '#f43f5e'} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex justify-between items-center">
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
                      <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      Autonomous Logic Output
                    </h3>
                    {analysis && <RiskBadge level={analysis.risk_level || 'low'} />}
                  </div>
                  <div className="p-6">
                    {loading ? (
                      <div className="py-12 flex flex-col items-center justify-center space-y-4">
                        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                        <p className="text-slate-500 font-medium animate-pulse">Analyzing multi-dimensional metrics...</p>
                      </div>
                    ) : error ? (
                      <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-700">
                        <p className="font-bold flex items-center gap-2">
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
                          Analysis Failure
                        </p>
                        <p className="text-sm mt-1">{error}</p>
                      </div>
                    ) : analysis ? (
                      <div className="space-y-8">
                        <section>
                          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Deterministic Explanation</h4>
                          <p className="text-slate-700 leading-relaxed font-medium bg-slate-50 p-4 rounded-xl border border-slate-100">
                            {analysis.performance_summary}
                          </p>
                        </section>

                        <section>
                          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Executive Leaderboard Insight</h4>
                          <div className="bg-indigo-600 p-5 rounded-xl shadow-lg shadow-indigo-200">
                            <p className="text-white font-bold text-lg leading-tight">
                              {analysis.leaderboard_insight}
                            </p>
                          </div>
                        </section>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                          <div className="bg-slate-50 p-5 rounded-xl border border-slate-100">
                            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Predictive outlook</h4>
                            <div className={`inline-block px-3 py-1 rounded-full text-xs font-bold mb-3 ${analysis.next_period_outlook === 'likely_improve' ? 'bg-emerald-100 text-emerald-700' :
                              analysis.next_period_outlook === 'likely_decline' ? 'bg-rose-100 text-rose-700' : 'bg-slate-200 text-slate-700'
                              }`}>
                              {(analysis.next_period_outlook || 'stable').replace('_', ' ').toUpperCase()}
                            </div>
                            <p className="text-slate-600 text-sm font-medium leading-relaxed">{analysis.confidence_basis}</p>
                          </div>
                          <div className="bg-slate-50 p-5 rounded-xl border border-slate-100">
                            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Risk audit</h4>
                            <div className="mb-3"><RiskBadge level={analysis.risk_level || 'low'} /></div>
                            <p className="text-slate-600 text-sm font-medium leading-relaxed italic">"{analysis.risk_reason}"</p>
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="space-y-8">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-full min-h-[400px]">
                  <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                    <svg className="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                    Actionable Coaching
                  </h3>

                  {loading ? (
                    <div className="space-y-4">
                      {[1, 2, 3].map(i => <div key={i} className="h-16 bg-slate-50 rounded-xl animate-pulse" />)}
                    </div>
                  ) : error ? (
                    <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl">
                      <p className="font-bold text-rose-700 text-sm mb-1 flex items-center gap-2">
                        <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
                        Engine Error
                      </p>
                      <p className="text-rose-600 text-xs font-mono break-all">{error}</p>
                    </div>
                  ) : analysis?.coaching_actions ? (
                    <ul className="space-y-4">
                      {analysis.coaching_actions.map((action, idx) => (
                        <li key={idx} className="group p-4 bg-white border-2 border-slate-50 rounded-xl transition-all hover:border-indigo-500 hover:shadow-md">
                          <div className="flex items-start gap-3">
                            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-black">{idx + 1}</span>
                            <p className="text-slate-800 font-bold text-sm leading-tight">{action}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-slate-300">
                      <svg className="w-12 h-12 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                      </svg>
                      <p className="text-xs font-bold uppercase tracking-widest">Synthesis Pending</p>
                    </div>
                  )}
                </div>

                <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl border border-slate-800">
                  <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 mb-6">Revenue Context</h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center py-2 border-b border-slate-800/50">
                      <span className="text-xs text-slate-400 font-medium">Industry</span>
                      <span className="text-xs font-bold text-indigo-400">{selectedRep.organization_context.industry}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-slate-800/50">
                      <span className="text-xs text-slate-400 font-medium">Sales Model</span>
                      <span className="text-xs font-bold uppercase">{selectedRep.organization_context.sales_model}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-slate-800/50">
                      <span className="text-xs text-slate-400 font-medium">Sales Cycle</span>
                      <span className="text-xs font-bold">{selectedRep.organization_context.sales_cycle_days} Days</span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                      <span className="text-xs text-slate-400 font-medium">Team Size</span>
                      <span className="text-xs font-bold">{selectedRep.organization_context.team_size} Nodes</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="fixed bottom-0 w-full bg-white/90 backdrop-blur-sm border-t border-slate-200 py-2.5 px-6 z-40">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
            LeadGen Engine Node • Multi-Format Logic Active
          </p>
          <div className="flex items-center gap-2">
            <span className={`w-1.5 h-1.5 rounded-full ${allReps.length > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
            <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest">
              {allReps.length > 0 ? `Active Dataset: ${allReps.length} records • CSV/XLSX Mode` : 'Awaiting initialization feed'}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
