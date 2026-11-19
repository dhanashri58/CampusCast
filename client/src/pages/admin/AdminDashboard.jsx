import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import PriorityBadge from '../../components/PriorityBadge';
import { alertAPI, userAPI, connectionAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { Button } from '@/components/ui/button';
import {
  Users,
  Wifi,
  Bell,
  Clock,
  AlertOctagon,
  ChevronRight,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Activity,
  ArrowUpRight,
  Network,
  UserCheck
} from 'lucide-react';

export default function AdminDashboard() {
  const { isConnected, socketMeta, socketService } = useSocket();
  const [alerts, setAlerts] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterType, setFilterType] = useState('ALL'); // 'ALL' | 'EMERGENCY' | 'PENDING'

  const fetchData = useCallback(async () => {
    try {
      const [alertsRes, onlineRes, connRes] = await Promise.all([
        alertAPI.getAlerts(),
        userAPI.getOnlineUsers(),
        connectionAPI.getConnections('ACTIVE')
      ]);
      setAlerts(alertsRes.data.alerts || []);
      setOnlineUsers(onlineRes.data.onlineUsers || []);
      setConnections(connRes.data.connections || []);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  useEffect(() => {
    fetchData();

    // Live updates via WebSocket
    const unsubAck = socketService.on('ACKNOWLEDGEMENT_UPDATE', () => fetchData());
    const unsubOnline = socketService.on('USER_ONLINE', () => fetchData());
    const unsubOffline = socketService.on('USER_OFFLINE', () => fetchData());
    const unsubNewAlert = socketService.on('NEW_ALERT', () => fetchData());

    return () => {
      unsubAck();
      unsubOnline();
      unsubOffline();
      unsubNewAlert && unsubNewAlert();
    };
  }, [fetchData, socketService]);

  const today = new Date().toDateString();
  const alertsToday = alerts.filter(a => new Date(a.created_at).toDateString() === today);
  const totalPending = alerts.reduce((sum, a) => sum + (parseInt(a.pending_count, 10) || 0), 0);
  const totalAcknowledged = alerts.reduce((sum, a) => sum + (parseInt(a.acknowledged_count, 10) || 0), 0);
  const emergencyAlerts = alerts.filter(a => (a.priority || '').toUpperCase() === 'EMERGENCY');
  const activeEmergency = emergencyAlerts.find(a => (parseInt(a.pending_count, 10) || 0) > 0);

  // Derive student-only connection records and deduplicated unique students
  const onlineStudentRecords = onlineUsers.filter(u => (u.role || '').toUpperCase() === 'STUDENT');
  const uniqueOnlineStudents = Array.from(
    onlineStudentRecords.reduce((map, u) => {
      const key = u.id != null ? String(u.id) : (u.username || '');
      if (!key) return map;
      if (!map.has(key)) {
        map.set(key, { ...u, sessionCount: 1 });
      } else {
        map.get(key).sessionCount += 1;
      }
      return map;
    }, new Map()).values()
  );

  // Filtered recent alerts list
  const filteredAlerts = alerts.filter(a => {
    if (filterType === 'EMERGENCY') return (a.priority || '').toUpperCase() === 'EMERGENCY';
    if (filterType === 'PENDING') return (parseInt(a.pending_count, 10) || 0) > 0;
    return true;
  });
  const recentAlerts = filteredAlerts.slice(0, 6);

  return (
    <div className="app-shell w-full max-w-full overflow-x-hidden">
      <Sidebar />
      <div className="main-wrapper min-w-0 max-w-full">
        <Navbar title="Emergency Operations Center" />
        <main className="page-content space-y-5 sm:space-y-6 w-full min-w-0">
          {/* Top Control Center Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-slate-800/80 w-full min-w-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wider uppercase bg-red-500/10 text-red-400 border border-red-500/20 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                  Incident Control Center
                </span>
                <span className="text-slate-500 text-xs hidden sm:inline">•</span>
                <span className="text-slate-400 text-xs font-mono shrink-0">
                  {isConnected ? (
                    <span className="text-emerald-400 font-medium">WS/TCP LIVE</span>
                  ) : (
                    <span className="text-rose-400 font-medium">OFFLINE</span>
                  )}
                  {socketMeta?.port ? ` (: ${socketMeta.port})` : ''}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
                Campus Emergency Command
              </h1>
              <p className="text-slate-400 text-xs sm:text-sm mt-0.5 max-w-2xl">
                Real-time campus multicast dispatch, persistent TCP socket tracking, and student acknowledgements.
              </p>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={handleManualRefresh}
                disabled={refreshing || loading}
                className="border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-slate-200 gap-1.5 text-xs font-medium h-9 px-3"
              >
                <RefreshCw size={14} className={refreshing ? 'animate-spin text-blue-400' : 'text-slate-400'} />
                <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
              </Button>

              <Link to="/admin/create-alert">
                <Button
                  size="sm"
                  className="bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-semibold text-xs h-9 px-4 gap-2 shadow-lg shadow-red-950/40 border border-red-500/40 transition-all hover:scale-[1.02]"
                >
                  <Send size={14} />
                  <span>Broadcast Alert</span>
                </Button>
              </Link>
            </div>
          </div>

          {/* Active Incident Beacon (High Priority Red Alert Bar) */}
          {activeEmergency ? (
            <div className="relative overflow-hidden rounded-xl border border-red-500/50 bg-gradient-to-r from-red-950/70 via-red-900/40 to-slate-950 p-4 shadow-xl shadow-red-950/30 w-full min-w-0">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 min-w-0">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2.5 rounded-lg bg-red-600/20 border border-red-500/40 text-red-400 shrink-0 mt-0.5 animate-pulse">
                    <AlertOctagon size={24} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-red-600 text-white shrink-0">
                        ACTIVE EMERGENCY
                      </span>
                      <span className="text-slate-400 text-xs shrink-0">
                        ID #{activeEmergency.id} • {new Date(activeEmergency.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-white mt-1 truncate">
                      {activeEmergency.title}
                    </h3>
                    <p className="text-xs text-red-200/80 line-clamp-2 max-w-2xl mt-0.5">
                      {activeEmergency.message}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 sm:gap-4 self-end lg:self-center shrink-0">
                  <div className="text-right">
                    <div className="text-xs text-slate-300 font-mono">
                      <span className="text-emerald-400 font-bold">{activeEmergency.acknowledged_count || 0}</span>
                      <span className="text-slate-500"> / </span>
                      <span>{activeEmergency.targeted_count || 0}</span> Acked
                    </div>
                    <div className="text-[11px] text-amber-400 font-semibold">
                      {activeEmergency.pending_count || 0} pending confirmation
                    </div>
                  </div>
                  <Link to={`/admin/alerts/${activeEmergency.id}`}>
                    <Button size="sm" variant="outline" className="border-red-500/40 bg-red-950/40 hover:bg-red-900/60 text-white text-xs gap-1.5 h-8">
                      <span>Live Delivery</span>
                      <ArrowUpRight size={13} />
                    </Button>
                  </Link>
                </div>
              </div>

              {/* Progress bar */}
              <div className="mt-3 w-full bg-slate-900/80 rounded-full h-1.5 overflow-hidden border border-red-500/20">
                <div
                  className="bg-emerald-400 h-full transition-all duration-500"
                  style={{
                    width: `${activeEmergency.targeted_count ? Math.round(((activeEmergency.acknowledged_count || 0) / activeEmergency.targeted_count) * 100) : 0}%`
                  }}
                ></div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/20 px-4 py-2.5 flex items-center justify-between text-xs text-emerald-300 w-full min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck size={16} className="text-emerald-400 shrink-0" />
                <span className="font-medium truncate">Operational Status: All clear</span>
                <span className="text-emerald-500/60 hidden md:inline truncate">• Zero critical emergencies pending student confirmation</span>
              </div>
              <span className="text-emerald-400/80 font-mono text-[11px] shrink-0 ml-2">TCP Multicast Ready</span>
            </div>
          )}

          {/* KPI Statistics Grid - 1 col on mobile, 2 cols on laptops/tablets, 4 cols on extra-large desktops */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4 w-full min-w-0">
            {/* Card 1: Online Nodes */}
            <div className="group relative rounded-xl border border-slate-800/80 bg-[#0d1527]/70 p-3.5 sm:p-4 transition-all duration-200 hover:border-emerald-500/40 hover:bg-[#0d1527] shadow-sm min-w-0 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
                    Online Student Nodes
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                    <Users size={16} />
                  </div>
                </div>
                <div className="mt-2.5 flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-white font-heading">
                    {uniqueOnlineStudents.length}
                  </span>
                  <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    Active Now
                  </span>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-slate-400 border-t border-slate-800/60 pt-2 min-w-0">
                <span className="truncate">
                  {onlineStudentRecords.length} active {onlineStudentRecords.length === 1 ? 'session' : 'sessions'}
                </span>
                <Link to="/admin/users" className="text-blue-400 hover:text-blue-300 font-medium inline-flex items-center gap-0.5 shrink-0">
                  Users <ChevronRight size={12} />
                </Link>
              </div>
            </div>

            {/* Card 2: Active TCP Sockets */}
            <div className="group relative rounded-xl border border-slate-800/80 bg-[#0d1527]/70 p-3.5 sm:p-4 transition-all duration-200 hover:border-blue-500/40 hover:bg-[#0d1527] shadow-sm min-w-0 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
                    Active TCP Sockets
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                    <Wifi size={16} />
                  </div>
                </div>
                <div className="mt-2.5 flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-white font-heading">
                    {connections.length}
                  </span>
                  <span className="text-xs text-blue-400 font-mono shrink-0">
                    RFC 6455
                  </span>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-slate-400 border-t border-slate-800/60 pt-2 min-w-0">
                <span className="truncate">Verified TCP sessions</span>
                <Link to="/admin/connections" className="text-blue-400 hover:text-blue-300 font-medium inline-flex items-center gap-0.5 shrink-0">
                  Connections <ChevronRight size={12} />
                </Link>
              </div>
            </div>

            {/* Card 3: Broadcasts Today */}
            <div className="group relative rounded-xl border border-slate-800/80 bg-[#0d1527]/70 p-3.5 sm:p-4 transition-all duration-200 hover:border-amber-500/40 hover:bg-[#0d1527] shadow-sm min-w-0 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
                    Broadcasts Today
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                    <Bell size={16} />
                  </div>
                </div>
                <div className="mt-2.5 flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-white font-heading">
                    {alertsToday.length}
                  </span>
                  <span className="text-xs text-slate-400 shrink-0">
                    / {alerts.length} total
                  </span>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-slate-400 border-t border-slate-800/60 pt-2 min-w-0">
                <span className="truncate">{emergencyAlerts.length} emergency priority</span>
                <Link to="/admin/alerts" className="text-blue-400 hover:text-blue-300 font-medium inline-flex items-center gap-0.5 shrink-0">
                  Archive <ChevronRight size={12} />
                </Link>
              </div>
            </div>

            {/* Card 4: Pending Acknowledgements */}
            <div className={`group relative rounded-xl border p-3.5 sm:p-4 transition-all duration-200 shadow-sm min-w-0 flex flex-col justify-between ${
              totalPending > 0
                ? 'border-rose-500/30 bg-[#0d1527]/70 hover:border-rose-500/50 hover:bg-[#0d1527]'
                : 'border-slate-800/80 bg-[#0d1527]/70 hover:border-emerald-500/40 hover:bg-[#0d1527]'
            }`}>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
                    Pending Acks
                  </span>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    totalPending > 0
                      ? 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
                      : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                  }`}>
                    <Clock size={16} />
                  </div>
                </div>
                <div className="mt-2.5 flex items-baseline gap-2">
                  <span className={`text-2xl sm:text-3xl font-extrabold font-heading ${
                    totalPending > 0 ? 'text-rose-400' : 'text-white'
                  }`}>
                    {totalPending}
                  </span>
                  <span className="text-xs text-slate-400 shrink-0">
                    awaiting ACK
                  </span>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-slate-400 border-t border-slate-800/60 pt-2 min-w-0">
                <span className="truncate">{totalAcknowledged} confirmed ACKs</span>
                <span className={`font-semibold shrink-0 ${totalPending > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {totalPending > 0 ? 'Action req.' : '100% complete'}
                </span>
              </div>
            </div>
          </div>

          {/* Live Online Users / Connected Node Strip */}
          <div className="rounded-xl border border-slate-800/80 bg-[#0c1322]/80 p-3.5 sm:p-4 w-full min-w-0">
            <div className="flex items-center justify-between mb-3 gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
                <h3 className="text-xs sm:text-sm font-bold text-white tracking-wide uppercase truncate">
                  Connected Student Nodes ({uniqueOnlineStudents.length})
                </h3>
                <span className="text-slate-500 text-xs hidden sm:inline truncate">• Live WebSocket Telemetry</span>
              </div>
              <Link to="/admin/connections" className="text-xs text-blue-400 hover:text-blue-300 font-medium inline-flex items-center gap-1 shrink-0">
                <span>View Stream</span>
                <ChevronRight size={13} />
              </Link>
            </div>

            {uniqueOnlineStudents.length > 0 ? (
              <div className="flex flex-wrap gap-2 min-w-0">
                {uniqueOnlineStudents.map((u) => (
                  <div
                    key={u.id != null ? u.id : u.username}
                    className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700/60 text-xs text-slate-200 hover:border-emerald-500/40 transition-colors max-w-full"
                  >
                    <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[10px] flex items-center justify-center shrink-0">
                      {(u.name || u.username || 'S')[0].toUpperCase()}
                    </div>
                    <span className="font-semibold text-white truncate max-w-[120px] sm:max-w-[160px]">
                      {u.name || u.username}
                    </span>
                    {u.department && (
                      <span className="text-slate-400 text-[11px] font-mono bg-slate-800/80 px-1.5 py-0.5 rounded shrink-0">
                        {u.department} {u.year ? `Yr ${u.year}` : ''}
                      </span>
                    )}
                    {u.sessionCount > 1 && (
                      <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-blue-950/80 text-blue-300 border border-blue-800/60 shrink-0" title={`${u.sessionCount} active TCP socket connections`}>
                        {u.sessionCount} sessions
                      </span>
                    )}
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"></span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg bg-slate-900/40 border border-slate-800 p-3 text-center">
                <p className="text-xs text-slate-400 font-mono">
                  No active student WebSocket sessions connected right now.
                  <span className="text-slate-500 ml-1 hidden sm:inline">
                    Alerts dispatched to offline students are queued as PENDING and will be automatically delivered upon student reconnect.
                  </span>
                </p>
              </div>
            )}
          </div>

          {/* Recent Broadcast Telemetry & Alerts Section */}
          <div className="rounded-xl border border-slate-800/80 bg-[#0c1322]/80 overflow-hidden shadow-md w-full min-w-0">
            {/* Table Header & Controls */}
            <div className="p-3.5 sm:p-4 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 min-w-0">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2 flex-wrap">
                  <Activity size={17} className="text-blue-400 shrink-0" />
                  <span>Recent Broadcast Telemetry</span>
                  <span className="text-xs font-mono font-normal text-slate-400">
                    ({recentAlerts.length} shown)
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Multicast status, student delivery progress, and acknowledgement metrics
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0">
                {/* Filter Pills */}
                <div className="inline-flex rounded-lg bg-slate-900/80 p-0.5 border border-slate-800 text-xs">
                  <button
                    onClick={() => setFilterType('ALL')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      filterType === 'ALL'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    All ({alerts.length})
                  </button>
                  <button
                    onClick={() => setFilterType('EMERGENCY')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      filterType === 'EMERGENCY'
                        ? 'bg-red-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Emergency ({emergencyAlerts.length})
                  </button>
                  <button
                    onClick={() => setFilterType('PENDING')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      filterType === 'PENDING'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Pending ({alerts.filter(a => (parseInt(a.pending_count, 10) || 0) > 0).length})
                  </button>
                </div>

                <Link to="/admin/alerts">
                  <Button variant="outline" size="sm" className="border-slate-700 bg-slate-900/40 hover:bg-slate-800 text-slate-200 text-xs h-8 gap-1">
                    <span>View All</span>
                    <ChevronRight size={13} />
                  </Button>
                </Link>
              </div>
            </div>

            {/* Table Content with horizontal containment */}
            {loading ? (
              <div className="p-10 text-center text-slate-400">
                <RefreshCw size={24} className="animate-spin mx-auto text-blue-400 mb-2" />
                <p className="text-xs font-medium">Fetching broadcast telemetry from server...</p>
              </div>
            ) : recentAlerts.length === 0 ? (
              <div className="p-10 text-center text-slate-400">
                <ShieldAlert size={36} className="mx-auto text-slate-600 mb-2" />
                <h4 className="text-sm font-semibold text-slate-300">No broadcasts found</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  {filterType !== 'ALL'
                    ? `No alerts match the current "${filterType}" filter.`
                    : 'No emergency alerts have been issued in the system yet.'}
                </p>
                {filterType === 'ALL' && (
                  <Link to="/admin/create-alert" className="mt-4 inline-block">
                    <Button size="sm" className="bg-blue-600 hover:bg-blue-500 text-white text-xs gap-1.5">
                      <Send size={13} />
                      <span>Dispatch First Alert</span>
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto w-full custom-scrollbar">
                <table className="w-full min-w-[620px] text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800/80 bg-slate-900/60 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                      <th className="py-2.5 px-3 w-14">ID</th>
                      <th className="py-2.5 px-3 min-w-[150px] max-w-[220px]">Incident & Title</th>
                      <th className="py-2.5 px-2.5 whitespace-nowrap">Priority</th>
                      <th className="py-2.5 px-2.5 whitespace-nowrap">Target Cohort</th>
                      <th className="py-2.5 px-2.5 min-w-[110px]">Ack Progress</th>
                      <th className="py-2.5 px-2.5 text-center whitespace-nowrap">Delivery Ratio</th>
                      <th className="py-2.5 px-2.5 whitespace-nowrap">Dispatched At</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-200">
                    {recentAlerts.map(a => {
                      const targeted = parseInt(a.targeted_count, 10) || 0;
                      const acked = parseInt(a.acknowledged_count, 10) || 0;
                      const pending = parseInt(a.pending_count, 10) || 0;
                      const ackPercent = targeted > 0 ? Math.round((acked / targeted) * 100) : 0;

                      return (
                        <tr
                          key={a.id}
                          className="hover:bg-slate-800/30 transition-colors group"
                        >
                          {/* Alert ID */}
                          <td className="py-2.5 px-3 font-mono text-slate-400 font-medium">
                            #{String(a.id).padStart(3, '0')}
                          </td>

                          {/* Title & Preview */}
                          <td className="py-2.5 px-3 max-w-[220px]">
                            <div className="font-semibold text-white group-hover:text-blue-300 transition-colors truncate">
                              {a.title}
                            </div>
                            {a.message && (
                              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                {a.message}
                              </div>
                            )}
                          </td>

                          {/* Priority */}
                          <td className="py-2.5 px-2.5 whitespace-nowrap">
                            <PriorityBadge priority={a.priority} />
                          </td>

                          {/* Target */}
                          <td className="py-2.5 px-2.5 whitespace-nowrap">
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-300 border border-slate-700/60 font-mono">
                              {a.target_type === 'ALL'
                                ? 'All Students'
                                : a.target_type === 'DEPT_YEAR'
                                ? `${a.target_dept} • Yr ${a.target_year}`
                                : a.target_type === 'DEPARTMENT'
                                ? `${a.target_dept} Dept`
                                : `Year ${a.target_year}`}
                            </span>
                          </td>

                          {/* Ack Progress Bar */}
                          <td className="py-2.5 px-2.5 min-w-[110px]">
                            <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                              <span className="text-emerald-400 font-bold">{ackPercent}%</span>
                              <span className="text-slate-400">{acked}/{targeted}</span>
                            </div>
                            <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  ackPercent === 100
                                    ? 'bg-emerald-400'
                                    : ackPercent > 50
                                    ? 'bg-blue-400'
                                    : 'bg-amber-400'
                                }`}
                                style={{ width: `${ackPercent}%` }}
                              ></div>
                            </div>
                          </td>

                          {/* Delivery Numbers */}
                          <td className="py-2.5 px-2.5 text-center whitespace-nowrap font-mono text-[11px]">
                            <span className="text-emerald-400 font-semibold" title="Acknowledged by students">
                              {acked} acked
                            </span>
                            <span className="text-slate-500 mx-1">/</span>
                            <span
                              className={`font-semibold ${pending > 0 ? 'text-amber-400' : 'text-slate-400'}`}
                              title="Pending student acknowledgement"
                            >
                              {pending} pending
                            </span>
                          </td>

                          {/* Dispatched timestamp */}
                          <td className="py-2.5 px-2.5 text-slate-400 whitespace-nowrap text-[11px]">
                            {new Date(a.created_at).toLocaleString('en-IN', {
                              dateStyle: 'short',
                              timeStyle: 'short'
                            })}
                          </td>

                          {/* Details Link */}
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <Link to={`/admin/alerts/${a.id}`}>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2.5 text-xs text-blue-400 hover:text-blue-300 hover:bg-blue-950/40 gap-1"
                              >
                                <span>Inspect</span>
                                <ChevronRight size={12} />
                              </Button>
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Quick System Navigation Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 pt-1 w-full min-w-0">
            <Link
              to="/admin/create-alert"
              className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/50 hover:bg-slate-900 hover:border-red-500/30 transition-all flex items-center justify-between group min-w-0"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                  <Send size={16} />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-white group-hover:text-red-300 transition-colors truncate">
                    Dispatch Multicast Alert
                  </h4>
                  <p className="text-[11px] text-slate-400 truncate">
                    Create emergency or targeted notices
                  </p>
                </div>
              </div>
              <ChevronRight size={14} className="text-slate-500 group-hover:text-red-400 group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
            </Link>

            <Link
              to="/admin/connections"
              className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/50 hover:bg-slate-900 hover:border-blue-500/30 transition-all flex items-center justify-between group min-w-0"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                  <Network size={16} />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-white group-hover:text-blue-300 transition-colors truncate">
                    Live Socket Telemetry
                  </h4>
                  <p className="text-[11px] text-slate-400 truncate">
                    Inspect active IP/port TCP streams
                  </p>
                </div>
              </div>
              <ChevronRight size={14} className="text-slate-500 group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
            </Link>

            <Link
              to="/admin/users"
              className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/50 hover:bg-slate-900 hover:border-emerald-500/30 transition-all flex items-center justify-between group min-w-0 sm:col-span-2 lg:col-span-1"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                  <UserCheck size={16} />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-white group-hover:text-emerald-300 transition-colors truncate">
                    Campus Node Directory
                  </h4>
                  <p className="text-[11px] text-slate-400 truncate">
                    View student cohorts and departments
                  </p>
                </div>
              </div>
              <ChevronRight size={14} className="text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
