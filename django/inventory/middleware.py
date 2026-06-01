from django.shortcuts import redirect

from .models import Usuario

SESSION_USER_KEY = 'warehouse_user_id'


class WarehouseSessionMiddleware:
    """Carga el usuario de WarehouseIQ desde la sesión (tabla usuarios existente)."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.warehouse_user = None
        uid = request.session.get(SESSION_USER_KEY)
        if uid:
            try:
                request.warehouse_user = Usuario.objects.select_related('rol').get(pk=uid, activo=True)
            except Usuario.DoesNotExist:
                request.session.pop(SESSION_USER_KEY, None)
        response = self.get_response(request)
        return response


def login_required_warehouse(view_func):
    def wrapper(request, *args, **kwargs):
        if not request.warehouse_user:
            return redirect('login')
        return view_func(request, *args, **kwargs)

    return wrapper


def admin_required_warehouse(view_func):
    def wrapper(request, *args, **kwargs):
        if not request.warehouse_user:
            return redirect('login')
        if not request.warehouse_user.is_admin:
            return redirect('dashboard')
        return view_func(request, *args, **kwargs)

    return wrapper
