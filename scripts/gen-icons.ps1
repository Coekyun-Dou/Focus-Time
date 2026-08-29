Add-Type -AssemblyName System.Drawing

function New-Icon {
    param([int]$Size)

    $bitmap = New-Object System.Drawing.Bitmap($Size, $Size)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = 'AntiAlias'
    $graphics.TextRenderingHint = 'AntiAlias'
    $graphics.Clear([System.Drawing.Color]::FromArgb(15, 23, 42))

    $radius = [int]($Size * 0.19)
    $rect = New-Object System.Drawing.Rectangle(0, 0, $Size, $Size)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc($rect.X, $rect.Y, $radius * 2, $radius * 2, 180, 90)
    $path.AddArc($rect.Right - $radius * 2, $rect.Y, $radius * 2, $radius * 2, 270, 90)
    $path.AddArc($rect.Right - $radius * 2, $rect.Bottom - $radius * 2, $radius * 2, $radius * 2, 0, 90)
    $path.AddArc($rect.X, $rect.Bottom - $radius * 2, $radius * 2, $radius * 2, 90, 90)
    $path.CloseFigure()
    $graphics.FillBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(15, 23, 42))
    $graphics.FillPath($graphics.FillBrush, $path)

    $shieldPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $cx = $Size / 2
    $shieldTop = $Size * 0.28
    $shieldBottom = $Size * 0.55
    $shieldWidth = $Size * 0.46
    $shieldHeight = $shieldBottom - $shieldTop

    $shieldPath.AddPolygon(@(
        New-Object System.Drawing.PointF($cx, $shieldTop),
        New-Object System.Drawing.PointF($cx + $shieldWidth / 2, $shieldTop + $shieldHeight * 0.18),
        New-Object System.Drawing.PointF($cx + $shieldWidth / 2, $shieldTop + $shieldHeight * 0.55),
        New-Object System.Drawing.PointF($cx, $shieldBottom),
        New-Object System.Drawing.PointF($cx - $shieldWidth / 2, $shieldTop + $shieldHeight * 0.55),
        New-Object System.Drawing.PointF($cx - $shieldWidth / 2, $shieldTop + $shieldHeight * 0.18)
    ))
    $shieldPath.CloseFigure()
    $shieldBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(56, 189, 248))
    $graphics.FillPath($shieldBrush, $shieldPath)

    $bodyLeft = $Size * 0.36
    $bodyRight = $Size * 0.64
    $bodyTop = $Size * 0.55
    $bodyBottom = $Size * 0.85
    $bodyRadius = [int]($Size * 0.05)
    $bodyPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $bodyPath.AddArc($bodyLeft, $bodyTop, $bodyRadius * 2, $bodyRadius * 2, 180, 90)
    $bodyPath.AddArc($bodyRight - $bodyRadius * 2, $bodyTop, $bodyRadius * 2, $bodyRadius * 2, 270, 90)
    $bodyPath.AddArc($bodyRight - $bodyRadius * 2, $bodyBottom - $bodyRadius * 2, $bodyRadius * 2, $bodyRadius * 2, 0, 90)
    $bodyPath.AddArc($bodyLeft, $bodyBottom - $bodyRadius * 2, $bodyRadius * 2, $bodyRadius * 2, 90, 90)
    $bodyPath.CloseFigure()
    $bodyBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(14, 165, 233))
    $graphics.FillPath($bodyBrush, $bodyPath)

    $keyholeBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(15, 23, 42))
    $keyholeX = [int]($Size / 2)
    $keyholeY = [int]($Size * 0.68)
    $keyholeR = [int]($Size * 0.045)
    $graphics.FillEllipse($keyholeBrush, $keyholeX - $keyholeR, $keyholeY - $keyholeR, $keyholeR * 2, $keyholeR * 2)
    $graphics.FillRectangle($keyholeBrush, $keyholeX - [int]($keyholeR * 0.5), $keyholeY, $keyholeR, [int]($Size * 0.12))

    $bitmap.Save("$PSScriptRoot\..\src\icons\icon${Size}.png", [System.Drawing.Imaging.ImageFormat]::Png)
    $graphics.Dispose()
    $bitmap.Dispose()
    Write-Output "Created icon${Size}.png"
}

New-Icon 16
New-Icon 48
New-Icon 128
