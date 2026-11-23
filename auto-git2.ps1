Set-Location $PSScriptRoot

# Garante que o remote 'origin' use SSH para o repositorio do GitLab
$sshRemote = "git@gitlab.com:vini-inc-group/painel-latam.git"
$currentRemote = git remote get-url origin 2>$null

if (-not $currentRemote) {
    git remote add origin $sshRemote
} elseif ($currentRemote -ne $sshRemote) {
    git remote set-url origin $sshRemote
}

# Evita prompts interativos que travam o loop em segundo plano
$env:GIT_SSH_COMMAND = "ssh -o BatchMode=yes -o StrictHostKeyChecking=accept-new"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " AUTO-SYNC ATIVO (SSH): VS Code -> GitLab -> Vercel (main)" -ForegroundColor Cyan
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
        Write-Host "[$timestamp] Alteracoes detectadas. Enviando via SSH para o GitLab..." -ForegroundColor Yellow

        git add -A
        git commit -m "chore(auto-sync): atualizacao automatica [$timestamp]" --quiet
        if ($LASTEXITCODE -ne 0) {
            Write-Host "[$timestamp] Falha ao criar commit. Nova tentativa em 10s..." -ForegroundColor Red
            Start-Sleep -Seconds 10
            continue
        }

        git pull origin main --rebase --autostash --quiet
        if ($LASTEXITCODE -ne 0) {
            Write-Host "[$timestamp] Falha no git pull --rebase via SSH. Nova tentativa em 10s..." -ForegroundColor Red
            Start-Sleep -Seconds 10
            continue
        }

        git push origin main --quiet
        if ($LASTEXITCODE -eq 0) {
            Write-Host "[$timestamp] Sucesso! Push via SSH concluido -> Deploy iniciado na Vercel." -ForegroundColor Green
            $lastSnapshot = ""
        } else {
            Write-Host "[$timestamp] Falha momentanea no git push via SSH. Nova tentativa em 10s..." -ForegroundColor Red
            Start-Sleep -Seconds 10
        }
    } else {
        $lastSnapshot = ""
    }

    Start-Sleep -Seconds 3
} 
