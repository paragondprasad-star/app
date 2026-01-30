import requests
import sys
import json
from datetime import datetime

class RecipeAPITester:
    def __init__(self, base_url="https://tasty-world-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=test_headers)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}, Expected: {expected_status}"
            
            if not success:
                try:
                    error_data = response.json()
                    details += f", Response: {error_data}"
                except:
                    details += f", Response: {response.text[:200]}"

            self.log_test(name, success, details)
            return success, response.json() if success and response.text else {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_auth_signup(self):
        """Test user signup"""
        test_user = {
            "email": f"test_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "TestPass123!",
            "name": "Test User"
        }
        
        success, response = self.run_test(
            "User Signup",
            "POST",
            "auth/signup",
            200,
            data=test_user
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            return True
        return False

    def test_auth_login(self):
        """Test user login with existing user"""
        login_data = {
            "email": "test@example.com",
            "password": "password123"
        }
        
        success, response = self.run_test(
            "User Login",
            "POST", 
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            return True
        return False

    def get_auth_headers(self):
        """Get authorization headers"""
        return {'Authorization': f'Bearer {self.token}'}

    def test_get_recipes(self):
        """Test getting all recipes"""
        success, response = self.run_test(
            "Get All Recipes",
            "GET",
            "recipes",
            200
        )
        return success and isinstance(response, list)

    def test_get_cuisines(self):
        """Test getting cuisines"""
        success, response = self.run_test(
            "Get Cuisines",
            "GET",
            "cuisines",
            200
        )
        return success and 'cuisines' in response

    def test_get_categories(self):
        """Test getting categories"""
        success, response = self.run_test(
            "Get Categories",
            "GET",
            "categories", 
            200
        )
        return success and 'categories' in response

    def test_recipe_filters(self):
        """Test recipe filtering"""
        # Test cuisine filter
        success, _ = self.run_test(
            "Filter by Cuisine",
            "GET",
            "recipes?cuisine=Indian",
            200
        )
        
        # Test category filter
        success2, _ = self.run_test(
            "Filter by Category", 
            "GET",
            "recipes?category=Main Course",
            200
        )
        
        # Test search
        success3, _ = self.run_test(
            "Search Recipes",
            "GET", 
            "recipes?search=chicken",
            200
        )
        
        return success and success2 and success3

    def test_get_recipe_detail(self):
        """Test getting recipe details"""
        # First get a recipe ID
        success, recipes = self.run_test(
            "Get Recipes for Detail Test",
            "GET",
            "recipes",
            200
        )
        
        if success and recipes and len(recipes) > 0:
            recipe_id = recipes[0]['id']
            success, _ = self.run_test(
                "Get Recipe Detail",
                "GET",
                f"recipes/{recipe_id}",
                200
            )
            return success
        return False

    def test_create_recipe(self):
        """Test creating a new recipe"""
        if not self.token:
            return False
            
        recipe_data = {
            "name": "Test Recipe",
            "description": "A test recipe for API testing",
            "cuisine": "Test",
            "category": "Test Category",
            "dietary": ["vegetarian"],
            "ingredients": ["test ingredient 1", "test ingredient 2"],
            "instructions": ["step 1", "step 2"],
            "prep_time": 15,
            "cook_time": 30,
            "servings": 4,
            "image": "https://example.com/test.jpg"
        }
        
        success, response = self.run_test(
            "Create Recipe",
            "POST",
            "recipes",
            200,
            data=recipe_data,
            headers=self.get_auth_headers()
        )
        
        if success and 'id' in response:
            self.test_recipe_id = response['id']
            return True
        return False

    def test_favorites(self):
        """Test favorites functionality"""
        if not self.token:
            return False
            
        # Get a recipe ID first
        success, recipes = self.run_test(
            "Get Recipes for Favorites Test",
            "GET", 
            "recipes",
            200
        )
        
        if not success or not recipes:
            return False
            
        recipe_id = recipes[0]['id']
        
        # Add to favorites
        success1, _ = self.run_test(
            "Add to Favorites",
            "POST",
            "user/favorites",
            200,
            data={"recipe_id": recipe_id},
            headers=self.get_auth_headers()
        )
        
        # Get favorites
        success2, _ = self.run_test(
            "Get Favorites",
            "GET",
            "user/favorites", 
            200,
            headers=self.get_auth_headers()
        )
        
        # Remove from favorites
        success3, _ = self.run_test(
            "Remove from Favorites",
            "DELETE",
            f"user/favorites/{recipe_id}",
            200,
            headers=self.get_auth_headers()
        )
        
        return success1 and success2 and success3

    def test_meal_planner(self):
        """Test meal planner functionality"""
        if not self.token:
            return False
            
        # Get a recipe ID first
        success, recipes = self.run_test(
            "Get Recipes for Meal Planner Test",
            "GET",
            "recipes", 
            200
        )
        
        if not success or not recipes:
            return False
            
        recipe_id = recipes[0]['id']
        
        # Add meal plan
        meal_data = {
            "recipe_id": recipe_id,
            "date": "2024-12-20",
            "meal_type": "dinner"
        }
        
        success1, response = self.run_test(
            "Add Meal Plan",
            "POST",
            "user/meal-plans",
            200,
            data=meal_data,
            headers=self.get_auth_headers()
        )
        
        # Get meal plans
        success2, _ = self.run_test(
            "Get Meal Plans",
            "GET",
            "user/meal-plans",
            200,
            headers=self.get_auth_headers()
        )
        
        # Remove meal plan
        if success1 and 'id' in response:
            plan_id = response['id']
            success3, _ = self.run_test(
                "Remove Meal Plan",
                "DELETE",
                f"user/meal-plans/{plan_id}",
                200,
                headers=self.get_auth_headers()
            )
        else:
            success3 = False
            
        return success1 and success2 and success3

    def test_shopping_list(self):
        """Test shopping list functionality"""
        if not self.token:
            return False
            
        # Add item
        success1, response = self.run_test(
            "Add Shopping Item",
            "POST",
            "user/shopping-list",
            200,
            data={"item": "test ingredient"},
            headers=self.get_auth_headers()
        )
        
        # Get shopping list
        success2, _ = self.run_test(
            "Get Shopping List",
            "GET",
            "user/shopping-list",
            200,
            headers=self.get_auth_headers()
        )
        
        # Update item
        if success1 and 'id' in response:
            item_id = response['id']
            success3, _ = self.run_test(
                "Update Shopping Item",
                "PATCH",
                f"user/shopping-list/{item_id}",
                200,
                data={"checked": True},
                headers=self.get_auth_headers()
            )
            
            # Delete item
            success4, _ = self.run_test(
                "Delete Shopping Item",
                "DELETE",
                f"user/shopping-list/{item_id}",
                200,
                headers=self.get_auth_headers()
            )
        else:
            success3 = success4 = False
            
        return success1 and success2 and success3 and success4

    def test_auth_me(self):
        """Test getting current user info"""
        if not self.token:
            return False
            
        success, _ = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200,
            headers=self.get_auth_headers()
        )
        return success

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Recipe API Tests...")
        print(f"Testing against: {self.base_url}")
        print("=" * 50)
        
        # Test authentication first
        if not self.test_auth_signup():
            print("⚠️  Signup failed, trying login...")
            if not self.test_auth_login():
                print("❌ Authentication completely failed, skipping user-specific tests")
        
        # Test public endpoints
        self.test_get_recipes()
        self.test_get_cuisines() 
        self.test_get_categories()
        self.test_recipe_filters()
        self.test_get_recipe_detail()
        
        # Test authenticated endpoints
        if self.token:
            self.test_auth_me()
            self.test_create_recipe()
            self.test_favorites()
            self.test_meal_planner()
            self.test_shopping_list()
        
        # Print summary
        print("=" * 50)
        print(f"📊 Tests completed: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("⚠️  Some tests failed")
            return 1

def main():
    tester = RecipeAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())