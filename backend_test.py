#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Syrian Food Delivery App
Tests all endpoints: auth, restaurants, orders, delivery, admin
"""

import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any

class SyrianFoodDeliveryTester:
    def __init__(self, base_url="https://deliver-mate-6.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.session = requests.Session()
        self.test_data = {}
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def log_test(self, name: str, success: bool, details: str = ""):
        """Log test results"""
        self.tests_run += 1
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} - {name}")
        if details:
            print(f"    {details}")
        if success:
            self.tests_passed += 1
        else:
            self.failed_tests.append({"test": name, "details": details})

    def make_request(self, method: str, endpoint: str, data: Dict = None, params: Dict = None) -> tuple:
        """Make HTTP request and return (success, response_data, status_code)"""
        url = f"{self.base_url}/{endpoint.lstrip('/')}"
        headers = {'Content-Type': 'application/json'}
        
        try:
            if method.upper() == 'GET':
                response = self.session.get(url, headers=headers, params=params)
            elif method.upper() == 'POST':
                response = self.session.post(url, headers=headers, json=data, params=params)
            elif method.upper() == 'PATCH':
                response = self.session.patch(url, headers=headers, json=data, params=params)
            else:
                return False, {}, 0

            try:
                response_data = response.json()
            except:
                response_data = {"raw_response": response.text}

            return response.status_code < 400, response_data, response.status_code
        except Exception as e:
            return False, {"error": str(e)}, 0

    def test_health_check(self):
        """Test API health check"""
        success, data, status = self.make_request('GET', '/')
        expected_keys = ['message', 'version', 'status', 'mock_mode']
        has_keys = all(key in data for key in expected_keys) if success else False
        
        self.log_test(
            "Health Check", 
            success and has_keys and data.get('status') == 'running',
            f"Status: {status}, Mock Mode: {data.get('mock_mode', 'Unknown')}"
        )
        return success and has_keys

    def test_user_registration(self):
        """Test user registration with different roles"""
        test_users = [
            {"name": "أحمد العميل", "phone": "+963991234567", "password": "test123", "role": "customer"},
            {"name": "محمد المندوب", "phone": "+963991234568", "password": "test123", "role": "delivery"},
            {"name": "سارة الأدمن", "phone": "+963991234569", "password": "test123", "role": "admin"}
        ]

        for user_data in test_users:
            success, data, status = self.make_request('POST', '/auth/register', user_data)
            
            if success and 'user_id' in data and 'mock_otp' in data:
                self.test_data[f"{user_data['role']}_user"] = {
                    'user_data': user_data,
                    'user_id': data['user_id'],
                    'otp': data['mock_otp']
                }
                self.log_test(
                    f"Register {user_data['role']} user", 
                    True,
                    f"User ID: {data['user_id'][:8]}..., OTP: {data['mock_otp']}"
                )
            else:
                self.log_test(
                    f"Register {user_data['role']} user", 
                    False,
                    f"Status: {status}, Response: {data}"
                )

    def test_otp_verification(self):
        """Test OTP verification for registered users"""
        for role in ['customer', 'delivery', 'admin']:
            user_key = f"{role}_user"
            if user_key in self.test_data:
                user_info = self.test_data[user_key]
                otp_data = {
                    "phone": user_info['user_data']['phone'],
                    "code": user_info['otp']
                }
                
                success, data, status = self.make_request('POST', '/auth/verify-otp', otp_data)
                self.log_test(
                    f"Verify OTP for {role}", 
                    success and data.get('verified') == True,
                    f"Status: {status}, Verified: {data.get('verified', False)}"
                )

    def test_user_login(self):
        """Test user login for all roles"""
        for role in ['customer', 'delivery', 'admin']:
            user_key = f"{role}_user"
            if user_key in self.test_data:
                user_info = self.test_data[user_key]
                login_data = {
                    "phone": user_info['user_data']['phone'],
                    "password": user_info['user_data']['password']
                }
                
                success, data, status = self.make_request('POST', '/auth/login', login_data)
                
                if success and 'user' in data:
                    self.test_data[user_key]['logged_in_user'] = data['user']
                    self.log_test(
                        f"Login {role} user", 
                        True,
                        f"User: {data['user']['name']}, Role: {data['user']['role']}"
                    )
                else:
                    self.log_test(
                        f"Login {role} user", 
                        False,
                        f"Status: {status}, Response: {data}"
                    )

    def test_restaurant_creation(self):
        """Test restaurant creation"""
        if 'admin_user' not in self.test_data:
            self.log_test("Create Restaurant", False, "No admin user available")
            return

        admin_user = self.test_data['admin_user']['logged_in_user']
        restaurant_data = {
            "name": "مطعم الشام الأصيل",
            "description": "أفضل المأكولات الشامية التقليدية",
            "address": "دمشق - الشام القديمة - شارع مدحت باشا",
            "phone": "+963112345678",
            "cuisine_types": ["شامي", "عربي", "تقليدي"],
            "delivery_time": "30-45 دقيقة",
            "minimum_order": 25000.0
        }

        success, data, status = self.make_request(
            'POST', 
            '/restaurants', 
            restaurant_data, 
            params={'owner_id': admin_user['id']}
        )

        if success and 'id' in data:
            self.test_data['restaurant'] = data
            self.log_test(
                "Create Restaurant", 
                True,
                f"Restaurant ID: {data['id'][:8]}..., Name: {data['name']}"
            )
        else:
            self.log_test(
                "Create Restaurant", 
                False,
                f"Status: {status}, Response: {data}"
            )

    def test_menu_items(self):
        """Test adding menu items to restaurant"""
        if 'restaurant' not in self.test_data:
            self.log_test("Add Menu Items", False, "No restaurant available")
            return

        restaurant_id = self.test_data['restaurant']['id']
        menu_items = [
            {
                "name": "كباب حلبي",
                "description": "كباب لحم مشوي على الفحم مع الأرز والسلطة",
                "price": 35000.0,
                "original_price": 40000.0,
                "category": "مشاوي",
                "available": True
            },
            {
                "name": "فتة الحمص",
                "description": "فتة حمص بالطحينة واللحمة والصنوبر",
                "price": 25000.0,
                "original_price": 25000.0,
                "category": "مقبلات",
                "available": True
            }
        ]

        for item in menu_items:
            success, data, status = self.make_request(
                'POST', 
                f'/restaurants/{restaurant_id}/menu', 
                item
            )
            
            self.log_test(
                f"Add Menu Item: {item['name']}", 
                success and 'id' in data,
                f"Status: {status}, Item ID: {data.get('id', 'N/A')[:8] if data.get('id') else 'N/A'}..."
            )

    def test_restaurant_listing(self):
        """Test restaurant listing and search"""
        # Test basic listing
        success, data, status = self.make_request('GET', '/restaurants')
        restaurants_found = success and isinstance(data, list) and len(data) > 0
        
        self.log_test(
            "List Restaurants", 
            restaurants_found,
            f"Status: {status}, Found: {len(data) if isinstance(data, list) else 0} restaurants"
        )

        # Test featured restaurants
        success, data, status = self.make_request('GET', '/restaurants', params={'featured': True})
        self.log_test(
            "List Featured Restaurants", 
            success,
            f"Status: {status}, Featured count: {len(data) if isinstance(data, list) else 0}"
        )

        # Test search
        success, data, status = self.make_request('GET', '/restaurants', params={'search': 'شام'})
        self.log_test(
            "Search Restaurants", 
            success,
            f"Status: {status}, Search results: {len(data) if isinstance(data, list) else 0}"
        )

    def test_order_creation(self):
        """Test order creation"""
        if 'customer_user' not in self.test_data or 'restaurant' not in self.test_data:
            self.log_test("Create Order", False, "Missing customer or restaurant data")
            return

        customer = self.test_data['customer_user']['logged_in_user']
        restaurant = self.test_data['restaurant']

        # First get restaurant details to get menu items
        success, rest_data, status = self.make_request('GET', f'/restaurants/{restaurant["id"]}')
        if not success or not rest_data.get('menu'):
            self.log_test("Create Order", False, "No menu items available")
            return

        # Create order with first menu item
        menu_item = rest_data['menu'][0]
        order_data = {
            "restaurant_id": restaurant['id'],
            "items": [{
                "menu_item_id": menu_item['id'],
                "name": menu_item['name'],
                "quantity": 2,
                "price": menu_item['price']
            }],
            "delivery_address": {
                "address": "دمشق - المزة - شارع الجلاء - بناء رقم 15"
            },
            "notes": "بدون بصل من فضلك"
        }

        success, data, status = self.make_request(
            'POST', 
            '/orders', 
            order_data, 
            params={'user_id': customer['id']}
        )

        if success and 'id' in data:
            self.test_data['order'] = data
            self.log_test(
                "Create Order", 
                True,
                f"Order ID: {data['id'][:8]}..., Number: {data['order_number']}, Total: {data['total']}"
            )
        else:
            self.log_test(
                "Create Order", 
                False,
                f"Status: {status}, Response: {data}"
            )

    def test_order_management(self):
        """Test order status updates and management"""
        if 'order' not in self.test_data:
            self.log_test("Order Management", False, "No order available")
            return

        order_id = self.test_data['order']['id']

        # Test order retrieval
        success, data, status = self.make_request('GET', f'/orders/{order_id}')
        self.log_test(
            "Get Order Details", 
            success and data.get('id') == order_id,
            f"Status: {status}, Order Status: {data.get('status', 'Unknown')}"
        )

        # Test status updates
        statuses = ['preparing', 'ready', 'picked_up', 'on_the_way']
        for new_status in statuses:
            success, data, status_code = self.make_request(
                'PATCH', 
                f'/orders/{order_id}/status', 
                params={'new_status': new_status}
            )
            self.log_test(
                f"Update Order Status to {new_status}", 
                success,
                f"Status Code: {status_code}, Response: {data.get('message', 'No message')}"
            )

    def test_delivery_person_registration(self):
        """Test delivery person registration"""
        if 'delivery_user' not in self.test_data:
            self.log_test("Register Delivery Person", False, "No delivery user available")
            return

        delivery_user = self.test_data['delivery_user']['logged_in_user']
        delivery_data = {
            "name": delivery_user['name'],
            "phone": delivery_user['phone'],
            "vehicle_type": "دراجة نارية",
            "license_number": "DM123456789",
            "documents": ["license.jpg", "id.jpg"]
        }

        success, data, status = self.make_request(
            'POST', 
            '/delivery-persons', 
            delivery_data, 
            params={'user_id': delivery_user['id']}
        )

        if success and 'id' in data:
            self.test_data['delivery_person'] = data
            self.log_test(
                "Register Delivery Person", 
                True,
                f"Delivery Person ID: {data['id'][:8]}..., Vehicle: {data['vehicle_type']}"
            )
        else:
            self.log_test(
                "Register Delivery Person", 
                False,
                f"Status: {status}, Response: {data}"
            )

    def test_admin_functions(self):
        """Test admin dashboard and management functions"""
        # Test admin stats
        success, data, status = self.make_request('GET', '/admin/stats')
        expected_stats = ['total_orders', 'total_restaurants', 'total_users', 'total_delivery_persons', 'total_revenue']
        has_stats = all(key in data for key in expected_stats) if success else False
        
        self.log_test(
            "Admin Stats", 
            success and has_stats,
            f"Status: {status}, Orders: {data.get('total_orders', 0)}, Restaurants: {data.get('total_restaurants', 0)}"
        )

        # Test delivery person approval
        if 'delivery_person' in self.test_data:
            person_id = self.test_data['delivery_person']['id']
            success, data, status = self.make_request(
                'PATCH', 
                f'/delivery-persons/{person_id}/approve', 
                params={'approved': True}
            )
            self.log_test(
                "Approve Delivery Person", 
                success,
                f"Status: {status}, Message: {data.get('message', 'No message')}"
            )

        # Test restaurant subscription update
        if 'restaurant' in self.test_data:
            restaurant_id = self.test_data['restaurant']['id']
            success, data, status = self.make_request(
                'PATCH', 
                f'/admin/restaurants/{restaurant_id}/subscription', 
                params={'plan': 'featured', 'duration_days': 30}
            )
            self.log_test(
                "Update Restaurant Subscription", 
                success,
                f"Status: {status}, Plan: {data.get('plan', 'Unknown')}"
            )

    def test_order_assignment_and_delivery(self):
        """Test order assignment to delivery person and delivery process"""
        if 'order' not in self.test_data or 'delivery_person' not in self.test_data:
            self.log_test("Order Assignment", False, "Missing order or delivery person")
            return

        order_id = self.test_data['order']['id']
        delivery_person_id = self.test_data['delivery_person']['id']

        # Test order assignment
        success, data, status = self.make_request(
            'POST', 
            f'/orders/{order_id}/assign', 
            params={'delivery_person_id': delivery_person_id}
        )
        self.log_test(
            "Assign Order to Delivery Person", 
            success,
            f"Status: {status}, Message: {data.get('message', 'No message')}"
        )

        # Test delivery code verification (should fail with wrong code first)
        success, data, status = self.make_request(
            'POST', 
            f'/orders/{order_id}/verify-code', 
            params={'code': '000000'}
        )
        self.log_test(
            "Verify Wrong Delivery Code", 
            not success,  # Should fail
            f"Status: {status}, Expected failure for wrong code"
        )

        # Get correct delivery code and verify
        success, order_data, status = self.make_request('GET', f'/orders/{order_id}')
        if success and 'delivery_code' in order_data:
            correct_code = order_data['delivery_code']
            success, data, status = self.make_request(
                'POST', 
                f'/orders/{order_id}/verify-code', 
                params={'code': correct_code}
            )
            self.log_test(
                "Verify Correct Delivery Code", 
                success and data.get('verified') == True,
                f"Status: {status}, Code: {correct_code}, Verified: {data.get('verified', False)}"
            )

    def run_all_tests(self):
        """Run all test suites"""
        print("🚀 Starting Syrian Food Delivery API Tests")
        print("=" * 60)

        # Core API Tests
        self.test_health_check()
        
        # Authentication Tests
        print("\n📱 Authentication Tests")
        print("-" * 30)
        self.test_user_registration()
        self.test_otp_verification()
        self.test_user_login()

        # Restaurant Tests
        print("\n🏪 Restaurant Tests")
        print("-" * 30)
        self.test_restaurant_creation()
        self.test_menu_items()
        self.test_restaurant_listing()

        # Order Tests
        print("\n📦 Order Tests")
        print("-" * 30)
        self.test_order_creation()
        self.test_order_management()

        # Delivery Tests
        print("\n🚚 Delivery Tests")
        print("-" * 30)
        self.test_delivery_person_registration()
        self.test_order_assignment_and_delivery()

        # Admin Tests
        print("\n👨‍💼 Admin Tests")
        print("-" * 30)
        self.test_admin_functions()

        # Final Results
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.failed_tests:
            print("\n❌ Failed Tests:")
            for failed in self.failed_tests:
                print(f"  - {failed['test']}: {failed['details']}")
        
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        print(f"\n✨ Success Rate: {success_rate:.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    """Main test execution"""
    tester = SyrianFoodDeliveryTester()
    
    try:
        success = tester.run_all_tests()
        return 0 if success else 1
    except Exception as e:
        print(f"\n💥 Test execution failed: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())