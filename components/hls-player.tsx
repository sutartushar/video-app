"use client"

import React, { useEffect, useRef, useState } from "react"
import { Play, Pause, RefreshCw, AlertCircle, Loader2 } from "lucide-react"
import type HlsType from "hls.js"

interface HLSPlayerProps {
  src: string
  className?: string
  id: string
  onTimeUpdate?: (id: string, time: number) => void
  onError?: (id: string, error: any) => void
  autoPlay?: boolean
  muted?: boolean
  targetLatency?: number
}

export const HLSPlayer = React.forwardRef<HTMLVideoElement, HLSPlayerProps>(
  ({ src, className = "", id, onTimeUpdate, onError, autoPlay = true, muted = true, targetLatency = 3 }, ref) => {
    const videoRef = useRef<HTMLVideoElement | null>(null)
    const hlsRef = useRef<HlsType | null>(null)
    const [isPlaying, setIsPlaying] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [stats, setStats] = useState({ latency: 0, buffer: 0 })
    const [isLoading, setIsLoading] = useState(true)
    const [isMounted, setIsMounted] = useState(false)

    useEffect(() => {
      setIsMounted(true)
    }, [])

    const setRefs = (element: HTMLVideoElement | null) => {
      videoRef.current = element
      if (typeof ref === "function") {
        ref(element)
      } else if (ref) {
        ref.current = element
      }
    }

    useEffect(() => {
      const video = videoRef.current
      if (!video || !isMounted) return

      let hlsInstance: HlsType | null = null

      const initPlayer = async () => {
        setIsLoading(true)
        try {
          const HlsModule = (await import("hls.js")).default

          if (HlsModule.isSupported()) {
            const hls = new HlsModule({
              enableWorker: true,
              lowLatencyMode: true,
              backBufferLength: 90,
              liveSyncDurationCount: targetLatency,
            })

            hlsInstance = hls
            hlsRef.current = hls
            hls.loadSource(src)
            hls.attachMedia(video)

            hls.on(HlsModule.Events.MANIFEST_PARSED, () => {
              setIsLoading(false)
              if (autoPlay) {
                video.play().catch((e) => console.log("[v0] Autoplay blocked", e))
              }
            })

            hls.on(HlsModule.Events.ERROR, (event, data) => {
              if (data.fatal) {
                console.error("[v0] HLS Fatal Error:", data)
                setError(`Fatal error: ${data.type}`)
                setIsLoading(false) // Stop loading on error
                if (onError) onError(id, data)
                switch (data.type) {
                  case HlsModule.ErrorTypes.NETWORK_ERROR:
                    hls.startLoad()
                    break
                  case HlsModule.ErrorTypes.MEDIA_ERROR:
                    hls.recoverMediaError()
                    break
                  default:
                    hls.destroy()
                    break
                }
              }
            })
          } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
            video.src = src
            video.addEventListener("loadedmetadata", () => {
              setIsLoading(false)
              if (autoPlay) {
                video.play().catch((e) => console.log("[v0] Autoplay blocked", e))
              }
            })
          }
        } catch (err) {
          console.error("[v0] Failed to load HLS:", err)
          setError("Failed to load player")
          setIsLoading(false)
        }
      }

      initPlayer()

      return () => {
        if (hlsInstance) {
          hlsInstance.destroy()
        }
      }
    }, [src, autoPlay, id, targetLatency, onError, isMounted])

    const togglePlay = () => {
      if (videoRef.current) {
        if (isPlaying) videoRef.current.pause()
        else videoRef.current.play()
      }
    }

    const reload = () => {
      if (hlsRef.current) {
        hlsRef.current.stopLoad()
        hlsRef.current.startLoad()
        if (typeof hlsRef.current.recoverMediaError === "function") {
          hlsRef.current.recoverMediaError()
        }
      }
    }

    useEffect(() => {
      const video = videoRef.current
      if (!video) return

      const handleTimeUpdate = () => {
        if (onTimeUpdate) onTimeUpdate(id, video.currentTime)

        if (hlsRef.current) {
          setStats({
            latency: hlsRef.current.latency || 0,
            buffer: video.buffered.length ? video.buffered.end(video.buffered.length - 1) - video.currentTime : 0,
          })
        }
      }

      const handlePlay = () => setIsPlaying(true)
      const handlePause = () => setIsPlaying(false)

      video.addEventListener("timeupdate", handleTimeUpdate)
      video.addEventListener("play", handlePlay)
      video.addEventListener("pause", handlePause)

      return () => {
        video.removeEventListener("timeupdate", handleTimeUpdate)
        video.removeEventListener("play", handlePlay)
        video.removeEventListener("pause", handlePause)
      }
    }, [id, onTimeUpdate])

    return (
      <div className={`relative bg-black overflow-hidden ${className}`}>
        {!isMounted && (
          <div className="absolute inset-0 flex items-center justify-center text-white/50">Initializing...</div>
        )}

        <video ref={setRefs} className="w-full h-full object-cover" muted={muted} playsInline />

        {isMounted && isLoading && !error && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50 z-10 backdrop-blur-sm">
            <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20">
            <AlertCircle className="w-8 h-8 text-red-500 mb-2" />
            <span className="text-red-400 text-xs">{error}</span>
          </div>
        )}

        {!isLoading && !error && (
          <div className="absolute top-3 left-3 px-2 py-0.5 bg-red-600/90 rounded text-[10px] font-bold text-white uppercase tracking-wider shadow-sm flex items-center gap-1 z-10 pointer-events-none">
            <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            Live
          </div>
        )}

        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-4 pointer-events-none">
          <div className="flex justify-between items-start">
            <span className="bg-black/60 text-white text-xs px-2 py-1 rounded font-mono">{id}</span>
            {error && <AlertCircle className="text-red-500 w-5 h-5" />}
          </div>

          <div className="flex justify-between items-end pointer-events-auto">
            <div className="text-xs text-white/80 font-mono space-y-1">
              <div>Lat: {stats.latency.toFixed(2)}s</div>
              <div>Buf: {stats.buffer.toFixed(2)}s</div>
            </div>

            <div className="flex gap-2">
              <button onClick={reload} className="p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition">
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={togglePlay}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  },
)

HLSPlayer.displayName = "HLSPlayer"
