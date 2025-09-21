# Configuration Amazon SES pour CompTeq CRM

## 1. Création du Compte AWS

1. Créer un compte AWS si ce n'est pas déjà fait
2. Activer Amazon SES dans la région `ca-central-1` (Canada)
3. Vérifier votre identité d'envoi (domaine ou email)

## 2. Configuration des Identités

### Vérification du Domaine

1. Aller dans SES Console > Identities
2. Cliquer sur "Create identity"
3. Sélectionner "Domain"
4. Entrer votre domaine (ex: `compteq.com`)
5. Activer DKIM signing
6. Noter les enregistrements DNS à ajouter

### Enregistrements DNS

Ajoutez ces enregistrements dans votre DNS :

```dns
; SPF Record
TXT "v=spf1 include:amazonses.com ~all"

; DKIM Records (générés par SES)
TXT "k=rsa; p=YOUR_DKIM_PUBLIC_KEY_1"
TXT "k=rsa; p=YOUR_DKIM_PUBLIC_KEY_2"  
TXT "k=rsa; p=YOUR_DKIM_PUBLIC_KEY_3"

; DMARC Record
TXT "v=DMARC1; p=quarantine; rua=mailto:dmarc@votre-domaine.com"
```

## 3. Création des Credentials IAM

### Politique IAM

```json
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Effect": "Allow",
            "Action": [
                "ses:SendEmail",
                "ses:SendRawEmail",
                "ses:GetSendQuota",
                "ses:GetSendStatistics"
            ],
            "Resource": "*"
        }
    ]
}
```

### Utilisateur IAM

1. Créer un utilisateur IAM
2. Attacher la politique SES
3. Créer des clés d'accès (Access Key ID / Secret Access Key)
4. Configurer dans `.env.local`

## 4. Sortie du Sandbox

Par défaut, SES est en mode sandbox (envoi limité). Pour sortir :

1. Aller dans SES Console > Account dashboard
2. Cliquer sur "Request production access"
3. Remplir le formulaire :
   - Use case: Marketing emails for CRM
   - Website URL: Votre site
   - Expected daily volume: 1000+ emails
   - Bounce/complaint rates: < 5%
   - Process de suppression: Automatique via webhooks

## 5. Configuration des Webhooks

### Création de la Configuration

1. Aller dans SES Console > Configuration sets
2. Créer un nouveau configuration set
3. Ajouter les destinations d'événements :
   - Delivery
   - Open  
   - Click
   - Bounce
   - Complaint
   - Unsubscribe

### Destination Webhook

```
URL: https://votre-domaine.com/api/webhooks/ses
Méthode: POST
Format: JSON
```

### Attachement aux Emails

Dans votre code, ajoutez le header :

```typescript
await transporter.sendMail({
  // ... autres options
  headers: {
    'X-SES-CONFIGURATION-SET': 'your-config-set-name'
  }
})
```

## 6. Test de Configuration

### Test d'Envoi

```bash
curl -X POST http://localhost:3000/api/campaigns/test-campaign/send \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Vérification des Webhooks

```bash
curl -X POST http://localhost:3000/api/webhooks/ses \
  -H "Content-Type: application/json" \
  -d '{
    "Message": "{\"mail\":{\"messageId\":\"test-msg-id\"},\"eventType\":\"delivery\",\"timestamp\":\"2024-01-01T00:00:00Z\"}}"
  }'
```

## 7. Monitoring et Métriques

### Métriques Importantes

- **Bounce Rate** < 5%
- **Complaint Rate** < 0.1%
- **Delivery Rate** > 95%
- **Open Rate** > 20%
- **Click Rate** > 2%

### Alertes Recommandées

1. Bounce rate > 5%
2. Complaint rate > 0.1%
3. Quota d'envoi atteint
4. Erreurs d'envoi

## 8. Conformité CASL

### Exigences Légales

- ✅ Consentement express enregistré
- ✅ Pied légal dans tous les emails
- ✅ Lien de désabonnement fonctionnel
- ✅ Identification de l'expéditeur
- ✅ Adresse physique dans le pied

### Template de Pied Légal

```html
<hr style="margin: 20px 0;">
<div style="font-size: 12px; color: #666; text-align: center;">
  <p><strong>CompTeq Solutions</strong><br>
  123 Rue de la Technologie<br>
  Montréal, QC H1A 1A1<br>
  Canada</p>
  
  <p>Vous recevez cet email car vous êtes abonné à nos communications.</p>
  
  <p><a href="{{unsubscribeUrl}}" style="color: #0066cc;">Se désabonner</a></p>
  
  <p><small>Conformément à la Loi canadienne anti-pourriels (CASL)</small></p>
</div>
```

## 9. Dépannage

### Erreurs Communes

**"Email address not verified"**
- Vérifier votre identité dans SES
- Attendre la vérification DNS

**"Daily sending quota exceeded"**
- Augmenter le quota dans SES
- Implémenter une queue d'envoi

**"Bounce rate too high"**
- Nettoyer votre liste d'emails
- Implémenter la double opt-in
- Vérifier la délivrabilité

### Logs Utiles

```bash
# Logs SES dans CloudWatch
aws logs describe-log-groups --log-group-name-prefix /aws/ses

# Logs de l'application
tail -f logs/application.log | grep SES
```

## 10. Coûts

### Tarification SES (Canada Central)

- **$0.10** pour 1000 emails envoyés
- **$0.12** pour 1000 emails reçus
- **Gratuit** pour les premiers 62,000 emails/mois (si envoyés depuis EC2)

### Optimisation des Coûts

1. Nettoyer régulièrement les listes
2. Implémenter la suppression automatique des bounces
3. Utiliser les templates pour réduire la charge
4. Monitorer les quotas et métriques

---

Pour plus d'informations, consultez la [documentation officielle Amazon SES](https://docs.aws.amazon.com/ses/).
