import csv
import io
from datetime import date, timedelta

from django.db.models import F

from inventory.models import Cliente, Movimiento, Producto


def inventory_rows():
    """Filas para reporte de inventario."""
    qs = Producto.objects.filter(activo=True).select_related('categoria', 'ubicacion').order_by('nombre')
    for p in qs:
        yield {
            'codigo': p.codigo,
            'nombre': p.nombre,
            'categoria': p.categoria.nombre,
            'stock_actual': p.stock_actual,
            'stock_minimo': p.stock_minimo,
            'precio_compra': str(p.precio_compra),
            'precio_venta': str(p.precio_venta),
            'ubicacion': p.ubicacion.nombre if p.ubicacion else '',
            'estado_stock': p.stock_estado,
        }


def movements_rows(days=30):
    """Movimientos recientes para reporte."""
    since = date.today() - timedelta(days=days)
    qs = (
        Movimiento.objects.filter(fecha__gte=since)
        .select_related('producto', 'tipo_movimiento', 'usuario')
        .order_by('-fecha', '-created_at')
    )
    for m in qs:
        yield {
            'fecha': str(m.fecha),
            'codigo': m.producto.codigo,
            'producto': m.producto.nombre,
            'tipo': m.tipo_movimiento.nombre,
            'flujo': m.tipo_movimiento.tipo,
            'cantidad': m.cantidad,
            'stock_anterior': m.stock_anterior,
            'stock_nuevo': m.stock_nuevo,
            'usuario': m.usuario.nombre,
        }


def loyalty_rows():
    """Clientes y puntos de fidelización."""
    for c in Cliente.objects.filter(activo=True).order_by('-puntos_fidelizacion'):
        yield {
            'nombre': c.nombre,
            'identificacion': c.identificacion or '',
            'nivel': c.nivel_fidelidad,
            'puntos': c.puntos_fidelizacion,
            'email': c.email or '',
        }


def build_csv(fieldnames, rows):
    """Genera CSV en memoria."""
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=fieldnames, extrasaction='ignore')
    writer.writeheader()
    for row in rows:
        writer.writerow(row)
    return buffer.getvalue()


def inventory_csv():
    fields = [
        'codigo', 'nombre', 'categoria', 'stock_actual', 'stock_minimo',
        'precio_compra', 'precio_venta', 'ubicacion', 'estado_stock',
    ]
    return build_csv(fields, inventory_rows())


def movements_csv(days=30):
    fields = [
        'fecha', 'codigo', 'producto', 'tipo', 'flujo', 'cantidad',
        'stock_anterior', 'stock_nuevo', 'usuario',
    ]
    return build_csv(fields, movements_rows(days=days))


def loyalty_csv():
    fields = ['nombre', 'identificacion', 'nivel', 'puntos', 'email']
    return build_csv(fields, loyalty_rows())


def low_stock_count():
    return Producto.objects.filter(
        activo=True, stock_actual__lte=F('stock_minimo')
    ).count()
