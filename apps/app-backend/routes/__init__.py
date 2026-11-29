from routes.auth_routes import router as auth_router
from routes.dashboard_routes import router as dashboard_router
from routes.keys_routes import router as keys_router
from routes.memories_routes import router as memories_router

__all__ = ["auth_router", "dashboard_router", "keys_router", "memories_router"]
