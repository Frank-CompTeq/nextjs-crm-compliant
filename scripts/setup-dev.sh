#!/bin/bash

# Script de configuration rapide pour l'environnement de développement
# CompTeq CRM

set -e

echo "🚀 Configuration rapide de l'environnement de développement"
echo "=========================================================="

# Vérifier si pnpm est installé
if ! command -v pnpm &> /dev/null; then
    echo "📦 Installation de pnpm..."
    npm install -g pnpm
fi

# Installer les dépendances
echo "📦 Installation des dépendances..."
pnpm install

# Créer le fichier .env.local s'il n'existe pas
if [ ! -f .env.local ]; then
    echo "📝 Création du fichier .env.local..."
    cat > .env.local << EOF
# Base de données (utilisez une base locale ou Docker)
DATABASE_URL="postgresql://compteq:password@localhost:5432/compteq_crm"

# NextAuth
NEXTAUTH_SECRET="dev-secret-key-change-in-production"
NEXTAUTH_URL="http://localhost:3000"

# Email (pour le développement, utilisez MailHog)
EMAIL_FROM="CompTeq <noreply@localhost>"
SES_REGION="ca-central-1"
SES_ACCESS_KEY_ID="dev-access-key"
SES_SECRET_ACCESS_KEY="dev-secret-key"

# IA (optionnel)
AI_ENDPOINT_URL="https://api.openai.com/v1/chat/completions"
AI_API_KEY="dev-ai-key"
EOF
    echo "✅ Fichier .env.local créé avec des valeurs de développement"
else
    echo "✅ Fichier .env.local existe déjà"
fi

# Générer le client Prisma
echo "🔧 Génération du client Prisma..."
pnpm prisma:generate

# Vérifier si Docker est disponible pour la base de données
if command -v docker &> /dev/null && command -v docker-compose &> /dev/null; then
    echo "🐳 Démarrage de la base de données avec Docker..."
    docker-compose up -d postgres
    
    # Attendre que PostgreSQL soit prêt
    echo "⏳ Attente du démarrage de PostgreSQL..."
    sleep 10
    
    # Exécuter les migrations
    echo "📊 Exécution des migrations..."
    pnpm prisma:migrate
    
    # Peupler la base avec des données de test
    echo "🌱 Peuplement de la base avec des données de test..."
    pnpm db:seed
    
    echo "✅ Base de données configurée avec succès"
else
    echo "⚠️  Docker non disponible. Assurez-vous d'avoir PostgreSQL en cours d'exécution"
    echo "   et configurez DATABASE_URL dans .env.local"
fi

echo ""
echo "🎉 Configuration terminée !"
echo ""
echo "📋 Prochaines étapes :"
echo "   1. Lancez le serveur de développement : pnpm dev"
echo "   2. Ouvrez http://localhost:3000"
echo "   3. Connectez-vous avec :"
echo "      • Admin: admin@compteq.com / admin123"
echo "      • User: user@compteq.com / admin123"
echo ""
echo "🔧 Commandes utiles :"
echo "   • pnpm dev          - Serveur de développement"
echo "   • pnpm build        - Build de production"
echo "   • pnpm prisma:studio - Interface Prisma"
echo "   • pnpm lint         - Linter"
echo ""
echo "📚 Documentation :"
echo "   • README.md         - Guide principal"
echo "   • docs/ACCEPTANCE.md - Tests d'acceptation"
echo "   • docs/API.md       - Documentation API"
