import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.firebase import initialize_firebase, require_firebase
from app.routers import accounts, ai, auth, complaints, files, platform, tasks

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(name)s %(message)s')


@asynccontextmanager
async def lifespan(_: FastAPI):
    initialize_firebase()
    yield


app = FastAPI(title=settings.app_name, version='1.0.0', description='NeatCity civic waste operations REST API.', lifespan=lifespan, docs_url='/docs', redoc_url='/redoc')
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_origin_regex=r'https?://(localhost|127\.0\.0\.1)(:\d+)?' if settings.app_env == 'development' else None, allow_credentials=True, allow_methods=['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'], allow_headers=['Authorization', 'Content-Type'])


@app.exception_handler(HTTPException)
async def http_error(_: Request, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={'error': {'message': exc.detail, 'code': 'request_error'}}, headers=exc.headers)


@app.exception_handler(RequestValidationError)
async def validation_error(_: Request, exc: RequestValidationError):
    details = [{'field': '.'.join(str(x) for x in error['loc']), 'message': error['msg']} for error in exc.errors()]
    return JSONResponse(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, content={'error': {'message': 'Request validation failed.', 'code': 'validation_error', 'details': details}})


@app.exception_handler(Exception)
async def unexpected_error(_: Request, exc: Exception):
    logging.getLogger(__name__).exception('Unhandled API error', exc_info=exc)
    return JSONResponse(status_code=500, content={'error': {'message': 'An unexpected server error occurred.', 'code': 'internal_error'}})


@app.get('/health/live', tags=['Health'])
def liveness():
    return {'data': {'status': 'alive'}}


@app.get('/health/ready', tags=['Health'])
def readiness():
    require_firebase()
    return {'data': {'status': 'ready', 'firebase': 'configured'}}


for router in (auth.router, accounts.router, complaints.router, tasks.router, files.router, platform.router, ai.router):
    app.include_router(router, prefix=settings.api_prefix)
