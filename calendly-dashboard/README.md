# Calendly Dashboard

A Next.js dashboard that shows your scheduled Calendly meetings, broken down by type, with a weekly heatmap and upcoming/recent lists.

## Deploy via GitHub + Vercel

1. Create a new repo at github.com/new (name it `calendly-dashboard`, keep it public or private).

2. From this folder, run:
   ```
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/calendly-dashboard.git
   git push -u origin main
   ```

3. Go to vercel.com, click "Add New Project", and import your GitHub repo.

4. Click Deploy — no environment variables needed.

After that, every `git push` to `main` automatically redeploys.

## Usage

1. Open your deployed app.
2. Go to [calendly.com/integrations/api_webhooks](https://calendly.com/integrations/api_webhooks) and generate a Personal Access Token.
3. Paste the token into the dashboard and click Connect.

Your token is never stored — it's only used in memory for the session and sent to the serverless proxy route on your own Vercel deployment.

## Local development

```
npm install
npm run dev
```

Then open http://localhost:3000.
