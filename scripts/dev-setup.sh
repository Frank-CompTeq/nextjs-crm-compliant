#!/bin/bash

# Script de configuration pour l'environnement de développement
# CompTeq CRM

echo "🚀 Configuration de l'environnement de développement CompTeq CRM"

# Vérifier les prérequis
echo "📋 Vérification des prérequis..."

if ! command -v node &> /dev/null; then
    echo "❌ Node.js n'est pas installé. Veuillez installer Node.js 18+"
    exit 1
fi

if ! command -v pnpm &> /dev/null; then
    echo "📦 Installation de pnpm..."
    npm install -g pnpm
fi

if ! command -v psql &> /dev/null; then
    echo "⚠️  PostgreSQL n'est pas installé. Assurez-vous d'avoir PostgreSQL 14+"
fi

# Installer les dépendances
echo "📦 Installation des dépendances..."
pnpm install

# Configuration de l'environnement
echo "⚙️  Configuration de l'environnement..."

if [ ! -f .env.local ]; then
    echo "📝 Création du fichier .env.local..."
    cp env.local.example .env.local
    echo "✅ Fichier .env.local créé. Veuillez le configurer avec vos valeurs."
else
    echo "✅ Fichier .env.local existe déjà."
fi

# Configuration de Prisma
echo "🗄️  Configuration de Prisma..."

# Générer le client Prisma
echo "🔧 Génération du client Prisma..."
pnpm prisma:generate

# Vérifier la connexion à la base de données
echo "🔍 Vérification de la connexion à la base de données..."
if pnpm prisma db pull &> /dev/null; then
    echo "✅ Connexion à la base de données réussie."
    
    # Exécuter les migrations
    echo "📊 Exécution des migrations..."
    pnpm prisma:migrate
    
    # Peupler la base avec des données de test
    echo "🌱 Peuplement de la base avec des données de test..."
    pnpm db:seed
    
    echo "✅ Base de données configurée avec succès."
else
    echo "⚠️  Impossible de se connecter à la base de données."
    echo "   Veuillez vérifier votre configuration DATABASE_URL dans .env.local"
    echo "   Exemple: DATABASE_URL=\"postgresql://user:password@localhost:5432/compteq_crm\""
fi

# Vérification des variables d'environnement
echo "🔍 Vérification des variables d'environnement..."

required_vars=("DATABASE_URL" "NEXTAUTH_SECRET" "NEXTAUTH_URL")

for var in "${required_vars[@]}"; do
    if grep -q "^$var=" .env.local && ! grep -q "^$var=<" .env.local; then
        echo "✅ $var configuré"
    else
        echo "⚠️  $var non configuré ou utilise une valeur par défaut"
    fi
done

echo ""
echo "🎉 Configuration terminée !"
echo ""
echo "📋 Prochaines étapes :"
echo "   1. Configurez vos variables d'environnement dans .env.local"
echo "   2. Configurez Amazon SES si vous voulez envoyer des emails"
echo "   3. Lancez le serveur de développement : pnpm dev"
echo ""
echo "🔗 Liens utiles :"
echo "   - Application: http://localhost:3000"
echo "   - Comptes de test:"
echo "     • Admin: admin@compteq.com / admin123"
echo "     • User: user@compteq.com / admin123"
echo ""
echo "📚 Documentation :"
echo "   - README.md pour l'installation complète"
echo "   - docs/SES_SETUP.md pour la configuration email"
echo "   - docs/DEPLOYMENT.md pour le déploiement"
echo ""
echo "🐛 En cas de problème :"
echo "   - Vérifiez les logs dans la console"
echo "   - Consultez la documentation"
echo "   - Vérifiez votre configuration .env.local"
