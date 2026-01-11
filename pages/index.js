import { useState, useEffect } from 'react';
import axios from 'axios';
import Head from 'next/head';

const questions = [
  {
    id: 'arr',
    question: "What's your current ARR?",
    type: 'single',
    options: [
      { value: 'under_5m', label: 'Under $5M' },
      { value: '5m_15m', label: '$5M - $15M' },
      { value: '15m_30m', label: '$15M - $30M' },
      { value: '30m_50m', label: '$30M - $50M' },
      { value: '50m_plus', label: '$50M+' }
    ]
  },
  {
    id: 'team_size',
    question: 'How many people are on your marketing team?',
    type: 'single',
    options: [
      { value: 'just_me', label: 'Just me (founder/CEO)' },
      { value: '1_2', label: '1-2 people' },
      { value: '3_5', label: '3-5 people' },
      { value: '6_10', label: '6-10 people' },
      { value: '10_plus', label: '10+ people' }
    ]
  },
  {
    id: 'strategy',
    question: 'Do you have a clear marketing strategy documented?',
    type: 'single',
    options: [
      { value: 'yes_following', label: 'Yes, and we follow it' },
      { value: 'have_dont_use', label: "We have one but don't really use it" },
      { value: 'rough_ideas', label: 'We have rough ideas but nothing documented' },
      { value: 'no_strategy', label: "No strategy, we're figuring it out as we go" }
    ]
  },
  {
    id: 'approach',
    question: 'How would you describe your current marketing approach?',
    type: 'single',
    options: [
      { value: 'focused', label: 'Focused on a few channels that work' },
      { value: 'trying_everything', label: 'Trying everything to see what sticks' },
      { value: 'following_competitors', label: 'Following what competitors do' },
      { value: 'reactive', label: 'Reacting to whatever the sales team asks for' },
      { value: 'inconsistent', label: 'We have a plan but execution is inconsistent' }
    ]
  },
  {
    id: 'challenges',
    question: "What's your biggest marketing challenge right now? (Pick top 2)",
    type: 'multiple',
    max: 2,
    options: [
      { value: 'pipeline', label: 'Not generating enough pipeline' },
      { value: 'alignment', label: "Marketing and sales aren't aligned" },
      { value: 'roi', label: "Can't prove marketing ROI" },
      { value: 'channels', label: "Don't know which channels to invest in" },
      { value: 'capacity', label: 'Team is stretched too thin' },
      { value: 'budget', label: "Budget isn't being used effectively" }
    ]
  },
  {
    id: 'strategy_changes',
    question: 'How often does your marketing strategy change?',
    type: 'single',
    options: [
      { value: 'rarely', label: 'Rarely, we stick to our plan' },
      { value: 'quarterly', label: 'Every quarter based on results' },
      { value: 'monthly', label: 'Monthly, we adjust as we go' },
      { value: 'constantly', label: "Constantly, based on what's urgent" },
      { value: 'no_strategy', label: "We don't really have a strategy to change" }
    ]
  },
  {
    id: 'budget',
    question: "What's your monthly marketing budget?",
    type: 'single',
    options: [
      { value: 'under_10k', label: 'Under $10k' },
      { value: '10k_25k', label: '$10k - $25k' },
      { value: '25k_50k', label: '$25k - $50k' },
      { value: '50k_100k', label: '$50k - $100k' },
      { value: '100k_plus', label: '$100k+' }
    ]
  },
  {
    id: 'need',
    question: 'What do you need most right now?',
    type: 'single',
    options: [
      { value: 'strategy', label: 'Strategic direction and planning' },
      { value: 'execution', label: 'Help executing our current plan' },
      { value: 'team_building', label: 'Someone to build a marketing team' },
      { value: 'all', label: 'All of the above' },
      { value: 'not_sure', label: 'Not sure' }
    ]
  }
];

export default function Home() {
  const [screen, setScreen] = useState('landing'); // landing, quiz, loading, results
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [assessment, setAssessment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Auto-submit after 30 seconds when on loading screen
  useEffect(() => {
    let timer;
    if (screen === 'loading' && !loading) {
      timer = setTimeout(() => {
        handleAutoSubmit();
      }, 30000);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [screen, loading]);

  const handleAnswer = (questionId, value) => {
    const question = questions[currentQuestion];
    
    if (question.type === 'multiple') {
      const current = answers[questionId] || [];
      const newAnswers = current.includes(value)
        ? current.filter(v => v !== value)
        : current.length < question.max
          ? [...current, value]
          : current;
      setAnswers({ ...answers, [questionId]: newAnswers });
    } else {
      setAnswers({ ...answers, [questionId]: value });
    }
  };

  const canProceed = () => {
    const question = questions[currentQuestion];
    const answer = answers[question.id];
    
    if (question.type === 'multiple') {
      return answer && answer.length > 0;
    }
    return answer !== undefined;
  };

  const nextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      setScreen('loading');
    }
  };

  const handleAutoSubmit = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await axios.post('/api/analyze', {
        answers,
        email: email || '' // Send empty string if no email
      });

      setAssessment(response.data.assessment);
      setScreen('results');
    } catch (err) {
      setError('Something went wrong. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    if (!firstName || firstName.trim() === '') {
      setError('Please enter your first name');
      return;
    }
    if (!email || !email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await axios.post('/api/analyze', {
        answers,
        firstName,
        email
      });

      setAssessment(response.data.assessment);
      setScreen('results');
    } catch (err) {
      setError('Something went wrong. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getOptionLabel = (questionId, value) => {
    const question = questions.find(q => q.id === questionId);
    if (!question) return value;
    
    if (Array.isArray(value)) {
      return value.map(v => {
        const option = question.options.find(o => o.value === v);
        return option ? option.label : v;
      }).join(', ');
    }
    
    const option = question.options.find(o => o.value === value);
    return option ? option.label : value;
  };

  return (
    <>
      <Head>
        <title>Marketing Assessment | Fractional CMO</title>
        <meta name="description" content="Find out if your marketing is actually driving revenue" />
        <link rel="icon" type="image/png" href="/favicon.png" />
      </Head>

      <div className="min-h-screen bg-dark flex items-center justify-center p-4">
        <div className={`w-full ${screen === 'results' ? 'max-w-5xl' : 'max-w-2xl'}`}>
          
          {screen === 'landing' && (
            <div className="text-center">
              <div className="mb-8 flex justify-center">
                <img
                  src="https://framerusercontent.com/images/DkInSceXIOBdDaxAVwE3omr70M.png"
                  alt="GrowthStack"
                  className="h-12 md:h-16"
                />
              </div>
              <h1 className="text-4xl md:text-5xl font-bold text-white mb-6">
                Is Your Marketing Actually Driving Revenue?
              </h1>
              <p className="text-xl text-gray-300 mb-8">
                Take this 2-minute assessment to find out if you need a marketing strategy overhaul or just better execution.
              </p>
              <button
                onClick={() => setScreen('quiz')}
                className="bg-primary hover:bg-red-600 text-white font-semibold px-8 py-4 rounded-lg text-lg transition-colors"
              >
                Start Assessment
              </button>
            </div>
          )}

          {screen === 'quiz' && (
            <div className="bg-white rounded-lg p-8">
              <div className="mb-6">
                <div className="flex justify-between text-sm text-gray-600 mb-2">
                  <span>Question {currentQuestion + 1} of {questions.length}</span>
                  <span>{Math.round(((currentQuestion + 1) / questions.length) * 100)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all duration-300"
                    style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }}
                  />
                </div>
              </div>

              <h2 className="text-2xl font-bold text-dark mb-6">
                {questions[currentQuestion].question}
              </h2>

              <div className="space-y-3 mb-8">
                {questions[currentQuestion].options.map((option) => {
                  const isSelected = questions[currentQuestion].type === 'multiple'
                    ? (answers[questions[currentQuestion].id] || []).includes(option.value)
                    : answers[questions[currentQuestion].id] === option.value;

                  return (
                    <button
                      key={option.value}
                      onClick={() => handleAnswer(questions[currentQuestion].id, option.value)}
                      className={`w-full text-left px-6 py-4 rounded-lg border-2 transition-all ${
                        isSelected
                          ? 'border-primary bg-red-50 text-dark'
                          : 'border-gray-200 hover:border-gray-300 text-gray-700'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-between">
                <button
                  onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
                  disabled={currentQuestion === 0}
                  className="px-6 py-3 text-gray-600 disabled:text-gray-400 disabled:cursor-not-allowed"
                >
                  Back
                </button>
                <button
                  onClick={nextQuestion}
                  disabled={!canProceed()}
                  className="bg-primary hover:bg-red-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold px-8 py-3 rounded-lg transition-colors"
                >
                  {currentQuestion === questions.length - 1 ? 'Get Results' : 'Next'}
                </button>
              </div>
            </div>
          )}

          {screen === 'loading' && (
            <div className="bg-white rounded-lg p-8 text-center">
              <div className="mb-6">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              </div>
              <h2 className="text-2xl font-bold text-dark mb-4">
                Analyzing your marketing...
              </h2>
              <p className="text-gray-600 mb-8">
                This can take up to 1 minute. Don't want to wait?
              </p>

              <form onSubmit={handleEmailSubmit} className="max-w-md mx-auto">
                <p className="text-sm text-gray-700 mb-2">
                  {email ? 'Enter your details and we\'ll send your assessment' : 'Enter your email and we\'ll send your assessment'}
                </p>
                <p className="text-xs text-gray-500 mb-4 text-center">
                  (or wait and we'll show it here)
                </p>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg mb-3 focus:border-primary focus:outline-none"
                  required
                />
                {email && email.includes('@') && (
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First name"
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg mb-3 focus:border-primary focus:outline-none"
                    required
                  />
                )}
                {error && <p className="text-red-600 text-sm mb-3">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary hover:bg-red-600 disabled:bg-gray-400 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
                >
                  {loading ? 'Analyzing...' : 'Get My Assessment'}
                </button>
              </form>
            </div>
          )}

          {screen === 'results' && (
            <div className="bg-white rounded-lg p-8 md:p-12 max-w-5xl mx-auto">
              {/* Header with Status Badge */}
              <div className="text-center mb-8">
                <div className="inline-block bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-semibold mb-4">
                  ✓ Assessment Complete
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-dark mb-2">
                  Your Marketing Assessment
                </h2>
                <p className="text-gray-600">
                  Based on what you shared, here's what I'm seeing
                </p>
              </div>

              {/* TL;DR Box */}
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-lg p-6 mb-8">
                <h3 className="text-lg font-bold text-dark mb-3 flex items-center">
                  <span className="bg-primary text-white rounded-full w-6 h-6 flex items-center justify-center text-sm mr-2">!</span>
                  TL;DR
                </h3>
                <p className="text-gray-700 leading-relaxed">
                  {assessment.split('\n\n')[0]}
                </p>
              </div>

              {/* Full Assessment */}
              <div className="mb-8">
                <h3 className="text-2xl font-bold text-dark mb-4">The Full Picture</h3>
                <div className="space-y-4">
                  {assessment.split('\n\n').slice(1).map((paragraph, i) => (
                    <p key={i} className="text-gray-700 text-lg leading-relaxed">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </div>

              {/* What's Next Section */}
              <div className="bg-gray-50 rounded-lg p-6 mb-8">
                <h3 className="text-xl font-bold text-dark mb-4">What Happens Next?</h3>
                <div className="space-y-3">
                  <div className="flex items-start">
                    <span className="bg-primary text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3 mt-0.5 flex-shrink-0">1</span>
                    <p className="text-gray-700">Book a 30-minute strategy call to dig into your specific situation</p>
                  </div>
                  <div className="flex items-start">
                    <span className="bg-primary text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3 mt-0.5 flex-shrink-0">2</span>
                    <p className="text-gray-700">We'll identify what's actually broken and what you should focus on first</p>
                  </div>
                  <div className="flex items-start">
                    <span className="bg-primary text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3 mt-0.5 flex-shrink-0">3</span>
                    <p className="text-gray-700">Get a clear roadmap for fixing your marketing (with or without our help)</p>
                  </div>
                </div>
              </div>

              {/* Enhanced CTA Section */}
              <div className="bg-gradient-to-br from-dark to-gray-800 rounded-xl p-8 text-center mb-8">
                <h3 className="text-2xl md:text-3xl font-bold text-white mb-3">
                  Ready to Fix This?
                </h3>
                <p className="text-gray-300 mb-6 text-lg">
                  No pitch. No pressure. Just an honest conversation about what's working and what's not.
                </p>
                <a
                  href="https://calendly.com/fractional-cmo/strategy-call"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block bg-primary hover:bg-red-600 text-white font-bold px-10 py-4 rounded-lg text-xl transition-all transform hover:scale-105 shadow-lg"
                >
                  Book Your Strategy Call
                </a>
              </div>

              {/* What You Told Us - Collapsible/Clean */}
              <details className="bg-gray-50 rounded-lg p-6">
                <summary className="font-semibold text-dark cursor-pointer hover:text-primary transition-colors">
                  What you told us (click to expand)
                </summary>
                <div className="mt-4 space-y-3 text-sm text-gray-600">
                  {Object.entries(answers).map(([key, value]) => {
                    const question = questions.find(q => q.id === key);
                    return (
                      <div key={key} className="border-l-2 border-gray-300 pl-3">
                        <span className="font-medium text-dark">{question?.question}</span>
                        <br />
                        <span className="text-gray-600">{getOptionLabel(key, value)}</span>
                      </div>
                    );
                  })}
                </div>
              </details>
            </div>
          )}
          
        </div>
      </div>
    </>
  );
}
