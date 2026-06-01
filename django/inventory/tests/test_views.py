from django.test import Client, TestCase
from django.urls import reverse


class AuthViewTests(TestCase):
    databases = {'default'}

    def test_login_page_loads(self):
        client = Client()
        response = client.get(reverse('login'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'WarehouseIQ')

    def test_dashboard_redirects_if_anonymous(self):
        client = Client()
        response = client.get(reverse('dashboard'))
        self.assertEqual(response.status_code, 302)
        self.assertIn('/auth/login', response.url)
