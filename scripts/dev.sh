#!/bin/bash

# Script de développement CompTeq CRM
# Gère l'environnement de développement complet

set -e

echo "🚀 Environnement de Développement CompTeq CRM"
echo "============================================="

# Variables
PROJECT_NAME="compteq-crm"
DEV_PORT=3000
DB_PORT=5432
REDIS_PORT=6379
MAILHOG_PORT=8025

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

# Vérifier les prérequis
check_prerequisites() {
    echo "📋 Vérification des prérequis..."
    
    # Vérifier Node.js
    if ! command -v node &> /dev/null; then
        print_error "Node.js n'est pas installé. Veuillez installer Node.js 18+"
        exit 1
    fi
    
    local node_version=$(node --version | sed 's/v//')
    local required_version="18.0.0"
    
    if [ "$(printf '%s\n' "$required_version" "$node_version" | sort -V | head -n1)" = "$required_version" ]; then
        print_status "Node.js version OK: $node_version"
    else
        print_error "Node.js version $node_version < $required_version. Veuillez mettre à jour."
        exit 1
    fi
    
    # Vérifier pnpm
    if ! command -v pnpm &> /dev/null; then
        print_warning "pnpm n'est pas installé. Installation..."
        npm install -g pnpm
    fi
    
    # Vérifier Docker
    if command -v docker &> /dev/null && command -v docker-compose &> /dev/null; then
        print_status "Docker disponible"
    else
        print_warning "Docker non disponible. Vous devrez configurer PostgreSQL manuellement."
    fi
    
    print_status "Prérequis vérifiés"
}

# Installer les dépendances
install_dependencies() {
    echo "📦 Installation des dépendances..."
    
    if [ -f "package.json" ]; then
        pnpm install
        print_status "Dépendances installées"
    else
        print_error "package.json non trouvé"
        exit 1
    fi
}

# Configurer l'environnement
setup_environment() {
    echo "⚙️  Configuration de l'environnement..."
    
    # Créer le fichier .env.local s'il n'existe pas
    if [ ! -f .env.local ]; then
        print_info "Création du fichier .env.local..."
        cat > .env.local << EOF
# Base de données
DATABASE_URL="postgresql://compteq:password@localhost:5432/compteq_crm"

# NextAuth
NEXTAUTH_SECRET="dev-secret-key-change-in-production"
NEXTAUTH_URL="http://localhost:$DEV_PORT"

# Email (pour le développement, utilisez MailHog)
EMAIL_FROM="CompTeq <noreply@localhost>"
SES_REGION="ca-central-1"
SES_ACCESS_KEY_ID="dev-access-key"
SES_SECRET_ACCESS_KEY="dev-secret-key"

# IA (optionnel)
AI_ENDPOINT_URL="https://api.openai.com/v1/chat/completions"
AI_API_KEY="dev-ai-key"
EOF
        print_status "Fichier .env.local créé"
    else
        print_status "Fichier .env.local existe déjà"
    fi
    
    # Créer les dossiers nécessaires
    mkdir -p logs
    mkdir -p uploads
    mkdir -p backups
    
    print_status "Environnement configuré"
}

# Démarrer la base de données
start_database() {
    echo "🗄️  Démarrage de la base de données..."
    
    if command -v docker &> /dev/null && command -v docker-compose &> /dev/null; then
        # Démarrer PostgreSQL avec Docker
        docker-compose up -d postgres
        
        # Attendre que PostgreSQL soit prêt
        print_info "Attente du démarrage de PostgreSQL..."
        sleep 10
        
        # Vérifier la connexion
        if docker-compose exec postgres pg_isready -U compteq; then
            print_status "PostgreSQL démarré et accessible"
        else
            print_error "PostgreSQL non accessible"
            return 1
        fi
    else
        print_warning "Docker non disponible. Assurez-vous que PostgreSQL est en cours d'exécution."
    fi
}

# Configurer la base de données
setup_database() {
    echo "🔧 Configuration de la base de données..."
    
    # Générer le client Prisma
    pnpm prisma:generate
    
    # Exécuter les migrations
    pnpm prisma:migrate
    
    # Peupler la base avec des données de test
    pnpm db:seed
    
    print_status "Base de données configurée"
}

# Démarrer les services de développement
start_dev_services() {
    echo "🚀 Démarrage des services de développement..."
    
    if command -v docker &> /dev/null && command -v docker-compose &> /dev/null; then
        # Démarrer tous les services
        docker-compose up -d
        
        print_status "Services de développement démarrés"
        print_info "MailHog disponible sur: http://localhost:$MAILHOG_PORT"
        print_info "PostgreSQL disponible sur: localhost:$DB_PORT"
        print_info "Redis disponible sur: localhost:$REDIS_PORT"
    else
        print_warning "Docker non disponible. Services non démarrés."
    fi
}

# Démarrer l'application
start_application() {
    echo "🌐 Démarrage de l'application..."
    
    # Vérifier que la base de données est accessible
    if ! pnpm prisma db pull &> /dev/null; then
        print_error "Base de données non accessible. Vérifiez votre configuration."
        return 1
    fi
    
    # Démarrer l'application
    print_info "Démarrage du serveur de développement..."
    pnpm dev &
    
    # Attendre que l'application soit prête
    print_info "Attente du démarrage de l'application..."
    sleep 15
    
    # Vérifier que l'application est accessible
    if curl -f "http://localhost:$DEV_PORT" &> /dev/null; then
        print_status "Application démarrée et accessible"
        print_info "Application disponible sur: http://localhost:$DEV_PORT"
    else
        print_error "Application non accessible"
        return 1
    fi
}

# Ouvrir l'application
open_application() {
    echo "🔗 Ouverture de l'application..."
    
    if command -v xdg-open &> /dev/null; then
        xdg-open "http://localhost:$DEV_PORT"
    elif command -v open &> /dev/null; then
        open "http://localhost:$DEV_PORT"
    elif command -v start &> /dev/null; then
        start "http://localhost:$DEV_PORT"
    else
        print_info "Ouvrez manuellement: http://localhost:$DEV_PORT"
    fi
    
    print_status "Application ouverte"
}

# Afficher les informations de développement
show_dev_info() {
    echo ""
    echo "🎉 Environnement de développement prêt !"
    echo "========================================"
    echo ""
    echo "📋 Informations :"
    echo "   • Application: http://localhost:$DEV_PORT"
    echo "   • Base de données: localhost:$DB_PORT"
    echo "   • MailHog: http://localhost:$MAILHOG_PORT"
    echo "   • Redis: localhost:$REDIS_PORT"
    echo ""
    echo "👤 Comptes de test :"
    echo "   • Admin: admin@compteq.com / admin123"
    echo "   • User: user@compteq.com / admin123"
    echo ""
    echo "🔧 Commandes utiles :"
    echo "   • pnpm dev          - Serveur de développement"
    echo "   • pnpm build        - Build de production"
    echo "   • pnpm prisma:studio - Interface Prisma"
    echo "   • pnpm lint         - Linter"
    echo "   • pnpm test         - Tests"
    echo ""
    echo "📚 Documentation :"
    echo "   • README.md         - Guide principal"
    echo "   • docs/ACCEPTANCE.md - Tests d'acceptation"
    echo "   • docs/API.md       - Documentation API"
    echo ""
    echo "🐛 En cas de problème :"
    echo "   • Vérifiez les logs dans la console"
    echo "   • Consultez la documentation"
    echo "   • Vérifiez votre configuration .env.local"
    echo ""
}

# Nettoyage
cleanup() {
    echo "🧹 Nettoyage..."
    
    # Arrêter les services Docker
    if command -v docker &> /dev/null && command -v docker-compose &> /dev/null; then
        docker-compose down
        print_status "Services Docker arrêtés"
    fi
    
    # Nettoyer les fichiers temporaires
    rm -rf .next
    rm -rf node_modules/.cache
    
    print_status "Nettoyage terminé"
}

# Fonction principale
main() {
    echo "Configuration de l'environnement de développement"
    echo "================================================="
    
    check_prerequisites
    install_dependencies
    setup_environment
    start_database
    setup_database
    start_dev_services
    start_application
    open_application
    show_dev_info
}

# Aide
show_help() {
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "OPTIONS:"
    echo "  -h, --help           Afficher cette aide"
    echo "  -s, --setup          Configuration complète de l'environnement"
    echo "  -d, --database       Configurer seulement la base de données"
    echo "  -a, --app            Démarrer seulement l'application"
    echo "  -o, --open           Ouvrir seulement l'application"
    echo "  -c, --cleanup        Nettoyer l'environnement"
    echo "  --all                Configuration complète (défaut)"
    echo ""
    echo "Exemples:"
    echo "  $0                   # Configuration complète"
    echo "  $0 --setup           # Configuration complète"
    echo "  $0 --database        # Configuration base de données seulement"
    echo "  $0 --app             # Démarrage application seulement"
    echo "  $0 --open            # Ouverture application seulement"
    echo "  $0 --cleanup         # Nettoyage seulement"
}

# Gestion des arguments
case ${1:-} in
    -h|--help)
        show_help
        exit 0
        ;;
    -s|--setup)
        check_prerequisites
        install_dependencies
        setup_environment
        start_database
        setup_database
        start_dev_services
        show_dev_info
        ;;
    -d|--database)
        check_prerequisites
        setup_environment
        start_database
        setup_database
        ;;
    -a|--app)
        start_application
        ;;
    -o|--open)
        open_application
        ;;
    -c|--cleanup)
        cleanup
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
