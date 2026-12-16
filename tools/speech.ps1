$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$synth = [Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]::new()
$asyncTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
$lines=@(
'欢迎回站，校订员，林岑。今晚的第一项任务，证明七号线，昨夜没有乘客。',
'注意。未经校订的记忆，可能引发眩晕。请相信，您最后一次，看见的事实。',
'检出，思想偏差。正在恢复，最近一次，可信人格。',
'人口普查已经结束。感谢您，让过去，服从明天。',
'紧急通知。七号线，首次出现，一千，二百，零六名，未登记乘客。',
'更正通过。七号线全体乘客，恢复公民身份。正在注销，校订员，林岑。',
'所有电屏，即将同步。请直视，您的倒影。'
)
$synth.Voice=[Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object DisplayName -Match Kangkang
for($i=0;$i -lt $lines.Count;$i++){
  $op=$synth.SynthesizeTextToStreamAsync($lines[$i])
  $st=$asyncTask.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream]).Invoke($null,@($op)).GetAwaiter().GetResult()
  $stream=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($st)
  $out=[System.IO.File]::Create("$PWD\tools\v$i.wav")
  $stream.CopyTo($out)
  $out.Close()
  $stream.Close()
  ffmpeg -y -loglevel error -i "tools/v$i.wav" -af 'asetrate=22050*0.94,aresample=44100,highpass=f=280,lowpass=f=3800,acompressor=threshold=0.1:ratio=4:makeup=2,aecho=0.8:0.75:48|170|362:0.26|0.19|0.12' -b:a 128k "assets/v$i.mp3"
  if($LASTEXITCODE -eq 0){Remove-Item -LiteralPath "tools/v$i.wav"}
}


