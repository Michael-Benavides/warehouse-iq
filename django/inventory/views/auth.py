from django.shortcuts import redirect, render

from inventory.auth import authenticate_user
from inventory.middleware import SESSION_USER_KEY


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
