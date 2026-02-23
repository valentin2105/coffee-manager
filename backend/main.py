from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from db import init_db
from routes.agents import router as agents_router
from routes.consume import router as consume_router
from routes.credits import router as credits_router
from routes.settings import router as settings_router
from routes.stats import router as stats_router
from routes.stock import router as stock_router
from routes.transactions import router as transactions_router
from seed import seed_if_empty

app = FastAPI(title="CafeCredits API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(HTTPException)
async def custom_http_exception_handler(_: Request, exc: HTTPException):
    if isinstance(exc.detail, dict) and "error_code" in exc.detail:
        return JSONResponse(status_code=exc.status_code, content=exc.detail)

    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error_code": "HTTP_ERROR",
            "message": str(exc.detail),
            "details": None,
        },
    )


@app.exception_handler(Exception)
async def custom_exception_handler(_: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={
            "error_code": "INTERNAL_ERROR",
            "message": "Une erreur inattendue est survenue",
            "details": {"reason": str(exc)},
        },
    )


@app.on_event("startup")
def startup():
    init_db()
    seed_if_empty()


@app.get("/health")
def health():
    return {"status": "ok"}


app.include_router(agents_router)
app.include_router(stock_router)
app.include_router(credits_router)
app.include_router(consume_router)
app.include_router(transactions_router)
app.include_router(settings_router)
app.include_router(stats_router)
