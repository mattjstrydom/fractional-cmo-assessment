import axios from 'axios';

const CLAUDE_API_KEY = process.env.CLAUDE_API_KEY;
const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL;
const AIRTABLE_PAT = process.env.AIRTABLE_PAT;
const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID;
const AIRTABLE_TABLE_NAME = process.env.AIRTABLE_TABLE_NAME;

// Helper to convert answer codes to human-readable text
const formatAnswers = (answers) => {
  const mappings = {
    arr: {
      under_1m: 'Under $1M',
      '1m_5m': '$1-5M',
      '5m_10m': '$5-10M',
      '10m_20m': '$10-20M',
      '20m_plus': '$20M+'
    },
    team_size: {
      '1_10': '1-10 people',
      '11_25': '11-25 people',
      '26_50': '26-50 people',
      '51_100': '51-100 people',
      '100_plus': '100+ people'
    },
    crm: {
      hubspot: 'HubSpot',
      pipedrive: 'Pipedrive',
      salesforce: 'Salesforce',
      activecampaign: 'ActiveCampaign',
      other: 'Other CRM',
      none: 'No CRM yet'
    },
    response_time: {
      under_30min: 'Under 30 minutes',
      '30min_2hrs': '30 minutes to 2 hours',
      '2_4hrs': '2-4 hours',
      '4_8hrs': '4-8 hours',
      '8hrs_plus': '8+ hours',
      not_sure: 'Not sure'
    },
    outbound: {
      yes: 'Yes',
      no: 'No',
      planning: 'Planning to'
    },
    challenges: {
      slow_response: 'Slow lead response',
      data_quality: 'Data quality issues',
      reporting: 'Poor reporting',
      integrations: 'Tools don\'t talk to each other',
      adoption: 'Team isn\'t using the tools',
      other: 'Something else'
    },
    dedicated_person: {
      full_time: 'Yes, full-time',
      part_time: 'Yes, part-time',
      no: 'No',
      thats_me: 'That\'s me (the founder/CEO)'
    },
    budget: {
      under_5k: 'Under $5k',
      '5k_15k': '$5k-15k',
      '15k_30k': '$15k-30k',
      '30k_plus': '$30k+',
      not_sure: 'Not sure yet'
    }
  };

  const formatted = {};
  for (const [key, value] of Object.entries(answers)) {
    if (Array.isArray(value)) {
      formatted[key] = value.map(v => mappings[key][v] || v).join(', ');
    } else {
      formatted[key] = mappings[key]?.[value] || value;
    }
  }
  return formatted;
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { answers, firstName, email } = req.body;

  if (!answers) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const formatted = formatAnswers(answers);
    
    // Build the context string for Claude
    const context = `
ARR: ${formatted.arr}
Team Size: ${formatted.team_size}
Current CRM: ${formatted.crm}
Lead Response Time: ${formatted.response_time}
Running Outbound: ${formatted.outbound}
Main Challenges: ${formatted.challenges}
Dedicated Ops Person: ${formatted.dedicated_person}
Budget: ${formatted.budget}
    `.trim();

    // Call Claude API
    const claudeResponse = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages: [
          {
            role: 'user',
            content: `You're Matt from GrowthStack, a RevOps consultant who helps Series A-B SaaS companies fix their GTM infrastructure. You're reviewing a tech stack assessment someone just completed.

Here's what they told you:
${context}

Write a 3-paragraph assessment in YOUR voice (direct, honest, no corporate buzzwords). Your style:
- Talk like a founder to a founder, not a consultant to a prospect
- Call out specific problems bluntly
- Reference real patterns you see at companies this size
- Be honest about whether their tools are right or wrong
- End with a clear next step

Example of your voice:
"Your setup is pretty common for a company at $7M - HubSpot is the right tool, but nobody's actually architected it properly. The 4-hour response time is the real killer here. You're probably spending $5-10k/month on outbound to generate leads, then losing 30-40% of them because nobody follows up fast enough. That's just money on fire.

The data quality issue is probably making everything worse. Bad data means broken workflows, which means automation doesn't fire, which means leads sit there. And without someone who actually owns this stuff, it's only going to get messier as you grow.

Here's what this usually looks like: spend 45-60 days fixing the foundation - clean routing, proper automation, data cleanup - and suddenly your response time drops to under 30 minutes. You're not changing tools, you're just making HubSpot actually work the way it should."

Write the assessment now based on their specific answers. Be specific, be direct, be helpful.`
          }
        ]
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': CLAUDE_API_KEY,
          'anthropic-version': '2023-06-01'
        }
      }
    );

    const assessment = claudeResponse.data.content[0].text;

    // Send to n8n and Airtable only if email is provided
    const promises = [];

    if (email) {
      // Send to n8n webhook
      const webhookPromise = axios.post(N8N_WEBHOOK_URL, {
        firstName,
        email,
        answers: formatted,
        assessment,
        timestamp: new Date().toISOString()
      }).catch(err => {
        console.error('n8n webhook failed:', err.response?.data || err.message);
        // Don't throw - let Airtable still succeed
      });
      promises.push(webhookPromise);

      // Send to Airtable
      const airtablePromise = axios.post(
        `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${AIRTABLE_TABLE_NAME}`,
        {
          fields: {
            'First Name': firstName,
            'Email': email,
            'ARR': formatted.arr,
            'Team Size': formatted.team_size,
            'CRM': formatted.crm,
            'Response Time': formatted.response_time,
            'Running Outbound': formatted.outbound,
            'Challenges': formatted.challenges,
            'Dedicated Person': formatted.dedicated_person,
            'Budget': formatted.budget,
            'Assessment': assessment
          }
        },
        {
          headers: {
            'Authorization': `Bearer ${AIRTABLE_PAT}`,
            'Content-Type': 'application/json'
          }
        }
      ).catch(err => {
        console.error('Airtable save failed:', err.response?.data || err.message);
        if (err.response?.data) {
          console.error('Airtable error details:', JSON.stringify(err.response.data, null, 2));
        }
        // Don't throw - let the response still succeed
      });
      promises.push(airtablePromise);

      // Wait for both to complete (even if one fails)
      await Promise.all(promises);
    } else {
      console.log('No email provided, skipping n8n and Airtable');
    }

    return res.status(200).json({ assessment });

  } catch (error) {
    console.error('Error processing assessment:', error.response?.data || error.message);
    return res.status(500).json({ error: 'Failed to generate assessment' });
  }
}
