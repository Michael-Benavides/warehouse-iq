from inventory.models import Lote, Producto


def productos_con_lotes_activos(producto_id=None):
    qs = Lote.objects.filter(activo=True, cantidad__gt=0).select_related('producto')
    if producto_id:
        qs = qs.filter(producto_id=producto_id)
    return qs.order_by('fecha_vencimiento', 'fecha_ingreso')


def resumen_lotes_por_producto():
    """Lista productos con cantidad de lotes activos."""
    productos = Producto.objects.filter(activo=True).prefetch_related('lote_set')
    result = []
    for p in productos:
        lotes = [l for l in p.lote_set.all() if l.activo and l.cantidad > 0]
        if lotes:
            result.append({'producto': p, 'lotes': lotes, 'total_lote': sum(l.cantidad for l in lotes)})
    return result


def lotes_proximos_vencer(dias=30):
    from datetime import date, timedelta

    limite = date.today() + timedelta(days=dias)
    return (
        Lote.objects.filter(
            activo=True,
            cantidad__gt=0,
            fecha_vencimiento__isnull=False,
            fecha_vencimiento__lte=limite,
        )
        .select_related('producto')
        .order_by('fecha_vencimiento')
    )
