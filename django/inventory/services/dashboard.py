from django.db.models import Count, F, Q, Sum

from inventory.models import Alerta, Movimiento, Producto


def get_dashboard_summary():
    """KPI principales del dashboard."""
    return Producto.objects.filter(activo=True).aggregate(
        productos_activos=Count('id'),
        productos_stock_bajo=Count('id', filter=Q(stock_actual__lte=F('stock_minimo'))),
        unidades_totales=Sum('stock_actual'),
    )


def get_recent_movements(limit=15):
    return (
        Movimiento.objects.select_related(
            'producto', 'tipo_movimiento', 'usuario', 'proveedor', 'cliente'
        )
        .order_by('-created_at')[:limit]
    )


def get_low_stock_products(limit=25):
    return (
        Producto.objects.filter(activo=True, stock_actual__lte=F('stock_minimo'))
        .select_related('categoria', 'ubicacion')
        .order_by('stock_actual')[:limit]
    )


def get_pending_alerts(limit=20):
    return (
        Alerta.objects.filter(atendida=False)
        .select_related('producto')
        .order_by('-created_at')[:limit]
    )


def get_movement_stats_by_type():
    """Conteo de movimientos agrupados por tipo (entrada/salida)."""
    return list(
        Movimiento.objects.values('tipo_movimiento__tipo', 'tipo_movimiento__nombre')
        .annotate(total=Count('id'), unidades=Sum('cantidad'))
        .order_by('-total')
    )
