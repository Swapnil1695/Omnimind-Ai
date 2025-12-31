import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  FiArrowRight, FiCheckCircle, FiCalendar, FiMessageSquare, 
  FiBell, FiBarChart2, FiUsers, FiZap, FiPlay, FiStar 
} from 'react-icons/fi';
import { useAuth } from '../hooks/useAuth';
import Button from '../components/common/Button';
import Card from '../components/common/Card';

const Home = () => {
  const { isAuthenticated } = useAuth();
  const [stats, setStats] = useState({
    users: 12543,
    projects: 89234,
    hoursSaved: 156789,
    satisfaction: 98,
  });

  useEffect(() => {
    // Animate counter
    const interval = setInterval(() => {
      setStats(prev => ({
        users: prev.users + Math.floor(Math.random() * 10),
        projects: prev.projects + Math.floor(Math.random() * 5),
        hoursSaved: prev.hoursSaved + Math.floor(Math.random() * 100),
        satisfaction: prev.satisfaction,
      }));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const features = [
    {
      icon: FiCalendar,
      title: 'Intelligent Scheduling',
      description: 'AI-powered scheduling that optimizes your time based on productivity patterns.',
      color: 'blue',
    },
    {
      icon: FiMessageSquare,
      title: 'Voice Assistant',
      description: 'Natural conversations with emotional intelligence and multi-language support.',
      color: 'purple',
    },
    {
      icon: FiBell,
      title: 'Smart Notifications',
      description: 'Priority-based alerts that adapt to your workflow and preferences.',
      color: 'green',
    },
    {
      icon: FiBarChart2,
      title: 'Predictive Analytics',
      description: 'Forecast project outcomes and identify risks before they happen.',
      color: 'orange',
    },
    {
      icon: FiUsers,
      title: 'Team Collaboration',
      description: 'Seamless team coordination with automated resource allocation.',
      color: 'red',
    },
    {
      icon: FiZap,
      title: 'Error Detection',
      description: 'Proactive monitoring and auto-correction of issues in real-time.',
      color: 'indigo',
    },
  ];

  const testimonials = [
    {
      name: 'Sarah Chen',
      role: 'Product Manager',
      company: 'TechCorp',
      content: 'OmniMind reduced our project planning time by 70%. The AI insights are incredibly accurate.',
      rating: 5,
      avatar: 'SC',
    },
    {
      name: 'Marcus Johnson',
      role: 'CTO',
      company: 'StartupXYZ',
      content: 'The voice assistant understands context better than any tool we\'ve used. Game changer.',
      rating: 5,
      avatar: 'MJ',
    },
    {
      name: 'Elena Rodriguez',
      role: 'Freelancer',
      company: 'Design Studio',
      content: 'As a solo entrepreneur, OmniMind acts as my entire team. It pays for itself every week.',
      rating: 5,
      avatar: 'ER',
    },
  ];

  const pricingPlans = [
    {
      name: 'Free',
      price: '$0',
      period: 'forever',
      features: [
        '3 active projects',
        'Basic task management',
        'Email notifications',
        'Community support',
        'Limited AI features',
      ],
      highlighted: false,
    },
    {
      name: 'Pro',
      price: '$14.99',
      period: 'per month',
      features: [
        'Unlimited projects',
        'Advanced AI assistant',
        'Priority support',
        'No advertisements',
        'Team collaboration',
        'Advanced analytics',
      ],
      highlighted: true,
    },
    {
      name: 'Business',
      price: '$29',
      period: 'per user/month',
      features: [
        'Everything in Pro',
        'Custom AI models',
        'SLA guarantee',
        'Dedicated support',
        'White-label options',
        'API access',
      ],
      highlighted: false,
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-pink-500/10" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight">
              <span className="block">Your AI-Powered</span>
              <span className="block gradient-text">Productivity Assistant</span>
            </h1>
            
            <p className="mt-6 text-xl md:text-2xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
              OmniMind intelligently manages your projects, schedules, and tasks while learning from your work patterns. 
              Free forever with optional premium features.
            </p>
            
            <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
              {isAuthenticated ? (
                <Link to="/dashboard">
                  <Button size="large" className="px-8">
                    Go to Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/signup">
                    <Button size="large" className="px-8">
                      Get Started Free
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="outline" size="large" className="px-8">
                      Sign In
                    </Button>
                  </Link>
                </>
              )}
              
              <button className="inline-flex items-center justify-center px-6 py-3 text-lg font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300">
                <FiPlay className="mr-2" />
                Watch Demo
              </button>
            </div>
          </motion.div>

          {/* Stats */}
          <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-6">
            {Object.entries(stats).map(([key, value]) => (
              <motion.div
                key={key}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 + Object.keys(stats).indexOf(key) * 0.1 }}
                className="text-center"
              >
                <div className="text-3xl md:text-4xl font-bold gradient-text">
                  {key === 'satisfaction' ? `${value}%` : value.toLocaleString()}
                </div>
                <div className="mt-2 text-sm md:text-base text-gray-600 dark:text-gray-400 capitalize">
                  {key.replace(/([A-Z])/g, ' $1').trim()}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50 dark:bg-gray-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-gray-100">
              Everything you need in one platform
            </h2>
            <p className="mt-4 text-xl text-gray-600 dark:text-gray-400">
              Powered by advanced AI that learns and adapts to your workflow
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  viewport={{ once: true }}
                >
                  <Card className="h-full hover:shadow-xl transition-all duration-300">
                    <div className={`w-12 h-12 rounded-xl bg-${feature.color}-100 dark:bg-${feature.color}-900/30 flex items-center justify-center mb-6`}>
                      <Icon className={`w-6 h-6 text-${feature.color}-600 dark:text-${feature.color}-400`} />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">
                      {feature.title}
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">
                      {feature.description}
                    </p>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-gray-100">
              How OmniMind Works
            </h2>
            <p className="mt-4 text-xl text-gray-600 dark:text-gray-400">
              Three simple steps to transform your productivity
            </p>
          </div>

          <div className="mt-16 relative">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-full h-0.5 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 hidden lg:block" />
            </div>

            <div className="relative grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-0">
              {[1, 2, 3].map((step) => (
                <div key={step} className="flex flex-col items-center text-center">
                  <div className="w-20 h-20 rounded-full bg-white dark:bg-gray-800 border-4 border-white dark:border-gray-900 shadow-xl flex items-center justify-center text-3xl font-bold gradient-text z-10">
                    {step}
                  </div>
                  <div className="mt-8 p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg max-w-sm">
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">
                      {step === 1 && 'Connect Your Tools'}
                      {step === 2 && 'AI Learns Your Patterns'}
                      {step === 3 && 'Get Intelligent Assistance'}
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">
                      {step === 1 && 'Connect your email, calendar, and project tools. OmniMind automatically scans and organizes your work.'}
                      {step === 2 && 'Our AI analyzes your work patterns, priorities, and productivity rhythms to understand your unique workflow.'}
                      {step === 3 && 'Receive proactive suggestions, automated scheduling, and intelligent insights tailored to your needs.'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-gray-100">
              Trusted by professionals worldwide
            </h2>
            <p className="mt-4 text-xl text-gray-600 dark:text-gray-400">
              See what our users have to say
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={testimonial.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card className="h-full">
                  <div className="flex items-center mb-6">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                      {testimonial.avatar}
                    </div>
                    <div className="ml-4">
                      <h4 className="font-semibold text-gray-900 dark:text-gray-100">
                        {testimonial.name}
                      </h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {testimonial.role} at {testimonial.company}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex mb-4">
                    {[...Array(5)].map((_, i) => (
                      <FiStar
                        key={i}
                        className={`w-5 h-5 ${i < testimonial.rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300 dark:text-gray-600'}`}
                      />
                    ))}
                  </div>
                  
                  <p className="text-gray-700 dark:text-gray-300 italic">
                    "{testimonial.content}"
                  </p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20" id="pricing">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-gray-100">
              Simple, transparent pricing
            </h2>
            <p className="mt-4 text-xl text-gray-600 dark:text-gray-400">
              Start free, upgrade when you need more power
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
            {pricingPlans.map((plan, index) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                className={`relative ${plan.highlighted ? 'lg:-mt-4 lg:-mb-4' : ''}`}
              >
                {plan.highlighted && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-1 rounded-full text-sm font-medium">
                      Most Popular
                    </span>
                  </div>
                )}
                
                <Card className={`h-full ${plan.highlighted ? 'border-2 border-blue-500 dark:border-blue-400 shadow-2xl' : ''}`}>
                  <div className="text-center">
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      {plan.name}
                    </h3>
                    <div className="mt-4 flex items-baseline justify-center">
                      <span className="text-5xl font-bold text-gray-900 dark:text-gray-100">
                        {plan.price}
                      </span>
                      <span className="ml-2 text-gray-600 dark:text-gray-400">
                        {plan.period}
                      </span>
                    </div>
                    
                    <div className="mt-8 space-y-4">
                      {plan.features.map((feature) => (
                        <div key={feature} className="flex items-center">
                          <FiCheckCircle className="w-5 h-5 text-green-500 mr-3" />
                          <span className="text-gray-700 dark:text-gray-300">
                            {feature}
                          </span>
                        </div>
                      ))}
                    </div>
                    
                    <div className="mt-8">
                      {isAuthenticated ? (
                        <Link to="/billing">
                          <Button
                            variant={plan.highlighted ? 'primary' : 'outline'}
                            fullWidth
                            size="large"
                          >
                            {plan.name === 'Free' ? 'Current Plan' : 'Upgrade'}
                          </Button>
                        </Link>
                      ) : (
                        <Link to="/signup">
                          <Button
                            variant={plan.highlighted ? 'primary' : 'outline'}
                            fullWidth
                            size="large"
                          >
                            Get Started
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
          
          <div className="mt-12 text-center">
            <p className="text-gray-600 dark:text-gray-400">
              All plans include our core features. Enterprise pricing available for large teams.
              <br />
              <Link to="/billing" className="text-blue-600 dark:text-blue-400 hover:underline">
                Compare all features →
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-purple-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white">
            Ready to transform your productivity?
          </h2>
          <p className="mt-4 text-xl text-blue-100">
            Join thousands of professionals who trust OmniMind to manage their work
          </p>
          
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/signup">
              <Button size="large" className="px-8 bg-white text-blue-600 hover:bg-gray-100">
                Start Free Trial
              </Button>
            </Link>
            <Link to="/demo">
              <Button variant="outline" size="large" className="px-8 border-white text-white hover:bg-white/10">
                <FiPlay className="mr-2" />
                Watch Demo
              </Button>
            </Link>
          </div>
          
          <p className="mt-6 text-blue-200">
            No credit card required • Free forever plan • 14-day premium trial
          </p>
        </div>
      </section>
    </div>
  );
};

export default Home;