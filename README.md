# GrowthStack GTM Assessment Tool

An interactive assessment tool that helps companies evaluate whether their GTM tech stack is actually working for their business.

## Features

- 8-question quiz to capture company details and pain points
- AI-powered personalized assessment using Claude
- Email capture during analysis
- Automatic lead routing to HubSpot via n8n webhook
- Responsive design with GrowthStack branding

## Local Development

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
- Copy `.env.example` to `.env.local`
- Add your Claude API key
- Add your n8n webhook URL

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000)

## Deploy to Vercel

### First Time Setup:

1. Push this code to your GitHub repo:
```bash
git init
git add .
git commit -m "Initial commit - GTM assessment tool"
git remote add origin https://github.com/mattjstrydom/growthstack-assessment.git
git push -u origin main
```

2. Go to [vercel.com](https://vercel.com) and sign in with GitHub

3. Click "New Project" and import your `growthstack-assessment` repo

4. Configure the project:
   - Framework Preset: Next.js (auto-detected)
   - Root Directory: ./
   - Build Command: `npm run build` (default)
   - Output Directory: `.next` (default)

5. Add Environment Variables:
   - Click "Environment Variables"
   - Add `CLAUDE_API_KEY` with your API key
   - Add `N8N_WEBHOOK_URL` with your webhook URL

6. Click "Deploy"

### Set Up Custom Domain:

1. After deployment, go to your project settings
2. Click "Domains"
3. Add `assessment.growthstack.com`
4. Copy the DNS records Vercel provides
5. Add those records in your DNS settings (wherever you manage growthstack.com)
6. Wait for DNS propagation (usually 5-30 minutes)

### Future Updates:

Just push to GitHub and Vercel auto-deploys:
```bash
git add .
git commit -m "Update quiz questions"
git push
```

## How It Works

1. **Landing Page**: Clean headline with CTA to start assessment
2. **Quiz**: 8 questions with progress bar
3. **Loading/Email Capture**: Required email during AI analysis
4. **Results**: Personalized assessment + booking CTA
5. **Data Capture**: Simultaneously sends to both n8n webhook AND Airtable backup

## Tech Stack

- **Frontend**: Next.js, React, Tailwind CSS
- **AI**: Claude API (Sonnet 4)
- **Hosting**: Vercel
- **Lead Capture**: n8n webhook → HubSpot (primary), Airtable (backup)

## Environment Variables

Required in Vercel (and `.env.local` for local development):

- `CLAUDE_API_KEY`: Your Anthropic API key
- `N8N_WEBHOOK_URL`: Your n8n webhook endpoint
- `AIRTABLE_PAT`: Your Airtable Personal Access Token
- `AIRTABLE_BASE_ID`: Your Airtable base ID
- `AIRTABLE_TABLE_NAME`: The table name in Airtable (e.g., "Responses")

## n8n Webhook Payload

The tool sends this JSON to your webhook:

```json
{
  "email": "user@example.com",
  "answers": {
    "arr": "$5-10M",
    "team_size": "26-50 people",
    "crm": "HubSpot",
    "response_time": "4-8 hours",
    "outbound": "Yes",
    "challenges": "Slow lead response, Data quality issues",
    "dedicated_person": "No",
    "budget": "$15k-30k"
  },
  "assessment": "Your full AI-generated assessment text...",
  "timestamp": "2025-01-11T10:30:00.000Z"
}
```

Use this data to:
- Create/update HubSpot contact
- Tag appropriately based on budget/ARR
- Trigger email sequence
- Notify team on Slack

## Customization

### Update Questions:
Edit the `questions` array in `pages/index.js`

### Modify AI Voice:
Edit the prompt in `pages/api/analyze.js`

### Change Branding:
Update colors in `tailwind.config.js`:
- `primary`: #F25B45 (GrowthStack red)
- `dark`: #1A1F36 (Dark blue)

### Update Booking Link:
Change the href in the results screen CTA (search for `growthstackhq.com/discovery-call`)

## Support

If something breaks, check:
1. Vercel deployment logs
2. Browser console for frontend errors
3. `/api/analyze` endpoint in Network tab
4. n8n webhook logs

## License

Private - GrowthStack internal tool
