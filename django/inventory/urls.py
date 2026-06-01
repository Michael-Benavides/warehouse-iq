from django.urls import path

from . import views

urlpatterns = [
    path('', views.dashboard_view, name='dashboard'),
    path('auth/login/', views.login_view, name='login'),
    path('auth/logout/', views.logout_view, name='logout'),
    path('products/', views.products_list_view, name='products'),
    path('chatbot/', views.chatbot_page_view, name='chatbot'),
    path('chatbot/message', views.chatbot_api_view, name='chatbot_message'),
]
