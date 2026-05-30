"use client";

import { 
  CalendarCheck, 
  Users, 
  UserMinus, 
  Clock, 
  CalendarDays, 
  Plus, 
  LogIn, 
  LogOut, 
  MapPin, 
  Activity, 
  Zap, 
  Shield, 
  BarChart3,
  Search,
  Filter,
  Download,
  MoreVertical,
  Fingerprint,
  ShieldAlert,
  Globe,
  RefreshCw,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  Building2,
  Home,
  Loader2,
  FileText,
  CheckCircle2
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";
import { DataTable } from "@/components/shared/data-table";
import { getColumns, AttendanceActions } from "./columns";
import {
  markAttendance,
  getAttendanceHistory,
  getAttendanceSummary,
  getTodayAttendance,
  checkInAttendance,
  checkOutAttendance,
  updateAttendanceLocation,
} from "@/app/actions/attendance";
import { getLocations } from "@/app/actions/locations";
import { FlaggedAttendance } from "@/components/dashboard/attendance/flagged-attendance";
import { generateAttendanceComplianceReport } from "@/app/actions/reports";
import { useEffect, useState, useCallback, useMemo } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useSession } from "@/components/auth-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useSearchParams } from "react-router-dom";
import { ATTENDANCE_STATUSES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase/client";
import { canAccessLocation, canCheckInAttendance } from "@/lib/auth/permission-engine";

export default function AttendancePage() {
  const { data: session, status: authStatus } = useSession();
  const [searchParams] = useSearchParams();
  const [attendance, setAttendance] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [showMarkDialog, setShowMarkDialog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);


  
  // Initialize state from search params: default to clockin for employees
  const [activeTab, setActiveTab] = useState(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam) return tabParam;
    return "clockin";
  });
  
  const [summary, setSummary] = useState<{ stats: any; daily: any[]; metrics: any; locations: any[] } | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [summaryMonth, setSummaryMonth] = useState(format(new Date(), "yyyy-MM"));
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [geo, setGeo] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locations, setLocations] = useState<any[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState<string>("");
  const [showLocationDialog, setShowLocationDialog] = useState(false);

  // GPS and IP Geolocation States
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [ipData, setIpData] = useState<any>(null);
  const [distanceToOffice, setDistanceToOffice] = useState<number | null>(null);
  const [isOutsideGeofence, setIsOutsideGeofence] = useState(false);
  const [isNearAnyOffice, setIsNearAnyOffice] = useState<boolean>(true);
  const [isEditingLocation, setIsEditingLocation] = useState(false);
  
  const [historyFilters, setHistoryFilters] = useState(() => ({
    startDate: "",
    endDate: "",
    role: "all",
    employee: searchParams.get("employee") || "",
    location: "",
  }));

  // Form state
  const [status, setStatus] = useState<any>("present");
  const [notes, setNotes] = useState("");
  const [ciHour, setCiHour] = useState("");
  const [ciMin, setCiMin] = useState("");
  const [ciAmpm, setCiAmpm] = useState("AM");
  const [coHour, setCoHour] = useState("");
  const [coMin, setCoMin] = useState("");
  const [coAmpm, setCoAmpm] = useState("AM");

  const todayStr = useMemo(() => format(new Date(), "EEEE, MMMM do, yyyy"), []);

  const [eodReport, setEodReport] = useState("");
  const [showEodDialog, setShowEodDialog] = useState(false);

  const loadAttendance = async () => {
    setIsLoading(true);
    try {
      const data = await getTodayAttendance();
      setAttendance(data);
    } catch (error) {
      toast.error("Failed to load attendance");
    } finally {
      setIsLoading(false);
    }
  };

  const userLog = useMemo(() => {
    return attendance.find(l => l.user_id === session?.user?.id);
  }, [attendance, session?.user?.id]);


  // Redirect client role away from clockin tab
  useEffect(() => {
    if (session?.user?.role && !canCheckInAttendance(session.user.role) && activeTab === "clockin") {
      setActiveTab("today");
    }
  }, [session?.user?.role, activeTab]);

  // Sync state with URL if it changes after initial load
  useEffect(() => {
    const tab = searchParams.get("tab");
    const employee = searchParams.get("employee");
    
    if (tab && tab !== activeTab) {
      setActiveTab(tab);
    }
    
    if (employee !== undefined && employee !== historyFilters.employee) {
      setHistoryFilters(prev => ({ ...prev, employee: employee || "" }));
    }
  }, [searchParams.toString()]); // Use string representation for stability

  // ── Geofencing & GPS Telemetry Helpers ──
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371e3; // metres
    const phi1 = lat1 * Math.PI/180;
    const phi2 = lat2 * Math.PI/180;
    const deltaPhi = (lat2-lat1) * Math.PI/180;
    const deltaLambda = (lon2-lon1) * Math.PI/180;

    const a = Math.sin(deltaPhi/2) * Math.sin(deltaPhi/2) +
              Math.cos(phi1) * Math.cos(phi2) *
              Math.sin(deltaLambda/2) * Math.sin(deltaLambda/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // in metres
  };

  const syncGPS = () => {
    setGpsLoading(true);
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError("Geolocation is not supported by your browser.");
      setGpsLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserCoords({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setGpsLoading(false);
      },
      (error) => {
        let msg = "Failed to retrieve your GPS location.";
        if (error.code === error.PERMISSION_DENIED) {
          msg = "GPS access denied. If you are checking in at a branch, please enable location permissions.";
        }
        setGpsError(msg);
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Fetch IP Geolocation and perform initial GPS lock
  useEffect(() => {
    const fetchIpData = async () => {
      try {
        const res = await fetch("https://ipapi.co/json/");
        if (res.ok) {
          const data = await res.json();
          setIpData(data);
        }
      } catch (e) {
        console.warn("Failed to fetch IP geolocation data", e);
      }
    };
    fetchIpData();
    syncGPS();
  }, []);

  const loadLocations = async () => {
    try {
      const data = await getLocations();
      setLocations(data);
      
      const savedLocation = localStorage.getItem("last_selected_location");
      if (savedLocation) {
        setSelectedLocationId(savedLocation);
      } else if (session?.user?.locationId) {
        setSelectedLocationId(session.user.locationId);
      } else if (data && data.length > 0 && !selectedLocationId) {
        setSelectedLocationId(data[0].id);
      }
    } catch (error) {
      console.error("Failed to load locations:", error);
    }
  };

  useEffect(() => {
    loadLocations();
  }, [session?.user?.locationId]);

  // Sync GPS when selected location changes
  useEffect(() => {
    if (selectedLocationId) {
      localStorage.setItem("last_selected_location", selectedLocationId);
      syncGPS();
    }
  }, [selectedLocationId]);

  // Determine if user is near any physical office
  useEffect(() => {
    if (locations.length === 0) return;
    
    const physicalLocations = locations.filter(
      (l) => l.lat !== null && l.lng !== null && l.lat !== undefined && l.lng !== undefined
    );
    
    if (physicalLocations.length === 0) {
      setIsNearAnyOffice(true);
      return;
    }
    
    if (!userCoords) {
      setIsNearAnyOffice(false);
      return;
    }

    const hasPhysicalMatch = physicalLocations.some((loc) => {
      const dist = calculateDistance(
        userCoords.latitude,
        userCoords.longitude,
        Number(loc.lat),
        Number(loc.lng)
      );
      return dist <= 100; // 100m geofence
    });

    setIsNearAnyOffice(hasPhysicalMatch);
  }, [userCoords, locations]);

  // Auto-select physical office when near one
  useEffect(() => {
    if (locations.length === 0 || !userCoords || (userLog?.check_in)) return;

    const physicalLocations = locations.filter(
      (l) => l.lat !== null && l.lng !== null && l.lat !== undefined && l.lng !== undefined
    );

    for (const loc of physicalLocations) {
      const dist = calculateDistance(
        userCoords.latitude,
        userCoords.longitude,
        Number(loc.lat),
        Number(loc.lng)
      );
      if (dist <= 100) {
        setSelectedLocationId(loc.id);
        break;
      }
    }
  }, [userCoords, locations, userLog]);

  // Lock location option if user is near a physical branch (for auto-select on check-in)
  const isLocationLocked = useMemo(() => {
    if (locations.length === 0 || !userCoords) return false;
    const physicalLocations = locations.filter(
      (l) => l.lat !== null && l.lng !== null && l.lat !== undefined && l.lng !== undefined
    );
    return physicalLocations.some((loc) => {
      const dist = calculateDistance(
        userCoords.latitude,
        userCoords.longitude,
        Number(loc.lat),
        Number(loc.lng)
      );
      return dist <= 100;
    });
  }, [userCoords, locations]);

  // Lock location option if checked-in location is physical (meaning verified via geofence)
  const isCurrentLocationPhysical = useMemo(() => {
    if (!userLog?.location_id || locations.length === 0) return false;
    const loc = locations.find((l) => l.id === userLog.location_id);
    return !!(loc && loc.lat !== null && loc.lng !== null && loc.lat !== undefined && loc.lng !== undefined);
  }, [userLog, locations]);

  const isLocationChangeRestricted = isLocationLocked || isCurrentLocationPhysical;

  // Calculate specific selected location distance and geofence flags
  useEffect(() => {
    if (!selectedLocationId || locations.length === 0) {
      setDistanceToOffice(null);
      setIsOutsideGeofence(false);
      return;
    }

    const loc = locations.find((l) => l.id === selectedLocationId);
    if (!loc || loc.lat === null || loc.lng === null || loc.lat === undefined || loc.lng === undefined) {
      setDistanceToOffice(null);
      setIsOutsideGeofence(false);
      return;
    }

    if (!userCoords) {
      setDistanceToOffice(null);
      setIsOutsideGeofence(true);
      return;
    }

    const dist = calculateDistance(
      userCoords.latitude,
      userCoords.longitude,
      Number(loc.lat),
      Number(loc.lng)
    );
    setDistanceToOffice(dist);
    setIsOutsideGeofence(dist > 100); // 100m geofence threshold
  }, [selectedLocationId, userCoords, locations]);


  useEffect(() => {
    const parseIsoTo12Hour = (iso?: string) => {
      if (!iso) return { hour: "", min: "", ampm: "AM" };
      try {
        const d = new Date(iso);
        if (isNaN(d.getTime())) return { hour: "", min: "", ampm: "AM" };
        const hours24 = d.getHours();
        const minutes = d.getMinutes();
        const ampm = hours24 >= 12 ? "PM" : "AM";
        let hours12 = hours24 % 12;
        if (hours12 === 0) hours12 = 12;
        return {
          hour: String(hours12).padStart(2, "0"),
          min: String(minutes).padStart(2, "0"),
          ampm
        };
      } catch {
        return { hour: "", min: "", ampm: "AM" };
      }
    };

    if (showMarkDialog && userLog) {
      setStatus(userLog.status || "present");
      setNotes(userLog.notes || "");
      
      const ci = parseIsoTo12Hour(userLog.check_in);
      setCiHour(ci.hour);
      setCiMin(ci.min);
      setCiAmpm(ci.ampm);

      const co = parseIsoTo12Hour(userLog.check_out);
      setCoHour(co.hour);
      setCoMin(co.min);
      setCoAmpm(co.ampm);

      if (userLog.location_id) {
        setSelectedLocationId(userLog.location_id);
      }
    } else if (showMarkDialog && !userLog) {
      setStatus("present");
      setNotes("");
      setCiHour("");
      setCiMin("");
      setCiAmpm("AM");
      setCoHour("");
      setCoMin("");
      setCoAmpm("AM");
      if (session?.user?.locationId) {
        setSelectedLocationId(session.user.locationId);
      }
    }
  }, [showMarkDialog, userLog, session?.user?.locationId]);

  const loadHistory = useCallback(async () => {
    setIsHistoryLoading(true);
    try {
      const data = await getAttendanceHistory({
        startDate: historyFilters.startDate || undefined,
        endDate: historyFilters.endDate || undefined,
        role: historyFilters.role === "all" ? undefined : historyFilters.role,
        employeeName: historyFilters.employee || undefined,
      });
      setHistory(data || []);
    } catch (error) {
      toast.error("Failed to load history");
    } finally {
      setIsHistoryLoading(false);
    }
  }, [historyFilters.endDate, historyFilters.role, historyFilters.startDate, historyFilters.employee, historyFilters.location]);

  useEffect(() => {
    if (activeTab === "history") {
      loadHistory();
    }
  }, [activeTab, loadHistory]);

  useEffect(() => {
    const init = async () => {
      try {
        await Promise.all([loadAttendance(), loadLocations()]);
      } catch (err) {
        console.error("Attendance initialization failed:", err);
      }
    };
    init();

    const channel = supabase
      .channel("attendance-today-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "attendance_logs",
        },
        () => {
          loadAttendance();
          if (activeTab === "history") loadHistory();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeTab, loadHistory]);

  const loadSummary = useCallback(async () => {
    setIsSummaryLoading(true);
    try {
      const [yearStr, monthStr] = summaryMonth.split("-");
      const monthNum = parseInt(monthStr, 10);
      const yearNum = parseInt(yearStr, 10);
      const data = await getAttendanceSummary(monthNum, yearNum);
      setSummary(data as any);
    } catch (error) {
      toast.error("Failed to load summary");
    } finally {
      setIsSummaryLoading(false);
    }
  }, [summaryMonth]);

  useEffect(() => {
    if (activeTab === "summary") {
      loadSummary();
    }
  }, [activeTab, loadSummary]);

  const onMarkAttendance = async () => {
    if (!session?.user) return;
    
    const locationId = (session.user.locationId || selectedLocationId || "").trim();
    if (!locationId) {
      toast.error("Deployment location is required for authorization.");
      return;
    }

    let checkInIso = undefined;
    let checkOutIso = undefined;
    const todayDate = new Date();
    
    if (ciHour && ciMin) {
      let h = parseInt(ciHour, 10);
      if (ciAmpm === "PM" && h < 12) h += 12;
      if (ciAmpm === "AM" && h === 12) h = 0;
      const ciDate = new Date(todayDate);
      ciDate.setHours(h, parseInt(ciMin, 10), 0, 0);
      checkInIso = ciDate.toISOString();
    }
    
    if (coHour && coMin) {
      let h = parseInt(coHour, 10);
      if (coAmpm === "PM" && h < 12) h += 12;
      if (coAmpm === "AM" && h === 12) h = 0;
      const coDate = new Date(todayDate);
      coDate.setHours(h, parseInt(coMin, 10), 0, 0);
      checkOutIso = coDate.toISOString();
    }

    setIsSubmitting(true);
    try {
      await markAttendance({
        user_id: session.user.id,
        location_id: locationId,
        status,
        check_in: checkInIso,
        check_out: checkOutIso,
        notes: notes.trim() || undefined,
        reason: notes.trim() || undefined,
        latitude: geo?.latitude,
        longitude: geo?.longitude,
      });
      toast.success("Attendance marked successfully");
      setShowMarkDialog(false);
      loadAttendance();
      loadHistory();
    } catch (error: any) {
      toast.error(error.message || "Failed to mark attendance");
    } finally {
      setIsSubmitting(false);
    }
  };

  const captureGeoLocation = useCallback(async () => {
    if (!("geolocation" in navigator)) {
      throw new Error("Geolocation is not supported by your browser");
    }
    return new Promise<{ latitude: number; longitude: number }>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (position) =>
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          }),
        (err) => {
          console.error("Geolocation error:", err);
          if (err.code === err.PERMISSION_DENIED) {
            reject(new Error("Location permission denied. Please enable location access in your browser settings."));
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            reject(new Error("Location information is unavailable."));
          } else if (err.code === err.TIMEOUT) {
            reject(new Error("Location request timed out. Please try again."));
          } else {
            reject(new Error("An unknown error occurred while getting location."));
          }
        },
        { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 }
      );
    });
  }, []);

  const handleCheckIn = async () => {
    const locationId = (selectedLocationId || session?.user?.locationId || "").trim();
    if (!locationId) {
      setShowLocationDialog(true);
      return;
    }

    const loc = locations.find((l) => l.id === locationId);
    const isPhysicalLoc = loc && loc.lat !== null && loc.lng !== null && loc.lat !== undefined && loc.lng !== undefined;
    const hasCheckedIn = !!userLog?.check_in;

    if (isPhysicalLoc && isOutsideGeofence && !hasCheckedIn) {
      toast.error(`Geofence violation: You are outside the 100m radius for ${loc.name}. Please select WFH/Off-site if working remotely.`);
      return;
    }

    setIsActionLoading(true);
    try {
      if (hasCheckedIn) {
        await updateAttendanceLocation(locationId);
        toast.success("Workspace location updated!");
        setIsEditingLocation(false);
      } else {
        let position = null;
        try {
          position = await captureGeoLocation();
          setGeo(position);
        } catch (geoError: any) {
          console.warn("Geolocation skipped:", geoError);
          toast.warning(geoError.message || "Location issue. Proceeding without GPS.");
        }

        await checkInAttendance({
          notes: notes.trim() || undefined,
          location_id: locationId,
          latitude: userCoords?.latitude || position?.latitude,
          longitude: userCoords?.longitude || position?.longitude,
          ip_address: ipData?.ip,
          ip_latitude: ipData?.latitude,
          ip_longitude: ipData?.longitude,
          ip_city: ipData?.city
        });
        toast.success("Identity verified. Check-in successful.");
      }
      await loadAttendance();
      await loadHistory();
      setShowLocationDialog(false);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Action failed");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setIsActionLoading(true);
    try {
      let position = null;
      try {
        position = await captureGeoLocation();
        setGeo(position);
      } catch (geoError: any) {
        console.warn("Geolocation skipped:", geoError);
      }

      const result = await checkOutAttendance({
        notes: eodReport.trim() || undefined,
        latitude: userCoords?.latitude || position?.latitude,
        longitude: userCoords?.longitude || position?.longitude,
      });
      if (result.success) {
        toast.success("Check-out successful! Day concluded.");
        setShowEodDialog(false);
        setEodReport("");
        await loadAttendance();
        await loadHistory();
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to check out");
    } finally {
      setIsActionLoading(false);
    }
  };

  const metrics = {
    present: 0,
    absent: 0,
    late: 0,
    onLeave: 0,
    total: 0,
    attendanceRate: 0,
    averageCheckIn: "00:00",
  };

  try {
    if (attendance && Array.isArray(attendance)) {
      metrics.total = attendance.length;
      metrics.present = attendance.filter((a) => a?.status === "present").length;
      metrics.absent = attendance.filter((a) => a?.status === "absent").length;
      metrics.late = attendance.filter((a) => a?.status === "late").length;
      metrics.onLeave = attendance.filter((a) => a?.status === "leave").length;
      
      if (metrics.total > 0) {
        metrics.attendanceRate = Math.round((metrics.present / metrics.total) * 100);
      }
    }
  } catch (e) {
    console.warn("Failed to calculate attendance metrics:", e);
  }

  if (authStatus === "loading") {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-sm font-medium text-muted-foreground animate-pulse">Synchronizing Telemetry...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-2 text-center">
          <ShieldAlert className="h-10 w-10 text-destructive/50" />
          <p className="text-sm font-bold tracking-tight">Access Restricted</p>
          <p className="text-xs text-muted-foreground">Authenticated session not found. Please log in.</p>
        </div>
      </div>
    );
  }

  return (
    <PermissionGate permission="attendance:read" fallback={<AccessDenied />}>
      <div className="space-y-8 max-w-[1600px] mx-auto pb-10 px-4 sm:px-6">
        
        {/* Cinematic Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5">
                <Shield className="h-3 w-3" />
                Operational Telemetry
              </Badge>
              <div className="h-1 w-1 rounded-full bg-muted-foreground/30" />
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{todayStr}</span>
            </div>
            <h1 className="text-4xl font-black tracking-tight text-gradient sm:text-5xl">
              Operation Chronos
            </h1>
            <p className="text-muted-foreground/80 text-lg font-medium max-w-2xl leading-relaxed">
              Real-time attendance intelligence and geolocation verification across all coworking hubs.
            </p>
          </div>
          
          <div className="flex items-center gap-3 shrink-0">
             <PermissionGate permission="attendance:create">
                <div className="flex items-center gap-2">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => setShowLocationDialog(true)}
                    className={cn(
                      "h-12 w-12 rounded-2xl border border-white/5 hover:bg-white/5 text-primary transition-all active:scale-90",
                      isLocationChangeRestricted && "opacity-50 cursor-not-allowed text-muted-foreground hover:bg-transparent"
                    )}
                    disabled={isLocationChangeRestricted}
                    title={isLocationChangeRestricted ? "Location change locked (auto-selected via Geofence)" : "Change Location"}
                  >
                    <MapPin className="h-5 w-5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className={`glass h-12 px-6 rounded-2xl gap-2 font-bold transition-all active:scale-95 ${
                      userLog?.check_in 
                        ? "opacity-50 cursor-not-allowed border-emerald-500/20 text-emerald-500/50" 
                        : "hover:bg-emerald-500/10 hover:text-emerald-500 border-white/20"
                    }`}
                    onClick={handleCheckIn}
                    disabled={isActionLoading || !!userLog?.check_in}
                  >
                    <LogIn className="h-5 w-5" />
                    {userLog?.check_in ? "Checked In" : "Check In"}
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className={`glass h-12 px-6 rounded-2xl gap-2 font-bold transition-all active:scale-95 ${
                      !userLog?.check_in || userLog?.check_out
                        ? "opacity-50 cursor-not-allowed border-orange-500/20 text-orange-500/50"
                        : "hover:bg-orange-500/10 hover:text-orange-500 border-white/20"
                    }`}
                    onClick={() => setShowEodDialog(true)}
                    disabled={isActionLoading || !userLog?.check_in || !!userLog?.check_out}
                  >
                    <LogOut className="h-5 w-5" />
                    {userLog?.check_out ? "Checked Out" : "Check Out"}
                  </Button>

                  {/* EOD Report Dialog */}
                  <Dialog open={showEodDialog} onOpenChange={setShowEodDialog}>
                    <DialogContent className="sm:max-w-md glass-card border-white/20 shadow-2xl backdrop-blur-xl">
                      <DialogHeader className="space-y-3">
                        <div className="h-12 w-12 rounded-2xl bg-orange-500/10 flex items-center justify-center border border-orange-500/20">
                          <LogOut className="h-6 w-6 text-orange-500" />
                        </div>
                        <DialogTitle className="text-2xl font-black tracking-tight">End of Day Report</DialogTitle>
                        <DialogDescription className="text-muted-foreground/70 font-medium">
                          Please summarize your activities and key achievements before checking out.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-5 pt-4">
                        <div className="space-y-2">
                          <Label htmlFor="eod-report" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Mission Debrief</Label>
                          <Textarea
                            id="eod-report"
                            placeholder="What did you accomplish today? Any blockers?"
                            value={eodReport}
                            onChange={(e) => setEodReport(e.target.value)}
                            className="bg-white/5 border-white/10 rounded-xl min-h-[150px] focus:ring-orange-500/20 transition-all resize-none p-4"
                          />
                        </div>
                        <div className="flex gap-3 pt-4">
                          <Button
                            variant="ghost"
                            onClick={() => setShowEodDialog(false)}
                            className="flex-1 h-12 rounded-xl font-bold hover:bg-white/5 border border-white/5"
                          >
                            Cancel
                          </Button>
                          <Button
                            onClick={handleCheckOut}
                            disabled={isActionLoading || !eodReport.trim()}
                            className="flex-[2] h-12 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold shadow-lg shadow-orange-500/20 transition-all"
                          >
                            {isActionLoading ? "Syncing..." : "Confirm Check Out"}
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                  
                  <Dialog open={showMarkDialog} onOpenChange={setShowMarkDialog}>
                    <DialogTrigger asChild>
                      <Button size="lg" className="primary-gradient h-12 px-6 rounded-2xl gap-2 font-bold shadow-xl shadow-primary/30 border-t border-white/20 active:scale-95 transition-all">
                        <Plus className="h-5 w-5" />
                        {userLog ? "Manual Override" : "Manual Log"}
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md glass-card border-white/20 shadow-2xl backdrop-blur-xl">
                      <DialogHeader className="space-y-3">
                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
                          <Fingerprint className="h-6 w-6 text-primary" />
                        </div>
                        <DialogTitle className="text-2xl font-black tracking-tight">Manual Attendance Entry</DialogTitle>
                        <DialogDescription className="text-muted-foreground/70 font-medium">
                          Override automated telemetry for specialized operational requirements.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-5 pt-4">
                        <div className="space-y-2">
                          <Label htmlFor="status" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Current Protocol</Label>
                          <Select value={status} onValueChange={(val) => { if (val) setStatus(val); }}>
                            <SelectTrigger className="h-12 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all">
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent className="glass border-white/10">
                              {ATTENDANCE_STATUSES.map((s) => (
                                <SelectItem key={s.value} value={s.value} className="focus:bg-primary/10 font-medium py-3">
                                  {s.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">In Time</Label>
                            <div className="flex h-12 w-full items-center rounded-xl border border-input bg-background px-3 py-1 text-sm focus-within:ring-2 focus-within:ring-primary/20 dark:border-white/10 dark:bg-white/5 text-foreground">
                              <select
                                value={ciHour}
                                onChange={(e) => setCiHour(e.target.value)}
                                className="bg-transparent border-0 outline-none focus:ring-0 w-12 text-center text-foreground font-medium cursor-pointer appearance-none"
                              >
                                <option value="" className="dark:bg-[#0f172a] dark:text-white text-slate-900 bg-white">--</option>
                                {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map(h => (
                                  <option key={h} value={h} className="dark:bg-[#0f172a] dark:text-white text-slate-900 bg-white">{h}</option>
                                ))}
                              </select>
                              <span className="text-muted-foreground/60 mx-1 font-bold">:</span>
                              <select
                                value={ciMin}
                                onChange={(e) => setCiMin(e.target.value)}
                                className="bg-transparent border-0 outline-none focus:ring-0 w-12 text-center text-foreground font-medium cursor-pointer appearance-none"
                              >
                                <option value="" className="dark:bg-[#0f172a] dark:text-white text-slate-900 bg-white">--</option>
                                {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0")).map(m => (
                                  <option key={m} value={m} className="dark:bg-[#0f172a] dark:text-white text-slate-900 bg-white">{m}</option>
                                ))}
                              </select>
                              <select
                                value={ciAmpm}
                                onChange={(e) => setCiAmpm(e.target.value)}
                                className="bg-transparent border-0 outline-none focus:ring-0 ml-auto text-foreground font-medium cursor-pointer appearance-none text-right"
                              >
                                <option value="AM" className="dark:bg-[#0f172a] dark:text-white text-slate-900 bg-white">AM</option>
                                <option value="PM" className="dark:bg-[#0f172a] dark:text-white text-slate-900 bg-white">PM</option>
                              </select>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Out Time</Label>
                            <div className="flex h-12 w-full items-center rounded-xl border border-input bg-background px-3 py-1 text-sm focus-within:ring-2 focus-within:ring-primary/20 dark:border-white/10 dark:bg-white/5 text-foreground">
                              <select
                                value={coHour}
                                onChange={(e) => setCoHour(e.target.value)}
                                className="bg-transparent border-0 outline-none focus:ring-0 w-12 text-center text-foreground font-medium cursor-pointer appearance-none"
                              >
                                <option value="" className="dark:bg-[#0f172a] dark:text-white text-slate-900 bg-white">--</option>
                                {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map(h => (
                                  <option key={h} value={h} className="dark:bg-[#0f172a] dark:text-white text-slate-900 bg-white">{h}</option>
                                ))}
                              </select>
                              <span className="text-muted-foreground/60 mx-1 font-bold">:</span>
                              <select
                                value={coMin}
                                onChange={(e) => setCoMin(e.target.value)}
                                className="bg-transparent border-0 outline-none focus:ring-0 w-12 text-center text-foreground font-medium cursor-pointer appearance-none"
                              >
                                <option value="" className="dark:bg-[#0f172a] dark:text-white text-slate-900 bg-white">--</option>
                                {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0")).map(m => (
                                  <option key={m} value={m} className="dark:bg-[#0f172a] dark:text-white text-slate-900 bg-white">{m}</option>
                                ))}
                              </select>
                              <select
                                value={coAmpm}
                                onChange={(e) => setCoAmpm(e.target.value)}
                                className="bg-transparent border-0 outline-none focus:ring-0 ml-auto text-foreground font-medium cursor-pointer appearance-none text-right"
                              >
                                <option value="AM" className="dark:bg-[#0f172a] dark:text-white text-slate-900 bg-white">AM</option>
                                <option value="PM" className="dark:bg-[#0f172a] dark:text-white text-slate-900 bg-white">PM</option>
                              </select>
                            </div>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="location" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Deployment Location</Label>
                          <Select value={selectedLocationId} onValueChange={(val) => setSelectedLocationId(val || "")}>
                            <SelectTrigger className="h-12 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all">
                              <SelectValue placeholder="Select location" />
                            </SelectTrigger>
                            <SelectContent className="glass border-white/10">
                              {locations.map((loc) => (
                                <SelectItem key={loc.id} value={loc.id} className="focus:bg-primary/10 font-medium py-3">
                                  {loc.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="notes" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Mission Notes</Label>
                          <Textarea
                            id="notes"
                            placeholder="Reason for manual override or leave details..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="bg-white/5 border-white/10 rounded-xl min-h-[120px] focus:ring-primary/20 transition-all resize-none p-4"
                          />
                          {geo && (
                            <div className="flex items-center gap-2 p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl mt-2">
                              <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                              <p className="text-[10px] font-black font-mono text-emerald-500 uppercase tracking-widest">
                                GPS FIXED: {geo.latitude.toFixed(5)}, {geo.longitude.toFixed(5)}
                              </p>
                            </div>
                          )}
                        </div>
                        <div className="flex gap-3 pt-4">
                          <Button
                            variant="ghost"
                            onClick={() => setShowMarkDialog(false)}
                            className="flex-1 h-12 rounded-xl font-bold hover:bg-white/5 border border-white/5"
                          >
                            Cancel
                          </Button>
                          <Button
                            onClick={onMarkAttendance}
                            disabled={isSubmitting}
                            className="flex-[2] h-12 rounded-xl primary-gradient font-bold shadow-lg shadow-primary/20"
                          >
                            {isSubmitting ? "Processing..." : "Authorize Entry"}
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </PermissionGate>
              
              <Dialog open={showLocationDialog} onOpenChange={setShowLocationDialog}>
                <DialogContent className="sm:max-w-md glass-card border-white/20 shadow-2xl backdrop-blur-xl">
                  <DialogHeader className="space-y-3">
                    <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
                      <MapPin className="h-6 w-6 text-primary" />
                    </div>
                    <DialogTitle className="text-2xl font-black tracking-tight">Select Workspace</DialogTitle>
                    <DialogDescription className="text-muted-foreground/70 font-medium">
                      You are not assigned to a default workspace. Please select the hub you are currently reporting from.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-5 pt-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="location" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Active Hub</Label>
                        {isLocationChangeRestricted && (
                          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-[9px] font-black uppercase tracking-widest rounded-full">
                            Auto-Selected (Locked)
                          </Badge>
                        )}
                      </div>
                      <Select 
                        value={selectedLocationId} 
                        onValueChange={(val) => setSelectedLocationId(val || "")}
                        disabled={isLocationChangeRestricted}
                      >
                        <SelectTrigger className="h-12 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all">
                          <SelectValue placeholder="Select a location" />
                        </SelectTrigger>
                        <SelectContent className="glass border-white/10">
                          {locations.map((loc) => (
                            <SelectItem key={loc.id} value={loc.id} className="focus:bg-primary/10 font-medium py-3">
                              {loc.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex gap-3 pt-4">
                      <Button
                        variant="ghost"
                        onClick={() => setShowLocationDialog(false)}
                        className="flex-1 h-12 rounded-xl font-bold hover:bg-white/5 border border-white/5"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleCheckIn}
                        disabled={isActionLoading}
                        className="flex-[2] h-12 rounded-xl primary-gradient font-bold shadow-lg shadow-primary/20"
                      >
                        {isActionLoading ? "Verifying..." : "Confirm & Check In"}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
          </div>
        </div>

        {/* Intelligence Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100 fill-mode-both">
          {/* Present */}
          <div className="glass-card p-6 card-hover group relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.08] transition-all duration-700 group-hover:scale-125">
              <Users className="h-24 w-24 text-emerald-500" />
            </div>
            <div className="flex items-start justify-between relative z-10">
              <div className="space-y-1">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Deployment Rate</p>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-4xl font-black tracking-tighter text-emerald-500">
                    {isLoading ? "0" : metrics.present}
                  </h3>
                  <Badge className="bg-emerald-500/10 text-emerald-500 border-none text-[10px] font-black">
                    +{metrics.attendanceRate}%
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground/60 font-medium uppercase tracking-tight">Active Personnel Today</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/10 group-hover:bg-emerald-500 group-hover:text-white transition-all duration-500 shadow-inner">
                <Users className="h-6 w-6 text-emerald-500 group-hover:text-white" />
              </div>
            </div>
            <div className="mt-6 h-1 w-full bg-white/5 rounded-full overflow-hidden border border-white/5 p-[1px]">
              <div 
                className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full transition-all duration-1000 ease-out shadow-[0_0_8px_rgba(16,185,129,0.5)]" 
                style={{ width: isLoading ? '0%' : `${metrics.attendanceRate}%` }} 
              />
            </div>
          </div>

          {/* Late */}
          <div className="glass-card p-6 card-hover group relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.08] transition-all duration-700 group-hover:scale-125">
              <Clock className="h-24 w-24 text-orange-500" />
            </div>
            <div className="flex items-start justify-between relative z-10">
              <div className="space-y-1">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Punctuality Drift</p>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-4xl font-black tracking-tighter text-orange-500">
                    {isLoading ? "0" : metrics.late}
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground/60 font-medium uppercase tracking-tight">Delayed Check-ins</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-orange-500/10 flex items-center justify-center border border-orange-500/10 group-hover:bg-orange-500 group-hover:text-white transition-all duration-500 shadow-inner">
                <Clock className="h-6 w-6 text-orange-500 group-hover:text-white" />
              </div>
            </div>
            <div className="mt-6 h-1 w-full bg-white/5 rounded-full overflow-hidden border border-white/5 p-[1px]">
              <div 
                className="h-full bg-gradient-to-r from-orange-600 to-orange-400 rounded-full transition-all duration-1000 ease-out" 
                style={{ width: isLoading ? '0%' : `${(metrics.late / (metrics.total || 1)) * 100}%` }} 
              />
            </div>
          </div>

          {/* Absent */}
          <div className="glass-card p-6 card-hover group relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.08] transition-all duration-700 group-hover:scale-125">
              <Zap className="h-24 w-24 text-amber-500" />
            </div>
            <div className="flex items-start justify-between relative z-10">
              <div className="space-y-1">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Absence Rate</p>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-4xl font-black tracking-tighter text-amber-500">
                    {isLoading ? "0" : metrics.absent}
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground/60 font-medium uppercase tracking-tight">Personnel Off-duty</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-amber-500/10 flex items-center justify-center border border-amber-500/10 group-hover:bg-amber-500 group-hover:text-white transition-all duration-500 shadow-inner">
                <Zap className="h-6 w-6 text-amber-500 group-hover:text-white" />
              </div>
            </div>
            <div className="mt-6 h-1 w-full bg-white/5 rounded-full overflow-hidden border border-white/5 p-[1px]">
              <div 
                className="h-full bg-gradient-to-r from-amber-600 to-amber-400 rounded-full transition-all duration-1000 ease-out" 
                style={{ width: isLoading ? '0%' : `${(metrics.absent / (metrics.total || 1)) * 100}%` }} 
              />
            </div>
          </div>

          {/* On Leave */}
          <div className="glass-card p-6 card-hover group relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.08] transition-all duration-700 group-hover:scale-125">
              <CalendarDays className="h-24 w-24 text-blue-500" />
            </div>
            <div className="flex items-start justify-between relative z-10">
              <div className="space-y-1">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Standby / Leave</p>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-4xl font-black tracking-tighter text-blue-500">
                    {isLoading ? "0" : metrics.onLeave}
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground/60 font-medium uppercase tracking-tight">Authorized Absence</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-blue-500/10 flex items-center justify-center border border-blue-500/10 group-hover:bg-blue-500 group-hover:text-white transition-all duration-500 shadow-inner">
                <CalendarDays className="h-6 w-6 text-blue-500 group-hover:text-white" />
              </div>
            </div>
            <div className="mt-6 h-1 w-full bg-white/5 rounded-full overflow-hidden border border-white/5 p-[1px]">
              <div 
                className="h-full bg-gradient-to-r from-blue-600 to-blue-400 rounded-full transition-all duration-1000 ease-out" 
                style={{ width: isLoading ? '0%' : `${(metrics.onLeave / (metrics.total || 1)) * 100}%` }} 
              />
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300 fill-mode-both">
          <Tabs defaultValue="today" value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/5 p-2 rounded-[2rem] border border-white/10 backdrop-blur-md">
              <TabsList className="bg-transparent h-14 p-1 gap-2">
                {canCheckInAttendance(session?.user?.role) && (
                  <TabsTrigger value="clockin" className="cursor-pointer px-8 rounded-2xl h-full data-[state=active]:primary-gradient data-[state=active]:text-white data-[state=active]:shadow-lg font-black uppercase tracking-widest text-[10px] transition-all">
                    <Fingerprint className="h-4 w-4 mr-2" />
                    Clock In/Out
                  </TabsTrigger>
                )}
                <TabsTrigger value="today" className="cursor-pointer px-8 rounded-2xl h-full data-[state=active]:primary-gradient data-[state=active]:text-white data-[state=active]:shadow-lg font-black uppercase tracking-widest text-[10px] transition-all">
                  <Activity className="h-4 w-4 mr-2" />
                  Live Feed
                </TabsTrigger>
                <TabsTrigger value="history" className="cursor-pointer px-8 rounded-2xl h-full data-[state=active]:primary-gradient data-[state=active]:text-white data-[state=active]:shadow-lg font-black uppercase tracking-widest text-[10px] transition-all">
                  <Clock className="h-4 w-4 mr-2" />
                  Telemetry Log
                </TabsTrigger>
                <TabsTrigger value="summary" className="cursor-pointer px-8 rounded-2xl h-full data-[state=active]:primary-gradient data-[state=active]:text-white data-[state=active]:shadow-lg font-black uppercase tracking-widest text-[10px] transition-all">
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Analytics
                </TabsTrigger>
                <PermissionGate permission="attendance:update">
                  <TabsTrigger value="flagged" className="cursor-pointer px-8 rounded-2xl h-full data-[state=active]:primary-gradient data-[state=active]:text-white data-[state=active]:shadow-lg font-black uppercase tracking-widest text-[10px] transition-all">
                    <ShieldAlert className="h-4 w-4 mr-2" />
                    Flagged Events
                  </TabsTrigger>
                </PermissionGate>
              </TabsList>

              <div className="flex items-center gap-2 px-2">
              </div>
            </div>

            {canCheckInAttendance(session?.user?.role) && (
              <TabsContent value="clockin" className="m-0 space-y-6">
                <div className="grid gap-6 md:grid-cols-12 items-start">
                  {/* Main Action Card */}
                  <Card className="md:col-span-7 glass-card premium-border overflow-hidden group">
                    <CardHeader className="p-8 border-b border-white/5 bg-white/5">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-2xl font-black tracking-tight uppercase">Daily Log</CardTitle>
                          <CardDescription className="text-sm font-medium text-muted-foreground/60">
                            {todayStr}
                          </CardDescription>
                        </div>
                        {userLog?.check_in && !userLog?.check_out && (
                          <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 animate-pulse">
                            <div className="h-2 w-2 rounded-full bg-emerald-500" />
                            <span className="text-[10px] font-black uppercase text-emerald-500">Live on Duty</span>
                          </div>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="p-8 space-y-8">
                      {!userLog?.check_in ? (
                        <div className="space-y-6">
                          {!isNearAnyOffice && (
                            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-500 font-bold flex items-start gap-2.5">
                              <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                              <div>
                                Branch check-ins locked: You are outside the 100m geofence of all active facilities. Remote options only.
                              </div>
                            </div>
                          )}

                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-black uppercase tracking-widest text-muted-foreground/60 block px-1">
                                Identify Your Workspace
                              </label>
                              {isLocationChangeRestricted && (
                                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-[9px] font-black uppercase tracking-widest rounded-full">
                                  Auto-Selected (Locked)
                                </Badge>
                              )}
                            </div>
                            <Select 
                              value={selectedLocationId} 
                              onValueChange={setSelectedLocationId}
                              disabled={isLocationChangeRestricted}
                            >
                              <SelectTrigger className="h-16 rounded-[2rem] border-input/60 bg-secondary/30 dark:border-white/10 dark:bg-white/5 px-6 text-base font-bold focus:ring-primary/20 transition-all text-foreground">
                                <div className="flex items-center gap-3">
                                  <MapPin className="h-5 w-5 text-primary" />
                                  <SelectValue placeholder="Select location" />
                                </div>
                              </SelectTrigger>
                              <SelectContent className="rounded-[2rem] border border-border/50 bg-popover text-popover-foreground backdrop-blur-xl p-2 dark:border-white/10 dark:bg-black/90">
                                {locations.map((loc) => (
                                  <SelectItem 
                                    key={loc.id} 
                                    value={loc.id}
                                    className="rounded-2xl py-3 px-4 focus:bg-primary/10 focus:text-primary font-bold"
                                  >
                                    <div className="flex items-center gap-2">
                                      {loc.name.toLowerCase().includes('home') ? <Home className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
                                      {loc.name}
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          {selectedLocationId && (() => {
                            const loc = locations.find((l) => l.id === selectedLocationId);
                            const isPhysical = loc && loc.lat !== null && loc.lng !== null && loc.lat !== undefined && loc.lng !== undefined;
                            
                            if (!isPhysical) {
                              return (
                                <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 space-y-2">
                                  <div className="flex items-center gap-2 text-blue-500 text-xs font-black uppercase tracking-wider">
                                    <Globe className="h-4 w-4 animate-spin-slow" />
                                    <span>WFH / Remote Active</span>
                                  </div>
                                  <p className="text-xs text-muted-foreground font-medium">
                                    No physical geofencing is enforced for this remote workspace.
                                    {ipData && (
                                      <span className="block mt-1 font-mono text-[10px] text-muted-foreground/70">
                                        Network IP: {ipData.ip} ({ipData.city || "Unknown City"})
                                      </span>
                                    )}
                                  </p>
                                </div>
                              );
                            }

                            return (
                              <div className="space-y-3">
                                {gpsLoading && (
                                  <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-3">
                                    <Loader2 className="h-4 w-4 text-amber-500 animate-spin" />
                                    <div className="text-xs font-bold text-amber-500 uppercase tracking-wide">
                                      Acquiring Secure GPS Lock...
                                    </div>
                                  </div>
                                )}

                                {!gpsLoading && gpsError && (
                                  <div className="p-4 rounded-2xl bg-destructive/10 border border-destructive/20 space-y-2">
                                    <div className="flex items-center gap-2 text-destructive text-xs font-black uppercase tracking-wider">
                                      <AlertTriangle className="h-4 w-4" />
                                      <span>GPS Signal Required</span>
                                    </div>
                                    <p className="text-xs text-muted-foreground font-medium">
                                      {gpsError}
                                    </p>
                                    <Button 
                                      size="sm" 
                                      variant="outline" 
                                      onClick={syncGPS}
                                      className="h-8 rounded-lg border-destructive/20 hover:bg-destructive/10 text-[10px] font-black uppercase flex items-center gap-1.5"
                                    >
                                      <RefreshCw className="h-3 w-3" /> Try Again
                                    </Button>
                                  </div>
                                )}

                                {!gpsLoading && !gpsError && userCoords && (
                                  <div className={cn(
                                    "p-4 rounded-2xl border space-y-2 transition-all duration-300",
                                    isOutsideGeofence 
                                       ? "bg-destructive/10 border-destructive/20" 
                                      : "bg-emerald-500/10 border-emerald-500/20"
                                  )}>
                                    <div className="flex items-center justify-between">
                                      <div className={cn(
                                        "flex items-center gap-2 text-xs font-black uppercase tracking-wider",
                                        isOutsideGeofence ? "text-destructive" : "text-emerald-500"
                                      )}>
                                        {isOutsideGeofence ? (
                                          <AlertTriangle className="h-4 w-4" />
                                        ) : (
                                          <CheckCircle2 className="h-4 w-4" />
                                        )}
                                        <span>
                                          {isOutsideGeofence ? "Geofence Blocked" : "Geofence Verified"}
                                        </span>
                                      </div>
                                      <Button 
                                        size="sm" 
                                        variant="ghost" 
                                        onClick={syncGPS}
                                        className="h-7 w-7 p-0 rounded-full hover:bg-white/5 text-muted-foreground/60"
                                        title="Refresh GPS"
                                      >
                                        <RefreshCw className="h-3.5 w-3.5" />
                                      </Button>
                                    </div>
                                    <p className="text-xs text-muted-foreground font-medium">
                                      {isOutsideGeofence ? (
                                        <>
                                          You are located <span className="font-bold text-foreground">{distanceToOffice ? Math.round(distanceToOffice) : "---"}m</span> away from <span className="font-bold text-foreground">{loc.name}</span>. Maximum allowed radius is 100m.
                                        </>
                                      ) : (
                                        <>
                                          Secure presence confirmed. Distance: <span className="font-bold text-foreground">{distanceToOffice ? Math.round(distanceToOffice) : "---"}m</span> to <span className="font-bold text-foreground">{loc.name}</span> (Within 100m range).
                                        </>
                                      )}
                                    </p>
                                    {ipData && (
                                      <div className="flex items-center gap-1.5 pt-1.5 border-t border-white/5 text-[10px] text-muted-foreground/60 font-mono">
                                        <Globe className="h-3 w-3" />
                                        <span>IP Geolocation: {ipData.ip} ({ipData.city || "Unknown City"})</span>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })()}

                          <Button 
                            onClick={handleCheckIn}
                            disabled={isActionLoading || !selectedLocationId || (() => {
                              const loc = locations.find((l) => l.id === selectedLocationId);
                              const isPhysical = loc && loc.lat !== null && loc.lng !== null && loc.lat !== undefined && loc.lng !== undefined;
                              return isPhysical && isOutsideGeofence;
                            })()}
                            className="w-full h-16 rounded-[2rem] primary-gradient text-lg font-black uppercase tracking-widest shadow-2xl shadow-primary/20 group hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {isActionLoading ? (
                              <Loader2 className="h-6 w-6 animate-spin" />
                            ) : (
                              <>
                                Secure Check-in
                                <Sparkles className="ml-3 h-5 w-5 animate-pulse" />
                              </>
                            )}
                          </Button>
                          
                          <p className="text-[10px] text-center text-muted-foreground/50 font-bold uppercase tracking-tighter">
                            By checking in, you confirm your presence at the selected workspace.
                          </p>
                        </div>
                      ) : userLog?.check_out ? (
                        <div className="py-12 text-center space-y-6">
                          <div className="h-24 w-24 rounded-[2.5rem] bg-emerald-500/10 flex items-center justify-center mx-auto border border-emerald-500/20 shadow-inner">
                            <CalendarCheck className="h-10 w-10 text-emerald-500" />
                          </div>
                          <div className="space-y-2">
                            <h3 className="text-3xl font-black tracking-tighter">Duty Complete</h3>
                            <p className="text-muted-foreground font-medium">You have successfully logged your attendance for today.</p>
                          </div>
                          <div className="p-6 rounded-3xl bg-white/5 border border-white/5 inline-block mx-auto">
                            <p className="text-xs font-black uppercase tracking-widest text-muted-foreground/40 mb-2">Total Duration</p>
                            <p className="text-4xl font-black tracking-tighter text-gradient">
                              {userLog?.check_in && userLog?.check_out ? 
                                `${Math.round((new Date(userLog.check_out).getTime() - new Date(userLog.check_in).getTime()) / 3600000)}h ${Math.round(((new Date(userLog.check_out).getTime() - new Date(userLog.check_in).getTime()) % 3600000) / 60000)}m`
                                : "--"}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-8">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="p-6 rounded-[2rem] bg-white/5 border border-white/5 space-y-2">
                              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 flex items-center gap-1.5">
                                <Clock className="h-3 w-3" /> Entry Time
                              </p>
                              <p className="text-2xl font-black text-foreground">
                                {(() => {
                                  const safeFormat = format;
                                  try {
                                    if (!userLog?.check_in) return "--:--";
                                    return safeFormat(new Date(userLog.check_in), "hh:mm a");
                                  } catch (e) { return "--:--"; }
                                })()}
                              </p>
                            </div>
                            <div className="p-6 rounded-[2rem] bg-white/5 border border-white/5 space-y-2 relative group/loc">
                              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 flex items-center gap-1.5">
                                <MapPin className="h-3 w-3" /> Location
                              </p>
                              {isEditingLocation ? (
                                <div className="space-y-3">
                                  <Select value={selectedLocationId} onValueChange={setSelectedLocationId}>
                                    <SelectTrigger className="h-10 rounded-xl border-input/60 bg-secondary/30 dark:border-white/10 dark:bg-white/5 px-3 text-sm font-bold text-foreground">
                                      <SelectValue placeholder="Change location" />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl border border-border/50 bg-popover text-popover-foreground backdrop-blur-xl dark:border-white/10 dark:bg-black/90">
                                      {locations.map((loc) => (
                                        <SelectItem key={loc.id} value={loc.id} className="rounded-lg py-2 font-bold text-xs">
                                          {loc.name}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <div className="flex gap-2">
                                    <Button 
                                      size="sm" 
                                      onClick={handleCheckIn} 
                                      disabled={isActionLoading}
                                      className="h-8 flex-1 rounded-lg primary-gradient text-[10px] font-black uppercase"
                                    >
                                      {isActionLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : "Save"}
                                    </Button>
                                    <Button 
                                      size="sm" 
                                      variant="ghost" 
                                      onClick={() => setIsEditingLocation(false)}
                                      className="h-8 flex-1 rounded-lg border border-white/10 text-[10px] font-black uppercase"
                                    >
                                      Cancel
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center justify-between">
                                  <p className="text-lg font-black line-clamp-1 text-foreground">
                                    {locations.find(l => l.id === userLog.location_id)?.name || "Assigned Hub"}
                                  </p>
                                  {isLocationChangeRestricted ? (
                                    <div className="h-8 w-8 flex items-center justify-center text-emerald-500 bg-emerald-500/10 rounded-lg border border-emerald-500/20" title="Location locked (Verified office proximity)">
                                      <Shield className="h-4 w-4" />
                                    </div>
                                  ) : (
                                    <Button 
                                      variant="ghost" 
                                      size="icon" 
                                      onClick={() => setIsEditingLocation(true)}
                                      className="h-8 w-8 rounded-lg hover:bg-white/10 opacity-0 group-hover/loc:opacity-100 transition-opacity"
                                    >
                                      <Sparkles className="h-3 w-3 text-primary" />
                                    </Button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="p-6 rounded-[2rem] bg-amber-500/5 border border-amber-500/10 flex items-center gap-4">
                            <div className="h-12 w-12 rounded-2xl bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                              <Clock className="h-6 w-6 text-amber-500" />
                            </div>
                            <div>
                              <p className="text-xs font-black uppercase text-amber-500">Session Active</p>
                              <p className="text-sm font-medium text-muted-foreground">Ready to conclude your operational session?</p>
                            </div>
                          </div>

                          <Button 
                            onClick={() => setShowEodDialog(true)}
                            disabled={isActionLoading}
                            variant="outline"
                            className="w-full h-16 rounded-[2rem] border-rose-500/20 hover:bg-rose-500 hover:text-white hover:border-0 text-rose-500 text-lg font-black uppercase tracking-widest transition-all group"
                          >
                            {isActionLoading ? (
                              <Loader2 className="h-6 w-6 animate-spin" />
                            ) : (
                              <>
                                 Conclude Session
                                <LogOut className="ml-3 h-5 w-5 transition-transform group-hover:translate-x-1" />
                              </>
                            )}
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Info Column */}
                  <div className="md:col-span-5 space-y-6">
                    <Card className="glass-card premium-border bg-gradient-to-br from-primary/5 to-transparent">
                      <CardHeader>
                        <CardTitle className="text-lg font-black uppercase tracking-wider flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-primary" /> Guidelines
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex gap-4 p-4 rounded-2xl bg-white/5 border border-white/5">
                          <div className="h-8 w-8 rounded-xl bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                            <Clock className="h-4 w-4 text-blue-500" />
                          </div>
                          <div>
                            <p className="text-xs font-bold uppercase">Punctuality</p>
                            <p className="text-[10px] text-muted-foreground font-medium">Check-ins after 09:45 AM are flagged as late for governance review.</p>
                          </div>
                        </div>
                        <div className="flex gap-4 p-4 rounded-2xl bg-white/5 border border-white/5">
                          <div className="h-8 w-8 rounded-xl bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                            <MapPin className="h-4 w-4 text-emerald-500" />
                          </div>
                          <div>
                            <p className="text-xs font-bold uppercase">Geolocation</p>
                            <p className="text-[10px] text-muted-foreground font-medium">Your check-in coordinates are logged to verify workspace presence.</p>
                          </div>
                        </div>
                        <div className="flex gap-4 p-4 rounded-2xl bg-white/5 border border-white/5">
                          <div className="h-8 w-8 rounded-xl bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                            <Home className="h-4 w-4 text-amber-500" />
                          </div>
                          <div>
                            <p className="text-xs font-bold uppercase">Remote Work</p>
                            <p className="text-[10px] text-muted-foreground font-medium">Select 'Work From Home' only if pre-approved by your reporting manager.</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </TabsContent>
            )}

            <TabsContent value="today" className="m-0 space-y-6">
              <Card className="glass-card premium-border overflow-hidden">
                <CardHeader className="p-8 border-b border-white/5 bg-white/5">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                         <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                         <CardTitle className="text-xl font-black uppercase tracking-tight">Active Workforce Feed</CardTitle>
                      </div>
                      <CardDescription className="text-sm font-medium text-muted-foreground/60">
                        Real-time synchronization with biometric and GPS telemetry units.
                      </CardDescription>
                    </div>
                    <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 py-1.5 rounded-full font-black text-[10px] uppercase tracking-[0.2em]">
                      {attendance.length} Signals Captured
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {attendance.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 p-8 gap-4">
                      {attendance.map((log, index) => (
                        <div
                          key={log.id}
                          className="group flex flex-col p-5 bg-white/[0.02] border border-white/5 rounded-3xl hover:bg-white/[0.08] hover:border-primary/30 transition-all duration-500 card-hover animate-in fade-in zoom-in-95"
                          style={{ animationDelay: `${index * 50}ms` }}
                        >
                          <div className="flex items-center justify-between mb-4">
                            <div className="relative">
                              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center text-primary font-black text-lg shadow-inner group-hover:scale-110 transition-transform duration-500">
                                {log.users?.full_name?.[0]}
                              </div>
                              <div className={cn(
                                "absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-background shadow-lg",
                                log.status === "present" ? "bg-emerald-500" : 
                                log.status === "absent" ? "bg-red-500" : "bg-amber-500"
                              )} />
                            </div>
                            <div className="flex flex-col items-end">
                               <Badge
                                variant="outline"
                                className={cn(
                                  "capitalize font-black rounded-lg px-2 py-0.5 text-[9px] tracking-widest border transition-all duration-500",
                                  log.status === "present"
                                    ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                                    : log.status === "absent"
                                    ? "bg-red-500/10 text-red-500 border-red-500/20"
                                    : "bg-amber-500/10 text-amber-500 border-amber-500/20"
                                )}
                              >
                                {log.status.replace("_", " ")}
                              </Badge>
                              <span className="text-[10px] font-bold text-muted-foreground mt-1 uppercase tracking-tighter">
                                {(() => {
                                   if (!log.check_in) return "NO ENTRY";
                                   try {
                                     const d = new Date(log.check_in);
                                     return isNaN(d.getTime()) ? "INVALID" : format(d, "hh:mm a");
                                   } catch (e) { return "ERROR"; }
                                 })()}
                              </span>
                            </div>
                          </div>
                          
                          <div className="space-y-1">
                            <p className="text-sm font-black group-hover:text-primary transition-colors tracking-tight line-clamp-1">
                              {log.users?.full_name}
                            </p>
                            <p className="text-[10px] text-muted-foreground flex items-center gap-1.5 uppercase font-bold tracking-widest">
                              <MapPin className="h-3 w-3 text-primary/60" />
                              {log.locations?.name || "Unassigned"}
                            </p>
                          </div>

                          <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
                             <div className="flex items-center gap-1.5">
                               <div className="h-1.5 w-1.5 rounded-full bg-primary/40 group-hover:bg-primary transition-colors" />
                               <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Operational Status</span>
                             </div>
                             <AttendanceActions 
                               row={log} 
                               onUpdate={() => {
                                 loadAttendance();
                                 loadHistory();
                               }} 
                             />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-20">
                      <EmptyState
                        icon={CalendarCheck}
                        title="Signal Interrupted"
                        description={
                          isLoading
                            ? "Connecting to satellite telemetry..."
                            : "No active personnel signals detected for the current operational window."
                        }
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="history" className="m-0 space-y-6">
              <Card className="glass-card premium-border overflow-hidden">
                <CardHeader className="p-8 border-b border-white/5 bg-white/5">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-1.5">
                      <CardTitle className="text-xl font-black uppercase tracking-tight">Telemetry Archives</CardTitle>
                      <CardDescription className="text-sm font-medium text-muted-foreground/60">
                        Search and filter through historic operational records.
                      </CardDescription>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 flex-1 lg:max-w-4xl">
                      <div className="relative group">
                        <Input
                          type="date"
                          value={historyFilters.startDate}
                          onChange={(e) => setHistoryFilters((prev) => ({ ...prev, startDate: e.target.value }))}
                          className="h-10 bg-white/5 border-white/10 rounded-xl pl-9 text-xs font-bold uppercase"
                        />
                        <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/60 group-focus-within:text-primary transition-colors" />
                      </div>
                      <div className="relative group">
                        <Input
                          type="date"
                          value={historyFilters.endDate}
                          onChange={(e) => setHistoryFilters((prev) => ({ ...prev, endDate: e.target.value }))}
                          className="h-10 bg-white/5 border-white/10 rounded-xl pl-9 text-xs font-bold uppercase"
                        />
                        <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/60 group-focus-within:text-primary transition-colors" />
                      </div>
                      <div className="relative group">
                        <Select
                          value={historyFilters.role}
                          onValueChange={(value) => setHistoryFilters((prev) => ({ ...prev, role: value || "all" }))}
                        >
                          <SelectTrigger className="h-10 bg-white/5 border-white/10 rounded-xl pl-9 text-xs font-bold uppercase">
                            <SelectValue placeholder="All Roles" />
                          </SelectTrigger>
                          <SelectContent className="glass border-white/10">
                            <SelectItem value="all" className="text-xs font-bold uppercase">All Roles</SelectItem>
                            <SelectItem value="employee" className="text-xs font-bold uppercase">Employee</SelectItem>
                            <SelectItem value="community_manager" className="text-xs font-bold uppercase">CM</SelectItem>
                            <SelectItem value="manager" className="text-xs font-bold uppercase">Manager</SelectItem>
                            <SelectItem value="hr" className="text-xs font-bold uppercase">HR</SelectItem>
                          </SelectContent>
                        </Select>
                        <Shield className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/60 group-focus-within:text-primary transition-colors z-10" />
                      </div>
                      <div className="relative group">
                        <Input
                          placeholder="Employee"
                          value={historyFilters.employee}
                          onChange={(e) => setHistoryFilters((prev) => ({ ...prev, employee: e.target.value }))}
                          className="h-10 bg-white/5 border-white/10 rounded-xl pl-9 text-xs font-bold uppercase placeholder:text-muted-foreground/40"
                        />
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/60 group-focus-within:text-primary transition-colors" />
                      </div>
                      <div className="relative group">
                        <Input
                          placeholder="Hub"
                          value={historyFilters.location}
                          onChange={(e) => setHistoryFilters((prev) => ({ ...prev, location: e.target.value }))}
                          className="h-10 bg-white/5 border-white/10 rounded-xl pl-9 text-xs font-bold uppercase placeholder:text-muted-foreground/40"
                        />
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/60 group-focus-within:text-primary transition-colors" />
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <DataTable
                    columns={getColumns(() => {
                      loadAttendance();
                      loadHistory();
                    })}
                    data={history}
                    isLoading={isHistoryLoading}
                    searchKey="users_full_name"
                    searchPlaceholder="Search protocol logs by identity..."
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="summary" className="m-0 space-y-6">
               {isSummaryLoading ? (
                <div className="glass-card p-12 flex flex-col items-center justify-center min-h-[500px]">
                  <div className="h-16 w-16 relative">
                    <div className="absolute inset-0 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
                    <div className="absolute inset-2 rounded-full border-2 border-primary/10 border-b-primary animate-spin-slow" />
                    <BarChart3 className="absolute inset-0 m-auto h-6 w-6 text-primary animate-pulse" />
                  </div>
                  <p className="text-xl font-black text-gradient mt-6 animate-pulse uppercase tracking-[0.2em]">Synthesizing Intelligence</p>
                  <p className="text-sm text-muted-foreground mt-2 font-medium">Processing monthly telemetry packets...</p>
                </div>
              ) : summary ? (
                <div className="flex flex-col gap-6">
                   <div className="flex items-center justify-between glass-card p-4 rounded-[2rem] border border-white/5">
                      <div className="flex items-center gap-4 px-4">
                         <div className="h-10 w-10 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
                            <CalendarDays className="h-5 w-5 text-primary" />
                         </div>
                         <div>
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Temporal Focus</p>
                             <p className="text-sm font-black uppercase tracking-tight">
                               {(() => {
                                 const safeFormat = format; // Explicit reference
                                 try {
                                   if (!summaryMonth) return "Select Month";
                                   return safeFormat(new Date(summaryMonth + "-01"), "MMMM yyyy");
                                 } catch (e) { return summaryMonth; }
                               })()}
                             </p>
                         </div>
                      </div>
                      <div className="flex items-center gap-3">
                         <Select value={summaryMonth} onValueChange={(val) => { if (val) setSummaryMonth(val); }}>
                            <SelectTrigger className="w-[180px] h-12 rounded-2xl border-input/60 bg-secondary/30 dark:border-white/10 dark:bg-white/5 font-bold text-xs uppercase tracking-widest">
                               <SelectValue placeholder="Select Month" />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl border border-border/50 bg-popover text-popover-foreground dark:bg-zinc-900 dark:border-white/10">
                               {[...Array(12)].map((_, i) => {
                                 try {
                                   const d = new Date();
                                   d.setMonth(d.getMonth() - i);
                                   const val = format(d, "yyyy-MM");
                                   return (
                                     <SelectItem key={val} value={val} className="text-xs font-bold uppercase tracking-widest">
                                       {format(d, "MMMM yyyy")}
                                     </SelectItem>
                                   );
                                 } catch (e) {
                                   return null;
                                 }
                               })}
                            </SelectContent>
                         </Select>
                         <Button 
                           variant="outline" 
                           size="icon" 
                           className="h-12 w-12 rounded-2xl bg-white/5 border-white/10 hover:bg-white/10 hover:border-primary/50 transition-all"
                           onClick={loadSummary}
                         >
                            <Zap className={cn("h-4 w-4", isSummaryLoading && "animate-spin")} />
                         </Button>
                      </div>
                   </div>

                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                    {/* Distribution Panel */}
                    <Card className="glass-card lg:col-span-3 premium-border p-8 space-y-8">
                    <div>
                      <h3 className="text-2xl font-black tracking-tight mb-2">Protocol Distribution</h3>
                      <p className="text-sm text-muted-foreground font-medium uppercase tracking-widest">Monthly engagement breakdown by status code</p>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                       {[
                         { label: 'Present', val: summary.stats.present, color: 'emerald', icon: Users },
                         { label: 'Absent', val: summary.stats.absent, color: 'red', icon: UserMinus },
                         { label: 'Half Day', val: summary.stats.half_day, color: 'amber', icon: Zap },
                         { label: 'Leaves', val: summary.stats.leave, color: 'blue', icon: CalendarDays },
                       ].map((item) => (
                         <div key={item.label} className={cn("p-4 rounded-3xl border transition-all duration-500", `bg-${item.color}-500/5 border-${item.color}-500/10 hover:border-${item.color}-500/30 group`)}>
                            <div className="flex items-center justify-between mb-3">
                               <item.icon className={cn("h-5 w-5", `text-${item.color}-500`)} />
                               <span className={cn("text-xs font-black uppercase tracking-widest", `text-${item.color}-500/60`)}>{item.label}</span>
                            </div>
                            <div className={cn("text-3xl font-black tracking-tighter", `text-${item.color}-500`)}>{item.val}</div>
                            <p className="text-[10px] font-bold text-muted-foreground mt-1 uppercase tracking-tighter">Occurrences</p>
                         </div>
                       ))}
                    </div>

                    <div className="space-y-6 pt-4">
                      {Object.entries(summary.stats).map(([key, value]: [string, any]) => {
                        const total = Object.values(summary.stats).reduce((a: any, b: any) => a + b, 0) as number;
                        const percentage = total > 0 ? (value / total) * 100 : 0;
                        const colorClass = key === 'present' ? 'bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.4)]' : 
                                      key === 'absent' ? 'bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.4)]' : 
                                      key === 'half_day' ? 'bg-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.4)]' : 
                                      key === 'late' ? 'bg-orange-500 shadow-[0_0_12px_rgba(249,115,22,0.4)]' :
                                      'bg-blue-500 shadow-[0_0_12px_rgba(59,130,246,0.4)]';
                        
                        const textClass = key === 'present' ? 'text-emerald-500' : 
                                        key === 'absent' ? 'text-red-500' : 
                                        key === 'half_day' ? 'text-amber-500' : 
                                        key === 'late' ? 'text-orange-500' : 'text-blue-500';

                        return (
                          <div key={key} className="space-y-3 group">
                            <div className="flex items-center justify-between px-1">
                              <div className="flex items-center gap-2">
                                <div className={cn("h-2.5 w-2.5 rounded-full group-hover:scale-125 transition-transform duration-500", colorClass.split(' ')[0])} />
                                <span className="text-sm font-black capitalize tracking-tight uppercase">{key.replace('_', ' ')}</span>
                              </div>
                              <span className={cn("text-sm font-black font-mono", textClass)}>
                                {value} <span className="text-muted-foreground font-medium ml-1 text-xs">({percentage.toFixed(1)}%)</span>
                              </span>
                            </div>
                            <div className="h-4 w-full bg-white/5 rounded-2xl overflow-hidden p-[2px] border border-white/5">
                              <div 
                                className={cn(`h-full rounded-2xl transition-all duration-1000 ease-out`, colorClass)} 
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>

                  {/* Efficiency Panel */}
                  <Card className="glass-card lg:col-span-2 premium-border p-8 flex flex-col items-center justify-between text-center relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
                    
                    <div className="space-y-2 relative z-10">
                      <h3 className="text-2xl font-black tracking-tight">Shift Efficiency</h3>
                      <p className="text-sm text-muted-foreground font-medium uppercase tracking-[0.2em]">Deployment Health Score</p>
                    </div>

                    <div className="py-10 relative">
                       {(() => {
                        const rate = summary.metrics.efficiency;
                        return (
                          <div className="relative h-64 w-64 group">
                            {/* SVG Gauge */}
                            <svg className="h-full w-full rotate-[-90deg] drop-shadow-[0_0_20px_rgba(16,185,129,0.2)]" viewBox="0 0 36 36">
                              <circle
                                className="stroke-white/[0.03] fill-none"
                                cx="18"
                                cy="18"
                                r="15.9155"
                                strokeWidth="3"
                              />
                              <circle
                                className={cn(
                                  "fill-none transition-all duration-[2000ms] ease-in-out group-hover:stroke-primary",
                                  rate > 80 ? "stroke-emerald-500" : rate > 50 ? "stroke-amber-500" : "stroke-red-500"
                                )}
                                cx="18"
                                cy="18"
                                r="15.9155"
                                strokeWidth="3"
                                strokeDasharray={`${rate}, 100`}
                                strokeLinecap="round"
                              />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center animate-in zoom-in duration-1000 delay-500">
                               <span className="text-6xl font-black text-gradient group-hover:scale-110 transition-transform duration-700">
                                 {(rate || 0).toFixed(0)}%
                               </span>
                              <span className="text-[10px] text-muted-foreground uppercase font-black tracking-[0.3em] mt-2">Operational</span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    <div className="w-full space-y-4 relative z-10">
                       <div className="grid grid-cols-2 gap-4">
                          <div className="p-4 rounded-3xl bg-white/[0.03] border border-white/5 space-y-1 text-left">
                             <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Punctuality</p>
                             <p className="text-2xl font-black text-primary">{(summary.metrics.punctuality || 0).toFixed(1)}%</p>
                          </div>
                          <div className="p-4 rounded-3xl bg-white/[0.03] border border-white/5 space-y-1 text-left">
                             <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Workforce Health</p>
                             <p className={cn("text-2xl font-black", (summary.metrics.health || 0) > 70 ? "text-emerald-500" : "text-amber-500")}>
                               {(summary.metrics.health || 0).toFixed(1)}%
                             </p>
                          </div>
                       </div>
                       <Button 
                         className="w-full h-14 rounded-2xl primary-gradient font-black uppercase tracking-widest text-xs shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all"
                         onClick={async () => {
                           try {
                             toast.loading("Compiling operational metrics...");
                             const result = await generateAttendanceComplianceReport();
                             if (result.success) {
                               toast.dismiss();
                               toast.success("Operational compliance report generated and archived.");
                             }
                           } catch (error: any) {
                             toast.dismiss();
                             toast.error(error.message || "Failed to generate report");
                           }
                         }}
                       >
                         Generate Compliance Report
                       </Button>
                    </div>

                    {/* Decorative Elements */}
                    <div className="absolute -bottom-20 -left-20 h-64 w-64 bg-primary/5 rounded-full blur-3xl" />
                    <div className="absolute -top-20 -right-20 h-64 w-64 bg-emerald-500/5 rounded-full blur-3xl" />
                  </Card>

                  {/* Hub Performance Panel */}
                  <Card className="glass-card lg:col-span-5 premium-border p-8 space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-2xl font-black tracking-tight">Hub Performance Analytics</h3>
                        <p className="text-sm text-muted-foreground font-medium uppercase tracking-widest">Cross-location operational efficiency comparison</p>
                      </div>
                      <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 py-1.5 rounded-full font-black text-[10px] uppercase tracking-[0.2em]">
                        {summary.locations.length} Units Online
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {summary.locations.map((loc: any) => (
                        <div key={loc.id} className="p-6 bg-white/[0.02] border border-white/5 rounded-[2rem] space-y-4 hover:bg-white/[0.05] transition-all group">
                           <div className="flex items-center justify-between">
                              <p className="text-lg font-black group-hover:text-primary transition-colors">{loc.name}</p>
                              <div className={cn(
                                "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                                loc.efficiency > 85 ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"
                              )}>
                                {loc.efficiency.toFixed(1)}% Efficiency
                              </div>
                           </div>
                           
                           <div className="space-y-2">
                              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-tighter text-muted-foreground">
                                 <span>Deployment Health</span>
                                 <span>{loc.present + loc.late} Signals</span>
                              </div>
                              <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden p-[1px]">
                                <div 
                                  className={cn(
                                    "h-full rounded-full transition-all duration-1000 shadow-[0_0_8px_rgba(var(--primary),0.4)]",
                                    loc.efficiency > 85 ? "bg-emerald-500" : "bg-amber-500"
                                  )}
                                  style={{ width: `${loc.efficiency}%` }} 
                                />
                              </div>
                           </div>

                           <div className="flex items-center gap-4 pt-2">
                              <div className="flex-1 space-y-1">
                                <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Present</p>
                                <p className="text-xl font-black text-emerald-500">{loc.present}</p>
                              </div>
                              <div className="flex-1 space-y-1 border-l border-white/5 pl-4">
                                <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Late</p>
                                <p className="text-xl font-black text-orange-500">{loc.late}</p>
                              </div>
                           </div>
                        </div>
                      ))}
                      {summary.locations.length === 0 && (
                        <div className="col-span-full py-10 flex flex-col items-center justify-center bg-white/[0.02] border border-dashed border-white/10 rounded-[2rem]">
                          <MapPin className="h-8 w-8 text-muted-foreground/20 mb-3" />
                          <p className="text-sm font-black text-muted-foreground/40 uppercase tracking-widest">No Location Data Captured</p>
                        </div>
                      )}
                    </div>
                  </Card>
                </div>
              </div>
              ) : (
                <div className="py-20">
                  <EmptyState
                    icon={BarChart3}
                    title="Analytics Offline"
                    description="Insufficient telemetry data to generate an intelligence report for this period."
                  />
                </div>
              )}
            </TabsContent>

            <TabsContent value="flagged" className="m-0 space-y-6">
              <PermissionGate permission="attendance:update">
                <FlaggedAttendance onResolve={loadAttendance} />
              </PermissionGate>
            </TabsContent>
          </Tabs>
        </div>

        {/* Security Protocol Footer */}
        <div className="mt-12 pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
              <Shield className="h-5 w-5 text-muted-foreground/40" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 leading-tight">Security Protocol Workved-A</p>
              <p className="text-[9px] font-medium text-muted-foreground/40 uppercase tracking-widest">Authorized Access Only • System Synchronized</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex flex-col items-end">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Node Status</p>
              <div className="flex items-center gap-1.5 mt-1">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Encrypted Connection</span>
              </div>
            </div>
            <div className="h-8 w-[1px] bg-white/5" />
            <div className="flex flex-col items-end text-right">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Registry Hash</p>
              <p className="text-[10px] font-mono font-bold text-muted-foreground/40 mt-1 uppercase tracking-tighter">0xWORKVED_CHRONOS_v2.0.4</p>
            </div>
          </div>
        </div>

      </div>
    </PermissionGate>
  );
}
