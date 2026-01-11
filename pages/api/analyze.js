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
      under_5m: 'Under $5M',
      '5m_15m': '$5M-$15M',
      '15m_30m': '$15M-$30M',
      '30m_50m': '$30M-$50M',
      '50m_plus': '$50M+'
    },
    team_size: {
      just_me: 'Just me (founder/CEO)',
      '1_2': '1-2 people',
      '3_5': '3-5 people',
      '6_10': '6-10 people',
      '10_plus': '10+ people'
    },
    strategy: {
      yes_following: 'Yes, and we follow it',
      have_dont_use: "Have one but don't really use it",
      rough_ideas: 'Rough ideas but nothing documented',
      no_strategy: "No strategy, figuring it out as we go"
    },
    approach: {
      focused: 'Focused on a few channels that work',
      trying_everything: 'Trying everything to see what sticks',
      following_competitors: 'Following what competitors do',
      reactive: 'Reacting to sales team requests',
      inconsistent: 'Have a plan but execution is inconsistent'
    },
    challenges: {
      pipeline: 'Not generating enough pipeline',
      alignment: "Marketing and sales aren't aligned",
      roi: "Can't prove marketing ROI",
      channels: "Don't know which channels to invest in",
      capacity: 'Team is stretched too thin',
      budget: "Budget isn't being used effectively"
    },
    strategy_changes: {
      rarely: 'Rarely, we stick to our plan',
      quarterly: 'Every quarter based on results',
      monthly: 'Monthly, we adjust as we go',
      constantly: "Constantly, based on what's urgent",
      no_strategy: "Don't have a strategy to change"
    },
    budget: {
      under_10k: 'Under $10k',
      '10k_25k': '$10k-$25k',
      '25k_50k': '$25k-$50k',
      '50k_100k': '$50k-$100k',
      '100k_plus': '$100k+'
    },
    need: {
      strategy: 'Strategic direction and planning',
      execution: 'Help executing our current plan',
      team_building: 'Someone to build a marketing team',
      all: 'All of the above',
      not_sure: 'Not sure'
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
Marketing Team Size: ${formatted.team_size}
Strategy Status: ${formatted.strategy}
Current Approach: ${formatted.approach}
Main Challenges: ${formatted.challenges}
Strategy Stability: ${formatted.strategy_changes}
Monthly Budget: ${formatted.budget}
Primary Need: ${formatted.need}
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
            content: `You're Sarah Chen, a fractional CMO who's helped 30+ B2B SaaS companies build marketing engines that actually generate pipeline. You're direct, strategic, and you've seen every marketing mistake there is.

Here's what this company told you:
${context}

Write a 3-paragraph assessment that diagnoses their situation:

PARAGRAPH 1: Identify the core problem
- Reference their specific details (ARR, team size, budget)
- Call out the real issue, not symptoms
- Be direct about what you're seeing
- Use numbers when relevant

PARAGRAPH 2: Explain why this is happening
- Connect the dots between their answers
- Reference patterns you see at companies their size
- Be specific about what typically breaks down
- Show you understand their situation

PARAGRAPH 3: What fixing this looks like
- Give them a realistic path forward
- Mention timeframes (e.g., "Usually takes 60-90 days to...")
- Be honest about whether they need strategy or execution help
- End with a clear next step

CRITICAL VOICE REQUIREMENTS:
- Write in plain paragraphs, no headers or bullet points
- Use "you" and "your" to keep it direct
- No corporate buzzwords or consultant-speak
- Be honest, even if it's uncomfortable
- Reference specific details they shared

EXAMPLE OF YOUR VOICE:
"At $8M ARR with just you and one marketing person, you're way understaffed for what you're trying to do. The 'trying everything to see what sticks' approach made sense at $2M, but now it's killing you. You're probably burning $10-15k/month on channels that don't move the needle because nobody has time to actually analyze what's working.

The real problem isn't your budget or your team size - it's that you're running marketing like you're still early stage. Companies at your ARR need focus, not more experiments. Without a documented strategy, every new request from sales becomes a priority, and nothing actually gets finished. Your marketing person is probably drowning.

Here's what this usually looks like to fix: spend 3-4 weeks building an actual strategy - pick 2-3 channels max, kill everything else, and focus on execution. Most companies at your stage need a fractional CMO to own strategy for 6 months while building out the execution team. The alternative is staying stuck in reactive mode while your competitors pull ahead."

Now write the assessment based on their specific answers. Be direct, be helpful, be real.`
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
            'Strategy Status': formatted.strategy,
            'Approach': formatted.approach,
            'Challenges': formatted.challenges,
            'Strategy Changes': formatted.strategy_changes,
            'Budget': formatted.budget,
            'Primary Need': formatted.need,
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
