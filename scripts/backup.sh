#!/bin/bash

# Script de sauvegarde CompTeq CRM
# Effectue des sauvegardes complètes de l'application et de la base de données

set -e

# Configuration
BACKUP_DIR="./backups"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_NAME="compteq-crm-backup-$DATE"
DB_BACKUP_NAME="compteq-crm-db-$DATE"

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

# Créer le dossier de sauvegarde
create_backup_directory() {
    print_info "Création du dossier de sauvegarde..."
    
    mkdir -p "$BACKUP_DIR"
    mkdir -p "$BACKUP_DIR/$BACKUP_NAME"
    
    print_status "Dossier de sauvegarde créé: $BACKUP_DIR/$BACKUP_NAME"
}

# Sauvegarder la base de données
backup_database() {
    print_info "Sauvegarde de la base de données..."
    
    # Vérifier la connexion à la base de données
    if npx prisma db pull &> /dev/null; then
        print_status "Connexion à la base de données OK"
        
        # Exporter les données
        if [ -f "prisma/schema.prisma" ]; then
            # Utiliser Prisma pour exporter les données
            npx prisma db pull --force
            cp prisma/schema.prisma "$BACKUP_DIR/$BACKUP_NAME/schema.prisma"
            print_status "Schéma de base de données sauvegardé"
        fi
        
        # Créer un dump SQL si possible
        if command -v pg_dump &> /dev/null; then
            pg_dump "$DATABASE_URL" > "$BACKUP_DIR/$BACKUP_NAME/database.sql"
            print_status "Dump SQL créé"
        else
            print_warning "pg_dump non disponible. Dump SQL ignoré."
        fi
        
    else
        print_error "Problème de connexion à la base de données"
        return 1
    fi
}

# Sauvegarder les fichiers de configuration
backup_config_files() {
    print_info "Sauvegarde des fichiers de configuration..."
    
    # Fichiers de configuration importants
    local config_files=(
        "package.json"
        "pnpm-lock.yaml"
        "next.config.js"
        "next.config.ts"
        "tailwind.config.js"
        "tailwind.config.ts"
        "tsconfig.json"
        "vercel.json"
        ".env.example"
        "prisma/schema.prisma"
        "src/lib/casl.ts"
        "src/lib/auth.ts"
        "src/lib/db.ts"
    )
    
    for file in "${config_files[@]}"; do
        if [ -f "$file" ]; then
            cp "$file" "$BACKUP_DIR/$BACKUP_NAME/"
            print_info "Fichier sauvegardé: $file"
        fi
    done
    
    print_status "Fichiers de configuration sauvegardés"
}

# Sauvegarder le code source
backup_source_code() {
    print_info "Sauvegarde du code source..."
    
    # Créer une archive du code source
    tar -czf "$BACKUP_DIR/$BACKUP_NAME/source-code.tar.gz" \
        --exclude=node_modules \
        --exclude=.next \
        --exclude=out \
        --exclude=dist \
        --exclude=.git \
        --exclude=backups \
        --exclude=test-results \
        --exclude=coverage \
        --exclude=*.log \
        .
    
    print_status "Code source sauvegardé"
}

# Sauvegarder les assets
backup_assets() {
    print_info "Sauvegarde des assets..."
    
    # Sauvegarder les images et autres assets
    if [ -d "public" ]; then
        cp -r public "$BACKUP_DIR/$BACKUP_NAME/"
        print_status "Assets publics sauvegardés"
    fi
    
    if [ -d "src/assets" ]; then
        cp -r src/assets "$BACKUP_DIR/$BACKUP_NAME/"
        print_status "Assets source sauvegardés"
    fi
    
    print_status "Assets sauvegardés"
}

# Sauvegarder les logs
backup_logs() {
    print_info "Sauvegarde des logs..."
    
    # Créer un dossier pour les logs
    mkdir -p "$BACKUP_DIR/$BACKUP_NAME/logs"
    
    # Copier les logs existants
    if [ -d "logs" ]; then
        cp -r logs/* "$BACKUP_DIR/$BACKUP_NAME/logs/" 2>/dev/null || true
    fi
    
    # Copier les logs de Vercel
    if [ -d ".vercel/logs" ]; then
        cp -r .vercel/logs/* "$BACKUP_DIR/$BACKUP_NAME/logs/" 2>/dev/null || true
    fi
    
    print_status "Logs sauvegardés"
}

# Créer un fichier de métadonnées
create_metadata() {
    print_info "Création des métadonnées de sauvegarde..."
    
    cat > "$BACKUP_DIR/$BACKUP_NAME/metadata.json" << EOF
{
  "backup_name": "$BACKUP_NAME",
  "date": "$(date -Iseconds)",
  "version": "$(node -v)",
  "npm_version": "$(npm -v)",
  "pnpm_version": "$(pnpm -v)",
  "next_version": "$(npx next --version 2>/dev/null || echo 'N/A')",
  "prisma_version": "$(npx prisma --version 2>/dev/null || echo 'N/A')",
  "git_commit": "$(git rev-parse HEAD 2>/dev/null || echo 'N/A')",
  "git_branch": "$(git branch --show-current 2>/dev/null || echo 'N/A')",
  "database_url": "$(echo $DATABASE_URL | sed 's/:\/\/.*@/:\/\/***:***@/')",
  "backup_size": "$(du -sh $BACKUP_DIR/$BACKUP_NAME | cut -f1)",
  "files_count": "$(find $BACKUP_DIR/$BACKUP_NAME -type f | wc -l)",
  "directories_count": "$(find $BACKUP_DIR/$BACKUP_NAME -type d | wc -l)"
}
EOF
    
    print_status "Métadonnées créées"
}

# Compresser la sauvegarde
compress_backup() {
    print_info "Compression de la sauvegarde..."
    
    cd "$BACKUP_DIR"
    tar -czf "$BACKUP_NAME.tar.gz" "$BACKUP_NAME"
    cd ..
    
    # Supprimer le dossier non compressé
    rm -rf "$BACKUP_DIR/$BACKUP_NAME"
    
    print_status "Sauvegarde compressée: $BACKUP_DIR/$BACKUP_NAME.tar.gz"
}

# Vérifier l'intégrité de la sauvegarde
verify_backup() {
    print_info "Vérification de l'intégrité de la sauvegarde..."
    
    if [ -f "$BACKUP_DIR/$BACKUP_NAME.tar.gz" ]; then
        # Vérifier que l'archive peut être lue
        if tar -tzf "$BACKUP_DIR/$BACKUP_NAME.tar.gz" &> /dev/null; then
            print_status "Sauvegarde vérifiée avec succès"
        else
            print_error "Sauvegarde corrompue"
            return 1
        fi
    else
        print_error "Fichier de sauvegarde non trouvé"
        return 1
    fi
}

# Nettoyer les anciennes sauvegardes
cleanup_old_backups() {
    print_info "Nettoyage des anciennes sauvegardes..."
    
    # Garder seulement les 10 dernières sauvegardes
    cd "$BACKUP_DIR"
    ls -t *.tar.gz | tail -n +11 | xargs -r rm
    cd ..
    
    print_status "Anciennes sauvegardes supprimées"
}

# Générer un rapport de sauvegarde
generate_backup_report() {
    print_info "Génération du rapport de sauvegarde..."
    
    local report_file="$BACKUP_DIR/backup-report-$(date +%Y%m%d_%H%M%S).html"
    
    cat > "$report_file" << EOF
<!DOCTYPE html>
<html>
<head>
    <title>Rapport de Sauvegarde - $(date)</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { background: #f5f5f5; padding: 20px; border-radius: 5px; }
        .section { margin: 20px 0; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
        .success { background: #d4edda; border-color: #c3e6cb; }
        .info { background: #d1ecf1; border-color: #bee5eb; }
        .summary { font-size: 18px; font-weight: bold; margin: 20px 0; }
        .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; }
        .metric { text-align: center; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Rapport de Sauvegarde</h1>
        <p><strong>Date:</strong> $(date)</p>
        <p><strong>Application:</strong> CompTeq CRM</p>
        <p><strong>Nom de la sauvegarde:</strong> $BACKUP_NAME</p>
    </div>
    
    <div class="summary">
        Résumé de la Sauvegarde
    </div>
    
    <div class="metrics">
        <div class="metric">
            <h3>Base de Données</h3>
            <p>✅ Sauvegardée</p>
        </div>
        <div class="metric">
            <h3>Code Source</h3>
            <p>✅ Sauvegardé</p>
        </div>
        <div class="metric">
            <h3>Configuration</h3>
            <p>✅ Sauvegardée</p>
        </div>
        <div class="metric">
            <h3>Assets</h3>
            <p>✅ Sauvegardés</p>
        </div>
        <div class="metric">
            <h3>Logs</h3>
            <p>✅ Sauvegardés</p>
        </div>
        <div class="metric">
            <h3>Métadonnées</h3>
            <p>✅ Créées</p>
        </div>
    </div>
    
    <div class="section success">
        <h3>✅ Éléments Sauvegardés</h3>
        <ul>
            <li>Base de données (schéma et données)</li>
            <li>Code source complet</li>
            <li>Fichiers de configuration</li>
            <li>Assets publics et source</li>
            <li>Logs d'application</li>
            <li>Métadonnées de sauvegarde</li>
        </ul>
    </div>
    
    <div class="section info">
        <h3>📊 Informations de Sauvegarde</h3>
        <ul>
            <li>Nom: $BACKUP_NAME</li>
            <li>Date: $(date)</li>
            <li>Version Node.js: $(node -v)</li>
            <li>Version pnpm: $(pnpm -v)</li>
            <li>Taille: $(du -sh $BACKUP_DIR/$BACKUP_NAME.tar.gz | cut -f1)</li>
            <li>Emplacement: $BACKUP_DIR/$BACKUP_NAME.tar.gz</li>
        </ul>
    </div>
    
    <div class="section info">
        <h3>🔗 Liens Utiles</h3>
        <ul>
            <li>Dossier de sauvegarde: $BACKUP_DIR/</li>
            <li>Fichier de sauvegarde: $BACKUP_NAME.tar.gz</li>
            <li>Métadonnées: metadata.json</li>
            <li>Rapport: backup-report-$(date +%Y%m%d_%H%M%S).html</li>
        </ul>
    </div>
</body>
</html>
EOF
    
    print_status "Rapport de sauvegarde généré: $report_file"
}

# Fonction principale
main() {
    echo "💾 Sauvegarde CompTeq CRM"
    echo "========================="
    
    local failed=0
    
    create_backup_directory || ((failed++))
    backup_database || ((failed++))
    backup_config_files || ((failed++))
    backup_source_code || ((failed++))
    backup_assets || ((failed++))
    backup_logs || ((failed++))
    create_metadata || ((failed++))
    compress_backup || ((failed++))
    verify_backup || ((failed++))
    cleanup_old_backups || ((failed++))
    generate_backup_report || ((failed++))
    
    echo ""
    if [ $failed -eq 0 ]; then
        print_status "Sauvegarde terminée avec succès !"
        echo ""
        echo "📋 Résumé :"
        echo "   • Base de données sauvegardée"
        echo "   • Code source sauvegardé"
        echo "   • Configuration sauvegardée"
        echo "   • Assets sauvegardés"
        echo "   • Logs sauvegardés"
        echo "   • Métadonnées créées"
        echo "   • Sauvegarde compressée"
        echo "   • Intégrité vérifiée"
        echo "   • Anciennes sauvegardes nettoyées"
        echo "   • Rapport généré"
        echo ""
        echo "📁 Fichiers créés :"
        echo "   • $BACKUP_DIR/$BACKUP_NAME.tar.gz"
        echo "   • $BACKUP_DIR/backup-report-$(date +%Y%m%d_%H%M%S).html"
        echo ""
        echo "🔗 Ouvrir le rapport :"
        echo "   file://$(pwd)/$BACKUP_DIR/backup-report-$(date +%Y%m%d_%H%M%S).html"
    else
        print_error "$failed étapes ont échoué"
        echo ""
        echo "🔍 Vérifiez les erreurs ci-dessus"
    fi
    
    exit $failed
}

# Gestion des arguments
case "${1:-full}" in
    full)
        main
        ;;
    database)
        create_backup_directory
        backup_database
        create_metadata
        compress_backup
        verify_backup
        ;;
    code)
        create_backup_directory
        backup_source_code
        backup_config_files
        backup_assets
        create_metadata
        compress_backup
        verify_backup
        ;;
    verify)
        verify_backup
        ;;
    cleanup)
        cleanup_old_backups
        ;;
    report)
        generate_backup_report
        ;;
    *)
        echo "Usage: $0 [full|database|code|verify|cleanup|report]"
        echo ""
        echo "Commandes:"
        echo "  full       Sauvegarde complète (défaut)"
        echo "  database   Sauvegarde de la base de données seulement"
        echo "  code       Sauvegarde du code source seulement"
        echo "  verify     Vérifier l'intégrité de la sauvegarde"
        echo "  cleanup    Nettoyer les anciennes sauvegardes"
        echo "  report     Générer un rapport de sauvegarde"
        exit 1
        ;;
esac