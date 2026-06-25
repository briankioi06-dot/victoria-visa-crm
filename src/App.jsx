import { useState, useMemo, useEffect, useCallback } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend
} from "recharts";
import {
  leadsAPI, clientsAPI, applicationsAPI, tasksAPI,
  paymentsAPI, employeesAPI, dashboardAPI, appointmentsAPI,
  campaignsAPI, authAPI
} from "./api";
import Login from "./Login";

// ── STYLE MAPS ────────────────────────────────────────────────────────────────
const SC = {
  "New":"bg-blue-100 text-blue-700","Follow Up":"bg-amber-100 text-amber-700",
  "Not Converted":"bg-red-100 text-red-600","Converted":"bg-emerald-100 text-emerald-700",
  "Lost":"bg-gray-100 text-gray-500","Approved":"bg-emerald-100 text-emerald-700",
  "Rejected":"bg-red-100 text-red-600","Under Review":"bg-blue-100 text-blue-700",
  "Awaiting Decision":"bg-orange-100 text-orange-700","Documents Pending":"bg-yellow-100 text-yellow-700",
  "Submitted":"bg-purple-100 text-purple-700","Pending":"bg-amber-100 text-amber-700",
  "Completed":"bg-emerald-100 text-emerald-700","High":"bg-red-100 text-red-700",
  "Medium":"bg-amber-100 text-amber-700","Low":"bg-blue-100 text-blue-600",
  "Warm":"bg-orange-100 text-orange-700","Cold":"bg-sky-100 text-sky-700",
  "Hot":"bg-red-100 text-red-700","Verified":"bg-emerald-100 text-emerald-700",
  "Uploaded":"bg-blue-100 text-blue-700","Missing":"bg-red-100 text-red-500",
  "Needs Correction":"bg-orange-100 text-orange-600",
  "Public Holiday":"bg-blue-100 text-blue-700","Religious Holiday":"bg-purple-100 text-purple-700",
  "Embassy Closure":"bg-red-100 text-red-700",
};
const COLORS = ["#2563EB","#10B981","#F59E0B","#EF4444","#8B5CF6","#06B6D4","#F97316","#EC4899"];

// ── SHARED COMPONENTS ─────────────────────────────────────────────────────────
const Bdg = ({ t }) => (
  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold ${SC[t] || "bg-gray-100 text-gray-500"}`}>{t}</span>
);
const Av = ({ n, sz = "sm", bg = "bg-[#1E3A8A]" }) => {
  const s = sz === "xl" ? "w-14 h-14 text-xl" : sz === "lg" ? "w-11 h-11 text-lg" : "w-8 h-8 text-sm";
  return <div className={`${s} ${bg} rounded-full text-white flex items-center justify-center font-bold shrink-0`}>{n?.[0] || "?"}</div>;
};
const Modal = ({ children, onClose }) => (
  <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-3 backdrop-blur-sm"
    onClick={e => e.target === e.currentTarget && onClose()}>
    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto border border-gray-100">
      {children}
    </div>
  </div>
);
const Spinner = () => (
  <div className="flex items-center justify-center py-16">
    <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
  </div>
);
const ErrMsg = ({ msg, onRetry }) => (
  <div className="text-center py-12">
    <div className="text-4xl mb-3">⚠️</div>
    <p className="text-red-500 font-semibold mb-4">{msg}</p>
    {onRetry && <button onClick={onRetry} className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-blue-700">Retry</button>}
  </div>
);

// ── MAIN APP ──────────────────────────────────────────────────────────────────
export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("vvc_user")); } catch { return null; }
  });

  const [page, setPage] = useState("dashboard");
  const [sb, setSb] = useState(true);
  const [dark, setDark] = useState(false);
  const [q, setQ] = useState("");
  const [notif, setNotif] = useState(true);
  const [role, setRole] = useState("Super Admin");

  // ── DATA STATE ──────────────────────────────────────────────────────────────
  const [leads, setLeads] = useState([]);
  const [clients, setClients] = useState([]);
  const [applications, setApplications] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [payments, setPayments] = useState([]);
  const [consultants, setConsultants] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [comms, setComms] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [dashStats, setDashStats] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState({});
  const [errors, setErrors] = useState({});

  // ── FILTER STATE ────────────────────────────────────────────────────────────
  const [fStatus, setFStatus] = useState("");
  const [fCons, setFCons] = useState("");
  const [fDest, setFDest] = useState("");
  const [fScore, setFScore] = useState("");
  const [leadModal, setLeadModal] = useState(null);
  const [appModal, setAppModal] = useState(null);
  const [clientModal, setClientModal] = useState(null);
  const [addLeadOpen, setAddLeadOpen] = useState(false);
  const [newLead, setNewLead] = useState({ full_name:"", phone:"", email:"", destination:"Australia", visa_type:"Visit Visa", lead_source:"Facebook", consultant_id:"", status:"New", notes:"" });

  // ── HELPERS ─────────────────────────────────────────────────────────────────
  const setLoad = (key, val) => setLoading(p => ({ ...p, [key]: val }));
  const setErr = (key, val) => setErrors(p => ({ ...p, [key]: val }));

  const bg = dark ? "bg-gray-950 text-gray-100" : "bg-slate-50 text-gray-900";
  const card = dark ? "bg-gray-800 border-gray-700 text-gray-100" : "bg-white border-gray-100 text-gray-900";
  const th = dark ? "bg-gray-700 text-gray-300" : "bg-gray-50 text-gray-500";
  const inp = dark ? "bg-gray-700 border-gray-600 text-gray-100 placeholder-gray-400" : "bg-white border-gray-200 placeholder-gray-400";
  const hov = dark ? "hover:bg-gray-700" : "hover:bg-slate-50";
  const muted = dark ? "text-gray-400" : "text-gray-500";

  // ── DATA FETCHERS ───────────────────────────────────────────────────────────
  const fetchLeads = useCallback(async () => {
    setLoad("leads", true); setErr("leads", "");
    try {
      const { data } = await leadsAPI.getAll({ search: q, status: fStatus, destination: fDest, score: fScore });
      setLeads(data.data || []);
    } catch (e) { setErr("leads", e.response?.data?.message || "Failed to load leads"); }
    finally { setLoad("leads", false); }
  }, [q, fStatus, fDest, fScore]);

  const fetchClients = useCallback(async () => {
    setLoad("clients", true);
    try { const { data } = await clientsAPI.getAll(); setClients(data.data || []); }
    catch (e) { setErr("clients", e.response?.data?.message || "Failed to load clients"); }
    finally { setLoad("clients", false); }
  }, []);

  const fetchApplications = useCallback(async () => {
    setLoad("apps", true);
    try { const { data } = await applicationsAPI.getAll(); setApplications(data.data || []); }
    catch (e) { setErr("apps", e.response?.data?.message || "Failed to load applications"); }
    finally { setLoad("apps", false); }
  }, []);

  const fetchTasks = useCallback(async () => {
    setLoad("tasks", true);
    try { const { data } = await tasksAPI.getAll(); setTasks(data.data || []); }
    catch (e) { setErr("tasks", e.response?.data?.message || "Failed to load tasks"); }
    finally { setLoad("tasks", false); }
  }, []);

  const fetchPayments = useCallback(async () => {
    setLoad("payments", true);
    try { const { data } = await paymentsAPI.getAll(); setPayments(data.data || []); }
    catch (e) { setErr("payments", e.response?.data?.message || "Failed to load payments"); }
    finally { setLoad("payments", false); }
  }, []);

  const fetchConsultants = useCallback(async () => {
    setLoad("consultants", true);
    try { const { data } = await employeesAPI.getAll(); setConsultants(data.data || []); }
    catch (e) { console.error("Failed to load consultants", e); }
  }, []);

  const fetchHolidays = useCallback(async () => {
    try { const { data } = await dashboardAPI.getHolidays(); setHolidays(data.data || []); }
    catch (e) { console.error("Failed to load holidays", e); }
  }, []);

  const fetchComms = useCallback(async () => {
    setLoad("comms", true);
    try { const { data } = await dashboardAPI.getComms({ limit: 20 }); setComms(data.data || []); }
    catch (e) { console.error("Failed to load communications", e); }
    finally { setLoad("comms", false); }
  }, []);

  const fetchDocuments = useCallback(async () => {
    setLoad("documents", true);
    try { const { data } = await dashboardAPI.getDocs(); setDocuments(data.data || []); }
    catch (e) { console.error("Failed to load documents", e); }
    finally { setLoad("documents", false); }
  }, []);

  const fetchDashboard = useCallback(async () => {
    setLoad("dashboard", true);
    try { const { data } = await dashboardAPI.getStats(); setDashStats(data.data); }
    catch (e) { setErr("dashboard", e.response?.data?.message || "Failed to load dashboard"); }
    finally { setLoad("dashboard", false); }
  }, []);

  const fetchCampaigns = useCallback(async () => {
    try {
      const [c, t] = await Promise.all([campaignsAPI.getAll(), campaignsAPI.getTemplates()]);
      setCampaigns(c.data.data || []);
      setTemplates(t.data.data || []);
    } catch (e) { console.error("Failed to load campaigns", e); }
  }, []);

  // Load data on page change
  useEffect(() => {
    if (!currentUser) return;
    if (page === "dashboard") fetchDashboard();
    if (page === "leads") fetchLeads();
    if (page === "clients") fetchClients();
    if (page === "applications") { fetchApplications(); fetchClients(); }
    if (page === "tasks") { fetchTasks(); fetchConsultants(); }
    if (page === "payments") fetchPayments();
    if (page === "consultants") fetchConsultants();
    if (page === "communications") { fetchComms(); fetchConsultants(); }
    if (page === "documents") fetchDocuments();
    if (page === "holidays") fetchHolidays();
    if (page === "settings") { fetchConsultants(); fetchCampaigns(); }
  }, [page, currentUser]);

  // Re-fetch leads on filter change
  useEffect(() => {
    if (currentUser && page === "leads") {
      const t = setTimeout(fetchLeads, 300);
      return () => clearTimeout(t);
    }
  }, [q, fStatus, fDest, fScore, fCons]);

  // Filter leads client-side for consultant (since backend joins)
  const fl = useMemo(() => {
    if (!fCons) return leads;
    return leads.filter(l => l.consultant_name === fCons);
  }, [leads, fCons]);

  // ── AUTH ────────────────────────────────────────────────────────────────────
  const handleLogin = (user) => setCurrentUser(user);
  const handleLogout = () => {
    localStorage.removeItem("vvc_token");
    localStorage.removeItem("vvc_user");
    setCurrentUser(null);
  };

  if (!currentUser) return <Login onLogin={handleLogin} />;

  // ── ADD LEAD ────────────────────────────────────────────────────────────────
  const doAddLead = async () => {
    try {
      const payload = {
        ...newLead,
        whatsapp: newLead.phone,
        nationality: "Kenyan",
        current_country: "Kenya",
        consultant_id: newLead.consultant_id || null,
      };
      const { data } = await leadsAPI.create(payload);
      setLeads(prev => [data.data, ...prev]);
      setAddLeadOpen(false);
      setNewLead({ full_name:"", phone:"", email:"", destination:"Australia", visa_type:"Visit Visa", lead_source:"Facebook", consultant_id:"", status:"New", notes:"" });
    } catch (e) {
      alert(e.response?.data?.message || "Failed to create lead");
    }
  };

  const totalRev = payments.reduce((s, p) => s + Number(p.amount_paid || 0), 0);
  const totalOut = payments.reduce((s, p) => s + (Number(p.amount || 0) - Number(p.amount_paid || 0)), 0);

  const navs = [
    { id:"dashboard", icon:"📊", label:"Dashboard" },
    { id:"leads", icon:"🎯", label:"Lead Management" },
    { id:"clients", icon:"👥", label:"Clients" },
    { id:"applications", icon:"📋", label:"Applications" },
    { id:"documents", icon:"📁", label:"Documents" },
    { id:"tasks", icon:"✅", label:"Tasks & Follow-Ups" },
    { id:"payments", icon:"💳", label:"Payments" },
    { id:"consultants", icon:"👤", label:"Consultants" },
    { id:"communications", icon:"💬", label:"Communications" },
    { id:"reports", icon:"📈", label:"Reports" },
    { id:"holidays", icon:"🗓️", label:"Holidays & Campaigns" },
    { id:"settings", icon:"⚙️", label:"Settings & RBAC" },
  ];

  // ── DASHBOARD ────────────────────────────────────────────────────────────────
  const Dashboard = () => {
    if (loading.dashboard) return <Spinner />;
    if (errors.dashboard) return <ErrMsg msg={errors.dashboard} onRetry={fetchDashboard} />;
    const d = dashStats;
    if (!d) return <Spinner />;
    const destData = (d.byDestination || []).map(r => ({ name: r.name, leads: Number(r.leads) }));
    const srcData = [
      { name:"Facebook", value: Number(d.leads?.facebook || 0) },
      { name:"Instagram", value: Number(d.leads?.instagram || 0) },
    ].filter(x => x.value > 0);
    const revData = (d.revenue || []).map(r => ({ mon: r.month?.slice(5) || r.mon, rev: Number(r.collected || r.rev || 0) }));
    const pipeData = [
      { name:"New", v: Number(d.leads?.new_leads || 0) },
      { name:"Follow Up", v: Number(d.leads?.follow_up || 0) },
      { name:"Not Conv.", v: Number(d.leads?.not_converted || 0) },
    ];
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            ["🎯","Total Leads",d.leads?.total||0,"This Month","#2563EB","leads"],
            ["👥","Active Clients",d.clients?.total||0,"In Pipeline","#10B981","clients"],
            ["📋","In Progress",d.applications?.in_progress||0,"Applications","#F59E0B","applications"],
            ["✅","Approved",d.applications?.approved||0,"Visas","#10B981",""],
          ].map(([ic,lb,vl,sb2,cl,pg]) => (
            <div key={lb} onClick={() => pg && setPage(pg)}
              className={`${card} border rounded-2xl p-4 shadow-sm ${pg?"cursor-pointer hover:shadow-md hover:-translate-y-0.5":""} transition-all`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">{ic}</span>
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background:cl+"20", color:cl }}>{sb2}</span>
              </div>
              <div className="text-2xl font-black" style={{ color:cl }}>{vl}</div>
              <div className={`text-xs mt-0.5 font-medium ${muted}`}>{lb}</div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            ["💰","Revenue",`KES ${(Number(d.payments?.total_collected||0)/1000).toFixed(0)}K`,"Collected","#2563EB","payments"],
            ["⚠️","Outstanding",`KES ${(Number(d.payments?.outstanding||0)/1000).toFixed(0)}K`,"Balance Due","#EF4444","payments"],
            ["⏰","Pending Tasks",d.tasks?.pending||0,"Due Soon","#F59E0B","tasks"],
            ["📈","Conversion",`${d.leads?.total > 0 ? Math.round((Number(d.leads?.converted||0)/Number(d.leads?.total))*100) : 0}%`,"Lead→Client","#10B981",""],
          ].map(([ic,lb,vl,sb2,cl,pg]) => (
            <div key={lb} onClick={() => pg && setPage(pg)}
              className={`${card} border rounded-2xl p-4 shadow-sm ${pg?"cursor-pointer hover:shadow-md hover:-translate-y-0.5":""} transition-all`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">{ic}</span>
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background:cl+"20", color:cl }}>{sb2}</span>
              </div>
              <div className="text-2xl font-black" style={{ color:cl }}>{vl}</div>
              <div className={`text-xs mt-0.5 font-medium ${muted}`}>{lb}</div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className={`${card} border rounded-2xl p-5 shadow-sm lg:col-span-2`}>
            <h3 className="font-bold text-sm mb-3">🌍 Leads by Destination</h3>
            <ResponsiveContainer width="100%" height={170}>
              <BarChart data={destData} margin={{ top:0, right:0, left:-20, bottom:0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={dark?"#374151":"#f1f5f9"} />
                <XAxis dataKey="name" tick={{ fontSize:11, fill:dark?"#9CA3AF":"#6B7280" }} />
                <YAxis tick={{ fontSize:11, fill:dark?"#9CA3AF":"#6B7280" }} />
                <Tooltip contentStyle={{ borderRadius:8, border:"none", background:dark?"#1F2937":"white", fontSize:12 }} />
                <Bar dataKey="leads" fill="#2563EB" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className={`${card} border rounded-2xl p-5 shadow-sm`}>
            <h3 className="font-bold text-sm mb-3">📣 Lead Sources</h3>
            <ResponsiveContainer width="100%" height={130}>
              <PieChart>
                <Pie data={srcData} cx="50%" cy="50%" innerRadius={35} outerRadius={55} paddingAngle={3} dataKey="value">
                  {srcData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius:8, border:"none", fontSize:11 }} />
              </PieChart>
            </ResponsiveContainer>
            {srcData.map((s, i) => (
              <div key={i} className="flex items-center justify-between text-xs mt-1.5">
                <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full" style={{ background:COLORS[i] }} /><span className={muted}>{s.name}</span></div>
                <span className="font-bold">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className={`${card} border rounded-2xl p-5 shadow-sm lg:col-span-2`}>
            <h3 className="font-bold text-sm mb-3">💰 Monthly Revenue (KES)</h3>
            <ResponsiveContainer width="100%" height={140}>
              <LineChart data={revData} margin={{ top:0, right:0, left:-20, bottom:0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={dark?"#374151":"#f1f5f9"} />
                <XAxis dataKey="mon" tick={{ fontSize:11, fill:dark?"#9CA3AF":"#6B7280" }} />
                <YAxis tick={{ fontSize:11, fill:dark?"#9CA3AF":"#6B7280" }} />
                <Tooltip formatter={v => [`KES ${Number(v).toLocaleString()}`, ""]} contentStyle={{ borderRadius:8, border:"none", fontSize:11 }} />
                <Line type="monotone" dataKey="rev" stroke="#10B981" strokeWidth={2.5} dot={{ fill:"#10B981", r:4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className={`${card} border rounded-2xl p-5 shadow-sm`}>
            <h3 className="font-bold text-sm mb-3">👤 Consultant Targets</h3>
            {(d.consultantPerformance || []).map(c => (
              <div key={c.id} className="mb-3">
                <div className="flex justify-between text-xs mb-1">
                  <div className="flex items-center gap-1.5"><Av n={c.name} sz="sm" /><span className="font-semibold">{c.name}</span></div>
                  <span className={muted}>{c.leads}/{c.target}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-gray-100">
                  <div className="h-2 rounded-full bg-[#2563EB]" style={{ width:`${Math.min((c.leads/Math.max(c.target,1))*100,100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className={`${card} border rounded-2xl p-5 shadow-sm`}>
            <h3 className="font-bold text-sm mb-3">📊 Lead Pipeline</h3>
            {pipeData.map((s, i) => (
              <div key={i} className="flex items-center gap-2 mb-2.5">
                <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background:COLORS[i] }} />
                <span className={`flex-1 text-sm ${muted}`}>{s.name}</span>
                <span className="font-bold text-sm">{s.v}</span>
                <div className="w-16 h-1.5 rounded-full bg-gray-100">
                  <div className="h-full rounded-full" style={{ width:`${Math.max((s.v/Math.max(Number(d.leads?.total),1))*100,0)}%`, background:COLORS[i] }} />
                </div>
              </div>
            ))}
          </div>
          <div className={`${card} border rounded-2xl p-5 shadow-sm`}>
            <h3 className="font-bold text-sm mb-3">🕐 Recent Activity</h3>
            {(d.recentLeads || []).slice(0,5).map(l => (
              <div key={l.id} className="flex items-center gap-2 mb-2.5">
                <Av n={l.full_name} sz="sm" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold truncate">{l.full_name}</div>
                  <div className={`text-xs ${muted} truncate`}>{l.visa_type} → {l.destination}</div>
                </div>
                <Bdg t={l.status} />
              </div>
            ))}
          </div>
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-sm mb-3 text-amber-800">🗓️ Holiday Alerts</h3>
            {(d.holidayAlerts || []).slice(0,4).map(h => (
              <div key={h.id} className="mb-2.5 flex justify-between items-start gap-1">
                <div>
                  <div className="text-xs font-bold text-amber-900">{h.name}</div>
                  <div className="text-xs text-amber-700">{h.country} · {h.holiday_date}</div>
                </div>
                <span className="text-xs font-bold shrink-0" style={{ color:h.days_until<=0?"#EF4444":h.days_until<=7?"#F97316":h.days_until<=30?"#F59E0B":"#10B981" }}>
                  {h.days_until<=0?"TODAY":h.days_until<=7?`⚠️ ${h.days_until}d`:h.days_until<=30?`🔔 ${h.days_until}d`:`📅 ${h.days_until}d`}
                </span>
              </div>
            ))}
            <button onClick={() => setPage("holidays")} className="text-xs text-amber-700 font-bold hover:underline mt-1">View all →</button>
          </div>
        </div>
      </div>
    );
  };

  // ── LEADS PAGE ───────────────────────────────────────────────────────────────
  const Leads = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="🔍 Search leads…"
          className={`${inp} border rounded-xl px-3 py-2 text-sm flex-1 min-w-44 outline-none focus:ring-2 focus:ring-blue-500`} />
        {[
          { v:fStatus, fn:setFStatus, opts:["New","Follow Up","Not Converted","Converted","Lost"], ph:"Status" },
          { v:fCons,   fn:setFCons,   opts:consultants.map(c=>c.name),                           ph:"Consultant" },
          { v:fDest,   fn:setFDest,   opts:["Australia","Canada","UK","USA","Schengen","Germany","UAE"], ph:"Destination" },
          { v:fScore,  fn:setFScore,  opts:["Warm","Cold","Hot"],                                ph:"Score" },
        ].map((f, i) => (
          <select key={i} value={f.v} onChange={e => f.fn(e.target.value)}
            className={`${inp} border rounded-xl px-2 py-2 text-sm outline-none cursor-pointer`}>
            <option value="">All {f.ph}</option>
            {f.opts.map(o => <option key={o}>{o}</option>)}
          </select>
        ))}
        <button onClick={() => { setFStatus(""); setFCons(""); setFDest(""); setFScore(""); setQ(""); }}
          className={`${inp} border rounded-xl px-3 py-2 text-xs ${hov}`}>Clear</button>
        <button onClick={() => setAddLeadOpen(true)}
          className="bg-[#2563EB] text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-blue-700 shrink-0 shadow-sm">+ Add Lead</button>
      </div>
      {/* Stats strip */}
      <div className="flex flex-wrap gap-2">
        {[["Total",leads.length,"#2563EB"],["Follow Up",leads.filter(l=>l.status==="Follow Up").length,"#F59E0B"],
          ["Not Conv.",leads.filter(l=>l.status==="Not Converted").length,"#EF4444"],
          ["New",leads.filter(l=>l.status==="New").length,"#8B5CF6"],
          ["Showing",fl.length,"#6B7280"],
        ].map(([lb,vl,cl]) => (
          <div key={lb} className={`${card} border rounded-xl px-3 py-2 text-center shadow-sm`}>
            <div className="text-lg font-black" style={{ color:cl }}>{vl}</div>
            <div className={`text-xs ${muted}`}>{lb}</div>
          </div>
        ))}
      </div>
      {/* Add Lead Modal */}
      {addLeadOpen && (
        <Modal onClose={() => setAddLeadOpen(false)}>
          <div className="p-5">
            <h3 className="font-bold text-lg mb-4">➕ Add New Lead</h3>
            <div className="space-y-3">
              {[["Full Name","full_name","text"],["Phone / WhatsApp","phone","tel"],["Email","email","email"]].map(([lb,k,t]) => (
                <div key={k}>
                  <label className={`text-xs font-bold uppercase tracking-wide ${muted}`}>{lb}</label>
                  <input type={t} value={newLead[k]} onChange={e => setNewLead({...newLead,[k]:e.target.value})}
                    className={`${inp} border rounded-xl px-3 py-2 text-sm w-full mt-1 outline-none focus:ring-2 focus:ring-blue-500`} />
                </div>
              ))}
              <div className="grid grid-cols-2 gap-3">
                {[["Destination","destination",["Australia","Canada","UK","USA","Schengen","Germany","UAE","New Zealand"]],
                  ["Visa Type","visa_type",["Visit Visa","Tourist Visa","Study Visa","Work Visa","Family Reunion","Business Visa","Transit Visa"]]
                ].map(([lb,k,opts]) => (
                  <div key={k}>
                    <label className={`text-xs font-bold uppercase tracking-wide ${muted}`}>{lb}</label>
                    <select value={newLead[k]} onChange={e => setNewLead({...newLead,[k]:e.target.value})}
                      className={`${inp} border rounded-xl px-2 py-2 text-sm w-full mt-1 outline-none`}>
                      {opts.map(o => <option key={o}>{o}</option>)}
                    </select>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`text-xs font-bold uppercase tracking-wide ${muted}`}>Consultant</label>
                  <select value={newLead.consultant_id} onChange={e => setNewLead({...newLead,consultant_id:e.target.value})}
                    className={`${inp} border rounded-xl px-2 py-2 text-sm w-full mt-1 outline-none`}>
                    <option value="">Unassigned</option>
                    {consultants.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className={`text-xs font-bold uppercase tracking-wide ${muted}`}>Source</label>
                  <select value={newLead.lead_source} onChange={e => setNewLead({...newLead,lead_source:e.target.value})}
                    className={`${inp} border rounded-xl px-2 py-2 text-sm w-full mt-1 outline-none`}>
                    {["Facebook","Instagram","WhatsApp","Referral","Walk-in","Website"].map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className={`text-xs font-bold uppercase tracking-wide ${muted}`}>Notes</label>
                <textarea rows={2} value={newLead.notes} onChange={e => setNewLead({...newLead,notes:e.target.value})}
                  className={`${inp} border rounded-xl px-3 py-2 text-sm w-full mt-1 outline-none`} />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={doAddLead} className="flex-1 bg-[#2563EB] text-white py-2.5 rounded-xl font-bold text-sm hover:bg-blue-700">✓ Save Lead</button>
              <button onClick={() => setAddLeadOpen(false)} className={`flex-1 border py-2.5 rounded-xl text-sm ${hov}`}>Cancel</button>
            </div>
          </div>
        </Modal>
      )}
      {/* Lead Detail Modal */}
      {leadModal && (
        <Modal onClose={() => setLeadModal(null)}>
          <div className="p-5">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <Av n={leadModal.full_name} sz="xl" />
                <div>
                  <h3 className="font-bold text-lg">{leadModal.full_name}</h3>
                  <p className={`text-sm ${muted}`}>{leadModal.lead_code} · {leadModal.created_at?.slice(0,10)}</p>
                  <div className="flex gap-1 mt-1"><Bdg t={leadModal.status} />{leadModal.score && <Bdg t={leadModal.score} />}</div>
                </div>
              </div>
              <button onClick={() => setLeadModal(null)} className={`w-8 h-8 rounded-full ${hov} flex items-center justify-center text-xl font-bold ${muted}`}>×</button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {[["📞 Phone",leadModal.phone],["💬 WhatsApp",leadModal.whatsapp],
                ["✉️ Email",leadModal.email||"—"],["🌍 Destination",leadModal.destination],
                ["📋 Visa",leadModal.visa_type],["📣 Source",leadModal.lead_source],
                ["👤 Consultant",leadModal.consultant_name||"Unassigned"],["🎓 Education",leadModal.education||"—"],
                ["📞 Call Status",leadModal.call_status||"—"],["📅 Follow Up",leadModal.follow_up_date||"—"],
                ["🗺️ Nationality",leadModal.nationality||"—"],["🔄 Status",leadModal.status],
              ].map(([k,v]) => (
                <div key={k} className={`${dark?"bg-gray-700":"bg-gray-50"} rounded-xl p-2.5`}>
                  <div className={`text-xs ${muted}`}>{k}</div>
                  <div className="font-semibold text-sm truncate">{v}</div>
                </div>
              ))}
            </div>
            {leadModal.notes && (
              <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-sm">
                <span className="font-bold text-amber-800">📝 </span>
                <span className="text-amber-700">{leadModal.notes}</span>
              </div>
            )}
            <div className="flex gap-2 mt-4">
              <a href={`https://wa.me/${leadModal.whatsapp?.replace(/[^0-9]/g,"")}`} target="_blank" rel="noreferrer"
                className="flex-1 bg-[#25D366] text-white py-2.5 rounded-xl text-sm font-bold text-center hover:bg-green-600">💬 WhatsApp</a>
              <a href={`tel:${leadModal.phone}`} className="flex-1 bg-[#2563EB] text-white py-2.5 rounded-xl text-sm font-bold text-center hover:bg-blue-700">📞 Call</a>
              <a href={`mailto:${leadModal.email}`} className={`flex-1 border py-2.5 rounded-xl text-sm font-bold text-center ${hov}`}>✉️ Email</a>
            </div>
          </div>
        </Modal>
      )}
      {loading.leads ? <Spinner /> : errors.leads ? <ErrMsg msg={errors.leads} onRetry={fetchLeads} /> : (
        <div className={`${card} border rounded-2xl shadow-sm overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className={th}>
                {["ID","Lead","Phone","Destination","Visa","Score","Call","Status","Consultant","Follow Up","⋯"].map(h => (
                  <th key={h} className="px-3 py-3 text-left text-xs font-bold uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {fl.map(l => (
                  <tr key={l.id} onClick={() => setLeadModal(l)}
                    className={`border-t ${dark?"border-gray-700":"border-gray-50"} ${hov} cursor-pointer transition-colors`}>
                    <td className="px-3 py-2.5 font-mono text-xs text-gray-400">{l.lead_code}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <Av n={l.full_name} sz="sm" />
                        <div>
                          <div className="font-semibold whitespace-nowrap">{l.full_name}</div>
                          <div className={`text-xs ${muted}`}>{l.email || l.nationality}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs whitespace-nowrap">{l.phone}</td>
                    <td className="px-3 py-2.5 text-xs font-medium whitespace-nowrap">🌍 {l.destination}</td>
                    <td className="px-3 py-2.5 text-xs whitespace-nowrap">{l.visa_type}</td>
                    <td className="px-3 py-2.5">{l.score && <Bdg t={l.score} />}</td>
                    <td className={`px-3 py-2.5 text-xs font-semibold ${l.call_status==="Answered"?"text-emerald-600":l.call_status==="Unanswered"?"text-red-500":l.call_status==="Mteja"?"text-amber-500":"text-gray-400"}`}>{l.call_status||"—"}</td>
                    <td className="px-3 py-2.5"><Bdg t={l.status} /></td>
                    <td className="px-3 py-2.5">
                      {l.consultant_name && <div className="flex items-center gap-1.5"><Av n={l.consultant_name} sz="sm" bg="bg-indigo-600" /><span className="text-xs font-medium">{l.consultant_name}</span></div>}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-gray-400 whitespace-nowrap">{l.follow_up_date||"—"}</td>
                    <td className="px-3 py-2.5 text-blue-500 text-xs font-bold">View</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className={`px-4 py-2 text-xs ${muted} border-t ${dark?"border-gray-700":"border-gray-100"}`}>
              Showing {fl.length} of {leads.length} leads
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // ── CLIENTS PAGE ─────────────────────────────────────────────────────────────
  const Clients = () => (
    <div className="space-y-4">
      {clientModal && (
        <Modal onClose={() => setClientModal(null)}>
          <div className="p-5">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-3">
                <Av n={clientModal.full_name} sz="xl" bg="bg-[#10B981]" />
                <div>
                  <h3 className="font-bold text-lg">{clientModal.full_name}</h3>
                  <p className={`text-sm ${muted}`}>{clientModal.client_code}</p>
                </div>
              </div>
              <button onClick={() => setClientModal(null)} className="text-xl font-bold text-gray-400">×</button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {[["Passport",clientModal.passport_number],["DOB",clientModal.date_of_birth],
                ["Gender",clientModal.gender],["Education",clientModal.education_level],
                ["Employment",clientModal.employment_status],["Marital",clientModal.marital_status],
                ["Nationality",clientModal.nationality],["Consultant",clientModal.consultant_name],
                ["Phone",clientModal.phone],["Joined",clientModal.joined_date],
              ].map(([k,v]) => (
                <div key={k} className={`${dark?"bg-gray-700":"bg-gray-50"} rounded-xl p-2.5`}>
                  <div className={`text-xs ${muted}`}>{k}</div>
                  <div className="font-semibold text-sm">{v||"—"}</div>
                </div>
              ))}
              <div className={`${dark?"bg-gray-700":"bg-gray-50"} rounded-xl p-2.5 col-span-2`}>
                <div className={`text-xs ${muted}`}>Address</div>
                <div className="font-semibold text-sm">{clientModal.address||"—"}</div>
              </div>
              <div className={`${dark?"bg-gray-700":"bg-gray-50"} rounded-xl p-2.5 col-span-2`}>
                <div className={`text-xs ${muted}`}>Emergency Contact</div>
                <div className="font-semibold text-sm">{clientModal.emergency_contact||"—"}</div>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <a href={`tel:${clientModal.phone}`} className="flex-1 bg-[#2563EB] text-white py-2 rounded-xl text-sm font-bold text-center">📞 Call</a>
              <a href={`mailto:${clientModal.email}`} className={`flex-1 border py-2 rounded-xl text-sm font-bold text-center ${hov}`}>✉️ Email</a>
            </div>
          </div>
        </Modal>
      )}
      <div className="flex justify-between items-center flex-wrap gap-2">
        <p className={`text-sm ${muted}`}>{clients.length} active clients</p>
        <button className="bg-[#2563EB] text-white px-4 py-2 rounded-xl text-sm font-bold shadow-sm">+ Add Client</button>
      </div>
      {loading.clients ? <Spinner /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {clients.map(c => {
            const cDocs = documents.filter(d => d.client_id === c.id);
            const verified = cDocs.filter(d => d.status === "Verified").length;
            const cApps = applications.filter(a => a.client_id === c.id);
            return (
              <div key={c.id} className={`${card} border rounded-2xl p-5 shadow-sm hover:shadow-md transition-all`}>
                <div className="flex items-start gap-3 mb-3">
                  <Av n={c.full_name} sz="xl" />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <h4 className="font-bold">{c.full_name}</h4>
                      <span className="font-mono text-xs text-gray-400">{c.client_code}</span>
                    </div>
                    <p className={`text-sm ${muted}`}>{c.email}</p>
                    <p className={`text-sm ${muted}`}>{c.phone}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <Av n={c.consultant_name} sz="sm" bg="bg-indigo-500" />
                      <span className="text-xs font-medium">{c.consultant_name||"Unassigned"}</span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-xs mb-3">
                  {[["Nationality",c.nationality],["Education",c.education_level],["Employment",c.employment_status]].map(([k,v]) => (
                    <div key={k} className={`${dark?"bg-gray-700":"bg-gray-50"} rounded-lg p-2`}>
                      <div className={muted}>{k}</div><div className="font-semibold">{v||"—"}</div>
                    </div>
                  ))}
                </div>
                {verified > 0 && (
                  <div className="mb-3">
                    <div className="flex justify-between text-xs mb-1">
                      <span className={muted}>Document Completion</span>
                      <span className="font-bold text-[#10B981]">{verified}/{Math.max(cDocs.length,9)}</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-gray-100">
                      <div className="h-full rounded-full bg-[#10B981]" style={{ width:`${(verified/Math.max(cDocs.length,9))*100}%` }} />
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap gap-1 mb-3">{cApps.map(a => <Bdg key={a.id} t={a.status} />)}</div>
                <div className="flex gap-1.5">
                  <button onClick={() => setPage("applications")} className={`flex-1 text-xs border rounded-lg py-1.5 ${hov}`}>📋 Apps</button>
                  <button onClick={() => setPage("documents")} className={`flex-1 text-xs border rounded-lg py-1.5 ${hov}`}>📁 Docs</button>
                  <button onClick={() => setClientModal(c)} className="flex-1 text-xs bg-[#2563EB] text-white rounded-lg py-1.5 font-bold hover:bg-blue-700">View</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // ── APPLICATIONS PAGE ────────────────────────────────────────────────────────
  const Applications = () => (
    <div className="space-y-4">
      {appModal && (
        <Modal onClose={() => setAppModal(null)}>
          <div className="p-5">
            <div className="flex justify-between items-start mb-4">
              <div><h3 className="font-bold text-lg">{appModal.app_code}</h3>
                <p className={`text-sm ${muted}`}>{appModal.client_name}</p><div className="mt-1"><Bdg t={appModal.status} /></div>
              </div>
              <button onClick={() => setAppModal(null)} className="text-xl font-bold text-gray-400">×</button>
            </div>
            {[["🌍 Country",appModal.country],["📋 Visa",appModal.visa_type],["👤 Consultant",appModal.consultant_name],
              ["📅 App Date",appModal.application_date],["📤 Submitted",appModal.submission_date||"Pending"],
              ["✈️ Travel",appModal.travel_date],["🗓️ Decision",appModal.decision_date||"Awaiting"],["🎓 Intake",appModal.intake_date||"N/A"],
            ].map(([k,v]) => (
              <div key={k} className={`flex justify-between py-2 border-b ${dark?"border-gray-700":"border-gray-50"}`}>
                <span className={muted}>{k}</span><span className="font-semibold">{v||"—"}</span>
              </div>
            ))}
            {appModal.notes && <div className="mt-3 p-3 bg-blue-50 rounded-xl text-sm text-blue-800 font-medium">{appModal.notes}</div>}
          </div>
        </Modal>
      )}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[["📄 Docs Pending","Documents Pending","#F59E0B"],["🔍 Under Review","Under Review","#2563EB"],
          ["⏳ Awaiting","Awaiting Decision","#F97316"],["✅ Approved","Approved","#10B981"]
        ].map(([lb,s,cl]) => (
          <div key={s} className={`${card} border rounded-2xl p-4 shadow-sm text-center`}>
            <div className="text-2xl font-black mb-1" style={{ color:cl }}>{applications.filter(a=>a.status===s).length}</div>
            <div className={`text-xs ${muted}`}>{lb}</div>
          </div>
        ))}
      </div>
      {loading.apps ? <Spinner /> : (
        <div className={`${card} border rounded-2xl shadow-sm overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className={th}>
                {["App ID","Client","Country","Visa Type","Status","Consultant","Travel Date","Notes","⋯"].map(h => (
                  <th key={h} className="px-3 py-3 text-left text-xs font-bold uppercase whitespace-nowrap">{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {applications.map(a => (
                  <tr key={a.id} onClick={() => setAppModal(a)}
                    className={`border-t ${dark?"border-gray-700":"border-gray-50"} ${hov} cursor-pointer`}>
                    <td className="px-3 py-3 font-mono text-xs text-gray-400">{a.app_code}</td>
                    <td className="px-3 py-3 font-semibold whitespace-nowrap">{a.client_name}</td>
                    <td className="px-3 py-3 text-xs">🌍 {a.country}</td>
                    <td className="px-3 py-3 text-xs">{a.visa_type}</td>
                    <td className="px-3 py-3"><Bdg t={a.status} /></td>
                    <td className="px-3 py-3 text-xs">{a.consultant_name}</td>
                    <td className="px-3 py-3 text-xs text-gray-400">{a.travel_date}</td>
                    <td className="px-3 py-3 text-xs max-w-xs truncate" title={a.notes}>{a.notes}</td>
                    <td className="px-3 py-3 text-blue-500 text-xs font-bold">Details</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );

  // ── DOCUMENTS PAGE ───────────────────────────────────────────────────────────
  const Documents = () => {
    const dTypes = [["passport","Passport"],["academic_certificates","Academic"],["bank_statements","Bank Stmts"],
      ["employment_documents","Employment"],["police_clearance","Police Clr."],["medical_reports","Medical"],
      ["invitation_letters","Invite Ltr"],["travel_insurance","Insurance"],["visa_forms","Visa Forms"]];
    const sC = { Verified:"text-emerald-700 bg-emerald-50 border-emerald-200", Uploaded:"text-blue-700 bg-blue-50 border-blue-200", Missing:"text-red-500 bg-red-50 border-red-200", "Needs Correction":"text-orange-700 bg-orange-50 border-orange-200" };
    // Group docs by client
    const byClient = clients.map(c => ({
      ...c,
      docs: documents.filter(d => d.client_id === c.id)
    }));
    const allStatuses = documents.map(d => d.status);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[["✅ Verified",allStatuses.filter(v=>v==="Verified").length,"#10B981"],
            ["📤 Uploaded",allStatuses.filter(v=>v==="Uploaded").length,"#2563EB"],
            ["❌ Missing",allStatuses.filter(v=>v==="Missing").length,"#EF4444"],
            ["⚠️ Needs Fix",allStatuses.filter(v=>v==="Needs Correction").length,"#F97316"],
          ].map(([lb,vl,cl]) => (
            <div key={lb} className={`${card} border rounded-2xl p-4 shadow-sm text-center`}>
              <div className="text-2xl font-black" style={{ color:cl }}>{vl}</div>
              <div className={`text-xs ${muted}`}>{lb}</div>
            </div>
          ))}
        </div>
        {loading.documents ? <Spinner /> : (
          <div className={`${card} border rounded-2xl shadow-sm overflow-hidden`}>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr className={th}>
                  <th className="px-3 py-3 text-left font-bold uppercase">Client</th>
                  <th className="px-3 py-3 text-left font-bold uppercase">Doc Type</th>
                  <th className="px-3 py-3 text-left font-bold uppercase">Status</th>
                  <th className="px-3 py-3 text-left font-bold uppercase">Notes</th>
                </tr></thead>
                <tbody>
                  {documents.map(d => (
                    <tr key={d.id} className={`border-t ${dark?"border-gray-700":"border-gray-50"} ${hov}`}>
                      <td className="px-3 py-2.5 font-semibold whitespace-nowrap">{d.client_name}</td>
                      <td className="px-3 py-2.5">{d.doc_type}</td>
                      <td className="px-3 py-2.5">
                        <span className={`px-1.5 py-0.5 rounded-full text-xs font-bold border ${sC[d.status]||"text-gray-500 bg-gray-50 border-gray-200"}`}>{d.status}</span>
                      </td>
                      <td className="px-3 py-2.5 text-gray-400">{d.notes||"—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ── TASKS PAGE ───────────────────────────────────────────────────────────────
  const Tasks = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <p className={`text-sm ${muted}`}>{tasks.filter(t=>t.status==="Pending").length} pending · {tasks.filter(t=>t.status==="Completed").length} completed</p>
        <button className="bg-[#2563EB] text-white px-4 py-2 rounded-xl text-sm font-bold shadow-sm">+ Add Task</button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[["🔴 High",tasks.filter(t=>t.priority==="High").length,"#EF4444"],
          ["🟡 Medium",tasks.filter(t=>t.priority==="Medium").length,"#F59E0B"],
          ["🔵 Low",tasks.filter(t=>t.priority==="Low").length,"#2563EB"],
          ["✅ Done",tasks.filter(t=>t.status==="Completed").length,"#10B981"],
        ].map(([lb,vl,cl]) => (
          <div key={lb} className={`${card} border rounded-2xl p-3 text-center shadow-sm`}>
            <div className="text-xl font-black" style={{ color:cl }}>{vl}</div>
            <div className={`text-xs ${muted}`}>{lb}</div>
          </div>
        ))}
      </div>
      {loading.tasks ? <Spinner /> : (
        ["High","Medium","Low"].map(pri => {
          const pts = tasks.filter(t => t.priority === pri);
          if (!pts.length) return null;
          return (
            <div key={pri}>
              <h4 className={`text-xs font-black uppercase tracking-widest ${muted} mb-2`}>{pri} Priority</h4>
              {pts.map(t => (
                <div key={t.id} className={`${card} border rounded-2xl p-4 shadow-sm flex items-center gap-3 mb-2 ${hov} transition-all`}>
                  <div className={`w-3 h-3 rounded-full shrink-0 ${t.status==="Completed"?"bg-emerald-500":"bg-amber-400"}`} />
                  <div className="flex-1 min-w-0">
                    <div className={`font-semibold text-sm ${t.status==="Completed"?"line-through opacity-50":""}`}>{t.title}</div>
                    <div className={`text-xs ${muted} mt-0.5`}>{t.task_type} · {t.client_name||"—"} · Due {t.due_date}</div>
                  </div>
                  <Bdg t={t.priority} />
                  <Bdg t={t.status} />
                  <div className="flex items-center gap-1 shrink-0">
                    <Av n={t.assigned_name} sz="sm" bg="bg-indigo-500" />
                    <span className="text-xs">{t.assigned_name||"—"}</span>
                  </div>
                </div>
              ))}
            </div>
          );
        })
      )}
    </div>
  );

  // ── PAYMENTS PAGE ────────────────────────────────────────────────────────────
  const Payments = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[["💰 Total","KES "+payments.reduce((s,p)=>s+Number(p.amount||0),0).toLocaleString(),"#2563EB"],
          ["✅ Collected","KES "+totalRev.toLocaleString(),"#10B981"],
          ["⚠️ Outstanding","KES "+totalOut.toLocaleString(),"#EF4444"],
          ["📄 Invoices",payments.length,"#F59E0B"],
        ].map(([lb,vl,cl]) => (
          <div key={lb} className={`${card} border rounded-2xl p-4 shadow-sm`}>
            <div className="text-xl font-black" style={{ color:cl }}>{vl}</div>
            <div className={`text-sm ${muted}`}>{lb}</div>
          </div>
        ))}
      </div>
      {loading.payments ? <Spinner /> : (
        <div className={`${card} border rounded-2xl shadow-sm overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className={th}>
                {["Pay ID","Client","Service","Total","Paid","Balance","Method","Date","Receipt"].map(h => (
                  <th key={h} className="px-3 py-3 text-left text-xs font-bold uppercase whitespace-nowrap">{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {payments.map(p => {
                  const bal = Number(p.amount||0) - Number(p.amount_paid||0);
                  return (
                    <tr key={p.id} className={`border-t ${dark?"border-gray-700":"border-gray-50"} ${hov}`}>
                      <td className="px-3 py-3 font-mono text-xs text-gray-400">{p.payment_code}</td>
                      <td className="px-3 py-3 font-semibold">{p.client_name}</td>
                      <td className="px-3 py-3 text-xs max-w-xs truncate">{p.service_type}</td>
                      <td className="px-3 py-3 font-medium">KES {Number(p.amount||0).toLocaleString()}</td>
                      <td className="px-3 py-3 font-bold text-emerald-600">KES {Number(p.amount_paid||0).toLocaleString()}</td>
                      <td className="px-3 py-3">
                        {bal > 0
                          ? <span className="text-red-500 font-bold">KES {bal.toLocaleString()}</span>
                          : <span className="text-xs bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full">Paid ✓</span>}
                      </td>
                      <td className="px-3 py-3 text-xs">{p.payment_method}</td>
                      <td className="px-3 py-3 text-xs text-gray-400">{p.payment_date}</td>
                      <td className="px-3 py-3"><button className="text-blue-500 text-xs font-bold hover:underline">🧾 {p.receipt_number}</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {payments.length > 0 && (
        <div className={`${card} border rounded-2xl p-5 shadow-sm`}>
          <h3 className="font-bold text-sm mb-3">Revenue vs Outstanding</h3>
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={payments.map(p => ({ name:p.client_name?.split(" ")[0], Paid:Number(p.amount_paid||0), Outstanding:Number(p.amount||0)-Number(p.amount_paid||0) }))} margin={{ left:-20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={dark?"#374151":"#f1f5f9"} />
              <XAxis dataKey="name" tick={{ fontSize:11 }} /><YAxis tick={{ fontSize:11 }} />
              <Tooltip contentStyle={{ borderRadius:8, border:"none", fontSize:11 }} />
              <Legend />
              <Bar dataKey="Paid" fill="#10B981" radius={[4,4,0,0]} />
              <Bar dataKey="Outstanding" fill="#EF4444" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );

  // ── CONSULTANTS PAGE ─────────────────────────────────────────────────────────
  const ConsultantsPage = () => (
    <div className="space-y-4">
      {loading.consultants ? <Spinner /> : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {consultants.map(c => {
              const rate = c.total_leads > 0 ? Math.round((Number(c.conversions||0)/Number(c.total_leads))*100) : 0;
              const bgMap = { Essy:"bg-[#1E3A8A]", Maggy:"bg-purple-600", Nasra:"bg-[#10B981]" };
              return (
                <div key={c.id} className={`${card} border rounded-2xl p-5 shadow-sm hover:shadow-md transition-all`}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`w-16 h-16 ${bgMap[c.name]||"bg-gray-600"} rounded-2xl text-white flex items-center justify-center text-2xl font-black shadow-lg`}>{c.name[0]}</div>
                    <div><h4 className="font-bold text-lg">{c.name}</h4><p className={`text-sm ${muted}`}>{c.email}</p><p className={`text-sm ${muted}`}>{c.phone}</p></div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm mb-4">
                    {[["Leads",c.total_leads||0,"#2563EB"],["Clients",c.total_clients||0,"#10B981"],["Conversions",c.conversions||0,"#F59E0B"],["Target",c.target_leads,"#8B5CF6"]].map(([k,v,cl]) => (
                      <div key={k} className={`${dark?"bg-gray-700":"bg-gray-50"} rounded-xl p-2.5`}>
                        <div className={`text-xs ${muted}`}>{k}</div>
                        <div className="text-xl font-black" style={{ color:cl }}>{v}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mb-3">
                    <div className="flex justify-between text-xs mb-1.5"><span className={muted}>Target Progress</span><span className="font-bold">{c.total_leads||0}/{c.target_leads}</span></div>
                    <div className="w-full h-2.5 rounded-full bg-gray-100"><div className="h-full rounded-full bg-[#2563EB]" style={{ width:`${Math.min(((c.total_leads||0)/Math.max(c.target_leads,1))*100,100)}%` }} /></div>
                  </div>
                  <div className="flex gap-2">
                    <div className="flex-1 flex items-center justify-between p-2.5 bg-emerald-50 border border-emerald-100 rounded-xl"><span className="text-xs font-bold text-emerald-700">Conv. Rate</span><span className="font-black text-emerald-700">{rate}%</span></div>
                    <div className="flex-1 flex items-center justify-between p-2.5 bg-amber-50 border border-amber-100 rounded-xl"><span className="text-xs font-bold text-amber-700">⭐ Rating</span><span className="font-black text-amber-700">{c.rating}</span></div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className={`${card} border rounded-2xl p-5 shadow-sm`}>
            <h3 className="font-bold text-sm mb-3">🏆 Leaderboard</h3>
            <table className="w-full text-sm">
              <thead><tr className={th}>{["Rank","Consultant","Leads","Clients","Conv.","Rate","Target","Rating"].map(h => <th key={h} className="px-3 py-2.5 text-left text-xs font-bold uppercase">{h}</th>)}</tr></thead>
              <tbody>
                {[...consultants].sort((a,b) => (b.conversions||0)-(a.conversions||0)).map((c,i) => (
                  <tr key={c.id} className={`border-t ${dark?"border-gray-700":"border-gray-50"} ${hov}`}>
                    <td className="px-3 py-3 text-lg">{i===0?"🥇":i===1?"🥈":"🥉"}</td>
                    <td className="px-3 py-3"><div className="flex items-center gap-2"><Av n={c.name} sz="sm" /><span className="font-bold">{c.name}</span></div></td>
                    <td className="px-3 py-3 font-bold">{c.total_leads||0}</td>
                    <td className="px-3 py-3 font-bold">{c.total_clients||0}</td>
                    <td className="px-3 py-3 font-bold text-emerald-600">{c.conversions||0}</td>
                    <td className="px-3 py-3"><Bdg t={(c.total_leads||0)>0&&(c.conversions||0)/(c.total_leads||1)>0.2?"Hot":(c.total_leads||0)>0&&(c.conversions||0)/(c.total_leads||1)>0.1?"Warm":"Cold"} /></td>
                    <td className="px-3 py-3 text-gray-400">{c.total_leads||0}/{c.target_leads}</td>
                    <td className="px-3 py-3 font-bold text-amber-500">⭐ {c.rating}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );

  // ── COMMUNICATIONS PAGE ──────────────────────────────────────────────────────
  const Communications = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[["📞 Calls",comms.filter(c=>c.comm_type==="Call").length,"#2563EB"],
          ["💬 WhatsApp",comms.filter(c=>c.comm_type==="WhatsApp").length,"#25D366"],
          ["✉️ Emails",comms.filter(c=>c.comm_type==="Email").length,"#F59E0B"],
          ["📥 Inbound",comms.filter(c=>c.direction==="Inbound").length,"#8B5CF6"],
        ].map(([lb,vl,cl]) => (
          <div key={lb} className={`${card} border rounded-2xl p-4 shadow-sm text-center`}>
            <div className="text-2xl font-black" style={{ color:cl }}>{vl}</div>
            <div className={`text-sm ${muted}`}>{lb}</div>
          </div>
        ))}
      </div>
      {loading.comms ? <Spinner /> : (
        <div className={`${card} border rounded-2xl shadow-sm overflow-hidden`}>
          <div className="p-4 border-b border-gray-100 flex justify-between items-center">
            <h3 className="font-bold text-sm">Communication Log</h3>
            <button className="bg-[#2563EB] text-white px-3 py-1.5 rounded-lg text-xs font-bold">+ Log</button>
          </div>
          {comms.map(c => (
            <div key={c.id} className={`flex items-start gap-3 p-4 border-b ${dark?"border-gray-700":"border-gray-50"} ${hov}`}>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 ${c.comm_type==="Call"?"bg-blue-100":c.comm_type==="WhatsApp"?"bg-green-100":"bg-amber-100"}`}>
                {c.comm_type==="Call"?"📞":c.comm_type==="WhatsApp"?"💬":"✉️"}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-sm">{c.client_name||"Unknown"}</span>
                  <span className={`text-xs ${muted}`}>· {c.comm_type} ({c.direction})</span>
                  <span className={`text-xs ${c.result==="Answered"||c.result==="Delivered"?"text-emerald-600":c.result==="Unanswered"?"text-red-500":"text-gray-500"}`}>{c.result}</span>
                </div>
                <p className={`text-xs ${muted} mt-0.5`}>{c.notes}</p>
              </div>
              <div className="text-right shrink-0">
                <div className={`text-xs ${muted} whitespace-nowrap`}>{c.comm_time?.slice(0,16)}</div>
                <div className="flex items-center gap-1 mt-1 justify-end">
                  <Av n={c.consultant_name} sz="sm" bg="bg-indigo-500" /><span className="text-xs">{c.consultant_name||"—"}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // ── REPORTS PAGE ─────────────────────────────────────────────────────────────
  const Reports = () => (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {["📄 Export PDF","📊 Export Excel","📁 Export CSV"].map(b => (
          <button key={b} className={`${card} border rounded-xl px-4 py-2 text-sm font-medium shadow-sm ${hov}`}>{b}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[["Conversion",`${leads.length>0?Math.round((clients.length/leads.length)*100):0}%`,"#2563EB"],
          ["Approval",`${applications.length>0?Math.round((applications.filter(a=>a.status==="Approved").length/applications.length)*100):0}%`,"#10B981"],
          ["Avg Revenue",`KES ${payments.length>0?(totalRev/payments.length/1000).toFixed(0)+"K":"—"}`,"#F59E0B"],
          ["Total Clients",clients.length,"#8B5CF6"],
        ].map(([lb,vl,cl]) => (
          <div key={lb} className={`${card} border rounded-2xl p-4 shadow-sm`}>
            <div className="text-2xl font-black" style={{ color:cl }}>{vl}</div>
            <div className={`text-xs ${muted}`}>{lb}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`${card} border rounded-2xl p-5 shadow-sm`}>
          <h3 className="font-bold text-sm mb-3">Leads by Destination</h3>
          <ResponsiveContainer width="100%" height={170}>
            <BarChart data={["Australia","Canada","UK","USA","Schengen","Germany"].map(d => ({ name:d.substring(0,6), v:leads.filter(l=>l.destination===d).length }))} margin={{ left:-20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={dark?"#374151":"#f1f5f9"} />
              <XAxis dataKey="name" tick={{ fontSize:10 }} /><YAxis tick={{ fontSize:10 }} />
              <Tooltip contentStyle={{ borderRadius:8, border:"none", fontSize:11 }} />
              <Bar dataKey="v" fill="#2563EB" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className={`${card} border rounded-2xl p-5 shadow-sm`}>
          <h3 className="font-bold text-sm mb-3">Leads by Visa Type</h3>
          <ResponsiveContainer width="100%" height={170}>
            <BarChart data={["Visit Visa","Tourist Visa","Study Visa","Work Visa","Family Reunion"].map(v => ({ name:v.split(" ")[0], n:leads.filter(l=>l.visa_type===v).length }))} margin={{ left:-20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={dark?"#374151":"#f1f5f9"} />
              <XAxis dataKey="name" tick={{ fontSize:10 }} /><YAxis tick={{ fontSize:10 }} />
              <Tooltip contentStyle={{ borderRadius:8, border:"none", fontSize:11 }} />
              <Bar dataKey="n" fill="#10B981" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );

  // ── HOLIDAYS PAGE ────────────────────────────────────────────────────────────
  const Holidays = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[["🏛️ Embassy",holidays.filter(h=>h.holiday_type==="Embassy Closure").length,"#EF4444"],
          ["🎉 Public",holidays.filter(h=>h.holiday_type==="Public Holiday").length,"#2563EB"],
          ["🕌 Religious",holidays.filter(h=>h.holiday_type==="Religious Holiday").length,"#8B5CF6"],
          ["⚠️ < 30 Days",holidays.filter(h=>Number(h.days_until)<=30&&Number(h.days_until)>=0).length,"#F59E0B"],
        ].map(([lb,vl,cl]) => (
          <div key={lb} className={`${card} border rounded-2xl p-4 shadow-sm text-center`}>
            <div className="text-2xl font-black" style={{ color:cl }}>{vl}</div>
            <div className={`text-xs ${muted}`}>{lb}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {holidays.map(h => {
          const d = Number(h.days_until);
          return (
            <div key={h.id} className={`${card} border rounded-2xl p-4 shadow-sm ${d<=7&&d>=0?"border-l-4 border-l-red-500":d<=30&&d>=0?"border-l-4 border-l-amber-500":""}`}>
              <div className="flex items-start justify-between gap-3">
                <div><h4 className="font-bold">{h.name}</h4><p className={`text-sm ${muted}`}>{h.country} · {h.holiday_date}</p></div>
                <div className="text-right shrink-0">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${SC[h.holiday_type]||"bg-gray-100"}`}>{h.holiday_type}</span>
                  <div className="text-xs mt-1 font-bold" style={{ color:d<=0?"#EF4444":d<=7?"#F97316":d<=30?"#F59E0B":"#10B981" }}>
                    {d<=0?"TODAY":d<=7?`⚠️ ${d}d away`:d<=30?`🔔 ${d}d away`:`📅 ${d}d away`}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                {d<=30&&d>=0 && <span className="bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full font-bold">30-Day Alert</span>}
                {d<=14&&d>=0 && <span className="bg-orange-100 text-orange-700 text-xs px-2 py-0.5 rounded-full font-bold">14-Day Alert</span>}
                {d<=7&&d>=0 && <span className="bg-yellow-100 text-yellow-700 text-xs px-2 py-0.5 rounded-full font-bold">7-Day Alert</span>}
              </div>
            </div>
          );
        })}
      </div>
      <div className={`${card} border rounded-2xl p-5 shadow-sm`}>
        <h3 className="font-bold text-sm mb-3">🎊 Campaign Greetings</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {["🎄 Christmas","🎆 New Year","🐣 Easter","🌙 Eid Greetings","🎂 Birthday Wishes","🇰🇪 Madaraka Day","✅ Visa Anniversary","💼 Labour Day"].map(c => (
            <button key={c} className={`${dark?"bg-gray-700 hover:bg-gray-600 border-gray-600":"bg-gray-50 hover:bg-blue-50 hover:border-blue-300 border-gray-200"} border rounded-xl p-3 text-sm text-left font-medium transition-colors`}>{c}</button>
          ))}
        </div>
        {templates.length > 0 && (
          <div className="mt-4">
            <h4 className="font-bold text-xs uppercase text-gray-500 mb-2">Email Templates</h4>
            <div className="space-y-2">
              {templates.map(t => (
                <div key={t.id} className={`${dark?"bg-gray-700":"bg-gray-50"} rounded-xl px-4 py-3 flex items-center justify-between`}>
                  <div><div className="font-semibold text-sm">{t.name}</div><div className={`text-xs ${muted}`}>{t.template_type}</div></div>
                  <button className="text-blue-500 text-xs font-bold hover:underline">Use</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // ── CHANGE PASSWORD COMPONENT ────────────────────────────────────────────────
  const ChangePassword = () => {
    const [form, setForm] = useState({ current: "", newPw: "", confirm: "" });
    const [msg, setMsg] = useState({ text: "", ok: false });
    const [busy, setBusy] = useState(false);

    const submit = async () => {
      if (!form.current || !form.newPw || !form.confirm) {
        setMsg({ text: "All fields are required", ok: false }); return;
      }
      if (form.newPw !== form.confirm) {
        setMsg({ text: "New passwords do not match", ok: false }); return;
      }
      if (form.newPw.length < 8) {
        setMsg({ text: "Password must be at least 8 characters", ok: false }); return;
      }
      setBusy(true); setMsg({ text: "", ok: false });
      try {
        await authAPI.changePassword({ currentPassword: form.current, newPassword: form.newPw });
        setMsg({ text: "Password changed successfully!", ok: true });
        setForm({ current: "", newPw: "", confirm: "" });
      } catch (e) {
        setMsg({ text: e.response?.data?.message || "Failed to change password", ok: false });
      } finally { setBusy(false); }
    };

    return (
      <div className="space-y-2">
        {[["Current Password","current"],["New Password","newPw"],["Confirm New Password","confirm"]].map(([lbl,key]) => (
          <div key={key}>
            <label className={`text-xs font-semibold ${muted}`}>{lbl}</label>
            <input type="password" value={form[key]}
              onChange={e => setForm({ ...form, [key]: e.target.value })}
              placeholder="••••••••"
              className={`${inp} border rounded-xl px-3 py-2 text-sm w-full mt-0.5 outline-none focus:ring-2 focus:ring-blue-500`} />
          </div>
        ))}
        {msg.text && (
          <div className={`text-xs font-semibold px-3 py-2 rounded-lg ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
            {msg.ok ? "✅ " : "❌ "}{msg.text}
          </div>
        )}
        <button onClick={submit} disabled={busy}
          className="w-full bg-[#2563EB] text-white py-2 rounded-xl font-bold text-sm hover:bg-blue-700 disabled:opacity-50 transition-colors mt-1">
          {busy ? "Changing..." : "Update Password"}
        </button>
      </div>
    );
  };

  // ── SETTINGS PAGE ────────────────────────────────────────────────────────────
  const Settings = () => (
    <div className="space-y-5">
      <div className={`${card} border rounded-2xl p-5 shadow-sm`}>
        <h3 className="font-bold mb-4">👤 Role-Based Access Control (RBAC)</h3>
        <div className="flex flex-wrap gap-2 mb-4">
          {["Super Admin","Manager","Consultant","Finance","Doc Officer","Receptionist"].map(r => (
            <button key={r} onClick={() => setRole(r)}
              className={`px-3 py-1.5 rounded-xl text-sm font-bold transition-colors ${role===r?"bg-[#2563EB] text-white":"border border-gray-200 hover:bg-gray-50"}`}>{r}</button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead><tr className={th}>
              <th className="px-3 py-2.5 text-left font-bold uppercase">Permission</th>
              {["Super Admin","Manager","Consultant","Finance","Doc Officer","Receptionist"].map(r => (
                <th key={r} className={`px-3 py-2.5 text-center font-bold uppercase ${role===r?"text-blue-600":""}`}>{r}</th>
              ))}
            </tr></thead>
            <tbody>
              {[["View Leads","✅","✅","✅","❌","❌","✅"],["Edit Leads","✅","✅","✅","❌","❌","✅"],
                ["Delete Leads","✅","✅","❌","❌","❌","❌"],["View Clients","✅","✅","✅","✅","✅","✅"],
                ["View Payments","✅","✅","❌","✅","❌","❌"],["Edit Payments","✅","✅","❌","✅","❌","❌"],
                ["Verify Docs","✅","✅","❌","❌","✅","❌"],["User Mgmt","✅","❌","❌","❌","❌","❌"],
                ["System Settings","✅","❌","❌","❌","❌","❌"],["Reports","✅","✅","❌","✅","❌","❌"],
              ].map(([perm,...vals]) => (
                <tr key={perm} className={`border-t ${dark?"border-gray-700":"border-gray-50"} ${hov}`}>
                  <td className="px-3 py-2 font-semibold">{perm}</td>
                  {vals.map((v,i) => (
                    <td key={i} className={`px-3 py-2 text-center text-base ${role===["Super Admin","Manager","Consultant","Finance","Doc Officer","Receptionist"][i]?"bg-blue-50":""}`}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className={`${card} border rounded-2xl p-5 shadow-sm`}>
        <h3 className="font-bold mb-4">⚙️ Automation Engine</h3>
        {[["Auto Lead Assignment","Assign new leads by rotation",true],
          ["Follow-Up Reminders","Alert when follow-up dates are due",true],
          ["Missing Document Alerts","Notify 14 days before deadline",true],
          ["Payment Reminders","Remind clients every 7 days",true],
          ["Visa Deadline Alerts","Alert 30/14/7/1 days before deadline",true],
          ["WhatsApp Notifications","Auto-send on status changes",false],
          ["Birthday Greetings","Send birthday wishes automatically (8AM Nairobi)",true],
          ["Approval Notifications","Email on visa decision",true],
        ].map(([name,desc,active]) => (
          <div key={name} className={`flex items-center justify-between p-3.5 ${dark?"bg-gray-700":"bg-gray-50"} rounded-xl mb-2`}>
            <div><div className="font-semibold text-sm">{name}</div><div className={`text-xs ${muted}`}>{desc}</div></div>
            <div className={`flex items-center gap-2 shrink-0 ml-3 px-3 py-1 rounded-full text-xs font-bold ${active?"bg-emerald-100 text-emerald-700":"bg-amber-100 text-amber-700"}`}>
              <div className={`w-2 h-2 rounded-full ${active?"bg-emerald-500":"bg-amber-500"}`} />{active?"Active":"Paused"}
            </div>
          </div>
        ))}
      </div>
      <div className={`${card} border rounded-2xl p-5 shadow-sm`}>
        <h3 className="font-bold mb-4">👤 Current User</h3>
        <div className="flex items-center gap-3 mb-4">
          <Av n={currentUser?.name} sz="xl" bg="bg-[#10B981]" />
          <div>
            <div className="font-bold">{currentUser?.name}</div>
            <div className={`text-sm ${muted}`}>{currentUser?.email}</div>
            <Bdg t={currentUser?.role} />
          </div>
        </div>
        {/* Change Password */}
        <div className={`${dark?"bg-gray-700":"bg-gray-50"} rounded-xl p-4 mb-3`}>
          <h4 className="font-bold text-sm mb-3">🔑 Change Password</h4>
          <ChangePassword />
        </div>
        <button onClick={handleLogout} className="w-full border border-red-200 text-red-600 py-2.5 rounded-xl font-bold text-sm hover:bg-red-50 transition-colors">🚪 Sign Out</button>
      </div>
      <div className={`${card} border rounded-2xl p-5 shadow-sm`}>
        <h3 className="font-bold mb-4">🔒 Security</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {[["🔐 JWT Auth","Active","#10B981"],["🔑 2FA","Enabled","#10B981"],["📝 Audit Logs","Recording","#10B981"],
            ["🔒 Encryption","AES-256","#10B981"],["👁️ Session","7 days","#F59E0B"],["📧 Email Verify","Required","#10B981"],
          ].map(([lb,vl,cl]) => (
            <div key={lb} className={`${dark?"bg-gray-700":"bg-gray-50"} rounded-xl p-3`}>
              <div className={`text-xs ${muted}`}>{lb}</div>
              <div className="font-bold text-sm mt-0.5" style={{ color:cl }}>{vl}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const pages = {
    dashboard:<Dashboard/>, leads:<Leads/>, clients:<Clients/>,
    applications:<Applications/>, documents:<Documents/>, tasks:<Tasks/>,
    payments:<Payments/>, consultants:<ConsultantsPage/>, communications:<Communications/>,
    reports:<Reports/>, holidays:<Holidays/>, settings:<Settings/>,
  };
  const curNav = navs.find(n => n.id === page);

  return (
    <div className={`flex h-screen overflow-hidden ${bg}`} style={{ fontFamily:"'Inter',system-ui,sans-serif" }}>
      {/* SIDEBAR */}
      <aside className={`${sb?"w-60":"w-16"} bg-[#1E3A8A] flex flex-col shrink-0 transition-all duration-200 overflow-hidden`}>
        <div className={`p-3 border-b border-white/10 flex items-center ${sb?"gap-2.5":"justify-center"}`}>
          <img src="/logo.jpg" alt="Victoria Visa Consultants" className="h-10 w-auto rounded-lg shrink-0" style={{ minWidth:40 }} />
          {sb && (
            <div className="text-white overflow-hidden">
              <div className="text-xs font-black tracking-wide leading-tight whitespace-nowrap">VICTORIA VISA</div>
              <div className="text-xs text-blue-300 leading-tight whitespace-nowrap">Consultants CRM</div>
            </div>
          )}
        </div>
        <nav className="flex-1 py-2 overflow-y-auto overflow-x-hidden">
          {navs.map(n => (
            <button key={n.id} onClick={() => setPage(n.id)} title={!sb ? n.label : ""}
              className={`w-full flex items-center ${sb?"gap-3 px-4":"justify-center"} py-2.5 text-sm transition-colors ${page===n.id?"bg-white/20 text-white font-bold":"text-blue-200 hover:bg-white/10 hover:text-white"}`}>
              <span className="text-base shrink-0">{n.icon}</span>
              {sb && <span className="truncate">{n.label}</span>}
            </button>
          ))}
        </nav>
        <div className={`p-3 border-t border-white/10 flex items-center ${sb?"gap-2.5":"justify-center"}`}>
          <Av n={currentUser?.name} sz="sm" bg="bg-[#10B981]" />
          {sb && <div className="min-w-0"><div className="text-xs font-bold text-white truncate">{currentUser?.name}</div><div className="text-xs text-blue-300 truncate">{currentUser?.role}</div></div>}
        </div>
      </aside>
      {/* MAIN */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className={`${card} border-b px-4 py-3 flex items-center gap-3 shrink-0 shadow-sm z-10`}>
          <button onClick={() => setSb(!sb)} className={`w-8 h-8 rounded-lg ${hov} flex items-center justify-center ${muted} text-xl`}>☰</button>
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <span className="text-xl">{curNav?.icon}</span>
            <h1 className="font-bold text-base truncate">{curNav?.label}</h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input className={`hidden md:block border rounded-xl px-3 py-1.5 text-sm w-40 outline-none focus:ring-2 focus:ring-blue-500 ${inp}`}
              placeholder="🔍 Search…" value={q} onChange={e => setQ(e.target.value)} />
            <button onClick={() => setDark(!dark)} className={`w-8 h-8 rounded-lg ${hov} flex items-center justify-center text-lg`}>{dark?"☀️":"🌙"}</button>
            <button onClick={() => setNotif(!notif)} className={`w-8 h-8 rounded-lg ${hov} flex items-center justify-center relative`}>
              <span className="text-lg">🔔</span>
              {notif && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold">3</span>}
            </button>
            <Av n={currentUser?.name} sz="sm" bg="bg-[#1E3A8A]" />
          </div>
        </header>
        <main className="flex-1 overflow-auto p-4 md:p-6">
          {pages[page] || <Dashboard />}
        </main>
      </div>
    </div>
  );
}
