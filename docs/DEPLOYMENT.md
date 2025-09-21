# Guide de Déploiement - CompTeq CRM

## 1. Préparation de l'Environnement

### Prérequis

- Node.js 18+
- PostgreSQL 14+
- Compte AWS avec SES configuré
- Domaine avec DNS configuré

### Variables d'Environnement

Créer un fichier `.env.production` :

```env
# Base de données
DATABASE_URL="postgresql://user:password@host:5432/compteq_crm_prod"

# NextAuth
NEXTAUTH_SECRET="your-production-secret-key-32-chars-min"
NEXTAUTH_URL="https://votre-domaine.com"

# Email
EMAIL_FROM="CompTeq <noreply@votre-domaine.com>"
SES_REGION="ca-central-1"
SES_ACCESS_KEY_ID="your-production-access-key"
SES_SECRET_ACCESS_KEY="your-production-secret-key"

# IA (optionnel)
AI_ENDPOINT_URL="https://your-ai-service.com/api/generate"
AI_API_KEY="your-production-ai-key"
```

## 2. Déploiement Vercel (Recommandé)

### Configuration Vercel

1. **Installer Vercel CLI**
```bash
npm i -g vercel
```

2. **Déployer**
```bash
vercel --prod
```

3. **Configurer les variables d'environnement**
```bash
vercel env add DATABASE_URL
vercel env add NEXTAUTH_SECRET
vercel env add NEXTAUTH_URL
vercel env add EMAIL_FROM
vercel env add SES_REGION
vercel env add SES_ACCESS_KEY_ID
vercel env add SES_SECRET_ACCESS_KEY
```

### Configuration de la Base de Données

1. **Créer une base PostgreSQL** (ex: Neon, Supabase, Railway)
2. **Exécuter les migrations**
```bash
vercel env pull .env.production
npx prisma migrate deploy
npx prisma db seed
```

### Configuration DNS

Ajouter les enregistrements DNS :

```dns
; Point vers Vercel
CNAME www.votre-domaine.com cname.vercel-dns.com
CNAME votre-domaine.com cname.vercel-dns.com

; Email (pour SES)
TXT "v=spf1 include:amazonses.com ~all"
TXT "k=rsa; p=YOUR_DKIM_PUBLIC_KEY"
TXT "v=DMARC1; p=quarantine; rua=mailto:dmarc@votre-domaine.com"
```

## 3. Déploiement Docker

### Dockerfile

```dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --only=production

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000

CMD ["node", "server.js"]
```

### Docker Compose

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=${DATABASE_URL}
      - NEXTAUTH_SECRET=${NEXTAUTH_SECRET}
      - NEXTAUTH_URL=${NEXTAUTH_URL}
      - EMAIL_FROM=${EMAIL_FROM}
      - SES_REGION=${SES_REGION}
      - SES_ACCESS_KEY_ID=${SES_ACCESS_KEY_ID}
      - SES_SECRET_ACCESS_KEY=${SES_SECRET_ACCESS_KEY}
    depends_on:
      - postgres

  postgres:
    image: postgres:14
    environment:
      - POSTGRES_DB=compteq_crm
      - POSTGRES_USER=compteq
      - POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

volumes:
  postgres_data:
```

### Déploiement

```bash
# Build et démarrage
docker-compose up -d

# Exécuter les migrations
docker-compose exec app npx prisma migrate deploy
docker-compose exec app npx prisma db seed
```

## 4. Déploiement Kubernetes

### Déploiement

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: compteq-crm
spec:
  replicas: 3
  selector:
    matchLabels:
      app: compteq-crm
  template:
    metadata:
      labels:
        app: compteq-crm
    spec:
      containers:
      - name: compteq-crm
        image: compteq/crm:latest
        ports:
        - containerPort: 3000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: compteq-secrets
              key: database-url
        - name: NEXTAUTH_SECRET
          valueFrom:
            secretKeyRef:
              name: compteq-secrets
              key: nextauth-secret
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
---
apiVersion: v1
kind: Service
metadata:
  name: compteq-crm-service
spec:
  selector:
    app: compteq-crm
  ports:
    - protocol: TCP
      port: 80
      targetPort: 3000
  type: LoadBalancer
```

### Secrets

```bash
kubectl create secret generic compteq-secrets \
  --from-literal=database-url="postgresql://..." \
  --from-literal=nextauth-secret="your-secret"
```

## 5. Configuration de la Production

### Sécurité

1. **HTTPS Obligatoire**
```javascript
// next.config.js
module.exports = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains'
          }
        ]
      }
    ]
  }
}
```

2. **Rate Limiting**
```javascript
// middleware.ts (déjà configuré)
export function middleware(request: NextRequest) {
  // Rate limiting configuré
}
```

3. **CSP Headers**
```javascript
// next.config.js
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: "default-src 'self'; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'"
  }
]
```

### Monitoring

1. **Health Check**
```javascript
// app/api/health/route.ts
export async function GET() {
  return NextResponse.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString() 
  })
}
```

2. **Logging**
```javascript
// lib/logger.ts
import winston from 'winston'

export const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' })
  ]
})
```

### Backup

1. **Base de Données**
```bash
# Backup quotidien
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d).sql

# Restauration
psql $DATABASE_URL < backup_20240101.sql
```

2. **Fichiers**
```bash
# Backup des uploads
tar -czf uploads_backup_$(date +%Y%m%d).tar.gz uploads/
```

## 6. Tests de Production

### Tests de Santé

```bash
# Health check
curl https://votre-domaine.com/api/health

# Test d'authentification
curl -X POST https://votre-domaine.com/api/auth/signin \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@compteq.com","password":"admin123"}'

# Test d'envoi email
curl -X POST https://votre-domaine.com/api/campaigns/test/send \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Tests de Performance

```bash
# Load testing avec Artillery
npm install -g artillery

# artillery.yml
config:
  target: 'https://votre-domaine.com'
  phases:
    - duration: 60
      arrivalRate: 10
scenarios:
  - name: "Dashboard"
    requests:
      - get:
          url: "/dashboard"
```

## 7. Maintenance

### Mises à Jour

```bash
# Mise à jour du code
git pull origin main
npm ci
npm run build

# Mise à jour de la base
npx prisma migrate deploy
npx prisma generate

# Redémarrage
pm2 restart compteq-crm
```

### Monitoring

1. **Métriques à surveiller**
   - Temps de réponse API
   - Taux d'erreur 4xx/5xx
   - Utilisation CPU/Mémoire
   - Quota SES utilisé
   - Taux de bounce/complaint

2. **Alertes**
   - Erreurs > 5%
   - Temps de réponse > 2s
   - Quota SES > 80%
   - Bounce rate > 5%

### Logs

```bash
# Logs d'application
tail -f logs/application.log

# Logs d'erreurs
tail -f logs/error.log

# Logs de base de données
tail -f logs/database.log
```

## 8. Dépannage

### Problèmes Courants

**Erreur de connexion DB**
```bash
# Vérifier la connexion
npx prisma db pull
```

**Erreur SES**
```bash
# Tester SES
aws ses get-send-quota --region ca-central-1
```

**Erreur NextAuth**
```bash
# Vérifier les secrets
echo $NEXTAUTH_SECRET
```

### Rollback

```bash
# Rollback de code
git revert HEAD
npm run build

# Rollback de base
npx prisma migrate reset
npx prisma db seed
```

---

Pour plus d'aide, consultez la [documentation Next.js](https://nextjs.org/docs/deployment) et [Vercel](https://vercel.com/docs).
