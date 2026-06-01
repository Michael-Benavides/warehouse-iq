from django.conf import settings


def system_context(request):
    user = getattr(request, 'warehouse_user', None)
    alert_count = 0
    if user:
        from .models import Alerta

        alert_count = Alerta.objects.filter(atendida=False).count()
    return {
        'system_name': settings.SYSTEM_NAME,
        'warehouse_user': user,
        'alert_count': alert_count,
    }
