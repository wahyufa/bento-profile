# Builds the clean version of the prototypes into ..\clean from the working files.
# Clean = only the new UI/UX: no notes about what changed, no demo controls except the Current / Enhanced switch.
# Run again after editing any source prototype:  powershell -ExecutionPolicy Bypass -File tools\build-clean.ps1
#
# -Handover builds ..\handover instead: the version for IT to implement.
#   Locked to the Enhanced design (no Current / Enhanced switch, ?mode=old ignored), no prototype bar,
#   no team feedback form, no AI demo player, and it adds the admin (authoring v3) as admin.html.
#   powershell -ExecutionPolicy Bypass -File tools\build-clean.ps1 -Handover
param([switch]$Handover)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$out  = Join-Path $root ($(if ($Handover) { 'handover' } else { 'clean' }))
New-Item -ItemType Directory -Force -Path $out | Out-Null
$enc = New-Object System.Text.UTF8Encoding $false

# source file -> clean file name (the all-courses page becomes the entry point)
if ($Handover) {
  $map = [ordered]@{
    'atlas-courses-prototype.html'       = 'index.html'
    'atlas-course-page-prototype.html'   = 'course.html'
    'atlas-lesson-blocks-prototype.html' = 'lesson.html'
    'atlas-authoring-v3-prototype.html'  = 'admin.html'
  }
} else {
  $map = [ordered]@{
    'atlas-courses-prototype.html'       = 'index.html'
    'atlas-course-page-prototype.html'   = 'course.html'
    'atlas-lesson-blocks-prototype.html' = 'lesson.html'
    'atlas-feedback-prototype.html'      = 'feedback.html'
  }
}
$neutralToast = 'Not available in this preview'

foreach ($src in $map.Keys) {
  $t = [IO.File]::ReadAllText((Join-Path $root $src), $enc)
  $report = @()

  function Apply([string]$name, [string]$pattern, [string]$replacement) {
    $before = $script:t
    $script:t = [regex]::Replace($script:t, $pattern, $replacement, [System.Text.RegularExpressions.RegexOptions]::Singleline)
    if ($script:t -ne $before) { $script:report += $name }
  }

  # 1. Links between the pages follow the clean file names
  foreach ($k in $map.Keys) { $t = $t.Replace($k, $map[$k]) }

  # 2. Page titles without the word "Prototype"
  Apply 'titles' 'ATLAS (All Courses|Course Page|Lesson Blocks|Feedback) Prototype' 'ATLAS Learn'

  # 3. The top bar keeps only the Current / Enhanced switch
  Apply 'progress switch' '\s*<div class="seg" role="group" aria-label="[^"]*[Pp]rogress">.*?</div>' ''
  Apply 'lesson switch'   '\s*<div class="seg" role="group" aria-label="Lesson">.*?</div>' ''
  Apply 'reset button'    '<button class="seg" id="resetBtn"[^>]*>Reset progress</button>' '<button id="resetBtn" type="button" hidden style="display:none">Reset progress</button>'

  # 4. Notes and labels that explain the current layout
  Apply 'current-layout labels' '<span class="legacy-tag">[^<]*</span>' ''
  Apply 'courses note'    "h \+= '<div class=""cur-note"">.*?</ul></div></div>';" "h += '</div>';"
  Apply 'course page note' "'<p class=""cur-note"">.*?</p></div>';" "'</div>';"

  # 5. Toasts that describe the prototype itself
  Apply 'attribute toasts' 'data-toast="[^"]*(in production|not part of)[^"]*"' ('data-toast="' + $neutralToast + '"')
  Apply 'persona note'     ' Saved in this browser only in the prototype\.' ''
  Apply 'script toasts'    "toast\('[^']*(as in production|\(prototype\))[^']*'\)" ("toast('" + $neutralToast + "')")
  Apply 'lesson toasts'    " is not part of this prototype" " is not available in this preview"

  # 6. A fresh walkthrough in every browser session: keep lesson progress in sessionStorage.
  #    The admin prototype's saved course stays in localStorage, so edits made in the admin still show here.
  if ($src -eq 'atlas-lesson-blocks-prototype.html') { Apply 'session storage' "localStorage(?!\.getItem\('atlas-admin-proto-v2'\))" 'sessionStorage' }
  #    The course list and course page read the sample course's progress from the same place
  Apply 'sample progress' "localStorage(\.getItem\([^)]*:atlas-proto-done'\))" 'sessionStorage$1'

  # 6b. Shared files (sample course data, images) live one folder up
  Apply 'asset paths' 'src="assets/' 'src="../assets/'

  # H. Handover only. Every rule here must match, so a change in a source file stops the build
  #    instead of quietly leaving prototype parts in the version IT receives.
  if ($Handover) {
    function Require([string]$name, [string]$pattern, [string]$replacement) {
      $before = $script:t
      Apply $name $pattern $replacement
      if ($script:t -eq $before) { throw "handover: rule '$name' matched nothing in $src (did the source change?)" }
    }
    $isAdmin = $src -eq 'atlas-authoring-v3-prototype.html'

    # H1. No prototype bar: it only held the Current / Enhanced switch (and, in the admin, demo links).
    #     The lesson keeps its hidden reset button because its script still binds to it.
    if ($isAdmin) {
      Require 'prototype bar' '\s*<div class="proto">.*?(?=<div class="shell">)' "`n`n"
    } else {
      Require 'prototype bar' '(<!-- Prototype controls -->\s*)?<div class="proto">\s*<b>Prototype</b>\s*<div class="seg" role="group" aria-label="Layout version">.*?</div>\s*(<button id="resetBtn"[^>]*>Reset progress</button>)?\s*</div>' '$2'
    }
    Require 'bar height' '--proto-h: 48px' '--proto-h: 0px'

    #     Images named in the sample course data (e.g. its cover) resolve one folder up, as they do in clean/
    if ($src -in 'atlas-courses-prototype.html', 'atlas-course-page-prototype.html') {
      Require 'asset folder check' '!/\\/clean\\//\.test' '!/\/(clean|handover)\//.test'
    }

    # H2. Locked to Enhanced: ?mode=old no longer switches to the current layout
    Require 'mode lock' "if \(q\.get\('mode'\) === 'old'( \|\| q\.get\('mode'\) === 'new')?\)" 'if (false)'

    # H3. Toasts that name parts the prototype does not build
    Apply 'preview toasts' "'[^'`"]*\(not part of this preview\)'" ("'" + $neutralToast + "'")

    # H4. Team feedback form (Supabase) for the sample course review
    if ($src -eq 'atlas-courses-prototype.html') {
      Require 'feedback strip' 'function feedbackStrip\(\) \{.*?\n  \}' "function feedbackStrip() { return ''; }"
    }
    if ($src -eq 'atlas-lesson-blocks-prototype.html') {
      Require 'feedback dialog'   '\s*<!-- Course feedback .*?</dialog>' ''
      Require 'feedback script'   '\s*<script src="(\.\./)?assets/feedback/feedback\.js"></script>' ''
      Require 'feedback listener' "\`$\('#fbDialog'\)\.addEventListener\('click', function \(e\) \{.*?\}\);" ''
      Require 'feedback outline link' "\s*// Team review of the sample course: a quiet way.*?insertAdjacentElement\('afterend', feedbackLink\);" ''
      Require 'task saved note' ' ?Saved in this browser only in the prototype\.' ''
      Require 'feedback on complete' '<button class="btn" type="button" data-qz="back-course">Back to course</button><button class="btn primary" type="button" data-qz="feedback">Give feedback</button>' '<button class="btn primary" type="button" data-qz="back-course">Back to course</button>'
    }

    # H5. Admin: no AI demo player (a presentation tool; the AI flows themselves stay) and no prototype wording
    if ($isAdmin) {
      Require 'admin title'     '<title>ATLAS Authoring v3 Prototype</title>' '<title>ATLAS Admin</title>'
      #   Course covers saved as 'assets/...' resolve one folder up (same rule as the learner pages)
      Require 'cover path'      ([regex]::Escape("<img src=`"' + esc(c.src) + '`""))("<img src=`"' + esc(/^(data:|https?:|\/|\.\.\/)/.test(c.src) ? c.src : '../' + c.src) + '`"")
      Require 'demo off'        "var DEMO = new URLSearchParams\(location\.search\)\.get\('demo'\) === 'ai';" 'var DEMO = false;'
      Require 'demo player'     '\s*<script>\s*// =+\s*// AI DEMO .*?</script>' ''
      Require 'publish toast'   ' \(not really: this is a prototype\)' ''
      Require 'course toast'    "'Only Digital Marketing and your new course are built in this prototype\.'" ("'" + $neutralToast + "'")
      Require 'one-draft note'  'This prototype keeps one new course\. ' ''
    }
  }

  # 7. The Current / Enhanced choice follows the learner from page to page (runs before the page script reads the URL)
  #    Not in the handover: it has no switch.
  if (-not $Handover) {
  $carry = @'
<script>
/* Keep the Current / Enhanced choice when moving between pages. */
(function () {
  try {
    var p = new URLSearchParams(location.search), saved = sessionStorage.getItem('atlas-mode');
    if (!p.get('mode') && saved) { p.set('mode', saved); history.replaceState(null, '', location.pathname + '?' + p.toString() + location.hash); }
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-mode]'); if (b) sessionStorage.setItem('atlas-mode', b.dataset.mode); });
  } catch (e) { /* storage unavailable: every page simply uses its default */ }
})();
</script>

'@
  $at = $t.IndexOf("`n<script>`n")
  if ($at -lt 0) { throw "no main <script> found in $src" }
  $t = $t.Insert($at + 1, $carry.Replace("`r`n", "`n"))
  $report += 'mode carry-over'
  }

  [IO.File]::WriteAllText((Join-Path $out $map[$src]), $t, $enc)
  '{0,-38} -> {1}\{2,-12} {3,4} KB   [{4}]' -f $src, (Split-Path -Leaf $out), $map[$src], [math]::Round((Get-Item (Join-Path $out $map[$src])).Length / 1KB), ($report -join ', ')
}
