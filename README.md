# CAMA App Starter v2 (GIS + Sales)

This version adds:

- PostGIS geometry on parcels (NetTopologySuite)
- Bounding box spatial endpoint: `GET /api/parcels/byExtent`
- Sales entity + simple ratio study endpoint: `GET /api/sales/ratio-study?taxYear=2024`
- Import endpoint for sales: `POST /api/sales/import`
- Frontend Leaflet map to visualise parcels with `latitude` / `longitude`

## Local run with Docker

```bash
cd infra
docker-compose up --build
```

- API Swagger: http://localhost:5000/swagger
- Frontend: http://localhost:3000
- DB: localhost:5432 (cama_db / cama_user / cama_password)
```

