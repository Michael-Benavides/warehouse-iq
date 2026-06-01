import json

from django.db.models import Count, F, Q, Sum

from inventory.models import Alerta, Cliente, Movimiento, Producto, Proveedor


def build_inventory_context(user):
    summary = Producto.objects.filter(activo=True).aggregate(
        productos_activos=Count('id'),
        productos_stock_bajo=Count('id', filter=Q(stock_actual__lte=F('stock_minimo'))),
        unidades_totales=Sum('stock_actual'),
    )

    alert_summary = Alerta.objects.aggregate(
        alertas_pendientes=Count('id', filter=Q(atendida=False)),
        alertas_totales=Count('id'),
    )

    low_stock = (
        Producto.objects.filter(activo=True, stock_actual__lte=F('stock_minimo'))
        .select_related('categoria')
        .order_by('stock_actual')[:25]
    )

    recent_movements = (
        Movimiento.objects.select_related('producto', 'tipo_movimiento')
        .order_by('-created_at')[:15]
    )

    is_admin = user and user.is_admin
    proveedores_qs = Proveedor.objects.all().order_by('nombre')[:20] if is_admin else Proveedor.objects.filter(activo=True).order_by('nombre')[:10]
    clientes_qs = Cliente.objects.all().order_by('nombre')[:20] if is_admin else Cliente.objects.filter(activo=True).order_by('nombre')[:10]

    ctx = {
        'resumen': {
            'productos_activos': summary['productos_activos'] or 0,
            'productos_stock_bajo': summary['productos_stock_bajo'] or 0,
            'unidades_totales': int(summary['unidades_totales'] or 0),
        },
        'alertas_resumen': {
            'alertas_pendientes': alert_summary['alertas_pendientes'] or 0,
            'alertas_totales': alert_summary['alertas_totales'] or 0,
        },
        'stock_bajo': [
            {
                'codigo': p.codigo,
                'nombre': p.nombre,
                'stock_actual': p.stock_actual,
                'stock_minimo': p.stock_minimo,
                'categoria': p.categoria.nombre,
            }
            for p in low_stock
        ],
        'movimientos_recientes': [
            {
                'fecha': str(m.fecha),
                'codigo': m.producto.codigo,
                'producto': m.producto.nombre,
                'tipo': m.tipo_movimiento.nombre,
                'flujo': m.tipo_movimiento.tipo,
                'cantidad': m.cantidad,
            }
            for m in recent_movements
        ],
        'proveedores': [{'nombre': p.nombre, 'ruc_nit': p.ruc_nit, 'activo': p.activo} for p in proveedores_qs],
        'clientes': [
            {
                'nombre': c.nombre,
                'identificacion': c.identificacion,
                'nivel_fidelidad': c.nivel_fidelidad,
                'puntos_fidelizacion': c.puntos_fidelizacion,
                'activo': c.activo,
            }
            for c in clientes_qs
        ],
        'rol': user.rol.nombre if user else None,
        'usuario': {'nombre': user.nombre, 'email': user.email} if user else None,
    }
    return ctx


def context_to_prompt_text(ctx):
    return json.dumps(ctx, indent=2, ensure_ascii=False)
