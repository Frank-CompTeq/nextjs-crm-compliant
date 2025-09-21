#!/bin/bash

# Script de test des APIs CompTeq CRM
# Teste toutes les routes API du CRM

set -e

BASE_URL="http://localhost:3000"
API_BASE="$BASE_URL/api"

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

# Test de santé de l'API
test_health() {
    print_info "Test de santé de l'API..."
    local response=$(curl -s -w "%{http_code}" "$API_BASE/health" -o /dev/null)
    
    if [ "$response" = "200" ]; then
        print_status "API en bonne santé"
        return 0
    else
        print_error "API non accessible (code: $response)"
        return 1
    fi
}

# Test des contacts
test_contacts() {
    print_info "Test des contacts..."
    
    # Test GET /api/contacts
    local get_response=$(curl -s -w "%{http_code}" "$API_BASE/contacts" -o /dev/null)
    if [ "$get_response" = "200" ] || [ "$get_response" = "401" ]; then
        print_status "GET /api/contacts OK"
    else
        print_error "GET /api/contacts FAILED (code: $get_response)"
    fi
    
    # Test POST /api/contacts
    local post_response=$(curl -s -w "%{http_code}" -X POST "$API_BASE/contacts" \
        -H "Content-Type: application/json" \
        -d '{"name":"Test","email":"test@example.com"}' -o /dev/null)
    
    if [ "$post_response" = "201" ] || [ "$post_response" = "401" ] || [ "$post_response" = "400" ]; then
        print_status "POST /api/contacts OK"
    else
        print_error "POST /api/contacts FAILED (code: $post_response)"
    fi
}

# Test des consentements
test_consents() {
    print_info "Test des consentements..."
    
    local response=$(curl -s -w "%{http_code}" "$API_BASE/consents" -o /dev/null)
    
    if [ "$response" = "200" ] || [ "$response" = "401" ]; then
        print_status "GET /api/consents OK"
    else
        print_error "GET /api/consents FAILED (code: $response)"
    fi
}

# Test des exports
test_exports() {
    print_info "Test des exports..."
    
    local response=$(curl -s -w "%{http_code}" "$API_BASE/exports/consents" -o /dev/null)
    
    if [ "$response" = "200" ] || [ "$response" = "401" ]; then
        print_status "GET /api/exports/consents OK"
    else
        print_error "GET /api/exports/consents FAILED (code: $response)"
    fi
}

# Test de l'authentification
test_auth() {
    print_info "Test de l'authentification..."
    
    local response=$(curl -s -w "%{http_code}" "$API_BASE/contacts" -o /dev/null)
    
    if [ "$response" = "401" ]; then
        print_status "Authentification requise"
    elif [ "$response" = "200" ]; then
        print_status "Authentification OK"
    else
        print_error "Problème d'authentification (code: $response)"
    fi
}

# Test des erreurs
test_errors() {
    print_info "Test des erreurs..."
    
    # Test 404
    local not_found=$(curl -s -w "%{http_code}" "$API_BASE/nonexistent" -o /dev/null)
    if [ "$not_found" = "404" ]; then
        print_status "Gestion 404 OK"
    else
        print_error "Gestion 404 FAILED (code: $not_found)"
    fi
}

# Test des headers de sécurité
test_security_headers() {
    print_info "Test des headers de sécurité..."
    
    local headers=$(curl -s -I "$API_BASE/health" | grep -i "x-frame-options\|x-content-type-options\|x-xss-protection" | wc -l)
    
    if [ $headers -gt 0 ]; then
        print_status "Headers de sécurité présents"
    else
        print_error "Headers de sécurité manquants"
    fi
}

# Fonction principale
main() {
    echo "🧪 Test des APIs CompTeq CRM"
    echo "============================"
    
    local failed=0
    
    test_health || ((failed++))
    test_contacts || ((failed++))
    test_consents || ((failed++))
    test_exports || ((failed++))
    test_auth || ((failed++))
    test_errors || ((failed++))
    test_security_headers || ((failed++))
    
    echo ""
    if [ $failed -eq 0 ]; then
        print_status "Tous les tests API sont passés !"
    else
        print_error "$failed tests API ont échoué"
    fi
    
    exit $failed
}

main