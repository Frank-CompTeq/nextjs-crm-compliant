#!/bin/bash

# Script de production CompTeq CRM
# Gère l'environnement de production

set -e

echo "🚀 Environnement de Production CompTeq CRM"
echo "=========================================="

# Variables
PROJECT_NAME="compteq-crm"
PROD_PORT=3000
LOG_DIR="./logs"
BACKUP_DIR="./backups"

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Vérifier les prérequis de production
check_production_prerequisites() {
    echo "📋 Vérification des prérequis de production..."
    
    # Vérifier Node.js
    if ! command -v node &> /dev/null; then
        print_error "Node.js n'est pas installé"
        exit 1
    fi
    
    local node_version=$(node --version | sed 's/v//')
    local required_version="18.0.0"
    
    if [ "$(printf '%s\n' "$required_version" "$node_version" | sort -V | head -n1)" = "$required_version" ]; then
        print_status "Node.js version OK: $node_version"
    else
        print_error "Node.js version $node_version < $required_version"
        exit 1
    fi
    
    # Vérifier les variables d'environnement
    local required_vars=("DATABASE_URL" "NEXTAUTH_SECRET" "NEXTAUTH_URL")
    
    for var in "${required_vars[@]}"; do
        if [ -z "${!var}" ]; then
            print_error "Variable d'environnement $var non définie"
            exit 1
        fi
    done
    
    print_status "Prérequis de production vérifiés"
}

# Installer les dépendances de production
install_production_dependencies() {
    echo "📦 Installation des dépendances de production..."
    
    # Installer seulement les dépendances de production
    pnpm install --prod --frozen-lockfile
    
    print_status "Dépendances de production installées"
}

# Build de l'application
build_application() {
    echo "🔨 Build de l'application..."
    
    # Générer le client Prisma
    pnpm prisma:generate
    
    # Build de production
    pnpm build
    
    print_status "Application buildée"
}

# Configurer la base de données de production
setup_production_database() {
    echo "🗄️  Configuration de la base de données de production..."
    
    # Vérifier la connexion à la base de données
    if ! pnpm prisma db pull &> /dev/null; then
        print_error "Impossible de se connecter à la base de données de production"
        exit 1
    fi
    
    # Exécuter les migrations
    pnpm prisma migrate deploy
    
    print_status "Base de données de production configurée"
}

# Configurer les logs
setup_logging() {
    echo "📝 Configuration des logs..."
    
    # Créer le dossier de logs
    mkdir -p "$LOG_DIR"
    
    # Configurer la rotation des logs
    if command -v logrotate &> /dev/null; then
        cat > /etc/logrotate.d/compteq-crm << EOF
$LOG_DIR/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 root root
}
EOF
        print_status "Rotation des logs configurée"
    else
        print_warning "logrotate non disponible. Configurez manuellement la rotation des logs."
    fi
}

# Configurer le monitoring
setup_monitoring() {
    echo "📊 Configuration du monitoring..."
    
    # Créer un script de monitoring
    cat > scripts/monitor-production.sh << 'EOF'
#!/bin/bash

# Script de monitoring de production
LOG_FILE="./logs/monitoring.log"

# Vérifier la santé de l'application
check_health() {
    local response=$(curl -s -w "%{http_code}" http://localhost:3000/api/health -o /dev/null)
    if [ "$response" = "200" ]; then
        echo "$(date): Application OK" >> "$LOG_FILE"
    else
        echo "$(date): Application ERROR - HTTP $response" >> "$LOG_FILE"
        # Envoyer une alerte
        if [ -n "$ALERT_EMAIL" ]; then
            echo "Application non accessible" | mail -s "ALERTE CompTeq CRM" "$ALERT_EMAIL"
        fi
    fi
}

# Vérifier l'utilisation des ressources
check_resources() {
    local cpu_usage=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | awk -F'%' '{print $1}')
    local memory_usage=$(free | grep Mem | awk '{printf "%.1f", $3/$2 * 100.0}')
    local disk_usage=$(df / | tail -1 | awk '{print $5}' | sed 's/%//')
    
    echo "$(date): CPU: ${cpu_usage}%, Memory: ${memory_usage}%, Disk: ${disk_usage}%" >> "$LOG_FILE"
    
    # Alerter si les seuils sont dépassés
    if (( $(echo "$cpu_usage > 80" | bc -l) )); then
        echo "$(date): ALERTE - CPU élevé: ${cpu_usage}%" >> "$LOG_FILE"
    fi
    
    if (( $(echo "$memory_usage > 85" | bc -l) )); then
        echo "$(date): ALERTE - Mémoire élevée: ${memory_usage}%" >> "$LOG_FILE"
    fi
    
    if [ $disk_usage -gt 90 ]; then
        echo "$(date): ALERTE - Disque plein: ${disk_usage}%" >> "$LOG_FILE"
    fi
}

# Exécuter les vérifications
check_health
check_resources
EOF
    
    chmod +x scripts/monitor-production.sh
    
    # Configurer une tâche cron pour le monitoring
    if command -v crontab &> /dev/null; then
        (crontab -l 2>/dev/null; echo "*/5 * * * * $(pwd)/scripts/monitor-production.sh") | crontab -
        print_status "Monitoring configuré (cron: toutes les 5 minutes)"
    else
        print_warning "crontab non disponible. Configurez manuellement le monitoring."
    fi
}

# Configurer les backups
setup_backups() {
    echo "💾 Configuration des backups..."
    
    # Créer le dossier de backups
    mkdir -p "$BACKUP_DIR"
    
    # Créer un script de backup
    cat > scripts/backup-production.sh << 'EOF'
#!/bin/bash

# Script de backup de production
BACKUP_DIR="./backups"
DATE=$(date +%Y%m%d_%H%M%S)

# Backup de la base de données
backup_database() {
    local backup_file="$BACKUP_DIR/db_backup_$DATE.sql"
    pg_dump "$DATABASE_URL" > "$backup_file"
    gzip "$backup_file"
    echo "Backup de la base de données créé: ${backup_file}.gz"
}

# Backup des fichiers
backup_files() {
    local backup_file="$BACKUP_DIR/files_backup_$DATE.tar.gz"
    tar -czf "$backup_file" \
        --exclude=node_modules \
        --exclude=.next \
        --exclude=backups \
        --exclude=logs \
        .
    echo "Backup des fichiers créé: $backup_file"
}

# Nettoyage des anciens backups
cleanup_old_backups() {
    find "$BACKUP_DIR" -name "*.sql.gz" -mtime +7 -delete
    find "$BACKUP_DIR" -name "*.tar.gz" -mtime +7 -delete
    echo "Anciens backups supprimés"
}

# Exécuter les backups
backup_database
backup_files
cleanup_old_backups
EOF
    
    chmod +x scripts/backup-production.sh
    
    # Configurer une tâche cron pour les backups
    if command -v crontab &> /dev/null; then
        (crontab -l 2>/dev/null; echo "0 2 * * * $(pwd)/scripts/backup-production.sh") | crontab -
        print_status "Backups configurés (cron: tous les jours à 2h)"
    else
        print_warning "crontab non disponible. Configurez manuellement les backups."
    fi
}

# Configurer le firewall
setup_firewall() {
    echo "🔒 Configuration du firewall..."
    
    # Configurer UFW si disponible
    if command -v ufw &> /dev/null; then
        ufw allow 22/tcp    # SSH
        ufw allow 80/tcp    # HTTP
        ufw allow 443/tcp   # HTTPS
        ufw --force enable
        print_status "Firewall configuré (UFW)"
    else
        print_warning "UFW non disponible. Configurez manuellement le firewall."
    fi
}

# Configurer SSL/TLS
setup_ssl() {
    echo "🔐 Configuration SSL/TLS..."
    
    # Vérifier si Let's Encrypt est disponible
    if command -v certbot &> /dev/null; then
        print_info "Certbot disponible. Configurez SSL avec:"
        print_info "  certbot --nginx -d votre-domaine.com"
    else
        print_warning "Certbot non installé. Installez-le pour SSL automatique."
    fi
    
    # Vérifier la configuration Nginx
    if [ -f "/etc/nginx/sites-available/default" ]; then
        print_info "Nginx configuré. Vérifiez la configuration SSL."
    else
        print_warning "Nginx non configuré. Configurez-le pour SSL."
    fi
}

# Démarrer l'application
start_application() {
    echo "🌐 Démarrage de l'application..."
    
    # Vérifier que l'application est buildée
    if [ ! -d ".next" ]; then
        print_error "Application non buildée. Exécutez d'abord: pnpm build"
        exit 1
    fi
    
    # Démarrer l'application
    pnpm start &
    
    # Attendre que l'application soit prête
    sleep 10
    
    # Vérifier que l'application est accessible
    if curl -f "http://localhost:$PROD_PORT" &> /dev/null; then
        print_status "Application démarrée et accessible"
    else
        print_error "Application non accessible"
        exit 1
    fi
}

# Configurer PM2 pour la gestion des processus
setup_pm2() {
    echo "⚙️  Configuration PM2..."
    
    # Installer PM2 si nécessaire
    if ! command -v pm2 &> /dev/null; then
        npm install -g pm2
    fi
    
    # Créer la configuration PM2
    cat > ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: '$PROJECT_NAME',
    script: 'npm',
    args: 'start',
    cwd: '$(pwd)',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: $PROD_PORT
    },
    error_file: '$LOG_DIR/error.log',
    out_file: '$LOG_DIR/out.log',
    log_file: '$LOG_DIR/combined.log',
    time: true
  }]
};
EOF
    
    # Démarrer l'application avec PM2
    pm2 start ecosystem.config.js
    pm2 save
    pm2 startup
    
    print_status "Application configurée avec PM2"
}

# Vérifier la sécurité
check_security() {
    echo "🔍 Vérification de la sécurité..."
    
    # Vérifier les permissions des fichiers
    chmod 600 .env.local
    chmod 700 scripts/
    chmod 600 logs/
    
    # Vérifier les headers de sécurité
    local headers=$(curl -s -I http://localhost:$PROD_PORT | grep -i "x-frame-options\|x-content-type-options\|x-xss-protection" | wc -l)
    
    if [ $headers -gt 0 ]; then
        print_status "Headers de sécurité présents"
    else
        print_warning "Headers de sécurité manquants"
    fi
    
    print_status "Vérification de sécurité terminée"
}

# Afficher les informations de production
show_production_info() {
    echo ""
    echo "🎉 Environnement de production configuré !"
    echo "=========================================="
    echo ""
    echo "📋 Informations :"
    echo "   • Application: http://localhost:$PROD_PORT"
    echo "   • Logs: $LOG_DIR/"
    echo "   • Backups: $BACKUP_DIR/"
    echo ""
    echo "🔧 Commandes utiles :"
    echo "   • pm2 status        - État des processus"
    echo "   • pm2 logs          - Logs en temps réel"
    echo "   • pm2 restart       - Redémarrer l'application"
    echo "   • pm2 stop          - Arrêter l'application"
    echo "   • pm2 monit         - Monitoring en temps réel"
    echo ""
    echo "📊 Monitoring :"
    echo "   • Logs: tail -f $LOG_DIR/combined.log"
    echo "   • Monitoring: scripts/monitor-production.sh"
    echo "   • Backups: scripts/backup-production.sh"
    echo ""
    echo "🔒 Sécurité :"
    echo "   • Firewall: ufw status"
    echo "   • SSL: certbot certificates"
    echo "   • Logs: journalctl -u nginx"
    echo ""
    echo "🐛 En cas de problème :"
    echo "   • Vérifiez les logs: pm2 logs"
    echo "   • Vérifiez les ressources: pm2 monit"
    echo "   • Vérifiez la base de données: pnpm prisma db pull"
    echo ""
}

# Fonction principale
main() {
    echo "Configuration de l'environnement de production"
    echo "=============================================="
    
    check_production_prerequisites
    install_production_dependencies
    build_application
    setup_production_database
    setup_logging
    setup_monitoring
    setup_backups
    setup_firewall
    setup_ssl
    setup_pm2
    check_security
    show_production_info
}

# Aide
show_help() {
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "OPTIONS:"
    echo "  -h, --help           Afficher cette aide"
    echo "  -s, --setup          Configuration complète de production"
    echo "  -b, --build          Build seulement l'application"
    echo "  -d, --database       Configurer seulement la base de données"
    echo "  -m, --monitoring     Configurer seulement le monitoring"
    echo "  -k, --backups        Configurer seulement les backups"
    echo "  -f, --firewall       Configurer seulement le firewall"
    echo "  -l, --ssl            Configurer seulement SSL"
    echo "  -p, --pm2            Configurer seulement PM2"
    echo "  -c, --check          Vérifier seulement la sécurité"
    echo "  --all                Configuration complète (défaut)"
    echo ""
    echo "Exemples:"
    echo "  $0                   # Configuration complète"
    echo "  $0 --setup           # Configuration complète"
    echo "  $0 --build           # Build seulement"
    echo "  $0 --database        # Base de données seulement"
    echo "  $0 --monitoring      # Monitoring seulement"
    echo "  $0 --backups         # Backups seulement"
    echo "  $0 --firewall        # Firewall seulement"
    echo "  $0 --ssl             # SSL seulement"
    echo "  $0 --pm2             # PM2 seulement"
    echo "  $0 --check           # Vérification sécurité seulement"
}

# Gestion des arguments
case ${1:-} in
    -h|--help)
        show_help
        exit 0
        ;;
    -s|--setup)
        check_production_prerequisites
        install_production_dependencies
        build_application
        setup_production_database
        setup_logging
        setup_monitoring
        setup_backups
        setup_firewall
        setup_ssl
        setup_pm2
        check_security
        show_production_info
        ;;
    -b|--build)
        build_application
        ;;
    -d|--database)
        setup_production_database
        ;;
    -m|--monitoring)
        setup_monitoring
        ;;
    -k|--backups)
        setup_backups
        ;;
    -f|--firewall)
        setup_firewall
        ;;
    -l|--ssl)
        setup_ssl
        ;;
    -p|--pm2)
        setup_pm2
        ;;
    -c|--check)
        check_security
        ;;
    --all|"")
        main
        ;;
    *)
        print_error "Option inconnue: $1"
        show_help
        exit 1
        ;;
esac
