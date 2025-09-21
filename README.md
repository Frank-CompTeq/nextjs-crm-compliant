# CompTeq CRM - Système de Gestion Client Conforme CASL/Loi 25

Un CRM moderne et conforme aux réglementations canadiennes et québécoises, construit avec Next.js, TypeScript, Prisma et PostgreSQL.

## 🚀 Fonctionnalités Principales

- **Dashboard Complet** - Vue d'ensemble des métriques et activités
- **Pipeline Kanban** - Gestion visuelle des leads avec drag & drop
- **Gestion des Contacts** - Base de données clients avec historique complet
- **Campagnes Email** - Marketing automation avec Amazon SES
- **Conformité CASL/Loi 25** - Gestion des consentements et désabonnements
- **Proxy IA** - Génération automatique de réponses
- **Webhooks SES** - Suivi des événements email en temps réel
- **Exports CSV** - Rapports de conformité et données clients
- **RBAC** - Contrôle d'accès basé sur les rôles (ADMIN, USER, VIEWER)

## 🛠️ Stack Technologique

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Next.js API Routes, NextAuth.js, Zod validation
- **Base de Données**: PostgreSQL avec Prisma ORM
- **Email**: Amazon SES avec Nodemailer
- **UI/UX**: Radix UI, Lucide Icons, dnd-kit pour le Kanban
- **Sécurité**: JWT, bcrypt, rate limiting, RBAC

## 📋 Prérequis

- Node.js 18+ et pnpm
- PostgreSQL 14+
- Compte AWS avec SES configuré
- (Optionnel) Service IA externe pour les réponses automatiques

## 🚀 Installation

### 1. Cloner et Installer

```bash
git clone <repository-url>
cd nextjs-crm-compliant
pnpm install
```

### 2. Configuration de la Base de Données

```bash
# Créer une base PostgreSQL
createdb compteq_crm

# Copier le fichier d'environnement
cp env.local.example .env.local

# Configurer les variables d'environnement (voir section Configuration)
```

### 3. Configuration Prisma

```bash
# Générer le client Prisma
pnpm prisma:generate

# Exécuter les migrations
pnpm prisma:migrate

# Peupler la base avec des données de test
pnpm db:seed
```

### 4. Démarrage

```bash
# Mode développement
pnpm dev

# Mode production
pnpm build
pnpm start
```

L'application sera accessible sur `http://localhost:3000`

## ⚙️ Configuration

### Variables d'Environnement (.env.local)

```env
# Base de données
DATABASE_URL="postgresql://user:password@localhost:5432/compteq_crm"

# NextAuth
NEXTAUTH_SECRET="your-secret-key-here"
NEXTAUTH_URL="http://localhost:3000"

# Email Amazon SES
EMAIL_FROM="CompTeq <noreply@votre-domaine.com>"
SES_REGION="ca-central-1"
SES_ACCESS_KEY_ID="your-access-key"
SES_SECRET_ACCESS_KEY="your-secret-key"

# IA (optionnel)
AI_ENDPOINT_URL="https://your-ai-service.com/api/generate"
AI_API_KEY="your-ai-api-key"
```

### Configuration SES

1. **Créer un compte AWS** et activer SES
2. **Vérifier votre domaine** d'envoi dans SES
3. **Configurer SPF/DKIM** pour votre domaine
4. **Sortir du sandbox** SES pour envoyer à tous les emails
5. **Configurer les webhooks** SES vers `/api/webhooks/ses`

### Configuration DNS

Ajoutez ces enregistrements DNS pour votre domaine :

```dns
; SPF Record
TXT "v=spf1 include:amazonses.com ~all"

; DKIM (généré par SES)
TXT "k=rsa; p=YOUR_DKIM_PUBLIC_KEY"

; DMARC
TXT "v=DMARC1; p=quarantine; rua=mailto:dmarc@votre-domaine.com"
```

## 📊 Architecture

### Structure des Dossiers

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # Routes API
│   │   ├── auth/          # NextAuth
│   │   ├── contacts/      # Gestion contacts
│   │   ├── leads/         # Gestion leads
│   │   ├── campaigns/     # Campagnes email
│   │   ├── webhooks/      # Webhooks SES
│   │   ├── ai/           # Proxy IA
│   │   └── exports/      # Exports CSV
│   ├── dashboard/         # Dashboard principal
│   ├── contacts/          # Pages contacts
│   ├── leads/             # Pipeline Kanban
│   ├── campaigns/         # Gestion campagnes
│   └── preferences/       # Centre préférences
├── components/            # Composants React
│   ├── ui/               # Composants shadcn/ui
│   └── layout/           # Layout et navigation
├── lib/                   # Utilitaires
│   ├── auth.ts           # Configuration NextAuth
│   ├── prisma.ts         # Client Prisma
│   ├── email.ts          # Service email SES
│   └── utils.ts          # Fonctions utilitaires
└── types/                 # Types TypeScript
```

### Modèle de Données

Le schéma Prisma inclut :
- **Users** - Utilisateurs avec rôles RBAC
- **Contacts** - Base clients avec métadonnées
- **Leads** - Pipeline de ventes avec stages
- **Consents** - Consentements CASL avec preuves
- **Subscriptions** - Abonnements aux listes
- **Campaigns/Messages** - Campagnes email
- **Events** - Suivi des événements email
- **Threads** - Conversations avec IA

## 🔐 Sécurité et Conformité

### CASL (Loi Canadienne Anti-Pourriels)

- ✅ Consentement express enregistré avec preuves
- ✅ Pied légal dans tous les emails
- ✅ Désabonnement one-click fonctionnel
- ✅ Identification claire de l'expéditeur
- ✅ Enregistrement des preuves de consentement

### Loi 25 (Québec)

- ✅ Collecte minimale de données
- ✅ Transparence des traitements
- ✅ Droits d'accès et de rectification
- ✅ Exports de données personnelles
- ✅ Consentement explicite

### Sécurité

- ✅ Authentification NextAuth avec JWT
- ✅ Contrôle d'accès basé sur les rôles
- ✅ Validation Zod sur toutes les entrées
- ✅ Rate limiting sur les endpoints sensibles
- ✅ Chiffrement des mots de passe (bcrypt)
- ✅ Tokens sécurisés pour les désabonnements

## 🧪 Tests

### Tests Manuels

Voir [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md) pour la suite complète de tests d'acceptation.

### Cas de Test Critiques

1. **Consentement** - Création avec mode EXPRESS visible dans /consents
2. **Kanban** - Drag & drop met à jour stageId en DB
3. **Campagne** - Envoi crée messages et statut QUEUED→SENT
4. **Webhook** - Bounce met à jour Message et Subscription
5. **Désabonnement** - Token valide met à jour Subscription
6. **IA** - Proxy génère draft avec llmState et llmReport

## 📈 Performance

### Optimisations

- **Prisma** - Requêtes optimisées avec `include` sélectif
- **Next.js** - App Router avec Server Components
- **Caching** - Mise en cache des sessions et données
- **Pagination** - Pagination sur toutes les listes
- **Rate Limiting** - Protection contre les abus

### Capacité

Optimisé pour environ :
- **200 clients** simultanés
- **10 leads actifs** par utilisateur
- **1000 emails/heure** via SES
- **10 webhooks/seconde** SES

## 🚀 Déploiement

### Vercel (Recommandé)

```bash
# Installer Vercel CLI
npm i -g vercel

# Déployer
vercel

# Configurer les variables d'environnement dans Vercel
```

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

### Variables de Production

- `DATABASE_URL` - PostgreSQL de production
- `NEXTAUTH_SECRET` - Clé secrète forte
- `SES_*` - Credentials AWS SES production
- `NEXTAUTH_URL` - URL de production

## 📚 Documentation

- [Tests d'Acceptation](docs/ACCEPTANCE.md)
- [Configuration SES](docs/SES_SETUP.md)
- [Guide de Déploiement](docs/DEPLOYMENT.md)
- [API Reference](docs/API.md)

## 🤝 Contribution

1. Fork le projet
2. Créer une branche feature (`git checkout -b feature/AmazingFeature`)
3. Commit les changements (`git commit -m 'Add AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrir une Pull Request

## 📄 Licence

Ce projet est sous licence MIT. Voir [LICENSE](LICENSE) pour plus de détails.

## 🆘 Support

- **Email**: support@compteq.com
- **Documentation**: [docs/](docs/)
- **Issues**: GitHub Issues
- **Discord**: [Serveur Communauté](https://discord.gg/compteq)

## 🙏 Remerciements

- [Next.js](https://nextjs.org/) - Framework React
- [Prisma](https://prisma.io/) - ORM moderne
- [shadcn/ui](https://ui.shadcn.com/) - Composants UI
- [Amazon SES](https://aws.amazon.com/ses/) - Service email
- [Tailwind CSS](https://tailwindcss.com/) - Framework CSS

---

**CompTeq CRM** - CRM moderne et conforme aux réglementations canadiennes 🇨🇦
