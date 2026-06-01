from django.db.models import Q
from django.shortcuts import get_object_or_404, render

from inventory.middleware import login_required_warehouse
from inventory.models import Movimiento, Producto
from inventory.services.stock import productos_con_lotes_activos


@login_required_warehouse
def products_list_view(request):
    q = request.GET.get('q', '').strip()
    categoria_id = request.GET.get('categoria', '')
    qs = Producto.objects.filter(activo=True).select_related('categoria', 'ubicacion')
    if q:
        qs = qs.filter(Q(nombre__icontains=q) | Q(codigo__icontains=q))
    if categoria_id.isdigit():
        qs = qs.filter(categoria_id=int(categoria_id))
    productos = qs.order_by('nombre')[:200]
    return render(
        request,
        'inventory/products_list.html',
        {'title': 'Productos', 'productos': productos, 'q': q},
    )


@login_required_warehouse
def product_detail_view(request, pk):
    producto = get_object_or_404(
        Producto.objects.select_related('categoria', 'ubicacion'), pk=pk, activo=True
    )
    lotes = productos_con_lotes_activos(producto.id)
    movimientos = (
        Movimiento.objects.filter(producto=producto)
        .select_related('tipo_movimiento', 'usuario')
        .order_by('-created_at')[:20]
    )
    return render(
        request,
        'inventory/product_detail.html',
        {
            'title': producto.nombre,
            'producto': producto,
            'lotes': lotes,
            'movimientos': movimientos,
        },
    )
