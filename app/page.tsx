"use client"

import { useState, useRef, useEffect } from "react"
import dynamic from "next/dynamic"
import {
  Activity,
  RefreshCw,
  Shield,
  AlertTriangle,
  Server,
  Eye,
  Wifi,
  Video,
  Settings,
  Power,
  Maximize2,
  Globe,
} from "lucide-react"

const HLSPlayer = dynamic(() => import("@/components/hls-player").then((mod) => mod.HLSPlayer), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-slate-900 animate-pulse flex items-center justify-center rounded-lg border border-slate-800">
      <Video className="w-8 h-8 text-slate-700" />
    </div>
  ),
})

const DEMO_STREAM_URL = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8"

const STREAMS = [
  { id: "CAM-01", name: "North Entrance Gate", url: DEMO_STREAM_URL, status: "online" },
  { id: "CAM-02", name: "Perimeter Fence A", url: DEMO_STREAM_URL, status: "online" },
  { id: "CAM-03", name: "Loading Dock B", url: DEMO_STREAM_URL, status: "online" },
  { id: "CAM-04", name: "Server Room Corridor", url: DEMO_STREAM_URL, status: "online" },
  { id: "CAM-05", name: "Parking Lot East", url: DEMO_STREAM_URL, status: "initializing" },
  { id: "CAM-06", name: "Main Lobby", url: DEMO_STREAM_URL, status: "offline" },
]

export default function Dashboard() {
  const [isSyncEnabled, setIsSyncEnabled] = useState(true)
  const videoRefs = useRef<{ [key: string]: HTMLVideoElement | null }>({})
  const [syncStats, setSyncStats] = useState<{ maxDrift: number; masterTime: number }>({ maxDrift: 0, masterTime: 0 })
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    setIsReady(true)
    console.log("[v0] Dashboard mounted")
  }, [])

  const setVideoRef = (id: string, el: HTMLVideoElement | null) => {
    videoRefs.current[id] = el
  }

  useEffect(() => {
    if (!isSyncEnabled) return

    const syncInterval = setInterval(() => {
      const players = Object.values(videoRefs.current).filter((v): v is HTMLVideoElement => v !== null && !v.paused)

      if (players.length < 2) return

      const times = players.map((p) => p.currentTime)
      const avgTime = times.reduce((a, b) => a + b, 0) / times.length
      const maxTime = Math.max(...times)
      const minTime = Math.min(...times)
      const drift = maxTime - minTime

      setSyncStats({ maxDrift: drift, masterTime: avgTime })

      if (drift > 0.5) {
        players.forEach((p) => {
          const diff = p.currentTime - maxTime

          if (Math.abs(diff) > 1.0) {
            p.currentTime = maxTime
          } else if (Math.abs(diff) > 0.2) {
            const newRate = diff < -0.2 ? 1.05 : diff > 0.2 ? 0.95 : 1.0
            if (p.playbackRate !== newRate) p.playbackRate = newRate
          } else {
            if (p.playbackRate !== 1.0) p.playbackRate = 1.0
          }
        })
      }
    }, 1000)

    return () => clearInterval(syncInterval)
  }, [isSyncEnabled])

  const handleResyncAll = () => {
    const players = Object.values(videoRefs.current).filter((v): v is HTMLVideoElement => v !== null)
    const liveEdge = players[0]?.seekable.length ? players[0].seekable.end(0) : 0

    if (liveEdge > 0) {
      players.forEach((p) => {
        p.currentTime = liveEdge - 3
        p.playbackRate = 1.0
        p.play().catch(() => {})
      })
    }
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 font-sans">
      {/* Top Header */}
      <header className="bg-[#1e293b] border-b border-slate-700 px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">AerialGuard</h1>
            <p className="text-xs text-slate-400 uppercase tracking-wider">Traffic Monitoring & PPE Detection System</p>
          </div>
        </div>

        <div className="flex items-center gap-6 text-sm font-medium">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-slate-300">Connected</span>
          </div>
          <div className="flex items-center gap-2">
            <Wifi className="w-4 h-4 text-blue-400" />
            <span className="text-slate-300">MQTT Connected</span>
          </div>
          <div className="px-4 py-1.5 bg-slate-800 rounded-md border border-slate-700 flex items-center gap-2">
            <span className="text-slate-400">Active Drones:</span>
            <span className="text-white font-bold">2</span>
          </div>
          <div className="px-4 py-1.5 bg-slate-800 rounded-md border border-slate-700 flex items-center gap-2">
            <span className="text-slate-400">Total Violations:</span>
            <span className="text-rose-500 font-bold">1,248</span>
          </div>
        </div>
      </header>

      <main className="p-6 max-w-[1920px] mx-auto space-y-8">
        {/* System Overview Section */}
        <section className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-400" />
              System Overview
            </h2>
            <button className="text-sm bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-md font-medium transition-colors shadow-sm">
              Manage Cameras
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <OverviewCard icon={Eye} label="Active Cameras" value="6" subtext="Operating normally" color="emerald" />
            <OverviewCard
              icon={AlertTriangle}
              label="Active Alerts"
              value="2"
              subtext="Requires attention"
              color="rose"
            />
            <OverviewCard icon={Server} label="Total Cameras" value="12" subtext="4 zones monitored" color="blue" />
          </div>

          {/* Alert Banner */}
          <div className="bg-rose-500/10 border border-rose-500/20 rounded-lg p-4 flex items-center justify-between animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-rose-500/20 rounded-full">
                <AlertTriangle className="w-5 h-5 text-rose-500" />
              </div>
              <div>
                <p className="text-white font-medium">High Priority Alert</p>
                <p className="text-sm text-rose-200">2 cameras are reporting safety violations in Zone B.</p>
              </div>
            </div>
            <button className="text-sm bg-rose-600 hover:bg-rose-500 text-white px-4 py-2 rounded-md font-medium transition-colors">
              View Details
            </button>
          </div>
        </section>

        {/* CCTV Monitoring Wall Section */}
        <section className="space-y-4">
          <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4 pb-2 border-b border-slate-800">
            <div>
              <h2 className="text-lg font-semibold text-white">CCTV Monitoring Wall</h2>
              <p className="text-sm text-slate-400">Managing 6 active feeds with real-time sync</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsSyncEnabled(!isSyncEnabled)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all border ${
                  isSyncEnabled
                    ? "bg-purple-500/10 border-purple-500/50 text-purple-400"
                    : "bg-slate-800 border-slate-700 text-slate-400"
                }`}
              >
                {isSyncEnabled ? "Sync Enabled" : "Sync Disabled"}
              </button>
              <button className="px-4 py-2 bg-blue-600/10 border border-blue-600/50 text-blue-400 rounded-md text-sm font-medium hover:bg-blue-600/20 transition-colors">
                Force AI Mode
              </button>
              <button
                onClick={handleResyncAll}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md text-sm font-medium transition-colors flex items-center gap-2 shadow-lg shadow-emerald-900/20"
              >
                <RefreshCw className="w-4 h-4" />
                Retry All Feeds
              </button>
            </div>
          </div>

          {/* Status Cards Row */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <StatusCard title="Cameras Online" value="4" total="6" color="emerald" />
            <StatusCard title="Offline" value="1" total="6" color="rose" />
            <StatusCard title="Total Violations" value="124" color="orange" />
            <StatusCard title="AI Processed" value="6" unit="feeds" color="blue" />
            <StatusCard title="Live Slots" value="6" total="8" color="purple" />
          </div>

          {/* Video Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 bg-[#1e293b] p-6 rounded-xl border border-slate-800 shadow-2xl">
            {STREAMS.map((stream, idx) => (
              <div
                key={stream.id}
                className="bg-slate-900 rounded-lg overflow-hidden border border-slate-700 shadow-lg hover:border-blue-500/50 transition-colors group"
              >
                {/* Video Header Overlay */}
                <div className="bg-slate-800/50 px-4 py-2 flex justify-between items-center border-b border-slate-700/50">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-2 h-2 rounded-full ${stream.status === "online" ? "bg-emerald-500" : "bg-rose-500"}`}
                    ></div>
                    <span className="text-xs font-bold text-white tracking-wide">{stream.id}</span>
                  </div>
                  <div className="flex gap-2">
                    <Maximize2 className="w-4 h-4 text-slate-400 hover:text-white cursor-pointer" />
                    <Settings className="w-4 h-4 text-slate-400 hover:text-white cursor-pointer" />
                  </div>
                </div>

                {/* Video Player Container */}
                <div className="relative aspect-video bg-black group-hover:bg-slate-950 transition-colors">
                  {stream.status === "online" || stream.status === "initializing" ? (
                    <HLSPlayer
                      id={stream.id}
                      src={stream.url}
                      ref={(el) => setVideoRef(stream.id, el)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 gap-2">
                      <Power className="w-8 h-8" />
                      <span className="text-sm font-medium">Signal Lost</span>
                    </div>
                  )}

                  {/* Sync Drift Indicator (Debug Overlay) */}
                  {isSyncEnabled && stream.status === "online" && (
                    <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-md text-[10px] px-2 py-1 rounded text-slate-300 font-mono border border-white/10">
                      Drift: {syncStats.maxDrift.toFixed(3)}s
                    </div>
                  )}
                </div>

                {/* Video Footer Controls */}
                <div className="p-3 bg-slate-800 border-t border-slate-700 flex justify-between items-center">
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-white">{stream.name}</span>
                    <span className="text-[10px] text-slate-400 font-mono">rtsp://10.0.0.{10 + idx}:8554/live</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="p-1.5 hover:bg-slate-700 rounded-md text-slate-400 hover:text-white transition-colors">
                      <RefreshCw className="w-4 h-4" />
                    </button>
                    <div className="px-2 py-1 rounded bg-slate-700 text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                      {stream.status}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer Status Bar */}
      <footer className="mt-12 bg-[#1e293b] border-t border-slate-800">
        <div className="px-6 py-3 bg-slate-900 border-b border-slate-800 flex justify-between items-center text-xs text-slate-400">
          <div className="flex gap-6">
            <span>
              Stream Capacity: <strong className="text-white">6/8</strong> slots used
            </span>
            <span className="flex items-center gap-1">
              <Wifi className="w-3 h-3 text-emerald-500" /> MQTT: Connected
            </span>
          </div>
          <div className="font-mono">Protocols: WebRTC / HLS / MJPEG</div>
        </div>

        <div className="p-8 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
          <div className="space-y-4">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-500" /> System Status
            </h3>
            <div className="space-y-2 text-slate-400">
              <div className="flex justify-between">
                <span>Uptime</span>
                <span className="text-white">14d 2h 12m</span>
              </div>
              <div className="flex justify-between">
                <span>CPU Usage</span>
                <span className="text-emerald-400">24%</span>
              </div>
              <div className="flex justify-between">
                <span>Memory</span>
                <span className="text-blue-400">4.2GB / 16GB</span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Eye className="w-4 h-4 text-emerald-500" /> Detection Stats
            </h3>
            <div className="space-y-2 text-slate-400">
              <div className="flex justify-between">
                <span>People Count</span>
                <span className="text-white">42</span>
              </div>
              <div className="flex justify-between">
                <span>PPE Violations</span>
                <span className="text-rose-400">3</span>
              </div>
              <div className="flex justify-between">
                <span>Vehicles</span>
                <span className="text-white">12</span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-purple-500" /> Fleet Management
            </h3>
            <div className="space-y-2 text-slate-400">
              <div className="flex justify-between">
                <span>Active Drones</span>
                <span className="text-white">2</span>
              </div>
              <div className="flex justify-between">
                <span>Charging</span>
                <span className="text-orange-400">1</span>
              </div>
              <div className="flex justify-between">
                <span>Maintenance</span>
                <span className="text-slate-500">0</span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-slate-500" /> Contact & Support
            </h3>
            <div className="space-y-2 text-slate-400">
              <p>Technical Support: +1 (555) 0123-456</p>
              <p>Email: support@aerialguard.sys</p>
              <p className="text-xs mt-4 text-slate-600">v2.4.0-stable • Build 20240521</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

// Helper Components for clean JSX

function OverviewCard({
  icon: Icon,
  label,
  value,
  subtext,
  color,
}: {
  icon: any
  label: string
  value: string
  subtext: string
  color: "emerald" | "rose" | "blue"
}) {
  const colors = {
    emerald: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    rose: "bg-rose-500/10 text-rose-500 border-rose-500/20",
    blue: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  }

  return (
    <div className="bg-[#1e293b] p-4 rounded-lg border border-slate-800 flex items-center gap-4 shadow-sm hover:border-slate-600 transition-colors">
      <div className={`p-3 rounded-lg ${colors[color]} border`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-slate-400 text-sm font-medium">{label}</p>
        <p className="text-2xl font-bold text-white">{value}</p>
        <p className="text-xs text-slate-500 mt-0.5">{subtext}</p>
      </div>
    </div>
  )
}

function StatusCard({
  title,
  value,
  total,
  unit,
  color,
}: {
  title: string
  value: string
  total?: string
  unit?: string
  color: "emerald" | "rose" | "orange" | "blue" | "purple"
}) {
  const borderColors = {
    emerald: "border-t-emerald-500",
    rose: "border-t-rose-500",
    orange: "border-t-orange-500",
    blue: "border-t-blue-500",
    purple: "border-t-purple-500",
  }

  const textColors = {
    emerald: "text-emerald-400",
    rose: "text-rose-400",
    orange: "text-orange-400",
    blue: "text-blue-400",
    purple: "text-purple-400",
  }

  return (
    <div className={`bg-[#1e293b] p-4 rounded-lg border border-slate-800 border-t-4 ${borderColors[color]} shadow-sm`}>
      <p className="text-slate-400 text-xs uppercase font-bold tracking-wider mb-1">{title}</p>
      <div className="flex items-baseline gap-1">
        <span className={`text-2xl font-bold ${textColors[color]}`}>{value}</span>
        {total && <span className="text-slate-500 text-sm">/ {total}</span>}
        {unit && <span className="text-slate-500 text-sm">{unit}</span>}
      </div>
    </div>
  )
}
