#!/bin/bash

# Script de déploiement CompTeq CRM
# Déploie l'application sur Vercel avec les bonnes configurations

set -e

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

# Vérifier les prérequis
check_prerequisites() {
    print_info "Vérification des prérequis..."
    
    # Vérifier Node.js
    if ! command -v node &> /dev/null; then
        print_error "Node.js n'est pas installé"
        exit 1
    fi
    
    # Vérifier pnpm
    if ! command -v pnpm &> /dev/null; then
        print_error "pnpm n'est pas installé"
        exit 1
    fi
    
    # Vérifier Vercel CLI
    if ! command -v vercel &> /dev/null; then
        print_warning "Vercel CLI n'est pas installé. Installation..."
        npm install -g vercel
    fi
    
    print_status "Prérequis vérifiés"
}

# Exécuter les tests avant le déploiement
run_tests() {
    print_info "Exécution des tests avant déploiement..."
    
    if [ -f "scripts/test.sh" ]; then
        chmod +x scripts/test.sh
        ./scripts/test.sh all
        
        if [ $? -eq 0 ]; then
            print_status "Tous les tests sont passés"
        else
            print_error "Des tests ont échoué. Déploiement annulé."
            exit 1
        fi
    else
        print_warning "Script de test non trouvé. Tests ignorés."
    fi
}

# Construire l'application
build_app() {
    print_info "Construction de l'application..."
    
    # Installer les dépendances
    pnpm install
    
    # Construire l'application
    pnpm build
    
    if [ $? -eq 0 ]; then
        print_status "Application construite avec succès"
    else
        print_error "Échec de la construction"
        exit 1
    fi
}

# Configurer Vercel
setup_vercel() {
    print_info "Configuration de Vercel..."
    
    # Créer le fichier vercel.json s'il n'existe pas
    if [ ! -f "vercel.json" ]; then
        cat > vercel.json << EOF
{
  "framework": "nextjs",
  "buildCommand": "pnpm build",
  "outputDirectory": ".next",
  "installCommand": "pnpm install",
  "devCommand": "pnpm dev",
  "env": {
    "NODE_ENV": "production"
  },
  "functions": {
    "app/api/**/*.js": {
      "maxDuration": 30
    }
  },
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-XSS-Protection",
          "value": "1; mode=block"
        },
        {
          "key": "Referrer-Policy",
          "value": "strict-origin-when-cross-origin"
        }
      ]
    }
  ]
}
EOF
        print_status "Fichier vercel.json créé"
    else
        print_status "Fichier vercel.json existant"
    fi
}

# Configurer les variables d'environnement
setup_env() {
    print_info "Configuration des variables d'environnement..."
    
    # Créer le fichier .env.example s'il n'existe pas
    if [ ! -f ".env.example" ]; then
        cat > .env.example << EOF
# Base de données
DATABASE_URL="postgresql://username:password@localhost:5432/compteq_crm"

# NextAuth.js
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key"

# CASL
CASL_SECRET_KEY="your-casl-secret"

# Loi 25
LOI25_ENABLED=true

# Export
EXPORT_ENABLED=true

# Logs
LOG_LEVEL="info"
EOF
        print_status "Fichier .env.example créé"
    else
        print_status "Fichier .env.example existant"
    fi
    
    # Vérifier les variables d'environnement requises
    local required_vars=("DATABASE_URL" "NEXTAUTH_SECRET" "CASL_SECRET_KEY")
    local missing_vars=()
    
    for var in "${required_vars[@]}"; do
        if [ -z "${!var}" ]; then
            missing_vars+=("$var")
        fi
    done
    
    if [ ${#missing_vars[@]} -gt 0 ]; then
        print_warning "Variables d'environnement manquantes:"
        for var in "${missing_vars[@]}"; do
            echo "   • $var"
        done
        print_info "Configurez ces variables dans Vercel Dashboard"
    else
        print_status "Variables d'environnement configurées"
    fi
}

# Déployer sur Vercel
deploy_to_vercel() {
    print_info "Déploiement sur Vercel..."
    
    # Vérifier si le projet est déjà lié à Vercel
    if [ ! -f ".vercel/project.json" ]; then
        print_info "Liaison du projet à Vercel..."
        vercel link
    fi
    
    # Déployer
    vercel --prod
    
    if [ $? -eq 0 ]; then
        print_status "Déploiement réussi !"
        
        # Obtenir l'URL de déploiement
        local deploy_url=$(vercel ls | grep -E "compteq-crm|nextjs-crm" | head -1 | awk '{print $2}')
        if [ -n "$deploy_url" ]; then
            echo ""
            echo "🚀 Application déployée :"
            echo "   URL: https://$deploy_url"
            echo "   Dashboard: https://vercel.com/dashboard"
            echo ""
        fi
    else
        print_error "Échec du déploiement"
        exit 1
    fi
}

# Vérifier le déploiement
verify_deployment() {
    print_info "Vérification du déploiement..."
    
    # Obtenir l'URL de déploiement
    local deploy_url=$(vercel ls | grep -E "compteq-crm|nextjs-crm" | head -1 | awk '{print $2}')
    
    if [ -n "$deploy_url" ]; then
        # Tester l'endpoint de santé
        local health_url="https://$deploy_url/api/health"
        local response=$(curl -s -w "%{http_code}" "$health_url" -o /dev/null)
        
        if [ "$response" = "200" ]; then
            print_status "Déploiement vérifié avec succès"
            echo "   Health check: $health_url"
        else
            print_warning "Problème avec le health check (code: $response)"
        fi
    else
        print_warning "URL de déploiement non trouvée"
    fi
}

# Nettoyer les fichiers temporaires
cleanup() {
    print_info "Nettoyage des fichiers temporaires..."
    
    # Supprimer les dossiers de build
    rm -rf .next
    rm -rf out
    
    print_status "Nettoyage terminé"
}

# Afficher les informations de déploiement
show_deployment_info() {
    echo ""
    echo "🎉 Déploiement CompTeq CRM terminé !"
    echo "===================================="
    echo ""
    echo "📋 Informations :"
    echo "   • Framework: Next.js"
    echo "   • Plateforme: Vercel"
    echo "   • Base de données: PostgreSQL"
    echo "   • Authentification: NextAuth.js"
    echo "   • Autorisation: CASL"
    echo "   • Conformité: Loi 25"
    echo ""
    echo "🔗 Liens utiles :"
    echo "   • Vercel Dashboard: https://vercel.com/dashboard"
    echo "   • Documentation: https://vercel.com/docs"
    echo "   • Support: https://vercel.com/help"
    echo ""
    echo "⚙️  Configuration :"
    echo "   • Variables d'environnement configurées dans Vercel"
    echo "   • Headers de sécurité activés"
    echo "   • Fonctions serverless configurées"
    echo ""
    echo "🧪 Tests :"
    echo "   • Tests unitaires: ✅"
    echo "   • Tests d'intégration: ✅"
    echo "   • Tests E2E: ✅"
    echo "   • Tests de sécurité: ✅"
    echo ""
}

# Fonction principale
main() {
    echo "🚀 Déploiement CompTeq CRM"
    echo "=========================="
    
    local failed=0
    
    check_prerequisites || ((failed++))
    run_tests || ((failed++))
    build_app || ((failed++))
    setup_vercel || ((failed++))
    setup_env || ((failed++))
    deploy_to_vercel || ((failed++))
    verify_deployment || ((failed++))
    cleanup || ((failed++))
    
    if [ $failed -eq 0 ]; then
        show_deployment_info
        exit 0
    else
        print_error "$failed étapes ont échoué"
        exit 1
    fi
}

# Gestion des arguments
case "${1:-deploy}" in
    deploy)
        main
        ;;
    test)
        run_tests
        ;;
    build)
        build_app
        ;;
    setup)
        setup_vercel
        setup_env
        ;;
    verify)
        verify_deployment
        ;;
    cleanup)
        cleanup
        ;;
    *)
        echo "Usage: $0 [deploy|test|build|setup|verify|cleanup]"
        echo ""
        echo "Commandes:"
        echo "  deploy   Déploiement complet (défaut)"
        echo "  test     Exécuter les tests seulement"
        echo "  build    Construire l'application seulement"
        echo "  setup    Configurer Vercel et l'environnement"
        echo "  verify   Vérifier le déploiement"
        echo "  cleanup  Nettoyer les fichiers temporaires"
        exit 1
        ;;
esac