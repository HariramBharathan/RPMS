# RPMS

Research Project Management System for student project submission, faculty review, and admin oversight.

## Stack

- React client in `client/`
- Express + MongoDB API in `server/`
- File uploads stored under `server/uploads/`

## Local Development

1. Copy `server/.env.example` to `server/.env` and fill in the values.
2. Start MongoDB or point `MONGO_URI` to a hosted MongoDB instance.
3. Install dependencies:
   - `cd client && npm install`
   - `cd server && npm install`
4. Run the apps:
   - `cd server && npm run dev`
   - `cd client && npm start`

The client defaults to `http://localhost:4000/api` in local development.

## Render Deployment

This repo includes a `render.yaml` Blueprint for a single Render web service that:

- builds the React client
- serves the built frontend from Express
- exposes the API under `/api`

### Before you deploy

- Create a hosted MongoDB database and set `MONGO_URI`
- Allow your hosting provider IPs in MongoDB Atlas, or temporarily allow `0.0.0.0/0` while testing
- Set `JWT_SECRET`
- Set `GOOGLE_CLIENT_ID` if you want Google sign-in enabled
- Add your deployed app URL to the Google OAuth authorized JavaScript origins
- Set `CLIENT_ORIGIN` to your Render app URL after the service is created

### Important note about uploads

Render free web services use ephemeral storage, so uploaded files are lost after redeploys or restarts. If you need persistent uploads, upgrade to a paid Render web service and attach a persistent disk at `/opt/render/project/src/server/uploads`, or move uploads to cloud storage such as S3 or Cloudinary.

### Deploy

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/HariramBharathan/RPMS)
