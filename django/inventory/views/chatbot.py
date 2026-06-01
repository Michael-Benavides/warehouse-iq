import json

from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.http import require_http_methods

from inventory.middleware import login_required_warehouse
from inventory.services.chatbot import ask_groq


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
