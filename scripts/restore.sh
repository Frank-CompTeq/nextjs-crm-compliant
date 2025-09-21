#!/bin/bash

# Script de restauration CompTeq CRM
# Restaure la base de données et les fichiers depuis les backups

set -e

echo "🔄 Restauration CompTeq CRM"
echo "=========================="

# Variables
PROJECT_NAME="compteq-crm"
BACKUP_DIR="./backups"
RESTORE_DIR="./restore"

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

# Lister les backups disponibles
list_available_backups() {
    echo "📋 Backups disponibles :"
    echo ""
    
    echo "Base de données :"
    if [ -d "$BACKUP_DIR/database" ]; then
        ls -la "$BACKUP_DIR/database/"*.sql.gz 2>/dev/null | awk '{print "  - " $9 " (" $5 " bytes, " $6 " " $7 " " $8 ")"}' || echo "  Aucun backup de base de données trouvé"
    else
        echo "  Dossier database non trouvé"
    fi
    
    echo ""
    echo "Fichiers :"
    if [ -d "$BACKUP_DIR/files" ]; then
        ls -la "$BACKUP_DIR/files/"*.tar.gz 2>/dev/null | awk '{print "  - " $9 " (" $5 " bytes, " $6 " " $7 " " $8 ")"}' || echo "  Aucun backup de fichiers trouvé"
    else
        echo "  Dossier files non trouvé"
    fi
    
    echo ""
    echo "Logs :"
    if [ -d "$BACKUP_DIR/logs" ]; then
        ls -la "$BACKUP_DIR/logs/"*.tar.gz 2>/dev/null | awk '{print "  - " $9 " (" $5 " bytes, " $6 " " $7 " " $8 ")"}' || echo "  Aucun backup de logs trouvé"
    else
        echo "  Dossier logs non trouvé"
    fi
    
    echo ""
    echo "Configurations :"
    if [ -d "$BACKUP_DIR" ]; then
        ls -la "$BACKUP_DIR/"configs_*.tar.gz 2>/dev/null | awk '{print "  - " $9 " (" $5 " bytes, " $6 " " $7 " " $8 ")"}' || echo "  Aucun backup de configurations trouvé"
    else
        echo "  Dossier backup non trouvé"
    fi
}

# Créer le dossier de restauration
create_restore_directory() {
    echo "📁 Création du dossier de restauration..."
    
    mkdir -p "$RESTORE_DIR"
    mkdir -p "$RESTORE_DIR/database"
    mkdir -p "$RESTORE_DIR/files"
    mkdir -p "$RESTORE_DIR/logs"
    
    print_status "Dossier de restauration créé"
}

# Vérifier la disponibilité d'un backup
check_backup_availability() {
    local backup_file=$1
    
    if [ ! -f "$backup_file" ]; then
        print_error "Backup non trouvé: $backup_file"
        return 1
    fi
    
    if [ ! -r "$backup_file" ]; then
        print_error "Backup non lisible: $backup_file"
        return 1
    fi
    
    print_status "Backup disponible: $backup_file"
    return 0
}

# Restaurer la base de données
restore_database() {
    local backup_file=$1
    
    echo "🗄️  Restauration de la base de données..."
    
    if [ -z "$backup_file" ]; then
        print_error "Fichier de backup de base de données non spécifié"
        return 1
    fi
    
    if [ -z "$DATABASE_URL" ]; then
        print_error "DATABASE_URL non définie"
        return 1
    fi
    
    # Vérifier la disponibilité du backup
    if ! check_backup_availability "$backup_file"; then
        return 1
    fi
    
    # Décompresser le backup
    local temp_sql_file="$RESTORE_DIR/database/temp_restore.sql"
    gunzip -c "$backup_file" > "$temp_sql_file"
    
    # Vérifier l'intégrité du fichier SQL
    if ! head -1 "$temp_sql_file" | grep -q "PostgreSQL database dump"; then
        print_error "Le fichier ne semble pas être un dump PostgreSQL valide"
        rm -f "$temp_sql_file"
        return 1
    fi
    
    # Confirmer la restauration
    print_warning "ATTENTION: Cette opération va écraser la base de données actuelle !"
    read -p "Êtes-vous sûr de vouloir continuer ? (oui/non): " confirm
    
    if [ "$confirm" != "oui" ]; then
        print_info "Restauration annulée"
        rm -f "$temp_sql_file"
        return 1
    fi
    
    # Restaurer la base de données
    print_info "Restauration en cours..."
    if psql "$DATABASE_URL" < "$temp_sql_file"; then
        print_status "Base de données restaurée avec succès"
    else
        print_error "Erreur lors de la restauration de la base de données"
        rm -f "$temp_sql_file"
        return 1
    fi
    
    # Nettoyer le fichier temporaire
    rm -f "$temp_sql_file"
    
    # Vérifier la restauration
    print_info "Vérification de la restauration..."
    if npx prisma db pull &> /dev/null; then
        print_status "Base de données accessible après restauration"
    else
        print_error "Problème d'accès à la base de données après restauration"
        return 1
    fi
}

# Restaurer les fichiers
restore_files() {
    local backup_file=$1
    
    echo "📂 Restauration des fichiers..."
    
    if [ -z "$backup_file" ]; then
        print_error "Fichier de backup de fichiers non spécifié"
        return 1
    fi
    
    # Vérifier la disponibilité du backup
    if ! check_backup_availability "$backup_file"; then
        return 1
    fi
    
    # Confirmer la restauration
    print_warning "ATTENTION: Cette opération va écraser les fichiers actuels !"
    read -p "Êtes-vous sûr de vouloir continuer ? (oui/non): " confirm
    
    if [ "$confirm" != "oui" ]; then
        print_info "Restauration annulée"
        return 1
    fi
    
    # Créer un backup de sécurité des fichiers actuels
    local safety_backup="$RESTORE_DIR/safety_backup_$(date +%Y%m%d_%H%M%S).tar.gz"
    print_info "Création d'un backup de sécurité..."
    tar -czf "$safety_backup" \
        --exclude=node_modules \
        --exclude=.next \
        --exclude=backups \
        --exclude=restore \
        --exclude=.git \
        .
    
    print_status "Backup de sécurité créé: $safety_backup"
    
    # Restaurer les fichiers
    print_info "Restauration en cours..."
    if tar -xzf "$backup_file"; then
        print_status "Fichiers restaurés avec succès"
    else
        print_error "Erreur lors de la restauration des fichiers"
        return 1
    fi
    
    # Réinstaller les dépendances
    print_info "Réinstallation des dépendances..."
    if command -v pnpm &> /dev/null; then
        pnpm install
    else
        npm install
    fi
    
    print_status "Dépendances réinstallées"
}

# Restaurer les logs
restore_logs() {
    local backup_file=$1
    
    echo "📝 Restauration des logs..."
    
    if [ -z "$backup_file" ]; then
        print_error "Fichier de backup de logs non spécifié"
        return 1
    fi
    
    # Vérifier la disponibilité du backup
    if ! check_backup_availability "$backup_file"; then
        return 1
    fi
    
    # Restaurer les logs
    print_info "Restauration en cours..."
    if tar -xzf "$backup_file"; then
        print_status "Logs restaurés avec succès"
    else
        print_error "Erreur lors de la restauration des logs"
        return 1
    fi
}

# Restaurer les configurations
restore_configs() {
    local backup_file=$1
    
    echo "⚙️  Restauration des configurations..."
    
    if [ -z "$backup_file" ]; then
        print_error "Fichier de backup de configurations non spécifié"
        return 1
    fi
    
    # Vérifier la disponibilité du backup
    if ! check_backup_availability "$backup_file"; then
        return 1
    fi
    
    # Confirmer la restauration
    print_warning "ATTENTION: Cette opération va écraser les configurations actuelles !"
    read -p "Êtes-vous sûr de vouloir continuer ? (oui/non): " confirm
    
    if [ "$confirm" != "oui" ]; then
        print_info "Restauration annulée"
        return 1
    fi
    
    # Restaurer les configurations
    print_info "Restauration en cours..."
    if tar -xzf "$backup_file"; then
        print_status "Configurations restaurées avec succès"
    else
        print_error "Erreur lors de la restauration des configurations"
        return 1
    fi
}

# Vérifier la restauration
verify_restoration() {
    echo "🔍 Vérification de la restauration..."
    
    local verification_failed=0
    
    # Vérifier la base de données
    if npx prisma db pull &> /dev/null; then
        print_status "Base de données accessible"
    else
        print_error "Problème d'accès à la base de données"
        ((verification_failed++))
    fi
    
    # Vérifier les fichiers essentiels
    local essential_files=(
        "package.json"
        "tsconfig.json"
        "next.config.js"
        "prisma/schema.prisma"
    )
    
    for file in "${essential_files[@]}"; do
        if [ -f "$file" ]; then
            print_status "Fichier essentiel présent: $file"
        else
            print_error "Fichier essentiel manquant: $file"
            ((verification_failed++))
        fi
    done
    
    # Vérifier la compilation
    print_info "Test de compilation..."
    if npm run build &> /dev/null; then
        print_status "Compilation réussie"
    else
        print_error "Erreur de compilation"
        ((verification_failed++))
    fi
    
    if [ $verification_failed -eq 0 ]; then
        print_status "Restauration vérifiée avec succès"
        return 0
    else
        print_error "$verification_failed problèmes détectés"
        return 1
    fi
}

# Générer un rapport de restauration
generate_restore_report() {
    echo "📊 Génération du rapport de restauration..."
    
    local report_file="$RESTORE_DIR/restore_report_$(date +%Y%m%d_%H%M%S).txt"
    
    cat > "$report_file" << EOF
Rapport de Restauration CompTeq CRM
==================================

Date: $(date)
Projet: $PROJECT_NAME

Fichiers restaurés:
EOF
    
    # Lister tous les fichiers restaurés
    find "$RESTORE_DIR" -name "*.tar.gz" -type f | while read -r file; do
        local size=$(du -h "$file" | cut -f1)
        local filename=$(basename "$file")
        echo "- $filename ($size)" >> "$report_file"
    done
    
    cat >> "$report_file" << EOF

État de l'application:
- Base de données: $(npx prisma db pull &> /dev/null && echo "OK" || echo "ERREUR")
- Compilation: $(npm run build &> /dev/null && echo "OK" || echo "ERREUR")

Fichiers essentiels:
EOF
    
    # Vérifier les fichiers essentiels
    local essential_files=(
        "package.json"
        "tsconfig.json"
        "next.config.js"
        "prisma/schema.prisma"
    )
    
    for file in "${essential_files[@]}"; do
        if [ -f "$file" ]; then
            echo "- $file: OK" >> "$report_file"
        else
            echo "- $file: MANQUANT" >> "$report_file"
        fi
    done
    
    cat >> "$report_file" << EOF

Prochaines étapes:
1. Vérifiez que l'application fonctionne
2. Testez les fonctionnalités principales
3. Configurez les variables d'environnement
4. Lancez l'application

EOF
    
    print_status "Rapport de restauration généré: $report_file"
}

# Nettoyage
cleanup() {
    echo "🧹 Nettoyage..."
    
    # Supprimer les fichiers temporaires
    rm -rf "$RESTORE_DIR/temp_*"
    
    print_status "Nettoyage terminé"
}

# Fonction principale
main() {
    echo "Restauration du $(date)"
    echo "======================"
    
    # Lister les backups disponibles
    list_available_backups
    
    echo ""
    print_info "Pour restaurer, utilisez les options spécifiques :"
    echo "  --database <fichier>  - Restaurer la base de données"
    echo "  --files <fichier>     - Restaurer les fichiers"
    echo "  --logs <fichier>      - Restaurer les logs"
    echo "  --configs <fichier>   - Restaurer les configurations"
    echo ""
    echo "Exemples :"
    echo "  $0 --database $BACKUP_DIR/database/db_backup_20240101_120000.sql.gz"
    echo "  $0 --files $BACKUP_DIR/files/files_backup_20240101_120000.tar.gz"
}

# Aide
show_help() {
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "OPTIONS:"
    echo "  -h, --help                    Afficher cette aide"
    echo "  -l, --list                    Lister les backups disponibles"
    echo "  -d, --database <fichier>      Restaurer la base de données"
    echo "  -f, --files <fichier>         Restaurer les fichiers"
    echo "  -g, --logs <fichier>          Restaurer les logs"
    echo "  -c, --configs <fichier>       Restaurer les configurations"
    echo "  -v, --verify                  Vérifier la restauration"
    echo "  -r, --report                  Générer le rapport"
    echo "  --all                         Restaurer tout (nécessite des fichiers)"
    echo ""
    echo "Exemples:"
    echo "  $0 --list                     # Lister les backups"
    echo "  $0 --database backup.sql.gz   # Restaurer la base de données"
    echo "  $0 --files backup.tar.gz      # Restaurer les fichiers"
    echo "  $0 --verify                   # Vérifier la restauration"
}

# Gestion des arguments
case ${1:-} in
    -h|--help)
        show_help
        exit 0
        ;;
    -l|--list)
        list_available_backups
        ;;
    -d|--database)
        create_restore_directory
        restore_database "$2"
        verify_restoration
        generate_restore_report
        cleanup
        ;;
    -f|--files)
        create_restore_directory
        restore_files "$2"
        verify_restoration
        generate_restore_report
        cleanup
        ;;
    -g|--logs)
        create_restore_directory
        restore_logs "$2"
        generate_restore_report
        cleanup
        ;;
    -c|--configs)
        create_restore_directory
        restore_configs "$2"
        verify_restoration
        generate_restore_report
        cleanup
        ;;
    -v|--verify)
        verify_restoration
        ;;
    -r|--report)
        generate_restore_report
        ;;
    --all)
        print_error "Option --all non implémentée. Utilisez les options spécifiques."
        show_help
        exit 1
        ;;
    *)
        main
        ;;
esac
