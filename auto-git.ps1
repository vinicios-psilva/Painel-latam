Set-Location $PSScriptRoot

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " AUTO-SYNC ATIVO: VS Code -> GitLab -> Vercel (branch main)" -ForegroundColor Cyan
Write-Host " Pressione Ctrl+C neste terminal para pausar." -ForegroundColor DarkGray
Write-Host "==========================================================" -ForegroundColor Cyan

$lastSnapshot = ""

while ($true) {
    $status = (git status --porcelain) -join "`n" 

    if ($status) {
        # Se novos arquivos foram alterados desde a ultima checagem, aguarda estabilizar
        if ($status -ne $lastSnapshot) {
            $lastSnapshot = $status
            Start-Sleep -Seconds 12
            continue
        }

        $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
        Write-Host "[$timestamp] Alteracoes detectadas. Enviando para o GitLab..." -ForegroundColor Yellow

        git add -A
        git commit -m "chore(auto-sync): atualizacao automatica [$timestamp]" --quiet
        git pull origin main --rebase --autostash --quiet
        git push origin main --quiet

        if ($LASTEXITCODE -eq 0) {
            Write-Host "[$timestamp] Sucesso! Push concluido -> Deploy iniciado na Vercel." -ForegroundColor Green
            $lastSnapshot = ""
        } else {
            Write-Host "[$timestamp] Falha momentanea no push. Nova tentativa em 10s..." -ForegroundColor Red
            Start-Sleep -Seconds 10
        }
    } else {
        $lastSnapshot = ""
    }

    Start-Sleep -Seconds 3
} 