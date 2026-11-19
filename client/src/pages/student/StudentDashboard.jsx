import React, { useEffect, useState, useCallback, useMemo } from 'react';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import PriorityBadge from '../../components/PriorityBadge';
import StatusBadge from '../../components/StatusBadge';
import EmergencyModal from '../../components/EmergencyModal';
import { alertAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { Button } from '@/components/ui/button';
import {
  Bell,
  CheckCircle2,
  Clock,
  Wifi,
  ShieldAlert,
  ShieldCheck,
  AlertOctagon,
  RefreshCw,
  Radio,
  ArrowRight,
  Filter,
  Layers,
  Sparkles,
  Info
} from 'lucide-react';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { socketService, isConnected, socketMeta } = useSocket();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pendingEmergency, setPendingEmergency] = useState(null); // incoming WS alert
  const [ackedIds, setAckedIds] = useState(new Set());
  const [ackingId, setAckingId] = useState(null);
  const [filterType, setFilterType] = useState('ALL'); // 'ALL' | 'PENDING' | 'EMERGENCY'

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await alertAPI.getAlerts();
      const list = res.data.alerts || [];
      setAlerts(list);
      // Track already-acked alerts
      const acked = new Set(list.filter(a => a.delivery_status === 'ACKNOWLEDGED').map(a => a.id));
      setAckedIds(acked);
    } catch (err) {
      console.error('Alerts fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchAlerts();
  };

  useEffect(() => {
    fetchAlerts();

    // Listen for real-time new alerts from WebSocket
    const unsubAlert = socketService.on('NEW_ALERT', (payload) => {
      // Add to alerts list and show emergency modal
      setAlerts(prev => {
        const alreadyExists = prev.find(a => a.id === payload.alertId);
        if (alreadyExists) return prev;
        const newAlert = {
          id: payload.alertId,
          title: payload.title,
          message: payload.message,
          priority: payload.priority,
          target_type: payload.targetType,
          target_dept: payload.targetDept,
          target_year: payload.targetYear,
          created_at: payload.createdAt || new Date().toISOString(),
          delivery_status: 'DELIVERED',
          delivered_at: new Date().toISOString(),
          acknowledged_at: null
        };
        return [newAlert, ...prev];
      });

      // Show emergency modal for EMERGENCY/IMPORTANT alerts
      if (payload.priority === 'EMERGENCY' || payload.priority === 'IMPORTANT') {
        setPendingEmergency(payload);
      }
    });

    return () => {
      unsubAlert();
    };
  }, [fetchAlerts, socketService]);

  const handleAcknowledge = async (alertId) => {
    setAckingId(alertId);
    try {
      // Try REST API acknowledge first (primary path)
      await alertAPI.acknowledgeAlert(alertId);
      // Also send WebSocket ack event for real-time admin update
      socketService.acknowledgeAlert(alertId);

      setAckedIds(prev => new Set([...prev, alertId]));
      setAlerts(prev => prev.map(a =>
        a.id === alertId
          ? { ...a, delivery_status: 'ACKNOWLEDGED', acknowledged_at: new Date().toISOString() }
          : a
      ));
      setPendingEmergency(null);
    } catch (err) {
      console.error('Ack error:', err);
      // Still dismiss the modal and mark locally
      setPendingEmergency(null);
    } finally {
      setAckingId(null);
    }
  };

  // Derived statistics
  const unackAlerts = useMemo(() => {
    return alerts.filter(a => a.delivery_status !== 'ACKNOWLEDGED' && !ackedIds.has(a.id));
  }, [alerts, ackedIds]);

  const ackCount = useMemo(() => {
    return alerts.filter(a => a.delivery_status === 'ACKNOWLEDGED' || ackedIds.has(a.id)).length;
  }, [alerts, ackedIds]);

  const emergencyAlerts = useMemo(() => {
    return alerts.filter(a => (a.priority || '').toUpperCase() === 'EMERGENCY');
  }, [alerts]);

  const complianceRate = alerts.length > 0 ? Math.round((ackCount / alerts.length) * 100) : 100;

  // Filtered alerts
  const filteredAlerts = useMemo(() => {
    return alerts.filter(a => {
      const isAcked = a.delivery_status === 'ACKNOWLEDGED' || ackedIds.has(a.id);
      if (filterType === 'PENDING') return !isAcked;
      if (filterType === 'EMERGENCY') return (a.priority || '').toUpperCase() === 'EMERGENCY';
      return true;
    });
  }, [alerts, ackedIds, filterType]);

  const urgentPendingAlert = unackAlerts.find(a => (a.priority || '').toUpperCase() === 'EMERGENCY') || unackAlerts[0];

  return (
    <div className="app-shell w-full max-w-full overflow-x-hidden">
      <Sidebar />
      <div className="main-wrapper min-w-0 max-w-full">
        <Navbar title="Student Alert Terminal" />

        {/* Emergency Modal — blocks UI for unacknowledged emergency */}
        {pendingEmergency && (
          <EmergencyModal
            alert={pendingEmergency}
            onAcknowledge={handleAcknowledge}
          />
        )}

        <main className="page-content space-y-5 sm:space-y-6 w-full min-w-0">
          {/* Header Banner */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-slate-800/80 w-full min-w-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wider uppercase bg-blue-500/10 text-blue-400 border border-blue-500/20 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse"></span>
                  Student Alert Terminal
                </span>
                <span className="text-slate-500 text-xs hidden sm:inline">•</span>
                <span className="text-slate-400 text-xs font-mono shrink-0">
                  {user?.department || 'Department'} • Year {user?.year || '—'}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100 truncate">
                Welcome, {user?.name || 'Student'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                Real-time emergency broadcast receiver & safety acknowledgement portal
              </p>
            </div>

            {/* Socket & Controls */}
            <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs font-mono">
                <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
                <span className={isConnected ? 'text-emerald-400 font-semibold' : 'text-rose-400'}>
                  {isConnected ? 'TCP STREAM LIVE' : 'DISCONNECTED'}
                </span>
                {socketMeta?.port && (
                  <span className="text-slate-500 text-[11px] hidden sm:inline">
                    :{socketMeta.port}
                  </span>
                )}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleManualRefresh}
                disabled={refreshing}
                className="border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-slate-300 hover:text-white text-xs h-8 px-2.5 flex items-center gap-1.5"
              >
                <RefreshCw size={13} className={refreshing ? 'animate-spin text-blue-400' : ''} />
                <span>{refreshing ? 'Refreshing' : 'Refresh'}</span>
              </Button>
            </div>
          </div>

          {/* Prominent Pending Banner OR Emerald All-Clear State */}
          {unackAlerts.length > 0 ? (
            <div className="relative overflow-hidden rounded-xl border border-amber-500/30 bg-gradient-to-r from-amber-950/30 via-slate-900/70 to-slate-900/70 p-4 sm:p-5 shadow-lg shadow-amber-950/20 backdrop-blur-md">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 mt-0.5">
                    <AlertOctagon size={22} className="animate-pulse" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-amber-200">
                        {unackAlerts.length} Broadcast{unackAlerts.length > 1 ? 's' : ''} Require Acknowledgement
                      </h3>
                      <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        Action Required
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
                      Campus safety protocol requires confirming receipt of all issued notices. Please verify below.
                    </p>
                  </div>
                </div>

                {urgentPendingAlert && (
                  <Button
                    onClick={() => handleAcknowledge(urgentPendingAlert.id)}
                    disabled={ackingId === urgentPendingAlert.id}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs sm:text-sm px-4 py-2 h-auto shrink-0 shadow-md shadow-emerald-950/40 flex items-center gap-2 self-start md:self-auto"
                  >
                    <CheckCircle2 size={16} />
                    <span>
                      {ackingId === urgentPendingAlert.id ? 'Confirming...' : `Acknowledge "${urgentPendingAlert.title.length > 24 ? urgentPendingAlert.title.slice(0, 24) + '...' : urgentPendingAlert.title}"`}
                    </span>
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 sm:p-5 backdrop-blur-md flex items-center gap-3.5 shadow-lg shadow-black/20">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <ShieldCheck size={22} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm sm:text-base font-bold text-emerald-300">
                    All Clear — All Notices Confirmed
                  </h3>
                  <span className="text-[10px] sm:text-[11px] px-2 py-0.2 rounded-full font-semibold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    100% Compliant
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  You have acknowledged all emergency and campus alerts targeted to your cohort. Persistent WebSocket listener is active.
                </p>
              </div>
            </div>
          )}

          {/* 4 Responsive KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 w-full">
            {/* KPI 1: Total Alerts */}
            <div className="bg-[#0d1527]/70 border border-slate-800/80 backdrop-blur-md rounded-xl p-4 shadow-lg shadow-black/20 hover:border-slate-700/80 transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total Alerts</span>
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <Bell size={16} />
                </div>
              </div>
              <div className="mt-2">
                <div className="text-2xl font-bold tracking-tight text-slate-100">{alerts.length}</div>
                <div className="text-xs text-slate-500 mt-0.5">Assigned to your cohort</div>
              </div>
            </div>

            {/* KPI 2: Pending Acknowledgements */}
            <div className={`bg-[#0d1527]/70 border ${unackAlerts.length > 0 ? 'border-amber-500/40 shadow-amber-950/20' : 'border-slate-800/80'} backdrop-blur-md rounded-xl p-4 shadow-lg shadow-black/20 hover:border-amber-500/60 transition-all flex flex-col justify-between`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Pending Action</span>
                <div className={`w-8 h-8 rounded-lg ${unackAlerts.length > 0 ? 'bg-amber-500/15 border-amber-500/30 text-amber-400' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'} border flex items-center justify-center`}>
                  <Clock size={16} />
                </div>
              </div>
              <div className="mt-2">
                <div className={`text-2xl font-bold tracking-tight ${unackAlerts.length > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {unackAlerts.length}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {unackAlerts.length === 0 ? 'Zero pending notices' : 'Awaiting confirmation'}
                </div>
              </div>
            </div>

            {/* KPI 3: Acknowledged Alerts */}
            <div className="bg-[#0d1527]/70 border border-slate-800/80 backdrop-blur-md rounded-xl p-4 shadow-lg shadow-black/20 hover:border-emerald-500/40 transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Acknowledged</span>
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <CheckCircle2 size={16} />
                </div>
              </div>
              <div className="mt-2">
                <div className="text-2xl font-bold tracking-tight text-emerald-400">{ackCount}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {complianceRate}% confirmed compliance
                </div>
              </div>
            </div>

            {/* KPI 4: Emergency Broadcasts */}
            <div className={`bg-[#0d1527]/70 border ${emergencyAlerts.length > 0 ? 'border-red-500/40' : 'border-slate-800/80'} backdrop-blur-md rounded-xl p-4 shadow-lg shadow-black/20 hover:border-red-500/60 transition-all flex flex-col justify-between`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Emergency Notices</span>
                <div className={`w-8 h-8 rounded-lg ${emergencyAlerts.length > 0 ? 'bg-red-500/15 border-red-500/30 text-red-400' : 'bg-slate-800/50 border-slate-700/50 text-slate-400'} border flex items-center justify-center`}>
                  <ShieldAlert size={16} />
                </div>
              </div>
              <div className="mt-2">
                <div className={`text-2xl font-bold tracking-tight ${emergencyAlerts.length > 0 ? 'text-red-400' : 'text-slate-300'}`}>
                  {emergencyAlerts.length}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {emergencyAlerts.length === 0 ? 'No emergency alerts' : 'Critical priority broadcasts'}
                </div>
              </div>
            </div>
          </div>

          {/* Alert Feed Section */}
          <div className="bg-[#0d1527]/70 border border-slate-800/80 backdrop-blur-md rounded-xl p-4 sm:p-6 shadow-lg shadow-black/20 w-full min-w-0">
            {/* Feed Header with Filters */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-800/80">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
                  <Radio size={18} className="text-blue-400" />
                  <span>My Alert Feed</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Official notices broadcast to your department and academic cohort
                </p>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-900/90 border border-slate-800 rounded-lg text-xs self-start sm:self-auto flex-wrap">
                <button
                  type="button"
                  onClick={() => setFilterType('ALL')}
                  className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                    filterType === 'ALL'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  All ({alerts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType('PENDING')}
                  className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                    filterType === 'PENDING'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  Pending ({unackAlerts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType('EMERGENCY')}
                  className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                    filterType === 'EMERGENCY'
                      ? 'bg-red-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  Emergency ({emergencyAlerts.length})
                </button>
              </div>
            </div>

            {/* Feed Content */}
            <div className="mt-4">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-500">
                  <RefreshCw size={28} className="animate-spin text-blue-400 mb-3" />
                  <p className="text-sm">Fetching alerts from secure stream...</p>
                </div>
              ) : filteredAlerts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 text-center px-4">
                  {filterType === 'PENDING' ? (
                    <>
                      <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-3">
                        <CheckCircle2 size={24} />
                      </div>
                      <h4 className="text-base font-bold text-slate-200">No Pending Acknowledgements</h4>
                      <p className="text-xs sm:text-sm text-slate-400 max-w-sm mt-1">
                        You have confirmed receipt of all assigned alerts. New alerts will notify you here instantly.
                      </p>
                    </>
                  ) : filterType === 'EMERGENCY' ? (
                    <>
                      <div className="w-12 h-12 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-3">
                        <ShieldCheck size={24} />
                      </div>
                      <h4 className="text-base font-bold text-slate-200">No Emergency Alerts</h4>
                      <p className="text-xs sm:text-sm text-slate-400 max-w-sm mt-1">
                        There are currently no active critical emergency broadcasts targeted to your cohort.
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="w-12 h-12 rounded-full bg-slate-800/50 border border-slate-700/50 flex items-center justify-center text-slate-400 mb-3">
                        <Bell size={24} />
                      </div>
                      <h4 className="text-base font-bold text-slate-200">No Alerts Assigned</h4>
                      <p className="text-xs sm:text-sm text-slate-400 max-w-sm mt-1">
                        No alerts have been broadcast to your department yet. New notices will arrive via TCP socket.
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <div className="space-y-3.5">
                  {filteredAlerts.map(a => {
                    const isAcked = a.delivery_status === 'ACKNOWLEDGED' || ackedIds.has(a.id);
                    const isEmergency = (a.priority || '').toUpperCase() === 'EMERGENCY';
                    const isImportant = (a.priority || '').toUpperCase() === 'IMPORTANT';

                    return (
                      <div
                        key={a.id}
                        className={`rounded-xl p-4 sm:p-5 transition-all border ${
                          isEmergency
                            ? 'border-red-500/40 bg-gradient-to-r from-red-950/20 via-[#0d1527] to-[#0d1527] shadow-lg shadow-red-950/20'
                            : isImportant
                            ? 'border-amber-500/30 bg-gradient-to-r from-amber-950/15 via-[#0d1527] to-[#0d1527]'
                            : 'border-slate-800/80 bg-slate-900/40 hover:border-slate-700/80'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
                          <div className="min-w-0 flex-1">
                            {/* Badges & Meta */}
                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                              <PriorityBadge priority={a.priority} />
                              <StatusBadge status={isAcked ? 'ACKNOWLEDGED' : a.delivery_status} />
                              <span className="text-slate-500 text-xs hidden sm:inline">•</span>
                              <span className="text-[11px] text-slate-400 font-mono">
                                {new Date(a.created_at).toLocaleString('en-IN', {
                                  dateStyle: 'medium',
                                  timeStyle: 'short'
                                })}
                              </span>
                            </div>

                            {/* Alert Title */}
                            <h3 className="text-sm sm:text-base font-bold text-slate-100 mb-1.5 tracking-tight">
                              {a.title}
                            </h3>

                            {/* Message Body */}
                            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed break-words">
                              {a.message}
                            </p>

                            {/* Additional Metadata Footer */}
                            <div className="flex items-center gap-3 mt-3 pt-3 border-t border-slate-800/60 text-[11px] text-slate-400 flex-wrap">
                              <span>
                                Target:{' '}
                                <strong className="text-slate-300 font-medium">
                                  {a.target_type === 'ALL'
                                    ? 'All Campus Students'
                                    : a.target_dept
                                    ? `${a.target_dept}${a.target_year ? ` (Yr ${a.target_year})` : ''}`
                                    : 'Cohort'}
                                </strong>
                              </span>
                              {a.acknowledged_at && (
                                <>
                                  <span className="text-slate-600">•</span>
                                  <span className="text-emerald-400">
                                    Confirmed:{' '}
                                    {new Date(a.acknowledged_at).toLocaleTimeString('en-IN', {
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Action Button / Confirmed Tag */}
                          <div className="flex sm:flex-col items-end justify-between sm:justify-start gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/60">
                            {!isAcked ? (
                              <Button
                                onClick={() => handleAcknowledge(a.id)}
                                disabled={ackingId === a.id}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs sm:text-sm px-4 py-2 h-auto shadow-md shadow-emerald-950/50 flex items-center gap-1.5 w-full sm:w-auto"
                              >
                                <CheckCircle2 size={16} />
                                <span>{ackingId === a.id ? 'Confirming...' : 'Acknowledge Notice'}</span>
                              </Button>
                            ) : (
                              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                                <CheckCircle2 size={14} />
                                <span>Acknowledged</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
