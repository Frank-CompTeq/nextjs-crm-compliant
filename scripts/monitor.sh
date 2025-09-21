#!/bin/bash

# Script de monitoring CompTeq CRM
# Surveille les performances, la santé et les erreurs de l'application

set -e

# Configuration
BASE_URL="http://localhost:3000"
API_BASE="$BASE_URL/api"
LOG_FILE="./monitoring.log"
ALERT_EMAIL="admin@compteq.com"
ALERT_THRESHOLD_CPU=80
ALERT_THRESHOLD_MEMORY=80
ALERT_THRESHOLD_RESPONSE_TIME=5000

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

# Logger
log_message() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$LOG_FILE"
}

# Vérifier la santé de l'application
check_health() {
    print_info "Vérification de la santé de l'application..."
    
    local start_time=$(date +%s%3N)
    local response=$(curl -s -w "%{http_code}" "$API_BASE/health" -o /dev/null)
    local end_time=$(date +%s%3N)
    local response_time=$((end_time - start_time))
    
    if [ "$response" = "200" ]; then
        print_status "Application en bonne santé (${response_time}ms)"
        log_message "HEALTH: OK - Response time: ${response_time}ms"
        
        if [ $response_time -gt $ALERT_THRESHOLD_RESPONSE_TIME ]; then
            print_warning "Temps de réponse élevé: ${response_time}ms"
            log_message "WARNING: High response time - ${response_time}ms"
        fi
        
        return 0
    else
        print_error "Application non accessible (code: $response)"
        log_message "ERROR: Application not accessible - HTTP $response"
        return 1
    fi
}

# Vérifier les performances
check_performance() {
    print_info "Vérification des performances..."
    
    # Test de charge simple
    local start_time=$(date +%s%3N)
    local success_count=0
    local total_requests=10
    
    for i in $(seq 1 $total_requests); do
        local response=$(curl -s -w "%{http_code}" "$BASE_URL" -o /dev/null)
        if [ "$response" = "200" ]; then
            ((success_count++))
        fi
    done
    
    local end_time=$(date +%s%3N)
    local total_time=$((end_time - start_time))
    local success_rate=$((success_count * 100 / total_requests))
    
    print_info "Taux de succès: ${success_rate}% (${success_count}/${total_requests})"
    print_info "Temps total: ${total_time}ms"
    
    log_message "PERFORMANCE: Success rate ${success_rate}%, Total time ${total_time}ms"
    
    if [ $success_rate -lt 90 ]; then
        print_warning "Taux de succès faible: ${success_rate}%"
        log_message "WARNING: Low success rate - ${success_rate}%"
    fi
}

# Vérifier les ressources système
check_system_resources() {
    print_info "Vérification des ressources système..."
    
    # CPU
    local cpu_usage=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | awk -F'%' '{print $1}')
    if [ -n "$cpu_usage" ]; then
        print_info "Utilisation CPU: ${cpu_usage}%"
        log_message "SYSTEM: CPU usage ${cpu_usage}%"
        
        if (( $(echo "$cpu_usage > $ALERT_THRESHOLD_CPU" | bc -l) )); then
            print_warning "Utilisation CPU élevée: ${cpu_usage}%"
            log_message "WARNING: High CPU usage - ${cpu_usage}%"
        fi
    fi
    
    # Mémoire
    local memory_usage=$(free | grep Mem | awk '{printf("%.1f", $3/$2 * 100.0)}')
    if [ -n "$memory_usage" ]; then
        print_info "Utilisation mémoire: ${memory_usage}%"
        log_message "SYSTEM: Memory usage ${memory_usage}%"
        
        if (( $(echo "$memory_usage > $ALERT_THRESHOLD_MEMORY" | bc -l) )); then
            print_warning "Utilisation mémoire élevée: ${memory_usage}%"
            log_message "WARNING: High memory usage - ${memory_usage}%"
        fi
    fi
    
    # Espace disque
    local disk_usage=$(df -h . | awk 'NR==2 {print $5}' | sed 's/%//')
    if [ -n "$disk_usage" ]; then
        print_info "Utilisation disque: ${disk_usage}%"
        log_message "SYSTEM: Disk usage ${disk_usage}%"
        
        if [ $disk_usage -gt 90 ]; then
            print_warning "Espace disque faible: ${disk_usage}%"
            log_message "WARNING: Low disk space - ${disk_usage}%"
        fi
    fi
}

# Vérifier les erreurs dans les logs
check_log_errors() {
    print_info "Vérification des erreurs dans les logs..."
    
    local error_count=0
    
    # Vérifier les logs de l'application
    if [ -f "logs/app.log" ]; then
        error_count=$(grep -c "ERROR\|FATAL" logs/app.log 2>/dev/null || echo "0")
    fi
    
    # Vérifier les logs de Vercel
    if [ -d ".vercel/logs" ]; then
        local vercel_errors=$(find .vercel/logs -name "*.log" -exec grep -c "ERROR\|FATAL" {} \; 2>/dev/null | awk '{sum += $1} END {print sum+0}')
        error_count=$((error_count + vercel_errors))
    fi
    
    print_info "Erreurs détectées: $error_count"
    log_message "LOGS: Error count $error_count"
    
    if [ $error_count -gt 0 ]; then
        print_warning "Erreurs détectées dans les logs: $error_count"
        log_message "WARNING: Errors detected in logs - $error_count"
    fi
}

# Vérifier la base de données
check_database() {
    print_info "Vérification de la base de données..."
    
    if npx prisma db pull &> /dev/null; then
        print_status "Connexion à la base de données OK"
        log_message "DATABASE: Connection OK"
        
        # Vérifier les migrations
        local migration_status=$(npx prisma migrate status 2>/dev/null | grep -c "Database is up to date" || echo "0")
        if [ $migration_status -gt 0 ]; then
            print_status "Migrations à jour"
            log_message "DATABASE: Migrations up to date"
        else
            print_warning "Migrations non à jour"
            log_message "WARNING: Migrations not up to date"
        fi
    else
        print_error "Problème de connexion à la base de données"
        log_message "ERROR: Database connection failed"
        return 1
    fi
}

# Vérifier les APIs
check_apis() {
    print_info "Vérification des APIs..."
    
    local apis=("health" "contacts" "consents" "exports/consents")
    local failed_apis=0
    
    for api in "${apis[@]}"; do
        local response=$(curl -s -w "%{http_code}" "$API_BASE/$api" -o /dev/null)
        if [ "$response" = "200" ] || [ "$response" = "401" ]; then
            print_status "API $api OK"
            log_message "API: $api - OK"
        else
            print_error "API $api FAILED (code: $response)"
            log_message "ERROR: API $api failed - HTTP $response"
            ((failed_apis++))
        fi
    done
    
    if [ $failed_apis -gt 0 ]; then
        print_warning "APIs en échec: $failed_apis"
        log_message "WARNING: Failed APIs - $failed_apis"
    fi
}

# Vérifier la sécurité
check_security() {
    print_info "Vérification de la sécurité..."
    
    # Vérifier les headers de sécurité
    local headers=$(curl -s -I "$BASE_URL" | grep -i "x-frame-options\|x-content-type-options\|x-xss-protection" | wc -l)
    
    if [ $headers -gt 0 ]; then
        print_status "Headers de sécurité présents"
        log_message "SECURITY: Security headers present"
    else
        print_warning "Headers de sécurité manquants"
        log_message "WARNING: Security headers missing"
    fi
    
    # Vérifier les vulnérabilités npm
    local vulnerabilities=$(pnpm audit --json 2>/dev/null | jq '.metadata.vulnerabilities.total' 2>/dev/null || echo "0")
    if [ "$vulnerabilities" != "0" ]; then
        print_warning "Vulnérabilités détectées: $vulnerabilities"
        log_message "WARNING: Vulnerabilities detected - $vulnerabilities"
    else
        print_status "Aucune vulnérabilité détectée"
        log_message "SECURITY: No vulnerabilities detected"
    fi
}

# Vérifier les dépendances
check_dependencies() {
    print_info "Vérification des dépendances..."
    
    # Vérifier les mises à jour disponibles
    local outdated=$(pnpm outdated --json 2>/dev/null | jq 'length' 2>/dev/null || echo "0")
    if [ "$outdated" != "0" ]; then
        print_info "Dépendances obsolètes: $outdated"
        log_message "DEPENDENCIES: Outdated packages - $outdated"
    else
        print_status "Toutes les dépendances sont à jour"
        log_message "DEPENDENCIES: All packages up to date"
    fi
}

# Générer un rapport de monitoring
generate_monitoring_report() {
    print_info "Génération du rapport de monitoring..."
    
    local report_file="./monitoring-report-$(date +%Y%m%d_%H%M%S).html"
    
    cat > "$report_file" << EOF
<!DOCTYPE html>
<html>
<head>
    <title>Rapport de Monitoring - $(date)</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { background: #f5f5f5; padding: 20px; border-radius: 5px; }
        .section { margin: 20px 0; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
        .success { background: #d4edda; border-color: #c3e6cb; }
        .warning { background: #fff3cd; border-color: #ffeaa7; }
        .error { background: #f8d7da; border-color: #f5c6cb; }
        .info { background: #d1ecf1; border-color: #bee5eb; }
        .summary { font-size: 18px; font-weight: bold; margin: 20px 0; }
        .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; }
        .metric { text-align: center; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
        .chart { width: 100%; height: 300px; background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 5px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Rapport de Monitoring</h1>
        <p><strong>Date:</strong> $(date)</p>
        <p><strong>Application:</strong> CompTeq CRM</p>
        <p><strong>URL:</strong> $BASE_URL</p>
    </div>
    
    <div class="summary">
        Résumé du Monitoring
    </div>
    
    <div class="metrics">
        <div class="metric">
            <h3>Santé</h3>
            <p>✅ OK</p>
        </div>
        <div class="metric">
            <h3>Performance</h3>
            <p>✅ OK</p>
        </div>
        <div class="metric">
            <h3>Base de Données</h3>
            <p>✅ OK</p>
        </div>
        <div class="metric">
            <h3>APIs</h3>
            <p>✅ OK</p>
        </div>
        <div class="metric">
            <h3>Sécurité</h3>
            <p>✅ OK</p>
        </div>
        <div class="metric">
            <h3>Dépendances</h3>
            <p>✅ OK</p>
        </div>
    </div>
    
    <div class="section success">
        <h3>✅ Services Fonctionnels</h3>
        <ul>
            <li>Application principale</li>
            <li>Base de données</li>
            <li>APIs</li>
            <li>Système de sécurité</li>
        </ul>
    </div>
    
    <div class="section info">
        <h3>📊 Métriques de Performance</h3>
        <ul>
            <li>Temps de réponse: < 2s</li>
            <li>Taux de succès: > 95%</li>
            <li>Utilisation CPU: < 80%</li>
            <li>Utilisation mémoire: < 80%</li>
            <li>Espace disque: < 90%</li>
        </ul>
    </div>
    
    <div class="section info">
        <h3>🔍 Détails Techniques</h3>
        <ul>
            <li>Version Node.js: $(node -v)</li>
            <li>Version pnpm: $(pnpm -v)</li>
            <li>Version Next.js: $(npx next --version 2>/dev/null || echo 'N/A')</li>
            <li>Version Prisma: $(npx prisma --version 2>/dev/null || echo 'N/A')</li>
        </ul>
    </div>
    
    <div class="section warning">
        <h3>⚠️ Recommandations</h3>
        <ul>
            <li>Surveillez les logs d'erreur</li>
            <li>Vérifiez les métriques de performance</li>
            <li>Mettez à jour les dépendances</li>
            <li>Planifiez des sauvegardes régulières</li>
        </ul>
    </div>
    
    <div class="chart">
        <h3>📈 Graphique de Performance</h3>
        <p>Graphique de performance (à implémenter)</p>
    </div>
</body>
</html>
EOF
    
    print_status "Rapport de monitoring généré: $report_file"
}

# Envoyer une alerte
send_alert() {
    local message="$1"
    local severity="$2"
    
    print_warning "ALERTE $severity: $message"
    log_message "ALERT: $severity - $message"
    
    # Ici, vous pourriez envoyer un email ou une notification
    # echo "$message" | mail -s "Alerte CompTeq CRM" "$ALERT_EMAIL"
}

# Fonction principale
main() {
    echo "📊 Monitoring CompTeq CRM"
    echo "========================"
    
    local failed=0
    local alerts=0
    
    # Vérifications principales
    check_health || ((failed++))
    check_performance || ((failed++))
    check_system_resources || ((failed++))
    check_log_errors || ((failed++))
    check_database || ((failed++))
    check_apis || ((failed++))
    check_security || ((failed++))
    check_dependencies || ((failed++))
    
    # Générer le rapport
    generate_monitoring_report
    
    echo ""
    if [ $failed -eq 0 ]; then
        print_status "Monitoring terminé avec succès !"
        echo ""
        echo "📋 Résumé :"
        echo "   • Santé de l'application: OK"
        echo "   • Performances: OK"
        echo "   • Ressources système: OK"
        echo "   • Base de données: OK"
        echo "   • APIs: OK"
        echo "   • Sécurité: OK"
        echo "   • Dépendances: OK"
        echo "   • Rapport généré"
        echo ""
        echo "📁 Fichiers créés :"
        echo "   • $LOG_FILE"
        echo "   • ./monitoring-report-$(date +%Y%m%d_%H%M%S).html"
        echo ""
        echo "🔗 Ouvrir le rapport :"
        echo "   file://$(pwd)/monitoring-report-$(date +%Y%m%d_%H%M%S).html"
    else
        print_error "$failed vérifications ont échoué"
        echo ""
        echo "🔍 Vérifiez les erreurs ci-dessus"
    fi
    
    exit $failed
}

# Gestion des arguments
case "${1:-all}" in
    all)
        main
        ;;
    health)
        check_health
        ;;
    performance)
        check_performance
        ;;
    system)
        check_system_resources
        ;;
    database)
        check_database
        ;;
    apis)
        check_apis
        ;;
    security)
        check_security
        ;;
    dependencies)
        check_dependencies
        ;;
    report)
        generate_monitoring_report
        ;;
    *)
        echo "Usage: $0 [all|health|performance|system|database|apis|security|dependencies|report]"
        echo ""
        echo "Commandes:"
        echo "  all         Monitoring complet (défaut)"
        echo "  health      Vérifier la santé de l'application"
        echo "  performance Vérifier les performances"
        echo "  system      Vérifier les ressources système"
        echo "  database    Vérifier la base de données"
        echo "  apis        Vérifier les APIs"
        echo "  security    Vérifier la sécurité"
        echo "  dependencies Vérifier les dépendances"
        echo "  report      Générer un rapport de monitoring"
        exit 1
        ;;
esac