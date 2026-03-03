/**
 * FIXED LAYOUT STRUCTURE — page.tsx
 * 
 * Replace only the className values marked with ← FIXED
 * Everything else (event handlers, state, logic) stays identical.
 */

// ── RETURN JSX STRUCTURE (layout skeleton) ────────────────────

return (
  <>
    {/* Keep your <style jsx global> block unchanged */}

    {/* ← FIXED #1: h-screen + flex flex-col + overflow-hidden */}
    <div className="h-screen bg-neutral-950 text-neutral-200 flex flex-col overflow-hidden">

      {/* Header — stays the same, it's naturally fixed-height */}
      <header className="sticky top-0 z-50 bg-neutral-900/95 backdrop-blur-sm border-b border-neutral-800">
        {/* ... header content unchanged ... */}
      </header>

      {/* ← FIXED #2: flex-1 min-h-0 overflow-hidden flex flex-col (no mb-8) */}
      <main className="flex-1 min-h-0 overflow-hidden p-2 md:p-3 flex flex-col">

        {/* Mobile sidebar, QR modal etc. — unchanged */}

        {/* ← FIXED #3: flex flex-col flex-1 min-h-0 (was grid) */}
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">

          {/* ← FIXED #4: flex flex-1 min-h-0 (was col-span-3 div) */}
          <div className="flex flex-1 min-h-0 overflow-hidden">

            {/* ══ TERMINAL BRANCH ══════════════════════════════════ */}
            {showTerminal ? (
              /* ← FIXED #5: flex flex-col flex-1 min-h-0 */
              <div className="flex flex-col flex-1 min-h-0 rounded-xl bg-black overflow-hidden border border-gray-800">

                {/* Terminal header bar — unchanged */}
                <div className="px-4 py-2 bg-neutral-900 flex items-center justify-between">
                  {/* ... buttons ... */}
                </div>

                {/* ← FIXED #6: flex-1 min-h-0 (was h-[calc(89vh-120px)]) */}
                <div
                  ref={terminalContainerRef}
                  className="flex-1 min-h-0 overflow-y-auto custom-scrollbar bg-black p-4 font-mono text-sm"
                >
                  {/* terminal log entries */}
                </div>

                {/* Terminal footer bar — unchanged */}
                <div className="bg-neutral-900 px-2 py-1 flex items-center justify-between">
                  {/* ... */}
                </div>
              </div>

            ) : (
              /* ══ VIDEO BRANCH ════════════════════════════════════ */

              {/* ← FIXED #7: flex flex-1 min-h-0 gap-2 overflow-hidden (was empty <div>) */ }
              < div className="flex flex-1 min-h-0 gap-2 overflow-hidden">

            {/* ── VIDEO CARD ─────────────────────────────────── */}
            {/* ← FIXED #8: flex-1 flex flex-col min-h-0 overflow-hidden */}
            <div className="flex-1 bg-[#0A0B0D] rounded-xl flex flex-col min-h-0 overflow-hidden border border-white/10 shadow-xl group">

              {/* Video header bar (14px tall) — unchanged */}
              <div className="h-14 bg-[#16181D]/80 backdrop-blur-md px-6 flex items-center justify-between border-b border-white/5 z-20 rounded-t-xl">
                {/* ... all toolbar buttons unchanged ... */}
              </div>

              {/* ← FIXED #9: flex-1 min-h-0 (was aspect-video / h-[60vh]) */}
              <div
                ref={containerRef}
                className="relative bg-black flex-1 min-h-0"
              >
                {/* All video sources (oak img, video, camera, remote img) — unchanged */}
                {/* ROI canvas — unchanged */}
                {/* Overlays (recording indicator, backend status, etc.) — unchanged */}
              </div>

              {/* Video controls bar — unchanged */}
              <div className="px-4 py-3 bg-neutral-900 rounded-b-xl flex items-center justify-between">
                {/* ... controls ... */}
              </div>

            </div>
            {/* ── END VIDEO CARD ─────────────────────────────── */}

            {/* ── INSTRUCTIONS PANEL (side-by-side with video) ─ */}
            <AnimatePresence>
              {showInstructions && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  {/* ← FIXED #10: w-80 flex-shrink-0 min-h-0 (was w-[40vw] h-[76vh]) */}
                  className="w-80 bg-[#0A0B0D] border border-white/10 rounded-xl shadow-xl flex flex-col min-h-0 overflow-hidden flex-shrink-0"
                >
                  {/* Panel header */}
                  <div className="px-6 py-3 bg-[#16181D] rounded-t-xl border-b border-white/5 flex items-center justify-between">
                    {/* ... */}
                  </div>

                  {/* Scrollable content — fills remaining height automatically */}
                  <div className="flex-1 pl-10 p-5 overflow-y-auto text-xs space-y-1 custom-scrollbar">
                    {/* ... instruction content ... */}
                  </div>

                  {/* Panel footer */}
                  <div className="px-6 py-2 bg-[#16181D] border-t border-white/5 rounded-b-xl flex items-center justify-between">
                    {/* ... close button ... */}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            {/* ── END INSTRUCTIONS PANEL ─────────────────────── */}

          </div>
              /* ── END VIDEO BRANCH ──────────────────────────────── */
            )}

        </div>
        {/* END FIXED #4 */}
    </div>
    {/* END FIXED #3 */}
  </main >
    {/* END FIXED #2 */ }

{/* Status bar — KEEP as-is (it's already position:fixed) */ }
{
  !isMobile && (
    <div className="fixed bottom-0 left-0 right-0 bg-neutral-900 border-t border-neutral-800 px-4 py-2 text-xs">
      {/* ... status bar content unchanged ... */}
    </div>
  )
}

{/* Mobile bottom nav — KEEP as-is */ }
{
  isMobile && !showTerminal && (
    <div className="fixed bottom-0 left-0 right-0 bg-neutral-900 border-t border-neutral-800 px-2 py-2">
      {/* ... mobile nav unchanged ... */}
    </div>
  )
}

    </div >
  {/* END FIXED #1 */ }
  </>
);

/**
 * ════════════════════════════════════════════════════════════
 * QUICK REFERENCE: The 10 className changes
 * ════════════════════════════════════════════════════════════
 *
 *  #  | Element                | Remove                    | Add
 * ----|------------------------|---------------------------|--------------------------------
 *  1  | Root <div>             | min-h-screen              | h-screen flex flex-col overflow-hidden
 *  2  | <main>                 | mb-8                      | flex-1 min-h-0 flex flex-col
 *  3  | Outer grid div         | grid grid-cols-* h-full   | flex flex-col flex-1 min-h-0
 *  4  | Col wrapper div        | col-span-* classes        | flex flex-1 min-h-0
 *  5  | Terminal card          | (no flex classes)         | flex flex-col flex-1 min-h-0
 *  6  | Terminal scroll div    | h-[calc(89vh-120px)]      | flex-1 min-h-0
 *  7  | Video outer wrapper    | (empty className)         | flex flex-1 min-h-0 gap-2
 *  8  | Video card             | (relative + loose spaces) | flex-1 flex flex-col min-h-0
 *  9  | Video container        | aspect-video / h-[60vh]   | flex-1 min-h-0
 * 10  | Instructions panel     | w-[40vw] h-[76vh]         | w-80 flex-shrink-0 min-h-0
 *
 * ════════════════════════════════════════════════════════════
 * BEHAVIOR AFTER FIX
 * ════════════════════════════════════════════════════════════
 *
 * • Page is exactly 100vh — no scrollbar, no overflow
 * • Video fills all available space (height adapts to window)
 * • Instructions panel slides in beside video (not on top of it)
 * • Terminal fills its container without overflow
 * • Works on mobile, tablet, desktop — all via flex, no calc()
 */


<div className="flex items-center space-x-2">
  <div className={`w-2 h-2 rounded-full ${inputSource === 'oak' ?
    (isOakStreaming ? 'bg-green-500' : 'bg-red-500') :
    inputSource === 'camera' ?
      (currentCameraStream ? 'bg-green-500' : 'bg-red-500') :
      inputSource === 'remote' ?
        (remoteCameraStatus === 'connected' ? 'bg-green-500' : remoteCameraStatus === 'connecting' ? 'bg-yellow-500' : 'bg-red-500') :
        (isPlaying ? 'bg-green-500' : 'bg-yellow-500')
    }`} />
  <span className="text-sm truncate max-w-[150px] md:max-w-none">
    {inputSource === 'upload' && videoFile ? videoFile.name :
      inputSource === 'camera' ? `Live Camera` :
        inputSource === 'oak' ? 'OAK Camera' :
          inputSource === 'remote' ? `Remote Camera ${remoteCameraStatus === 'connected' ? '(Connected)' : '(Disconnected)'}` :
            'Upload Video'}
    {backendExtractionMode && ' (Backend Processing)'}
  </span>
  <span className="text-xs text-neutral-500 hidden md:inline">
    • {videoDimensions.width}x{videoDimensions.height}
    {backendExtractionMode && ' • Backend Mode'}
  </span>
</div>



