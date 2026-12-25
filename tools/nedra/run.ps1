param([string]$log,[string]$scene,[string]$rest)
$d="$env:USERPROFILE\Desktop\Aweking\nedra"; $b="C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
$a=@('-b','--factory-startup','-P',"$d\$scene.py",'--',"out=$d\r")+$rest.Split(' ')
& $b @a 2>&1 | Select-String "SHOT|CRYST|Error|error|line " | Out-File "$d\r\$log.log" -Encoding utf8
"END" | Out-File "$d\r\$log.log" -Append -Encoding utf8
