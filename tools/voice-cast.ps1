# Rebuild locally bundled dialogue from the same cast used by the browser.
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
Add-Type -AssemblyName System.Speech
$manifest = node -e "const vm=require('vm'),fs=require('fs'); console.log(Buffer.from(vm.runInNewContext(fs.readFileSync('js/lines.js','utf8')+';JSON.stringify({voiceCast,shiftLines})')).toString('base64'))"
$data = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($manifest)) | ConvertFrom-Json
$tts = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  foreach ($line in $data.shiftLines) {
    $id,$who,$text = $line
    if ($id -notmatch '^[a-z0-9]+$') { throw "Invalid clip ID" }
    $voice = $data.voiceCast.$who
    if (!$voice) { throw "Unknown character $who" }
    $tts.SelectVoice("Microsoft $voice Desktop")
    $tts.Rate = switch ($who) { 'Security' {1} 'Intruder' {1} 'Luis' {-1} 'Employee' {-1} default {0} }
    $file = Join-Path (Get-Location) "audio/12_dialogue/$id.wav"
    $tts.SetOutputToWaveFile($file)
    $tts.Speak($text)
    $tts.SetOutputToNull()
    Write-Output "$id $who $voice"
  }
} finally { $tts.Dispose() }
