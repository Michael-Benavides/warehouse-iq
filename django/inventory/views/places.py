from django.db.models import Q
from django.shortcuts import render

from inventory.middleware import login_required_warehouse
from inventory.models import Ubicacion


@login_required_warehouse
def locations_list_view(request):
    q = request.GET.get('q', '').strip()
    qs = Ubicacion.objects.all()
    if q:
        qs = qs.filter(Q(nombre__icontains=q) | Q(zona__icontains=q))
    ubicaciones = qs.order_by('zona', 'nombre')[:200]
    return render(
        request,
        'inventory/locations_list.html',
        {'title': 'Ubicaciones', 'ubicaciones': ubicaciones, 'q': q},
    )
