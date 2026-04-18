import { useState, useEffect, useMemo, useRef } from "react";
import { BarChart, Bar, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "recharts";
import { Truck, AlertTriangle, Fuel, Wrench, MapPin, Clock, Shield, ChevronRight, ChevronLeft, Bell, Search, CheckCircle, AlertCircle, Navigation, Zap, Gauge, User, Package, Activity, BarChart3, Menu, Star, ArrowUpRight, ArrowDownRight, FileCheck, Thermometer, Timer, Target, DollarSign, Route as RouteIcon, X, Calendar, Radio, Satellite, Play, Pause, RotateCw, Map as MapIcon, List, Plus, Phone, Maximize2 } from "lucide-react";

// ═══════════════════════════════════════════
// OMANI REGULATORY CONSTANTS
// ═══════════════════════════════════════════
const OMAN_REGS = {
  speedLimits:{urban:60,rural:90,motorway:100,truckLimiter:80},
  maxDrivingHours:10,maxDutyHours:14,maxBreakInterval:4.5,
  maxGVW:52,minDriverAge:21,
};

// ═══════════════════════════════════════════
// OMAN GEOGRAPHY (for map)
// ═══════════════════════════════════════════
// Using a simplified lat/lng → SVG coordinate projection for Oman
// Oman bounds: lat 16.5–26.5, lng 51.5–60
const OMAN_BOUNDS = { minLat:16.0, maxLat:26.5, minLng:51.5, maxLng:60.0 };
const MAP_W = 800, MAP_H = 600;
const projectLatLng = (lat, lng) => {
  const x = ((lng - OMAN_BOUNDS.minLng) / (OMAN_BOUNDS.maxLng - OMAN_BOUNDS.minLng)) * MAP_W;
  const y = MAP_H - ((lat - OMAN_BOUNDS.minLat) / (OMAN_BOUNDS.maxLat - OMAN_BOUNDS.minLat)) * MAP_H;
  return { x, y };
};

const HUBS = [
  { name:"Muscat Hub", lat:23.61, lng:58.59, type:"Capital Logistics" },
  { name:"Sohar Port", lat:24.47, lng:56.63, type:"General Cargo & LNG" },
  { name:"Duqm SEZ", lat:19.67, lng:57.70, type:"Refinery & SEZ" },
  { name:"Salalah Port", lat:17.02, lng:54.08, type:"Transshipment Hub" },
  { name:"Al Jifnain", lat:23.42, lng:58.23, type:"Inland Distribution" },
  { name:"Ras Markaz", lat:19.95, lng:57.62, type:"Crude Oil Terminal" },
];

// ═══════════════════════════════════════════
// FLEET DATA (with origin/destination coordinates and route waypoints)
// ═══════════════════════════════════════════
const FLEET = [
  { id:"OMN-4201", driver:"Khalid Al-Rashdi", phone:"+968 9412 0001", type:"Heavy Hauler", status:"en-route", fuel:72, speed:88, lat:23.58, lng:58.38, origin:"Muscat Hub", dest:"Sohar Port", eta:"14:35", progress:45, cargo:"Petrochemicals", cargoClass:"3", weight:38.2, gvw:49.8, temp:24, safety:94, eld:"driving", hosUsed:6.2, hosDuty:8.4, lastBreak:2.1, mileage:142850, nextService:3200, inspDue:"2026-01-15", health:88, limiterOk:true, insurance:"2025-12-31", license:"2027-06-15", gpsActive:true, seatbelt:true, dvir:"pass", idleHours:1.2, deadheadKm:45, totalTripKm:380, fuelRate:4.8, co2:86.3, brakes:92, coolant:88, oil:78 },
  { id:"OMN-4207", driver:"Ahmed Al-Balushi", phone:"+968 9412 0007", type:"Tanker", status:"en-route", fuel:54, speed:72, lat:21.45, lng:57.12, origin:"Sohar Port", dest:"Duqm SEZ", eta:"16:20", progress:62, cargo:"LNG", cargoClass:"2", weight:42.1, gvw:51.3, temp:-162, safety:91, eld:"driving", hosUsed:4.8, hosDuty:6.2, lastBreak:1.3, mileage:98320, nextService:1800, inspDue:"2025-11-20", health:92, limiterOk:true, insurance:"2025-09-30", license:"2028-02-10", gpsActive:true, seatbelt:true, dvir:"pass", idleHours:0.8, deadheadKm:22, totalTripKm:510, fuelRate:3.9, co2:112.4, brakes:89, coolant:95, oil:82 },
  { id:"OMN-4215", driver:"Saif Al-Habsi", phone:"+968 9412 0015", type:"Container", status:"loading", fuel:89, speed:0, lat:24.47, lng:56.63, origin:"Sohar Port", dest:"Muscat Hub", eta:"17:10", progress:0, cargo:"Mixed Freight", cargoClass:"9", weight:28.5, gvw:38.1, temp:22, safety:97, eld:"on-duty", hosUsed:2.1, hosDuty:3.5, lastBreak:0, mileage:67100, nextService:5400, inspDue:"2026-03-05", health:95, limiterOk:true, insurance:"2026-03-15", license:"2026-08-20", gpsActive:true, seatbelt:true, dvir:"pass", idleHours:0.4, deadheadKm:0, totalTripKm:220, fuelRate:5.1, co2:38.2, brakes:96, coolant:92, oil:90 },
  { id:"OMN-4223", driver:"Nasser Al-Siyabi", phone:"+968 9412 0023", type:"Reefer", status:"en-route", fuel:41, speed:65, lat:17.80, lng:54.50, origin:"Duqm SEZ", dest:"Salalah Port", eta:"11:45", progress:78, cargo:"Perishables", cargoClass:null, weight:18.9, gvw:32.4, temp:2, safety:86, eld:"driving", hosUsed:7.5, hosDuty:10.8, lastBreak:3.8, mileage:201300, nextService:800, inspDue:"2025-08-12", health:71, limiterOk:true, insurance:"2025-07-20", license:"2025-11-30", gpsActive:true, seatbelt:true, dvir:"defect", idleHours:2.8, deadheadKm:68, totalTripKm:445, fuelRate:4.1, co2:95.6, brakes:65, coolant:72, oil:58 },
  { id:"OMN-4231", driver:"Hamad Al-Wahaibi", phone:"+968 9412 0031", type:"Flatbed", status:"idle", fuel:95, speed:0, lat:23.61, lng:58.59, origin:"—", dest:"—", eta:"—", progress:0, cargo:"—", cargoClass:null, weight:0, gvw:14.2, temp:36, safety:92, eld:"off-duty", hosUsed:0, hosDuty:0, lastBreak:0, mileage:55200, nextService:7800, inspDue:"2026-02-28", health:98, limiterOk:true, insurance:"2026-01-10", license:"2029-04-05", gpsActive:true, seatbelt:true, dvir:"pass", idleHours:6.2, deadheadKm:0, totalTripKm:0, fuelRate:5.4, co2:0, brakes:98, coolant:97, oil:95 },
  { id:"OMN-4238", driver:"Yousuf Al-Harthi", phone:"+968 9412 0038", type:"Heavy Hauler", status:"en-route", fuel:33, speed:91, lat:22.89, lng:57.85, origin:"Duqm SEZ", dest:"Al Jifnain", eta:"13:10", progress:52, cargo:"Steel Coils", cargoClass:null, weight:44.0, gvw:55.2, temp:28, safety:79, eld:"driving", hosUsed:9.2, hosDuty:12.8, lastBreak:5.1, mileage:312400, nextService:450, inspDue:"2025-06-20", health:64, limiterOk:false, insurance:"2025-06-30", license:"2026-12-15", gpsActive:true, seatbelt:false, dvir:"defect", idleHours:3.4, deadheadKm:112, totalTripKm:340, fuelRate:3.2, co2:128.7, brakes:52, coolant:61, oil:44 },
  { id:"OMN-4244", driver:"Ibrahim Al-Kindi", phone:"+968 9412 0044", type:"Tanker", status:"maintenance", fuel:100, speed:0, lat:24.47, lng:56.63, origin:"—", dest:"—", eta:"—", progress:0, cargo:"—", cargoClass:null, weight:0, gvw:18.5, temp:30, safety:90, eld:"off-duty", hosUsed:0, hosDuty:0, lastBreak:0, mileage:178900, nextService:0, inspDue:"2025-10-15", health:45, limiterOk:true, insurance:"2025-10-05", license:"2027-03-22", gpsActive:false, seatbelt:true, dvir:"fail", idleHours:0, deadheadKm:0, totalTripKm:0, fuelRate:4.0, co2:0, brakes:38, coolant:42, oil:30 },
  { id:"OMN-4252", driver:"Rashid Al-Busaidi", phone:"+968 9412 0052", type:"Container", status:"en-route", fuel:68, speed:78, lat:20.80, lng:57.70, origin:"Muscat Hub", dest:"Ras Markaz", eta:"15:50", progress:68, cargo:"Equipment", cargoClass:"9", weight:32.7, gvw:42.8, temp:26, safety:93, eld:"driving", hosUsed:5.6, hosDuty:7.4, lastBreak:1.8, mileage:89700, nextService:4200, inspDue:"2026-01-10", health:91, limiterOk:true, insurance:"2025-12-20", license:"2028-07-30", gpsActive:true, seatbelt:true, dvir:"pass", idleHours:1.0, deadheadKm:35, totalTripKm:420, fuelRate:4.5, co2:82.1, brakes:88, coolant:90, oil:85 },
];

// ═══════════ SCHEDULE DATA ═══════════
const SCHEDULE = [
  { id:"SCH-0041", vehicle:"OMN-4231", driver:"Hamad Al-Wahaibi", date:"2025-04-17", time:"16:00", origin:"Muscat Hub", dest:"Sohar Port", cargo:"Electronics", weight:22.4, priority:"high", status:"pending-assignment", distance:240, etaHours:3.5 },
  { id:"SCH-0042", vehicle:null, driver:null, date:"2025-04-18", time:"06:00", origin:"Duqm SEZ", dest:"Salalah Port", cargo:"H₂ Fuel Cells", weight:16.8, priority:"critical", status:"ready-to-dispatch", distance:380, etaHours:5.2 },
  { id:"SCH-0043", vehicle:null, driver:null, date:"2025-04-18", time:"08:30", origin:"Sohar Port", dest:"Al Jifnain", cargo:"Chemicals (IMDG Class 8)", weight:38.0, priority:"high", status:"pending-assignment", distance:180, etaHours:2.8 },
  { id:"SCH-0044", vehicle:"OMN-4231", driver:"Hamad Al-Wahaibi", date:"2025-04-18", time:"13:00", origin:"Ras Markaz", dest:"Muscat Hub", cargo:"Crude Samples", weight:4.2, priority:"medium", status:"scheduled", distance:340, etaHours:4.5 },
  { id:"SCH-0045", vehicle:null, driver:null, date:"2025-04-19", time:"07:00", origin:"Muscat Hub", dest:"Salalah Port", cargo:"General Cargo", weight:28.5, priority:"medium", status:"pending-assignment", distance:1020, etaHours:12.5 },
  { id:"SCH-0046", vehicle:"OMN-4201", driver:"Khalid Al-Rashdi", date:"2025-04-19", time:"14:00", origin:"Sohar Port", dest:"Duqm SEZ", cargo:"Petrochemicals", weight:35.0, priority:"high", status:"scheduled", distance:520, etaHours:6.8 },
];

// ═══════════ ALERTS ═══════════
const ALERTS = [
  { id:1, type:"critical", msg:"OMN-4238 OVERWEIGHT: GVW 55.2t exceeds 52t limit", time:"1m ago", vehicle:"OMN-4238" },
  { id:2, type:"critical", msg:"OMN-4238 speed limiter non-compliant — cert expired", time:"2m ago", vehicle:"OMN-4238" },
  { id:3, type:"critical", msg:"OMN-4238 HOS violation: 9.2h approaching 10h max", time:"3m ago", vehicle:"OMN-4238" },
  { id:4, type:"warning", msg:"OMN-4223 inspection due Aug 2025", time:"10m ago", vehicle:"OMN-4223" },
  { id:5, type:"warning", msg:"OMN-4223 DVIR defect — tail light repair pending", time:"12m ago", vehicle:"OMN-4223" },
  { id:6, type:"warning", msg:"OMN-4244 DVIR failed — off-road until repair", time:"28m ago", vehicle:"OMN-4244" },
  { id:7, type:"info", msg:"OMN-4207 carrying Class 2 — IMDG placarding verified", time:"20m ago", vehicle:"OMN-4207" },
  { id:8, type:"success", msg:"OMN-4215 DVIR passed — all systems nominal", time:"35m ago", vehicle:"OMN-4215" },
];

// ═══════════ DATA ═══════════
const PERF_WEEKLY = Array.from({length:8},(_,i) => ({ week:`W${i+10}`, utilization:68+Math.random()*15, deadheadPct:12+Math.random()*8, onTime:88+Math.random()*9, idlePct:8+Math.random()*6 }));
const FUEL_MONTHLY = Array.from({length:12},(_,i) => ({ month:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][i], litres:12400+Math.random()*3000-(i>5?1200:0), cost:8800+Math.random()*2200-(i>5?900:0), idle:820+Math.random()*400-(i>5?200:0) }));
const SAFETY_EVENTS = [ {type:"Hard Braking",count:23,trend:-12}, {type:"Rapid Accel",count:18,trend:-8}, {type:"Speeding (>80 km/h)",count:31,trend:+5}, {type:"Sharp Cornering",count:9,trend:-15}, {type:"Distraction",count:4,trend:-25} ];
const MAINT_LOG = [
  { vehicle:"OMN-4244", issue:"Engine oil pressure low", priority:"critical", status:"in-progress", due:"Today" },
  { vehicle:"OMN-4238", issue:"Speed limiter recertification", priority:"critical", status:"overdue", due:"Overdue" },
  { vehicle:"OMN-4238", issue:"Brake pad replacement (52%)", priority:"high", status:"scheduled", due:"Tomorrow" },
  { vehicle:"OMN-4223", issue:"Tail light repair (DVIR defect)", priority:"high", status:"scheduled", due:"Today" },
  { vehicle:"OMN-4201", issue:"Oil change (78% life)", priority:"low", status:"scheduled", due:"Apr 25" },
];

// ═══════════ DESIGN TOKENS ═══════════
const C = { bg:"#0c0f14", card:"#12151c", border:"#1e2230", green:"#10b981", blue:"#3b82f6", amber:"#f59e0b", red:"#ef4444", purple:"#8b5cf6", cyan:"#06b6d4", text:"#e2e4e9", muted:"#6b7280", subtle:"#9ca3af" };
const statusC = { "en-route":C.green, loading:C.blue, idle:C.muted, maintenance:C.amber };
const statusL = { "en-route":"En Route", loading:"Loading", idle:"Idle", maintenance:"Maintenance" };
const prioC = { critical:C.red, high:C.amber, medium:C.blue, low:C.muted, overdue:C.red };
const alertC = { critical:C.red, warning:C.amber, info:C.blue, success:C.green };

// ═══════════ STYLE HELPERS ═══════════
const card = { background:C.card, border:`1px solid ${C.border}`, borderRadius:12, padding:20 };
const grid = (cols,gap=16) => ({ display:"grid", gridTemplateColumns:`repeat(${cols},1fr)`, gap });
const badge = (color) => ({ display:"inline-flex", alignItems:"center", gap:5, padding:"3px 10px", borderRadius:20, fontSize:11, fontWeight:600, background:`${color}18`, color, border:`1px solid ${color}25` });
const dot = (color) => ({ width:8, height:8, borderRadius:"50%", background:color, display:"inline-block", boxShadow:`0 0 6px ${color}60`, flexShrink:0 });
const progBar = { width:"100%", height:6, background:C.border, borderRadius:3, overflow:"hidden" };
const progFill = (pct,color) => ({ width:`${Math.min(100,pct)}%`, height:"100%", background:`linear-gradient(90deg,${color},${color}cc)`, borderRadius:3, transition:"width 0.5s" });
const kpiCard = (color) => ({ background:`linear-gradient(135deg,${color}08,${color}04)`, border:`1px solid ${color}18`, borderRadius:12, padding:"14px 16px", cursor:"pointer", transition:"transform 0.15s, border-color 0.15s" });
const th = { textAlign:"left", padding:"10px 14px", color:C.muted, fontWeight:600, fontSize:11, textTransform:"uppercase", letterSpacing:"0.06em", borderBottom:`1px solid ${C.border}`, background:C.bg };
const td = { padding:"11px 14px", borderBottom:`1px solid #1a1d26`, verticalAlign:"middle", fontSize:13 };
const tooltipStyle = { background:"#1e2230", border:"1px solid #2d3348", borderRadius:8, fontSize:12 };

// ═══════════ COMPLIANCE ═══════════
function getViolations(v) {
  const violations = [];
  const today = new Date("2025-04-17");
  if (v.speed > OMAN_REGS.speedLimits.truckLimiter) violations.push({ code:"SPD-01", desc:`Speed ${v.speed} km/h exceeds truck limiter`, severity:"warning" });
  if (v.gvw > OMAN_REGS.maxGVW) violations.push({ code:"WGT-01", desc:`GVW ${v.gvw}t exceeds ${OMAN_REGS.maxGVW}t`, severity:"critical" });
  if (!v.limiterOk) violations.push({ code:"LMT-01", desc:"Speed limiter cert expired", severity:"critical" });
  if (v.hosUsed > OMAN_REGS.maxDrivingHours) violations.push({ code:"HOS-01", desc:`Driving exceeds ${OMAN_REGS.maxDrivingHours}h`, severity:"critical" });
  if (v.hosUsed > 9 && v.hosUsed <= OMAN_REGS.maxDrivingHours) violations.push({ code:"HOS-02", desc:`Driving ${v.hosUsed}h approaching limit`, severity:"warning" });
  if (v.lastBreak > OMAN_REGS.maxBreakInterval) violations.push({ code:"BRK-01", desc:`Break overdue (${v.lastBreak}h)`, severity:"critical" });
  if (!v.seatbelt && v.status === "en-route") violations.push({ code:"SBT-01", desc:"Seatbelt not engaged", severity:"critical" });
  if (!v.gpsActive && v.status !== "maintenance") violations.push({ code:"GPS-01", desc:"GPS tracking offline", severity:"warning" });
  if (v.dvir === "fail") violations.push({ code:"DVR-01", desc:"DVIR failed", severity:"critical" });
  if (v.dvir === "defect") violations.push({ code:"DVR-02", desc:"DVIR defect reported", severity:"warning" });
  const daysToInsp = Math.floor((new Date(v.inspDue) - today) / 86400000);
  if (daysToInsp < 0) violations.push({ code:"INS-01", desc:`Inspection expired ${Math.abs(daysToInsp)}d ago`, severity:"critical" });
  else if (daysToInsp < 60) violations.push({ code:"INS-02", desc:`Inspection due in ${daysToInsp}d`, severity:"warning" });
  return violations;
}

// ═══════════════════════════════════════════
// MAP COMPONENT
// ═══════════════════════════════════════════
function OmanMap({ vehicles, selectedVehicle, onSelectVehicle, focusVehicle }) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const svgRef = useRef(null);

  useEffect(() => {
    if (focusVehicle) {
      const { x, y } = projectLatLng(focusVehicle.lat, focusVehicle.lng);
      setZoom(2);
      setPan({ x: -(x - MAP_W / 2), y: -(y - MAP_H / 2) });
    }
  }, [focusVehicle]);

  // Simplified Oman coastline polygon (approximate)
  const omanPath = useMemo(() => {
    const coords = [
      [26.4, 56.5],[26.1, 56.3],[25.6, 56.4],[25.2, 56.5],[24.9, 56.7],
      [24.5, 56.6],[24.1, 56.4],[23.8, 56.9],[23.5, 57.5],[23.2, 58.0],
      [23.0, 58.5],[22.8, 58.9],[22.5, 59.3],[22.2, 59.7],[21.8, 59.5],
      [21.3, 59.2],[20.8, 58.8],[20.3, 58.5],[19.8, 58.0],[19.5, 57.7],
      [19.0, 57.9],[18.5, 57.2],[18.0, 56.5],[17.5, 55.8],[17.2, 55.0],
      [16.8, 54.3],[16.5, 53.7],[17.0, 52.8],[17.3, 52.2],[17.8, 51.9],
      [18.5, 52.3],[19.0, 53.0],[19.5, 53.5],[20.0, 53.2],[20.5, 53.0],
      [21.0, 52.8],[21.5, 53.2],[22.0, 53.6],[22.5, 54.0],[23.0, 54.5],
      [23.5, 55.0],[23.8, 55.5],[24.0, 55.8],[24.5, 55.5],[25.0, 55.3],
      [25.3, 55.8],[25.6, 56.1],[26.0, 56.3],[26.4, 56.5]
    ];
    return "M " + coords.map(([lat,lng]) => {
      const { x, y } = projectLatLng(lat, lng);
      return `${x},${y}`;
    }).join(" L ") + " Z";
  }, []);

  return (
    <div style={{ position:"relative", width:"100%", height:"100%", background:"#0a0e14", borderRadius:12, overflow:"hidden", border:`1px solid ${C.border}` }}>
      {/* Map controls */}
      <div style={{ position:"absolute", top:12, right:12, zIndex:10, display:"flex", flexDirection:"column", gap:4 }}>
        <button onClick={()=>setZoom(z=>Math.min(z*1.3, 5))} style={{ width:34, height:34, borderRadius:6, background:C.card, border:`1px solid ${C.border}`, color:C.text, cursor:"pointer", fontSize:18, fontWeight:600 }}>+</button>
        <button onClick={()=>setZoom(z=>Math.max(z/1.3, 0.6))} style={{ width:34, height:34, borderRadius:6, background:C.card, border:`1px solid ${C.border}`, color:C.text, cursor:"pointer", fontSize:18, fontWeight:600 }}>−</button>
        <button onClick={()=>{setZoom(1); setPan({x:0,y:0});}} style={{ width:34, height:34, borderRadius:6, background:C.card, border:`1px solid ${C.border}`, color:C.text, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}><RotateCw size={14}/></button>
      </div>

      {/* Legend */}
      <div style={{ position:"absolute", bottom:12, left:12, zIndex:10, background:`${C.card}e8`, border:`1px solid ${C.border}`, borderRadius:8, padding:"8px 12px", fontSize:11, display:"flex", gap:14, alignItems:"center" }}>
        <div style={{ display:"flex", alignItems:"center", gap:5 }}><span style={dot(C.green)}/>En Route</div>
        <div style={{ display:"flex", alignItems:"center", gap:5 }}><span style={dot(C.blue)}/>Loading</div>
        <div style={{ display:"flex", alignItems:"center", gap:5 }}><span style={dot(C.muted)}/>Idle</div>
        <div style={{ display:"flex", alignItems:"center", gap:5 }}><span style={dot(C.amber)}/>Maintenance</div>
      </div>

      {/* GPS status */}
      <div style={{ position:"absolute", top:12, left:12, zIndex:10, background:`${C.card}e8`, border:`1px solid ${C.border}`, borderRadius:8, padding:"8px 12px", fontSize:11, display:"flex", alignItems:"center", gap:8 }}>
        <Satellite size={12} color={C.green}/>
        <span style={{ color:C.green, fontWeight:600 }}>GPS LIVE</span>
        <span style={{ color:C.muted }}>· {vehicles.filter(v=>v.gpsActive).length}/{vehicles.length} tracked</span>
      </div>

      <svg ref={svgRef} viewBox={`0 0 ${MAP_W} ${MAP_H}`} style={{ width:"100%", height:"100%", display:"block" }} preserveAspectRatio="xMidYMid meet">
        <defs>
          <radialGradient id="seaGrad" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#0f1822"/>
            <stop offset="100%" stopColor="#060a10"/>
          </radialGradient>
          <pattern id="gridPattern" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1a2230" strokeWidth="0.5"/>
          </pattern>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        <rect width={MAP_W} height={MAP_H} fill="url(#seaGrad)"/>
        <rect width={MAP_W} height={MAP_H} fill="url(#gridPattern)"/>

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Sea label */}
          <text x={MAP_W*0.88} y={MAP_H*0.35} fontSize={11} fill="#334560" fontStyle="italic" textAnchor="middle">Gulf of Oman</text>
          <text x={MAP_W*0.75} y={MAP_H*0.85} fontSize={11} fill="#334560" fontStyle="italic" textAnchor="middle">Arabian Sea</text>

          {/* Oman landmass */}
          <path d={omanPath} fill="#1a2535" stroke="#2a3b52" strokeWidth="1.5" opacity="0.9"/>

          {/* Major roads (approximate) */}
          <g stroke="#334560" strokeWidth="1.2" fill="none" strokeDasharray="4 3" opacity="0.6">
            {/* Muscat - Sohar */}
            <line x1={projectLatLng(23.61,58.59).x} y1={projectLatLng(23.61,58.59).y} x2={projectLatLng(24.47,56.63).x} y2={projectLatLng(24.47,56.63).y}/>
            {/* Muscat - Duqm */}
            <line x1={projectLatLng(23.61,58.59).x} y1={projectLatLng(23.61,58.59).y} x2={projectLatLng(19.67,57.70).x} y2={projectLatLng(19.67,57.70).y}/>
            {/* Duqm - Salalah */}
            <line x1={projectLatLng(19.67,57.70).x} y1={projectLatLng(19.67,57.70).y} x2={projectLatLng(17.02,54.08).x} y2={projectLatLng(17.02,54.08).y}/>
            {/* Duqm - Ras Markaz */}
            <line x1={projectLatLng(19.67,57.70).x} y1={projectLatLng(19.67,57.70).y} x2={projectLatLng(19.95,57.62).x} y2={projectLatLng(19.95,57.62).y}/>
            {/* Muscat - Al Jifnain */}
            <line x1={projectLatLng(23.61,58.59).x} y1={projectLatLng(23.61,58.59).y} x2={projectLatLng(23.42,58.23).x} y2={projectLatLng(23.42,58.23).y}/>
          </g>

          {/* Active routes for en-route vehicles */}
          {vehicles.filter(v => v.status === "en-route").map(v => {
            const oHub = HUBS.find(h => h.name === v.origin);
            const dHub = HUBS.find(h => h.name === v.dest);
            if (!oHub || !dHub) return null;
            const o = projectLatLng(oHub.lat, oHub.lng);
            const d = projectLatLng(dHub.lat, dHub.lng);
            return (
              <g key={`route-${v.id}`}>
                <line x1={o.x} y1={o.y} x2={d.x} y2={d.y} stroke={statusC[v.status]} strokeWidth="2" opacity="0.25" strokeDasharray="6 4"/>
                <line x1={o.x} y1={o.y} x2={o.x + (d.x - o.x) * v.progress / 100} y2={o.y + (d.y - o.y) * v.progress / 100} stroke={statusC[v.status]} strokeWidth="2.5" opacity="0.7"/>
              </g>
            );
          })}

          {/* Hub markers */}
          {HUBS.map(hub => {
            const { x, y } = projectLatLng(hub.lat, hub.lng);
            return (
              <g key={hub.name}>
                <circle cx={x} cy={y} r="7" fill="#1a2535" stroke="#4a5a72" strokeWidth="2"/>
                <circle cx={x} cy={y} r="3" fill="#4a5a72"/>
                <text x={x+12} y={y+3} fontSize="10" fill={C.subtle} fontWeight="500">{hub.name}</text>
              </g>
            );
          })}

          {/* Vehicle markers */}
          {vehicles.map(v => {
            const { x, y } = projectLatLng(v.lat, v.lng);
            const color = statusC[v.status];
            const isSelected = selectedVehicle?.id === v.id;
            return (
              <g key={v.id} style={{ cursor:"pointer" }} onClick={() => onSelectVehicle(v)} filter={isSelected ? "url(#glow)" : ""}>
                {/* Pulse for en-route */}
                {v.status === "en-route" && (
                  <circle cx={x} cy={y} r="12" fill={color} opacity="0.3">
                    <animate attributeName="r" values="8;18;8" dur="2s" repeatCount="indefinite"/>
                    <animate attributeName="opacity" values="0.4;0;0.4" dur="2s" repeatCount="indefinite"/>
                  </circle>
                )}
                {/* Selection ring */}
                {isSelected && <circle cx={x} cy={y} r="14" fill="none" stroke={color} strokeWidth="2"/>}
                {/* Main marker */}
                <circle cx={x} cy={y} r="7" fill={color} stroke="#0a0e14" strokeWidth="2"/>
                <circle cx={x} cy={y} r="3" fill="#ffffff"/>
                {/* Label */}
                <g>
                  <rect x={x+10} y={y-10} width={v.id.length * 6.5 + 8} height="18" rx="4" fill={`${C.card}e8`} stroke={color} strokeWidth="0.5"/>
                  <text x={x+14} y={y+3} fontSize="10" fill="#fff" fontWeight="700">{v.id}</text>
                </g>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}

// ═══════════════════════════════════════════
// VEHICLE DETAIL PANEL
// ═══════════════════════════════════════════
function VehicleDetailPanel({ vehicle, onClose, onOpenMap }) {
  if (!vehicle) return null;
  const v = vehicle;
  const violations = getViolations(v);
  const critCount = violations.filter(x => x.severity === "critical").length;
  const warnCount = violations.filter(x => x.severity === "warning").length;

  return (
    <div style={{ position:"fixed", right:0, top:0, bottom:0, width:440, background:C.card, borderLeft:`1px solid ${C.border}`, zIndex:200, display:"flex", flexDirection:"column", boxShadow:"-8px 0 32px rgba(0,0,0,0.5)" }}>
      <div style={{ padding:"16px 20px", borderBottom:`1px solid ${C.border}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <div style={{ fontSize:20, fontWeight:700 }}>{v.id}</div>
            <span style={badge(statusC[v.status])}><span style={dot(statusC[v.status])}/>{statusL[v.status]}</span>
          </div>
          <div style={{ fontSize:12.5, color:C.muted, marginTop:3 }}>{v.type} · {v.driver}</div>
        </div>
        <button onClick={onClose} style={{ background:"transparent", border:`1px solid ${C.border}`, color:C.muted, cursor:"pointer", padding:6, borderRadius:6, display:"flex" }}><X size={16}/></button>
      </div>

      <div style={{ flex:1, overflow:"auto", padding:16, display:"flex", flexDirection:"column", gap:12 }}>
        {/* Quick actions */}
        <div style={{ display:"flex", gap:8 }}>
          <button onClick={()=>onOpenMap(v)} style={{ flex:1, padding:"9px 12px", borderRadius:8, background:`${C.green}15`, border:`1px solid ${C.green}30`, color:C.green, fontSize:12.5, fontWeight:600, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}><MapIcon size={14}/>Track on Map</button>
          <button style={{ flex:1, padding:"9px 12px", borderRadius:8, background:`${C.blue}15`, border:`1px solid ${C.blue}30`, color:C.blue, fontSize:12.5, fontWeight:600, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}><Phone size={14}/>Call Driver</button>
        </div>

        {/* GPS / Trip */}
        {v.status === "en-route" && (
          <div style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:10, padding:14 }}>
            <div style={{ display:"flex", alignItems:"center", gap:6, fontSize:11, color:C.muted, marginBottom:8, textTransform:"uppercase", letterSpacing:"0.05em" }}><Satellite size={11} color={C.green}/>Live GPS · Current Trip</div>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
              <MapPin size={13} color={C.green}/>
              <span style={{ fontSize:13.5, fontWeight:600 }}>{v.origin} → {v.dest}</span>
            </div>
            <div style={{ marginBottom:8 }}>
              <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, color:C.muted, marginBottom:4 }}>
                <span>Progress</span><span>{v.progress}% · ETA {v.eta}</span>
              </div>
              <div style={progBar}><div style={progFill(v.progress, C.green)}/></div>
            </div>
            <div style={{ fontSize:11, color:C.muted }}>Location: {v.lat.toFixed(4)}°N, {v.lng.toFixed(4)}°E</div>
          </div>
        )}

        {/* Vitals */}
        <div style={grid(3, 8)}>
          {[
            { label:"Speed", val:v.speed, unit:"km/h", color:v.speed > 80 ? C.red : C.text },
            { label:"Fuel", val:v.fuel, unit:"%", color:v.fuel > 50 ? C.green : v.fuel > 25 ? C.amber : C.red },
            { label:"Health", val:v.health, unit:"%", color:v.health > 80 ? C.green : v.health > 60 ? C.amber : C.red },
          ].map((x,i) => (
            <div key={i} style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:8, padding:10 }}>
              <div style={{ fontSize:10, color:C.muted, textTransform:"uppercase" }}>{x.label}</div>
              <div style={{ fontSize:20, fontWeight:700, color:x.color, lineHeight:1.1, marginTop:4 }}>{x.val}<span style={{ fontSize:11, color:C.muted, marginLeft:2 }}>{x.unit}</span></div>
            </div>
          ))}
        </div>

        {/* HOS */}
        {v.status === "en-route" && (
          <div style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:10, padding:14 }}>
            <div style={{ fontSize:11, color:C.muted, textTransform:"uppercase", marginBottom:8 }}>Hours of Service (MTCIT)</div>
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              {[
                { label:"Driving", val:v.hosUsed, max:OMAN_REGS.maxDrivingHours },
                { label:"Duty", val:v.hosDuty, max:OMAN_REGS.maxDutyHours },
                { label:"Since break", val:v.lastBreak, max:OMAN_REGS.maxBreakInterval },
              ].map((h,i) => {
                const pct = (h.val / h.max) * 100;
                const color = pct > 90 ? C.red : pct > 75 ? C.amber : C.green;
                return (
                  <div key={i} style={{ display:"flex", alignItems:"center", gap:10 }}>
                    <span style={{ fontSize:11.5, width:75, color:C.subtle }}>{h.label}</span>
                    <div style={{ flex:1, ...progBar }}><div style={progFill(pct, color)}/></div>
                    <span style={{ fontSize:11.5, fontWeight:600, color, width:65, textAlign:"right" }}>{h.val}/{h.max}h</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Compliance */}
        <div style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:10, padding:14 }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:8 }}>
            <div style={{ fontSize:11, color:C.muted, textTransform:"uppercase" }}>Omani Compliance</div>
            {violations.length === 0 ? <span style={badge(C.green)}><CheckCircle size={10}/>All Clear</span> : <div style={{ display:"flex", gap:4 }}>{critCount > 0 && <span style={badge(C.red)}>{critCount} critical</span>}{warnCount > 0 && <span style={badge(C.amber)}>{warnCount} warning</span>}</div>}
          </div>
          {violations.length > 0 && (
            <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
              {violations.map((viol,i) => (
                <div key={i} style={{ display:"flex", alignItems:"center", gap:8, padding:"5px 8px", borderRadius:6, background:`${viol.severity==="critical"?C.red:C.amber}06`, border:`1px solid ${viol.severity==="critical"?C.red:C.amber}12`, fontSize:11.5 }}>
                  <span style={{ fontWeight:700, color:viol.severity==="critical"?C.red:C.amber, width:50, flexShrink:0 }}>{viol.code}</span>
                  <span style={{ flex:1, color:C.text }}>{viol.desc}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cargo */}
        {v.cargo !== "—" && (
          <div style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:10, padding:14 }}>
            <div style={{ fontSize:11, color:C.muted, textTransform:"uppercase", marginBottom:8 }}>Cargo</div>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <Package size={14} color={C.blue}/>
              <span style={{ fontSize:13, fontWeight:600 }}>{v.cargo}</span>
              {v.cargoClass && <span style={badge(C.amber)}>IMDG Class {v.cargoClass}</span>}
            </div>
            <div style={{ fontSize:11.5, color:C.muted, marginTop:6 }}>{v.weight}t cargo · {v.gvw}t GVW {v.gvw > 52 && <span style={{ color:C.red, fontWeight:700 }}>· OVERWEIGHT</span>}</div>
          </div>
        )}

        {/* Contact */}
        <div style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:10, padding:14 }}>
          <div style={{ fontSize:11, color:C.muted, textTransform:"uppercase", marginBottom:8 }}>Driver Contact</div>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:36, height:36, borderRadius:"50%", background:"linear-gradient(135deg,#10b981,#059669)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:700, color:"#fff" }}>{v.driver.split(" ").map(n=>n[0]).join("")}</div>
            <div>
              <div style={{ fontSize:13, fontWeight:600 }}>{v.driver}</div>
              <div style={{ fontSize:11.5, color:C.muted, display:"flex", alignItems:"center", gap:4 }}><Phone size={10}/>{v.phone}</div>
            </div>
            <div style={{ marginLeft:"auto", fontSize:11, textAlign:"right" }}>
              <div style={{ color:C.subtle }}>Safety Score</div>
              <div style={{ fontSize:18, fontWeight:800, color:v.safety>90?C.green:v.safety>80?C.amber:C.red }}>{v.safety}</div>
            </div>
          </div>
        </div>

        {/* Diagnostics */}
        <div style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:10, padding:14 }}>
          <div style={{ fontSize:11, color:C.muted, textTransform:"uppercase", marginBottom:8 }}>Component Health</div>
          {[["Brakes",v.brakes],["Coolant",v.coolant],["Engine Oil",v.oil]].map(([l,val]) => {
            const c = val > 80 ? C.green : val > 60 ? C.amber : C.red;
            return (
              <div key={l} style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6 }}>
                <span style={{ fontSize:11.5, width:75, color:C.subtle }}>{l}</span>
                <div style={{ flex:1, ...progBar }}><div style={progFill(val, c)}/></div>
                <span style={{ fontSize:11.5, fontWeight:600, color:c, width:30, textAlign:"right" }}>{val}%</span>
              </div>
            );
          })}
          <div style={{ fontSize:11, color:C.muted, marginTop:8, paddingTop:8, borderTop:`1px solid ${C.border}` }}>Odometer: {v.mileage.toLocaleString()} km · Next service: {v.nextService > 0 ? `${v.nextService} km` : <span style={{color:C.red,fontWeight:700}}>NOW</span>}</div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════
export default function QuantumFleetDashboard() {
  const [tab, setTab] = useState("overview");
  const [selVehicle, setSelVehicle] = useState(null);
  const [focusOnMap, setFocusOnMap] = useState(null);
  const [sideOpen, setSideOpen] = useState(true);
  const [search, setSearch] = useState("");
  const [time, setTime] = useState(new Date());
  const [mapFullscreen, setMapFullscreen] = useState(false);

  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t); }, []);

  const fleetViolations = useMemo(() => FLEET.map(v => ({ ...v, violations: getViolations(v) })), []);
  const critViolations = fleetViolations.reduce((a, v) => a + v.violations.filter(x => x.severity === "critical").length, 0);
  const totalViolations = fleetViolations.reduce((a, v) => a + v.violations.length, 0);
  const complianceScore = Math.round((1 - critViolations / (FLEET.length * 5)) * 100);
  const filteredFleet = useMemo(() => fleetViolations.filter(v => !search || v.id.toLowerCase().includes(search.toLowerCase()) || v.driver.toLowerCase().includes(search.toLowerCase())), [search, fleetViolations]);

  const activeVehicles = FLEET.filter(v => v.status === "en-route" || v.status === "loading");
  const avgUtilization = Math.round(activeVehicles.length / FLEET.length * 100);
  const totalDeadhead = FLEET.reduce((a, v) => a + v.deadheadKm, 0);
  const totalCO2 = FLEET.reduce((a, v) => a + v.co2, 0).toFixed(1);
  const totalIdle = FLEET.reduce((a, v) => a + v.idleHours, 0).toFixed(1);
  const avgFuelEff = (FLEET.filter(v => v.fuelRate > 0).reduce((a, v) => a + v.fuelRate, 0) / FLEET.filter(v => v.fuelRate > 0).length).toFixed(1);
  const avgSafety = (FLEET.reduce((a, v) => a + v.safety, 0) / FLEET.length).toFixed(1);

  // ═══════════ UNIFIED HANDLERS ═══════════
  const openVehicle = (v) => {
    if (typeof v === "string") v = fleetViolations.find(x => x.id === v);
    if (!v) return;
    setSelVehicle(v);
  };
  const trackOnMap = (v) => {
    if (typeof v === "string") v = fleetViolations.find(x => x.id === v);
    if (!v) return;
    setTab("map");
    setSelVehicle(v);
    setFocusOnMap(v);
    setTimeout(() => setFocusOnMap(null), 100);
  };

  const tabs = [
    { id:"overview", label:"Overview", icon:BarChart3 },
    { id:"map", label:"Live Map", icon:MapIcon },
    { id:"fleet", label:"Fleet", icon:Truck },
    { id:"schedule", label:"Schedule", icon:Calendar },
    { id:"performance", label:"Performance", icon:Target },
    { id:"efficiency", label:"Efficiency", icon:Zap },
    { id:"compliance", label:"Compliance", icon:FileCheck },
    { id:"safety", label:"Safety", icon:Shield },
    { id:"fuel", label:"Fuel & CO₂", icon:Fuel },
    { id:"maintenance", label:"Maintenance", icon:Wrench },
  ];

  const navItem = (active) => ({ display:"flex", alignItems:"center", gap:10, padding:sideOpen?"9px 12px":"9px 16px", borderRadius:8, cursor:"pointer", background:active?"rgba(16,185,129,0.1)":"transparent", color:active?C.green:C.muted, fontWeight:active?600:400, fontSize:13, transition:"all 0.15s", border:active?`1px solid ${C.green}15`:"1px solid transparent", whiteSpace:"nowrap" });

  const KPI = ({ label, value, delta, positive, color, icon: Icon, onClick }) => (
    <div
      style={{ ...kpiCard(color) }}
      onClick={onClick}
      onMouseEnter={e => { if (onClick) { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.borderColor = `${color}40`; } }}
      onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.borderColor = `${color}18`; }}
    >
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
        <div>
          <div style={{ fontSize:24, fontWeight:700, letterSpacing:"-0.03em", lineHeight:1, color }}>{value}</div>
          <div style={{ fontSize:11.5, color:C.muted, marginTop:5 }}>{label}</div>
          {delta && <div style={{ fontSize:11, color:positive?C.green:C.red, display:"flex", alignItems:"center", gap:3, marginTop:3 }}>
            {positive?<ArrowUpRight size={10}/>:<ArrowDownRight size={10}/>}{delta}
          </div>}
        </div>
        {Icon && <Icon size={16} color={`${color}50`} />}
      </div>
    </div>
  );

  // Clickable vehicle tag component
  const VehicleTag = ({ vehicleId, showMapBtn = true, size = "sm" }) => {
    const v = FLEET.find(x => x.id === vehicleId);
    if (!v) return null;
    return (
      <span style={{ display:"inline-flex", alignItems:"center", gap:4 }}>
        <span
          onClick={(e) => { e.stopPropagation(); openVehicle(vehicleId); }}
          style={{
            fontWeight:700,
            color:C.text,
            cursor:"pointer",
            padding:"2px 8px",
            borderRadius:6,
            background:`${C.green}10`,
            border:`1px solid ${C.green}25`,
            fontSize: size === "sm" ? 12 : 13,
            transition:"all 0.15s"
          }}
          onMouseEnter={(e)=>{e.target.style.background=`${C.green}20`;}}
          onMouseLeave={(e)=>{e.target.style.background=`${C.green}10`;}}
        >
          {vehicleId}
        </span>
        {showMapBtn && (
          <button
            onClick={(e) => { e.stopPropagation(); trackOnMap(vehicleId); }}
            title={`Track ${vehicleId} on map`}
            style={{
              background:"transparent",
              border:"none",
              color:C.muted,
              cursor:"pointer",
              padding:2,
              borderRadius:4,
              display:"inline-flex",
              alignItems:"center",
              transition:"color 0.15s"
            }}
            onMouseEnter={(e)=>{e.currentTarget.style.color=C.green;}}
            onMouseLeave={(e)=>{e.currentTarget.style.color=C.muted;}}
          >
            <MapPin size={12}/>
          </button>
        )}
      </span>
    );
  };

  // ═══════════ OVERVIEW ═══════════
  const Overview = () => (
    <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
      <div style={grid(6, 12)}>
        <KPI label="Active Vehicles" value={`${activeVehicles.length}/${FLEET.length}`} delta="+2 today" positive color={C.green} icon={Truck} onClick={()=>setTab("fleet")}/>
        <KPI label="Fleet Utilization" value={`${avgUtilization}%`} delta="+4% WoW" positive color={C.blue} icon={Activity} onClick={()=>setTab("performance")}/>
        <KPI label="Compliance" value={`${complianceScore}%`} delta={critViolations > 0 ? `${critViolations} critical` : "All clear"} positive={critViolations === 0} color={complianceScore > 90 ? C.green : C.amber} icon={FileCheck} onClick={()=>setTab("compliance")}/>
        <KPI label="Safety Score" value={avgSafety} delta="+1.2 MoM" positive color={C.purple} icon={Shield} onClick={()=>setTab("safety")}/>
        <KPI label="Fuel Efficiency" value={`${avgFuelEff} km/L`} delta="+0.3" positive color={C.cyan} icon={Fuel} onClick={()=>setTab("fuel")}/>
        <KPI label="Live Map" value={FLEET.filter(v=>v.status==="en-route").length} delta="vehicles tracked" positive color={C.amber} icon={Satellite} onClick={()=>setTab("map")}/>
      </div>

      {/* Mini map preview */}
      <div style={{ ...card, padding:0, height:300, position:"relative", overflow:"hidden", cursor:"pointer" }} onClick={()=>setTab("map")}>
        <div style={{ position:"absolute", top:12, left:16, zIndex:5, display:"flex", alignItems:"center", gap:8 }}>
          <Satellite size={14} color={C.green}/>
          <span style={{ fontSize:12.5, fontWeight:600, color:C.text }}>Live GPS Tracking</span>
          <span style={{ fontSize:11, color:C.muted }}>· Click to open full map</span>
        </div>
        <div style={{ position:"absolute", top:12, right:16, zIndex:5 }}>
          <div style={{ padding:"6px 12px", background:`${C.green}15`, border:`1px solid ${C.green}30`, borderRadius:6, color:C.green, fontSize:11.5, fontWeight:600, display:"flex", alignItems:"center", gap:6 }}>
            <Maximize2 size={12}/>Expand
          </div>
        </div>
        <OmanMap vehicles={FLEET} selectedVehicle={selVehicle} onSelectVehicle={openVehicle}/>
      </div>

      <div style={grid(3, 14)}>
        {/* Fleet status */}
        <div style={card}>
          <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:12 }}>Fleet Status</div>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={[{name:"En Route",value:FLEET.filter(v=>v.status==="en-route").length},{name:"Loading",value:FLEET.filter(v=>v.status==="loading").length},{name:"Idle",value:FLEET.filter(v=>v.status==="idle").length},{name:"Maint.",value:FLEET.filter(v=>v.status==="maintenance").length}]}
                cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={4} dataKey="value" stroke="none">
                {[C.green,C.blue,"#4b5563",C.amber].map((c,i)=><Cell key={i} fill={c}/>)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle}/>
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display:"flex", justifyContent:"center", gap:12, fontSize:11, color:C.subtle, flexWrap:"wrap" }}>
            {[["En Route",C.green],["Loading",C.blue],["Idle","#4b5563"],["Maint.",C.amber]].map(([l,c])=>(
              <div key={l} style={{ display:"flex", alignItems:"center", gap:5 }}><span style={dot(c)}/>{l}</div>
            ))}
          </div>
        </div>

        {/* Compliance */}
        <div style={{ ...card, cursor:"pointer" }} onClick={()=>setTab("compliance")}>
          <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:12 }}>Omani Compliance</div>
          <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
            {[
              { label:"ROP Speed Limiters", ok:FLEET.filter(v=>v.limiterOk).length, total:FLEET.length },
              { label:"GPS Tracking (MTCIT)", ok:FLEET.filter(v=>v.gpsActive).length, total:FLEET.length },
              { label:"Valid Insurance", ok:FLEET.filter(v=>new Date(v.insurance)>new Date("2025-04-17")).length, total:FLEET.length },
              { label:"Inspection Current", ok:FLEET.filter(v=>new Date(v.inspDue)>new Date("2025-04-17")).length, total:FLEET.length },
              { label:"DVIR Pass", ok:FLEET.filter(v=>v.dvir==="pass").length, total:FLEET.length },
            ].map((item,i) => (
              <div key={i} style={{ display:"flex", alignItems:"center", gap:10 }}>
                <span style={{ fontSize:11.5, width:130 }}>{item.label}</span>
                <div style={{ flex:1, ...progBar }}><div style={progFill(item.ok/item.total*100, item.ok===item.total?C.green:C.amber)}/></div>
                <span style={{ fontSize:11.5, fontWeight:700, width:40, textAlign:"right", color:item.ok===item.total?C.green:C.amber }}>{item.ok}/{item.total}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Alerts */}
        <div style={card}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
            <span style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em" }}>Live Alerts</span>
            <span style={badge(C.red)}>{ALERTS.filter(a=>a.type==="critical").length} critical</span>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:6, maxHeight:200, overflow:"auto" }}>
            {ALERTS.slice(0, 6).map(a => (
              <div key={a.id} onClick={()=>trackOnMap(a.vehicle)} style={{ display:"flex", gap:8, padding:"7px 10px", borderRadius:8, background:`${alertC[a.type]}06`, border:`1px solid ${alertC[a.type]}12`, fontSize:11.5, alignItems:"flex-start", cursor:"pointer", transition:"background 0.15s" }}
                   onMouseEnter={(e)=>e.currentTarget.style.background=`${alertC[a.type]}12`}
                   onMouseLeave={(e)=>e.currentTarget.style.background=`${alertC[a.type]}06`}>
                <AlertCircle size={12} color={alertC[a.type]} style={{ marginTop:2, flexShrink:0 }} />
                <div style={{ flex:1 }}>
                  <div style={{ color:C.text, lineHeight:1.35 }}>{a.msg}</div>
                  <div style={{ color:C.muted, fontSize:10.5, marginTop:2 }}>{a.time}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  // ═══════════ LIVE MAP TAB ═══════════
  const MapTab = () => (
    <div style={{ display:"flex", gap:16, height:"calc(100vh - 140px)" }}>
      <div style={{ flex:1, display:"flex", flexDirection:"column", gap:12 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10, justifyContent:"space-between" }}>
          <div style={{ display:"flex", gap:10, alignItems:"center" }}>
            <span style={badge(C.green)}><Satellite size={11}/>GPS LIVE</span>
            <span style={{ fontSize:12.5, color:C.muted }}>{FLEET.filter(v=>v.gpsActive).length} tracked · Updates every 5s</span>
          </div>
          <div style={{ fontSize:11, color:C.muted }}>Last sync: {time.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}</div>
        </div>
        <div style={{ flex:1, minHeight:0 }}>
          <OmanMap vehicles={FLEET} selectedVehicle={selVehicle} onSelectVehicle={openVehicle} focusVehicle={focusOnMap}/>
        </div>
      </div>
      <div style={{ width:300, display:"flex", flexDirection:"column", gap:10, overflow:"auto" }}>
        <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em" }}>Active Fleet</div>
        {FLEET.map(v => (
          <div key={v.id}
               onClick={()=>openVehicle(v)}
               style={{ padding:12, borderRadius:10, background:selVehicle?.id === v.id ? `${statusC[v.status]}15` : C.card, border:`1px solid ${selVehicle?.id === v.id ? statusC[v.status] : C.border}`, cursor:"pointer", transition:"all 0.15s" }}
               onMouseEnter={e=>{ if (selVehicle?.id !== v.id) e.currentTarget.style.borderColor = C.green; }}
               onMouseLeave={e=>{ if (selVehicle?.id !== v.id) e.currentTarget.style.borderColor = C.border; }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
              <span style={dot(statusC[v.status])}/>
              <span style={{ fontWeight:700, fontSize:13 }}>{v.id}</span>
              <span style={{ fontSize:11, color:C.muted }}>{v.type}</span>
              <button onClick={(e)=>{e.stopPropagation(); trackOnMap(v);}} style={{ marginLeft:"auto", background:"transparent", border:"none", color:C.muted, cursor:"pointer", padding:3 }}><MapPin size={13}/></button>
            </div>
            <div style={{ fontSize:11.5, color:C.subtle, marginBottom:4 }}>{v.driver}</div>
            {v.status === "en-route" && (
              <>
                <div style={{ fontSize:11, color:C.muted, marginBottom:4 }}>{v.origin} → {v.dest}</div>
                <div style={progBar}><div style={progFill(v.progress, statusC[v.status])}/></div>
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:10.5, color:C.muted, marginTop:3 }}>
                  <span>{v.speed} km/h</span><span>ETA {v.eta}</span>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  // ═══════════ FLEET TAB ═══════════
  const FleetTab = () => (
    <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
      <div style={{ display:"flex", gap:12, alignItems:"center" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, background:C.card, border:`1px solid ${C.border}`, borderRadius:8, padding:"8px 12px", width:260 }}>
          <Search size={14} color={C.muted}/><input style={{ background:"transparent", border:"none", outline:"none", color:C.text, fontSize:13, flex:1, fontFamily:"inherit" }} placeholder="Search vehicle or driver..." value={search} onChange={e=>setSearch(e.target.value)} />
        </div>
        <div style={{ marginLeft:"auto", fontSize:12.5, color:C.muted }}>{filteredFleet.length} vehicles · {totalViolations} violations ({critViolations} critical)</div>
      </div>
      <div style={{ ...card, padding:0, overflow:"hidden" }}>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"separate", borderSpacing:0, fontSize:12.5 }}>
            <thead><tr>{["Vehicle","Driver","Status","Route","Speed","GVW","Fuel","HOS","Safety","DVIR","Compliance","Actions"].map(h=><th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {filteredFleet.map(v => {
                const vc = v.violations.filter(x=>x.severity==="critical").length;
                const vw = v.violations.filter(x=>x.severity==="warning").length;
                return (
                  <tr key={v.id} style={{ cursor:"pointer", transition:"background 0.15s" }}
                      onClick={()=>openVehicle(v)}
                      onMouseEnter={e=>e.currentTarget.style.background=`${C.green}04`} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                    <td style={td}><VehicleTag vehicleId={v.id} showMapBtn={false}/></td>
                    <td style={td}><div style={{ display:"flex", alignItems:"center", gap:6 }}><User size={12} color={C.muted}/>{v.driver}</div></td>
                    <td style={td}><span style={badge(statusC[v.status])}><span style={dot(statusC[v.status])}/>{statusL[v.status]}</span></td>
                    <td style={td}>{v.dest !== "—" ? `→ ${v.dest}` : "—"}</td>
                    <td style={{ ...td, fontWeight:600, color:v.speed > 80 ? C.red : v.speed > 0 ? C.text : C.muted }}>{v.speed > 0 ? `${v.speed}` : "—"}{v.speed > 80 && <span style={{ fontSize:10, color:C.red, marginLeft:3 }}>!</span>}</td>
                    <td style={{ ...td, color:v.gvw > 52 ? C.red : C.text, fontWeight:v.gvw > 52 ? 700 : 400 }}>{v.gvw > 0 ? `${v.gvw}t` : "—"}</td>
                    <td style={td}>
                      <div style={{ display:"flex", alignItems:"center", gap:6, minWidth:65 }}>
                        <div style={{ ...progBar, width:40 }}><div style={progFill(v.fuel, v.fuel>50?C.green:v.fuel>25?C.amber:C.red)}/></div>
                        <span style={{ fontSize:11, color:v.fuel>50?C.green:v.fuel>25?C.amber:C.red }}>{v.fuel}%</span>
                      </div>
                    </td>
                    <td style={{ ...td, color:v.hosUsed>9?C.red:v.hosUsed>7?C.amber:C.text }}>{v.hosUsed>0?`${v.hosUsed}/10h`:"—"}</td>
                    <td style={{ ...td, fontWeight:700, color:v.safety>90?C.green:v.safety>80?C.amber:C.red }}>{v.safety}</td>
                    <td style={td}><span style={badge(v.dvir==="pass"?C.green:v.dvir==="defect"?C.amber:C.red)}>{v.dvir.toUpperCase()}</span></td>
                    <td style={td}>
                      {vc > 0 && <span style={{ ...badge(C.red), marginRight:4 }}>{vc}</span>}
                      {vw > 0 && <span style={badge(C.amber)}>{vw}</span>}
                      {vc === 0 && vw === 0 && <span style={badge(C.green)}>OK</span>}
                    </td>
                    <td style={td}>
                      <div style={{ display:"flex", gap:4 }}>
                        <button onClick={(e)=>{e.stopPropagation(); trackOnMap(v);}} title="Track on map" style={{ background:`${C.green}15`, border:`1px solid ${C.green}30`, color:C.green, cursor:"pointer", padding:4, borderRadius:6, display:"flex" }}><MapPin size={12}/></button>
                        <button onClick={(e)=>{e.stopPropagation(); openVehicle(v);}} title="View details" style={{ background:`${C.blue}15`, border:`1px solid ${C.blue}30`, color:C.blue, cursor:"pointer", padding:4, borderRadius:6, display:"flex" }}><ChevronRight size={12}/></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  // ═══════════ SCHEDULE TAB ═══════════
  const ScheduleTab = () => {
    const byDate = useMemo(() => {
      const groups = {};
      SCHEDULE.forEach(s => { if (!groups[s.date]) groups[s.date] = []; groups[s.date].push(s); });
      return groups;
    }, []);

    return (
      <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", gap:10, alignItems:"center" }}>
            <span style={{ fontSize:13, color:C.muted }}>{SCHEDULE.length} scheduled trips</span>
            <span style={badge(C.amber)}>{SCHEDULE.filter(s=>s.status==="pending-assignment").length} pending assignment</span>
          </div>
          <button style={{ padding:"8px 14px", borderRadius:8, background:`linear-gradient(135deg,${C.green},#059669)`, border:"none", color:"#fff", fontSize:13, fontWeight:600, cursor:"pointer", display:"inline-flex", alignItems:"center", gap:6 }}><Plus size={14}/>New Trip</button>
        </div>

        {Object.entries(byDate).map(([date, trips]) => (
          <div key={date} style={card}>
            <div style={{ fontSize:13, fontWeight:600, color:C.text, marginBottom:12, display:"flex", alignItems:"center", gap:8 }}>
              <Calendar size={14} color={C.blue}/>
              {new Date(date).toLocaleDateString("en-GB", { weekday:"long", year:"numeric", month:"long", day:"numeric" })}
              <span style={{ fontSize:12, color:C.muted, fontWeight:400 }}>· {trips.length} trips</span>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {trips.sort((a,b)=>a.time.localeCompare(b.time)).map(t => (
                <div key={t.id} style={{ padding:12, borderRadius:10, background:C.bg, border:`1px solid ${C.border}`, display:"grid", gridTemplateColumns:"70px 1fr 1fr auto auto auto", gap:14, alignItems:"center" }}>
                  <div style={{ fontSize:14, fontWeight:700, color:C.text }}>{t.time}</div>
                  <div>
                    <div style={{ fontSize:13, fontWeight:600, display:"flex", alignItems:"center", gap:6 }}>
                      <MapPin size={12} color={C.green}/>
                      {t.origin} <ChevronRight size={11} color={C.muted}/> {t.dest}
                    </div>
                    <div style={{ fontSize:11, color:C.muted, marginTop:3 }}>{t.cargo} · {t.weight}t · {t.distance} km · {t.etaHours}h trip</div>
                  </div>
                  <div>
                    {t.vehicle ? (
                      <div>
                        <VehicleTag vehicleId={t.vehicle}/>
                        <div style={{ fontSize:11, color:C.muted, marginTop:3, marginLeft:2 }}>{t.driver}</div>
                      </div>
                    ) : (
                      <span style={{ fontSize:12, color:C.amber, fontStyle:"italic" }}>Unassigned</span>
                    )}
                  </div>
                  <span style={badge(prioC[t.priority])}>{t.priority}</span>
                  <span style={badge(t.status==="scheduled"?C.green:t.status==="ready-to-dispatch"?C.blue:C.amber)}>{t.status.replace(/-/g," ")}</span>
                  <div style={{ display:"flex", gap:6 }}>
                    {t.vehicle && <button onClick={()=>trackOnMap(t.vehicle)} title="Track on map" style={{ background:`${C.green}15`, border:`1px solid ${C.green}30`, color:C.green, cursor:"pointer", padding:6, borderRadius:6, display:"flex" }}><MapPin size={12}/></button>}
                    <button title="Edit" style={{ background:`${C.blue}15`, border:`1px solid ${C.blue}30`, color:C.blue, cursor:"pointer", padding:6, borderRadius:6, display:"flex" }}><ChevronRight size={12}/></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div style={card}>
          <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:12 }}>Available Vehicles (Ready for Assignment)</div>
          <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
            {FLEET.filter(v=>v.status==="idle").map(v => (
              <div key={v.id} onClick={()=>openVehicle(v)} style={{ border:`1px solid ${C.border}`, borderRadius:10, padding:"12px 14px", background:C.bg, minWidth:180, cursor:"pointer", transition:"border-color 0.15s" }}
                   onMouseEnter={e=>e.currentTarget.style.borderColor=C.green}
                   onMouseLeave={e=>e.currentTarget.style.borderColor=C.border}>
                <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                  <VehicleTag vehicleId={v.id} showMapBtn={false}/>
                  <button onClick={(e)=>{e.stopPropagation(); trackOnMap(v);}} style={{ marginLeft:"auto", background:"transparent", border:"none", color:C.muted, cursor:"pointer", padding:2 }}><MapPin size={12}/></button>
                </div>
                <div style={{ fontSize:11.5, color:C.muted, marginTop:4 }}>{v.driver}</div>
                <div style={{ display:"flex", gap:6, marginTop:6 }}>
                  <span style={badge(C.green)}>Ready</span>
                  <span style={{ fontSize:10.5, color:C.muted }}>Fuel {v.fuel}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // ═══════════ PERFORMANCE TAB ═══════════
  const PerformanceTab = () => (
    <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
      <div style={grid(5, 12)}>
        <KPI label="Fleet Utilization" value={`${avgUtilization}%`} delta="+4% WoW" positive color={C.green} icon={Activity}/>
        <KPI label="Deadhead Ratio" value="14.2%" delta="-2.1% MoM" positive color={C.amber} icon={RouteIcon}/>
        <KPI label="On-Time Delivery" value="93.2%" delta="+1.8% WoW" positive color={C.blue} icon={Clock}/>
        <KPI label="Avg Load Factor" value="82%" delta="+3% vs prior" positive color={C.purple} icon={Package}/>
        <KPI label="Revenue/km" value="$2.14" delta="+$0.12" positive color={C.cyan} icon={DollarSign}/>
      </div>
      <div style={grid(2, 16)}>
        <div style={card}>
          <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:12 }}>Utilization & On-Time (8 weeks)</div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={PERF_WEEKLY}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="week" tick={{ fill:C.muted, fontSize:11 }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fill:C.muted, fontSize:11 }} axisLine={false} tickLine={false} domain={[50,100]}/>
              <Tooltip contentStyle={tooltipStyle}/>
              <Line type="monotone" dataKey="utilization" stroke={C.green} strokeWidth={2.5} dot={{ fill:C.green, r:3 }} name="Utilization %"/>
              <Line type="monotone" dataKey="onTime" stroke={C.blue} strokeWidth={2} dot={{ fill:C.blue, r:3 }} name="On-Time %"/>
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div style={card}>
          <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:12 }}>Deadhead % & Idle % (8 weeks)</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={PERF_WEEKLY}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="week" tick={{ fill:C.muted, fontSize:11 }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fill:C.muted, fontSize:11 }} axisLine={false} tickLine={false}/>
              <Tooltip contentStyle={tooltipStyle}/>
              <Bar dataKey="deadheadPct" fill={C.amber} radius={[4,4,0,0]} name="Deadhead %"/>
              <Bar dataKey="idlePct" fill={C.red} radius={[4,4,0,0]} name="Idle %" opacity={0.7}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div style={card}>
        <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:12 }}>Vehicle Performance Scorecard</div>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"separate", borderSpacing:0, fontSize:12.5 }}>
            <thead><tr>{["Vehicle","Driver","Fuel Eff","CO₂ (kg)","Deadhead","Idle","Trip km","Safety","Actions"].map(h=><th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>{FLEET.filter(v=>v.totalTripKm>0).map(v=>(
              <tr key={v.id} onClick={()=>openVehicle(v)} style={{ cursor:"pointer" }}>
                <td style={td}><VehicleTag vehicleId={v.id} showMapBtn={false}/></td>
                <td style={td}>{v.driver}</td>
                <td style={{ ...td, fontWeight:700, color:v.fuelRate>4.5?C.green:v.fuelRate>3.5?C.amber:C.red }}>{v.fuelRate} km/L</td>
                <td style={td}>{v.co2}</td>
                <td style={{ ...td, color:v.deadheadKm>80?C.red:v.deadheadKm>40?C.amber:C.green }}>{v.deadheadKm} km</td>
                <td style={{ ...td, color:v.idleHours>2.5?C.red:v.idleHours>1.5?C.amber:C.green }}>{v.idleHours}h</td>
                <td style={td}>{v.totalTripKm} km</td>
                <td style={{ ...td, fontWeight:700, color:v.safety>90?C.green:v.safety>80?C.amber:C.red }}>{v.safety}</td>
                <td style={td}><button onClick={(e)=>{e.stopPropagation(); trackOnMap(v);}} style={{ background:`${C.green}15`, border:`1px solid ${C.green}30`, color:C.green, cursor:"pointer", padding:"3px 8px", borderRadius:6, fontSize:11, display:"inline-flex", alignItems:"center", gap:4 }}><MapPin size={10}/>Track</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </div>
  );

  // ═══════════ EFFICIENCY TAB ═══════════
  const EfficiencyTab = () => {
    const radarData = [
      { metric:"Fuel Efficiency", value:78 }, { metric:"Deadhead", value:72 }, { metric:"Idle Min.", value:65 },
      { metric:"Load Opt.", value:82 }, { metric:"Route Compl.", value:91 }, { metric:"On-Time", value:88 },
    ];
    return (
      <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
        <div style={grid(4, 12)}>
          <KPI label="Deadhead Km (Today)" value={`${totalDeadhead} km`} delta="-18% vs avg" positive color={C.amber} icon={RouteIcon}/>
          <KPI label="Idle Time (Today)" value={`${totalIdle}h`} delta="-22% vs avg" positive color={C.red} icon={Timer}/>
          <KPI label="Fuel Wasted (Idling)" value="~148 L" delta="-$108 saved" positive color={C.cyan} icon={Fuel}/>
          <KPI label="Load Factor" value="82%" delta="+3% WoW" positive color={C.green} icon={Package}/>
        </div>
        <div style={grid(2, 16)}>
          <div style={card}>
            <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:12 }}>Efficiency Radar</div>
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData}>
                <PolarGrid stroke={C.border}/>
                <PolarAngleAxis dataKey="metric" tick={{ fill:C.subtle, fontSize:11 }}/>
                <PolarRadiusAxis angle={30} domain={[0,100]} tick={{ fill:C.muted, fontSize:10 }}/>
                <Radar name="Current" dataKey="value" stroke={C.green} fill={C.green} fillOpacity={0.15} strokeWidth={2}/>
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div style={card}>
            <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:12 }}>Recommended Actions</div>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {[
                { vehicle:"OMN-4238", action:"Eliminate deadhead on return leg", impact:"Save 112 km / $207", priority:"high" },
                { vehicle:"OMN-4223", action:"Consolidate with OMN-4252 Salalah loads", impact:"Remove 1 trip / $480", priority:"high" },
                { vehicle:"OMN-4231", action:"Reduce idle time (6.2h today)", impact:"Save ~38L fuel / $22", priority:"medium" },
                { vehicle:"OMN-4201", action:"Re-route via Route 15 bypass", impact:"Save 28 km / 12 min", priority:"medium" },
                { vehicle:"OMN-4207", action:"Schedule backhaul from Duqm", impact:"Eliminate 22 km deadhead", priority:"low" },
              ].map((item, i) => (
                <div key={i} style={{ padding:"10px 12px", borderRadius:8, background:C.bg, border:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:12 }}>
                  <span style={{ ...badge(prioC[item.priority]), flexShrink:0 }}>{item.priority}</span>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:12.5, color:C.text, display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
                      <VehicleTag vehicleId={item.vehicle} showMapBtn={false}/>
                      <span>{item.action}</span>
                    </div>
                    <div style={{ fontSize:11, color:C.green, marginTop:3 }}>{item.impact}</div>
                  </div>
                  <button onClick={()=>trackOnMap(item.vehicle)} title="Track on map" style={{ background:`${C.green}15`, border:`1px solid ${C.green}30`, color:C.green, cursor:"pointer", padding:5, borderRadius:6, display:"flex" }}><MapPin size={11}/></button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ═══════════ COMPLIANCE TAB ═══════════
  const ComplianceTab = () => (
    <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
      <div style={grid(4, 12)}>
        <KPI label="Overall Compliance" value={`${complianceScore}%`} color={complianceScore>90?C.green:C.amber} icon={FileCheck}/>
        <KPI label="Critical Violations" value={critViolations} delta="Action required" positive={false} color={C.red} icon={AlertTriangle}/>
        <KPI label="Warning Violations" value={totalViolations - critViolations} color={C.amber} icon={AlertCircle}/>
        <KPI label="100% Compliant" value={fleetViolations.filter(v=>v.violations.length===0).length} delta={`of ${FLEET.length}`} positive color={C.green} icon={CheckCircle}/>
      </div>

      <div style={card}>
        <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:12 }}>Omani Regulatory Framework</div>
        <div style={grid(3, 12)}>
          {[
            { reg:"ROP Traffic Law", body:"Royal Oman Police", checks:["Speed limiter installed & certified","Seatbelts engaged","Valid insurance","Annual vehicle inspection","Zero-tolerance alcohol"], color:C.blue },
            { reg:"MTCIT MD 2/2018", body:"Ministry of Transport", checks:["GPS tracking active","Operation card valid","Driver Class 3 license (age ≥ 21)","HOS: max 10h driving / 14h duty","Mandatory 30-min break every 4.5h"], color:C.green },
            { reg:"Highway Code", body:"Heavy Vehicle Division", checks:["Pre-trip DVIR daily","Post-trip DVIR submitted","Fatigue management","Speed 80 km/h trucks","GVW max 52 tonnes"], color:C.purple },
          ].map((r, i) => (
            <div key={i} style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:10, padding:14 }}>
              <div style={{ fontSize:13, fontWeight:700, color:r.color, marginBottom:3 }}>{r.reg}</div>
              <div style={{ fontSize:11, color:C.muted, marginBottom:10 }}>{r.body}</div>
              {r.checks.map((c, j) => (
                <div key={j} style={{ display:"flex", alignItems:"center", gap:6, fontSize:11.5, color:C.subtle, padding:"3px 0" }}>
                  <CheckCircle size={11} color={C.green}/>{c}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div style={card}>
        <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:12 }}>Vehicle Compliance Detail</div>
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {fleetViolations.filter(v=>v.violations.length>0).sort((a,b)=>b.violations.filter(x=>x.severity==="critical").length - a.violations.filter(x=>x.severity==="critical").length).map(v => (
            <div key={v.id} style={{ background:C.bg, border:`1px solid ${C.border}`, borderRadius:10, padding:12 }}>
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:8, flexWrap:"wrap" }}>
                <VehicleTag vehicleId={v.id}/>
                <span style={{ fontSize:12, color:C.muted }}>{v.driver}</span>
                <span style={badge(statusC[v.status])}>{statusL[v.status]}</span>
                <div style={{ marginLeft:"auto", display:"flex", gap:5 }}>
                  {v.violations.filter(x=>x.severity==="critical").length > 0 && <span style={badge(C.red)}>{v.violations.filter(x=>x.severity==="critical").length} critical</span>}
                  {v.violations.filter(x=>x.severity==="warning").length > 0 && <span style={badge(C.amber)}>{v.violations.filter(x=>x.severity==="warning").length} warning</span>}
                </div>
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
                {v.violations.map((viol, j) => (
                  <div key={j} style={{ display:"flex", alignItems:"center", gap:10, fontSize:11.5, padding:"5px 10px", borderRadius:6, background:`${viol.severity==="critical"?C.red:C.amber}06`, border:`1px solid ${viol.severity==="critical"?C.red:C.amber}12` }}>
                    <span style={{ fontWeight:700, color:viol.severity==="critical"?C.red:C.amber, width:55, flexShrink:0 }}>{viol.code}</span>
                    <span style={{ flex:1, color:C.text }}>{viol.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ═══════════ SAFETY TAB ═══════════
  const SafetyTab = () => (
    <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
      <div style={grid(2, 16)}>
        <div style={card}>
          <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:12 }}>Safety Events (30 Days)</div>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {SAFETY_EVENTS.map(e=>(
              <div key={e.type} style={{ display:"flex", alignItems:"center", gap:10 }}>
                <span style={{ fontSize:12, width:150 }}>{e.type}</span>
                <div style={{ flex:1, ...progBar }}><div style={progFill(Math.min(100,e.count*2.5), e.count>25?C.red:e.count>15?C.amber:C.green)}/></div>
                <span style={{ fontSize:13, fontWeight:700, width:30, textAlign:"right" }}>{e.count}</span>
                <span style={{ fontSize:11, width:40, textAlign:"right", color:e.trend<0?C.green:C.red }}>{e.trend>0?"+":""}{e.trend}%</span>
              </div>
            ))}
          </div>
        </div>
        <div style={card}>
          <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:12 }}>Driver Safety Leaderboard</div>
          {[...FLEET].sort((a,b)=>b.safety-a.safety).map((v,i)=>(
            <div key={v.id} onClick={()=>openVehicle(v)} style={{ display:"flex", alignItems:"center", gap:10, padding:"7px 10px", borderRadius:8, background:i<3?`${C.green}05`:"transparent", cursor:"pointer" }}
                 onMouseEnter={e=>e.currentTarget.style.background=`${C.green}10`}
                 onMouseLeave={e=>e.currentTarget.style.background=i<3?`${C.green}05`:"transparent"}>
              <span style={{ fontSize:14, fontWeight:800, width:24, color:i<3?C.green:C.muted }}>#{i+1}</span>
              <span style={{ flex:1, fontSize:13 }}>{v.driver}</span>
              <VehicleTag vehicleId={v.id} showMapBtn={false} size="sm"/>
              <span style={{ fontSize:15, fontWeight:800, color:v.safety>90?C.green:v.safety>80?C.amber:C.red, width:35, textAlign:"right" }}>{v.safety}</span>
              {i===0 && <Star size={13} color={C.amber} fill={C.amber}/>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ═══════════ FUEL TAB ═══════════
  const FuelTab = () => (
    <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
      <div style={grid(4, 12)}>
        <KPI label="Total Consumption (MTD)" value="42,800 L" delta="-8%" positive color={C.green} icon={Fuel}/>
        <KPI label="Total Cost (MTD)" value="$32,100" delta="-12%" positive color={C.amber} icon={DollarSign}/>
        <KPI label="Avg Efficiency" value={`${avgFuelEff} km/L`} delta="+0.3" positive color={C.blue} icon={Gauge}/>
        <KPI label="CO₂ Emissions" value="12.4t" delta="-11%" positive color={C.cyan} icon={Thermometer}/>
      </div>
      <div style={grid(2, 16)}>
        <div style={card}>
          <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:12 }}>Consumption & Cost (12M)</div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={FUEL_MONTHLY}>
              <defs>
                <linearGradient id="fG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.green} stopOpacity={0.2}/><stop offset="100%" stopColor={C.green} stopOpacity={0}/></linearGradient>
                <linearGradient id="cG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.amber} stopOpacity={0.15}/><stop offset="100%" stopColor={C.amber} stopOpacity={0}/></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="month" tick={{ fill:C.muted, fontSize:11 }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fill:C.muted, fontSize:11 }} axisLine={false} tickLine={false}/>
              <Tooltip contentStyle={tooltipStyle}/>
              <Area type="monotone" dataKey="litres" stroke={C.green} fill="url(#fG)" strokeWidth={2} name="Litres"/>
              <Area type="monotone" dataKey="cost" stroke={C.amber} fill="url(#cG)" strokeWidth={2} name="Cost ($)"/>
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div style={card}>
          <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:12 }}>Idle Fuel Waste (12M)</div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={FUEL_MONTHLY}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="month" tick={{ fill:C.muted, fontSize:11 }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fill:C.muted, fontSize:11 }} axisLine={false} tickLine={false}/>
              <Tooltip contentStyle={tooltipStyle}/>
              <Bar dataKey="idle" fill={C.red} radius={[4,4,0,0]} name="Idle Litres" opacity={0.75}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );

  // ═══════════ MAINTENANCE TAB ═══════════
  const MaintenanceTab = () => (
    <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
      <div style={grid(3, 12)}>
        <KPI label="In Maintenance" value={FLEET.filter(v=>v.status==="maintenance").length} color={C.amber} icon={Wrench}/>
        <KPI label="Avg Fleet Health" value={`${Math.round(FLEET.reduce((a,v)=>a+v.health,0)/FLEET.length)}%`} color={C.green} icon={Activity}/>
        <KPI label="Service Overdue" value={FLEET.filter(v=>v.nextService<1000).length} color={C.red} icon={AlertTriangle}/>
      </div>
      <div style={{ ...card, padding:0, overflow:"hidden" }}>
        <div style={{ padding:"14px 20px", borderBottom:`1px solid ${C.border}` }}><span style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em" }}>Maintenance Schedule</span></div>
        <table style={{ width:"100%", borderCollapse:"separate", borderSpacing:0, fontSize:12.5 }}>
          <thead><tr>{["Vehicle","Issue","Priority","Status","Due","Actions"].map(h=><th key={h} style={th}>{h}</th>)}</tr></thead>
          <tbody>{MAINT_LOG.map((m,i)=>(
            <tr key={i}>
              <td style={td}><VehicleTag vehicleId={m.vehicle}/></td>
              <td style={td}>{m.issue}</td>
              <td style={td}><span style={badge(prioC[m.priority])}>{m.priority.toUpperCase()}</span></td>
              <td style={td}><span style={badge(m.status==="in-progress"?C.amber:m.status==="overdue"?C.red:m.status==="scheduled"?C.blue:C.muted)}>{m.status}</span></td>
              <td style={{ ...td, color:m.due==="Today"||m.due==="Overdue"?C.red:C.text, fontWeight:m.due==="Overdue"?700:400 }}>{m.due}</td>
              <td style={td}><button onClick={()=>trackOnMap(m.vehicle)} style={{ background:`${C.green}15`, border:`1px solid ${C.green}30`, color:C.green, cursor:"pointer", padding:"3px 8px", borderRadius:6, fontSize:11, display:"inline-flex", alignItems:"center", gap:4 }}><MapPin size={10}/>Locate</button></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div style={card}>
        <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:12 }}>Component Health — All Vehicles</div>
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {FLEET.map(v=>(
            <div key={v.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"5px 0" }}>
              <div style={{ width:100 }}><VehicleTag vehicleId={v.id}/></div>
              <div style={{ display:"flex", gap:12, flex:1 }}>
                {[["Brakes",v.brakes],["Coolant",v.coolant],["Oil",v.oil]].map(([label,val])=>{
                  const c2 = val>80?C.green:val>60?C.amber:C.red;
                  return (
                    <div key={label} style={{ display:"flex", alignItems:"center", gap:6, flex:1 }}>
                      <span style={{ fontSize:11, color:C.muted, width:50 }}>{label}</span>
                      <div style={{ flex:1, ...progBar }}><div style={progFill(val, c2)}/></div>
                      <span style={{ fontSize:11, fontWeight:700, color:c2, width:30, textAlign:"right" }}>{val}%</span>
                    </div>
                  );
                })}
              </div>
              <span style={{ fontSize:11, color:C.muted, width:70, textAlign:"right" }}>{v.nextService>0?`${(v.nextService/1000).toFixed(1)}k km`:<span style={{color:C.red,fontWeight:700}}>NOW</span>}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const tabMap = { overview:Overview, map:MapTab, fleet:FleetTab, schedule:ScheduleTab, performance:PerformanceTab, efficiency:EfficiencyTab, compliance:ComplianceTab, safety:SafetyTab, fuel:FuelTab, maintenance:MaintenanceTab };
  const Tab = tabMap[tab];

  return (
    <div style={{ display:"flex", height:"100vh", background:C.bg, fontFamily:"'DM Sans','Segoe UI',system-ui,sans-serif", color:C.text, overflow:"hidden" }}>
      {/* SIDEBAR */}
      <div style={{ width:sideOpen?220:64, background:"linear-gradient(180deg,#12151c,#0c0f14)", borderRight:`1px solid ${C.border}`, display:"flex", flexDirection:"column", transition:"width 0.25s", flexShrink:0, overflow:"hidden" }}>
        <div style={{ padding:sideOpen?"18px 16px":"18px 12px", display:"flex", alignItems:"center", gap:10, borderBottom:`1px solid ${C.border}`, minHeight:64 }}>
          <div style={{ width:32, height:32, borderRadius:8, background:"linear-gradient(135deg,#10b981,#059669)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, fontSize:15, fontWeight:800, color:"#fff" }}>Q</div>
          {sideOpen && <div style={{ lineHeight:1.2 }}><div style={{ fontSize:13.5, fontWeight:700 }}>Quantum Fleet</div><div style={{ fontSize:10, color:C.muted }}>ASYAD Operations</div></div>}
        </div>
        <div style={{ padding:"10px 8px", flex:1, display:"flex", flexDirection:"column", gap:2, overflow:"auto" }}>
          {tabs.map(t=>(
            <div key={t.id} style={navItem(tab===t.id)} onClick={()=>{setTab(t.id);setSelVehicle(null)}}>
              <t.icon size={17}/>{sideOpen && t.label}
              {t.id==="compliance" && critViolations>0 && sideOpen && <span style={{ marginLeft:"auto", width:18, height:18, borderRadius:"50%", background:C.red, color:"#fff", fontSize:10, fontWeight:700, display:"flex", alignItems:"center", justifyContent:"center" }}>{critViolations}</span>}
            </div>
          ))}
        </div>
        <div style={{ padding:"10px 8px", borderTop:`1px solid ${C.border}` }}>
          <div style={navItem(false)} onClick={()=>setSideOpen(!sideOpen)}><Menu size={17}/>{sideOpen && "Collapse"}</div>
        </div>
      </div>

      {/* MAIN */}
      <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
        <div style={{ height:54, borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 24px", flexShrink:0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <span style={{ fontSize:15, fontWeight:700 }}>{tabs.find(t=>t.id===tab)?.label}</span>
            <span style={{ fontSize:12, color:C.muted }}>{time.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",second:"2-digit"})} GST</span>
            {critViolations > 0 && <span style={{ ...badge(C.red), cursor:"pointer" }} onClick={()=>setTab("compliance")}>{critViolations} critical violations</span>}
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <div style={{ position:"relative", cursor:"pointer", padding:6 }}>
              <Bell size={16} color={C.subtle}/>
              <span style={{ position:"absolute", top:2, right:2, width:7, height:7, borderRadius:"50%", background:C.red }}/>
            </div>
            <div style={{ width:28, height:28, borderRadius:"50%", background:"linear-gradient(135deg,#10b981,#059669)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:700, color:"#fff" }}>A</div>
          </div>
        </div>
        <div style={{ flex:1, overflow:"auto", padding:"18px 24px 40px" }}><Tab/></div>
      </div>

      {/* VEHICLE DETAIL PANEL */}
      {selVehicle && <VehicleDetailPanel vehicle={selVehicle} onClose={()=>setSelVehicle(null)} onOpenMap={(v)=>{trackOnMap(v); setSelVehicle(null);}}/>}
    </div>
  );
}
