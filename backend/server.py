from fastapi import FastAPI, APIRouter, WebSocket, WebSocketDisconnect, HTTPException, status, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional, Dict
from datetime import datetime, timezone, timedelta
from dotenv import load_dotenv
from pathlib import Path
import os
import uuid
import random
import string
import json
import bcrypt
import logging

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Syrian Food Delivery API")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserRole(str):
    CUSTOMER = "customer"
    DELIVERY = "delivery"
    ADMIN = "admin"

class DeliveryStatus(str):
    PENDING = "pending"
    ASSIGNED = "assigned"
    PREPARING = "preparing"
    READY = "ready"
    PICKED_UP = "picked_up"
    ON_THE_WAY = "on_the_way"
    DELIVERED = "delivered"
    CANCELLED = "cancelled"

class SubscriptionPlan(str):
    FREE = "free"
    FEATURED = "featured"
    TOP_ADS = "top_ads"
    PREMIUM = "premium"

# User Models
class UserRegister(BaseModel):
    name: str
    phone: str
    email: Optional[EmailStr] = None
    password: str
    role: str = UserRole.CUSTOMER

class UserLogin(BaseModel):
    phone: str
    password: str

class OTPRequest(BaseModel):
    phone: str

class OTPVerify(BaseModel):
    phone: str
    code: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    phone: str
    email: Optional[str] = None
    role: str
    is_active: bool = True
    is_verified: bool = False
    addresses: List[Dict] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Restaurant Models
class MenuItemCreate(BaseModel):
    name: str
    description: str
    price: float
    original_price: float
    category: str
    image: Optional[str] = None
    available: bool = True

class MenuItem(MenuItemCreate):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))

class RestaurantCreate(BaseModel):
    name: str
    description: str
    address: str
    phone: str
    logo: Optional[str] = None
    cuisine_types: List[str] = []
    delivery_time: str = "30-45 دقيقة"
    minimum_order: float = 0.0

class Restaurant(RestaurantCreate):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    owner_id: str
    menu: List[MenuItem] = []
    rating: float = 0.0
    total_reviews: int = 0
    is_open: bool = True
    subscription_plan: str = SubscriptionPlan.FREE
    subscription_expires: Optional[datetime] = None
    latitude: float = 33.5138
    longitude: float = 36.2765
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Order Models
class OrderItem(BaseModel):
    menu_item_id: str
    name: str
    quantity: int
    price: float

class OrderCreate(BaseModel):
    restaurant_id: str
    items: List[OrderItem]
    delivery_address: Dict
    notes: Optional[str] = None

class Order(OrderCreate):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_number: str
    user_id: str
    status: str = DeliveryStatus.PENDING
    delivery_person_id: Optional[str] = None
    subtotal: float
    delivery_fee: float = 5000.0
    commission: float
    total: float
    delivery_code: Optional[str] = None
    estimated_delivery: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Delivery Person Models
class DeliveryLocation(BaseModel):
    latitude: float
    longitude: float
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DeliveryPersonCreate(BaseModel):
    name: str
    phone: str
    vehicle_type: str
    license_number: str
    documents: List[str] = []

class DeliveryPerson(DeliveryPersonCreate):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    is_approved: bool = False
    is_available: bool = False
    current_location: Optional[DeliveryLocation] = None
    total_deliveries: int = 0
    rating: float = 0.0
    earnings: float = 0.0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ==================== MOCK SERVICES ====================

class MockSMSService:
    """Mock SMS service - stores OTPs in memory"""
    otp_storage = {}
    
    @classmethod
    async def send_otp(cls, phone: str) -> str:
        code = ''.join(random.choices(string.digits, k=6))
        cls.otp_storage[phone] = {
            'code': code,
            'expires': datetime.now(timezone.utc) + timedelta(minutes=10)
        }
        logger.info(f"📱 [MOCK SMS] OTP لـ {phone}: {code}")
        return code
    
    @classmethod
    async def verify_otp(cls, phone: str, code: str) -> bool:
        if phone not in cls.otp_storage:
            return False
        
        stored = cls.otp_storage[phone]
        if datetime.now(timezone.utc) > stored['expires']:
            del cls.otp_storage[phone]
            return False
        
        if stored['code'] == code:
            del cls.otp_storage[phone]
            return True
        return False

class MockMapsService:
    """Mock Maps service - generates fake coordinates"""
    # Damascus coordinates
    BASE_LAT = 33.5138
    BASE_LNG = 36.2765
    
    @classmethod
    def geocode_address(cls, address: str) -> Dict:
        # Generate random coordinates near Damascus
        lat = cls.BASE_LAT + random.uniform(-0.1, 0.1)
        lng = cls.BASE_LNG + random.uniform(-0.1, 0.1)
        return {
            'latitude': round(lat, 6),
            'longitude': round(lng, 6),
            'formatted_address': address
        }
    
    @classmethod
    def calculate_distance(cls, lat1: float, lng1: float, lat2: float, lng2: float) -> float:
        # Simple Euclidean distance (mock)
        return round(((lat2 - lat1)**2 + (lng2 - lng1)**2)**0.5 * 111, 2)  # km

# ==================== WEBSOCKET MANAGER ====================

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}
    
    async def connect(self, order_id: str, websocket: WebSocket):
        await websocket.accept()
        if order_id not in self.active_connections:
            self.active_connections[order_id] = []
        self.active_connections[order_id].append(websocket)
    
    def disconnect(self, order_id: str, websocket: WebSocket):
        if order_id in self.active_connections:
            self.active_connections[order_id].remove(websocket)
            if not self.active_connections[order_id]:
                del self.active_connections[order_id]
    
    async def broadcast(self, order_id: str, message: dict):
        if order_id in self.active_connections:
            disconnected = []
            for connection in self.active_connections[order_id]:
                try:
                    await connection.send_json(message)
                except:
                    disconnected.append(connection)
            
            for conn in disconnected:
                self.disconnect(order_id, conn)

manager = ConnectionManager()

# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if phone exists
    existing = await db.users.find_one({"phone": user_data.phone})
    if existing:
        raise HTTPException(status_code=400, detail="رقم الهاتف مسجل مسبقاً")
    
    # Hash password
    hashed = bcrypt.hashpw(user_data.password.encode(), bcrypt.gensalt())
    
    user = User(
        name=user_data.name,
        phone=user_data.phone,
        email=user_data.email,
        role=user_data.role
    )
    
    user_dict = user.model_dump()
    user_dict['password'] = hashed.decode()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    # Send OTP
    code = await MockSMSService.send_otp(user.phone)
    
    return {
        "message": "تم التسجيل بنجاح",
        "user_id": user.id,
        "otp_sent": True,
        "mock_otp": code  # For testing only
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"phone": credentials.phone}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="رقم الهاتف أو كلمة المرور غير صحيحة")
    
    if not bcrypt.checkpw(credentials.password.encode(), user['password'].encode()):
        raise HTTPException(status_code=401, detail="رقم الهاتف أو كلمة المرور غير صحيحة")
    
    del user['password']
    return {"message": "تم تسجيل الدخول بنجاح", "user": user}

@api_router.post("/auth/send-otp")
async def send_otp(request: OTPRequest):
    code = await MockSMSService.send_otp(request.phone)
    return {
        "message": "تم إرسال رمز التحقق",
        "mock_otp": code  # For testing
    }

@api_router.post("/auth/verify-otp")
async def verify_otp(request: OTPVerify):
    is_valid = await MockSMSService.verify_otp(request.phone, request.code)
    if not is_valid:
        raise HTTPException(status_code=400, detail="رمز التحقق غير صحيح أو منتهي")
    
    # Mark user as verified
    await db.users.update_one(
        {"phone": request.phone},
        {"$set": {"is_verified": True}}
    )
    
    return {"message": "تم التحقق بنجاح", "verified": True}

# ==================== RESTAURANT ENDPOINTS ====================

@api_router.post("/restaurants", status_code=status.HTTP_201_CREATED)
async def create_restaurant(restaurant_data: RestaurantCreate, owner_id: str = Query(...)):
    location = MockMapsService.geocode_address(restaurant_data.address)
    
    restaurant = Restaurant(
        **restaurant_data.model_dump(),
        owner_id=owner_id,
        latitude=location['latitude'],
        longitude=location['longitude']
    )
    
    rest_dict = restaurant.model_dump()
    rest_dict['created_at'] = rest_dict['created_at'].isoformat()
    
    await db.restaurants.insert_one(rest_dict)
    return restaurant

@api_router.get("/restaurants")
async def list_restaurants(
    skip: int = 0,
    limit: int = 50,
    featured: bool = False,
    search: Optional[str] = None
):
    query = {"is_open": True}
    
    if featured:
        query["subscription_plan"] = {"$ne": SubscriptionPlan.FREE}
    
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    restaurants = await db.restaurants.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    
    # Sort featured first
    restaurants.sort(key=lambda x: (x['subscription_plan'] != SubscriptionPlan.FREE, x['rating']), reverse=True)
    
    return restaurants

@api_router.get("/restaurants/{restaurant_id}")
async def get_restaurant(restaurant_id: str):
    restaurant = await db.restaurants.find_one({"id": restaurant_id}, {"_id": 0})
    if not restaurant:
        raise HTTPException(status_code=404, detail="المطعم غير موجود")
    return restaurant

@api_router.post("/restaurants/{restaurant_id}/menu")
async def add_menu_item(restaurant_id: str, item: MenuItemCreate):
    menu_item = MenuItem(**item.model_dump())
    
    result = await db.restaurants.update_one(
        {"id": restaurant_id},
        {"$push": {"menu": menu_item.model_dump()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="المطعم غير موجود")
    
    return menu_item

@api_router.put("/restaurants/{restaurant_id}")
async def update_restaurant(restaurant_id: str, restaurant_data: RestaurantCreate):
    location = MockMapsService.geocode_address(restaurant_data.address)
    
    update_data = restaurant_data.model_dump()
    update_data['latitude'] = location['latitude']
    update_data['longitude'] = location['longitude']
    
    result = await db.restaurants.update_one(
        {"id": restaurant_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="المطعم غير موجود")
    
    return {"message": "تم تحديث المطعم بنجاح"}

@api_router.delete("/restaurants/{restaurant_id}")
async def delete_restaurant(restaurant_id: str):
    result = await db.restaurants.delete_one({"id": restaurant_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="المطعم غير موجود")
    
    return {"message": "تم حذف المطعم بنجاح"}

# ==================== ORDER ENDPOINTS ====================

@api_router.post("/orders", status_code=status.HTTP_201_CREATED)
async def create_order(order_data: OrderCreate, user_id: str = Query(...)):
    # Calculate totals
    subtotal = sum(item.price * item.quantity for item in order_data.items)
    commission = subtotal * 0.30  # 30% commission
    delivery_fee = 5000.0
    total = subtotal + delivery_fee
    
    # Generate order number
    order_number = f"ORD{random.randint(10000, 99999)}"
    
    # Generate delivery code
    delivery_code = ''.join(random.choices(string.digits, k=6))
    
    # Estimated delivery
    estimated = datetime.now(timezone.utc) + timedelta(minutes=45)
    
    # Auto-assign to available delivery person (round-robin)
    available_delivery = await db.delivery_persons.find_one({
        "is_approved": True,
        "is_available": True
    })
    
    delivery_person_id = available_delivery['id'] if available_delivery else None
    initial_status = DeliveryStatus.ASSIGNED if delivery_person_id else DeliveryStatus.PENDING
    
    order = Order(
        **order_data.model_dump(),
        order_number=order_number,
        user_id=user_id,
        subtotal=subtotal,
        commission=commission,
        total=total,
        delivery_code=delivery_code,
        estimated_delivery=estimated,
        delivery_person_id=delivery_person_id,
        status=initial_status
    )
    
    order_dict = order.model_dump()
    order_dict['created_at'] = order_dict['created_at'].isoformat()
    order_dict['updated_at'] = order_dict['updated_at'].isoformat()
    if order_dict.get('estimated_delivery'):
        order_dict['estimated_delivery'] = order_dict['estimated_delivery'].isoformat()
    
    await db.orders.insert_one(order_dict)
    
    # Send notification to delivery person (simulated)
    if delivery_person_id:
        logger.info(f"📦 طلب جديد {order_number} تم تعيينه للمندوب {delivery_person_id}")
    
    return order

@api_router.get("/orders")
async def list_orders(user_id: Optional[str] = None, delivery_person_id: Optional[str] = None):
    query = {}
    if user_id:
        query["user_id"] = user_id
    if delivery_person_id:
        query["delivery_person_id"] = delivery_person_id
    
    orders = await db.orders.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return orders

@api_router.get("/orders/{order_id}")
async def get_order(order_id: str):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="الطلب غير موجود")
    return order

@api_router.patch("/orders/{order_id}/status")
async def update_order_status(order_id: str, new_status: str):
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="الطلب غير موجود")
    
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {
            "status": new_status,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Broadcast update via WebSocket
    await manager.broadcast(order_id, {
        "type": "status_update",
        "order_id": order_id,
        "status": new_status,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })
    
    return {"message": "تم تحديث حالة الطلب", "status": new_status}

@api_router.post("/orders/{order_id}/assign")
async def assign_delivery(order_id: str, delivery_person_id: str):
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {
            "delivery_person_id": delivery_person_id,
            "status": DeliveryStatus.ASSIGNED
        }}
    )
    
    return {"message": "تم تعيين مندوب التوصيل"}

@api_router.post("/orders/{order_id}/verify-code")
async def verify_delivery_code(order_id: str, code: str):
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="الطلب غير موجود")
    
    if order.get('delivery_code') != code:
        raise HTTPException(status_code=400, detail="رمز التحقق غير صحيح")
    
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {
            "status": DeliveryStatus.DELIVERED,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"message": "تم تأكيد التسليم بنجاح", "verified": True}

# ==================== DELIVERY PERSON ENDPOINTS ====================

@api_router.post("/delivery-persons", status_code=status.HTTP_201_CREATED)
async def register_delivery_person(person_data: DeliveryPersonCreate, user_id: str = Query(...)):
    person = DeliveryPerson(**person_data.model_dump(), user_id=user_id)
    
    person_dict = person.model_dump()
    person_dict['created_at'] = person_dict['created_at'].isoformat()
    if person_dict.get('current_location'):
        person_dict['current_location']['timestamp'] = person_dict['current_location']['timestamp'].isoformat()
    
    await db.delivery_persons.insert_one(person_dict)
    
    return person

@api_router.get("/delivery-persons")
async def list_delivery_persons(approved_only: bool = False):
    query = {}
    if approved_only:
        query["is_approved"] = True
    
    persons = await db.delivery_persons.find(query, {"_id": 0}).to_list(100)
    return persons

@api_router.patch("/delivery-persons/{person_id}/approve")
async def approve_delivery_person(person_id: str, approved: bool):
    update_data = {"is_approved": approved}
    # If approving, also set as available
    if approved:
        update_data["is_available"] = True
    
    result = await db.delivery_persons.update_one(
        {"id": person_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="مندوب التوصيل غير موجود")
    
    return {"message": "تم تحديث حالة الموافقة"}

@api_router.post("/delivery-persons/{person_id}/location")
async def update_delivery_location(person_id: str, location: DeliveryLocation):
    loc_dict = location.model_dump()
    loc_dict['timestamp'] = loc_dict['timestamp'].isoformat()
    
    await db.delivery_persons.update_one(
        {"id": person_id},
        {"$set": {"current_location": loc_dict}}
    )
    
    # Find active order for this delivery person
    order = await db.orders.find_one({
        "delivery_person_id": person_id,
        "status": {"$in": [DeliveryStatus.PICKED_UP, DeliveryStatus.ON_THE_WAY]}
    })
    
    if order:
        # Broadcast location to order tracking
        await manager.broadcast(order['id'], {
            "type": "location_update",
            "latitude": location.latitude,
            "longitude": location.longitude,
            "timestamp": datetime.now(timezone.utc).isoformat()
        })
    
    return {"message": "تم تحديث الموقع"}

# ==================== ADMIN ENDPOINTS ====================

@api_router.get("/admin/stats")
async def get_admin_stats():
    total_orders = await db.orders.count_documents({})
    total_restaurants = await db.restaurants.count_documents({})
    total_users = await db.users.count_documents({"role": UserRole.CUSTOMER})
    total_delivery = await db.delivery_persons.count_documents({"is_approved": True})
    
    # Calculate revenue
    orders = await db.orders.find({"status": DeliveryStatus.DELIVERED}, {"_id": 0, "commission": 1}).to_list(1000)
    total_revenue = sum(order.get('commission', 0) for order in orders)
    
    return {
        "total_orders": total_orders,
        "total_restaurants": total_restaurants,
        "total_users": total_users,
        "total_delivery_persons": total_delivery,
        "total_revenue": total_revenue
    }

@api_router.patch("/admin/restaurants/{restaurant_id}/subscription")
async def update_restaurant_subscription(restaurant_id: str, plan: str, duration_days: int = 30):
    expires = datetime.now(timezone.utc) + timedelta(days=duration_days)
    
    await db.restaurants.update_one(
        {"id": restaurant_id},
        {"$set": {
            "subscription_plan": plan,
            "subscription_expires": expires.isoformat()
        }}
    )
    
    return {"message": "تم تحديث الاشتراك", "plan": plan, "expires": expires.isoformat()}

# ==================== WEBSOCKET ====================

@app.websocket("/ws/orders/{order_id}")
async def websocket_endpoint(websocket: WebSocket, order_id: str):
    await manager.connect(order_id, websocket)
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            await manager.broadcast(order_id, message)
    except WebSocketDisconnect:
        manager.disconnect(order_id, websocket)

# ==================== HEALTH CHECK ====================

@api_router.get("/")
async def root():
    return {
        "message": "Syrian Food Delivery API",
        "version": "1.0.0",
        "status": "running",
        "mock_mode": True,
        "note": "SMS and Maps are in mock mode"
    }

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()