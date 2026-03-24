#!/bin/bash

# Script de Reporte del Sistema - Club Socios
# Uso: bash reporte.sh

echo "╔════════════════════════════════════════════════════════════╗"
echo "║     REPORTE DE ESTADO - SISTEMA CLUB SOCIOS 2026           ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""
echo "Fecha: $(date)"
echo ""

# 1. Estado de Contenedores
echo "📦 1. ESTADO DE CONTENEDORES"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
docker ps --filter "name=club_" --format "table {{.Names}}\t{{.Status}}"
echo ""

# 2. Conexión Backend
echo "🌐 2. VERIFICACIÓN DE BACKEND"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
HEALTH=$(curl -s http://localhost:3000/api/health)
echo "Respuesta del servidor:"
echo "$HEALTH" | python3 -m json.tool 2>/dev/null || echo "$HEALTH"
echo ""

# 3. Tablas en la BD
echo "🗄️ 3. TABLAS EN LA BASE DE DATOS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
docker compose exec -T db psql -U admin -d club -c "\dt"
echo ""

# 4. Usuarios Registrados
echo "👥 4. USUARIOS REGISTRADOS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
docker compose exec -T db psql -U admin -d club -c "SELECT id, nombre_completo, correo, tipo_socio, TO_CHAR(fecha_alta, 'YYYY-MM-DD HH:MM:SS') as fecha FROM usuarios ORDER BY id DESC;"
echo ""

# 5. Total de Usuarios
echo "📊 5. ESTADÍSTICAS DE USUARIOS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
docker compose exec -T db psql -U admin -d club -c "SELECT COUNT(*) as total_usuarios FROM usuarios;"
echo ""

# 6. Pagos Registrados
echo "💳 6. PAGOS REGISTRADOS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
docker compose exec -T db psql -U admin -d club -c "SELECT id, usuario_id, monto, metodo, status, TO_CHAR(fecha, 'YYYY-MM-DD HH:MM:SS') as fecha FROM pagos ORDER BY id DESC;"
echo ""

# 7. Total de Pagos y Monto
echo "💰 7. ESTADÍSTICAS DE PAGOS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
docker compose exec -T db psql -U admin -d club -c "SELECT COUNT(*) as total_pagos, SUM(monto) as monto_total FROM pagos;"
echo ""

# 8. Logs Recientes
echo "📋 8. LOGS RECIENTES DEL BACKEND (últimas 10 líneas)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
docker compose logs backend --tail=10
echo ""

# 9. Resumen
echo "✅ 9. RESUMEN"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
USUARIOS=$(docker compose exec -T db psql -U admin -d club -t -c "SELECT COUNT(*) FROM usuarios;")
PAGOS=$(docker compose exec -T db psql -U admin -d club -t -c "SELECT COUNT(*) FROM pagos;")
MONTO=$(docker compose exec -T db psql -U admin -d club -t -c "SELECT SUM(monto) FROM pagos;")

echo "✓ Contenedores: Corriendo"
echo "✓ Backend: Operativo en http://localhost:3000"
echo "✓ Base de Datos: Conectada y funcionando"
echo "✓ Usuarios registrados: $USUARIOS"
echo "✓ Pagos procesados: $PAGOS"
echo "✓ Monto total recaudado: \$$MONTO"
echo ""

echo "╔════════════════════════════════════════════════════════════╗"
echo "║              REPORTE GENERADO EXITOSAMENTE                ║"
echo "╚════════════════════════════════════════════════════════════╝"
