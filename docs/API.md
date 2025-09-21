# API Reference - CompTeq CRM

## Base URL

```
Production: https://votre-domaine.com/api
Development: http://localhost:3000/api
```

## Authentication

Toutes les routes API (sauf `/auth/*` et `/webhooks/*`) nécessitent une authentification via session NextAuth.

```typescript
// Headers requis
{
  "Authorization": "Bearer <session-token>",
  "Content-Type": "application/json"
}
```

## Endpoints

### Authentication

#### POST /auth/signin
Connexion utilisateur.

**Body:**
```json
{
  "email": "admin@compteq.com",
  "password": "admin123"
}
```

**Response:**
```json
{
  "user": {
    "id": "user-id",
    "email": "admin@compteq.com",
    "name": "Administrateur",
    "role": "ADMIN"
  }
}
```

### Contacts

#### GET /contacts
Récupérer la liste des contacts.

**Query Parameters:**
- `page` (number, optional): Page number (default: 1)
- `limit` (number, optional): Items per page (default: 50)
- `search` (string, optional): Search term

**Response:**
```json
{
  "contacts": [
    {
      "id": "contact-id",
      "email": "jean.dupont@example.com",
      "firstName": "Jean",
      "lastName": "Dupont",
      "phone": "+1-514-555-0123",
      "language": "fr",
      "country": "CA",
      "province": "QC",
      "source": "website",
      "tags": ["premium", "montreal"],
      "organisation": {
        "name": "CompTeq Solutions"
      },
      "consents": [...],
      "subscriptions": [...],
      "createdAt": "2024-01-15T10:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 156,
    "pages": 4
  }
}
```

#### POST /contacts
Créer un nouveau contact.

**Body:**
```json
{
  "email": "nouveau@example.com",
  "firstName": "Nouveau",
  "lastName": "Contact",
  "phone": "+1-514-555-0123",
  "language": "fr",
  "country": "CA",
  "province": "QC",
  "source": "website",
  "tags": ["lead"],
  "organisationId": "org-id"
}
```

**Response:** Contact créé (même format que GET)

### Leads

#### GET /leads
Récupérer la liste des leads.

**Response:**
```json
{
  "leads": [
    {
      "id": "lead-id",
      "contact": {
        "firstName": "Jean",
        "lastName": "Dupont",
        "email": "jean.dupont@example.com"
      },
      "amount": 25000,
      "probability": 20,
      "nextActionAt": "2024-02-15T10:00:00Z",
      "status": "open",
      "stage": {
        "id": "stage-id",
        "name": "Prospect",
        "order": 1
      },
      "pipeline": {
        "name": "Ventes"
      }
    }
  ]
}
```

#### PATCH /leads/[id]
Mettre à jour un lead.

**Body:**
```json
{
  "stageId": "new-stage-id",
  "amount": 30000,
  "probability": 50,
  "nextActionAt": "2024-02-20T10:00:00Z",
  "status": "open"
}
```

**Response:** Lead mis à jour

### Consents

#### GET /consents
Récupérer la liste des consentements.

**Query Parameters:**
- `contactId` (string, optional): Filtrer par contact
- `channel` (string, optional): Filtrer par canal (email, sms)
- `purpose` (string, optional): Filtrer par objectif

**Response:**
```json
{
  "consents": [
    {
      "id": "consent-id",
      "channel": "email",
      "mode": "EXPRESS",
      "purpose": "newsletter-leads",
      "proofJson": {
        "ip": "192.168.1.100",
        "userAgent": "Mozilla/5.0...",
        "formUrl": "https://compteq.com/contact",
        "checkboxText": "J'accepte de recevoir des communications"
      },
      "obtainedAt": "2024-01-15T10:00:00Z",
      "expiresAt": null,
      "source": "website",
      "contact": {
        "email": "jean.dupont@example.com",
        "firstName": "Jean",
        "lastName": "Dupont"
      }
    }
  ]
}
```

#### POST /consents
Créer un nouveau consentement.

**Body:**
```json
{
  "contactId": "contact-id",
  "channel": "email",
  "mode": "EXPRESS",
  "purpose": "newsletter-leads",
  "proofJson": {
    "ip": "192.168.1.100",
    "userAgent": "Mozilla/5.0...",
    "formUrl": "https://compteq.com/contact",
    "checkboxText": "J'accepte de recevoir des communications"
  },
  "obtainedAt": "2024-01-15T10:00:00Z",
  "expiresAt": null,
  "source": "website"
}
```

### Campaigns

#### GET /campaigns
Récupérer la liste des campagnes.

**Response:**
```json
{
  "campaigns": [
    {
      "id": "campaign-id",
      "name": "Newsletter Q1 2024",
      "status": "draft",
      "scheduledAt": null,
      "sentAt": null,
      "list": {
        "name": "Newsletter Leads",
        "subscriptions": [
          {
            "status": "SUBSCRIBED"
          }
        ]
      },
      "messages": [],
      "createdAt": "2024-01-15T10:00:00Z"
    }
  ]
}
```

#### POST /campaigns/[id]/send
Envoyer une campagne.

**Response:**
```json
{
  "message": "Campagne envoyée",
  "results": {
    "sent": 150,
    "failed": 5,
    "errors": []
  }
}
```

### Webhooks

#### POST /webhooks/ses
Webhook Amazon SES pour les événements email.

**Body:**
```json
{
  "Message": "{\"mail\":{\"messageId\":\"msg-id\"},\"eventType\":\"delivery\",\"timestamp\":\"2024-01-01T00:00:00Z\"}"
}
```

**Response:**
```json
{
  "message": "Webhook processed successfully"
}
```

### AI

#### POST /ai/reply-draft
Générer un brouillon de réponse IA.

**Body:**
```json
{
  "threadId": "thread-id",
  "context": "Contexte additionnel pour la réponse"
}
```

**Response:**
```json
{
  "message": "Brouillon généré avec succès",
  "threadMessageId": "message-id",
  "draft": "Bonjour Jean,\n\nMerci pour votre message...",
  "report": {
    "confidence": 0.8,
    "suggestions": ["Vérifiez le ton", "Adaptez selon le contexte"],
    "reasoning": "Réponse générée par le service IA"
  }
}
```

### Subscriptions

#### POST /subscriptions/unsubscribe
Désabonnement one-click.

**Body:**
```json
{
  "subscriptionId": "subscription-id"
}
```

**Response:**
```json
{
  "message": "Désabonnement réussi",
  "subscription": {
    "id": "subscription-id",
    "status": "UNSUBSCRIBED",
    "unsubAt": "2024-01-15T10:00:00Z"
  }
}
```

### Exports

#### GET /exports/consents
Exporter les consentements en CSV.

**Query Parameters:**
- `format` (string, optional): Format d'export (csv, json, default: csv)
- `startDate` (string, optional): Date de début (ISO 8601)
- `endDate` (string, optional): Date de fin (ISO 8601)

**Response:** Fichier CSV ou JSON

#### GET /exports/unsubscribes
Exporter les désabonnements en CSV.

**Query Parameters:**
- `format` (string, optional): Format d'export (csv, json, default: csv)
- `startDate` (string, optional): Date de début (ISO 8601)
- `endDate` (string, optional): Date de fin (ISO 8601)

**Response:** Fichier CSV ou JSON

## Error Responses

### 400 Bad Request
```json
{
  "error": "Données invalides",
  "details": [
    {
      "field": "email",
      "message": "Email invalide"
    }
  ]
}
```

### 401 Unauthorized
```json
{
  "error": "Non autorisé"
}
```

### 403 Forbidden
```json
{
  "error": "Permissions insuffisantes"
}
```

### 404 Not Found
```json
{
  "error": "Ressource non trouvée"
}
```

### 429 Too Many Requests
```json
{
  "error": "Too Many Requests",
  "retryAfter": 60
}
```

### 500 Internal Server Error
```json
{
  "error": "Erreur interne du serveur"
}
```

## Rate Limiting

- **Webhooks**: 100 requests/minute
- **Campaigns**: 10 requests/minute
- **AI**: 50 requests/minute
- **Other APIs**: 1000 requests/minute

## Pagination

Toutes les listes supportent la pagination :

```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 150,
    "pages": 3
  }
}
```

## Filtering

Les endpoints de liste supportent le filtrage :

```
GET /contacts?search=jean&page=1&limit=25
GET /consents?channel=email&purpose=newsletter
GET /leads?status=open&stageId=stage-123
```

## Sorting

```json
{
  "orderBy": "createdAt",
  "order": "desc"
}
```

## Examples

### Créer un contact avec consentement

```bash
# 1. Créer le contact
curl -X POST /api/contacts \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "email": "nouveau@example.com",
    "firstName": "Nouveau",
    "lastName": "Contact",
    "language": "fr"
  }'

# 2. Ajouter le consentement
curl -X POST /api/consents \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "contactId": "contact-id",
    "channel": "email",
    "mode": "EXPRESS",
    "purpose": "newsletter-leads",
    "proofJson": {
      "ip": "192.168.1.100",
      "userAgent": "Mozilla/5.0...",
      "formUrl": "https://compteq.com/contact",
      "checkboxText": "J'\''accepte de recevoir des communications"
    },
    "obtainedAt": "2024-01-15T10:00:00Z"
  }'
```

### Envoyer une campagne

```bash
# 1. Créer la campagne
curl -X POST /api/campaigns \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "name": "Newsletter Q1",
    "listId": "list-id",
    "status": "ready"
  }'

# 2. Envoyer la campagne
curl -X POST /api/campaigns/campaign-id/send \
  -H "Authorization: Bearer TOKEN"
```

### Tester un webhook SES

```bash
curl -X POST /api/webhooks/ses \
  -H "Content-Type: application/json" \
  -d '{
    "Message": "{\"mail\":{\"messageId\":\"test-msg-id\"},\"eventType\":\"delivery\",\"timestamp\":\"2024-01-01T00:00:00Z\"}"
  }'
```

---

Pour plus d'informations, consultez le [README principal](README.md) et les [tests d'acceptation](ACCEPTANCE.md).
