# Build game texture sizes from the original Visual Team ZIP files. Originals stay intact.
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.Drawing
$folder='images/06_props/controls'
[void][IO.Directory]::CreateDirectory((Join-Path (Get-Location) $folder))
function Import-PanelTexture($batch,$member,$name,$height) {
  $zip=[IO.Compression.ZipFile]::OpenRead((Resolve-Path "Photon_City_Visual_Team_Interactive_Controls_Batch_0$batch.zip"))
  try {
    $entries=@($zip.Entries | Where-Object {$_.FullName.EndsWith("/$member.png")})
    if ($entries.Count -ne 1){throw $member}
    $inputStream=$entries[0].Open()
    $image=[Drawing.Image]::FromStream($inputStream)
    $dest=Join-Path (Get-Location) "$folder/$name.png"
    $texture=[Drawing.Bitmap]::new([int]($height*$image.Width/$image.Height),$height)
    $graphics=[Drawing.Graphics]::FromImage($texture)
    $graphics.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.DrawImage($image,0,0,$texture.Width,$texture.Height)
    $texture.Save($dest,[Drawing.Imaging.ImageFormat]::Png)
  } finally {
    foreach($handle in @($graphics,$texture,$image,$inputStream,$zip)){if($handle){$handle.Dispose()}}
  }
}
Import-PanelTexture 3 elevator_cabin_01/base cabin 960
Import-PanelTexture 3 elevator_call_square_01/base call 512
Import-PanelTexture 3 keycard_reader_01/base badge 384
Import-PanelTexture 3 fingerprint_reader_01/base fingerprint 384
Import-PanelTexture 2 fan_control_01/base fan 384
foreach($state in 'on','off'){Import-PanelTexture 1 "industrial_start_stop_panel_01/panel_$state" "motor-$state" 512}
foreach($mask in 'floor_2','door_open','door_close'){Import-PanelTexture 3 "elevator_cabin_01/masks/$mask" $mask 960}
foreach($mask in 'up_button','down_button'){Import-PanelTexture 3 "elevator_call_square_01/masks/$mask" $mask 512}
