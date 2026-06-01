from django.db.models import Q
from django.shortcuts import render

from inventory.middleware import login_required_warehouse
from inventory.models import Movimiento, TipoMovimiento


@login_required_warehouse
def movements_list_view(request):
    q = request.GET.get('q', '').strip()
    tipo_id = request.GET.get('tipo', '')
    qs = Movimiento.objects.select_related(
        'producto', 'tipo_movimiento', 'usuario', 'proveedor', 'cliente'
    )
    if q:
        qs = qs.filter(Q(producto__nombre__icontains=q) | Q(producto__codigo__icontains=q))
    if tipo_id.isdigit():
        qs = qs.filter(tipo_movimiento_id=int(tipo_id))
    movimientos = qs.order_by('-created_at')[:150]
    tipos = TipoMovimiento.objects.all().order_by('nombre')
    return render(
        request,
        'inventory/movements_list.html',
        {
            'title': 'Movimientos',
            'movimientos': movimientos,
            'tipos': tipos,
            'q': q,
            'tipo_id': tipo_id,
        },
    )
