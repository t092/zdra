#!/usr/bin/env pwsh
# verify-sprite-integration.ps1 — Check BOSS sprite integration completeness
param([string]$ProjectRoot = ".")

$errors = 0
$warnings = 0

function Check($label, $condition) {
  if ($condition) { Write-Host "  [OK] $label" -ForegroundColor Green }
  else { Write-Host "  [FAIL] $label" -ForegroundColor Red; $script:errors++ }
}

function Warn($label, $condition) {
  if ($condition) { Write-Host "  [WARN] $label" -ForegroundColor Yellow; $script:warnings++ }
}

Write-Host "=== BOSS Sprite Integration Verification ===" -ForegroundColor Cyan
Write-Host "Project: $ProjectRoot`n"

# 1. Sprite sheet file exists
Write-Host "1. Sprite Sheet Files" -ForegroundColor White
Check "PIC/BOSSN.png exists" (Test-Path "$ProjectRoot/PIC/BOSSN.png")
Check "PIC/BOSSL.png exists" (Test-Path "$ProjectRoot/PIC/BOSSL.png")

# 2. game.html inline code
Write-Host "`n2. game.html Inline Code" -ForegroundColor White
$gameHtml = Get-Content "$ProjectRoot/game.html" -Raw -ErrorAction SilentlyContinue
if ($gameHtml) {
  Check "bossImg declared" ($gameHtml -match 'let bossImg')
  Check "BOSS_FRAME_W defined" ($gameHtml -match 'BOSS_FRAME_W\s*=\s*192')
  Check "BOSS_FRAME_H defined" ($gameHtml -match 'BOSS_FRAME_H\s*=\s*192')
  Check "BOSS_FRAMES_PER_ROW defined" ($gameHtml -match 'BOSS_FRAMES_PER_ROW')
  Check "loadBossImage() function" ($gameHtml -match 'function loadBossImage')
  Check "loadBossImage() called" ($gameHtml -match 'loadBossImage\(function')
  Check "_updateBoss has animTimer" ($gameHtml -match 'animTimer.*=.*\(e\.animTimer')
  Check "_updateBoss has defeatAnim logic" ($gameHtml -match 'defeatAnim.*>.*0')
  Check "_updateBoss has animFrame stage calc" ($gameHtml -match 'animFrame.*8\s*\+')
  Check "_drawEnemy has image-select logic" ($gameHtml -match 'isBigBoss \? bossLim')
  Check "_drawEnemy has try-catch" ($gameHtml -match 'try\s*\{')
  Check "_drawBossFallback exists" ($gameHtml -match '_drawBossFallback\(c,\s*e,\s*frame')
  Check "_buildBoss initializes anim properties" ($gameHtml -match 'animTimer = 0.*animFrame = 0.*defeatAnim = 0')
  Check "Image path uses .png" ($gameHtml -match "bossImg\.src\s*=\s*'PIC/BOSSN\.png'")
  Check "Large boss: bossLImg declared" ($gameHtml -match 'let bossLim')
  Check "Large boss: BOSSL_FRAME_W=256" ($gameHtml -match 'BOSSL_FRAME_W\s*=\s*256')
  Check "Large boss: loadBossLImage called" ($gameHtml -match 'loadBossLImage\(function')
  Check "Large boss: _drawEnemy uses bossLim" ($gameHtml -match 'e\.isBigBoss \? bossLim')
} else {
  Check "game.html found" $false
}

# 3. External .js files
Write-Host "`n3. External js/src/ Files" -ForegroundColor White
$coreJs = Get-Content "$ProjectRoot/js/src/core.js" -Raw -ErrorAction SilentlyContinue
if ($coreJs) {
  Check "core.js has bossImg" ($coreJs -match 'var bossImg')
  Check "core.js has loadBossImage" ($coreJs -match 'function loadBossImage')
  Check "core.js BOSS_FRAME_W" ($coreJs -match 'var BOSS_FRAME_W')
  Check "core.js image path .png" ($coreJs -match "BOSSN\.png'")
  Check "core.js has bossLim" ($coreJs -match 'var bossLim')
  Check "core.js has loadBossLImage" ($coreJs -match 'function loadBossLImage')
} else {
  Warn "js/src/core.js not found; if using game.html directly this is expected" $true
}

$gameJs = Get-Content "$ProjectRoot/js/src/game.js" -Raw -ErrorAction SilentlyContinue
if ($gameJs) {
  Check "game.js loadBossImage() call" ($gameJs -match 'loadBossImage\(function')
  Check "game.js loadBossLImage() call" ($gameJs -match 'loadBossLImage\(function')
  Check "game.js _updateBoss defeatAnim" ($gameJs -match 'defeatAnim.*>.*0')
  Check "game.js animFrame +8" ($gameJs -match 'animFrame.*8\s*\+')
} else {
  Warn "js/src/game.js not found" $false
}

$rendererJs = Get-Content "$ProjectRoot/js/src/renderer.js" -Raw -ErrorAction SilentlyContinue
if ($rendererJs) {
  Check "renderer.js BOSS_FRAME_W declared" ($rendererJs -match 'var BOSS_FRAME_W')
  Check "renderer.js BOSSL_FRAME_W=256" ($rendererJs -match 'BOSSL_FRAME_W\s*=\s*256')
Check "renderer.js big boss selection" ($rendererJs -match 'e\.isBigBoss \? bossLim')
  Check "renderer.js try-catch" ($rendererJs -match 'try\s*\{')
  Check "renderer.js _drawBossFallback" ($rendererJs -match '_drawBossFallback')
} else {
  Warn "js/src/renderer.js not found" $false
}

# 4. SVG-era Effects Removal — these should NOT be present
Write-Host "`n4. SVG-era Effects (should be absent from BOSS rendering)" -ForegroundColor White
if ($gameHtml) {
  # Extract just the BOSS drawing section to check
  $bossSection = if ($gameHtml -match '_drawEnemy[\s\S]*?(?=_drawParticle)') { $matches[0] } else { $gameHtml }
  Warn "flash-on-hit overlay present" ($bossSection -match 'flash white on hit')
  Warn "enraged glow present" ($bossSection -match 'rgba\(255,\s*0,\s*0')
  Warn "fallback still uses flashTimer (check manually if false positive)" ($gameHtml -match '_drawBossFallback\(c,\s*e,\s*frame\)\s*\{[^}]+\}' -and ($matches[0] -match 'flashTimer'))
}
if ($rendererJs) {
  $rBossSection = if ($rendererJs -match '_drawEnemy[\s\S]*?(?=_drawParticle)') { $matches[0] } else { $rendererJs }
  Warn "renderer.js has flash-on-hit overlay" ($rBossSection -match 'flash white on hit')
  Warn "renderer.js has enraged glow" ($rBossSection -match 'rgba\(255,\s*0,\s*0')
}

# Summary
Write-Host "`n=== Summary ===" -ForegroundColor Cyan
Write-Host "Errors: $errors, Warnings: $warnings" -ForegroundColor $(if ($errors -gt 0) { 'Red' } else { 'Green' })
if ($errors -eq 0 -and $warnings -eq 0) { Write-Host "All checks passed!" -ForegroundColor Green }
elseif ($errors -eq 0) { Write-Host "Warnings present but likely acceptable (e.g., only game.html used)" -ForegroundColor Yellow }
