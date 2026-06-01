from django.urls import path

from . import views

urlpatterns = [
    path('', views.dashboard_view, name='dashboard'),
    path('auth/login/', views.login_view, name='login'),
    path('auth/logout/', views.logout_view, name='logout'),
    path('products/', views.products_list_view, name='products'),
    path('products/<int:pk>/', views.product_detail_view, name='product_detail'),
    path('movements/', views.movements_list_view, name='movements'),
    path('suppliers/', views.suppliers_list_view, name='suppliers'),
    path('clients/', views.clients_list_view, name='clients'),
    path('locations/', views.locations_list_view, name='locations'),
    path('alerts/', views.alerts_list_view, name='alerts'),
    path('alerts/<int:pk>/read/', views.alert_mark_read_view, name='alert_read'),
    path('loyalty/', views.loyalty_list_view, name='loyalty'),
    path('batches/', views.batches_list_view, name='batches'),
    path('reports/', views.reports_index_view, name='reports'),
    path('reports/inventory.csv', views.report_inventory_csv, name='report_inventory_csv'),
    path('reports/movements.csv', views.report_movements_csv, name='report_movements_csv'),
    path('reports/loyalty.csv', views.report_loyalty_csv, name='report_loyalty_csv'),
    path('chatbot/', views.chatbot_page_view, name='chatbot'),
    path('chatbot/message', views.chatbot_api_view, name='chatbot_message'),
]
