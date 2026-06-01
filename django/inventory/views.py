import json

from django.db.models import Count, F, Q, Sum
from django.http import JsonResponse
from django.shortcuts import redirect, render
from django.views.decorators.http import require_http_methods

from .auth import authenticate_user
from .middleware import SESSION_USER_KEY, login_required_warehouse
from .models import Alerta, Movimiento, Producto
from .services.chatbot import ask_groq


def login_view(request):
    if request.warehouse_user:
        return redirect('dashboard')
    error = None
    if request.method == 'POST':
        email = request.POST.get('email', '')
        password = request.POST.get('password', '')
        user = authenticate_user(email, password)
        if user:
            request.session[SESSION_USER_KEY] = user.id
            return redirect('dashboard')
        error = 'Credenciales inválidas'
    return render(request, 'inventory/login.html', {'error': error, 'title': 'Ingreso'})


def logout_view(request):
    request.session.flush()
    return redirect('login')


@login_required_warehouse
def dashboard_view(request):
    summary = Producto.objects.filter(activo=True).aggregate(
        productos_activos=Count('id'),
        productos_stock_bajo=Count('id', filter=Q(stock_actual__lte=F('stock_minimo'))),
        unidades_totales=Sum('stock_actual'),
    )
    alertas_pendientes = Alerta.objects.filter(atendida=False).count()
    movimientos = (
        Movimiento.objects.select_related('producto', 'tipo_movimiento')
        .order_by('-created_at')[:8]
    )
    stock_bajo = (
        Producto.objects.filter(activo=True, stock_actual__lte=F('stock_minimo'))
        .select_related('categoria')[:10]
    )
    return render(
        request,
        'inventory/dashboard.html',
        {
            'title': 'Dashboard',
            'summary': summary,
            'alertas_pendientes': alertas_pendientes,
            'movimientos': movimientos,
            'stock_bajo': stock_bajo,
        },
    )


@login_required_warehouse
def products_list_view(request):
    q = request.GET.get('q', '').strip()
    qs = Producto.objects.filter(activo=True).select_related('categoria', 'ubicacion')
    if q:
        qs = qs.filter(Q(nombre__icontains=q) | Q(codigo__icontains=q))
    productos = qs.order_by('nombre')[:100]
    return render(
        request,
        'inventory/products_list.html',
        {'title': 'Productos', 'productos': productos, 'q': q},
    )


@login_required_warehouse
def chatbot_page_view(request):
    return render(request, 'inventory/chatbot.html', {'title': 'Asistente IA'})


@login_required_warehouse
@require_http_methods(['POST'])
def chatbot_api_view(request):
    try:
        body = json.loads(request.body.decode('utf-8'))
        message = (body.get('message') or '').strip()
    except json.JSONDecodeError:
        return JsonResponse({'error': 'JSON inválido'}, status=400)
    if not message:
        return JsonResponse({'error': 'Mensaje vacío'}, status=422)
    try:
        reply = ask_groq(request.warehouse_user, message)
        return JsonResponse({'reply': reply})
    except ValueError as e:
        return JsonResponse({'error': str(e)}, status=502)
