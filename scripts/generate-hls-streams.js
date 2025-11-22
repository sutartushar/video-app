
const ffmpeg = require("fluent-ffmpeg")
const path = require("path")
const fs = require("fs")

const RTSP_SOURCE = "rtsp://13.60.76.79:8554/live"
const OUTPUT_DIR = path.join(__dirname, "../public/hls")
const NUM_VARIANTS = 6

try {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true })
  }
} catch (err) {
  console.error("\n⚠️  ERROR: Could not create output directory.")
  console.error(`   Reason: ${err.message}`)
  console.error("   This script is intended to be run LOCALLY to generate HLS segments.")
  console.error("   If you are running this in a cloud sandbox (like v0), file system access is restricted.")
  console.error("   The UI will default to using public demo streams in the preview.\n")
  process.exit(0) // Exit gracefully
}

console.log(`Starting HLS Generation Pipeline from: ${RTSP_SOURCE}`)


function startTranscode(index) {
  const outputPath = path.join(OUTPUT_DIR, `stream_${index}.m3u8`)

  console.log(`[Stream ${index}] Starting transcoding to ${outputPath}`)

  ffmpeg(RTSP_SOURCE)
    .addOptions([
      "-c:v copy", 
      "-c:a aac", 
      "-hls_time 2", 
      "-hls_list_size 5", 
      "-hls_flags delete_segments+append_list", 
      "-f hls", 
    ])
    .output(outputPath)
    .on("start", (cmd) => {
      console.log(`[Stream ${index}] FFmpeg process started`)
    })
    .on("error", (err) => {
      console.error(`[Stream ${index}] Error:`, err.message)
     
    })
    .on("end", () => {
      console.log(`[Stream ${index}] Stream ended`)
    })
    .run()
}


for (let i = 1; i <= NUM_VARIANTS; i++) {
  startTranscode(i)
}

console.log(`
----------------------------------------------------------------
PIPELINE RUNNING
----------------------------------------------------------------
Stream URLs (when served via Next.js public folder):
1. http://localhost:3000/hls/stream_1.m3u8
2. http://localhost:3000/hls/stream_2.m3u8
...
6. http://localhost:3000/hls/stream_6.m3u8

NOTE: You must run the Next.js dev server to access these URLs.
----------------------------------------------------------------
`)
