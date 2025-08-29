import {
  Calendar,
  Users,
  FileText,
  Package,
  CreditCard,
  BarChart3,
  Hospital,
  Settings,
  Cloud,
  Shield,
  Phone,
  ArrowRight,
  CheckCircle,
  Star,
  Award,
  Mail,
  MessageSquare,
  Send
} from 'lucide-react';
import { useState, useEffect } from 'react';

const PublicMainContent = () => {
  // CSP is handled in index.html to avoid conflicts

  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    organization: '',
    message: '',
    website: '' // Honeypot field
  });
  const [formErrors, setFormErrors] = useState({});
  const [lastSubmission, setLastSubmission] = useState(0);
  const [startTime] = useState(Date.now());

  // Security: Enhanced input sanitization
  const sanitizeInput = (input) => {
    return input.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                .replace(/javascript:/gi, '')
                .replace(/on\w+=/gi, '')
                .replace(/[<>&"']/g, (match) => {
                  const entityMap = {
                    '<': '&lt;',
                    '>': '&gt;',
                    '&': '&amp;',
                    '"': '&quot;',
                    "'": '&#x27;'
                  };
                  return entityMap[match];
                })
                .trim();
  };

  // Security: Enhanced input validation
  const validateForm = () => {
    const errors = {};
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const nameRegex = /^[a-zA-Z\s'-]{2,50}$/;
    
    if (!formData.name.trim() || !nameRegex.test(formData.name)) {
      errors.name = 'Name must be 2-50 characters, letters only';
    }
    
    if (!emailRegex.test(formData.email) || formData.email.length > 100) {
      errors.email = 'Please enter a valid email address';
    }
    
    if (!formData.organization.trim() || formData.organization.length < 2) {
      errors.organization = 'Organization name is required';
    }
    
    if (!formData.message.trim() || formData.message.length < 10) {
      errors.message = 'Message must be at least 10 characters';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    // Security: Sanitize input and limit length
    const sanitizedValue = sanitizeInput(value).substring(0, name === 'message' ? 500 : 100);
    
    setFormData(prev => ({
      ...prev,
      [name]: sanitizedValue
    }));
    
    // Clear error when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleStartDemo = () => {
    // Security: Safer scrolling with additional validation
    try {
      const contactId = 'contact'; // Hardcoded to prevent injection
      const element = document.getElementById(contactId);
      if (element && element.tagName && element.offsetTop !== undefined) {
        const navbarHeight = 80;
        const elementTop = Math.max(0, element.offsetTop);
        const scrollTop = Math.max(0, elementTop - navbarHeight);
        
        // Validate scroll position is reasonable
        if (scrollTop <= document.documentElement.scrollHeight) {
          window.scrollTo({
            top: scrollTop,
            behavior: 'smooth'
          });
        }
      }
    } catch (error) {
      // Silent fail for security
      console.warn('Navigation error');
    }
  };

  const handleBookAppointment = () => {
    setIsLoading(true);
    setLoadingText('Redirecting to booking...');

    setTimeout(() => {
      if (window.history && window.history.pushState) {
        window.history.pushState(null, '', '/booking');
        window.dispatchEvent(new PopStateEvent('popstate'));
      } else {
        window.location.href = '/booking';
      }
    }, 1000);
  };

  // Security: Secure form submission
  const handleSubmit = async () => {
    // Bot detection: honeypot field check
    if (formData.website) {
      return; // Silent fail for bots
    }

    // Rate limiting: prevent spam (30 seconds between submissions)
    const now = Date.now();
    if (now - lastSubmission < 30000) {
      alert('Please wait before submitting again.');
      return;
    }

    // Timing attack protection: minimum form interaction time
    if (now - startTime < 5000) {
      alert('Please take your time filling out the form.');
      return;
    }

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setLastSubmission(now);
    
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          'X-Client-Time': now.toString() // Additional verification
        },
        credentials: 'include',
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          organization: formData.organization,
          message: formData.message,
          timestamp: now,
          formStartTime: startTime
        })
      });

      if (response.ok) {
        setFormData({ name: '', email: '', organization: '', message: '', website: '' });
        alert('Message sent successfully!');
      } else {
        throw new Error('Failed to send message');
      }
    } catch (error) {
      console.error('Form submission error:', error);
      alert('Failed to send message. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const features = [
    {
      icon: Calendar,
      title: 'Appointment Management',
      description: 'Efficient scheduling system with automated reminders and conflict resolution for optimal patient care.'
    },
    {
      icon: Users,
      title: 'Staff Coordination',
      description: 'Comprehensive workforce management with shift scheduling and performance monitoring.'
    },
    {
      icon: FileText,
      title: 'Electronic Health Records',
      description: 'Secure, HIPAA-compliant patient records with instant access and comprehensive medical history.'
    },
    {
      icon: Package,
      title: 'Medical Inventory',
      description: 'Automated inventory tracking with expiry monitoring and supplier management integration.'
    },
    {
      icon: CreditCard,
      title: 'Billing & Insurance',
      description: 'Streamlined billing processes with insurance claim automation and payment tracking.'
    },
    {
      icon: BarChart3,
      title: 'Clinical Analytics',
      description: 'Data-driven insights for improved patient outcomes and operational efficiency.'
    }
  ];

  const services = [
    { 
      icon: Hospital, 
      title: 'Healthcare System Integration', 
      description: 'Complete digital infrastructure setup for modern healthcare facilities with seamless integration.' 
    },
    { 
      icon: Cloud, 
      title: 'Secure Cloud Infrastructure', 
      description: 'HIPAA-compliant cloud solutions with 99.9% uptime and automated backup systems.' 
    },
    { 
      icon: Shield, 
      title: 'Compliance & Security', 
      description: 'Industry-standard security protocols with regular compliance audits and data protection.' 
    },
    { 
      icon: Phone, 
      title: 'Professional Support', 
      description: 'Dedicated technical support team available around the clock for critical healthcare operations.' 
    }
  ];

  return (
    <main>
      {/* Hero Section */}
      <section id="home" className="min-h-[70vh] flex items-center pt-16 pb-12 bg-gradient-to-br from-emerald-600 to-teal-700 relative">
        <div className="absolute inset-0 bg-black/10"></div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="text-white space-y-6">
              <div className="space-y-4">
                <div className="inline-flex items-center bg-white/20 backdrop-blur-sm rounded-lg px-4 py-2">
                  <Award className="h-4 w-4 text-yellow-300 mr-2" />
                  <span className="text-sm font-medium">Trusted by 500+ Healthcare Facilities</span>
                </div>

                <h1 className="text-3xl md:text-5xl font-bold leading-tight">
                  Professional Healthcare
                  <span className="block text-emerald-200">
                    Management System
                  </span>
                </h1>

                <p className="text-lg text-emerald-100 leading-relaxed max-w-xl">
                  Streamline your healthcare operations with our comprehensive, HIPAA-compliant platform designed for modern medical facilities.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={handleStartDemo}
                  disabled={isLoading}
                  className="bg-white text-emerald-600 px-8 py-3 rounded-lg font-semibold hover:bg-emerald-50 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  {isLoading && !loadingText.includes('booking') ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-emerald-600"></div>
                      <span>{loadingText}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-5 w-5" />
                      Start Free Trial
                    </>
                  )}
                </button>

                <button
                  onClick={handleBookAppointment}
                  disabled={isLoading}
                  className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-emerald-600 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  {isLoading && loadingText.includes('booking') ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current"></div>
                      <span>Loading...</span>
                    </>
                  ) : (
                    <>
                      <Calendar className="h-5 w-5" />
                      Book Appointment
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-6 pt-2">
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-1">
                    {[1,2,3].map(i => (
                      <div key={i} className="w-8 h-8 rounded-full bg-emerald-200 border-2 border-white flex items-center justify-center text-emerald-700 font-semibold text-xs">
                        {String.fromCharCode(64 + i)}
                      </div>
                    ))}
                  </div>
                  <span className="text-emerald-100 text-sm ml-2">5,000+ Healthcare Professionals</span>
                </div>
                <div className="flex items-center gap-1">
                  {[1,2,3,4,5].map(i => (
                    <Star key={i} className="h-4 w-4 text-yellow-300 fill-current" />
                  ))}
                  <span className="text-emerald-100 text-sm ml-1">4.9/5 Rating</span>
                </div>
              </div>
            </div>

            <div className="hidden lg:block relative">
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center">
                      <BarChart3 className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h4 className="text-white font-semibold">Real-time Analytics</h4>
                      <p className="text-emerald-100 text-sm">Monitor performance metrics</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center">
                      <Shield className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h4 className="text-white font-semibold">HIPAA Compliant</h4>
                      <p className="text-emerald-100 text-sm">Industry-standard security</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center">
                      <Users className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h4 className="text-white font-semibold">Team Collaboration</h4>
                      <p className="text-emerald-100 text-sm">Seamless communication</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { number: '500+', label: 'Healthcare Facilities' },
              { number: '99.9%', label: 'System Uptime' },
              { number: '40%', label: 'Efficiency Improvement' },
              { number: '24/7', label: 'Professional Support' }
            ].map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-2xl md:text-3xl font-bold text-emerald-600 mb-1">
                  {stat.number}
                </div>
                <div className="text-gray-600 text-sm font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Comprehensive Healthcare Solutions
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Professional tools designed to enhance patient care and operational efficiency
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-all duration-300 border border-gray-100"
              >
                <div className="bg-emerald-50 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <feature.icon className="h-6 w-6 text-emerald-600" />
                </div>

                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  {feature.title}
                </h3>

                <p className="text-gray-600 text-sm leading-relaxed mb-4">
                  {feature.description}
                </p>

                <button className="text-emerald-600 font-medium text-sm flex items-center gap-1 hover:gap-2 transition-all duration-300">
                  Learn More
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-8 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Professional Services
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              End-to-end implementation and support for healthcare organizations
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {services.map((service, index) => (
              <div
                key={index}
                className="text-center p-6 rounded-xl bg-gray-50 hover:bg-emerald-50 transition-all duration-300 border border-gray-100 hover:border-emerald-200"
              >
                <div className="bg-white w-16 h-16 rounded-xl flex items-center justify-center mx-auto mb-4 shadow-sm">
                  <service.icon className="h-8 w-8 text-emerald-600" />
                </div>

                <h3 className="text-lg font-semibold mb-3 text-gray-900">
                  {service.title}
                </h3>

                <p className="text-gray-600 text-sm leading-relaxed">
                  {service.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-8 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Contact Our Team
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Get in touch with our healthcare technology specialists
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl py-4 px-6 shadow-sm border border-gray-100">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Send us a message</h3>
              <div className="space-y-3">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className={`w-full text-sm px-3 py-3 rounded-lg border ${formErrors.name ? 'border-red-500' : 'border-gray-300'} focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all duration-300`}
                    placeholder="Your full name"
                    maxLength="100"
                    required
                  />
                  {formErrors.name && <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>}
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={`w-full text-sm px-3 py-3 rounded-lg border ${formErrors.email ? 'border-red-500' : 'border-gray-300'} focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all duration-300`}
                    placeholder="your.email@healthcare.com"
                    maxLength="100"
                    required
                  />
                  {formErrors.email && <p className="text-red-500 text-xs mt-1">{formErrors.email}</p>}
                </div>
                <div>
                  <label htmlFor="organization" className="block text-sm font-medium text-gray-700 mb-1">
                    Healthcare Organization *
                  </label>
                  <input
                    type="text"
                    id="organization"
                    name="organization"
                    value={formData.organization}
                    onChange={handleInputChange}
                    className={`w-full text-sm px-3 py-3 rounded-lg border ${formErrors.organization ? 'border-red-500' : 'border-gray-300'} focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all duration-300`}
                    placeholder="Hospital or clinic name"
                    maxLength="100"
                    required
                  />
                  {formErrors.organization && <p className="text-red-500 text-xs mt-1">{formErrors.organization}</p>}
                </div>
                <div>
                  <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
                    Message *
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    rows="3"
                    className={`w-full text-sm px-3 py-3 rounded-lg border ${formErrors.message ? 'border-red-500' : 'border-gray-300'} focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all duration-300`}
                    placeholder="How can we help your healthcare facility?"
                    maxLength="500"
                    required
                  ></textarea>
                  {formErrors.message && <p className="text-red-500 text-xs mt-1">{formErrors.message}</p>}
                  <p className="text-xs text-gray-500 mt-1">{formData.message.length}/500 characters</p>
                </div>
                {/* Honeypot field - hidden from users */}
                <div style={{ display: 'none' }}>
                  <input
                    type="text"
                    name="website"
                    value={formData.website}
                    onChange={handleInputChange}
                    tabIndex="-1"
                    autoComplete="off"
                  />
                </div>
                <button
                  onClick={handleSubmit}
                  disabled={isLoading}
                  className="btn-primary w-full mt-4 flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-5 w-5" />
                      Send Message
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Mail className="h-5 w-5 text-emerald-600" />
                  Email Support
                </h3>
                <p className="text-gray-600 mb-3 text-sm">
                  Professional support for healthcare organizations
                </p>
                <a
                  href="mailto:support@medicore.com"
                  className="text-emerald-600 font-medium hover:text-emerald-700 transition-colors duration-300"
                  rel="nofollow noopener"
                >
                  support@medicore.com
                </a>
              </div>

              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Phone className="h-5 w-5 text-emerald-600" />
                  Phone Support
                </h3>
                <p className="text-gray-600 mb-3 text-sm">
                  24/7 support for critical healthcare operations
                </p>
                <a
                  href="tel:+33612345678"
                  className="text-emerald-600 font-medium hover:text-emerald-700 transition-colors duration-300"
                  rel="nofollow noopener"
                >
                  +33 6 12 34 56 78
                </a>
              </div>

              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-emerald-600" />
                  Live Support
                </h3>
                <p className="text-gray-600 mb-3 text-sm">
                  Connect with our technical specialists instantly
                </p>
                <button
                  className="text-emerald-600 font-medium hover:text-emerald-700 transition-colors duration-300"
                  onClick={() => alert('Live chat feature coming soon!')}
                >
                  Start Live Chat
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-emerald-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold mb-6">
              Ready to Modernize Your Healthcare Operations?
            </h2>
            <p className="text-lg mb-8 text-emerald-100">
              Join thousands of healthcare professionals who trust MediCore for their daily operations.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={handleStartDemo}
                disabled={isLoading}
                className="bg-white text-emerald-600 px-8 py-3 rounded-lg font-semibold hover:bg-emerald-50 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {isLoading && !loadingText.includes('booking') ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-emerald-600"></div>
                    <span>{loadingText}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-5 w-5" />
                    Start Free Trial
                  </>
                )}
              </button>

              <button
                onClick={handleBookAppointment}
                disabled={isLoading}
                className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-emerald-600 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {isLoading && loadingText.includes('booking') ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current"></div>
                    <span>Loading...</span>
                  </>
                ) : (
                  <>
                    <Calendar className="h-5 w-5" />
                    Schedule Demo
                  </>
                )}
              </button>
            </div>

            <div className="text-emerald-200 text-sm mt-6">
              HIPAA compliant • SOC 2 certified • No setup fees
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default PublicMainContent;