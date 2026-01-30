from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 72

security = HTTPBearer()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ===== MODELS =====

class UserSignup(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str

class AuthResponse(BaseModel):
    token: str
    user: UserResponse

class Recipe(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    cuisine: str
    category: str
    dietary: List[str] = Field(default_factory=list)
    ingredients: List[str]
    instructions: List[str]
    prep_time: int
    cook_time: int
    servings: int
    image: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class RecipeCreate(BaseModel):
    name: str
    description: str
    cuisine: str
    category: str
    dietary: List[str] = Field(default_factory=list)
    ingredients: List[str]
    instructions: List[str]
    prep_time: int
    cook_time: int
    servings: int
    image: str

class FavoriteRequest(BaseModel):
    recipe_id: str

class MealPlanRequest(BaseModel):
    recipe_id: str
    date: str
    meal_type: str

class MealPlan(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    recipe_id: str
    date: str
    meal_type: str

class ShoppingListItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    item: str
    checked: bool = False

class ShoppingListItemCreate(BaseModel):
    item: str

class ShoppingListItemUpdate(BaseModel):
    checked: bool

# ===== HELPER FUNCTIONS =====

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    payload = {
        'user_id': user_id,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get('user_id')
        if not user_id:
            raise HTTPException(status_code=401, detail='Invalid token')
        user = await db.users.find_one({'id': user_id}, {'_id': 0})
        if not user:
            raise HTTPException(status_code=401, detail='User not found')
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail='Token expired')
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail='Invalid token')

# ===== AUTH ENDPOINTS =====

@api_router.post('/auth/signup', response_model=AuthResponse)
async def signup(data: UserSignup):
    existing_user = await db.users.find_one({'email': data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail='Email already registered')
    
    user_id = str(uuid.uuid4())
    user_doc = {
        'id': user_id,
        'email': data.email,
        'name': data.name,
        'password': hash_password(data.password),
        'favorites': [],
        'created_at': datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id)
    user_response = UserResponse(id=user_id, email=data.email, name=data.name)
    return AuthResponse(token=token, user=user_response)

@api_router.post('/auth/login', response_model=AuthResponse)
async def login(data: UserLogin):
    user = await db.users.find_one({'email': data.email})
    if not user or not verify_password(data.password, user['password']):
        raise HTTPException(status_code=401, detail='Invalid credentials')
    
    token = create_token(user['id'])
    user_response = UserResponse(id=user['id'], email=user['email'], name=user['name'])
    return AuthResponse(token=token, user=user_response)

@api_router.get('/auth/me', response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(id=current_user['id'], email=current_user['email'], name=current_user['name'])

# ===== RECIPE ENDPOINTS =====

@api_router.get('/recipes', response_model=List[Recipe])
async def get_recipes(
    cuisine: Optional[str] = None,
    category: Optional[str] = None,
    dietary: Optional[str] = None,
    search: Optional[str] = None
):
    query = {}
    if cuisine:
        query['cuisine'] = cuisine
    if category:
        query['category'] = category
    if dietary:
        query['dietary'] = dietary
    if search:
        query['name'] = {'$regex': search, '$options': 'i'}
    
    recipes = await db.recipes.find(query, {'_id': 0}).to_list(1000)
    return recipes

@api_router.get('/recipes/{recipe_id}', response_model=Recipe)
async def get_recipe(recipe_id: str):
    recipe = await db.recipes.find_one({'id': recipe_id}, {'_id': 0})
    if not recipe:
        raise HTTPException(status_code=404, detail='Recipe not found')
    return recipe

@api_router.post('/recipes', response_model=Recipe)
async def create_recipe(data: RecipeCreate, current_user: dict = Depends(get_current_user)):
    recipe = Recipe(**data.model_dump())
    await db.recipes.insert_one(recipe.model_dump())
    return recipe

@api_router.get('/cuisines')
async def get_cuisines():
    cuisines = await db.recipes.distinct('cuisine')
    return {'cuisines': cuisines}

@api_router.get('/categories')
async def get_categories():
    categories = await db.recipes.distinct('category')
    return {'categories': categories}

# ===== USER FAVORITES =====

@api_router.get('/user/favorites', response_model=List[Recipe])
async def get_favorites(current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({'id': current_user['id']}, {'_id': 0, 'favorites': 1})
    favorite_ids = user.get('favorites', [])
    if not favorite_ids:
        return []
    recipes = await db.recipes.find({'id': {'$in': favorite_ids}}, {'_id': 0}).to_list(1000)
    return recipes

@api_router.post('/user/favorites')
async def add_favorite(data: FavoriteRequest, current_user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {'id': current_user['id']},
        {'$addToSet': {'favorites': data.recipe_id}}
    )
    return {'message': 'Added to favorites'}

@api_router.delete('/user/favorites/{recipe_id}')
async def remove_favorite(recipe_id: str, current_user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {'id': current_user['id']},
        {'$pull': {'favorites': recipe_id}}
    )
    return {'message': 'Removed from favorites'}

# ===== MEAL PLANNER =====

@api_router.get('/user/meal-plans', response_model=List[MealPlan])
async def get_meal_plans(current_user: dict = Depends(get_current_user)):
    plans = await db.meal_plans.find({'user_id': current_user['id']}, {'_id': 0}).to_list(1000)
    return plans

@api_router.post('/user/meal-plans', response_model=MealPlan)
async def add_meal_plan(data: MealPlanRequest, current_user: dict = Depends(get_current_user)):
    plan = MealPlan(user_id=current_user['id'], **data.model_dump())
    await db.meal_plans.insert_one(plan.model_dump())
    return plan

@api_router.delete('/user/meal-plans/{plan_id}')
async def remove_meal_plan(plan_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.meal_plans.delete_one({'id': plan_id, 'user_id': current_user['id']})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail='Meal plan not found')
    return {'message': 'Meal plan removed'}

# ===== SHOPPING LIST =====

@api_router.get('/user/shopping-list', response_model=List[ShoppingListItem])
async def get_shopping_list(current_user: dict = Depends(get_current_user)):
    items = await db.shopping_list.find({'user_id': current_user['id']}, {'_id': 0}).to_list(1000)
    return items

@api_router.post('/user/shopping-list', response_model=ShoppingListItem)
async def add_shopping_item(data: ShoppingListItemCreate, current_user: dict = Depends(get_current_user)):
    item = ShoppingListItem(user_id=current_user['id'], **data.model_dump())
    await db.shopping_list.insert_one(item.model_dump())
    return item

@api_router.patch('/user/shopping-list/{item_id}')
async def update_shopping_item(item_id: str, data: ShoppingListItemUpdate, current_user: dict = Depends(get_current_user)):
    result = await db.shopping_list.update_one(
        {'id': item_id, 'user_id': current_user['id']},
        {'$set': {'checked': data.checked}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail='Item not found')
    return {'message': 'Item updated'}

@api_router.delete('/user/shopping-list/{item_id}')
async def delete_shopping_item(item_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.shopping_list.delete_one({'id': item_id, 'user_id': current_user['id']})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail='Item not found')
    return {'message': 'Item deleted'}

# Include the router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Seed database with initial recipes
@app.on_event("startup")
async def seed_database():
    count = await db.recipes.count_documents({})
    if count == 0:
        initial_recipes = [
            {
                "id": str(uuid.uuid4()),
                "name": "Butter Chicken",
                "description": "Creamy and rich Indian curry with tender chicken in a tomato-based sauce",
                "cuisine": "Indian",
                "category": "Main Course",
                "dietary": ["gluten-free"],
                "ingredients": ["chicken", "butter", "tomato", "cream", "garam masala", "ginger", "garlic", "kasuri methi"],
                "instructions": ["Marinate chicken with yogurt and spices", "Cook chicken until golden", "Prepare tomato gravy with butter and cream", "Add chicken and simmer", "Garnish with cream and kasuri methi"],
                "prep_time": 30,
                "cook_time": 40,
                "servings": 4,
                "image": "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398",
                "created_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Palak Paneer",
                "description": "Cottage cheese cubes in a smooth spinach sauce with aromatic spices",
                "cuisine": "Indian",
                "category": "Main Course",
                "dietary": ["vegetarian", "gluten-free"],
                "ingredients": ["paneer", "spinach", "onion", "tomato", "ginger", "garlic", "cumin", "garam masala", "cream"],
                "instructions": ["Blanch spinach and blend to puree", "Fry paneer cubes until golden", "Saute onions, ginger, garlic", "Add spinach puree and spices", "Add paneer and cream, simmer"],
                "prep_time": 20,
                "cook_time": 25,
                "servings": 4,
                "image": "https://images.unsplash.com/photo-1631452180519-c014fe946bc7",
                "created_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Biryani",
                "description": "Fragrant rice dish with aromatic spices, tender meat, and saffron",
                "cuisine": "Indian",
                "category": "Main Course",
                "dietary": ["gluten-free"],
                "ingredients": ["basmati rice", "chicken/mutton", "yogurt", "onion", "saffron", "biryani masala", "mint", "coriander"],
                "instructions": ["Marinate meat with yogurt and spices", "Cook rice 70% done", "Layer rice and meat", "Add saffron milk and fried onions", "Dum cook for 30 minutes"],
                "prep_time": 45,
                "cook_time": 60,
                "servings": 6,
                "image": "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8",
                "created_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Masala Dosa",
                "description": "Crispy rice crepe filled with spiced potato filling, served with chutney and sambar",
                "cuisine": "Indian",
                "category": "Breakfast",
                "dietary": ["vegan", "gluten-free"],
                "ingredients": ["rice", "urad dal", "potato", "onion", "mustard seeds", "curry leaves", "turmeric"],
                "instructions": ["Ferment rice and dal batter overnight", "Make potato masala filling", "Spread dosa on hot griddle", "Fill with potato masala", "Serve with chutney and sambar"],
                "prep_time": 480,
                "cook_time": 20,
                "servings": 4,
                "image": "https://images.unsplash.com/photo-1668236543090-82eba5ee5976",
                "created_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Margherita Pizza",
                "description": "Classic Italian pizza with tomato sauce, mozzarella, and fresh basil",
                "cuisine": "Italian",
                "category": "Main Course",
                "dietary": ["vegetarian"],
                "ingredients": ["pizza dough", "tomato sauce", "mozzarella", "fresh basil", "olive oil", "salt"],
                "instructions": ["Roll out pizza dough", "Spread tomato sauce", "Add mozzarella cheese", "Bake at 450°F for 12-15 minutes", "Top with fresh basil"],
                "prep_time": 90,
                "cook_time": 15,
                "servings": 2,
                "image": "https://images.unsplash.com/photo-1574071318508-1cdbab80d002",
                "created_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Spaghetti Carbonara",
                "description": "Creamy pasta with pancetta, eggs, and Parmesan cheese",
                "cuisine": "Italian",
                "category": "Main Course",
                "dietary": [],
                "ingredients": ["spaghetti", "pancetta", "eggs", "Parmesan cheese", "black pepper", "salt"],
                "instructions": ["Cook spaghetti until al dente", "Fry pancetta until crispy", "Beat eggs with Parmesan", "Toss hot pasta with pancetta", "Add egg mixture off heat, stir quickly"],
                "prep_time": 10,
                "cook_time": 20,
                "servings": 4,
                "image": "https://images.unsplash.com/photo-1612874742237-6526221588e3",
                "created_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Risotto alla Milanese",
                "description": "Creamy Italian rice dish with saffron and Parmesan",
                "cuisine": "Italian",
                "category": "Main Course",
                "dietary": ["vegetarian", "gluten-free"],
                "ingredients": ["arborio rice", "saffron", "white wine", "vegetable broth", "Parmesan", "butter", "onion"],
                "instructions": ["Toast rice in butter", "Add wine and let absorb", "Gradually add broth, stirring constantly", "Add saffron", "Finish with butter and Parmesan"],
                "prep_time": 10,
                "cook_time": 30,
                "servings": 4,
                "image": "https://images.unsplash.com/photo-1476124369491-b79d6798d6c3",
                "created_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Tiramisu",
                "description": "Classic Italian dessert with coffee-soaked ladyfingers and mascarpone cream",
                "cuisine": "Italian",
                "category": "Dessert",
                "dietary": ["vegetarian"],
                "ingredients": ["ladyfinger cookies", "mascarpone", "eggs", "sugar", "espresso", "cocoa powder", "marsala wine"],
                "instructions": ["Beat egg yolks with sugar", "Fold in mascarpone", "Dip ladyfingers in espresso", "Layer cookies and cream", "Dust with cocoa powder and refrigerate"],
                "prep_time": 30,
                "cook_time": 0,
                "servings": 8,
                "image": "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9",
                "created_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Samosa",
                "description": "Crispy fried pastry filled with spiced potatoes and peas",
                "cuisine": "Indian",
                "category": "Appetizer",
                "dietary": ["vegan"],
                "ingredients": ["flour", "potato", "peas", "cumin", "coriander", "garam masala", "green chili", "oil"],
                "instructions": ["Make dough and rest", "Prepare spiced potato filling", "Roll and shape samosas", "Deep fry until golden", "Serve with chutney"],
                "prep_time": 40,
                "cook_time": 20,
                "servings": 8,
                "image": "https://images.unsplash.com/photo-1601050690597-df0568f70950",
                "created_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Lasagna",
                "description": "Layered pasta with rich meat sauce, bechamel, and cheese",
                "cuisine": "Italian",
                "category": "Main Course",
                "dietary": [],
                "ingredients": ["lasagna sheets", "ground beef", "tomato sauce", "bechamel sauce", "mozzarella", "Parmesan", "garlic", "onion"],
                "instructions": ["Make meat sauce", "Prepare bechamel sauce", "Layer pasta, meat sauce, bechamel", "Top with cheese", "Bake at 375°F for 45 minutes"],
                "prep_time": 30,
                "cook_time": 60,
                "servings": 8,
                "image": "https://images.unsplash.com/photo-1574894709920-11b28e7367e3",
                "created_at": datetime.now(timezone.utc).isoformat()
            }
        ]
        await db.recipes.insert_many(initial_recipes)
        logger.info(f'Seeded {len(initial_recipes)} recipes')