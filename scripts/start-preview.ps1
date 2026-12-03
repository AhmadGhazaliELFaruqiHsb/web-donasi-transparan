# Menjalankan server lokal Peduli Kampus + Cloudflare Quick Tunnel
Write-Host "Memulai server Next.js pada http://localhost:3000 ..." -ForegroundColor Cyan
Start-Process -FilePath "cmd.exe" -ArgumentList "/k", "cd /d `"$PSScriptRoot\..`" && npm.cmd run dev"
Start-Sleep -Seconds 4
Write-Host "Membuka Cloudflare Quick Tunnel (HTTPS Publik)..." -ForegroundColor Green
npx.cmd --yes cloudflared tunnel --url http://localhost:3000
